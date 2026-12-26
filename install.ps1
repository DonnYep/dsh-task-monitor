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

function Test-CandidateApp([string]$Dir) {
  if (-not $Dir) { return $null }
  $exe = Join-Path $Dir 'DeepSeek Harness.exe'
  $asar = Join-Path $Dir 'resources\app.asar'
  if ((Test-Path -LiteralPath $exe) -and (Test-Path -LiteralPath $asar)) {
    return [pscustomobject]@{
      Kind = 'electron'
      Exe  = $exe
      Bin  = (Join-Path $Dir 'resources\app.asar\dsh\node_modules\@deepseek-ai\dsh\lib\bin.js')
      Label = $Dir
    }
  }
  return $null
}

function Find-DshCli {
  $candidates = @()
  if ($env:DSH_NODE_EXECUTABLE -and $env:DSH_INSTALL_DIR) {
    $cliPath = Join-Path $env:DSH_INSTALL_DIR 'lib\bin.js'
    if (Test-Path -LiteralPath $env:DSH_NODE_EXECUTABLE) {
      $candidates += [pscustomobject]@{
        Kind = 'electron'; Exe = $env:DSH_NODE_EXECUTABLE; Bin = $cliPath; Label = 'DSH environment'
      }
    }
  }
  $cmd = Get-Command 'dsh' -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($cmd -and $cmd.Source) {
    $candidates += [pscustomobject]@{ Kind = 'command'; Exe = $cmd.Source; Bin = ''; Label = $cmd.Source }
  }
  $exeDirs = @()
  if ($DshExe) { $exeDirs += (Split-Path -Parent $DshExe); $candidates += (Test-CandidateApp (Split-Path -Parent $DshExe)) }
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

function Invoke-DshCli($Cli, [string[]]$Arguments) {
  if ($Cli.Kind -eq 'command') {
    & $Cli.Exe @Arguments
    $code = $LASTEXITCODE
    if ($null -eq $code) { $code = if ($?) { 0 } else { 1 } }
    return $code
  }
  $oldElectron = $env:ELECTRON_RUN_AS_NODE
  $outFile = [IO.Path]::GetTempFileName()
  $errFile = [IO.Path]::GetTempFileName()
  try {
    $env:ELECTRON_RUN_AS_NODE = '1'
    $quote = { param([string]$value) '"' + ($value -replace '"', '\"') + '"' }
    $parts = @((& $quote $Cli.Bin))
    foreach ($argument in $Arguments) { $parts += (& $quote ([string]$argument)) }
    $process = Start-Process -FilePath $Cli.Exe -ArgumentList ($parts -join ' ') -PassThru -Wait -NoNewWindow -RedirectStandardOutput $outFile -RedirectStandardError $errFile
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

$cli = Find-DshCli
if ($null -eq $cli) {
  Write-Host '找不到 DSH CLI 或 DeepSeek Harness 桌面安装。' -ForegroundColor Red
  Write-Host '请把 DSH 的 `dsh` 加入 PATH，或把桌面版装在标准位置，或传入 -DshExe "<DeepSeek Harness.exe 的完整路径>"。' -ForegroundColor Yellow
  Write-Host "也可以在 DSH 的插件管理页选择「添加插件」→ 本地目录：$ProjectDir" -ForegroundColor Yellow
  exit 1
}

Write-Host "dsh-task-monitor $($Package.version)" -ForegroundColor Cyan
Write-Host "安装位置: $ProjectDir"
Write-Host "目标 profile: $Profile ($ProfileDir)"
Write-Host "DSH 入口: $($cli.Label)"

$addArgs = @('plugin', '--profile', $Profile, 'add', $ProjectDir)
if ($DryRun) {
  Write-Host ('dry-run: dsh ' + ($addArgs -join ' '))
  exit 0
}

$code = Invoke-DshCli $cli $addArgs
if ($code -ne 0) {
  Write-Host "安装失败（退出码 $code）。请确认 DSH 版本为 ^0.3.0-rc.5，且 profile 未被锁住。" -ForegroundColor Red
  exit $code
}

function Get-InstalledBundleNames {
  $doc = Get-Content -LiteralPath $ProfileManifest -Raw -Encoding UTF8 | ConvertFrom-Json
  return @($doc.dsh.profile.bundles)
}

if ((Get-InstalledBundleNames) -notcontains 'dsh-task-monitor') {
  # pnpm can report “Already up to date” when the dependency exists but the
  # bundle row was never reconciled (for example after a manual profile reset).
  # One clean reinstall repairs that state.
  Write-Host '依赖已存在但 bundle 尚未启用，正在重新登记…' -ForegroundColor Yellow
  $removeCode = Invoke-DshCli $cli @('plugin', '--profile', $Profile, 'remove', 'dsh-task-monitor')
  if ($removeCode -ne 0) { Write-Host '清理旧依赖失败。' -ForegroundColor Red; exit $removeCode }
  $code = Invoke-DshCli $cli $addArgs
  if ($code -ne 0) { exit $code }
}

$bundles = Get-InstalledBundleNames
if ($bundles -notcontains 'dsh-task-monitor') {
  Write-Host '安装后仍未在 profile 的 bundles 中找到 dsh-task-monitor。请查看上面的 DSH 输出。' -ForegroundColor Red
  exit 1
}

Write-Host ''
Write-Host '✔ 已安装并启用 dsh-task-monitor。' -ForegroundColor Green
if ($Profile -eq 'desktop') {
  Write-Host '请完全退出并重开 DeepSeek Harness（注意托盘里的进程）。' -ForegroundColor Cyan
} else {
  Write-Host "请重新加载/重启 profile「$Profile」的界面；重新打开右侧栏即可看到「任务监视」。" -ForegroundColor Cyan
}
Write-Host '卸载：dsh plugin --profile <profile> remove dsh-task-monitor'
exit 0
