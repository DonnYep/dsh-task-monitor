<div align="center">

# dsh-task-monitor

**DeepSeek Harness 右侧栏的实时、可缩放任务监视区。**

[![DSH](https://img.shields.io/badge/DSH-%5E0.3.0--rc.5-4D6BFE)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/DonnYep/dsh-task-monitor/actions/workflows/ci.yml/badge.svg)](https://github.com/DonnYep/dsh-task-monitor/actions/workflows/ci.yml)
[![GitHub release](https://img.shields.io/github/v/release/DonnYep/dsh-task-monitor?display_name=tag)](https://github.com/DonnYep/dsh-task-monitor/releases)
[![GitHub stars](https://img.shields.io/github/stars/DonnYep/dsh-task-monitor?style=social)](https://github.com/DonnYep/dsh-task-monitor/stargazers)

[English](README.en.md) · **简体中文**

<img src="docs/preview.zh-CN.png" alt="DSH 右侧栏中的任务监视器，显示一个正在执行的会话" width="640">

</div>

`dsh-task-monitor` 在 DSH 原生右侧栏里增加一个**任务监视**页面：只列出此刻正在执行的会话，按工作区分组，点击任意一行即可跳转到对应会话。监视区**只在你主动点击时打开**——点击会话标题旁的监视按钮即可在右侧栏展开；再次点击同一按钮会收拢右侧栏（页面保留），再点一次恢复。也可在右侧栏引导页选择「任务监视」。任务开始、结束或切换会话都不会自动展开右侧栏。打开后，列表实时更新：会话一进入执行状态就出现，执行结束即移除。无需轮询、无需手动刷新、不发任何网络请求。

## 特点

- **就在右侧**——它是 DSH 原生右侧栏的一个页面，沿用宿主自己的标签条、全屏模式与拖动缩放手柄；宽度由 DSH 记忆。
- **工作区 → 会话两级分类**——正在执行的会话按 DSH 工作区归类；没有工作区归属时退回目录名，再退回「其他」。
- **一键跳转**——点击任意正在执行的会话行（或键盘聚焦后按 Enter）即可打开对应会话。跳转会切换当前会话；监视页不会自动跟着打开，需要继续查看时请在新会话标题旁再次点击监视图标。
- **按需打开，实时更新**——监视页始终由你点击打开，标题栏监视图标同时负责展开与收拢；任务开始或结束只更新已经打开的页面，不会自动展开右侧栏。打开后，DSH 把会话标记为执行中，它立即出现；不再执行后立即消失。没有任务时展示安静的空状态。
- **虚拟列表**——只渲染视口内的行和少量预渲染行，页脚实时显示「已渲染 / 总行数」。单元测试用 10,000 行列表验证了所有滚动位置下的渲染窗口边界与覆盖范围。
- **原创、自适应主题的界面**——原创图标；明暗主题下只使用 DSH 的 `--dsw-alias-*` 颜色令牌；中英双语；键盘焦点样式；减少动态效果支持；标题旁有执行中数量角标。
- **双语**——界面、README、插件详情页与截图均提供英文和简体中文。界面语言跟随 DSH 设置。
- **无需构建、无运行时依赖**——发布用的浏览器文件就是可直接阅读的 JavaScript；除页面提供的 React 外不加载任何包。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| DeepSeek Harness | `^0.3.0-rc.5` 或 `^0.4.0-rc.1`；已在 **0.3.0-rc.5** 和 **0.4.0-rc.1** 上加载验证 |
| 使用场景 | DSH Web GUI 或 DeepSeek Harness Desktop，需带内置右侧栏 |
| Profile | 任何包含 `@deepseek-ai/dsh-base` 及 Web/桌面 UI bundle 的 profile（通常是 `desktop` 或 `web`） |
| 本地开发 | Node.js 20+（测试机使用 Node 24） |

本插件依赖 DSH 0.3/0.4 的右侧栏标签扩展接口，并在 `engines.dsh` 中声明版本门槛 `^0.3.0-rc.5 || ^0.4.0-rc.1`。DSH 0.2.x 没有该接口，会直接拒绝此 bundle。不需要、也不建议申请版本豁免。

## 安装

### 本地一键安装（推荐）

克隆或下载本仓库后，按平台运行安装脚本。安装脚本只调用 DSH 官方的 profile 插件管理命令，绝不修改 DSH 应用本体。

**Windows**

1. 双击 [`install.cmd`](install.cmd)。
2. 或在 PowerShell 中运行：

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
   ```

   安装到其他 profile：加 `-Profile web`（或 `-Profile <名称>`）。如果脚本报告找不到 DSH，可显式传入桌面版可执行文件：

   ```powershell
   .\install.cmd -DshExe "$env:LOCALAPPDATA\Programs\DeepSeek Harness\DeepSeek Harness.exe" -Profile desktop
   ```

PowerShell 安装脚本会：

- 优先使用环境变量 `DSH_PROFILE`；否则在 `desktop` profile 存在时选 `desktop`，再否则选 `web`；
- 依次在 `PATH` 中的 `dsh`、当前 DSH 环境变量、常见安装位置（如每用户 Programs 目录与常见桌面安装目录）中寻找 DSH 入口；
- 对保留的 `desktop` profile，走 DSH Desktop 自己的保留 profile 管理入口（优先使用已展开 runtime 的 Desktop 专用 CLI；runtime 未展开时，使用同一个官方桌面版 `runCli` 并调用系统中已安装的 pnpm）。其他 profile 执行 `dsh plugin --profile <profile> add <本目录>`；
- 检查该 profile 的 `dsh.profile.bundles` 中是否已启用 `dsh-task-monitor`；
- 不会替你重启 DSH。安装完成后请完全退出并重新打开 DeepSeek Harness Desktop（注意托盘进程），或重新加载对应的 Web/CLI profile 界面。

`-DryRun` 只打印解析到的 DSH 入口与目标 profile，不做任何修改。`-DshExe` 是可选项。

**macOS / Linux**

```bash
chmod +x install.sh
./install.sh            # web profile；或 ./install.sh <profile>
```

shell 脚本要求 `dsh` 在 `PATH` 中，只管理 `web` 等非桌面 profile。DSH 把 `desktop` profile 保留给桌面应用自己管理：Windows 请使用 `install.cmd`；macOS/Linux 请在 DSH Desktop 中打开 **插件 → 添加插件** 并选择本工程目录。

**安装脚本对电脑做了什么**

它把本工程目录作为本地链接依赖加入 `$DSH_HOME/profiles/<profile>`，并把 `dsh-task-monitor` 加入该 profile 的 bundle 列表。它不修改其他 profile、DSH 安装目录或全局 npm 状态。通过本地链接安装时，请保留本工程当前路径；如果移动了目录，从新位置重新安装一次即可重新链接。普通 profile 的卸载命令：

```bash
dsh plugin --profile <profile> remove dsh-task-monitor
```

对于保留的 `desktop` profile，请在 DSH 的 **插件** 页面卸载「任务监视」。

> **Desktop profile 说明**：在 DSH 0.3.0-rc.5 / 0.4.0-rc.1 中，普通 `dsh` CLI 会拒绝直接管理保留的 `desktop` profile。请使用 Windows 一键安装，或在 DSH Desktop 的 **插件 → 添加插件** 页面安装。下面的 npm 与 Release 压缩包命令适用于 `web` 等普通 profile。

### 从 npm 安装（发布之后）

```bash
dsh plugin --profile <profile> add dsh-task-monitor
```

### 从 GitHub Release 压缩包安装

每个 Release 会上传 `npm pack` 产物：

```bash
dsh plugin --profile <profile> add https://github.com/DonnYep/dsh-task-monitor/releases/download/v1.0.2/dsh-task-monitor-1.0.2.tgz
```

### 通过 DSH 插件管理页安装

在 DSH 中打开 **插件 → 添加插件**，选择本工程目录（或打包好的 `.tgz` 文件）。这适合 `PATH` 中没有 `dsh` 的环境。

## 使用方法

1. **打开右侧栏**：在任意会话标题栏点击右侧栏按钮；首次使用会看到右侧栏引导页。
2. **打开/收拢任务监视**：在引导页点击「任务监视」，或点击会话标题旁的小监视图标。图标右上角的角标实时显示正在执行的会话数。监视页在右侧栏显示时，再次点击同一监视图标会收拢右侧栏；再点一次会在原位置恢复显示。原生标签条上的标签使用短名「监视」，以便在宿主的关闭控件下仍完整可读；页面标题、引导页与提示文案使用完整名称「任务监视」。
3. **查看正在执行的任务**：页面标题区显示工作区数与执行中会话数；每个工作区是一个分组并带数量标签；每个会话行显示标题、执行状态点，以及（如适用）「子会话」标签。
4. **跳转到会话**：点击任意会话行，DSH 会选中该会话。切换会话不会自动带上监视页；如需在目标会话继续查看，请再点击标题旁的监视图标或右侧栏引导页入口。
5. **调整大小**：拖动右侧栏左边的原生缩放手柄。页面在普通和全屏展示下都自动填满右侧栏。
6. **页面内自动更新**：页面打开后无需刷新。最后一个执行中的会话结束，该行立即移除，页面切换到「当前没有正在执行的任务」。标签页保持打开，直到你关闭它；关闭后，只有你再次点击入口才会打开。

> **只有你的点击会切换监视区**：任务开始或结束、切换会话都不会自动展开右侧栏或重开标签页。标题栏监视图标在展开与收拢之间切换；折叠右侧栏不算关闭页面，页面保持打开时再次展开即可看到最新列表。

### 会话如何归类

1. 工作区的 `WorkspaceView.sessionIds` 包含该会话 → 使用该工作区标题与顺序；
2. 否则，已注册工作区的规范路径等于该会话的 `cwd` → 归入该工作区（子会话也常通过这一条继承父目录）；
3. 否则按目录名分组；
4. 没有目录信息的会话归入「其他」。

是否显示只取决于宿主维护的 `running === true`。已完成、空闲、空白或仅被选中的会话都不显示。正在执行的子会话带「子会话」标签，同样可以点击跳转。

## 工作原理

| 部分 | 实现 |
| --- | --- |
| 放置位置 | 通过 `ctx.sidebarRightTabs.register` 注册原生右侧栏页面类型，再注册到 `sidebar.right.pane.tab` 与 `sidebar.right.pane.tab.title` 槽位 |
| 数据来源 | 只读官方 Session/Workspace 控制器的 `ctx.sessions.list`（`SessionListState`）和 `ctx.workspaces.list`（`WorkspaceSnapshot`） |
| 跳转 | `ctx.uiWorkspace.openSession(sessionId)`，与左侧工作区浏览器使用的动作一致 |
| 打开方式 | 仅由用户点击会话标题旁的监视图标或右侧栏引导页触发；图标在监视页已激活且右侧栏展开时调用 `sidebarRight.hide(activeTab.id)` 收拢，否则调用 `openTab(TAB_KIND)` 显示；不监听任务/会话变化自动打开或显示 |
| 虚拟列表 | 固定行高、前缀偏移、二分查找可见区间、上下各 6 行 overscan、rAF 节流滚动、`ResizeObserver` 观测视口高度 |
| 主题 | 全部颜色均来自 `--dsw-alias-*`；全部选择器都以 `dtm-` 为前缀；样式放在组件内部的 `<style>` 中，随组件卸载 |

本插件**不发网络请求**、**不额外连接服务**、**不启动后台任务**、**不写文件**（DSH 自身对右侧栏布局的持久化除外），也从不修改会话或消息。Host 半边的 `apply()` 是空实现，仅用于让本包成为一个正常的 DSH bundle。

浏览器模块是单个文件 [`client.js`](client.js)，直接采用 DSH 的 ModuleLoader 工厂格式，无需打包器即可逐行审阅。

## 兼容性与边界

- 已在 DSH 桌面版 / Web **0.3.0-rc.5**、Chromium 159、Windows、中文与英文界面下实测，包括多个会话并发执行、自动出现/消失与点击跳转。升级到 DSH Desktop **0.4.0-rc.1** 后，已更新 `engines.dsh` 并在运行中重新启用验证：Host 行与标题栏槽位均为 active。手动打开与展开/收拢切换由自动化回归测试覆盖：应用插件时不订阅会话变化、不打开监视区；标题栏动作首次调用打开，第二次在监视页显示时收拢，第三次恢复。
- 右侧栏属于 DSH：没有选中会话、Hero 空状态、或打开插件等全局面板时，DSH 本身不展示右侧栏，本页面也无法显示；回到会话后恢复原生布局。
- 不显示空闲会话、历史任务、Token 统计或取消按钮。它是实时观测视图，不是会话管理器。
- 任务监视是右侧栏中的一个页面，不替换宿主界面，也不接管其他标签；分栏、全屏和宽度偏好仍由 DSH 管理。
- 执行状态的新鲜度取决于 DSH 自己的会话快照。刚结束的会话可能在宿主事件到达前的极短瞬间内仍可点击；若它已经不存在，页面会显示行内提示。

## 开发与测试

```bash
npm run validate   # 校验清单、元数据、图标、主题令牌/前缀、本地化
npm test           # node:test 单元测试；加载真实的 client.js 工厂
npm run check      # validate + test
npm run pack:check # 检查 npm 包内文件
```

以上命令不需要安装任何依赖。单元测试覆盖：手动打开约束（任务变化不触发打开，标题栏动作才打开）、工作区/目录/其他归类与回退、不同行高的虚拟列表窗口边界与视口覆盖、双语文案键与占位符一致性，以及标题文案的单复数。浏览器实测证据与未覆盖项见 [docs/VERIFICATION.md](docs/VERIFICATION.md)。

### 工程结构

```text
dsh-task-monitor/
├─ client.js              # 发布用浏览器文件（ModuleLoader 工厂格式）
├─ index.js               # 空实现的 Host 半边
├─ cordis.patch.yml       # DSH profile 管理器插入的 bundle 行
├─ package.json           # dsh.bundle + dsh.client 清单、exports、engines.dsh
├─ locale/                # 插件管理页元数据与本地化详情文档（en / zh）
├─ docs/                  # 真实界面截图与单图详情页
├─ tests/monitor.test.mjs # node:test 测试
├─ scripts/validate.mjs   # 静态与产物校验
├─ install.cmd / install.ps1 / install.sh
├─ README.md（默认，简体中文）/ README.en.md
└─ LICENSE / CHANGELOG.md / CONTRIBUTING.md / SECURITY.md
```

## 参与贡献与安全

欢迎提交 Issue 和 Pull Request；开始之前请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。如发现安全问题，请按 [SECURITY.md](SECURITY.md) 私下报告，不要开公开 Issue。

## 许可证

[MIT](LICENSE) © 2026 [DonnYep](https://github.com/DonnYep)

<div align="center">

为 DeepSeek Harness 社区而做。

</div>
