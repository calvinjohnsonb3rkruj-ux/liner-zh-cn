// ===== Liner 歌单导入增强补丁 v1（网易云音乐 / QQ 音乐） =====
// 复用 Liner 自带「导入歌单」管线：解析链接 → 拉取歌单曲目 → 交给原有目录匹配 / 审核 / 建歌单流程。
var __linerImportFetchJson = async function (url, signal, timeoutMs) {
  var ac = new AbortController();
  var to = setTimeout(function () { ac.abort(); }, timeoutMs || 12000);
  var sig = signal ? (AbortSignal.any ? AbortSignal.any([signal, ac.signal]) : signal) : ac.signal;
  try {
    var r = await fetch(url, { signal: sig, credentials: `omit`, headers: { Accept: `application/json, text/plain, */*` } });
    if (!r || !r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  } finally {
    clearTimeout(to);
  }
};
var __linerImportNeteaseId = function (u) {
  try {
    var url = new URL(u);
    var id = url.searchParams.get(`id`) || url.searchParams.get(`playlistId`);
    if (!id && url.hash) {
      var qi = url.hash.indexOf(`?`);
      if (qi >= 0) id = new URLSearchParams(url.hash.slice(qi + 1)).get(`id`);
    }
    if (!id) {
      var m = url.pathname.match(/\/playlist\/(\d+)/);
      if (m) id = m[1];
    }
    return id && /^\d+$/.test(String(id).trim()) ? String(id).trim() : null;
  } catch (e) {
    return null;
  }
};
var __linerImportQQId = function (u) {
  try {
    var url = new URL(u);
    var id = url.searchParams.get(`id`) || url.searchParams.get(`disstid`);
    if (!id) {
      var m = url.pathname.match(/\/playlist\/(\d+)/);
      if (m) id = m[1];
    }
    return id && /^\d+$/.test(String(id).trim()) ? String(id).trim() : null;
  } catch (e) {
    return null;
  }
};
var __linerImportNetease = async function (url, signal) {
  var id = __linerImportNeteaseId(url);
  if (!id) throw new Error(`无法从链接中识别网易云歌单 ID（示例：https://music.163.com/#/playlist?id=123456）`);
  var d = await __linerImportFetchJson(`https://music.163.com/api/v6/playlist/detail?id=${encodeURIComponent(id)}`, signal, 12000);
  var pl = d && d.playlist;
  if (!pl) throw new Error(`网易云歌单不存在或不是公开歌单（ID: ${id}）`);
  var ids = (pl.trackIds || []).map(function (x) { return x && x.id; }).filter(Boolean);
  var order = new Map();
  for (var oi = 0; oi < ids.length; oi++) order.set(String(ids[oi]), oi);
  var tracks = [];
  for (var i = 0; i < ids.length; i += 250) {
    var chunk = ids.slice(i, i + 250);
    var payload = JSON.stringify(chunk.map(function (x) { return { id: x }; }));
    var sd = await __linerImportFetchJson(`https://music.163.com/api/v3/song/detail?c=${encodeURIComponent(payload)}`, signal, 15000);
    var songs = (sd && sd.songs) || [];
    for (var s = 0; s < songs.length; s++) {
      var so = songs[s];
      var title = so && so.name ? String(so.name).trim() : ``;
      if (!title) continue;
      var artists = (so.ar || []).map(function (a) { return a && a.name; }).filter(Boolean);
      var tr = { sourceId: String(so.id), title: title, artists: artists };
      if (so.al && so.al.name) tr.album = so.al.name;
      if (so.dt) tr.durationMs = so.dt;
      tracks.push(tr);
    }
  }
  tracks.sort(function (a, b) { return (order.has(a.sourceId) ? order.get(a.sourceId) : 1e9) - (order.has(b.sourceId) ? order.get(b.sourceId) : 1e9); });
  if (!tracks.length) throw new Error(`网易云歌单里没有可导入的歌曲（ID: ${id}）`);
  var res = { source: `netease`, sourceUrl: url, title: pl.name || `网易云歌单`, tracks: tracks };
  if (pl.description && String(pl.description).trim()) res.description = String(pl.description).trim();
  return res;
};
var __linerImportQQ = async function (url, signal) {
  var id = __linerImportQQId(url);
  if (!id) throw new Error(`无法从链接中识别 QQ 音乐歌单 ID（示例：https://y.qq.com/n/ryqq/playlist/123456789）`);
  var api = `https://c.y.qq.com/qzone/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg?type=1&json=1&utf8=1&onlysong=0&disstid=${encodeURIComponent(id)}&format=json&inCharset=utf8&outCharset=utf-8&g_tk=5381`;
  var d = await __linerImportFetchJson(api, signal, 15000);
  var cd = d && d.cdlist && d.cdlist[0];
  if (!cd) throw new Error(`QQ 音乐歌单不存在或不是公开歌单（ID: ${id}）`);
  var tracks = [];
  var list = cd.songlist || [];
  for (var i = 0; i < list.length; i++) {
    var so = list[i];
    var title = so && so.songname ? String(so.songname).trim() : ``;
    if (!title) continue;
    var artists = (so.singer || []).map(function (a) { return a && a.name; }).filter(Boolean);
    var tr = { sourceId: String(so.songmid || so.songid || ``), title: title, artists: artists };
    if (so.albumname) tr.album = so.albumname;
    if (so.interval) tr.durationMs = so.interval * 1000;
    tracks.push(tr);
  }
  if (!tracks.length) throw new Error(`QQ 音乐歌单里没有可导入的歌曲（ID: ${id}）`);
  var res = { source: `qqmusic`, sourceUrl: url, title: cd.dissname || `QQ 音乐歌单`, tracks: tracks };
  if (cd.desc && String(cd.desc).trim()) res.description = String(cd.desc).trim();
  return res;
};
