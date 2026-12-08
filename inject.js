// Liner 桌面端简体中文汉化注入脚本
// 用法：node inject.js <解包后的 app 目录>
//   例：node inject.js ./app_extracted
//
// 前置：先用 @electron/asar 解包 app.asar：
//   npx @electron/asar extract "C:\Program Files\liner\resources\app.asar" ./app_extracted
//
// 本脚本会：
//   1. 自动在 dist/assets/*.js 中定位含翻译数据的 bundle（dm={en:...）
//   2. 把 zh 加入支持语言列表
//   3. 注入完整中文翻译（zh_flat.json，需与本脚本同目录）
//   4. 把默认语言回退改为中文
//   5. 在语言选择器加入「简体中文」选项

const fs = require('fs');
const path = require('path');

const appDir = process.argv[2];
if (!appDir) {
  console.error('用法：node inject.js <解包后的 app 目录>');
  process.exit(1);
}

const assetsDir = path.join(appDir, 'dist', 'assets');
if (!fs.existsSync(assetsDir)) {
  console.error('未找到 dist/assets 目录，请确认解包目录正确：', assetsDir);
  process.exit(1);
}

// 1. 读取中文翻译数据（扁平结构，key 用点号分隔）
const zhFlatPath = path.join(__dirname, 'zh_flat.json');
if (!fs.existsSync(zhFlatPath)) {
  console.error('未找到 zh_flat.json，请将其放在本脚本同目录。');
  process.exit(1);
}
const zhFlat = JSON.parse(fs.readFileSync(zhFlatPath, 'utf8'));

// 构建嵌套 zh 对象
const zh = {};
for (const [k, v] of Object.entries(zhFlat)) {
  const parts = k.split('.');
  let cur = zh;
  for (let i = 0; i < parts.length - 1; i++) {
    cur[parts[i]] = cur[parts[i]] || {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = v;
}
const zhJson = JSON.stringify(zh);

// 2. 自动定位含翻译数据的 bundle
const files = fs.readdirSync(assetsDir).filter(f => f.endsWith('.js'));
let bundlePath = null;
for (const f of files) {
  const p = path.join(assetsDir, f);
  const content = fs.readFileSync(p, 'utf8');
  if (content.includes('dm={en:{')) {
    bundlePath = p;
    break;
  }
}
if (!bundlePath) {
  console.error('未找到含翻译数据的 bundle（dm={en:{）。Liner 版本可能已变化，注入锚点需更新。');
  process.exit(1);
}
console.log('定位到 bundle:', path.basename(bundlePath));

let s = fs.readFileSync(bundlePath, 'utf8');
const origLen = s.length;

// 已汉化检测
if (s.includes('label:`简体中文`') || s.includes('`zh`')) {
  console.error('该 bundle 似乎已注入过中文，请使用未修改的原版 bundle。');
  process.exit(1);
}

function replaceOnce(oldStr, newStr, label) {
  const idx = s.indexOf(oldStr);
  if (idx < 0) {
    console.error('!! 未找到锚点:', label);
    console.error('   Liner 版本可能已变化，此补丁需更新对应锚点字符串。');
    process.exit(1);
  }
  s = s.slice(0, idx) + newStr + s.slice(idx + oldStr.length);
  console.log('OK:', label);
}

// 3. 把 zh 加入 SUPPORTED_LOCALES
replaceOnce(
  'im=[`en`,`ru`,`uk`,`es`,`de`,`it`,`fr`,`pl`,`tr`,`pt`,`id`]',
  'im=[`en`,`ru`,`uk`,`es`,`de`,`it`,`fr`,`pl`,`tr`,`pt`,`id`,`zh`]',
  'SUPPORTED_LOCALES 加入 zh'
);

// 4. 默认语言回退 ru -> zh
replaceOnce(
  'function um(){if(typeof window>`u`)return`ru`;let e=window.navigator.languages??[window.navigator.language];for(let t of e){let e=t.slice(0,2).toLowerCase();if(sm(e))return e;if(om[e])return om[e]}return`ru`}',
  'function um(){if(typeof window>`u`)return`zh`;let e=window.navigator.languages??[window.navigator.language];for(let t of e){let e=t.slice(0,2).toLowerCase();if(sm(e))return e;if(om[e])return om[e]}return`zh`}',
  '默认语言回退改为 zh'
);

// 5. 注入 zh 到 dm 翻译对象
function findMatchingBrace(str, openIdx) {
  let depth = 0, i = openIdx, n = str.length, inStr = null;
  while (i < n) {
    const c = str[i];
    if (inStr) {
      if (inStr === '`') { if (c === '\\') { i += 2; continue; } if (c === '`') inStr = null; }
      else { if (c === '\\') { i += 2; continue; } if (c === inStr) inStr = null; }
      i++;
      continue;
    }
    if (c === '`' || c === '"' || c === "'") { inStr = c; i++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return i; }
    i++;
  }
  return -1;
}
const dmAssign = s.indexOf('dm={');
if (dmAssign < 0) {
  console.error('!! 未找到 dm={ 翻译对象。');
  process.exit(1);
}
const dmOpen = dmAssign + 3;
const dmClose = findMatchingBrace(s, dmOpen);
const insert = ',zh:' + zhJson;
s = s.slice(0, dmClose) + insert + s.slice(dmClose);
console.log('OK: 注入 zh 翻译数据（', Object.keys(zhFlat).length, '条）');

// 6. 语言选择器加入「简体中文」
replaceOnce(
  'name:`flag-indonesia`,width:16})}]',
  'name:`flag-indonesia`,width:16})},{value:`zh`,label:`简体中文`,icon:(0,i.jsx)(Em,{name:`flag-china`,width:16})}]',
  '语言选择器加入简体中文'
);

console.log('总长度变化:', s.length - origLen, '字符');
fs.writeFileSync(bundlePath, s, 'utf8');
console.log('写入完成:', bundlePath);
console.log('');
console.log('下一步：重新打包 app.asar');
console.log('  npx @electron/asar pack ' + appDir + ' app.asar');
