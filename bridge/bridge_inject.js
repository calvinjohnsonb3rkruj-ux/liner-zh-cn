// Liner 本地桥接 + 内置任务栏胶囊注入脚本（v2，支持从 v1 平滑升级）
// 用法：node bridge_inject.js <解包后的 app 目录>
//   例：node bridge_inject.js ./app_extracted
//
// 本脚本会：
//   1. preload.cjs：暴露 linerBridgeUpdate + linerCapsuleGetState / SetEnabled / OpenSettings
//   2. 渲染层 player bundle：
//      - 订阅播放/歌词 store，带进度跳转实时检测，推送曲目、进度与逐字歌词给主进程
//      - 在 Liner「设置 → 悬浮窗」顶部注入原生风格的「任务栏胶囊」总开关与外观设置按钮
//   3. main.js：
//      - 启动 127.0.0.1:23331-23335 随机 token 本地桥接服务（/health、/state、/control）
//      - 自动拉起/关闭内置伴生胶囊（resources/capsule/AFMediaBar.exe，隐藏独立托盘图标）
//      - 仅在胶囊运行或外部 Melos 连接时隐藏原悬浮窗，关闭胶囊后自动恢复原悬浮窗

const fs = require('fs');
const path = require('path');

const appDir = process.argv[2] || path.join(__dirname, 'app_extracted');
const assetsDir = path.join(appDir, 'dist', 'assets');
const mainPath = path.join(appDir, 'dist-electron', 'main.js');
const preloadPath = path.join(appDir, 'dist-electron', 'preload.cjs');
const mainSrcPath = path.join(__dirname, 'liner_bridge_main_src.js');
const rendererSrcPath = path.join(__dirname, 'liner_bridge_renderer_src.js');

for (const p of [assetsDir, mainPath, preloadPath, mainSrcPath, rendererSrcPath]) {
  if (!fs.existsSync(p)) { console.error('缺少文件/目录:', p); process.exit(1); }
}

function replaceOnce(s, oldStr, newStr, label) {
  const first = s.indexOf(oldStr);
  if (first < 0) { console.error('!! 未找到锚点:', label); process.exit(1); }
  const second = s.indexOf(oldStr, first + 1);
  if (second >= 0) { console.error('!! 锚点不唯一:', label); process.exit(1); }
  return s.slice(0, first) + newStr + s.slice(first + oldStr.length);
}

function stripMarkedBlock(content, startMarker, endMarker) {
  const s = content.indexOf(startMarker);
  if (s < 0) return content;
  const e = content.indexOf(endMarker, s);
  if (e < 0) {
    console.error('!! 找到起始标记但未找到结束标记:', startMarker);
    process.exit(1);
  }
  return (content.slice(0, s).replace(/\s+$/, '') + '\n' + content.slice(e + endMarker.length).replace(/^\s+/, '')).trimEnd();
}

// ---------- 1) preload.cjs ----------
let pre = fs.readFileSync(preloadPath, 'utf8');
const PRELOAD_V2_APIS =
  'overlayUpdateState:t=>{e.ipcRenderer.send(`overlay:update-state`,t)},' +
  'linerBridgeUpdate:t=>{e.ipcRenderer.send(`liner-bridge:state`,t)},' +
  'linerCapsuleGetState:()=>e.ipcRenderer.invoke(`liner-capsule:get-state`),' +
  'linerCapsuleSetEnabled:t=>e.ipcRenderer.invoke(`liner-capsule:set-enabled`,!!t),' +
  'linerCapsuleOpenSettings:()=>e.ipcRenderer.invoke(`liner-capsule:open-settings`)';

const PRELOAD_V1_ANCHOR =
  'overlayUpdateState:t=>{e.ipcRenderer.send(`overlay:update-state`,t)},' +
  'linerBridgeUpdate:t=>{e.ipcRenderer.send(`liner-bridge:state`,t)}';
const PRELOAD_ORIG_ANCHOR =
  'overlayUpdateState:t=>{e.ipcRenderer.send(`overlay:update-state`,t)}';

if (pre.includes('linerCapsuleGetState')) {
  console.log('[跳过] preload 已包含 v2 胶囊 IPC 接口');
} else if (pre.includes(PRELOAD_V1_ANCHOR)) {
  pre = replaceOnce(pre, PRELOAD_V1_ANCHOR, PRELOAD_V2_APIS, 'preload 从 v1 升级到 v2');
  fs.writeFileSync(preloadPath, pre, 'utf8');
  console.log('[OK] preload 已从 v1 升级为 v2（含胶囊开关与设置接口）');
} else {
  pre = replaceOnce(pre, PRELOAD_ORIG_ANCHOR, PRELOAD_V2_APIS, 'preload 增加桥接与胶囊接口');
  fs.writeFileSync(preloadPath, pre, 'utf8');
  console.log('[OK] preload 已暴露桥接与胶囊控制接口');
}

// ---------- 2) 渲染层 player bundle ----------
const playerName = fs.readdirSync(assetsDir).find(f => {
  if (!f.endsWith('.js')) return false;
  const t = fs.readFileSync(path.join(assetsDir, f), 'utf8');
  return t.includes('var Q=Wn()(gr((e,t)=>({status:`idle`') && t.includes('var yd=Wn()(gr((e,t)=>({lyricsLoading:');
});
if (!playerName) {
  console.error('未找到 player bundle（含 Q / yd store）。Liner 版本可能已变化。');
  process.exit(1);
}
const playerPath = path.join(assetsDir, playerName);
let player = fs.readFileSync(playerPath, 'utf8');
const origPlayerLen = player.length;

// 2a) 在 OverlayTab 顶部注入「任务栏胶囊」设置卡片
const OVERLAY_TAB_ANCHOR =
  '(0,Z.jsxs)(`div`,{className:`flex flex-col gap-[28px]`,children:[(0,Z.jsxs)(qP,{children:[(0,Z.jsx)(KP,{title:t(`settings.overlay.enabled.title`)';
const OVERLAY_TAB_UI_MARKER = '/*__LINER_CAPSULE_UI_V2__*/';
if (player.includes(OVERLAY_TAB_UI_MARKER)) {
  console.log('[跳过] OverlayTab 已注入任务栏胶囊设置项');
} else {
  const replacement =
    '(0,Z.jsxs)(`div`,{className:`flex flex-col gap-[28px]`,children:[' +
    OVERLAY_TAB_UI_MARKER + '(0,Z.jsx)(__LinerCapsuleSection,{searchQuery:e}),' +
    '(0,Z.jsxs)(qP,{children:[(0,Z.jsx)(KP,{title:t(`settings.overlay.enabled.title`)';
  player = replaceOnce(player, OVERLAY_TAB_ANCHOR, replacement, 'OverlayTab 注入任务栏胶囊设置区');
  console.log('[OK] OverlayTab 已注入任务栏胶囊开关与设置入口');
}

// 2b) 注入/更新渲染层状态上报 + __LinerCapsuleSection 组件
const rendererSrc = fs.readFileSync(rendererSrcPath, 'utf8').trim();
const RENDERER_V2_START = '// === LINER_BRIDGE_RENDERER_START ===';
const RENDERER_V2_END = '// === LINER_BRIDGE_RENDERER_END ===';
const RENDERER_V1_MARKER = '// ===== Liner Bridge for Melos';

if (player.includes(RENDERER_V2_START)) {
  player = stripMarkedBlock(player, RENDERER_V2_START, RENDERER_V2_END) + '\n' + rendererSrc + '\n';
  console.log('[OK] player bundle 已刷新为最新 v2 渲染层桥接:', playerName);
} else if (player.includes(RENDERER_V1_MARKER)) {
  const v1Idx = player.indexOf(RENDERER_V1_MARKER);
  player = player.slice(0, v1Idx).trimEnd() + '\n' + rendererSrc + '\n';
  console.log('[OK] player bundle 已从 v1 升级为 v2:', playerName);
} else {
  player = player.trimEnd() + '\n' + rendererSrc + '\n';
  console.log('[OK] player bundle 已注入 v2 渲染层桥接:', playerName, '(+' + (player.length - origPlayerLen) + ' 字符)');
}
fs.writeFileSync(playerPath, player, 'utf8');

// ---------- 3) main.js ----------
let m = fs.readFileSync(mainPath, 'utf8');
const mainSrc = fs.readFileSync(mainSrcPath, 'utf8').trim();
const MAIN_V2_START = '// === LINER_BRIDGE_MAIN_START ===';
const MAIN_V2_END = '// === LINER_BRIDGE_MAIN_END ===';
const MAIN_V1_MARKER = 'import __linerBridgeHttp from "node:http";';

if (m.includes(MAIN_V2_START)) {
  m = stripMarkedBlock(m, MAIN_V2_START, MAIN_V2_END) + '\n' + mainSrc + '\n';
  console.log('[OK] main.js 已刷新为最新 v2 本地桥接与内置胶囊管理器');
} else if (m.includes(MAIN_V1_MARKER)) {
  const v1Idx = m.indexOf(MAIN_V1_MARKER);
  m = m.slice(0, v1Idx).trimEnd() + '\n' + mainSrc + '\n';
  console.log('[OK] main.js 已从 v1 升级为 v2 本地桥接与内置胶囊管理器');
} else {
  m = m.trimEnd() + '\n' + mainSrc + '\n';
  console.log('[OK] main.js 已注入 v2 本地桥接与内置胶囊管理器（127.0.0.1:23331-23335）');
}
fs.writeFileSync(mainPath, m, 'utf8');

console.log('');
console.log('下一步：重新打包 app.asar（或直接运行根目录 install-all.bat 一键完成打包与胶囊部署）');
console.log('  npx @electron/asar pack ' + appDir + ' app.asar');
