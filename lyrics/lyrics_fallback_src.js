// ===== Liner 中文歌词回退补丁 v1 =====
// 官方后端未返回歌词时，依次尝试：网易云音乐 → LRCLIB
// 生成的候选对象会并入 Liner 原有歌词管线（缓存 / 滚动同步 / 候选切换）。
var __linerLyricsNorm = function (s) {
  return String(s || ``).toLowerCase().replace(/[\s\-_()（）\[\]【】·.,，。!！?？'"“”‘’、:：/\\&+~]/g, ``);
};
var __linerLyricsSim = function (a, b) {
  a = __linerLyricsNorm(a); b = __linerLyricsNorm(b);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.indexOf(b) >= 0 || b.indexOf(a) >= 0) return 0.85;
  if (a.length < 2 || b.length < 2) return 0;
  var grams = function (s) { var m = new Map(); for (var i = 0; i < s.length - 1; i++) { var g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  var A = grams(a), B = grams(b), inter = 0, na = 0, nb = 0;
  A.forEach(function (v, k) { na += v; var w = B.get(k) || 0; if (w) inter += Math.min(v, w); });
  B.forEach(function (v) { nb += v; });
  return na + nb > 0 ? (2 * inter) / (na + nb) : 0;
};
var __linerLyricsRank = function (cand, track) {
  var ts = __linerLyricsSim(cand.title, track.title);
  var as = __linerLyricsSim(cand.artist, track.artist);
  var ds = 0.6;
  if (cand.durationMs > 0 && track.durationMs > 0) {
    var d = Math.abs(cand.durationMs - track.durationMs);
    ds = d <= 2000 ? 1 : d <= 6000 ? 0.7 : d <= 12000 ? 0.4 : d <= 25000 ? 0.15 : 0;
  }
  var score = ts * 0.6 + as * 0.3 + ds * 0.1;
  var ok = ts >= 0.55 && (as >= 0.35 || ts >= 0.92);
  if (ok && cand.durationMs > 0 && track.durationMs > 0 && Math.abs(cand.durationMs - track.durationMs) > 45000 && ts < 0.95) ok = false;
  return { ok: ok, score: score };
};
var __linerLyricsQueries = function (track) {
  var title = String(track.title || ``).trim();
  var artist = String(track.artist || ``).trim();
  var clean = title.replace(/[（(\[【][^）)\]】]*[）)\]】]/g, ` `).replace(/\s+-\s+.*$/, ``).trim();
  var out = [];
  var push = function (q) { q = q.replace(/\s+/g, ` `).trim(); if (q && out.indexOf(q) < 0) out.push(q); };
  push(title + (artist ? ` ` + artist : ``));
  if (clean && clean !== title) push(clean + (artist ? ` ` + artist : ``));
  if (artist && title) push(artist + ` ` + title);
  return out.slice(0, 3);
};
var __linerLyricsFetchJson = async function (url, signal, timeoutMs) {
  var ac = new AbortController();
  var to = setTimeout(function () { ac.abort(); }, timeoutMs || 5000);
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
var __linerLyricsStats = function (content) {
  if (!content || typeof content !== `string`) return { useful: 0, synced: false };
  var lines = content.split(/\r?\n/);
  var useful = 0, synced = false;
  for (var i = 0; i < lines.length; i++) {
    var ln = lines[i].trim();
    if (!ln) continue;
    if (/\[\d{1,3}:\d{1,2}([.:]\d{1,3})?\]/.test(ln)) synced = true;
    var text = ln.replace(/\[[^\]]*\]/g, ``).trim();
    if (!text) continue;
    if (/^\[[a-z#]+:/i.test(ln)) continue;
    if (/^(作词|作曲|编曲|词|曲|詞|編曲|作詞|作曲)\s*[:：]/.test(text)) continue;
    useful++;
  }
  return { useful: useful, synced: synced };
};
var __linerLyricsMakeCandidate = function (provider, content) {
  var st = __linerLyricsStats(content);
  if (st.useful < 1) return null;
  var lineLevel = st.synced;
  return {
    provider: provider,
    syncLevel: lineLevel ? `line_level` : `plain`,
    quality: { total: Math.min(100, 50 + Math.min(50, st.useful)) },
    lyrics: { content: content, format: lineLevel ? `lrc` : `plain` }
  };
};
var __linerLyricsFromNetease = async function (track, signal) {
  var qs = __linerLyricsQueries(track);
  for (var qi = 0; qi < qs.length; qi++) {
    var s = await __linerLyricsFetchJson(`https://music.163.com/api/search/get?s=${encodeURIComponent(qs[qi])}&type=1&offset=0&limit=8`, signal, 5000);
    var songs = (s && s.result && s.result.songs) || [];
    if (!songs.length) continue;
    var ranked = [];
    for (var i = 0; i < songs.length; i++) {
      var so = songs[i];
      var artist = (so.artists || []).map(function (a) { return a.name; }).filter(Boolean).join(` / `) || ``;
      var rk = __linerLyricsRank({ title: so.name || ``, artist: artist, durationMs: so.duration || 0 }, track);
      if (rk.ok) ranked.push({ so: so, score: rk.score });
    }
    ranked.sort(function (a, b) { return b.score - a.score; });
    for (var j = 0; j < Math.min(ranked.length, 3); j++) {
      var id = ranked[j].so.id;
      var l = await __linerLyricsFetchJson(`https://music.163.com/api/song/lyric?id=${id}&lv=1&kv=1&tv=-1`, signal, 5000);
      var lrc = l && l.lrc && typeof l.lrc.lyric === `string` ? l.lrc.lyric : ``;
      if (!lrc) continue;
      var cand = __linerLyricsMakeCandidate(`网易云音乐`, lrc);
      if (cand) return cand;
    }
  }
  return null;
};
var __linerLyricsFromLrclib = async function (track, signal) {
  var qs = __linerLyricsQueries(track);
  for (var qi = 0; qi < qs.length; qi++) {
    var arr = await __linerLyricsFetchJson(`https://lrclib.net/api/search?q=${encodeURIComponent(qs[qi])}`, signal, 5000);
    if (!Array.isArray(arr) || !arr.length) continue;
    var ranked = [];
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      if (!it || it.instrumental) continue;
      var synced = typeof it.syncedLyrics === `string` && it.syncedLyrics.trim() ? it.syncedLyrics : ``;
      var plain = typeof it.plainLyrics === `string` && it.plainLyrics.trim() ? it.plainLyrics : ``;
      var content = synced || plain;
      if (!content) continue;
      var rk = __linerLyricsRank({ title: it.trackName || it.name || ``, artist: it.artistName || ``, durationMs: typeof it.duration === `number` ? it.duration * 1000 : 0 }, track);
      if (rk.ok) ranked.push({ content: content, score: rk.score });
    }
    ranked.sort(function (a, b) { return b.score - a.score; });
    if (ranked.length) {
      var cand = __linerLyricsMakeCandidate(`LRCLIB`, ranked[0].content);
      if (cand) return cand;
    }
  }
  return null;
};
var __linerFallbackLyrics = async function (track, signal) {
  try {
    if (!track || !track.title) return null;
    var q = { title: String(track.title || ``).trim(), artist: String(track.artist || ``).trim(), durationMs: Number(track.durationMs) || 0 };
    if (!q.title) return null;
    var deadline = new AbortController();
    var to = setTimeout(function () { deadline.abort(); }, 9000);
    var sig = signal ? (AbortSignal.any ? AbortSignal.any([signal, deadline.signal]) : signal) : deadline.signal;
    var r = null;
    try { r = await __linerLyricsFromNetease(q, sig); } catch (e) {}
    if (!r) { try { r = await __linerLyricsFromLrclib(q, sig); } catch (e) {} }
    clearTimeout(to);
    return r || null;
  } catch (e) { return null; }
};
