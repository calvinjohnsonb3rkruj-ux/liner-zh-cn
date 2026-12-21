// Liner 本地桥接注入脚本（为 Melos 提供状态接口 + 播控转发 + 关闭原悬浮窗，127.0.0.1 + 随机 token）
// 用法：node bridge_inject.js <解包后的 app 目录>
//   例：node bridge_inject.js ./app_extracted
//
// 前置：解包当前 app.asar（通常是已含汉化 + 歌词增强 + 歌单导入的版本）：
//   npx @electron/asar extract "C:\Program Files\liner\resources\app.asar" ./app_extracted
//
// 本脚本会：
//   1. preload.cjs：暴露 linerBridgeUpdate（渲染层 → 主进程上报状态）
//   2. 渲染层 player bundle：订阅播放/歌词 store，把曲目、进度、逐字歌词推给主进程
//   3. main.js：监听 liner-bridge:state，启动 127.0.0.1 本地 HTTP 接口：
//      - GET  /health   （需 token）返回端口与是否已有状态
//      - GET  /state    （需 token）返回当前曲目、播放状态、进度、歌词（含逐字时间轴）
//      - POST /control  （需 token）转发播控动作（togglePlay/play/pause/next/prev/seek/...）到主窗口
//      - 随机 token 写入 userData/liner-bridge.json，随进程启动重新生成
//      - 仅监听 127.0.0.1；并关闭 Liner 原桌面悬浮窗（由 Melos 任务栏胶囊取代）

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

// ---------- 1) preload ----------
let pre = fs.readFileSync(preloadPath, 'utf8');
if (pre.includes('linerBridgeUpdate')) {
  console.log('[跳过] preload 已包含 linerBridgeUpdate');
} else {
  pre = replaceOnce(
    pre,
    'overlayUpdateState:t=>{e.ipcRenderer.send(`overlay:update-state`,t)}',
    'overlayUpdateState:t=>{e.ipcRenderer.send(`overlay:update-state`,t)},linerBridgeUpdate:t=>{e.ipcRenderer.send(`liner-bridge:state`,t)}',
    'preload 增加 linerBridgeUpdate'
  );
  fs.writeFileSync(preloadPath, pre, 'utf8');
  console.log('[OK] preload 已暴露 linerBridgeUpdate');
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
if (player.includes('__linerBridgeV1')) {
  console.log('[跳过] player bundle 已包含状态上报代码');
} else {
  const rendererSrc = fs.readFileSync(rendererSrcPath, 'utf8');
  const origLen = player.length;
  player = player + '\n' + rendererSrc + '\n';
  fs.writeFileSync(playerPath, player, 'utf8');
  console.log('[OK] player bundle 已注入状态上报:', playerName, '(+' + (player.length - origLen) + ' 字符)');
}

// ---------- 3) main.js ----------
let m = fs.readFileSync(mainPath, 'utf8');
if (m.includes('__linerBridgeHttp')) {
  console.log('[跳过] main.js 已包含本地状态接口');
} else {
  const mainSrc = fs.readFileSync(mainSrcPath, 'utf8');
  m = m + '\n' + mainSrc + '\n';
  fs.writeFileSync(mainPath, m, 'utf8');
  console.log('[OK] main.js 已注入本地状态接口（127.0.0.1:23331-23335，随机 token）');
}

console.log('');
console.log('下一步：重新打包 app.asar');
console.log('  npx @electron/asar pack ' + appDir + ' app.asar');
