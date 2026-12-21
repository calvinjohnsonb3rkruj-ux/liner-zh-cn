// === LINER_BRIDGE_MAIN_START ===
import __linerBridgeHttp from "node:http";
import __linerBridgeCrypto from "node:crypto";
import __linerBridgeCp from "node:child_process";
// ===== Liner 本地桥接 + 内置任务栏胶囊伴生管理（v2，仅 127.0.0.1 + 随机 token） =====
// 只读：GET /health、GET /state（当前曲目、播放状态、进度、歌词含逐字时间轴）
// 播控：POST /control（转发为 overlay:action 到主窗口渲染层，与 Liner 原悬浮窗同一通路）
// 内置胶囊：当 resources/capsule/AFMediaBar.exe 存在且开启时，随 Liner 自动拉起/退出，并仅在胶囊活跃时隐藏原悬浮窗
(function () {
  try {
    // 仅主实例启动本地桥接与伴生胶囊：用户再次点击桌面图标唤起 Liner 时，次实例拿不到单实例锁会立刻退出，
    // 绝不能启动监听或覆写 liner-bridge.json，否则会把正在运行的主实例桥接文件破坏导致胶囊断连。
    if (typeof I !== "undefined" && I && typeof I.hasSingleInstanceLock === "function" && !I.hasSingleInstanceLock()) {
      console.log("[liner-bridge] secondary Liner instance; skipping bridge & capsule init");
      return;
    }

    var PORTS = [23331, 23332, 23333, 23334, 23335];
    var MAX_BODY = 8192;
    var EXTERNAL_POLL_GRACE_MS = 5000;
    var CRASH_WINDOW_MS = 60000;
    var CRASH_BACKOFFS_MS = [2000, 5000, 10000];
    var latest = null;
    var latestSender = null;
    var token = __linerBridgeCrypto.randomBytes(24).toString("hex");
    var chosenPort = 0;
    var tokenFile = null;
    var lastStatePollAt = 0;

    var userDataDir = I.getPath("userData");
    var settingsFile = K.join(userDataDir, "liner-capsule-settings.json");
    var overlaySettingsFile = K.join(userDataDir, "overlay-settings.json");
    var capsuleDataDir = K.join(userDataDir, "capsule-data");
    var capsuleExe = K.join(process.resourcesPath || "", "capsule", "AFMediaBar.exe");

    function isCapsuleInstalled() {
      try { return !!(capsuleExe && U.existsSync(capsuleExe)); } catch (e) { return false; }
    }

    function readCapsuleEnabled() {
      try {
        if (!U.existsSync(settingsFile)) return true;
        var parsed = JSON.parse(U.readFileSync(settingsFile, "utf8"));
        if (parsed && typeof parsed.enabled === "boolean") return parsed.enabled;
      } catch (e) {}
      return true;
    }

    function saveCapsuleEnabled(enabled) {
      try {
        U.writeFileSync(settingsFile, JSON.stringify({ enabled: !!enabled, updatedAt: new Date().toISOString() }, null, 2), "utf8");
      } catch (e) {
        console.error("[liner-bridge] save capsule settings failed:", e && e.message);
      }
    }

    var capsuleEnabled = readCapsuleEnabled();
    var capsuleChild = null;
    var stoppingIntentionally = false;
    var quitting = false;
    var cleanedUp = false;
    var restartTimer = null;
    var pendingOpenSettings = false;
    var pendingOpenTimer = null;
    var crashTimestamps = [];
    var overlaySuppressed = false;

    function flushPendingOpenSettings() {
      if (!pendingOpenSettings || !capsuleChild) return;
      try {
        if (capsuleChild.stdin && !capsuleChild.stdin.destroyed && capsuleChild.stdin.writable) {
          capsuleChild.stdin.write("open-settings\n");
          pendingOpenSettings = false;
          if (pendingOpenTimer) { clearTimeout(pendingOpenTimer); pendingOpenTimer = null; }
        }
      } catch (e) {}
    }

    // ---- 仅在内置胶囊运行或外部 Melos 活跃轮询时抑制 Liner 原悬浮窗；关闭胶囊后自动恢复原悬浮窗 ----
    function restoreOriginalOverlay() {
      try {
        if (typeof $C === "undefined" || !$C) return;
        var saved = null;
        try {
          if (U.existsSync(overlaySettingsFile)) saved = JSON.parse(U.readFileSync(overlaySettingsFile, "utf8"));
        } catch (e) {}
        if (saved && typeof saved === "object") {
          if (typeof saved.enabled === "boolean") $C.enabled = saved.enabled;
          if (typeof saved.autoShowOnMinimize === "boolean") $C.autoShowOnMinimize = saved.autoShowOnMinimize;
        }
        if ($C.enabled && typeof $C.registerShortcut === "function") {
          try { $C.registerShortcut(); } catch (e) {}
        }
      } catch (e) {}
    }

    function syncOverlaySuppression() {
      try {
        if (typeof $C === "undefined" || !$C) return;
        var externalActive = lastStatePollAt > 0 && (Date.now() - lastStatePollAt) < EXTERNAL_POLL_GRACE_MS;
        var shouldSuppress = !!(capsuleChild || externalActive);
        if (shouldSuppress) {
          if ($C.enabled !== false) $C.enabled = false;
          if ($C.autoShowOnMinimize !== false) $C.autoShowOnMinimize = false;
          try {
            if ($C.overlayWindow && !$C.overlayWindow.isDestroyed() && $C.overlayWindow.isVisible()) $C.closeOverlay();
          } catch (e) {}
          if (!overlaySuppressed && typeof $C.unregisterShortcut === "function") {
            try { $C.unregisterShortcut(); } catch (e) {}
          }
          overlaySuppressed = true;
        } else if (overlaySuppressed) {
          overlaySuppressed = false;
          restoreOriginalOverlay();
        }
      } catch (e) {}
    }

    function startCapsule() {
      if (quitting || !capsuleEnabled || !isCapsuleInstalled() || capsuleChild || !chosenPort) return;
      if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
      stoppingIntentionally = false;
      var args = ["--liner-embedded", "--parent-pid", String(process.pid)];
      if (tokenFile) args.push("--bridge-file", tokenFile);
      var env = Object.assign({}, process.env, {
        AFMEDIABAR_DATA_DIR: capsuleDataDir,
        LINER_BRIDGE_PORT: String(chosenPort),
        LINER_BRIDGE_TOKEN: token
      });
      try {
        var child = __linerBridgeCp.spawn(capsuleExe, args, {
          cwd: K.dirname(capsuleExe),
          env: env,
          stdio: ["pipe", "ignore", "ignore"],
          windowsHide: true
        });
        capsuleChild = child;
        console.log("[liner-bridge] started embedded capsule (pid=" + child.pid + ")");
        syncOverlaySuppression();
        child.on("error", function (err) {
          console.error("[liner-bridge] embedded capsule spawn error:", err && err.message);
          if (capsuleChild === child) capsuleChild = null;
          syncOverlaySuppression();
        });
        child.on("exit", function (code, signal) {
          if (capsuleChild === child) capsuleChild = null;
          var intentional = stoppingIntentionally || quitting;
          stoppingIntentionally = false;
          syncOverlaySuppression();
          console.log("[liner-bridge] embedded capsule exited (code=" + code + ", signal=" + signal + ", intentional=" + intentional + ")");
          if (!intentional && capsuleEnabled && code !== 0 && code !== null) {
            var now = Date.now();
            crashTimestamps = crashTimestamps.filter(function (ts) { return now - ts < CRASH_WINDOW_MS; });
            if (crashTimestamps.length < CRASH_BACKOFFS_MS.length) {
              var delay = CRASH_BACKOFFS_MS[crashTimestamps.length];
              crashTimestamps.push(now);
              console.warn("[liner-bridge] scheduling embedded capsule restart in " + delay + "ms");
              restartTimer = setTimeout(function () { restartTimer = null; startCapsule(); }, delay);
            } else {
              console.error("[liner-bridge] embedded capsule crashed too many times in 60s; giving up auto-restart");
            }
          }
        });
        if (pendingOpenSettings) {
          if (pendingOpenTimer) clearTimeout(pendingOpenTimer);
          pendingOpenTimer = setTimeout(function () { pendingOpenTimer = null; flushPendingOpenSettings(); }, 1200);
        }
      } catch (e) {
        console.error("[liner-bridge] failed to launch embedded capsule:", e && e.message);
      }
    }

    function stopCapsule() {
      if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
      if (pendingOpenTimer) { clearTimeout(pendingOpenTimer); pendingOpenTimer = null; }
      pendingOpenSettings = false;
      var child = capsuleChild;
      if (!child) {
        syncOverlaySuppression();
        return;
      }
      stoppingIntentionally = true;
      try {
        if (child.stdin && !child.stdin.destroyed && child.stdin.writable) {
          child.stdin.write("quit\n");
          child.stdin.end();
        }
      } catch (e) {}
      setTimeout(function () {
        try { if (capsuleChild === child && !child.killed) child.kill(); } catch (e) {}
      }, 2500);
    }

    function openCapsuleSettings() {
      if (!isCapsuleInstalled()) return false;
      if (capsuleChild && capsuleChild.stdin && !capsuleChild.stdin.destroyed && capsuleChild.stdin.writable) {
        try {
          capsuleChild.stdin.write("open-settings\n");
          return true;
        } catch (e) {}
      }
      if (capsuleEnabled) {
        pendingOpenSettings = true;
        startCapsule();
        return true;
      }
      return false;
    }

    function getCapsuleState() {
      var externalConnected = !capsuleChild && lastStatePollAt > 0 && (Date.now() - lastStatePollAt) < EXTERNAL_POLL_GRACE_MS;
      return {
        installed: isCapsuleInstalled(),
        enabled: !!capsuleEnabled,
        running: !!capsuleChild,
        externalConnected: externalConnected
      };
    }

    R.on("liner-bridge:state", function (e, t) {
      if (t && typeof t === "object") {
        latest = t;
        if (e && e.sender) latestSender = e.sender;
      }
    });

    if (typeof R.handle === "function") {
      R.handle("liner-capsule:get-state", function () {
        return getCapsuleState();
      });
      R.handle("liner-capsule:set-enabled", function (e, next) {
        capsuleEnabled = !!next;
        saveCapsuleEnabled(capsuleEnabled);
        if (capsuleEnabled) {
          crashTimestamps = [];
          startCapsule();
        } else {
          stopCapsule();
        }
        syncOverlaySuppression();
        return getCapsuleState();
      });
      R.handle("liner-capsule:open-settings", function () {
        return { ok: openCapsuleSettings() };
      });
    }

    var overlayTimer = setInterval(syncOverlaySuppression, 1500);

    function authorized(req) {
      var h = req.headers || {};
      var auth = String(h.authorization || "");
      if (auth.indexOf("Bearer ") === 0 && auth.slice(7).trim() === token) return true;
      if (String(h["x-liner-token"] || "") === token) return true;
      try {
        var u = new URL(req.url, "http://127.0.0.1");
        if (u.searchParams.get("token") === token) return true;
      } catch (e) {}
      return false;
    }
    function send(res, status, obj) {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify(obj));
    }

    function mainContents() {
      try {
        if (latestSender && !latestSender.isDestroyed()) return latestSender;
      } catch (e) {}
      try {
        if (typeof $ !== "undefined" && $ && !$.isDestroyed()) return $.webContents;
      } catch (e) {}
      return null;
    }

    var CONTROL_TYPES = { togglePlay: 1, play: 1, pause: 1, next: 1, prev: 1, seek: 1, seekBy: 1, setVolume: 1, volumeUp: 1, volumeDown: 1, toggleMute: 1 };
    function buildAction(body) {
      if (!body || typeof body !== "object") return null;
      var type = String(body.type || "");
      if (!Object.prototype.hasOwnProperty.call(CONTROL_TYPES, type)) return null;
      var p = body.payload;
      if (type === "seek") {
        if (!p || typeof p.positionMs !== "number" || !isFinite(p.positionMs)) return null;
        return { type: type, payload: { positionMs: Math.max(0, Math.round(p.positionMs)) } };
      }
      if (type === "seekBy") {
        if (!p || typeof p.deltaMs !== "number" || !isFinite(p.deltaMs)) return null;
        return { type: type, payload: { deltaMs: Math.round(p.deltaMs) } };
      }
      if (type === "setVolume") {
        if (!p || typeof p.volume !== "number" || !isFinite(p.volume)) return null;
        return { type: type, payload: { volume: Math.min(1, Math.max(0, p.volume)) } };
      }
      return { type: type };
    }
    function handleControl(req, res) {
      var chunks = [];
      var size = 0;
      var aborted = false;
      req.on("data", function (c) {
        if (aborted) return;
        size += c.length;
        if (size > MAX_BODY) {
          aborted = true;
          send(res, 413, { ok: false, error: "payload too large" });
          try { req.destroy(); } catch (e) {}
          return;
        }
        chunks.push(c);
      });
      req.on("end", function () {
        if (aborted) return;
        var body = null;
        try { body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch (e) {}
        var action = buildAction(body);
        if (!action) { send(res, 400, { ok: false, error: "invalid action" }); return; }
        var wc = mainContents();
        if (!wc) { send(res, 503, { ok: false, error: "main window not ready" }); return; }
        try {
          wc.send("overlay:action", action);
          send(res, 200, { ok: true });
        } catch (e) {
          send(res, 503, { ok: false, error: "send failed" });
        }
      });
      req.on("error", function () {
        if (aborted) return;
        aborted = true;
        try { send(res, 400, { ok: false, error: "bad request" }); } catch (e) {}
      });
    }

    var server = __linerBridgeHttp.createServer(function (req, res) {
      var url = String(req.url || "").split("?")[0];
      if (req.method === "POST" && url === "/control") {
        if (!authorized(req)) { send(res, 401, { ok: false, error: "unauthorized" }); return; }
        handleControl(req, res);
        return;
      }
      if (req.method !== "GET") { send(res, 405, { ok: false, error: "method not allowed" }); return; }
      if (!authorized(req)) { send(res, 401, { ok: false, error: "unauthorized" }); return; }
      if (url === "/state") {
        lastStatePollAt = Date.now();
        flushPendingOpenSettings();
        syncOverlaySuppression();
        send(res, 200, { ok: true, state: latest });
        return;
      }
      if (url === "/health") {
        send(res, 200, { ok: true, port: server.address() && server.address().port, hasState: !!latest, control: true, embeddedCapsule: getCapsuleState() });
        return;
      }
      send(res, 404, { ok: false, error: "not found" });
    });

    var idx = 0;
    function tryListen() {
      if (idx >= PORTS.length) { console.error("[liner-bridge] no free port in range 23331-23335"); return; }
      var port = PORTS[idx++];
      server.once("error", function (err) {
        if (err && err.code === "EADDRINUSE") { tryListen(); return; }
        console.error("[liner-bridge] server error:", err && err.message);
      });
      server.listen(port, "127.0.0.1", function () {
        chosenPort = server.address().port;
        try {
          tokenFile = K.join(userDataDir, "liner-bridge.json");
          U.writeFileSync(tokenFile, JSON.stringify({ port: chosenPort, token: token, pid: process.pid, updatedAt: new Date().toISOString() }, null, 2), "utf8");
        } catch (e) { console.error("[liner-bridge] write token file failed:", e && e.message); }
        console.log("[liner-bridge] listening on 127.0.0.1:" + chosenPort + " (token file: " + tokenFile + ")");
        if (capsuleEnabled && isCapsuleInstalled()) startCapsule();
      });
    }
    tryListen();

    function cleanup() {
      if (cleanedUp) return;
      cleanedUp = true;
      quitting = true;
      try { clearInterval(overlayTimer); } catch (e) {}
      try { stopCapsule(); } catch (e) {}
      try { server.close(); } catch (e) {}
      try {
        if (tokenFile && U.existsSync(tokenFile)) {
          var cur = null;
          try { cur = JSON.parse(U.readFileSync(tokenFile, "utf8")); } catch (e) {}
          if (!cur || !cur.pid || cur.pid === process.pid) U.unlinkSync(tokenFile);
        }
      } catch (e) {}
    }
    I.on("before-quit", cleanup);
    I.on("will-quit", cleanup);
  } catch (err) {
    console.error("[liner-bridge] init failed:", err && err.message);
  }
})();
// === LINER_BRIDGE_MAIN_END ===
