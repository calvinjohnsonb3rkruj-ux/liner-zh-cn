// Liner 中文歌词增强补丁注入脚本（网易云音乐 + LRCLIB 回退）
// 用法：node lyrics_inject.js <解包后的 app 目录>
//   例：node lyrics_inject.js ./app_extracted
//
// 前置：先解包当前 app.asar（若已汉化，则解包的是汉化后的 app.asar）：
//   npx @electron/asar extract "C:\Program Files\liner\resources\app.asar" ./app_extracted
//
// 本脚本会：
//   1. 在 dist/assets 的 api bundle 中给 FK.streamLyrics 包一层回退逻辑：
//      官方后端返回 not_found（或请求失败）时，依次查询 网易云音乐 → LRCLIB，
//      把结果包装成 provider 候选继续走原有歌词管线（缓存 / 同步 / 候选切换）。
//   2. 在 dist-electron/main.js 的 CORS 白名单中加入 music.163.com、lrclib.net。

const fs = require('fs');
const path = require('path');

const appDir = process.argv[2] || path.join(__dirname, 'app_extracted');
const assetsDir = path.join(appDir, 'dist', 'assets');
const mainPath = path.join(appDir, 'dist-electron', 'main.js');
const fallbackSrcPath = path.join(__dirname, 'lyrics_fallback_src.js');

if (!fs.existsSync(assetsDir)) {
  console.error('未找到 dist/assets 目录：', assetsDir);
  process.exit(1);
}
if (!fs.existsSync(mainPath)) {
  console.error('未找到 dist-electron/main.js：', mainPath);
  process.exit(1);
}
if (!fs.existsSync(fallbackSrcPath)) {
  console.error('未找到 lyrics_fallback_src.js（需与本脚本同目录）');
  process.exit(1);
}

function replaceOnce(s, oldStr, newStr, label) {
  const first = s.indexOf(oldStr);
  if (first < 0) {
    console.error('!! 未找到锚点:', label);
    process.exit(1);
  }
  const second = s.indexOf(oldStr, first + 1);
  if (second >= 0) {
    console.error('!! 锚点不唯一:', label);
    process.exit(1);
  }
  return s.slice(0, first) + newStr + s.slice(first + oldStr.length);
}

// ---------- 1) 注入渲染层歌词回退 ----------
const bundleName = fs.readdirSync(assetsDir).find(f => {
  if (!f.endsWith('.js')) return false;
  const t = fs.readFileSync(path.join(assetsDir, f), 'utf8');
  return t.includes('var FK={async searchLyrics(') && t.includes(',async*streamLyrics(e,t,n,r){');
});
if (!bundleName) {
  console.error('未找到歌词 API bundle（var FK={async searchLyrics(）。Liner 版本可能已变化。');
  process.exit(1);
}
const bundlePath = path.join(assetsDir, bundleName);
let ui = fs.readFileSync(bundlePath, 'utf8');
const uiOrigLen = ui.length;

if (ui.includes('__linerFallbackLyrics')) {
  console.log('[跳过] 歌词回退代码已存在于', bundleName);
} else {
  const fallbackSrc = fs.readFileSync(fallbackSrcPath, 'utf8');

  // 1.1 在 FK 定义前插入回退辅助函数
  ui = replaceOnce(
    ui,
    'var FK={async searchLyrics(',
    fallbackSrc + '\nvar FK={async searchLyrics(',
    '插入回退辅助函数'
  );

  // 1.2 原 streamLyrics 改名为 __origStreamLyrics
  ui = replaceOnce(
    ui,
    ',async*streamLyrics(e,t,n,r){let i=n?.title.trim()&&n.artist.trim()?NK(n):{}',
    ',async*__origStreamLyrics(e,t,n,r){let i=n?.title.trim()&&n.artist.trim()?NK(n):{}',
    '重命名原 streamLyrics'
  );

  // 1.3 在 FK 对象内追加新的 streamLyrics 包装器
  const wrapper = '},async*streamLyrics(e,t,n,r){'
    + 'let __found=!1,__done=null;'
    + 'try{'
    + 'for await(let __ev of FK.__origStreamLyrics(e,t,n,r)){'
    + 'if(__ev&&__ev.type===`provider`&&__ev.status===`found`){__found=!0;yield __ev;continue}'
    + 'if(__ev&&__ev.type===`done`){__done=__ev;break}'
    + 'yield __ev;'
    + 'if(__ev&&__ev.type===`unchanged`)return'
    + '}'
    + '}catch(__err){'
    + 'if(__found)return;'
    + 'let __c=null;try{__c=await __linerFallbackLyrics(n,t)}catch{}'
    + 'if(__c){yield{type:`provider`,status:`found`,candidate:__c};yield{type:`done`,status:`found`};return}'
    + 'throw __err'
    + '}'
    + 'if(__found){if(__done)yield __done;return}'
    + 'if(__done&&__done.instrumental){yield __done;return}'
    + 'let __c=null;try{__c=await __linerFallbackLyrics(n,t)}catch{}'
    + 'if(__c){yield{type:`provider`,status:`found`,candidate:__c};yield{type:`done`,status:`found`};return}'
    + 'yield __done||{type:`done`,status:`not_found`}'
    + '}';
  const tailAnchor = 'yield*AK(o.body)}},IK=`POST /v1/playlists/:playlistId/items`';
  // wrapper 以 `}` 开头（闭合原 __origStreamLyrics 方法），以 `}` 结尾（闭合新方法）
  // 之后还需要一个 `}` 闭合 FK 对象，再回到原来的 `,IK=...`
  const tailNew = 'yield*AK(o.body)' + wrapper + '},IK=`POST /v1/playlists/:playlistId/items`';
  ui = replaceOnce(ui, tailAnchor, tailNew, '追加 streamLyrics 包装器');

  fs.writeFileSync(bundlePath, ui, 'utf8');
  console.log('[OK] 已注入歌词回退:', bundleName, '(+' + (ui.length - uiOrigLen) + ' 字符)');
}

// ---------- 2) 主进程 CORS 白名单 ----------
let m = fs.readFileSync(mainPath, 'utf8');
if (m.includes('"music.163.com"') && m.includes('"lrclib.net"')) {
  console.log('[跳过] main.js CORS 白名单已包含 music.163.com / lrclib.net');
} else {
  const anchor = '\t"genius.com",\n\t"r2.cloudflarestorage.com",';
  const repl = '\t"genius.com",\n\t"music.163.com",\n\t"lrclib.net",\n\t"r2.cloudflarestorage.com",';
  m = replaceOnce(m, anchor, repl, 'main.js CORS 白名单');
  fs.writeFileSync(mainPath, m, 'utf8');
  console.log('[OK] 已更新 main.js CORS 白名单（music.163.com、lrclib.net）');
}

console.log('');
console.log('下一步：重新打包 app.asar');
console.log('  npx @electron/asar pack ' + appDir + ' app.asar');
