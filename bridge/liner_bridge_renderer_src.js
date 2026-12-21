// ===== Liner Bridge for Melos（渲染层状态上报） =====
(function () {
  try {
    if (typeof window === `undefined` || !window.linerElectron || !window.linerElectron.linerBridgeUpdate || window.__linerBridgeV1) return;
    window.__linerBridgeV1 = true;
    var last = { at: 0, sig: `` };
    var build = function () {
      var ps = Q.getState();
      var ls = yd.getState();
      var t = ps.currentTrack || null;
      var artist = ``;
      if (t) {
        if (typeof t.artists === `string`) artist = t.artists;
        else if (typeof t.artist === `string`) artist = t.artist;
        else if (Array.isArray(t.artistList) && t.artistList.length) artist = t.artistList.map(function (a) { return typeof a === `string` ? a : (a && a.name) || ``; }).filter(Boolean).join(`, `);
      }
      var album = t ? (typeof t.album === `string` ? t.album : (t.album && t.album.title) || t.albumTitle || ``) : ``;
      var lyrics = null;
      if (t && ls && ls.currentLyricsTrackId === t.id) {
        var lines = Array.isArray(ls.syncedLines) ? ls.syncedLines : [];
        if (lines.length) {
          lyrics = { trackId: t.id, synced: true, lines: lines.map(function (l) {
            var o = { timeMs: l.timeMs, durationMs: l.durationMs, text: l.text || ``, isInstrumental: !!l.isInstrumental };
            if (Array.isArray(l.words) && l.words.length) o.words = l.words.map(function (w) { return { timeMs: w.timeMs, endMs: w.endMs, text: w.text || ``, isBackground: !!w.isBackground }; });
            return o;
          }) };
        } else if (typeof ls.plainLyrics === `string` && ls.plainLyrics.trim()) {
          lyrics = { trackId: t.id, synced: false, lines: ls.plainLyrics.split(/\r?\n/).map(function (x) { return { text: x }; }) };
        }
      }
      return {
        status: ps.status || `idle`,
        track: t ? { id: t.id, title: t.title || ``, artist: artist, album: album, coverUrl: t.coverUrl || ``, durationMs: ps.durationMs || t.durationMs || 0 } : null,
        positionMs: ps.positionMs || 0,
        positionAt: Date.now(),
        playbackRate: ps.playbackRate > 0 ? ps.playbackRate : 1,
        durationMs: ps.durationMs || (t && t.durationMs) || 0,
        volume: ps.volume,
        isLiked: false,
        lyrics: lyrics,
        updatedAt: Date.now()
      };
    };
    var push = function (force) {
      var now = Date.now();
      var s;
      try { s = build(); } catch (e) { return; }
      var sig = (s.track ? s.track.id : ``) + `|` + s.status + `|` + (s.lyrics ? (s.lyrics.trackId + `:` + s.lyrics.lines.length) : ``);
      if (!force && sig === last.sig && now - last.at < 900) return;
      last.sig = sig; last.at = now;
      try { window.linerElectron.linerBridgeUpdate(s); } catch (e) {}
    };
    Q.subscribe(function () { push(false); });
    yd.subscribe(function () { push(false); });
    setInterval(function () { push(true); }, 1000);
    push(true);
  } catch (e) {}
})();
