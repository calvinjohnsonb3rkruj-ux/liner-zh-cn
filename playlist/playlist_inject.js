// Liner 歌单导入增强补丁注入脚本（网易云音乐 / QQ 音乐）
// 用法：node playlist_inject.js <解包后的 app 目录>
//   例：node playlist_inject.js ./app_extracted
//
// 前置：先解包当前 app.asar（通常是已完成汉化 + 歌词增强的版本）：
//   npx @electron/asar extract "C:\Program Files\liner\resources\app.asar" ./app_extracted
//
// 本脚本会：
//   1. 在渲染层导入管线（dist/assets/ui-*.js）里：
//      - 让 Rq() 识别 music.163.com（网易云）、*.y.qq.com（QQ 音乐）歌单链接
//      - 让 Nq() 支持从整段分享文案中提取链接
//      - 注入两个歌单解析器并注册到 fY（复用原有目录匹配 / 审核 / 建歌单流程）
//   2. 在 dist-electron/main.js 中：
//      - CORS 白名单加入 c.y.qq.com、y.qq.com（music.163.com 已由歌词补丁加入）
//      - 给 c.y.qq.com 请求注入 Referer/Origin = https://y.qq.com（QQ 接口必需）
//   3. 更新界面文案（GlobalTooltip）里的「导入歌单」说明，提到网易云 / QQ 音乐

const fs = require('fs');
const path = require('path');

const appDir = process.argv[2] || path.join(__dirname, 'app_extracted');
const assetsDir = path.join(appDir, 'dist', 'assets');
const mainPath = path.join(appDir, 'dist-electron', 'main.js');
const srcPath = path.join(__dirname, 'playlist_import_src.js');

if (!fs.existsSync(assetsDir)) { console.error('未找到 dist/assets 目录：', assetsDir); process.exit(1); }
if (!fs.existsSync(mainPath)) { console.error('未找到 dist-electron/main.js：', mainPath); process.exit(1); }
if (!fs.existsSync(srcPath)) { console.error('未找到 playlist_import_src.js（需与本脚本同目录）'); process.exit(1); }

function replaceOnce(s, oldStr, newStr, label) {
  const first = s.indexOf(oldStr);
  if (first < 0) { console.error('!! 未找到锚点:', label); process.exit(1); }
  const second = s.indexOf(oldStr, first + 1);
  if (second >= 0) { console.error('!! 锚点不唯一:', label); process.exit(1); }
  return s.slice(0, first) + newStr + s.slice(first + oldStr.length);
}

// ---------- 1) 渲染层导入管线 ----------
const bundleName = fs.readdirSync(assetsDir).find(f => {
  if (!f.endsWith('.js')) return false;
  const t = fs.readFileSync(path.join(assetsDir, f), 'utf8');
  return t.includes('var fY={youtube:dY,deezer:oJ,');
});
if (!bundleName) {
  console.error('未找到歌单导入 API bundle（var fY={youtube:dY...）。Liner 版本可能已变化。');
  process.exit(1);
}
const bundlePath = path.join(assetsDir, bundleName);
let ui = fs.readFileSync(bundlePath, 'utf8');

if (ui.includes('__linerImportNetease')) {
  console.log('[跳过] 歌单导入解析器已存在于', bundleName);
} else {
  const importSrc = fs.readFileSync(srcPath, 'utf8');
  const origLen = ui.length;

  // 1.1 在 fY 定义前插入解析器与辅助函数
  ui = replaceOnce(
    ui,
    'var fY={youtube:dY,deezer:oJ,soundcloud:(e,t)=>wJ(e,{signal:t}),spotify:lY,apple_music:Qq};',
    importSrc + '\nvar fY={youtube:dY,deezer:oJ,soundcloud:(e,t)=>wJ(e,{signal:t}),spotify:lY,apple_music:Qq,netease:__linerImportNetease,qqmusic:__linerImportQQ};',
    '注册网易云 / QQ 音乐解析器'
  );

  // 1.2 Rq(): 识别网易云 / QQ 音乐域名
  ui = replaceOnce(
    ui,
    'if(Iq.includes(n)||n.endsWith(`.music.apple.com`))return`apple_music`;throw new Pq(`Unsupported import host: ${n}.`)',
    'if(Iq.includes(n)||n.endsWith(`.music.apple.com`))return`apple_music`;if(Lq(n,`music.163.com`))return`netease`;if(Lq(n,`y.qq.com`))return`qqmusic`;throw new Pq(`Unsupported import host: ${n}.`)',
    'Rq() 域名识别'
  );

  // 1.3 Nq(): 支持从分享文案中提取链接
  ui = replaceOnce(
    ui,
    'function Nq(e){let t=e.trim();return/^https?:\\/\\//i.test(t)?t:`https://${t}`}',
    'function Nq(e){let t=e.trim();if(!/^https?:\\/\\//i.test(t)){let m=t.match(/https?:\\/\\/[^\\s]+/i);t=m?m[0]:`https://${t}`}return t.replace(/[)）\\]】,，。;；]+$/,``)}',
    'Nq() 从分享文案提取链接'
  );

  fs.writeFileSync(bundlePath, ui, 'utf8');
  console.log('[OK] 已注入歌单导入解析器:', bundleName, '(+' + (ui.length - origLen) + ' 字符)');
}

// ---------- 2) 主进程 CORS + Referer ----------
let m = fs.readFileSync(mainPath, 'utf8');
let mainChanged = false;

if (!m.includes('"c.y.qq.com"')) {
  m = replaceOnce(
    m,
    '\t"lrclib.net",\n\t"r2.cloudflarestorage.com",',
    '\t"lrclib.net",\n\t"c.y.qq.com",\n\t"y.qq.com",\n\t"r2.cloudflarestorage.com",',
    'main.js CORS 白名单（c.y.qq.com / y.qq.com）'
  );
  mainChanged = true;
}
if (!m.includes('"*://c.y.qq.com/*"')) {
  m = replaceOnce(
    m,
    '\t\t"*://amp-api.music.apple.com/*",\n\t\t...wf',
    '\t\t"*://amp-api.music.apple.com/*",\n\t\t"*://c.y.qq.com/*",\n\t\t...wf',
    'onBeforeSendHeaders URL 过滤'
  );
  mainChanged = true;
}
if (!m.includes('e.url.includes("c.y.qq.com/")')) {
  m = replaceOnce(
    m,
    'let i = e.url.includes("music.apple.com/") ? "https://music.apple.com" : JC(e.url);',
    'let i = e.url.includes("music.apple.com/") ? "https://music.apple.com" : e.url.includes("c.y.qq.com/") ? "https://y.qq.com" : JC(e.url);',
    'onBeforeSendHeaders Origin/Referer 映射'
  );
  mainChanged = true;
}
if (mainChanged) {
  fs.writeFileSync(mainPath, m, 'utf8');
  console.log('[OK] 已更新 main.js（CORS 白名单 + QQ Referer 注入）');
} else {
  console.log('[跳过] main.js 已包含歌单导入相关配置');
}

// ---------- 3) 界面文案 ----------
const gtName = fs.readdirSync(assetsDir).find(f => f.startsWith('GlobalTooltip') && f.endsWith('.js'));
if (gtName) {
  const gtPath = path.join(assetsDir, gtName);
  let gt = fs.readFileSync(gtPath, 'utf8');
  let gtChanged = false;
  const zhOld = '从 Spotify 或 YouTube 导入已有歌单';
  const zhNew = '从 Spotify、YouTube、网易云音乐或 QQ 音乐导入已有歌单';
  if (gt.includes(zhOld)) { gt = gt.replace(zhOld, zhNew); gtChanged = true; console.log('[OK] 更新中文导入说明文案'); }
  const enOld = 'import_playlist_description:`Import an existing playlist from Spotify or YouTube`';
  const enNew = 'import_playlist_description:`Import an existing playlist from Spotify, YouTube, NetEase Cloud Music, or QQ Music`';
  if (gt.includes(enOld)) { gt = gt.replace(enOld, enNew); gtChanged = true; console.log('[OK] 更新英文导入说明文案'); }
  if (gtChanged) fs.writeFileSync(gtPath, gt, 'utf8');
  else if (!gt.includes(zhNew) && !gt.includes('NetEase Cloud Music')) console.log('[提示] 未找到导入说明文案锚点，已跳过');
  else console.log('[跳过] 导入说明文案已更新');
} else {
  console.log('[提示] 未找到 GlobalTooltip bundle，跳过文案更新');
}

console.log('');
console.log('下一步：重新打包 app.asar');
console.log('  npx @electron/asar pack ' + appDir + ' app.asar');
