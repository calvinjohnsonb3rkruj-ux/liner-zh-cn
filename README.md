# Liner 桌面端简体中文汉化补丁

[Liner](https://github.com/tryliner/desktop) 桌面音乐播放器的简体中文汉化补丁（非官方）。

> 本项目仅提供汉化方法与翻译数据，不包含、不分发 Liner 原始安装包或修改后的二进制。请从官方 [Releases](https://github.com/tryliner/desktop/releases) 下载安装包。

## 内容说明

| 文件 | 说明 |
| --- | --- |
| `zh_flat.json` | 完整简体中文翻译数据（1708 条），覆盖界面全部文案 |
| `inject.js` | 汉化注入脚本，自动定位翻译数据所在的 bundle 并注入中文 |
| `install.bat` | 一键安装脚本（需管理员权限，用于替换 `app.asar`） |
| `restore.bat` | 还原脚本，恢复为汉化前的原始 `app.asar` |

## 工作原理

Liner 的界面文案被打包进 `app.asar` 内的一个 JS bundle 中，支持 11 种语言，但未提供中文。本补丁通过 `inject.js`：

1. 把 `zh` 加入支持语言列表（`SUPPORTED_LOCALES`）；
2. 注入 1708 条中文翻译；
3. 把默认语言回退改为中文（中文系统会自动生效）；
4. 在「设置 → 语言」中新增「简体中文」选项。

## 使用方法

### 准备

- 已安装 [Node.js](https://nodejs.org/)（v18+）
- 已安装 Liner 桌面版（Windows）
- 已用管理员身份准备好替换 `app.asar` 的权限

### 步骤

```powershell
# 1. 解包 app.asar
npx @electron/asar extract "C:\Program Files\liner\resources\app.asar" ./app_extracted

# 2. 运行汉化注入脚本（脚本会自动定位 bundle）
node inject.js ./app_extracted

# 3. 重新打包为 app.asar
npx @electron/asar pack ./app_extracted app.asar
```

### 安装 / 还原

- 把打包好的 `app.asar` 放到与 `install.bat` 相同的目录，双击 `install.bat`（会弹出 UAC，点「是」）即可替换。
- 想还原：把原始 `app.asar` 重命名为 `app.asar.backup` 放到同目录，双击 `restore.bat`。

> 建议在替换前手动备份原始 `C:\Program Files\liner\resources\app.asar`。

## 注意事项

- 汉化注入依赖 Liner 构建产物中的特定字符串锚点。**若 Liner 更新后 bundle 结构变化，`inject.js` 可能失效**，此时会给出明确报错并提示需更新锚点。
- 中文界面在「设置 → 语言」中可切换回其他语言。
- 本补丁与 Liner 官方无关，请自行承担使用风险。

## 许可

翻译数据与脚本可自由使用、修改、分发。Liner 本身受其[官方许可](https://github.com/tryliner/desktop/blob/main/LICENSE)约束。
