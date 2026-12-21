<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.svg">
    <img src="assets/hero-light.svg" alt="Liner 中文增强套件" width="100%">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Liner-2.2.0-D8422F?style=flat-square&labelColor=1C1A17" alt="Liner 2.2.0">
  <img src="https://img.shields.io/badge/%E6%B1%89%E5%8C%96-1708%20%E6%9D%A1-D8422F?style=flat-square&labelColor=1C1A17" alt="汉化 1708 条">
  <img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-Windows%2010%2F11-4A453F?style=flat-square&labelColor=1C1A17" alt="Windows 10/11">
  <img src="https://img.shields.io/badge/Node.js-18%2B-4A453F?style=flat-square&labelColor=1C1A17" alt="Node.js 18+">
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/melos-liner"><img src="https://img.shields.io/badge/%E9%85%8D%E5%A5%97%E8%83%B6%E5%9B%8A-melos--liner-4A453F?style=flat-square&labelColor=1C1A17&logo=github&logoColor=white" alt="melos-liner"></a>
</p>

<p align="center">
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/stargazers"><img src="https://img.shields.io/github/stars/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=flat-square&label=Stars&color=D8422F&labelColor=1C1A17" alt="Stars"></a>
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/issues"><img src="https://img.shields.io/github/issues/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=flat-square&label=Issues&color=4A453F&labelColor=1C1A17" alt="Issues"></a>
  <img src="https://img.shields.io/github/last-commit/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=flat-square&label=Updated&color=4A453F&labelColor=1C1A17" alt="Last Commit">
  <a href="https://github.com/tryliner/desktop"><img src="https://img.shields.io/badge/Upstream-tryliner%2Fdesktop-4A453F?style=flat-square&labelColor=1C1A17&logo=github&logoColor=white" alt="tryliner/desktop"></a>
</p>

<p align="center">
  为 <a href="https://github.com/tryliner/desktop"><strong>Liner</strong></a> 桌面音乐播放器打造的一站式本地增强补丁<br>
  <sub>简体中文汉化 · 网易云 / LRCLIB 歌词回退 · 网易云 / QQ 歌单导入 · 内置 Windows 任务栏胶囊歌词</sub>
</p>

<p align="center">
  <a href="#功能一览">功能一览</a> ·
  <a href="#一键安装推荐">一键安装</a> ·
  <a href="#模块详解">模块详解</a> ·
  <a href="#手动分步与高级选项">高级选项</a> ·
  <a href="#仓库结构">仓库结构</a> ·
  <a href="#常见问题">常见问题</a> ·
  <a href="#许可与致谢">许可与致谢</a>
</p>

> [!IMPORTANT]
> 本项目是**非官方社区本地补丁脚本仓库**，不包含也不分发 Liner 原始安装包或修改后的 `app.asar`。请先从 [Liner 官方 Releases](https://github.com/tryliner/desktop/releases) 安装客户端，再使用本仓库脚本在本机完成增强。

---

## 功能一览

| 模块 | 核心能力 | 亮点细节 |
| --- | --- | --- |
| **简体中文汉化** | 完整覆盖界面 **1,708 条**文案 | 自动定位语言 bundle；中文系统默认生效，仍可在「设置 → 语言」随时切回官方 11 种语言 |
| **歌词增强回退** | 官方无词时自动回退 **网易云音乐 → LRCLIB** | 沿用 Liner 原有缓存与滚动同步；智能识别 `Live` / `演唱会` / `现场` 后缀并优先匹配现场版歌词 |
| **歌单导入增强** | 支持 **网易云音乐 / QQ 音乐** 公开歌单 | 支持直接粘贴整段分享文案自动提取链接，走 Liner 原生曲库匹配与审核建单流程 |
| **内置任务栏胶囊** | 内置 [melos-liner](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner) 瘦身伴生版 | 随 Liner 自动启停、隐藏独立托盘图标、仅锁定 Liner 来源；支持逐字擦亮、3D 展开面板、桌面黑胶卡片（多屏互斥）与 Liner 原生设置页开关 |

---

## 一键安装（推荐）

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/flow-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/flow-light.svg">
    <img src="assets/flow-light.svg" alt="一键安装流程：自动备份、四合一注入、部署瘦身胶囊、重启即用" width="100%">
  </picture>
</p>

### 准备工作
- **系统**：Windows 10（1809+）/ Windows 11（x64）
- **Liner**：已安装桌面版（测试版本 **2.2.0**，默认路径 `C:\Program Files\liner`）
- **Node.js**：v18 及以上（未安装时脚本会自动引导通过 `winget` 安装）

### 两步完成
1. 下载本仓库（`Code → Download ZIP` 解压，或 `git clone`）。
2. 双击根目录下的 <kbd>install-all.bat</kbd>，在 UAC 弹窗点击「是」。

脚本会在约 1 分钟内自动完成：
1. 首次自动备份原版 `app.asar` 到 `backup/app.asar.orig`（Liner 官方更新版本后会自动刷新备份）；
2. 解包并依次注入 **汉化 + 歌词回退 + 歌单导入 + 内置胶囊桥接（v2）**，重新打包写回；
3. 自动从 [melos-liner Releases](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner/releases/latest) 直链下载瘦身胶囊包 `Melos-Liner-Capsule-win-x64.zip`、严格校验 `SHA256SUMS.txt` 并解压到 `resources\capsule\`；
4. 自动以普通用户权限重新启动 Liner。

启动后即可在 Windows 任务栏看到逐字歌词胶囊；打开 Liner **「设置 → 悬浮窗」**，顶部已集成原生风格的 **「任务栏胶囊」** 卡片：
- **总开关**：一键开启或关闭内置任务栏胶囊；关闭后立即自动恢复下方 Liner 原版桌面悬浮窗；
- **打开胶囊设置**：直达 Melos 外观设置（材质、字体、频谱、逐字动画、桌面卡片等，右键点击任务栏胶囊同样可打开）。

### 一键完整还原
双击根目录下的 <kbd>restore-all.bat</kbd>，会自动关闭 Liner 与伴生胶囊、还原 `backup/app.asar.orig` 并彻底清理 `resources\capsule\`。

> [!TIP]
> **网络较慢 / 离线安装 / 按需模块**
> - **离线安装**：先手动从 [melos-liner Releases](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner/releases/latest) 下载 `Melos-Liner-Capsule-win-x64.zip`（及可选 `SHA256SUMS.txt`）放到 `install-all.bat` 同目录，脚本会自动识别离线包并跳过下载。
> - **镜像加速**：通过 `-DownloadProxy` 传入 GitHub 加速前缀：
>   ```powershell
>   powershell -ExecutionPolicy Bypass -File .\install-all.ps1 -DownloadProxy "https://你的加速前缀"
>   ```
> - **自定义安装**：支持 `-LinerDir "D:\Apps\liner"` 指定路径，或组合 `-SkipZh` / `-SkipLyrics` / `-SkipPlaylist` / `-SkipCapsule` 按需跳过任意模块。

---

## 模块详解

### 1. 简体中文汉化（`inject.js` + `zh_flat.json`）
- 仅向语言层新增 `zh` 语言包、调整默认回退并在语言选择器追加「简体中文」选项，不触碰核心播放逻辑。
- 如需切回英文或其他官方语言，直接在 Liner「设置 → 语言」中切换即可。

### 2. 歌词增强（`lyrics/`）
- 仅在官方后端返回 `not_found` 或请求失败时触发，不影响官方已有歌词，也不会对纯音乐误查。
- 依次查询 **网易云音乐** 与 **LRCLIB**，按歌名、歌手、时长打分匹配；标题或专辑含 `Live` / `演唱会` / `现场` 时优先匹配带现场标记的候选歌词。

### 3. 歌单导入增强（`playlist/`）
- 支持直接粘贴整段分享文案，自动提取公开歌单链接并走 Liner 原生曲库匹配与审核界面：
  - **网易云音乐**：`music.163.com/#/playlist?id=...`、`music.163.com/playlist?id=...`、`y.music.163.com/m/playlist?id=...`
  - **QQ 音乐**：`y.qq.com/n/ryqq/playlist/...`、`i.y.qq.com/n2/m/share/details/taoge.html?id=...`
- 短链接（如 `163cn.tv`）与私密歌单暂不支持。

### 4. 内置任务栏胶囊与本地桥接（`bridge/` + `melos-liner`）
- **无感伴生体验**：`liner_bridge_main_src.js` 随 Liner 自动拉起 `resources\capsule\AFMediaBar.exe --liner-embedded`，通过父进程 PID 与 stdin 控制通道同生共死；崩溃时自动指数退避重启，独立托盘图标默认隐藏。
- **拖动进度即时同步**：渲染层检测进度跳变（播放偏差 >400ms / 暂停 >250ms 立即推送），消除拖进度滞后。
- **智能悬浮窗切换**：仅在内置胶囊运行（或外部 Melos 活跃连接）时压制 Liner 原版悬浮窗，关闭胶囊后自动按 `overlay-settings.json` 恢复原悬浮窗。
- **最小安全边界**：桥接服务只绑定 `127.0.0.1`（端口 `23331–23335` 顺延），每次启动生成随机 48 位 hex token 写入 `%APPDATA%\@liner\client\liner-bridge.json`，所有接口均校验 token，`POST /control` 走严格白名单与 8KB 体积上限。
- **向下兼容**：支持从旧版 v1 桥接直接平滑升级到 v2；也可配合外部独立运行的 [melos-liner](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner) 使用。

---

## 手动分步与高级选项

<details>
<summary><strong>展开查看：手动解包 / 逐项注入命令（适用于自定义叠加或 macOS / Linux 参考）</strong></summary>

所有注入脚本均幂等可重复执行，若 Liner 升级导致锚点变更会立即明确报错，不静默产出坏包：

```powershell
# ① 解包官方原版 app.asar
npx --yes @electron/asar extract "C:\Program Files\liner\resources\app.asar" ./app_extracted

# ② 按需注入模块
node inject.js ./app_extracted
node lyrics/lyrics_inject.js ./app_extracted
node playlist/playlist_inject.js ./app_extracted
node bridge/bridge_inject.js ./app_extracted

# ③ 重新打包
npx --yes @electron/asar pack ./app_extracted app.asar
```

之后可手动将打包好的 `app.asar` 替换到 Liner 的 `resources\app.asar`，并将 [melos-liner Releases](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner/releases/latest) 中的 `Melos-Liner-Capsule-win-x64.zip` 解压到 `resources\capsule\`（或使用各子目录遗留的 `install.bat` / `restore.bat` 单独管理）。

</details>

---

## 仓库结构

```text
liner-zh-cn/
├── install-all.bat / install-all.ps1    # 推荐入口：一键备份、四合一注入、拉取并部署瘦身胶囊
├── restore-all.bat / restore-all.ps1    # 一键还原原始 app.asar 并清除 resources/capsule
├── inject.js / zh_flat.json             # 简体中文汉化注入脚本与 1708 条词库
├── lyrics/                              # 歌词回退补丁（网易云音乐 + LRCLIB）
├── playlist/                            # 歌单导入补丁（网易云音乐 + QQ 音乐）
├── bridge/                              # 本地桥接 v2、伴生胶囊管理器与设置页开关 UI 注入
└── assets/                              # 自适应深浅色横幅与流程图 SVG
```

---

## 常见问题

<details>
<summary><strong>Liner 官方更新后补丁失效了怎么办？</strong></summary>

Liner 升级会覆盖 `app.asar`。重新双击 <kbd>install-all.bat</kbd> 即可自动识别新版本、刷新原始备份并重新注入。若官方重构了 bundle 导致锚点报错，欢迎提 [Issue](https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/issues) 适配新版。

</details>

<details>
<summary><strong>想临时切回 Liner 原版悬浮窗需要卸载吗？</strong></summary>

不需要。在 Liner 打开 **「设置 → 悬浮窗」**，关掉顶部的 **「任务栏胶囊歌词（内置 Melos）」** 开关即可立即恢复下方原版悬浮窗，随时可再切回。

</details>

<details>
<summary><strong>瘦身胶囊删掉了什么？专注模式还能用吗？</strong></summary>

瘦身包仅剔除了专注模式里约 55.5 MiB 的三段背景视频（`water-4k.mp4`、`water.mp4`、`mist-loop.mp4`），完整保留了任务栏胶囊、3D 展开歌词面板、桌面黑胶卡片以及其余专注模式视觉资源（缺少视频时专注模式会自动退回静帧或渐变背景，不会报错）。

</details>

<details>
<summary><strong>Live / 演唱会歌曲的歌词有时对不上？</strong></summary>

补丁会优先匹配带 `Live` / `演唱会` / `现场` 标记的歌词，但不同场次的编曲时长可能存在差异：轻微偏差可用 Liner 自带的歌词偏移微调，差距较大时建议切换录音室版本。

</details>

<details>
<summary><strong>网易云 / QQ 音乐歌单导入失败？</strong></summary>

请确认歌单为**公开**状态、链接不是 `163cn.tv` 短链、已登录 Liner 账号，且当前网络可访问 `music.163.com` 与 `c.y.qq.com`。

</details>

---

## 许可与致谢

- 本仓库的翻译数据与补丁脚本可自由使用、修改与学习；Liner 本体受其 [官方许可](https://github.com/tryliner/desktop/blob/main/LICENSE) 约束。
- 伴生任务栏胶囊来自配套仓库 **[melos-liner](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner)**（基于 [Yourkaikai/Melos](https://github.com/Yourkaikai/Melos)），以独立的 **GPL-3.0-or-later** 进程方式通过本地回环接口与 Liner 协作。
- 感谢 **[Liner](https://github.com/tryliner/desktop)**、**[Melos](https://github.com/Yourkaikai/Melos)** 与 **[@electron/asar](https://github.com/electron/asar)**。

---

<p align="center">
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/stargazers">
    <img src="https://img.shields.io/github/stars/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=for-the-badge&label=Star%20liner-zh-cn&color=D8422F&labelColor=1C1A17&logo=github&logoColor=white" alt="Star liner-zh-cn">
  </a>
  &nbsp;
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/melos-liner">
    <img src="https://img.shields.io/badge/%E9%85%8D%E5%A5%97%E8%83%B6%E5%9B%8A-melos--liner-27231F?style=for-the-badge&logo=github&logoColor=white" alt="melos-liner">
  </a>
</p>
