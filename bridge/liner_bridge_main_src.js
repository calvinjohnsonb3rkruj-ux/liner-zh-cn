import __linerBridgeHttp from "node:http";
import __linerBridgeCrypto from "node:crypto";
// ===== Liner 本地桥接接口 for Melos（绑定 127.0.0.1，随机 token） =====
// 只读：GET /health、GET /state（当前曲目、播放状态、进度、歌词含逐字时间轴）
// 播控：POST /control（转发为 overlay:action 到主窗口渲染层，与 Liner 原悬浮窗同一通路）
// 同时关闭 Liner 自带的桌面悬浮窗：由 Melos 任务栏胶囊 / 桌面卡片取代
(function () {
  try {
    var PORTS = [23331, 23332, 23333, 23334, 23335];
    var MAX_BODY = 8192;
    var latest = null;
    var latestSender = null;
    var token = __linerBridgeCrypto.randomBytes(24).toString("hex");
    var tokenFile = null;
    R.on("liner-bridge:state", function (e, t) {
      if (t && typeof t === "object") {
        latest = t;
        if (e && e.sender) latestSender = e.sender;
      }
    });

    // ---- 关闭 Liner 原桌面悬浮窗（Melos 取代） ----
    // $C 是 main.js 模块级变量，持有 Liner 的悬浮窗控制器（class Ua 实例）。
    // 强制关闭 enabled / autoShowOnMinimize，并关掉已经显示的悬浮窗；若用户在 Liner 设置里重新打开，1.5 秒内会再次关闭。
    function disableLinerOverlay() {
      try {
        if (typeof $C === "undefined" || !$C) return;
        if ($C.enabled !== false) $C.enabled = false;
        if ($C.autoShowOnMinimize !== false) $C.autoShowOnMinimize = false;
        try {
          if ($C.overlayWindow && !$C.overlayWindow.isDestroyed() && $C.overlayWindow.isVisible()) $C.closeOverlay();
        } catch (e) {}
      } catch (e) {}
    }
    setInterval(disableLinerOverlay, 1500);
    disableLinerOverlay();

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

    // 主窗口渲染层（上报 state 的 webContents），退回 main.js 的 $（主 BrowserWindow）
    function mainContents() {
      try {
        if (latestSender && !latestSender.isDestroyed()) return latestSender;
      } catch (e) {}
      try {
        if (typeof $ !== "undefined" && $ && !$.isDestroyed()) return $.webContents;
      } catch (e) {}
      return null;
    }

    // 与 Liner 主窗口 onOverlayAction 支持的动作保持一致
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
      if (url === "/state") { send(res, 200, { ok: true, state: latest }); return; }
      if (url === "/health") { send(res, 200, { ok: true, port: server.address() && server.address().port, hasState: !!latest, control: true }); return; }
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
        var chosen = server.address().port;
        try {
          tokenFile = K.join(I.getPath("userData"), "liner-bridge.json");
          U.writeFileSync(tokenFile, JSON.stringify({ port: chosen, token: token, pid: process.pid, updatedAt: new Date().toISOString() }, null, 2), "utf8");
        } catch (e) { console.error("[liner-bridge] write token file failed:", e && e.message); }
        console.log("[liner-bridge] listening on 127.0.0.1:" + chosen + " (token file: " + tokenFile + ")");
      });
    }
    tryListen();
    I.on("will-quit", function () {
      try { server.close(); } catch (e) {}
      try { if (tokenFile) U.unlinkSync(tokenFile); } catch (e) {}
    });
  } catch (err) {
    console.error("[liner-bridge] init failed:", err && err.message);
  }
})();
