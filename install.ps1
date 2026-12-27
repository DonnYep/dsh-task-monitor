[CmdletBinding()]
param(
  [string]$Profile = '',
  [string]$DshExe = '',
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Manifest = Join-Path $ProjectDir 'package.json'
if (-not (Test-Path -LiteralPath $Manifest)) {
  Write-Host '找不到 package.json：请在解压后的 dsh-task-monitor 工程目录中运行此脚本。' -ForegroundColor Red
  exit 1
}
$Package = Get-Content -LiteralPath $Manifest -Raw -Encoding UTF8 | ConvertFrom-Json

$DshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }
if (-not $Profile) {
  if ($env:DSH_PROFILE) { $Profile = $env:DSH_PROFILE }
  elseif (Test-Path -LiteralPath (Join-Path $DshHome 'profiles\desktop\package.json')) { $Profile = 'desktop' }
  elseif (Test-Path -LiteralPath (Join-Path $DshHome 'profiles\web\package.json')) { $Profile = 'web' }
}
if (-not $Profile) {
  Write-Host '没有找到可用的 DSH profile。请先启动一次 DSH（桌面版或 `dsh web`），再用 -Profile <名称> 指定已有 profile。' -ForegroundColor Red
  exit 1
}
if ($Profile -notmatch '^[A-Za-z0-9._-]+$') {
  Write-Host "profile 名称不合法：$Profile" -ForegroundColor Red
  exit 1
}
$ProfileDir = Join-Path $DshHome "profiles\$Profile"
$ProfileManifest = Join-Path $ProfileDir 'package.json'
if (-not (Test-Path -LiteralPath $ProfileManifest)) {
  Write-Host "未找到 profile「$Profile」($ProfileManifest)。" -ForegroundColor Red
  Write-Host '请先在 DSH 中使用该 profile，或传入 -Profile <已有profile>。' -ForegroundColor Yellow
  exit 1
}
$DesktopProfile = ($Profile -ieq 'desktop')

function Test-CandidateApp([string]$Dir) {
  if (-not $Dir) { return $null }
  $exe = Join-Path $Dir 'DeepSeek Harness.exe'
  $asar = Join-Path $Dir 'resources\app.asar'
  if ((Test-Path -LiteralPath $exe) -and (Test-Path -LiteralPath $asar)) {
    return [pscustomobject]@{
      Kind = 'electron'
      Exe = $exe
      Bin = (Join-Path $Dir 'resources\app.asar\dsh\node_modules\@deepseek-ai\dsh\lib\bin.js')
      AppDir = $Dir
      Label = $Dir
    }
  }
  return $null
}

function Find-DshCli {
  $candidates = @()
  if ($env:DSH_NODE_EXECUTABLE -and $env:DSH_INSTALL_DIR) {
    $exe = $env:DSH_NODE_EXECUTABLE
    if (Test-Path -LiteralPath $exe) {
      $candidates += [pscustomobject]@{
        Kind = 'electron'
        Exe = $exe
        Bin = (Join-Path $env:DSH_INSTALL_DIR 'lib\bin.js')
        AppDir = (Split-Path -Parent $exe)
        Label = 'DSH environment'
      }
    }
  }
  if (-not $DesktopProfile) {
    $cmd = Get-Command 'dsh' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($cmd -and $cmd.Source) {
      $candidates += [pscustomobject]@{ Kind = 'command'; Exe = $cmd.Source; Bin = ''; AppDir = ''; Label = $cmd.Source }
    }
  }
  $exeDirs = @()
  if ($DshExe) {
    $exeDirs += (Split-Path -Parent $DshExe)
    $explicit = Test-CandidateApp (Split-Path -Parent $DshExe)
    if ($null -ne $explicit) { $candidates += $explicit }
  }
  if ($env:DSH_APP_DIR) { $exeDirs += $env:DSH_APP_DIR }
  if ($env:DSH_DESKTOP_DIR) { $exeDirs += $env:DSH_DESKTOP_DIR }
  $exeDirs += @(
    (Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness'),
    (Join-Path $env:LOCALAPPDATA 'DeepSeekHarnessDesktop'),
    (Join-Path $env:LOCALAPPDATA 'Programs\deepseek-harness'),
    (Join-Path $env:ProgramFiles 'DeepSeek Harness'),
    'D:\DeepSeekHarnessDesktop',
    'D:\DSH Desktop',
    'C:\DeepSeekHarnessDesktop'
  )
  if (${env:ProgramFiles(x86)}) { $exeDirs += (Join-Path ${env:ProgramFiles(x86)} 'DeepSeek Harness') }
  $programs = Join-Path $env:LOCALAPPDATA 'Programs'
  if (Test-Path -LiteralPath $programs) {
    foreach ($child in (Get-ChildItem -LiteralPath $programs -Directory -ErrorAction SilentlyContinue)) {
      $exeDirs += $child.FullName
    }
  }
  foreach ($dir in ($exeDirs | Select-Object -Unique)) { $candidates += (Test-CandidateApp $dir) }
  foreach ($candidate in $candidates) {
    if ($null -ne $candidate) { return $candidate }
  }
  return $null
}

function Find-PnpmMjs {
  $candidates = @()
  $pnpmCommand = Get-Command 'pnpm' -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($pnpmCommand -and $pnpmCommand.Source) {
    $candidates += (Join-Path (Split-Path -Parent $pnpmCommand.Source) 'node_modules\pnpm\bin\pnpm.mjs')
  }
  if ($env:APPDATA) { $candidates += (Join-Path $env:APPDATA 'npm\node_modules\pnpm\bin\pnpm.mjs') }
  if ($env:LOCALAPPDATA) {
    $candidates += (Join-Path $env:LOCALAPPDATA 'pnpm\pnpm.mjs')
    $candidates += (Join-Path $env:LOCALAPPDATA 'Programs\pnpm\pnpm.mjs')
  }
  foreach ($candidate in ($candidates | Select-Object -Unique)) {
    if ($candidate -and (Test-Path -LiteralPath $candidate)) { return $candidate }
  }
  return $null
}

function Invoke-ElectronScript([string]$Exe, [string]$ScriptPath, [string[]]$Arguments) {
  $oldElectron = $env:ELECTRON_RUN_AS_NODE
  $outFile = [IO.Path]::GetTempFileName()
  $errFile = [IO.Path]::GetTempFileName()
  try {
    $env:ELECTRON_RUN_AS_NODE = '1'
    $quote = { param([string]$value) '"' + ($value -replace '"', '\"') + '"' }
    $parts = @((& $quote $ScriptPath))
    foreach ($argument in $Arguments) { $parts += (& $quote ([string]$argument)) }
    $process = Start-Process -FilePath $Exe -ArgumentList ($parts -join ' ') -PassThru -Wait -NoNewWindow -RedirectStandardOutput $outFile -RedirectStandardError $errFile
    $stdout = [IO.File]::ReadAllText($outFile, [Text.Encoding]::UTF8)
    $stderr = [IO.File]::ReadAllText($errFile, [Text.Encoding]::UTF8)
    if ($stdout) { Write-Host $stdout.TrimEnd() }
    if ($stderr) { Write-Host $stderr.TrimEnd() }
    return $process.ExitCode
  } finally {
    if ($null -eq $oldElectron) { Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue }
    else { $env:ELECTRON_RUN_AS_NODE = $oldElectron }
    Remove-Item -LiteralPath $outFile, $errFile -Force -ErrorAction SilentlyContinue
  }
}

function Invoke-DshCli($Cli, [string[]]$Arguments) {
  if ($Cli.Kind -eq 'command') {
    & $Cli.Exe @Arguments | ForEach-Object { Write-Host $_ }
    $exitCode = $LASTEXITCODE
    if ($null -eq $exitCode) { $exitCode = if ($?) { 0 } else { 1 } }
    return $exitCode
  }
  return (Invoke-ElectronScript $Cli.Exe $Cli.Bin $Arguments)
}

function New-DesktopPnpmWrapper([string]$DesktopDshBin, [string]$PnpmBin) {
  $wrapperPath = Join-Path $env:TEMP ('dsh-task-monitor-desktop-cli-' + [guid]::NewGuid().ToString('N') + '.mjs')
  $binJson = ConvertTo-Json -InputObject $DesktopDshBin -Compress
  $pnpmJson = ConvertTo-Json -InputObject $PnpmBin -Compress
  $template = @'
import { pathToFileURL } from "node:url";

const bin = __DSH_BIN__;
const pnpm = __PNPM_BIN__;
const { runCli } = await import(pathToFileURL(bin).href);
await runCli({
  manageDesktopProfile: true,
  packageManager: {
    command: process.execPath,
    args: ["--expose-internals", pnpm],
    env: {
      ELECTRON_RUN_AS_NODE: "1",
      DSH_DESKTOP_NODE_EXECUTABLE: process.execPath,
      PATH: process.env.PATH ?? "",
    },
  },
});
'@
  $content = $template.Replace('__DSH_BIN__', $binJson).Replace('__PNPM_BIN__', $pnpmJson)
  [IO.File]::WriteAllText($wrapperPath, $content, (New-Object Text.UTF8Encoding($false)))
  return $wrapperPath
}

$cli = Find-DshCli
if ($null -eq $cli) {
  Write-Host '找不到 DSH CLI 或 DeepSeek Harness 桌面安装。' -ForegroundColor Red
  Write-Host '请把 DSH 的 `dsh` 加入 PATH，或把桌面版装在标准位置，或传入 -DshExe "<DeepSeek Harness.exe 的完整路径>"。' -ForegroundColor Yellow
  Write-Host "也可以在 DSH 的插件管理页选择「添加插件」→ 本地目录：$ProjectDir" -ForegroundColor Yellow
  exit 1
}

function Invoke-ProfilePlugin([string[]]$PluginArguments) {
  if (-not $DesktopProfile) { return (Invoke-DshCli $cli $PluginArguments) }

  # The ordinary dsh launcher refuses the reserved desktop profile. The
  # Desktop host ships a dedicated CLI for it (dsh-desktop-host/lib/cli.js),
  # which needs the extracted primary runtime (including pnpm).
  $appDir = $cli.AppDir
  if (-not $appDir) { $appDir = Split-Path -Parent $cli.Exe }
  $runtimePnpm = Join-Path $appDir 'resources\runtime\primary-runtime\dependencies\pnpm\bin\pnpm.mjs'
  if (Test-Path -LiteralPath $runtimePnpm) {
    $hostCli = Join-Path $appDir 'resources\app.asar\dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js'
    $code = Invoke-ElectronScript $cli.Exe $hostCli $PluginArguments
    if ($code -eq 0) { return 0 }
    Write-Host '桌面版自带 CLI 调用失败，改用兼容通道调用官方 runCli…' -ForegroundColor Yellow
  } else {
    Write-Host '桌面版 runtime 目录未展开（缺少自带 pnpm），改用兼容通道调用官方 runCli…' -ForegroundColor Yellow
  }

  # Compatibility path: call the official desktop-enabled runCli with an
  # already-installed pnpm. It still uses Desktop's reserved-profile plugin
  # manager and writes only to the target profile; no application files change.
  $pnpmBin = Find-PnpmMjs
  if (-not $pnpmBin) {
    Write-Host '没有找到可用的 pnpm（桌面版自带 runtime 缺失，系统也没有 pnpm）。请先修复/重启 DSH Desktop，或使用插件管理页「添加插件」。' -ForegroundColor Red
    return 1
  }
  $desktopDshBin = Join-Path $appDir 'resources\app.asar\dsh\node_modules\@deepseek-ai\dsh\lib\bin.js'
  $wrapperPath = New-DesktopPnpmWrapper -DesktopDshBin $desktopDshBin -PnpmBin $pnpmBin
  try {
    return (Invoke-ElectronScript $cli.Exe $wrapperPath $PluginArguments)
  } finally {
    Remove-Item -LiteralPath $wrapperPath -Force -ErrorAction SilentlyContinue
  }
}

Write-Host "dsh-task-monitor $($Package.version)" -ForegroundColor Cyan
Write-Host "安装位置: $ProjectDir"
Write-Host "目标 profile: $Profile ($ProfileDir)"
Write-Host "DSH 入口: $($cli.Label)"

$addArgs = @('plugin', '--profile', $Profile, 'add', $ProjectDir)
$removeArgs = @('plugin', '--profile', $Profile, 'remove', 'dsh-task-monitor')
if ($DryRun) {
  if ($DesktopProfile) {
    Write-Host ('dry-run: Desktop reserved-profile CLI ' + ($addArgs -join ' '))
  } else {
    Write-Host ('dry-run: dsh ' + ($addArgs -join ' '))
  }
  exit 0
}

$code = Invoke-ProfilePlugin $addArgs
if ($code -ne 0) {
  Write-Host "安装失败（退出码 $code）。请确认 DSH 版本在支持范围内（^0.3.0-rc.5 或 ^0.4.0-rc.1），且 profile 未被锁住。" -ForegroundColor Red
  exit $code
}

function Get-InstalledBundleNames {
  $doc = Get-Content -LiteralPath $ProfileManifest -Raw -Encoding UTF8 | ConvertFrom-Json
  return @($doc.dsh.profile.bundles)
}

if ((Get-InstalledBundleNames) -notcontains 'dsh-task-monitor') {
  # pnpm can report “Already up to date” when the dependency exists but the
  # bundle row was never reconciled (for example after a manual profile reset).
  # A clean reinstall repairs that state.
  Write-Host '依赖已存在但 bundle 尚未启用，正在重新登记…' -ForegroundColor Yellow
  $removeCode = Invoke-ProfilePlugin $removeArgs
  if ($removeCode -ne 0) { Write-Host '清理旧依赖失败。' -ForegroundColor Red; exit $removeCode }
  $code = Invoke-ProfilePlugin $addArgs
  if ($code -ne 0) { exit $code }
}

$bundles = Get-InstalledBundleNames
if ($bundles -notcontains 'dsh-task-monitor') {
  Write-Host '安装后仍未在 profile 的 bundles 中找到 dsh-task-monitor。请查看上面的 DSH 输出。' -ForegroundColor Red
  exit 1
}

Write-Host ''
Write-Host '✔ 已安装并启用 dsh-task-monitor。' -ForegroundColor Green
if ($DesktopProfile) {
  Write-Host '请完全退出并重开 DeepSeek Harness（注意托盘里的进程）。' -ForegroundColor Cyan
} else {
  Write-Host "请重新加载/重启 profile「$Profile」的界面；重新打开右侧栏即可看到「任务监视」。" -ForegroundColor Cyan
}
if ($DesktopProfile) {
  Write-Host '卸载：在 DSH 插件管理页卸载「任务监视」。'
} else {
  Write-Host "卸载：dsh plugin --profile $Profile remove dsh-task-monitor"
}
exit 0
