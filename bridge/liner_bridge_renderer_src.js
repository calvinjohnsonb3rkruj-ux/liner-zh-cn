// === LINER_BRIDGE_RENDERER_START ===
// ===== Liner Bridge + 内置任务栏胶囊设置项（渲染层 v2） =====
(function () {
  try {
    if (typeof window === `undefined` || !window.linerElectron || !window.linerElectron.linerBridgeUpdate || window.__linerBridgeV2) return;
    window.__linerBridgeV2 = true;
    var last = { at: 0, sig: `` };
    var lastPos = null;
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
      var jumped = false;
      if (lastPos && s.track && lastPos.trackId === s.track.id) {
        var expected = lastPos.playing ? lastPos.positionMs + (now - lastPos.at) * lastPos.rate : lastPos.positionMs;
        var threshold = lastPos.playing ? 400 : 250;
        if (Math.abs((s.positionMs || 0) - expected) > threshold) jumped = true;
      }
      if (!force && !jumped && sig === last.sig && now - last.at < 900) return;
      last.sig = sig; last.at = now;
      lastPos = s.track ? { trackId: s.track.id, positionMs: s.positionMs || 0, at: now, rate: s.playbackRate || 1, playing: s.status === `playing` } : null;
      try { window.linerElectron.linerBridgeUpdate(s); } catch (e) {}
    };
    Q.subscribe(function () { push(false); });
    yd.subscribe(function () { push(false); });
    setInterval(function () { push(true); }, 1000);
    push(true);
  } catch (e) {}
})();

function __LinerCapsuleSection({ searchQuery }) {
  var refState = (0, X.useState)({ loaded: false, installed: false, enabled: true, running: false, externalConnected: false, busy: false });
  var st = refState[0], setSt = refState[1];

  var refresh = (0, X.useCallback)(function () {
    var api = typeof window !== `undefined` && window.linerElectron;
    if (!api || typeof api.linerCapsuleGetState !== `function`) {
      setSt(function (prev) { return Object.assign({}, prev, { loaded: true, installed: false }); });
      return;
    }
    api.linerCapsuleGetState().then(function (res) {
      if (res && typeof res === `object`) {
        setSt(function (prev) {
          return Object.assign({}, prev, {
            loaded: true,
            installed: !!res.installed,
            enabled: !!res.enabled,
            running: !!res.running,
            externalConnected: !!res.externalConnected,
            busy: false
          });
        });
      }
    }).catch(function () {
      setSt(function (prev) { return Object.assign({}, prev, { loaded: true, busy: false }); });
    });
  }, []);

  (0, X.useEffect)(function () {
    refresh();
    var onFocus = function () { refresh(); };
    window.addEventListener(`focus`, onFocus);
    var timer = setInterval(refresh, 3000);
    return function () {
      window.removeEventListener(`focus`, onFocus);
      clearInterval(timer);
    };
  }, [refresh]);

  var onToggle = function (next) {
    var api = typeof window !== `undefined` && window.linerElectron;
    if (!api || typeof api.linerCapsuleSetEnabled !== `function`) return;
    setSt(function (prev) { return Object.assign({}, prev, { enabled: !!next, busy: true }); });
    api.linerCapsuleSetEnabled(!!next).then(function (res) {
      if (res && typeof res === `object`) {
        setSt({
          loaded: true,
          installed: !!res.installed,
          enabled: !!res.enabled,
          running: !!res.running,
          externalConnected: !!res.externalConnected,
          busy: false
        });
      } else {
        refresh();
      }
    }).catch(function () { refresh(); });
  };

  var onOpenSettings = function () {
    var api = typeof window !== `undefined` && window.linerElectron;
    if (api && typeof api.linerCapsuleOpenSettings === `function`) {
      api.linerCapsuleOpenSettings().catch(function () {});
    }
  };

  var desc = !st.loaded
    ? `正在检测内置任务栏胶囊状态...`
    : !st.installed
      ? (st.externalConnected
          ? `未检测到内置组件，但当前有外部 Melos 正在通过桥接连接。如需一键内置，请运行 install-all.bat。`
          : `未检测到内置胶囊组件（resources/capsule/AFMediaBar.exe），请运行 install-all.bat 安装。`)
      : st.enabled
        ? (st.running
            ? `已启用并运行中，在 Windows 任务栏显示逐字歌词胶囊（已自动隐藏下方原版悬浮窗，独立托盘图标已隐藏）。`
            : `已启用，胶囊进程未在运行（可关闭后再打开开关重新拉起）。`)
        : `已关闭，下方 Liner 原版桌面悬浮窗可正常使用。`;

  var rows = [
    (0, Z.jsx)(KP, {
      title: `任务栏胶囊歌词（内置 Melos）`,
      description: desc,
      searchQuery: searchQuery,
      control: (0, Z.jsx)(Zt, {
        checked: !!(st.installed && st.enabled),
        disabled: !st.installed || st.busy,
        onChange: onToggle
      })
    }, `liner-capsule-toggle`)
  ];

  if (st.installed && st.enabled) {
    rows.push(
      (0, Z.jsx)(KP, {
        title: `胶囊外观与歌词设置`,
        description: `调整任务栏胶囊材质、字体、频谱、逐字动画与桌面黑胶卡片（右键点击胶囊也可打开）。`,
        searchQuery: searchQuery,
        control: (0, Z.jsx)(`button`, {
          type: `button`,
          onClick: onOpenSettings,
          className: `h-[30px] px-[12px] rounded-control border border-border-subtle bg-bg-surface-hover hover:opacity-90 text-[12px] font-[500] text-text-primary cursor-pointer transition-opacity`,
          children: `打开胶囊设置`
        })
      }, `liner-capsule-settings`)
    );
  }

  return (0, Z.jsx)(qP, { label: `任务栏胶囊`, children: rows });
}
// === LINER_BRIDGE_RENDERER_END ===
