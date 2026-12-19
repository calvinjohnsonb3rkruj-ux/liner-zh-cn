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

### 环境要求

| 依赖 | 要求 |
| --- | --- |
| 系统 | Windows 10 / 11 |
| Liner | 已安装桌面版（默认路径 `C:\Program Files\liner`） |
| Node.js | v18 及以上（运行注入脚本与 `asar` 工具） |
| 权限 | 管理员权限（写入 `Program Files` 需 UAC 授权） |

### 三步生成汉化包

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

## 文件说明

| 文件 | 说明 |
| --- | --- |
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
| `assets/` | README 用的横幅与流程图（自适应深 / 浅色） |

## 注意事项

> [!WARNING]
> 汉化注入依赖 Liner 构建产物中的特定字符串锚点。**若 Liner 更新后 bundle 结构发生变化，`inject.js` 可能失效**，此时脚本会给出明确报错并提示需要更新锚点。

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
- [@electron/asar](https://github.com/electron/asar) — 解包与打包工具

---

<p align="center">
  <sub>如果这个补丁对你有帮助，欢迎点一个 ⭐</sub><br><br>
  <a href="https://github.com/calvinjohnsonb3rkruj-ux/liner-zh-cn/stargazers">
    <img src="https://img.shields.io/github/stars/calvinjohnsonb3rkruj-ux/liner-zh-cn?style=for-the-badge&label=Star&color=D8422F&labelColor=1C1A17&logo=github&logoColor=white" alt="Star">
  </a>
</p>
