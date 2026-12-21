<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.svg">
    <img src="assets/hero-light.svg" alt="Liner 简体中文汉化补丁" width="100%">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/%E7%BF%BB%E8%AF%91-1708%20%E6%9D%A1-D8422F?style=flat-square&labelColor=1C1A17" alt="翻译 1708 条">
  <img src="https://img.shields.io/badge/%E8%AF%AD%E8%A8%80-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-D8422F?style=flat-square&labelColor=1C1A17" alt="语言 简体中文">
  <img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-Windows-4A453F?style=flat-square&labelColor=1C1A17" alt="平台 Windows">
  <img src="https://img.shields.io/badge/Node.js-18%2B-4A453F?style=flat-square&labelColor=1C1A17" alt="Node.js 18+">
  <img src="https://img.shields.io/badge/%E7%B1%BB%E5%9E%8B-%E9%9D%9E%E5%AE%98%E6%96%B9-4A453F?style=flat-square&labelColor=1C1A17" alt="类型 非官方">
</p>

<p align="center">
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/stargazers"><img src="https://img.shields.io/github/stars/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=flat-square&label=%E6%98%9F%E6%A0%87&color=D8422F&labelColor=1C1A17" alt="星标"></a>
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/issues"><img src="https://img.shields.io/github/issues/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=flat-square&label=Issues&color=4A453F&labelColor=1C1A17" alt="Issues"></a>
  <img src="https://img.shields.io/github/last-commit/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=flat-square&label=%E6%9C%80%E8%BF%91%E6%8F%90%E4%BA%A4&color=4A453F&labelColor=1C1A17" alt="最近提交">
  <a href="https://github.com/tryliner/desktop"><img src="https://img.shields.io/badge/%E4%B8%8A%E6%B8%B8-tryliner%2Fdesktop-4A453F?style=flat-square&labelColor=1C1A17&logo=github&logoColor=white" alt="上游项目"></a>
</p>

<p align="center">
  为 <a href="https://github.com/tryliner/desktop"><strong>Liner</strong></a> 桌面音乐播放器提供的简体中文汉化补丁<br>
  <sub>完整翻译 · 自动定位 · 一键注入 · 随时还原</sub>
</p>

<p align="center">
  <a href="#特性">特性</a> ·
  <a href="#工作原理">工作原理</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#歌词增强可选">歌词增强</a> ·
  <a href="#歌单导入增强可选">歌单导入</a> ·
  <a href="#melos-胶囊可选">Melos 胶囊</a> ·
  <a href="#文件说明">文件说明</a> ·
  <a href="#注意事项">注意事项</a> ·
  <a href="#常见问题">常见问题</a> ·
  <a href="#许可">许可</a>
</p>

> [!IMPORTANT]
> 本项目是**非官方**社区汉化补丁，只提供翻译数据与注入脚本，**不包含、不分发** Liner 原始安装包或任何修改后的二进制文件。请先从 [官方 Releases](https://github.com/tryliner/desktop/releases) 下载并安装 Liner。

## 特性

- 🀄 **完整翻译** — 1708 条文案，覆盖 Liner 界面全部可见文本
- 🎯 **自动定位** — 脚本自动在 `app.asar` 中找到语言数据所在的 bundle，无需手工查找路径
- 🧩 **只改语言层** — 仅新增 `zh` 语言包与语言选项，不触碰播放等核心逻辑
- 🔁 **一键装 / 还原** — `install.bat` 与 `restore.bat` 成对提供，随时切回原版
- 🌐 **语言可切换** — 汉化后仍可在「设置 → 语言」中切回官方 11 种语言
- 🎵 **歌词增强（可选）** — 官方没有歌词的中文歌，自动回退查询网易云音乐 / LRCLIB，沿用原有缓存与滚动同步
- 📥 **歌单导入增强（可选）** — 粘贴网易云音乐 / QQ 音乐歌单链接即可导入，自动匹配 Liner 曲库并创建歌单
- 🖥️ **内置任务栏胶囊歌词（Melos 瘦身伴生版）** — 一键把 [melos-liner](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner) 内置进 Liner，打开 Liner 自动显示任务栏逐字歌词胶囊 / 桌面黑胶卡片、关闭 Liner 自动退出、隐藏独立托盘图标，可在 Liner「设置 → 悬浮窗」直接开关与打开胶囊外观设置
- 🛡️ **失效可感知** — Liner 更新导致锚点变化时，脚本会明确报错，而不是静默产出坏包

## 工作原理

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/flow-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/flow-light.svg">
    <img src="assets/flow-light.svg" alt="汉化流程：解包、注入中文、重新打包、替换生效" width="100%">
  </picture>
</p>

Liner 的界面文案被打包在 `app.asar` 内的一个 JS bundle 中，已支持 11 种语言，但没有中文。`inject.js` 只做四件事：

1. 把 `zh` 加入支持语言列表 `SUPPORTED_LOCALES`；
2. 写入 1708 条中文翻译；
3. 把默认语言回退改为中文（中文系统下自动生效）；
4. 在「设置 → 语言」中新增「简体中文」选项。

## 快速开始

### 一键全家桶安装（推荐：汉化 + 歌词增强 + 歌单导入 + 内置任务栏胶囊）

只需 **双击一个脚本**，无需手动解包、无需安装 .NET SDK、无需单独启动 Melos：

1. 安装 [Liner](https://github.com/tryliner/desktop/releases) 与 [Node.js 18+](https://nodejs.org/)（脚本检测到缺少 Node.js 时也会引导通过 `winget` 自动安装）。
2. 下载本仓库后，直接双击根目录的 <kbd>install-all.bat</kbd> 并允许管理员权限（UAC）。
3. 脚本会自动：
   - 首次备份原始 `app.asar` 到 `backup/app.asar.orig`（Liner 升级后会自动刷新备份）；
   - 解包并按顺序打入 **简体中文汉化 + 歌词增强 + 歌单导入 + 内置胶囊桥接（含设置开关 UI）**，重新打包写回；
   - 自动从 [melos-liner Releases](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner/releases/latest) 下载瘦身伴生包 `Melos-Liner-Capsule-win-x64.zip`、校验 `SHA256SUMS.txt`，部署到 `C:\Program Files\liner\resources\capsule\`；
   - 自动重启 Liner：任务栏胶囊随 Liner 自动启动与退出，不显示多余托盘图标，可在 Liner「设置 → 悬浮窗」顶部随时开关或打开胶囊外观设置。

> [!TIP]
> **离线 / 代理 / 自定义参数**：
> - 如果访问 GitHub 较慢，可先手动下载 `Melos-Liner-Capsule-win-x64.zip`（及可选的 `SHA256SUMS.txt`）放到 `install-all.bat` 同目录，脚本会自动识别离线包免下载；或命令行指定镜像前缀：
>   ```powershell
>   powershell -ExecutionPolicy Bypass -File .\install-all.ps1 -DownloadProxy "https://你的加速前缀"
>   ```
> - 可按需跳过任意模块：`-SkipZh`、`-SkipLyrics`、`-SkipPlaylist`、`-SkipCapsule`，或用 `-LinerDir "D:\你的路径\liner"` 指定自定义安装路径。
> - **一键完整还原**：双击根目录 <kbd>restore-all.bat</kbd>，会自动还原原始 `app.asar` 并清除 `resources\capsule\`。

### 环境要求

| 依赖 | 要求 |
| --- | --- |
| 系统 | Windows 10 / 11 |
| Liner | 已安装桌面版（默认路径 `C:\Program Files\liner`） |
| Node.js | v18 及以上（运行注入脚本与 `asar` 工具） |
| 权限 | 管理员权限（写入 `Program Files` 需 UAC 授权） |

### 手动分步生成汉化包（仅需汉化或自定义叠加）

**① 解包 `app.asar`**

```powershell
npx @electron/asar extract "C:\Program Files\liner\resources\app.asar" ./app_extracted
```

**② 注入中文翻译**

```powershell
node inject.js ./app_extracted
```

**③ 重新打包**

```powershell
npx @electron/asar pack ./app_extracted app.asar
```

### 安装与还原

1. 把**原始**的 `C:\Program Files\liner\resources\app.asar` 复制到脚本目录，重命名为 `app.asar.backup`（还原时要用）。
2. 把第 ③ 步打包好的 `app.asar` 也放到脚本目录。
3. 双击 <kbd>install.bat</kbd>，在 UAC 弹窗中点击「是」，看到 `[OK] Patch applied successfully.` 即完成。
4. 启动 Liner，界面即为简体中文。

想还原时，把 `app.asar.backup` 放在脚本目录，双击 <kbd>restore.bat</kbd> 即可。

## 歌词增强（可选）

Liner 的歌词来自官方后端聚合的若干歌词源，部分中文歌曲会返回「暂无歌词」。`lyrics/` 提供了歌词回退补丁：当官方返回 `not_found`（或请求失败）时，依次查询 **网易云音乐**（中文曲库最全）和 **LRCLIB**（开放歌词库），把命中的 LRC 作为候选源并入 Liner 原有歌词管线——滚动同步、缓存、候选切换都保持不变。

- 官方有歌词时完全不受影响；纯音乐（instrumental）不会被误查
- 按歌名 / 歌手 / 时长做相似度匹配，尽量避免配错歌词
- **Live / 演唱会版本优先匹配带现场标记的歌词**（歌名或专辑名含 `Live`、`演唱会`、`现场` 等），没有对应现场版时才退回录音室版
- 回退结果会写入 Liner 本地歌词缓存，无需重复请求

> [!NOTE]
> 演唱会（Live）/ 翻唱 / Remix 等特殊版本已做优先匹配，但不同场次的时长、编曲和歌词段落仍可能不同：可能匹配不到，或配到另一场 Live / 录音室版歌词导致时间轴对不上。遇到时可用 Liner 的歌词偏移（提前 / 延后）手动校准；歌曲标签里带 `(Live)`、`演唱会` 等字样有助于提高命中率。

### 使用方式（在汉化包基础上叠加）

完成上面的「三步生成汉化包」后，对同一个 `./app_extracted` 再执行：

```powershell
# ④ 注入歌词回退（网易云音乐 + LRCLIB）
node lyrics/lyrics_inject.js ./app_extracted

# ⑤ 重新打包为 app.asar
npx @electron/asar pack ./app_extracted app.asar
```

然后使用 `lyrics/` 目录下的 <kbd>install.bat</kbd> 安装（会请求管理员权限，并自动把当前 `app.asar` 备份为同目录的 `app.asar.backup`），想撤销时运行 `lyrics/restore.bat`。

> [!NOTE]
> 歌词补丁同时修改了渲染层（`dist/assets/ui-*.js` 中的 `streamLyrics`）与主进程（`dist-electron/main.js` 的 CORS 白名单），需要能访问 `music.163.com` 和 `lrclib.net`。

## 歌单导入增强（可选）

Liner 自带的「导入歌单」只支持 Spotify、YouTube、SoundCloud、Deezer、Apple Music。`playlist/` 把 **网易云音乐** 和 **QQ 音乐** 的歌单也接入了同一条导入管线：解析链接 → 拉取歌单曲目 → 走 Liner 原有的曲库匹配 / 审核 / 建歌单流程。

支持的链接：

| 来源 | 示例 |
| --- | --- |
| 网易云音乐 | `https://music.163.com/#/playlist?id=123456`、`https://music.163.com/playlist?id=123456`、`https://y.music.163.com/m/playlist?id=123456` |
| QQ 音乐 | `https://y.qq.com/n/ryqq/playlist/123456789`、`https://i.y.qq.com/n2/m/share/details/taoge.html?id=123456789` |

- 可以直接粘贴**整段分享文案**，脚本会自动提取其中的链接
- 歌单曲目会按原有流程逐首到 Liner 曲库中匹配（与官方导入一致）；匹配不到的会进入审核界面由你手动确认
- 歌单必须为**公开**歌单；私密歌单无法读取

### 使用方式（在汉化包基础上叠加，可与歌词增强一起）

```powershell
# ⑥ 注入歌单导入（网易云音乐 / QQ 音乐）
node playlist/playlist_inject.js ./app_extracted

# ⑦ 重新打包为 app.asar
npx @electron/asar pack ./app_extracted app.asar
```

然后使用 `playlist/` 目录下的 <kbd>install.bat</kbd> 安装（或沿用 `lyrics/install.bat`，效果相同），想撤销时运行对应的 `restore.bat`。

> [!NOTE]
> 歌单导入补丁会修改渲染层的导入管线（`dist/assets/ui-*.js` 中的 `Rq` / `Nq` / `fY`）、主进程 CORS 白名单与请求头（`c.y.qq.com` 需要注入 `Referer: https://y.qq.com/`），并更新「导入歌单」说明文案；需要能访问 `music.163.com` 和 `c.y.qq.com`。
> 短链接（如 `163cn.tv`）暂不支持，请使用歌单页面链接。

## Melos 胶囊（可选）

`bridge/` 让 **[Melos 修改版](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner)**（基于 [Yourkaikai/Melos](https://github.com/Yourkaikai/Melos) 的 fork）以**伴生内置方式**集成到 Liner 中，直接读取 Liner 的歌曲、进度（含拖动即时同步）和 **Liner 自己的歌词（含逐字时间轴）**，在任务栏胶囊 / 桌面卡片里显示并接管播控。

**效果**

- **一键内置体验**：配合根目录 `install-all.bat` 部署到 `resources/capsule/` 后，打开 Liner 自动拉起瘦身版任务栏胶囊（移除约 56 MB 专注模式背景视频、隐藏独立托盘图标、隔离配置目录、只连接 Liner 来源），关闭 Liner 时胶囊自动退出
- **原生设置集成**：在 Liner「设置 → 悬浮窗」顶部新增「任务栏胶囊」卡片，可一键开关胶囊或打开胶囊外观/歌词设置；**仅在胶囊运行时隐藏 Liner 原版悬浮窗**，关闭胶囊后自动恢复原版悬浮窗，随时切回
- **全功能同步与多屏互斥**：播放状态、进度、拖动跳进、倍速、曲名 / 歌手 / 专辑、封面与逐字歌词实时同步；把胶囊拖出任务栏变成桌面卡片时，所有屏幕上的任务栏原胶囊自动隐藏，拖回或关闭后恢复
- **本地回环安全边界**：接口只监听 `127.0.0.1`（端口 `23331–23335`，被占用时顺延），每次启动生成随机 token 写入 `%APPDATA%\@liner\client\liner-bridge.json`，只接受带 token 的请求；`GET /health`、`GET /state` 只读，`POST /control` 转发播控
- 测试版本：**Liner 2.2.0（Windows）**；Liner 更新后若 bundle 锚点变化，`bridge_inject.js` 会明确报错

> [!IMPORTANT]
> 推荐使用根目录 <kbd>install-all.bat</kbd> 一键完成全部补丁注入与瘦身胶囊部署。若只想手动叠加或配合外部独立编译的 **[melos-liner](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner)** 使用，可继续按下方手动顺序操作；旧版 v1 桥接用户也可直接运行新版 `bridge_inject.js` 或 `install-all.bat` 平滑升级到 v2。

### 完整安装顺序

汉化 → 歌词增强 → 歌单导入 → 桥接注入 → 安装 → 装 Melos 版。所有注入都在同一个解包目录里按顺序做完，最后只打包、安装一次：

```powershell
# ① 解包当前 app.asar（建议从官方原版解包；已装过旧补丁的话先还原或直接解包当前版本）
npx @electron/asar extract "C:\Program Files\liner\resources\app.asar" ./app_extracted

# ② 汉化
node inject.js ./app_extracted

# ③ 歌词增强（网易云音乐 + LRCLIB 回退）
node lyrics/lyrics_inject.js ./app_extracted

# ④ 歌单导入增强（网易云音乐 / QQ 音乐）
node playlist/playlist_inject.js ./app_extracted

# ⑤ 桥接注入（本地状态接口 + 播控转发 + 关闭原悬浮窗）
node bridge/bridge_inject.js ./app_extracted

# ⑥ 重新打包
npx @electron/asar pack ./app_extracted app.asar
```

然后把打包好的 `app.asar` 放到 `bridge/` 目录，双击 <kbd>bridge/install.bat</kbd> 安装（首次运行会自动把当前安装的 `app.asar`——即桥接注入前的版本——备份为 `bridge/app.asar.backup`），完全退出并重启 Liner。再从 [melos-liner](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner) 源码构建并运行 Melos，播放一首歌即可在任务栏胶囊看到 Liner 的曲目与歌词。

> [!NOTE]
> 四个补丁的注入脚本都可以重复执行（已注入会显示 `[跳过]`）。只装桥接也可以单独工作，但推荐按上面顺序一次性打好。
>
> 备份规则：根目录 / `lyrics/` / `playlist/` / `bridge/` 的 `install.bat` 都用**自己所在目录**的 `app.asar.backup`，且只在备份不存在时创建一次，之后不会被任何补丁的安装覆盖。所以带桥接的包请用 `bridge/install.bat` 安装、用 `bridge/restore.bat` 还原；若当初是用 `lyrics/install.bat` 或 `playlist/install.bat` 安装的，则用对应目录的 `restore.bat`（备份在那个目录里）。如果把多个补丁的 `install.bat` 放在同一个文件夹共用一份 `app.asar.backup`，这份备份是**第一次安装补丁前**的版本（通常为原版或汉化版），同样不含桥接，但还原时会把之后叠加的其他补丁一并回退。

### 原悬浮窗会被关闭，怎么恢复？

胶囊运行期间会自动隐藏 Liner 自带的桌面悬浮窗；想临时切回原悬浮窗时，直接打开 Liner「设置 → 悬浮窗」，关闭顶部的 **任务栏胶囊歌词（内置 Melos）** 开关即可立即恢复下方原版悬浮窗，无需卸载。

如果想彻底还原到官方原版 Liner（移除全部补丁与 `resources/capsule/`），双击根目录 <kbd>restore-all.bat</kbd> 即可；若当初是用子目录手动 `install.bat` 安装的，则运行对应目录的 `restore.bat`。

## 文件说明

| 文件 | 说明 |
| --- | --- |
| `install-all.bat` / `install-all.ps1` | **推荐入口**：一键自动备份、注入全部 4 项补丁、下载并校验部署瘦身伴生胶囊 |
| `restore-all.bat` / `restore-all.ps1` | 一键完整还原原始 `app.asar` 并移除 `resources/capsule/` |
| `zh_flat.json` | 完整简体中文翻译数据（1708 条），覆盖界面全部文案 |
| `inject.js` | 汉化注入脚本，自动定位翻译数据所在的 bundle 并注入中文 |
| `install.bat` | 一键安装脚本（需管理员权限，用于替换 `app.asar`） |
| `restore.bat` | 还原脚本，恢复为汉化前的原始 `app.asar` |
| `lyrics/lyrics_inject.js` | 歌词回退注入脚本：官方无歌词时回退查询网易云音乐、LRCLIB |
| `lyrics/lyrics_fallback_src.js` | 歌词回退实现源码（会被注入到渲染层 bundle） |
| `lyrics/install.bat` | 含歌词增强的 `app.asar` 安装脚本 |
| `lyrics/restore.bat` | 含歌词增强的 `app.asar` 还原脚本 |
| `playlist/playlist_inject.js` | 歌单导入注入脚本：让导入管线支持网易云音乐、QQ 音乐歌单链接 |
| `playlist/playlist_import_src.js` | 网易云 / QQ 音乐歌单解析实现（会被注入到渲染层 bundle） |
| `playlist/install.bat` | 含歌单导入的 `app.asar` 安装脚本 |
| `playlist/restore.bat` | 含歌单导入的 `app.asar` 还原脚本 |
| `bridge/bridge_inject.js` | 桥接注入脚本：为 Melos 提供本地状态接口（127.0.0.1 + 随机 token）与播控转发，并关闭 Liner 原悬浮窗 |
| `bridge/liner_bridge_main_src.js` | 主进程桥接源码：本地 HTTP 接口（`/health`、`/state`、`/control`）与悬浮窗关闭逻辑 |
| `bridge/liner_bridge_renderer_src.js` | 渲染层状态上报源码：把播放状态、进度与歌词推送给主进程 |
| `bridge/install.bat` | 含桥接的 `app.asar` 安装脚本 |
| `bridge/restore.bat` | 含桥接的 `app.asar` 还原脚本 |
| `assets/` | README 用的横幅与流程图（自适应深 / 浅色） |

## 注意事项

> [!WARNING]
> 注入依赖 Liner 构建产物中的特定字符串锚点。**若 Liner 更新后 bundle 结构发生变化，`inject.js`（以及 `lyrics/`、`playlist/`、`bridge/` 的注入脚本）可能失效**，此时脚本会给出明确报错并提示需要更新锚点。

> [!NOTE]
> 建议在替换前手动备份原始 `C:\Program Files\liner\resources\app.asar`；`restore.bat` 也依赖这份备份。

> [!CAUTION]
> 本补丁与 Liner 官方无关，属于对本地客户端文件的修改，请自行评估并承担使用风险。

## 常见问题

<details>
<summary><strong>汉化后想切回英文或其他语言？</strong></summary>

在 Liner 的「设置 → 语言」中直接选择其他语言即可，简体中文与官方 11 种语言并存。若想彻底恢复原版，运行 <kbd>restore.bat</kbd>。

</details>

<details>
<summary><strong>Liner 更新后汉化失效了？</strong></summary>

Liner 更新会覆盖 `app.asar`，需要重新执行「三步生成汉化包」并再次安装。如果更新后 bundle 结构变化导致 `inject.js` 报错，说明锚点需要更新，请提交 Issue。

</details>

<details>
<summary><strong>提示找不到文件或写入失败？</strong></summary>

- 写入失败：在 UAC 弹窗中点击「是」，或右键脚本选择「以管理员身份运行」。
- 找不到文件：Liner 可能安装在其他路径，请把 `install.bat` / `restore.bat` 中的 `C:\Program Files\liner\resources\app.asar` 改成实际路径。

</details>

<details>
<summary><strong>需要联网吗？</strong></summary>

只有首次运行 `npx @electron/asar` 需要联网下载工具；注入与打包本身都在本地完成。

</details>

<details>
<summary><strong>打了歌词补丁，某首歌还是没有歌词？</strong></summary>

歌词回退只在官方返回「无歌词」时触发，并按歌名 / 歌手 / 时长匹配网易云音乐与 LRCLIB。若仍缺失，可能是歌曲标签（标题、歌手）不规范导致匹配失败，先检查歌曲元数据；也可能是两个源都没有收录，欢迎带上「歌名 + 歌手」提交 [Issue](https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/issues)。

</details>

<details>
<summary><strong>演唱会 / Live 版本的歌词对不上或匹配不到？</strong></summary>

补丁会识别标题里的 `Live`、`演唱会`、`现场` 等标记，**优先匹配同样带现场标记的候选歌词**（歌名或专辑名含有标记即可，例如 `十年(Live)`、`DUO 陈奕迅2010演唱会`）；没有对应现场版时才退回录音室版。

但不同场次的 Live 在时长、编曲和歌词段落上差异很大，仍可能匹配不到，或配到另一场 Live / 录音室版导致时间轴对不上：

- 轻微错位：用 Liner 的歌词偏移（提前 / 延后）手动校准
- 提高命中率：保持歌曲标签里带有 `(Live)`、`演唱会` 等后缀
- 实在对不上：换录音室版本

</details>

<details>
<summary><strong>导入网易云 / QQ 音乐歌单失败或匹配不到歌？</strong></summary>

- 歌单必须是**公开**歌单，链接需包含歌单 ID（`163cn.tv` 等短链接暂不支持）
- 曲目会到 Liner 曲库（YouTube Music）中逐首匹配，曲库没有的歌曲会进入审核界面，可手动确认或跳过
- 若提示无法连接：确认网络能访问 `music.163.com`、`c.y.qq.com`
- 需要先登录 Liner 账号（导入的歌单会保存到你的 Liner 账号下）

</details>

<details>
<summary><strong>Melos 胶囊不显示 Liner 的歌曲 / 歌词，或点了没反应？</strong></summary>

- 确认 Melos 用的是 [本仓库配套的 fork 版本](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner)，上游原版没有 Liner 来源适配
- 确认按「完整安装顺序」打过桥接补丁（`node bridge/bridge_inject.js ./app_extracted`）并重启了 Liner；重启后 `%APPDATA%\@liner\client\liner-bridge.json` 应存在
- 确认 Liner 主窗口已登录且正在播放歌曲；桥接的歌词与播控依赖主窗口渲染层
- 若 Liner 版本不是 2.2.0，bundle 锚点可能变化，注入脚本会报「未找到锚点」

</details>

<details>
<summary><strong>支持 macOS / Linux 吗？</strong></summary>

`inject.js` 与翻译数据是跨平台的，但 `install.bat` / `restore.bat` 为 Windows 编写。macOS / Linux 用户可自行解包、注入、打包后替换对应路径下的 `app.asar`。

</details>

## 贡献与反馈

- 修正或补充翻译：编辑 `zh_flat.json` 后提交 PR
- 适配新版本锚点：更新 `inject.js` 中的定位逻辑
- 使用问题：提交 [Issue](https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/issues)

## 许可

翻译数据与脚本可自由使用、修改、分发。Liner 本身受其 [官方许可](https://github.com/tryliner/desktop/blob/main/LICENSE) 约束。

## 致谢

- [Liner](https://github.com/tryliner/desktop) — 优秀的开源桌面音乐播放器
- [Melos](https://github.com/Yourkaikai/Melos) — 开源任务栏音乐胶囊（本仓库配套的 [melos-liner](https://github.com/calvinjohnsonb3rkruj-ux/melos-liner) fork 的上游）
- [@electron/asar](https://github.com/electron/asar) — 解包与打包工具

---

<p align="center">
  <sub>如果这个补丁对你有帮助，欢迎点一个 ⭐</sub><br><br>
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/stargazers">
    <img src="https://img.shields.io/github/stars/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=for-the-badge&label=Star&color=D8422F&labelColor=1C1A17&logo=github&logoColor=white" alt="Star">
  </a>
</p>
