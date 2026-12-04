/* =====================================================================
   Analyse vibratoire — interface (mesure, machine, diagnostic, historique)
   ===================================================================== */
(function () {
  "use strict";
  var AV = window.AV;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(v, n) { if (!isFinite(v)) return "—"; return (+v).toFixed(n).replace(".", ","); }
  function num(v) { var x = parseFloat(String(v).replace(",", ".")); return isFinite(x) ? x : 0; }
  var mem = {};
  function lsGet(k) { try { var v = localStorage.getItem(k); return v == null ? (k in mem ? mem[k] : null) : v; } catch (e) { return k in mem ? mem[k] : null; } }
  function lsSet(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { } }
  function readJson(k, d) { try { var v = lsGet(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  var toastT = null;
  function toast(m) { var o = document.querySelector(".toast"); if (o) o.remove(); var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); }, 2800); }
  var CapN = window.Capacitor, isNative = false;
  try { isNative = !!(CapN && typeof CapN.isNativePlatform === "function" && CapN.isNativePlatform() && typeof CapN.nativePromise === "function"); } catch (e) { }

  /* ---------- Machine (configuration) ---------- */
  function defaultCfg() {
    return { nom: "Réducteur SEW X3KS230 (exemple)", rpm: 1475, classe: "g1r",
      etages: [{ z1: 13, z2: 33 }, { z1: 17, z2: 46 }, { z1: 26, z2: 76 }],
      roulements: [
        { nom: "Réducteur – palier d'entrée", arbre: 0, mode: "fac", bpfo: 7.36, bpfi: 9.64, bsf: 3.12, ftf: 0.42 },
        { nom: "Réducteur – arbre intermédiaire 1", arbre: 1, mode: "fac", bpfo: 7.85, bpfi: 10.32, bsf: 3.21, ftf: 0.436 },
        { nom: "Réducteur – palier de sortie", arbre: 3, mode: "fac", bpfo: 9.55, bpfi: 11.45, bsf: 3.84, ftf: 0.455 },
        { nom: "Moteur – côté accouplement", arbre: 0, mode: "ref", ref: "6316" }
      ] };
  }
  function cleanCfg(c) {
    var d = defaultCfg();
    if (!c || typeof c !== "object") return d;
    var o = { nom: String(c.nom || ""), rpm: Math.max(0, num(c.rpm)), classe: AV.CLASSES[c.classe] ? c.classe : "g2r", etages: [], roulements: [] };
    (Array.isArray(c.etages) ? c.etages : []).slice(0, 4).forEach(function (e) { if (e && typeof e === "object") o.etages.push({ z1: Math.max(0, Math.round(num(e.z1))), z2: Math.max(0, Math.round(num(e.z2))) }); });
    (Array.isArray(c.roulements) ? c.roulements : []).slice(0, 10).forEach(function (b) {
      if (!b || typeof b !== "object") return;
      var m = b.mode === "fac" || b.mode === "geo" ? b.mode : "ref";
      o.roulements.push({ nom: String(b.nom || ""), arbre: Math.max(0, Math.round(num(b.arbre))), mode: m, ref: AV.BEARINGS[b.ref] ? b.ref : "6205",
        n: num(b.n) || 9, d: num(b.d) || 7.94, D: num(b.D) || 39.04, ang: num(b.ang), bpfo: num(b.bpfo), bpfi: num(b.bpfi), bsf: num(b.bsf), ftf: num(b.ftf) });
    });
    return o;
  }
  var cfg = cleanCfg(readJson("av.cfg", null) || defaultCfg());
  function saveCfg() { if (typeof S !== "undefined" && S) S.cfgDirty = true; lsSet("av.cfg", JSON.stringify(cfg)); $("hdr-machine").textContent = cfg.nom || "Machine sans nom"; refreshMarkers(); }

  /* ---------- Graphique de spectre (zoom au pincement, déplacement, lecture au doigt) ---------- */
  function Plot(cv, readEl, opt) {
    this.cv = cv; this.readEl = readEl; this.opt = opt || {}; this.arr = null; this.d = 1; this.view = null; this.full = 100;
    this.mk = []; this.cur = null; this.db = false; this.unit = ""; this.pts = {}; this.moved = false; this.lastTap = 0;
    var self = this;
    cv.addEventListener("pointerdown", function (e) { self.down(e); });
    cv.addEventListener("pointermove", function (e) { self.move(e); });
    cv.addEventListener("pointerup", function (e) { self.up(e); });
    cv.addEventListener("pointercancel", function (e) { delete self.pts[e.pointerId]; });
    cv.addEventListener("wheel", function (e) { if (!self.arr || !self.view) return; e.preventDefault(); var r = cv.getBoundingClientRect(); self.zoomAt(self.xToF(e.clientX - r.left), e.deltaY < 0 ? 0.8 : 1.25); }, { passive: false });
  }
  Plot.prototype.M = { l: 46, r: 10, t: 10, b: 22 };
  Plot.prototype.set = function (arr, d, unit, db, defMax) {
    var full = (arr.length - 1) * d, reset = !this.view || Math.abs(full - this.full) > 1e-6 || this.unit !== unit;
    this.arr = arr; this.d = d; this.full = full; this.db = db; this.unit = unit;
    if (reset) { this.view = [0, Math.min(full, defMax || full)]; this.cur = null; }
    if (this.cur && this.cur >= arr.length) this.cur = null;
    this.draw();
  };
  Plot.prototype.reset = function (defMax) { this.view = [0, Math.min(this.full, defMax || this.full)]; this.draw(); };
  Plot.prototype.w = function () { return this.cv.clientWidth - this.M.l - this.M.r; };
  Plot.prototype.xToF = function (x) { var v = this.view; return v[0] + (x - this.M.l) / this.w() * (v[1] - v[0]); };
  Plot.prototype.fToX = function (f) { var v = this.view; return this.M.l + (f - v[0]) / (v[1] - v[0]) * this.w(); };
  Plot.prototype.clampView = function () {
    var v = this.view, span = Math.max(v[1] - v[0], 8 * this.d);
    span = Math.min(span, this.full);
    var a = Math.max(0, Math.min(v[0], this.full - span));
    this.view = [a, a + span];
  };
  Plot.prototype.zoomAt = function (f, k) {
    if (!this.arr) return; var v = this.view;
    this.view = [f - (f - v[0]) * k, f + (v[1] - f) * k]; this.clampView(); this.draw();
  };
  Plot.prototype.zoomBtn = function (k) { if (!this.view) return; var v = this.view; this.zoomAt((v[0] + v[1]) / 2, k); };
  Plot.prototype.down = function (e) {
    this.cv.setPointerCapture && this.cv.setPointerCapture(e.pointerId);
    this.pts[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
    var ids = Object.keys(this.pts);
    this.moved = false;
    if (ids.length === 2 && this.view) { var a = this.pts[ids[0]], b = this.pts[ids[1]]; this.pinch = { d: Math.abs(a.x - b.x) || 1, v: this.view.slice(), cx: (a.x + b.x) / 2 }; }
  };
  Plot.prototype.move = function (e) {
    var p = this.pts[e.pointerId]; if (!p || !this.arr || !this.view) return;
    var r = this.cv.getBoundingClientRect(), ids = Object.keys(this.pts), dx = e.clientX - p.x;
    if (ids.length >= 2 && this.pinch) {
      p.x = e.clientX; p.y = e.clientY;
      var a = this.pts[ids[0]], b = this.pts[ids[1]], dd = Math.abs(a.x - b.x) || 1, k = this.pinch.d / dd;
      var v = this.pinch.v, fc = v[0] + (this.pinch.cx - r.left - this.M.l) / this.w() * (v[1] - v[0]);
      this.view = [fc - (fc - v[0]) * k, fc + (v[1] - fc) * k]; this.clampView(); this.moved = true; this.draw(); e.preventDefault(); return;
    }
    if (Math.abs(e.clientX - p.x0) > 6) this.moved = true;
    if (this.moved) {
      var span = this.view[1] - this.view[0], df = -dx / this.w() * span;
      this.view = [this.view[0] + df, this.view[1] + df]; this.clampView(); this.draw();
    }
    p.x = e.clientX; p.y = e.clientY;
  };
  Plot.prototype.up = function (e) {
    var p = this.pts[e.pointerId]; delete this.pts[e.pointerId];
    if (Object.keys(this.pts).length < 2) this.pinch = null;
    if (!p || this.moved || !this.arr) return;
    var now = Date.now();
    if (now - this.lastTap < 300) { this.reset(this.opt.defMax && this.opt.defMax()); this.cur = null; this.lastTap = 0; return; }
    this.lastTap = now;
    var r = this.cv.getBoundingClientRect(), f = this.xToF(e.clientX - r.left);
    if (f < this.view[0] || f > this.view[1]) return;
    // aimantation sur le pic local le plus proche
    var k = Math.round(f / this.d), best = k, span = Math.max(2, Math.round(6 / this.w() * (this.view[1] - this.view[0]) / this.d));
    for (var i = Math.max(1, k - span); i <= Math.min(this.arr.length - 1, k + span); i++) if (this.arr[i] > this.arr[best]) best = i;
    this.cur = Math.max(1, Math.min(this.arr.length - 1, best)); this.draw();
  };
  function niceStep(span, n) { var raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
  Plot.prototype.val = function (a) { return this.db ? 20 * Math.log10(Math.max(a, 1e-9)) : a; };
  Plot.prototype.draw = function () {
    var cv = this.cv, dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var c = cv.getContext("2d"), M = this.M, pw = W - M.l - M.r, ph = H - M.t - M.b;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.font = "11px system-ui,Arial"; c.fillStyle = "#93a1ae";
    if (!this.arr) { c.textAlign = "center"; c.fillText("Démarrez une mesure", W / 2, H / 2); return; }
    var v = this.view, d = this.d, k0 = Math.max(1, Math.floor(v[0] / d)), k1 = Math.min(this.arr.length - 1, Math.ceil(v[1] / d)), i, ymax = 0, ymin;
    for (i = k0; i <= k1; i++) if (this.arr[i] > ymax) ymax = this.arr[i];
    if (this.db) { ymax = this.val(ymax) + 3; ymin = ymax - 70; } else { ymax = (ymax || 1) * 1.12; ymin = 0; }
    var self = this;
    function Y(a) { var y = self.val(a); return M.t + ph - (Math.max(ymin, Math.min(ymax, y)) - ymin) / (ymax - ymin) * ph; }
    // grille
    c.strokeStyle = "#1f2830"; c.lineWidth = 1; c.textAlign = "center";
    var st = niceStep(v[1] - v[0], Math.max(3, Math.floor(pw / 70)));
    for (var f = Math.ceil(v[0] / st) * st; f <= v[1]; f += st) { var x = this.fToX(f); c.beginPath(); c.moveTo(x, M.t); c.lineTo(x, M.t + ph); c.stroke(); c.fillText(fmt(f, st < 1 ? 1 : 0), x, H - 6); }
    c.textAlign = "right";
    var sy = niceStep(ymax - ymin, 4);
    for (var y = Math.ceil(ymin / sy) * sy; y <= ymax; y += sy) { var yy = M.t + ph - (y - ymin) / (ymax - ymin) * ph; c.beginPath(); c.moveTo(M.l, yy); c.lineTo(M.l + pw, yy); c.stroke(); c.fillText(fmt(y, sy < 0.01 ? 3 : sy < 0.1 ? 2 : sy < 1 ? 1 : 0), M.l - 4, yy + 4); }
    c.save(); c.translate(11, M.t + ph / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText(this.unit, 0, 0); c.restore();
    // repères
    c.save(); c.beginPath(); c.rect(M.l, M.t, pw, ph); c.clip();
    var rows = [-1e9, -1e9, -1e9], col = { rot: "#d9a441", roul: "#e07a5f", eng: "#6aa7d8" };
    this.mk.forEach(function (m) {
      if (m.f < v[0] || m.f > v[1]) return;
      var x = self.fToX(m.f); c.strokeStyle = col[m.grp]; c.globalAlpha = 0.55; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, M.t); c.lineTo(x, M.t + ph); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      c.font = "10px system-ui,Arial"; var tw = c.measureText(m.lab).width;
      for (var r = 0; r < rows.length; r++) if (x - tw / 2 > rows[r] + 4) { rows[r] = x + tw / 2; c.fillStyle = col[m.grp]; c.textAlign = "center"; c.fillText(m.lab, x, M.t + 10 + r * 12); break; }
    });
    // courbe (maximum par colonne de pixels)
    c.strokeStyle = "#cfe3f1"; c.lineWidth = 1.2; c.beginPath();
    var started = false, perPx = (k1 - k0) / pw;
    if (perPx > 1) {
      for (var px = 0; px <= pw; px++) {
        var a0 = Math.floor(k0 + px * perPx), a1 = Math.min(k1, Math.floor(k0 + (px + 1) * perPx)), mx = 0;
        for (i = a0; i <= a1; i++) if (this.arr[i] > mx) mx = this.arr[i];
        var yv = Y(mx); if (!started) { c.moveTo(M.l + px, yv); started = true; } else c.lineTo(M.l + px, yv);
      }
    } else {
      for (i = k0; i <= k1; i++) { var xx = this.fToX(i * d), yv2 = Y(this.arr[i]); if (!started) { c.moveTo(xx, yv2); started = true; } else c.lineTo(xx, yv2); }
    }
    c.stroke();
    // curseur
    if (this.cur && this.cur * d >= v[0] && this.cur * d <= v[1]) {
      var cx = this.fToX(this.cur * d), cy = Y(this.arr[this.cur]);
      c.strokeStyle = "#ffffff"; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(cx, M.t); c.lineTo(cx, M.t + ph); c.stroke(); c.globalAlpha = 1;
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx, cy, 3.5, 0, 7); c.fill();
    }
    c.restore();
    if (this.readEl) {
      if (this.cur) {
        var fc = this.cur * d, id = AV.identify(fc, this.mk, d), f0 = currentF0();
        this.readEl.textContent = fmt(fc, fc < 100 ? 2 : 1) + " Hz · " + fmt(this.val(this.arr[this.cur]), this.db ? 1 : (this.arr[this.cur] < 0.1 ? 3 : 2)) + " " + this.unit + (f0 > 0 ? " · " + fmt(fc / f0, 2) + "× E" : "") + (id ? " · " + id.nom : "");
      } else this.readEl.textContent = "Vue " + fmt(v[0], 0) + " – " + fmt(v[1], 0) + " Hz · touchez pour lire, pincez pour zoomer";
    }
  };

  function drawWave(cv, x, fs) {
    var dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.strokeStyle = "#1f2830"; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke();
    if (!x || !x.length) return;
    var n = Math.min(x.length, Math.round(fs * (x.length / fs > 0.5 ? 0.5 : x.length / fs))), mx = 1e-12, i;
    var s = x.length - n;
    for (i = s; i < x.length; i++) mx = Math.max(mx, Math.abs(x[i]));
    c.strokeStyle = "#8fc1e3"; c.lineWidth = 1; c.beginPath();
    var per = n / W;
    for (var px = 0; px < W; px++) {
      var a0 = s + Math.floor(px * per), a1 = Math.max(a0, s + Math.floor((px + 1) * per) - 1), lo = 1e9, hi = -1e9;
      for (i = a0; i <= a1 && i < x.length; i++) { lo = Math.min(lo, x[i]); hi = Math.max(hi, x[i]); }
      c.moveTo(px + 0.5, H / 2 - hi / mx * (H / 2 - 6)); c.lineTo(px + 0.5, H / 2 - lo / mx * (H / 2 - 6) + 0.5);
    }
    c.stroke();
    c.fillStyle = "#93a1ae"; c.font = "11px system-ui,Arial"; c.fillText(fmt(n / fs * 1000, 0) + " ms", 6, 14);
  }

  /* ---------- État de la mesure ---------- */
  var S = { src: "red", running: false, hold: false, last: null, lastX: null, diag: null, mk: [], show: { spec: { rot: true, eng: true, roul: false }, env: { rot: true, eng: false, roul: true } }, timer: null, wake: null };
  var pSpec = new Plot($("cv-spec"), $("spec-read"), { defMax: function () { return specDefMax(); } });
  var pEnv = new Plot($("cv-env"), $("env-read"), { defMax: function () { return envDefMax(); } });
  function currentF0() { return S.last && S.diag && S.diag.fMes ? S.diag.fMes : (cfg.rpm || 0) / 60; }
  function refreshMarkers() {
    var sc = S.diag && S.diag.scale ? S.diag.scale : 1;
    S.mk = AV.markers(AV.computeFreqs(cfg, sc));
    pSpec.mk = S.mk.filter(function (m) { return S.show.spec[m.grp]; });
    pEnv.mk = S.mk.filter(function (m) { return S.show.env[m.grp]; });
    pSpec.draw(); pEnv.draw();
  }
  function chips(id, key) {
    var lab = { rot: "Rotation", eng: "Engrenages", roul: "Roulements" };
    $(id).innerHTML = ["rot", "eng", "roul"].map(function (g) { return '<button type="button" class="chip ' + g + (S.show[key][g] ? " on" : "") + '" data-g="' + g + '" aria-pressed="' + S.show[key][g] + '">' + lab[g] + "</button>"; }).join("");
    $(id).onclick = function (e) { var b = e.target.closest("button"); if (!b) return; S.show[key][b.dataset.g] = !S.show[key][b.dataset.g]; chips(id, key); refreshMarkers(); };
  }
  function specDefMax() {
    var F = AV.computeFreqs(cfg), u = $("spec-unit").value;
    if (u === "vel") return Math.max(50, 4 * (F.shafts[0].f || 25));
    var g = 0; F.gears.forEach(function (x) { g = Math.max(g, x.gmf); });
    return Math.max(500, 2.5 * g);
  }
  function envDefMax() {
    var F = AV.computeFreqs(cfg), m = 0; F.bearings.forEach(function (b) { m = Math.max(m, b.bpfi); });
    return Math.max(300, Math.min(1000, 3.2 * m));
  }

  /* ---------- Sources de mesure ---------- */
  var ACC = { t: [], x: [], y: [], z: [], fs: 0, native: false, poll: null, listening: false };
  function onMotion(e) {
    var a = e.acceleration, v = a && a.x != null ? a : e.accelerationIncludingGravity;
    if (!v || v.x == null) return;
    pushAcc(e.timeStamp || performance.now(), v.x || 0, v.y || 0, v.z || 0);
  }
  function pushAcc(t, x, y, z) {
    var n = ACC.t.length;
    if (n && t <= ACC.t[n - 1]) return;
    ACC.t.push(t); ACC.x.push(x); ACC.y.push(y); ACC.z.push(z);
    if (ACC.t.length > 12000) { ACC.t.splice(0, 2000); ACC.x.splice(0, 2000); ACC.y.splice(0, 2000); ACC.z.splice(0, 2000); }
  }
  function startAcc() {
    ACC.t = []; ACC.x = []; ACC.y = []; ACC.z = [];
    if (isNative) {
      return CapN.nativePromise("Vibro", "start", {}).then(function (r) {
        ACC.native = true; ACC.info = r || {};
        ACC.poll = setInterval(function () {
          CapN.nativePromise("Vibro", "read", {}).then(function (d) {
            if (!d || !d.t) return;
            for (var i = 0; i < d.t.length; i++) pushAcc(d.t[i], d.x[i], d.y[i], d.z[i]);
          }, function () { });
        }, 120);
      }, function () { return startAccWeb(); });
    }
    return startAccWeb();
  }
  function startAccWeb() {
    ACC.native = false;
    function go() { window.addEventListener("devicemotion", onMotion); ACC.listening = true; }
    if (typeof DeviceMotionEvent === "undefined") return Promise.reject(new Error("Pas d'accéléromètre accessible sur cet appareil."));
    if (typeof DeviceMotionEvent.requestPermission === "function") {
      return DeviceMotionEvent.requestPermission().then(function (p) { go(); if (p !== "granted") toast("Accès aux capteurs de mouvement non confirmé : si rien ne s'affiche, autorisez « Mouvement » dans les réglages du navigateur."); }, function () { go(); });
    }
    go(); return Promise.resolve();
  }
  function stopAcc() {
    if (ACC.listening) { window.removeEventListener("devicemotion", onMotion); ACC.listening = false; }
    if (ACC.poll) { clearInterval(ACC.poll); ACC.poll = null; }
    if (ACC.native) { CapN.nativePromise("Vibro", "stop", {}).then(null, function () { }); ACC.native = false; }
  }
  function fLoIso() { return (cfg.rpm || 0) >= 600 ? 10 : 2; }
  function processAcc() {
    var n = ACC.t.length, dur = +$("acc-duree").value || 4;
    if (n < 40) { $("src-hint").textContent = n ? "Lecture du capteur… (" + n + " points)" : "En attente du capteur… Si rien ne vient, ce navigateur ne donne pas l'accéléromètre : essayez Chrome ou l'appli Android."; return null; }
    // fréquence d'échantillonnage estimée sur les 2 dernières secondes
    var tEnd = ACC.t[n - 1], j = n - 1; while (j > 0 && tEnd - ACC.t[j] < 2000) j--;
    var fs = (n - 1 - j) / ((tEnd - ACC.t[j]) / 1000);
    if (!(fs > 5)) return null;
    ACC.fs = fs;
    var have = (tEnd - ACC.t[0]) / 1000, Nw = AV.pow2floor(Math.min(fs * dur, fs * have));
    $("src-hint").textContent = "Capteur " + (ACC.native ? "natif" : "du navigateur") + " : " + fmt(fs, 0) + " échantillons/s → analyse jusqu'à " + fmt(fs / 2, 0) + " Hz." + (have < dur ? " Remplissage " + fmt(Math.min(100, have / dur * 100), 0) + " %…" : "");
    if (Nw < 128) { $("src-hint").textContent += " Collecte en cours…"; return null; }
    var axe = $("acc-axe").value, tt = ACC.t.slice(Math.max(0, n - Math.ceil(Nw * 1.3) - 4));
    var k0 = n - tt.length, sig = {};
    ["x", "y", "z"].forEach(function (a) { sig[a] = AV.resample(tt, ACC[a].slice(k0), fs, Nw); });
    if (axe === "auto") {
      var best = "z", br = -1;
      ["x", "y", "z"].forEach(function (a) { var m = 0, s = 0, x = sig[a], i; for (i = 0; i < x.length; i++) m += x[i]; m /= x.length; for (i = 0; i < x.length; i++) s += (x[i] - m) * (x[i] - m); if (s > br) { br = s; best = a; } });
      axe = best; $("src-hint").textContent += " Axe retenu : " + best.toUpperCase() + ".";
    }
    return { x: sig[axe], fs: fs, calib: true };
  }

  var MIC = { ctx: null, stream: null, an: null, buf: null };
  function startMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error("Micro non accessible dans ce navigateur."));
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (st) {
      var AC = window.AudioContext || window.webkitAudioContext;
      MIC.stream = st; MIC.ctx = new AC();
      var src = MIC.ctx.createMediaStreamSource(st); MIC.an = MIC.ctx.createAnalyser();
      MIC.an.fftSize = 32768; MIC.an.smoothingTimeConstant = 0; src.connect(MIC.an);
      MIC.buf = new Float32Array(MIC.an.fftSize);
      if (MIC.ctx.state === "suspended") MIC.ctx.resume();
    });
  }
  function stopMic() {
    if (MIC.stream) MIC.stream.getTracks().forEach(function (t) { t.stop(); });
    if (MIC.ctx) try { MIC.ctx.close(); } catch (e) { }
    MIC.ctx = MIC.stream = MIC.an = null;
  }
  function processMic() {
    if (!MIC.an) return null;
    MIC.an.getFloatTimeDomainData(MIC.buf);
    var x = new Float64Array(MIC.buf.length); for (var i = 0; i < x.length; i++) x[i] = MIC.buf[i];
    $("src-hint").textContent = "Micro : " + fmt(MIC.ctx.sampleRate, 0) + " échantillons/s → analyse jusqu'à " + fmt(MIC.ctx.sampleRate / 2000, 1) + " kHz. Niveaux relatifs (non calibrés).";
    return { x: x, fs: MIC.ctx.sampleRate, calib: false };
  }
  function processTest() {
    var g = AV.genTest($("test-def").value, cfg);
    return { x: g.x, fs: g.fs, calib: true };
  }

  function envBand() { var p = $("env-band").value.split("-"); return [+p[0], +p[1]]; }
  var ROT = ["balourd", "desal", "jeu"];
  function tickRed() {
    var bA = null, bM = null, hA = "";
    try { bA = processAcc(); } catch (e) { bA = null; }
    hA = ACC.fs ? "accéléromètre " + fmt(ACC.fs, 0) + " éch./s" : "accéléromètre absent";
    try { bM = processMic(); } catch (e) { bM = null; }
    $("src-hint").textContent = "Mesure combinée : " + (MIC.ctx ? "micro " + fmt(MIC.ctx.sampleRate / 1000, 1) + " kHz" : "micro absent") + " + " + hA + ". Gardez le téléphone immobile sur le réducteur.";
    if (S.hold || (!bA && !bM)) return;
    S.raw = { src: "red", bA: bA, bM: bM };
    computeRed(bA, bM);
  }
  function computeRed(bA, bM) {
    var Ra = bA ? AV.analyse(bA.x, bA.fs, { calib: true, fLo: fLoIso() }) : null, Rm = null;
    if (bM) Rm = AV.analyse(bM.x, bM.fs, { calib: false, env: bandFor(bM.fs) });
    var dA = Ra ? AV.diagnoseAuto(Ra, cfg) : null, R = Rm || Ra, D;
    if (Rm) {
      D = AV.diagnoseAuto(Rm, cfg, dA && dA.fMes ? { fMes: dA.fMes } : null);
      if (dA) {
        D.defauts = D.defauts.filter(function (x) { return ROT.indexOf(x.key) < 0; }).concat(dA.defauts.filter(function (x) { return ROT.indexOf(x.key) >= 0; }));
        var ord = { "élevée": 0, "moyenne": 1, "faible": 2 }; D.defauts.sort(function (a, c) { return ord[a.conf] - ord[c.conf]; });
        D.zone = dA.zone; Rm.acc = { vrms: Ra.vrms, arms: Ra.arms, band: Ra.band, fs: Ra.fs };
      }
    } else D = dA;
    R.src = "red"; R.time = Date.now(); R.axe = $("acc-axe").value; R.test = "";
    S.last = R; S.lastX = bM ? bM.x : bA.x; S.diag = D;
    showResult(R);
  }
  function mesurables(R) {
    var F = AV.computeFreqs(cfg), eng = F.gears.some(function (g) { return g.gmf > 0 && g.gmf < R.fs / 2 * 0.95; });
    return { roul: !!R.env, eng: eng, rot: !!(R.calib || R.acc) };
  }
  function bilanHtml(R, D) {
    var B = AV.bilan(D, mesurables(R)), lab = { bon: "Bon", surveiller: "À surveiller", defaut: "Défaut", nonmesure: "Non mesuré" }, col = { bon: "var(--ok)", surveiller: "var(--warn)", defaut: "var(--bad)", nonmesure: "var(--muted)" };
    var worst = D.defauts[0], h;
    if (worst) h = '<div class="verdict" style="background:' + (worst.conf === "élevée" ? "var(--badbg);color:var(--bad)" : "var(--warnbg);color:var(--warn)") + '">' + (worst.conf === "élevée" ? "Défaut détecté : " : "À surveiller : ") + esc(worst.titre) + '<br><small style="font-weight:500">' + esc(worst.organe) + "</small></div>";
    else h = '<div class="verdict" style="background:var(--okbg);color:var(--ok)">Aucun défaut détecté sur les organes mesurés</div>';
    h += B.map(function (o) {
      var why = o.defauts.length ? o.defauts.map(function (x) { return x.titre.replace(/^(Roulement|Engrenage) – /, "") + " (" + x.organe + ")"; }).join(" ; ")
        : o.etat === "bon" ? "Aucun signe de défaut" : (o.id === "arbres" ? "Il faut l'accéléromètre" : o.id === "roul" ? "Il faut le micro" : "Engrènement hors de portée du capteur");
      return '<div class="org-row" data-go="diag"><span class="dot" style="background:' + col[o.etat] + '"></span><span class="nm">' + esc(o.nom) + "<small>" + esc(why) + '</small></span><span class="et et-' + o.etat + '">' + lab[o.etat] + "</span></div>";
    }).join("");
    return h + '<p class="hint">Touchez une ligne pour voir les causes et quoi faire.</p>';
  }
  function tick() {
    if (!S.running) return;
    if (S.src === "red") return tickRed();
    if (MIC.ctx && MIC.ctx.state === "suspended") try { MIC.ctx.resume(); } catch (e) { }
    var blk = null;
    try { blk = S.src === "acc" ? processAcc() : S.src === "mic" ? processMic() : processTest(); } catch (e) { blk = null; }
    if (!blk || S.hold) return;
    blk.src = S.src; S.raw = blk;
    computeBlk(blk);
  }
  function bandFor(fs) { var b = envBand(); if (b[0] >= fs / 2 * 0.8) b = [fs * 0.1, fs * 0.4]; return [b[0], Math.min(b[1], fs / 2 * 0.95)]; }
  // recalcul de la dernière mesure (bande, machine ou défaut d'essai modifiés)
  function recompute(newTest) {
    var r = S.raw; if (!r) return;
    if (r.src === "red") computeRed(r.bA, r.bM);
    else { if (newTest && r.src === "test") { r = processTest(); r.src = "test"; S.raw = r; } computeBlk(r); }
  }
  function computeBlk(blk) {
    var src = blk.src, useEnv = blk.fs >= 4000;
    var b = bandFor(blk.fs);
    var R = AV.analyse(blk.x, blk.fs, { calib: blk.calib, fLo: fLoIso(), env: useEnv ? b : null });
    R.src = src; R.time = Date.now(); R.axe = src === "acc" ? $("acc-axe").value : ""; R.test = src === "test" ? $("test-def").value : "";
    S.last = R; S.lastX = blk.x;
    S.diag = AV.diagnoseAuto(R, cfg);
    showResult(R);
  }
  function showResult(R) {
    refreshMarkers();
    var u = $("spec-unit").value, arr, unit, db = false;
    if (!R.calib) { arr = R.amp; unit = "dB rel."; db = true; }
    else if (u === "acc") { arr = R.amp.map(function (a) { return a / Math.SQRT2; }); unit = "m/s² eff."; }
    else { arr = R.vel; unit = "mm/s eff."; }
    pSpec.set(arr, R.df, unit, db, specDefMax());
    if (R.env) pEnv.set(R.env, R.edf, R.calib ? "m/s²" : "dB rel.", !R.calib, envDefMax());
    else { pEnv.arr = null; pEnv.draw(); $("env-read").textContent = "Spectre d'enveloppe : il faut le micro (ou le signal d'essai). L'accéléromètre du téléphone est trop lent pour voir les chocs des roulements."; }
    drawWave($("cv-wave"), S.lastX, R.fs);
    $("bilan").innerHTML = bilanHtml(R, S.diag);
    // valeurs
    var K = R.calib ? R : R.acc;
    if (K) {
      $("k-v").textContent = fmt(K.vrms, 2) + " mm/s";
      var z = AV.isoZone(K.vrms, cfg.classe); $("k-zone").innerHTML = '<span class="zone z' + z + '">' + esc(AV.ZONES[z].split(" – ")[0] + " – " + AV.ZONES[z].split(" – ")[1].split(",")[0]) + "</span>";
      $("k-a-l").textContent = "Accélération eff."; $("k-a").textContent = fmt(K.arms, 2) + " m/s²";
      if (K.fs / 2 < 100) $("k-zone").innerHTML += '<i style="display:block">bande ' + fmt(K.band[0], 0) + "–" + fmt(K.band[1], 0) + " Hz seulement</i>";
    } else {
      $("k-v").textContent = "—"; $("k-zone").innerHTML = "<i>micro non calibré</i>";
      $("k-a-l").textContent = "Niveau global"; $("k-a").textContent = fmt(20 * Math.log10(Math.max(R.rms, 1e-9)), 1) + " dB";
    }
    $("k-c").textContent = fmt(R.crest, 1); $("k-k").textContent = fmt(R.kurt, 1);
    var f0 = currentF0();
    $("k-f").textContent = fmt(f0, 2) + " Hz"; $("k-f2").textContent = Math.round(f0 * 60) + " tr/min " + (S.diag && S.diag.fMes ? "(mesurée)" : "(nominale)");
    var src = R.calib ? R.vel : R.amp, pk = AV.topPeaks(src, R.df, Math.max(1, 2 * R.df), R.fs / 2 * 0.95, 1)[0];
    if (pk) { var id = AV.identify(pk.f, S.mk, R.df); $("k-p").textContent = fmt(pk.f, pk.f < 100 ? 1 : 0) + " Hz"; $("k-p2").textContent = id ? id.lab : (f0 > 0 ? fmt(pk.f / f0, 2) + "× rotation" : ""); }
    else { $("k-p").textContent = "—"; $("k-p2").textContent = ""; }
    $("btn-diag").disabled = false; $("btn-save").disabled = false;
  }

  function setSrc(src) {
    if (S.running) stopMeasure();
    S.src = src;
    Array.prototype.forEach.call(document.querySelectorAll("#src-seg button"), function (b) { b.classList.toggle("on", b.dataset.src === src); });
    $("acc-opts").hidden = src !== "acc" && src !== "red"; $("test-opts").hidden = src !== "test";
    var u = $("spec-unit");
    if (src === "mic" || src === "red") u.innerHTML = '<option value="db">Niveau (dB relatifs)</option>';
    else u.innerHTML = '<option value="vel">Vitesse (mm/s)</option><option value="acc">Accélération (m/s²)</option>';
    if (src === "test") u.value = "acc";
    $("src-hint").textContent = src === "red" ? "Posez le téléphone à plat sur le carter du réducteur, près d'un palier, le bas du téléphone (micro) contre le métal. Une seule mesure contrôle roulements, dents, alignement pignon / roue et accouplement."
      : src === "acc" ? "Posez le téléphone à plat, bien appuyé sur le palier, puis Démarrer. Idéal pour le balourd, le désalignement et le jeu."
      : src === "mic" ? "Plaquez le bas du téléphone (micro) contre le palier ou utilisez une tige métallique. Idéal pour les roulements et l'engrènement."
      : "Signal calculé pour s'entraîner sans machine : choisissez un défaut et observez le spectre puis le diagnostic.";
  }
  function startMeasure() {
    var p = S.src === "red" ? Promise.all([startMic().then(function () { return 1; }, function (e) { S.micErr = e; return 0; }), startAcc().then(function () { return 1; }, function () { return 0; })]).then(function (r) {
        if (!r[0] && !r[1]) throw S.micErr || new Error("Aucun capteur disponible.");
        if (!r[0]) toast("Micro refusé : seuls l'accouplement et les arbres seront contrôlés.");
      })
      : S.src === "acc" ? startAcc() : S.src === "mic" ? startMic() : Promise.resolve();
    $("btn-start").disabled = true;
    p.then(function () {
      S.running = true; S.hold = false; $("btn-start").disabled = false; $("btn-start").textContent = "■ Arrêter"; $("btn-hold").disabled = false; $("btn-hold").textContent = "❚❚ Figer";
      $("hdr-state").textContent = "Mesure"; $("hdr-state").classList.add("on");
      S.timer = setInterval(tick, S.src === "acc" ? 500 : 700); setTimeout(tick, 150);
      try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { S.wake = w; }, function () { }); } catch (e) { }
    }, function (e) {
      $("btn-start").disabled = false;
      var m = e && e.name === "NotAllowedError" ? "Accès refusé. Autorisez le micro pour cette page (cadenas à gauche de l'adresse) ou dans les réglages de l'appli." : (e && e.message) || "Capteur indisponible.";
      toast(m); $("src-hint").textContent = m;
    });
  }
  function stopMeasure() {
    S.running = false; clearInterval(S.timer); S.timer = null;
    stopAcc(); stopMic();
    if (S.wake) { try { S.wake.release(); } catch (e) { } S.wake = null; }
    $("btn-start").textContent = "▶ Démarrer la mesure"; $("btn-hold").disabled = true; $("btn-hold").textContent = "❚❚ Figer";
    $("hdr-state").textContent = S.last ? "Figé" : "Arrêt"; $("hdr-state").classList.remove("on");
  }

  /* ---------- Onglet Machine / fréquences ---------- */
  function renderFreq() {
    var h = '<div class="card"><h2>Machine surveillée</h2>' +
      '<label class="f"><span>Nom de l\'équipement</span><input id="m-nom" value="' + esc(cfg.nom) + '" maxlength="80"></label>' +
      '<div class="grid2"><label class="f"><span>Vitesse du moteur (tr/min)</span><input id="m-rpm" inputmode="decimal" value="' + esc(cfg.rpm) + '"></label>' +
      '<label class="f"><span>Classe ISO 10816-3</span><select id="m-classe">' + Object.keys(AV.CLASSES).map(function (k) { return '<option value="' + k + '"' + (k === cfg.classe ? " selected" : "") + ">" + esc(AV.CLASSES[k].nom) + "</option>"; }).join("") + "</select></label></div>" +
      '<p class="hint">La vitesse réelle est recalée automatiquement sur le pic 1× quand il est bien visible.</p></div>';
    h += '<div class="card"><div class="card-h"><h2>Réducteur : étages d\'engrenages</h2></div>';
    if (!cfg.etages.length) h += '<p class="hint">Aucun étage : moteur seul ou entraînement direct.</p>';
    cfg.etages.forEach(function (e, i) {
      h += '<div class="item"><div class="item-h"><b>Étage ' + (i + 1) + "</b>" + '<button type="button" class="btn small danger" data-act="del-et" data-i="' + i + '">Retirer</button></div>' +
        '<div class="grid2"><label class="f"><span>Z pignon (menant)</span><input data-et="' + i + '" data-k="z1" inputmode="numeric" value="' + e.z1 + '"></label>' +
        '<label class="f"><span>Z roue (menée)</span><input data-et="' + i + '" data-k="z2" inputmode="numeric" value="' + e.z2 + '"></label></div></div>';
    });
    if (cfg.etages.length < 4) h += '<div class="row-btn"><button type="button" class="btn" data-act="add-et">+ Ajouter un étage</button></div>';
    h += "</div>";
    var arbres = AV.shaftNames(cfg.etages.length);
    h += '<div class="card"><h2>Roulements</h2><p class="hint" style="margin-top:0">Pour les gros roulements (rotule, coniques), entrez les <b>facteurs du fabricant</b> (SKF, FAG : BPFO, BPFI… en multiples de la rotation). Les géométries de la liste sont <b>approximatives</b>.</p>';
    cfg.roulements.forEach(function (b, i) {
      h += '<div class="item"><div class="item-h"><b>R' + (i + 1) + "</b>" + '<button type="button" class="btn small danger" data-act="del-rl" data-i="' + i + '">Retirer</button></div>' +
        '<label class="f"><span>Emplacement</span><input data-rl="' + i + '" data-k="nom" value="' + esc(b.nom) + '" maxlength="60"></label>' +
        '<div class="grid2"><label class="f"><span>Sur l\'arbre</span><select data-rl="' + i + '" data-k="arbre" data-s="1">' + arbres.map(function (a, j) { return '<option value="' + j + '"' + (j === b.arbre ? " selected" : "") + ">" + esc(a) + "</option>"; }).join("") + "</select></label>" +
        '<label class="f"><span>Données</span><select data-rl="' + i + '" data-k="mode" data-s="1"><option value="ref"' + (b.mode === "ref" ? " selected" : "") + '>Référence (liste)</option><option value="fac"' + (b.mode === "fac" ? " selected" : "") + '>Facteurs du fabricant</option><option value="geo"' + (b.mode === "geo" ? " selected" : "") + ">Géométrie (n, d, D)</option></select></label></div>";
      if (b.mode === "ref") h += '<label class="f"><span>Référence (roulement à billes)</span><select data-rl="' + i + '" data-k="ref">' + Object.keys(AV.BEARINGS).map(function (r) { return "<option" + (r === b.ref ? " selected" : "") + ">" + r + "</option>"; }).join("") + "</select></label>";
      else if (b.mode === "fac") h += '<div class="grid4">' + ["bpfo", "bpfi", "bsf", "ftf"].map(function (k) { return '<label class="f"><span>' + k.toUpperCase() + '</span><input data-rl="' + i + '" data-k="' + k + '" inputmode="decimal" value="' + esc(b[k]) + '"></label>'; }).join("") + "</div>";
      else h += '<div class="grid4"><label class="f"><span>n éléments</span><input data-rl="' + i + '" data-k="n" inputmode="numeric" value="' + esc(b.n) + '"></label><label class="f"><span>d (mm)</span><input data-rl="' + i + '" data-k="d" inputmode="decimal" value="' + esc(b.d) + '"></label><label class="f"><span>D primitif (mm)</span><input data-rl="' + i + '" data-k="D" inputmode="decimal" value="' + esc(b.D) + '"></label><label class="f"><span>Angle α (°)</span><input data-rl="' + i + '" data-k="ang" inputmode="decimal" value="' + esc(b.ang) + '"></label></div>';
      h += "</div>";
    });
    if (cfg.roulements.length < 10) h += '<div class="row-btn"><button type="button" class="btn" data-act="add-rl">+ Ajouter un roulement</button></div>';
    h += "</div>";
    h += '<div class="card"><h2>Fréquences caractéristiques</h2><div id="freq-res"></div></div>';
    h += '<div class="card"><h2>Machine par défaut</h2><p class="hint" style="margin-top:0">Recharge l\'exemple du réducteur SEW X3KS230 (1475 tr/min, i = 20,08).</p><div class="row-btn"><button type="button" class="btn" data-act="reset-cfg">Recharger l\'exemple</button></div></div>';
    $("v-freq").innerHTML = h;
    renderFreqRes();
  }
  function renderFreqRes() {
    var F = AV.computeFreqs(cfg), h = "";
    function row(n, f, extra) { return "<tr><td>" + n + '</td><td class="n">' + (f > 0 ? fmt(f, f < 10 ? 3 : f < 100 ? 2 : 1) : "—") + '</td><td class="n">' + (f > 0 ? Math.round(f * 60) : "—") + "</td>" + (extra != null ? '<td class="n">' + extra + "</td>" : "") + "</tr>"; }
    h += '<h3>Arbres</h3><div class="tw"><table><tr><th>Arbre</th><th class="n">Hz</th><th class="n">tr/min</th></tr>' + F.shafts.map(function (s) { return row(esc(s.nom) + " (" + s.court + ")", s.f); }).join("") + "</table></div>";
    if (F.gears.length) {
      var it = 1; F.gears.forEach(function (g) { if (g.z1 > 0 && g.z2 > 0) it *= g.z2 / g.z1; });
      h += '<h3>Engrènements</h3><div class="tw"><table><tr><th>Étage</th><th class="n">GMF Hz</th><th class="n">c/min</th></tr>' +
        F.gears.map(function (g) { return row("Étage " + g.etage + " (" + g.z1 + "/" + g.z2 + ")", g.gmf); }).join("") + "</table></div>" +
        '<p class="hint">Rapport total i = ' + fmt(it, 2) + ". Fréquence de coïncidence des dents (étage 1) : " + fmt(F.gears[0].fht, 3) + " Hz.</p>";
    }
    if (F.bearings.length) {
      h += '<h3>Roulements</h3><div class="tw"><table><tr><th>Roulement</th><th class="n">BPFO</th><th class="n">BPFI</th><th class="n">BSF</th><th class="n">FTF</th></tr>' +
        F.bearings.map(function (b) { return "<tr><td>" + b.court + " · " + esc(b.nom) + '<br><small style="color:var(--muted)">' + esc(b.ref === "facteurs" ? "facteurs fabricant" : b.ref) + " · " + fmt(b.fr, 2) + ' Hz</small></td><td class="n">' + fmt(b.bpfo, 1) + '</td><td class="n">' + fmt(b.bpfi, 1) + '</td><td class="n">' + fmt(b.bsf, 1) + '</td><td class="n">' + fmt(b.ftf, 2) + "</td></tr>"; }).join("") +
        '</table></div><p class="hint">Valeurs en Hz. BPFO : bague extérieure · BPFI : bague intérieure · BSF : élément roulant · FTF : cage.</p>';
    }
    $("freq-res").innerHTML = h;
  }
  $("v-freq").addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "m-nom") cfg.nom = t.value;
    else if (t.id === "m-rpm") cfg.rpm = Math.max(0, num(t.value));
    else if (t.dataset.et != null) cfg.etages[+t.dataset.et][t.dataset.k] = Math.max(0, Math.round(num(t.value)));
    else if (t.dataset.rl != null && !t.dataset.s && t.tagName !== "SELECT") { var b = cfg.roulements[+t.dataset.rl]; b[t.dataset.k] = t.dataset.k === "nom" ? t.value : num(t.value); }
    else return;
    saveCfg(); renderFreqRes();
  });
  $("v-freq").addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "m-classe") { cfg.classe = t.value; saveCfg(); return; }
    if (t.dataset.rl != null && t.tagName === "SELECT") {
      var b = cfg.roulements[+t.dataset.rl], k = t.dataset.k;
      b[k] = k === "arbre" ? +t.value : t.value;
      if (k === "mode" && t.value === "fac" && !(b.bpfo > 0)) { var f = AV.factorsOf({ mode: "ref", ref: b.ref }); b.bpfo = +f.bpfo.toFixed(3); b.bpfi = +f.bpfi.toFixed(3); b.bsf = +f.bsf.toFixed(3); b.ftf = +f.ftf.toFixed(3); }
      if (k === "mode" && t.value === "geo") { var g = AV.BEARINGS[b.ref] || [9, 7.94, 39.04]; b.n = g[0]; b.d = g[1]; b.D = g[2]; b.ang = 0; }
      saveCfg(); if (k === "mode") renderFreq(); else renderFreqRes();
    }
  });
  $("v-freq").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return; var a = b.dataset.act, i = +b.dataset.i;
    if (a === "add-et") cfg.etages.push({ z1: 20, z2: 60 });
    else if (a === "del-et") { cfg.etages.splice(i, 1); var nA = cfg.etages.length; cfg.roulements.forEach(function (r) { if (r.arbre > nA) r.arbre = nA; }); }
    else if (a === "add-rl") cfg.roulements.push({ nom: "Nouveau palier", arbre: 0, mode: "ref", ref: "6205", n: 9, d: 7.94, D: 39.04, ang: 0, bpfo: 0, bpfi: 0, bsf: 0, ftf: 0 });
    else if (a === "del-rl") cfg.roulements.splice(i, 1);
    else if (a === "reset-cfg") { cfg = cleanCfg(defaultCfg()); toast("Exemple rechargé"); }
    else return;
    cfg = cleanCfg(cfg); saveCfg(); renderFreq();
  });

  /* ---------- Onglet Diagnostic ---------- */
  var Q = readJson("av.sym", {});
  if (!Q || typeof Q !== "object") Q = {};
  function confCls(c) { return c === "élevée" ? "é" : c === "moyenne" ? "m" : "f"; }
  function defHtml(x) {
    return '<div class="def c-' + confCls(x.conf) + '"><div class="item-h"><h4>' + esc(x.titre) + '</h4><span class="conf conf-' + confCls(x.conf) + '">Probabilité ' + esc(x.conf) + "</span></div>" +
      '<div class="org">' + esc(x.organe) + "</div>" +
      '<div class="lbl">Ce que montre la mesure</div><ul>' + x.preuves.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
      '<div class="lbl">Causes possibles</div><ul>' + x.causes.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
      '<div class="lbl">Que faire</div><ul>' + x.actions.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div>";
  }
  function renderDiag() {
    var h = '<div class="card"><h2>Diagnostic automatique</h2>';
    var R = S.last, D = S.diag;
    if (!R) h += '<p class="empty">Faites d\'abord une mesure (onglet Mesure), ou utilisez le « Signal d\'essai » pour vous entraîner.</p>';
    else {
      var srcN = { red: "Réducteur (micro + accéléromètre)", acc: "Accéléromètre", mic: "Micro", test: "Signal d'essai" }[R.src];
      h += '<p class="hint" style="margin-top:0">' + esc(srcN) + (R.test ? " (" + esc(testName(R.test)) + ")" : "") + " · " + new Date(R.time).toLocaleString("fr-FR") + " · " + esc(cfg.nom) + "</p>";
      h += '<h3 style="margin-top:4px">Bilan par organe</h3>' + bilanHtml(R, D);
      var K = R.calib ? R : R.acc;
      if (K) { var z = AV.isoZone(K.vrms, cfg.classe); h += '<div class="item"><div class="item-h"><b>Sévérité globale : ' + fmt(K.vrms, 2) + ' mm/s eff.</b><span class="zone z' + z + '">' + z + "</span></div><p class=\"hint\" style=\"margin-top:4px\">" + esc(AV.ZONES[z]) + " (" + esc(AV.CLASSES[cfg.classe].nom) + ")." + (K.fs / 2 < 200 ? " Attention : bande limitée à " + fmt(K.band[0], 0) + "–" + fmt(K.band[1], 0) + " Hz par le capteur du téléphone." : "") + "</p></div>"; }
      if (D.defauts.length) h += D.defauts.map(defHtml).join("");
      else h += '<div class="item"><b>Aucun défaut caractéristique détecté.</b><p class="hint" style="margin-top:4px">Aucun pic anormal aux fréquences de la machine. Continuer la surveillance (même point, même direction).</p></div>';
      if (D.infos.length) h += '<h3>Informations</h3><ul style="font-size:14px;margin:0;padding-left:18px">' + D.infos.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
      // pics principaux
      var src = R.calib ? R.vel : R.amp, pk = AV.topPeaks(src, R.df, Math.max(1, 2 * R.df), R.fs / 2 * 0.95, 8);
      if (pk.length) {
        h += '<h3>Pics principaux du spectre</h3><div class="tw"><table><tr><th class="n">Fréquence</th><th class="n">' + (R.calib ? "mm/s" : "dB") + '</th><th>Identification</th></tr>' +
          pk.sort(function (a, b) { return a.f - b.f; }).map(function (p) { var id = AV.identify(p.f, S.mk, R.df); return '<tr><td class="n">' + fmt(p.f, p.f < 100 ? 2 : 1) + ' Hz</td><td class="n">' + (R.calib ? fmt(p.a, 2) : fmt(20 * Math.log10(p.a), 1)) + "</td><td>" + (id ? esc(id.nom) : '<span style="color:var(--muted)">' + fmt(p.f / currentF0(), 2) + "× rotation</span>") + "</td></tr>"; }).join("") + "</table></div>";
      }
      h += '<div class="warnbox">Diagnostic d\'aide au dépistage. Confirmez par une inspection, l\'analyse d\'huile ou un analyseur de vibrations avant une décision importante.</div>';
      h += '<div class="row-btn"><button type="button" class="btn" data-act="go-save">Enregistrer la mesure</button></div>';
    }
    h += "</div>";
    // questionnaire
    h += '<div class="card"><h2>Diagnostic par symptômes</h2><p class="hint" style="margin-top:0">Cochez ce que vous constatez sur la machine (bruit, température, huile, historique).</p>';
    h += AV.SYMPTOMES.map(function (s) { return '<label class="sym"><input type="checkbox" data-sym="' + s[0] + '"' + (Q[s[0]] ? " checked" : "") + "><span>" + esc(s[1]) + "</span></label>"; }).join("");
    h += '<div id="q-res"></div><div class="row-btn"><button type="button" class="btn small" data-act="q-clear">Tout décocher</button></div></div>';
    $("v-diag").innerHTML = h;
    renderQ();
  }
  function renderQ() {
    var r = AV.diagnoseQuestions(Q), h = "";
    if (!r.length) h = '<p class="hint">Cochez au moins un symptôme pour voir les causes probables.</p>';
    else {
      h = '<h3>Causes les plus probables</h3>' + r.slice(0, 5).map(function (c, i) {
        return '<div class="item"><div class="item-h"><b>' + (i + 1) + ". " + esc(c.nom) + '</b><span class="conf conf-' + (c.pct >= 60 ? "é" : c.pct >= 35 ? "m" : "f") + '">' + c.pct + ' %</span></div><div class="bar"><span style="width:' + c.pct + '%"></span></div><p class="hint" style="margin-top:6px">' + esc(c.action) + "</p></div>";
      }).join("");
    }
    var el = $("q-res"); if (el) el.innerHTML = h;
  }
  $("v-diag").addEventListener("change", function (e) { var t = e.target; if (t.dataset.sym) { if (t.checked) Q[t.dataset.sym] = 1; else delete Q[t.dataset.sym]; lsSet("av.sym", JSON.stringify(Q)); renderQ(); } });
  $("v-diag").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    if (b.dataset.act === "q-clear") { Q = {}; lsSet("av.sym", "{}"); renderDiag(); }
    if (b.dataset.act === "go-save") openSave();
  });
  function testName(k) { var t = AV.TEST_DEFAUTS.filter(function (x) { return x[0] === k; })[0]; return t ? t[1] : k; }

  /* ---------- Historique ---------- */
  var POINTS = ["P1 – Moteur côté opposé", "P2 – Moteur côté accouplement", "P3 – Réducteur entrée", "P4 – Réducteur intermédiaire", "P5 – Réducteur sortie", "P6 – Machine entraînée", "Autre"];
  function cleanHist(a) {
    return (Array.isArray(a) ? a : []).filter(function (m) { return m && typeof m === "object" && typeof m.id === "string"; }).map(function (m) {
      return { id: m.id, time: +m.time || 0, equip: String(m.equip || ""), point: String(m.point || ""), dir: ["H", "V", "A", ""].indexOf(m.dir) >= 0 ? m.dir : "", note: String(m.note || ""),
        src: ["red", "acc", "mic", "test"].indexOf(m.src) >= 0 ? m.src : "acc", test: String(m.test || ""), calib: !!m.calib, vrms: +m.vrms || 0, arms: +m.arms || 0, level: +m.level || 0, crest: +m.crest || 0, kurt: +m.kurt || 0,
        zone: "ABCD".indexOf(m.zone) >= 0 && m.zone ? m.zone : "", classe: String(m.classe || ""), f0: +m.f0 || 0, fs: +m.fs || 0,
        defauts: (Array.isArray(m.defauts) ? m.defauts : []).map(function (d) { return { titre: String(d && d.titre || ""), organe: String(d && d.organe || ""), conf: String(d && d.conf || "") }; }),
        spec: m.spec && Array.isArray(m.spec.v) ? { fmax: +m.spec.fmax || 0, unit: String(m.spec.unit || ""), db: !!m.spec.db, v: m.spec.v.map(Number).slice(0, 400) } : null };
    });
  }
  var H = cleanHist(readJson("av.hist", []));
  function saveHist() { lsSet("av.hist", JSON.stringify(H)); }
  function snapSpec(R) {
    var arr = R.calib ? R.vel : R.amp, fmax = Math.min(R.fs / 2, specDefMax()), n = 200, d = R.df, v = [];
    for (var i = 0; i < n; i++) { var a0 = Math.max(1, Math.floor(i * fmax / n / d)), a1 = Math.max(a0, Math.floor((i + 1) * fmax / n / d)), m = 0; for (var k = a0; k <= a1 && k < arr.length; k++) m = Math.max(m, arr[k]); v.push(R.calib ? +m.toFixed(4) : +(20 * Math.log10(Math.max(m, 1e-9))).toFixed(1)); }
    return { fmax: fmax, unit: R.calib ? "mm/s" : "dB rel.", db: !R.calib, v: v };
  }
  var lastSave = readJson("av.last", { equip: "", point: POINTS[2], dir: "H" });
  function openSave() {
    if (!S.last) { toast("Aucune mesure à enregistrer"); return; }
    var m = document.createElement("div"); m.className = "modal";
    var eq = lastSave.equip || cfg.nom;
    m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="Enregistrer la mesure"><h2 style="margin:0 0 6px">Enregistrer la mesure</h2>' +
      '<label class="f"><span>Équipement</span><input id="sv-eq" maxlength="80" value="' + esc(eq) + '"></label>' +
      '<label class="f"><span>Point de mesure</span><select id="sv-pt">' + POINTS.map(function (p) { return "<option" + (p === lastSave.point ? " selected" : "") + ">" + esc(p) + "</option>"; }).join("") + "</select></label>" +
      '<label class="f"><span>Direction</span><div class="seg" id="sv-dir">' + ["H", "V", "A"].map(function (d) { return '<button type="button" data-d="' + d + '"' + (d === lastSave.dir ? ' class="on"' : "") + ">" + { H: "H horizontal", V: "V vertical", A: "A axial" }[d] + "</button>"; }).join("") + "</div></label>" +
      '<label class="f"><span>Remarque (facultatif)</span><textarea id="sv-note" maxlength="400" placeholder="Ex. : bruit anormal, température 75 °C, huile noire"></textarea></label>' +
      '<div class="row-btn"><button type="button" class="btn" data-x="cancel">Annuler</button><button type="button" class="btn primary" data-x="ok">Enregistrer</button></div></div>';
    document.body.appendChild(m);
    var dir = lastSave.dir || "H";
    m.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (e.target === m || (b && b.dataset.x === "cancel")) { m.remove(); return; }
      if (b && b.dataset.d) { dir = b.dataset.d; Array.prototype.forEach.call(m.querySelectorAll("#sv-dir button"), function (x) { x.classList.toggle("on", x === b); }); return; }
      if (b && b.dataset.x === "ok") {
        var R = S.last, D = S.diag, K = R.calib ? R : R.acc;
        var rec = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), time: R.time, equip: $("sv-eq").value.trim() || cfg.nom, point: $("sv-pt").value, dir: dir, note: $("sv-note").value.trim(),
          src: R.src, test: R.test || "", calib: !!K, vrms: K ? +K.vrms.toFixed(3) : 0, arms: K ? +K.arms.toFixed(3) : 0, level: R.calib ? 0 : +(20 * Math.log10(Math.max(R.rms, 1e-9))).toFixed(1),
          crest: +R.crest.toFixed(2), kurt: +R.kurt.toFixed(2), zone: K ? AV.isoZone(K.vrms, cfg.classe) : "", classe: cfg.classe, f0: +currentF0().toFixed(3), fs: Math.round(R.fs),
          defauts: D.defauts.map(function (d) { return { titre: d.titre, organe: d.organe, conf: d.conf }; }), spec: snapSpec(R) };
        H.unshift(cleanHist([rec])[0]); if (H.length > 300) H.length = 300; saveHist();
        lastSave = { equip: rec.equip, point: rec.point, dir: dir }; lsSet("av.last", JSON.stringify(lastSave));
        m.remove(); toast("Mesure enregistrée dans l'historique");
        if (curView === "hist") renderHist();
      }
    });
    setTimeout(function () { var i = $("sv-eq"); if (i) i.focus(); }, 50);
  }
  var HF = { equip: "", confirm: null, open: null };
  function recText(m) {
    var L = ["*MESURE DE VIBRATION*", m.equip + " — " + m.point + (m.dir ? " — " + m.dir : ""), new Date(m.time).toLocaleString("fr-FR"),
      "Capteur : " + { red: "micro + accéléromètre (réducteur)", acc: "accéléromètre du téléphone", mic: "micro du téléphone", test: "signal d'essai" }[m.src] + (m.test ? " (" + testName(m.test) + ")" : "")];
    if (m.calib) L.push("Vitesse eff. : " + fmt(m.vrms, 2) + " mm/s — " + (AV.ZONES[m.zone] || ""), "Accélération eff. : " + fmt(m.arms, 2) + " m/s²");
    else L.push("Niveau global : " + fmt(m.level, 1) + " dB (relatif)");
    L.push("Facteur de crête : " + fmt(m.crest, 1) + " · Kurtosis : " + fmt(m.kurt, 1), "Rotation : " + Math.round(m.f0 * 60) + " tr/min");
    L.push("", "*DIAGNOSTIC*");
    if (m.defauts.length) m.defauts.forEach(function (d) { L.push("• " + d.titre + " — " + d.organe + " (probabilité " + d.conf + ")"); });
    else L.push("Aucun défaut caractéristique détecté.");
    if (m.note) L.push("", "*REMARQUE*", m.note);
    return L.join("\n");
  }
  function renderHist() {
    var eqs = []; H.forEach(function (m) { if (eqs.indexOf(m.equip) < 0) eqs.push(m.equip); });
    if (HF.equip && eqs.indexOf(HF.equip) < 0) HF.equip = "";
    var list = H.filter(function (m) { return !HF.equip || m.equip === HF.equip; });
    var h = '<div class="card"><div class="card-h"><h2>Historique (' + H.length + ")</h2></div>";
    if (!H.length) h += '<p class="empty">Aucune mesure enregistrée. Après une mesure, touchez « Enregistrer la mesure ».</p>';
    else {
      h += '<label class="f"><span>Équipement</span><select id="h-eq"><option value="">Tous les équipements</option>' + eqs.map(function (e) { return "<option" + (e === HF.equip ? " selected" : "") + ">" + esc(e) + "</option>"; }).join("") + "</select></label>";
      h += list.map(function (m) {
        var op = HF.open === m.id;
        var s = '<div class="item"><div class="item-h"><b>' + esc(m.point) + (m.dir ? " · " + m.dir : "") + "</b>" + (m.calib ? '<span class="zone z' + m.zone + '">' + fmt(m.vrms, 2) + " mm/s</span>" : '<span class="zone" style="background:var(--panel)">' + fmt(m.level, 1) + " dB</span>") + "</div>" +
          '<div class="hint" style="margin-top:2px">' + esc(m.equip) + " · " + new Date(m.time).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) + " · " + ({ red: "réducteur", acc: "accéléro.", mic: "micro", test: "essai" }[m.src]) + "</div>" +
          '<div style="font-size:14px;margin-top:4px">' + (m.defauts.length ? m.defauts.map(function (d) { return esc(d.titre) + ' <span style="color:var(--muted)">(' + esc(d.conf) + ")</span>"; }).join(" · ") : '<span style="color:var(--ok)">Aucun défaut caractéristique</span>') + "</div>";
        if (op) {
          s += (m.note ? '<p style="font-size:14px;margin:6px 0 0">' + esc(m.note) + "</p>" : "") + '<canvas class="trend" data-snap="' + m.id + '" style="height:150px;margin-top:8px"></canvas>' +
            '<div class="row-btn"><a class="btn small" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(recText(m)) + '">WhatsApp</a>' +
            '<button type="button" class="btn small" data-act="pdf" data-id="' + m.id + '">' + (isNative ? "Partager le PDF" : "PDF") + "</button>" +
            (HF.confirm === m.id ? '<button type="button" class="btn small danger" data-act="del-yes" data-id="' + m.id + '">Confirmer</button><button type="button" class="btn small" data-act="del-no">Garder</button>' : '<button type="button" class="btn small danger" data-act="del" data-id="' + m.id + '">Supprimer</button>') + "</div>";
        }
        s += '<div class="row-btn" style="margin-top:6px"><button type="button" class="btn small" data-act="open" data-id="' + m.id + '">' + (op ? "Réduire" : "Détails") + "</button></div></div>";
        return s;
      }).join("");
    }
    h += "</div>";
    // tendance
    if (H.length) {
      var groups = {}; list.forEach(function (m) { if (m.calib) { var k = m.equip + " | " + m.point + (m.dir ? " | " + m.dir : ""); (groups[k] = groups[k] || []).push(m); } });
      var keys = Object.keys(groups);
      h += '<div class="card"><h2>Tendance de la vitesse vibratoire</h2>';
      if (!keys.length) h += '<p class="hint" style="margin-top:0">La tendance utilise les mesures à l\'accéléromètre (ou d\'essai) en mm/s.</p>';
      else { HF.tk = keys.indexOf(HF.tk) >= 0 ? HF.tk : keys[0]; h += '<label class="f"><span>Point suivi</span><select id="h-tk">' + keys.map(function (k) { return "<option" + (k === HF.tk ? " selected" : "") + ">" + esc(k) + "</option>"; }).join("") + '</select></label><canvas class="trend" id="cv-trend" style="margin-top:10px"></canvas><p class="hint">Lignes : limites des zones ISO de la classe de la machine. Une hausse régulière annonce une dégradation.</p>'; }
      h += "</div>";
      HF.groups = groups;
    }
    h += '<div class="card"><h2>Sauvegarde</h2><p class="hint" style="margin-top:0">Les mesures restent sur ce téléphone. Faites une copie de sauvegarde (fichier) pour ne rien perdre en changeant de téléphone.</p><div class="row-btn"><button type="button" class="btn" data-act="export">Exporter la sauvegarde</button><button type="button" class="btn" data-act="import">Importer une sauvegarde</button></div><input type="file" id="h-file" accept=".json,application/json" hidden></div>';
    $("v-hist").innerHTML = h;
    Array.prototype.forEach.call(document.querySelectorAll("canvas[data-snap]"), function (cv) { var m = H.filter(function (x) { return x.id === cv.dataset.snap; })[0]; if (m && m.spec) drawSnap(cv, m.spec); });
    if ($("cv-trend")) drawTrend($("cv-trend"), HF.groups[HF.tk]);
  }
  function drawSnap(cv, sp) {
    var p = new Plot(cv, null, {}); var arr = new Float64Array(sp.v.length + 1); for (var i = 0; i < sp.v.length; i++) arr[i + 1] = sp.db ? Math.pow(10, sp.v[i] / 20) : sp.v[i];
    p.set(arr, sp.fmax / sp.v.length, sp.unit, sp.db, sp.fmax);
  }
  function drawTrend(cv, pts) {
    pts = (pts || []).slice().sort(function (a, b) { return a.time - b.time; });
    var dpr = window.devicePixelRatio || 1, W = cv.clientWidth, Hh = cv.clientHeight; cv.width = W * dpr; cv.height = Hh * dpr;
    var c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, Hh);
    var L = (AV.CLASSES[pts.length ? pts[pts.length - 1].classe : cfg.classe] || AV.CLASSES[cfg.classe]).l, ml = 40, mr = 10, mt = 10, mb = 24, pw = W - ml - mr, ph = Hh - mt - mb;
    var ymax = Math.max(L[2] * 1.25, Math.max.apply(null, pts.map(function (p) { return p.vrms; })) * 1.15);
    function Y(v) { return mt + ph - v / ymax * ph; }
    c.font = "11px system-ui,Arial"; c.fillStyle = "#93a1ae"; c.textAlign = "right";
    [[L[0], "#5fae7c"], [L[1], "#e0a23a"], [L[2], "#e06654"]].forEach(function (l) { c.strokeStyle = l[1]; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(ml, Y(l[0])); c.lineTo(ml + pw, Y(l[0])); c.stroke(); c.setLineDash([]); c.fillText(fmt(l[0], 1), ml - 4, Y(l[0]) + 4); });
    c.fillText("mm/s", ml - 4, mt + 8);
    if (!pts.length) return;
    var t0 = pts[0].time, t1 = pts[pts.length - 1].time, span = Math.max(1, t1 - t0);
    function X(t) { return pts.length === 1 ? ml + pw / 2 : ml + (t - t0) / span * pw; }
    c.strokeStyle = "#cfe3f1"; c.lineWidth = 2; c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(X(p.time), Y(p.vrms)); else c.moveTo(X(p.time), Y(p.vrms)); }); c.stroke();
    var zc = { A: "#5fae7c", B: "#b9c46a", C: "#e0a23a", D: "#e06654" };
    pts.forEach(function (p) { c.fillStyle = zc[p.zone] || "#cfe3f1"; c.beginPath(); c.arc(X(p.time), Y(p.vrms), 4.5, 0, 7); c.fill(); });
    c.fillStyle = "#93a1ae"; c.textAlign = "left"; c.fillText(new Date(t0).toLocaleDateString("fr-FR"), ml, Hh - 6); c.textAlign = "right"; c.fillText(new Date(t1).toLocaleDateString("fr-FR"), ml + pw, Hh - 6);
  }
  $("v-hist").addEventListener("change", function (e) {
    if (e.target.id === "h-eq") { HF.equip = e.target.value; renderHist(); }
    if (e.target.id === "h-tk") { HF.tk = e.target.value; drawTrend($("cv-trend"), HF.groups[HF.tk]); }
    if (e.target.id === "h-file") importFile(e.target.files && e.target.files[0]);
  });
  $("v-hist").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return; var a = b.dataset.act, id = b.dataset.id;
    if (a === "open") { HF.open = HF.open === id ? null : id; HF.confirm = null; renderHist(); }
    else if (a === "del") { HF.confirm = id; renderHist(); }
    else if (a === "del-no") { HF.confirm = null; renderHist(); }
    else if (a === "del-yes") { H = H.filter(function (m) { return m.id !== id; }); saveHist(); HF.confirm = null; toast("Mesure supprimée"); renderHist(); }
    else if (a === "pdf") pdfRec(H.filter(function (m) { return m.id === id; })[0]);
    else if (a === "export") exportBackup();
    else if (a === "import") $("h-file").click();
  });

  /* ---------- Fichiers : PDF, sauvegarde ---------- */
  function shareOrSave(name, blob, b64, mime) {
    if (isNative) {
      return CapN.nativePromise("Filesystem", "writeFile", { path: name, data: b64, directory: "CACHE" }).then(function (r) {
        return CapN.nativePromise("Share", "share", { title: name, dialogTitle: "Envoyer le fichier", files: [r.uri] });
      }).then(null, function (e) { if (e && /cancel/i.test(String(e.message || e))) return; toast("Le fichier n'a pas pu être partagé."); });
    }
    try {
      var url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000); toast("Fichier enregistré : " + name);
    } catch (e) { toast("Enregistrement impossible ici."); }
  }
  function b64utf8(s) { var bytes = new TextEncoder().encode(s), bin = ""; for (var i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(bin); }
  function exportBackup() {
    var data = JSON.stringify({ app: "analyse-vibratoire", version: 1, date: new Date().toISOString(), cfg: cfg, hist: H });
    var name = "Sauvegarde_vibration_" + new Date().toISOString().slice(0, 10) + ".json";
    shareOrSave(name, new Blob([data], { type: "application/json" }), b64utf8(data), "application/json");
  }
  function importFile(f) {
    if (!f) return;
    if (f.size > 8e6) { toast("Fichier trop gros."); return; }
    var r = new FileReader();
    r.onload = function () {
      try {
        var o = JSON.parse(r.result);
        if (!o || o.app !== "analyse-vibratoire") throw new Error();
        var add = cleanHist(o.hist), ids = {}; H.forEach(function (m) { ids[m.id] = 1; });
        var n = 0; add.forEach(function (m) { if (!ids[m.id]) { H.push(m); n++; } });
        H.sort(function (a, b) { return b.time - a.time; }); saveHist();
        toast(n + " mesure(s) importée(s)"); renderHist();
      } catch (e) { toast("Ce fichier n'est pas une sauvegarde de l'appli."); }
    };
    r.readAsText(f);
  }
  function pdfSafe(s) { return String(s == null ? "" : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/œ/g, "oe").replace(/…/g, "...").replace(/≥/g, ">=").replace(/±/g, "+/-").replace(/×/g, "x").replace(/²/g, "2").replace(/[  ]/g, " ").replace(/[^\x0A\x20-\x7E\xA1-\xFF]/g, ""); }
  function pdfRec(m) {
    if (!m) return;
    if (!(window.jspdf && window.jspdf.jsPDF)) { toast("Module PDF indisponible. Utilisez WhatsApp."); return; }
    var doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" }), W = 210, Mg = 15, CW = W - 2 * Mg, y;
    function para(t, size, style, ind, col) { doc.setFont("helvetica", style || "normal"); doc.setFontSize(size); var c = col || [23, 30, 38]; doc.setTextColor(c[0], c[1], c[2]); var lh = size * 0.45; doc.splitTextToSize(pdfSafe(t), CW - (ind || 0)).forEach(function (l) { if (y + lh > 280) { doc.addPage(); y = 20; } doc.text(l, Mg + (ind || 0), y); y += lh; }); }
    function sec(t) { if (y > 255) { doc.addPage(); y = 20; } y += 4; doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(150, 100, 20); doc.text(pdfSafe(t).toUpperCase(), Mg, y); y += 1.8; doc.setDrawColor(150, 100, 20); doc.setLineWidth(0.4); doc.line(Mg, y, W - Mg, y); y += 6; }
    doc.setFillColor(21, 27, 33); doc.rect(0, 0, W, 30, "F"); doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold"); doc.setFontSize(19); doc.text("RAPPORT DE MESURE VIBRATOIRE", Mg, 14);
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.text(pdfSafe(m.equip), Mg, 22);
    doc.text(pdfSafe(new Date(m.time).toLocaleString("fr-FR")), W - Mg, 22, { align: "right" });
    y = 40;
    sec("Mesure");
    para("Point : " + m.point + (m.dir ? "   Direction : " + m.dir : ""), 11, "bold");
    para("Capteur : " + { red: "micro + accéléromètre du téléphone", acc: "accéléromètre du téléphone", mic: "micro du téléphone (niveaux relatifs)", test: "signal d'essai (formation)" }[m.src] + (m.test ? " - " + testName(m.test) : "") + " - " + m.fs + " éch./s", 10.5);
    if (m.calib) { para("Vitesse efficace : " + fmt(m.vrms, 2) + " mm/s   -   " + (AV.ZONES[m.zone] || ""), 11, "bold", 0, m.zone === "D" ? [170, 40, 30] : m.zone === "C" ? [150, 100, 20] : [30, 110, 60]); para("Accélération efficace : " + fmt(m.arms, 2) + " m/s2   -   " + ((AV.CLASSES[m.classe] || {}).nom || ""), 10.5); }
    else para("Niveau global : " + fmt(m.level, 1) + " dB (relatif, non calibré)", 10.5);
    para("Facteur de crête : " + fmt(m.crest, 1) + "   Kurtosis : " + fmt(m.kurt, 1) + "   Rotation : " + Math.round(m.f0 * 60) + " tr/min", 10.5);
    if (m.spec) {
      sec("Spectre (" + m.spec.unit + ")");
      var gx = Mg, gy = y, gw = CW, gh = 55, v = m.spec.v, mx = -1e9, mn = 1e9; v.forEach(function (a) { mx = Math.max(mx, a); mn = Math.min(mn, a); });
      if (!m.spec.db) mn = 0; else mn = Math.max(mn, mx - 70); if (mx <= mn) mx = mn + 1;
      doc.setDrawColor(180, 186, 192); doc.setLineWidth(0.2); doc.rect(gx, gy, gw, gh);
      doc.setDrawColor(20, 60, 110); doc.setLineWidth(0.35);
      for (var i = 1; i < v.length; i++) doc.line(gx + (i - 1) / (v.length - 1) * gw, gy + gh - (Math.max(mn, v[i - 1]) - mn) / (mx - mn) * gh, gx + i / (v.length - 1) * gw, gy + gh - (Math.max(mn, v[i]) - mn) / (mx - mn) * gh);
      doc.setFontSize(8); doc.setTextColor(90, 100, 110); doc.text("0 Hz", gx, gy + gh + 4); doc.text(fmt(m.spec.fmax, 0) + " Hz", gx + gw, gy + gh + 4, { align: "right" }); doc.text(pdfSafe("max " + fmt(mx, 2) + " " + m.spec.unit), gx + 1, gy + 4);
      y = gy + gh + 9;
    }
    sec("Diagnostic");
    if (m.defauts.length) m.defauts.forEach(function (d) { para("- " + d.titre + " : " + d.organe + " (probabilité " + d.conf + ")", 10.5); y += 1; });
    else para("Aucun défaut caractéristique détecté.", 10.5);
    if (m.note) { sec("Remarque"); para(m.note, 10.5); }
    y += 4; para("Diagnostic d'aide au dépistage réalisé avec un téléphone. À confirmer par inspection, analyse d'huile ou analyseur de vibrations.", 9, "italic", 0, [100, 108, 116]);
    if (y > 250) { doc.addPage(); y = 20; } y += 14; doc.setDrawColor(120, 130, 140); doc.line(Mg, y, Mg + 70, y); doc.line(W - Mg - 70, y, W - Mg, y);
    doc.setFontSize(9); doc.setTextColor(86, 99, 113); doc.text("Technicien", Mg, y + 4); doc.text("Visa du responsable", W - Mg - 70, y + 4);
    var name = "Vibration_" + m.equip.replace(/[^A-Za-z0-9]+/g, "_").slice(0, 30) + "_" + new Date(m.time).toISOString().slice(0, 10) + ".pdf";
    if (isNative) { var u = doc.output("datauristring"); shareOrSave(name, null, u.slice(u.indexOf("base64,") + 7), "application/pdf"); }
    else { try { doc.save(name); } catch (e) { toast("Le PDF n'a pas pu être enregistré."); } }
  }

  /* ---------- Schéma : zoom et déplacement au doigt ---------- */
  function panZoom(box) {
    var svg = box.querySelector("svg"), st = { s: 1, x: 0, y: 0 }, pts = {}, g0 = null, lastTap = 0;
    function apply() { svg.style.transform = "translate(" + st.x + "px," + st.y + "px) scale(" + st.s + ")"; }
    function clamp() { var W = box.clientWidth, Hh = box.clientHeight; st.s = Math.min(5, Math.max(1, st.s)); st.x = Math.min(0, Math.max(W - W * st.s, st.x)); st.y = Math.min(0, Math.max(Hh - Hh * st.s, st.y)); }
    function snap() { var ids = Object.keys(pts), r = box.getBoundingClientRect(); if (!ids.length) return null; var a = pts[ids[0]], b = pts[ids[1]] || a; return { cx: (a.x + b.x) / 2 - r.left, cy: (a.y + b.y) / 2 - r.top, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, n: ids.length, s: st.s, x: st.x, y: st.y }; }
    box.addEventListener("pointerdown", function (e) { box.setPointerCapture && box.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; g0 = snap();
      var now = Date.now(); if (Object.keys(pts).length === 1) { if (now - lastTap < 300) { st = { s: 1, x: 0, y: 0 }; apply(); } lastTap = now; } });
    box.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId] || !g0) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var g = snap(); if (!g || g.n !== g0.n) { g0 = g; return; }
      var k = g.n > 1 ? g.d / g0.d : 1, ns = Math.min(5, Math.max(1, g0.s * k)), kk = ns / g0.s;
      st.s = ns; st.x = g.cx - (g0.cx - g0.x) * kk; st.y = g.cy - (g0.cy - g0.y) * kk; clamp(); apply();
    });
    function up(e) { delete pts[e.pointerId]; g0 = snap(); }
    box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    box.addEventListener("wheel", function (e) { e.preventDefault(); var r = box.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, ns = Math.min(5, Math.max(1, st.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2))), kk = ns / st.s; st.x = cx - (cx - st.x) * kk; st.y = cy - (cy - st.y) * kk; st.s = ns; clamp(); apply(); }, { passive: false });
  }

  /* ---------- Navigation ---------- */
  var curView = "mesure";
  function go(v) {
    curView = v;
    Array.prototype.forEach.call(document.querySelectorAll(".view"), function (s) { s.classList.toggle("on", s.id === "v-" + v); });
    Array.prototype.forEach.call(document.querySelectorAll("nav.tabs button"), function (b) { b.classList.toggle("on", b.dataset.v === v); if (b.dataset.v === v) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (v !== "freq" && S.cfgDirty) { S.cfgDirty = false; recompute(false); }
    if (v === "freq") renderFreq(); else if (v === "diag") renderDiag(); else if (v === "hist") renderHist();
    else if (v === "mesure") { pSpec.draw(); pEnv.draw(); if (S.last) drawWave($("cv-wave"), S.lastX, S.last.fs); }
    window.scrollTo(0, 0);
  }
  document.querySelector("nav.tabs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) go(b.dataset.v); });
  $("src-seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setSrc(b.dataset.src); });
  $("btn-start").addEventListener("click", function () { if (S.running) stopMeasure(); else startMeasure(); });
  $("btn-hold").addEventListener("click", function () { S.hold = !S.hold; $("btn-hold").textContent = S.hold ? "▶ Reprendre" : "❚❚ Figer"; $("hdr-state").textContent = S.hold ? "Figé" : "Mesure"; });
  $("bilan").addEventListener("click", function (e) { if (e.target.closest("[data-go]")) go("diag"); });
  $("btn-diag").addEventListener("click", function () { go("diag"); });
  $("btn-save").addEventListener("click", openSave);
  $("spec-unit").addEventListener("change", function () { if (S.last) showResult(S.last); });
  $("env-band").addEventListener("change", function () { recompute(false); });
  $("test-def").addEventListener("change", function () { if (S.raw && S.raw.src === "test") recompute(true); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-z]"), function (b) {
    b.addEventListener("click", function () { var p = b.dataset.z === "spec" ? pSpec : pEnv; if (b.dataset.k === "in") p.zoomBtn(0.6); else if (b.dataset.k === "out") p.zoomBtn(1.6); else p.reset(p.full); });
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden && S.running && S.src !== "test") stopMeasure(); });
  var rz = null; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { pSpec.draw(); pEnv.draw(); if (S.last) drawWave($("cv-wave"), S.lastX, S.last.fs); }, 150); });

  // init
  $("test-def").innerHTML = AV.TEST_DEFAUTS.map(function (t) { return '<option value="' + t[0] + '">' + esc(t[1]) + "</option>"; }).join("");
  $("iso-card").innerHTML = '<h2>Sévérité ISO 10816-3 (vitesse efficace, mm/s)</h2><div class="tw"><table><tr><th>Classe</th><th class="n">A/B</th><th class="n">B/C</th><th class="n">C/D</th></tr>' +
    Object.keys(AV.CLASSES).map(function (k) { var c = AV.CLASSES[k]; return "<tr><td>" + esc(c.nom) + "</td>" + c.l.map(function (v) { return '<td class="n">' + fmt(v, 1) + "</td>"; }).join("") + "</tr>"; }).join("") +
    '</table></div><p class="hint">A : bon · B : acceptable · C : tolérable, planifier · D : dangereux. Mesure entre 10 et 1 000 Hz (2 à 1 000 Hz sous 600 tr/min).</p>';
  chips("chips-spec", "spec"); chips("chips-env", "env");
  setSrc("red");
  saveCfg();
  pSpec.draw(); pEnv.draw(); drawWave($("cv-wave"), null, 1);
  panZoom($("pz-schema"));
  if ("serviceWorker" in navigator && !isNative && location.protocol === "https:") { window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () { }); }); }
  window.__AVAPP = { S: S, go: go, cfg: function () { return cfg; } };
})();
