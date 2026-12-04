/* =====================================================================
   Analyse vibratoire — moteur de calcul (sans interface)
   FFT, valeurs globales (ISO 10816-3), spectre d'enveloppe,
   fréquences caractéristiques (arbres, roulements, engrenages),
   signal d'essai pour la formation et diagnostic automatique.
   ===================================================================== */
(function (G) {
  "use strict";
  var TW = 2 * Math.PI;

  /* ---------- FFT radix 2 (en place) ---------- */
  var TABLES = {};
  function table(n) {
    if (!TABLES[n]) {
      var c = new Float64Array(n / 2), s = new Float64Array(n / 2);
      for (var k = 0; k < n / 2; k++) { c[k] = Math.cos(TW * k / n); s[k] = Math.sin(TW * k / n); }
      TABLES[n] = { c: c, s: s };
    }
    return TABLES[n];
  }
  function fft(re, im, inverse) {
    var n = re.length, i, j, k, t;
    if (n < 2 || (n & (n - 1))) throw new Error("taille FFT non puissance de 2");
    for (i = 1, j = 0; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    var T = table(n), sg = inverse ? 1 : -1;
    for (var len = 2; len <= n; len <<= 1) {
      var half = len >> 1, step = n / len;
      for (i = 0; i < n; i += len) {
        for (k = 0; k < half; k++) {
          var wr = T.c[k * step], wi = sg * T.s[k * step];
          var a = i + k, b = a + half;
          var xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
        }
      }
    }
    if (inverse) for (i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  function pow2floor(n) { var p = 1; while (p * 2 <= n) p *= 2; return p; }
  function pow2ceil(n) { var p = 1; while (p < n) p *= 2; return p; }

  /* ---------- Analyse d'un bloc de signal ----------
     x : échantillons (m/s² si calib, sinon unité relative), longueur puissance de 2
     o : { calib:bool, fLo:Hz (bande vitesse ISO), env:[f1,f2] ou null } */
  function analyse(x, fs, o) {
    o = o || {};
    var N = x.length, i, k, mean = 0;
    for (i = 0; i < N; i++) mean += x[i];
    mean /= N;
    var d = new Float64Array(N), s2 = 0, s4 = 0, pk = 0;
    for (i = 0; i < N; i++) { d[i] = x[i] - mean; var q = d[i] * d[i]; s2 += q; s4 += q * q; if (Math.abs(d[i]) > pk) pk = Math.abs(d[i]); }
    var rms = Math.sqrt(s2 / N);
    var kurt = s2 > 0 ? (s4 / N) / Math.pow(s2 / N, 2) : 0;
    var crest = rms > 0 ? pk / rms : 0;
    // spectre (fenêtre de Hann)
    var re = new Float64Array(N), im = new Float64Array(N);
    for (i = 0; i < N; i++) re[i] = d[i] * (0.5 - 0.5 * Math.cos(TW * i / N));
    fft(re, im, false);
    var H = N / 2, df = fs / N;
    var amp = new Float64Array(H + 1), pw = new Float64Array(H + 1);
    for (k = 1; k <= H; k++) {
      var m2 = re[k] * re[k] + im[k] * im[k];
      amp[k] = 2 * Math.sqrt(m2) / (N * 0.5);          // amplitude crête d'une sinusoïde
      pw[k] = (k === H ? 1 : 2) * m2 / (N * N * 0.375); // puissance (Parseval)
    }
    var R = { fs: fs, N: N, df: df, amp: amp, rms: rms, peak: pk, crest: crest, kurt: kurt, calib: !!o.calib };
    if (o.calib) {
      var fLo = o.fLo || 10, fHi = Math.min(1000, fs / 2 * 0.95), vb = 0, ab = 0;
      var vel = new Float64Array(H + 1);
      for (k = 1; k <= H; k++) {
        var f = k * df, w = TW * f;
        vel[k] = amp[k] / Math.SQRT2 / w * 1000;           // mm/s efficace
        if (f >= fLo && f <= fHi) { vb += pw[k] / (w * w); }
        ab += pw[k];
      }
      R.vel = vel;
      R.vrms = Math.sqrt(vb) * 1000;                       // mm/s eff. dans la bande ISO
      R.arms = Math.sqrt(ab);                              // m/s² eff.
      R.band = [fLo, fHi];
    }
    if (o.env && o.env[1] > o.env[0] && o.env[0] < fs / 2) {
      var b0 = Math.max(1, Math.round(o.env[0] / df)), b1 = Math.min(H - 1, Math.round(o.env[1] / df));
      var r2 = new Float64Array(N), i2 = new Float64Array(N);
      for (i = 0; i < N; i++) r2[i] = d[i];
      fft(r2, i2, false);
      // signal analytique limité à la bande : on garde les fréquences positives de la bande (×2)
      for (k = 0; k < N; k++) {
        if (k >= b0 && k <= b1) { r2[k] *= 2; i2[k] *= 2; } else { r2[k] = 0; i2[k] = 0; }
      }
      fft(r2, i2, true);
      var D = Math.max(1, Math.floor(fs / 2560)), M = Math.floor(N / D), e = new Float64Array(M), em = 0;
      for (i = 0; i < M; i++) {
        var acc = 0;
        for (var j = 0; j < D; j++) { var p = i * D + j; acc += Math.sqrt(r2[p] * r2[p] + i2[p] * i2[p]); }
        e[i] = acc / D; em += e[i];
      }
      em /= M;
      var P = pow2ceil(M), er = new Float64Array(P), ei = new Float64Array(P);
      for (i = 0; i < M; i++) er[i] = (e[i] - em) * (0.5 - 0.5 * Math.cos(TW * i / M));
      fft(er, ei, false);
      var fsE = fs / D, edf = fsE / P, EH = P / 2, env = new Float64Array(EH + 1);
      for (k = 1; k <= EH; k++) env[k] = 2 * Math.sqrt(er[k] * er[k] + ei[k] * ei[k]) / (M * 0.5);
      R.env = env; R.edf = edf; R.envBand = [b0 * df, b1 * df]; R.envMean = em;
    }
    return R;
  }

  /* ---------- Roulements : géométrie approximative (à vérifier sur catalogue) ----------
     [nombre d'éléments roulants, diamètre élément d (mm), diamètre primitif D (mm)] */
  var BEARINGS = {
    "6204": [8, 7.94, 33.5], "6205": [9, 7.94, 39.04], "6206": [9, 9.53, 46.4], "6207": [9, 11.11, 53.5],
    "6208": [9, 12.7, 60.0], "6209": [10, 12.7, 65.0], "6210": [10, 12.7, 70.0], "6211": [10, 14.29, 77.5],
    "6212": [10, 15.88, 85.0], "6305": [8, 10.32, 44.5], "6306": [8, 11.51, 52.5], "6307": [8, 13.49, 58.5],
    "6308": [8, 15.08, 65.0], "6309": [8, 17.46, 72.5], "6310": [8, 19.05, 80.0], "6312": [8, 22.23, 95.0],
    "6316": [8, 28.58, 125.0], "6318": [8, 31.75, 140.0], "6322": [8, 39.69, 170.0]
  };
  // facteurs (multiples de la fréquence de rotation) à partir de la géométrie
  function bearingFactors(n, d, D, angDeg) {
    var r = (d / D) * Math.cos((angDeg || 0) * Math.PI / 180);
    return { bpfo: n / 2 * (1 - r), bpfi: n / 2 * (1 + r), bsf: D / (2 * d) * (1 - r * r), ftf: 0.5 * (1 - r) };
  }
  function factorsOf(b) {
    if (b.mode === "fac") return { bpfo: +b.bpfo || 0, bpfi: +b.bpfi || 0, bsf: +b.bsf || 0, ftf: +b.ftf || 0 };
    var g = b.ref && BEARINGS[b.ref] ? BEARINGS[b.ref] : [+b.n || 0, +b.d || 0, +b.D || 0];
    if (!(g[0] > 0 && g[1] > 0 && g[2] > g[1])) return { bpfo: 0, bpfi: 0, bsf: 0, ftf: 0 };
    return bearingFactors(g[0], g[1], g[2], b.mode === "geo" ? +b.ang || 0 : 0);
  }

  function gcd(a, b) { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) { var t = a % b; a = b; b = t; } return a; }

  /* ---------- Fréquences caractéristiques de la machine ---------- */
  function shaftNames(nEt) {
    var a = ["Arbre d'entrée du réducteur (côté moteur)"];
    for (var i = 1; i < nEt; i++) a.push("Arbre intermédiaire " + i);
    if (nEt > 0) a.push("Arbre de sortie");
    return a;
  }
  function shaftShort(nEt) {
    var a = ["E"];
    for (var i = 1; i < nEt; i++) a.push("I" + i);
    if (nEt > 0) a.push("S");
    return a;
  }
  function computeFreqs(cfg, scale) {
    scale = scale || 1;
    var f0 = (+cfg.rpm || 0) / 60 * scale, et = cfg.etages || [], names = shaftNames(et.length), sh = shaftShort(et.length);
    var shafts = [{ nom: names[0], court: sh[0], f: f0 }], gears = [], f = f0;
    for (var i = 0; i < et.length; i++) {
      var z1 = +et[i].z1 || 0, z2 = +et[i].z2 || 0;
      if (!(z1 > 0 && z2 > 0)) { gears.push({ etage: i + 1, gmf: 0, fin: f, fout: 0, z1: z1, z2: z2, fht: 0 }); shafts.push({ nom: names[i + 1], court: sh[i + 1], f: 0 }); f = 0; continue; }
      var gmf = z1 * f, fo = f * z1 / z2;
      gears.push({ etage: i + 1, z1: z1, z2: z2, gmf: gmf, fin: f, fout: fo, fht: gmf * gcd(z1, z2) / (z1 * z2) });
      shafts.push({ nom: names[i + 1], court: sh[i + 1], f: fo });
      f = fo;
    }
    var bearings = (cfg.roulements || []).map(function (b, i) {
      var ai = Math.min(Math.max(0, +b.arbre || 0), shafts.length - 1), fr = shafts[ai].f, k = factorsOf(b);
      return { nom: b.nom || ("Roulement " + (i + 1)), court: "R" + (i + 1), ref: b.mode === "fac" ? "facteurs" : (b.ref || "perso"), arbre: ai, fr: fr,
        bpfo: k.bpfo * fr, bpfi: k.bpfi * fr, bsf: k.bsf * fr, ftf: k.ftf * fr, k: k };
    });
    return { shafts: shafts, gears: gears, bearings: bearings };
  }
  function markers(F) {
    var m = [];
    F.shafts.forEach(function (s) {
      if (s.f > 0) for (var h = 1; h <= 3; h++) m.push({ f: s.f * h, h: h, lab: h + "× " + s.court, grp: "rot", nom: (h === 1 ? "Rotation " : h + "× rotation ") + s.nom.toLowerCase() });
    });
    F.gears.forEach(function (g) {
      if (g.gmf > 0) for (var h = 1; h <= 3; h++) m.push({ f: g.gmf * h, h: h, lab: (h > 1 ? h + "×" : "") + "GMF" + g.etage, grp: "eng", nom: (h > 1 ? h + "× " : "") + "fréquence d'engrènement, étage " + g.etage });
    });
    F.bearings.forEach(function (b) {
      [["bpfo", "BPFO", "défaut bague extérieure"], ["bpfi", "BPFI", "défaut bague intérieure"], ["bsf", "BSF", "défaut élément roulant"], ["ftf", "FTF", "défaut de cage"]].forEach(function (t) {
        if (b[t[0]] > 0) m.push({ f: b[t[0]], lab: t[1] + " " + b.court, grp: "roul", nom: t[1] + " (" + t[2] + ") — " + b.nom });
      });
    });
    return m.sort(function (a, b) { return a.f - b.f; });
  }

  /* ---------- Classes ISO 10816-3 (vitesse efficace, mm/s) ---------- */
  var CLASSES = {
    g2r: { nom: "Groupe 2 (15 à 300 kW) – fondation rigide", l: [1.4, 2.8, 4.5] },
    g2s: { nom: "Groupe 2 (15 à 300 kW) – fondation souple", l: [2.3, 4.5, 7.1] },
    g1r: { nom: "Groupe 1 (300 kW à 50 MW) – fondation rigide", l: [2.3, 4.5, 7.1] },
    g1s: { nom: "Groupe 1 (300 kW à 50 MW) – fondation souple", l: [3.5, 7.1, 11.0] }
  };
  var ZONES = {
    A: "Zone A – bon état (machine neuve)",
    B: "Zone B – acceptable en service continu",
    C: "Zone C – tolérable, planifier une intervention",
    D: "Zone D – dangereux, arrêt recommandé"
  };
  function isoZone(v, cl) {
    var L = (CLASSES[cl] || CLASSES.g2r).l;
    return v < L[0] ? "A" : v < L[1] ? "B" : v < L[2] ? "C" : "D";
  }

  /* ---------- Signal d'essai (formation) ---------- */
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TW * v); }
  var TEST_DEFAUTS = [
    ["sain", "Machine en bon état"],
    ["balourd", "Balourd (arbre d'entrée du réducteur)"],
    ["desal", "Désalignement de l'accouplement"],
    ["jeu", "Desserrage / jeu mécanique"],
    ["bpfo", "Roulement : bague extérieure écaillée"],
    ["bpfi", "Roulement : bague intérieure écaillée"],
    ["bille", "Roulement : élément roulant abîmé"],
    ["usure", "Engrenage : usure des dentures (étage 1)"],
    ["align_eng", "Engrenage : mauvais alignement pignon / roue (étage 1)"],
    ["dent", "Engrenage : dent cassée sur le pignon d'entrée"],
    ["excent", "Engrenage : roue excentrée (étage 1)"]
  ];
  function genTest(def, cfg) {
    var fs = 10240, N = 16384, x = new Float64Array(N), F = computeFreqs(cfg), n, t;
    var sh = F.shafts, g1 = F.gears[0], b0 = F.bearings[0];
    function vel(f, vrms) { if (!(f > 0) || f > fs / 2) return; var A = Math.SQRT2 * vrms / 1000 * TW * f, ph = Math.random() * TW; for (n = 0; n < N; n++) x[n] += A * Math.sin(TW * f * n / fs + ph); }
    function acc(f, A) { if (!(f > 0) || f > fs / 2) return; var ph = Math.random() * TW; for (n = 0; n < N; n++) x[n] += A * Math.sin(TW * f * n / fs + ph); }
    function chocs(rate, A, fres, dec, modF, depth, jit) {
      if (!(rate > 0)) return;
      var T = 1 / rate, tk = Math.random() * T, L = Math.ceil(6 / dec * fs), ph = Math.random() * TW;
      while (tk < N / fs) {
        var a = A * (1 + (depth || 0) * Math.cos(TW * (modF || 0) * tk + ph)), n0 = Math.round(tk * fs);
        for (var m = 0; m < L && n0 + m < N; m++) x[n0 + m] += a * Math.exp(-dec * m / fs) * Math.sin(TW * fres * m / fs);
        tk += T * (1 + (jit || 0) * (Math.random() - 0.5));
      }
    }
    var noise = def === "usure" ? 0.07 : 0.04;
    for (n = 0; n < N; n++) x[n] = noise * gauss();
    sh.forEach(function (s, i) { vel(s.f, i === 0 ? 1.0 : 0.5); });
    F.gears.forEach(function (g) { acc(g.gmf, 0.15); acc(2 * g.gmf, 0.04); });
    var f0 = sh[0].f;
    switch (def) {
      case "balourd": vel(f0, 7.0); break;
      case "desal": vel(f0, 3.5); vel(2 * f0, 4.5); vel(3 * f0, 1.2); break;
      case "jeu": for (var h = 1; h <= 10; h++) vel(h * f0, 3 / Math.sqrt(h)); vel(0.5 * f0, 0.8); vel(1.5 * f0, 0.6); vel(2.5 * f0, 0.5); break;
      case "bpfo": if (b0) chocs(b0.bpfo, 2.5, 3000, 700, 0, 0, 0.01); break;
      case "bpfi": if (b0) chocs(b0.bpfi, 2.5, 3000, 700, b0.fr, 0.9, 0.01); break;
      case "bille": if (b0) chocs(2 * b0.bsf, 1.8, 3000, 700, b0.ftf, 0.8, 0.01); break;
      case "usure": if (g1 && g1.gmf) {
        acc(g1.gmf, 0.45); acc(2 * g1.gmf, 0.45); acc(3 * g1.gmf, 0.25);
        for (var k = 1; k <= 3; k++) { [g1.fin, g1.fout].forEach(function (fm) { acc(g1.gmf + k * fm, 0.08); acc(g1.gmf - k * fm, 0.08); acc(2 * g1.gmf + k * fm, 0.05); acc(2 * g1.gmf - k * fm, 0.05); }); }
      } break;
      case "align_eng": if (g1 && g1.gmf) { acc(g1.gmf, 0.08); acc(2 * g1.gmf, 0.6); acc(3 * g1.gmf, 0.18); acc(g1.gmf + g1.fin, 0.03); acc(g1.gmf - g1.fin, 0.03); vel(2 * f0, 0.8); } break;
      case "dent": chocs(f0, 3.0, 2400, 500, 0, 0, 0.002); if (g1 && g1.gmf) for (var k2 = 1; k2 <= 5; k2++) { acc(g1.gmf + k2 * f0, 0.06); acc(g1.gmf - k2 * f0, 0.06); } break;
      case "excent": if (g1 && g1.gmf) {
        var fo = g1.fout, A = 0.5, ph1 = Math.random() * TW;
        for (n = 0; n < N; n++) { t = n / fs; var m = 0.7 * Math.cos(TW * fo * t) + 0.4 * Math.cos(2 * TW * fo * t) + 0.25 * Math.cos(3 * TW * fo * t); x[n] += A * (1 + m) * Math.sin(TW * g1.gmf * t + ph1); }
        vel(fo, 2.5);
      } break;
    }
    return { x: x, fs: fs };
  }

  /* ---------- Outils de recherche de pics ---------- */
  function localFloor(arr, k) {
    var a = [], lo = Math.max(1, k - 30), hi = Math.min(arr.length - 1, k + 30);
    for (var i = lo; i <= hi; i++) if (Math.abs(i - k) > 3) a.push(arr[i]);
    if (!a.length) return 1e-12;
    a.sort(function (p, q) { return p - q; });
    return Math.max(a[a.length >> 1], 1e-12);
  }
  function sig(arr, d, f, tol) {
    var nyq = (arr.length - 1) * d;
    if (!(f > 0) || f > nyq * 0.98) return { a: 0, f: f, ratio: 0, ok: false };
    var lo = Math.max(1, Math.floor((f - tol) / d)), hi = Math.min(arr.length - 1, Math.ceil((f + tol) / d)), best = lo;
    for (var k = lo; k <= hi; k++) if (arr[k] > arr[best]) best = k;
    var fl = localFloor(arr, best);
    return { a: arr[best], f: best * d, ratio: arr[best] / fl, ok: true };
  }
  function topPeaks(arr, d, fmin, fmax, count) {
    var out = [], lo = Math.max(2, Math.ceil(fmin / d)), hi = Math.min(arr.length - 2, Math.floor(fmax / d));
    for (var k = lo; k <= hi; k++) {
      if (arr[k] > arr[k - 1] && arr[k] >= arr[k + 1]) {
        var r = arr[k] / localFloor(arr, k);
        if (r > 5) out.push({ k: k, f: k * d, a: arr[k], ratio: r });
      }
    }
    out.sort(function (a, b) { return b.a - a.a; });
    var sel = [];
    for (var i = 0; i < out.length && sel.length < count; i++) {
      if (sel.every(function (s) { return Math.abs(s.k - out[i].k) > 3; })) sel.push(out[i]);
    }
    return sel;
  }
  function identify(f, mk, d) {
    var best = null, bd = 1e9;
    mk.forEach(function (m) { var dd = Math.abs(m.f - f), tol = Math.max(2 * d, 0.012 * m.f), w = m.grp === "roul" ? 1.6 : (m.h > 1 ? 1.3 : 1); if (dd <= tol && dd * w < bd) { bd = dd * w; best = m; } });
    return best;
  }

  /* ---------- Fiches des défauts (causes et actions) ---------- */
  var DEF = {
    balourd: { titre: "Balourd", causes: ["Masse mal répartie : dépôt de matière, usure ou casse d'une pale de ventilateur, clavette manquante", "Pièce tournante mal centrée après remontage"],
      actions: ["Nettoyer le rotor / ventilateur et l'accouplement", "Vérifier clavettes et pièces tournantes", "Faire un équilibrage sur site si le niveau reste élevé"] },
    desal: { titre: "Désalignement", causes: ["Accouplement mal aligné (angulaire ou parallèle) après intervention", "Cale manquante, pied boiteux, dilatation thermique", "Accouplement usé (élastiques, grille)"],
      actions: ["Contrôler l'alignement au comparateur ou au laser", "Vérifier le pied boiteux et les cales", "Contrôler l'état de l'accouplement"] },
    jeu: { titre: "Desserrage / jeu mécanique", causes: ["Boulons d'ancrage ou de palier desserrés", "Châssis fissuré, socle dégradé", "Roulement qui tourne dans son logement (jeu à la bague)"],
      actions: ["Resserrer au couple les fixations du moteur, du réducteur et des paliers", "Inspecter le châssis et les soudures", "Contrôler les portées de roulement (bague qui tourne)"] },
    bpfo: { titre: "Roulement – défaut de bague extérieure", causes: ["Écaillage de la piste extérieure (fatigue)", "Graissage insuffisant ou graisse polluée", "Surcharge, logement ovalisé"],
      actions: ["Contrôler la graisse et la température du palier", "Surveiller l'évolution (mesure rapprochée)", "Planifier le remplacement du roulement"] },
    bpfi: { titre: "Roulement – défaut de bague intérieure", causes: ["Écaillage de la piste intérieure", "Serrage excessif à l'emmanchement, mauvais montage", "Lubrification insuffisante"],
      actions: ["Planifier le remplacement rapidement (défaut qui évolue vite)", "Vérifier la portée d'arbre et la méthode de montage", "Contrôler le graissage"] },
    bsf: { titre: "Roulement – défaut d'élément roulant", causes: ["Bille ou rouleau écaillé", "Pollution (particules) dans le lubrifiant"],
      actions: ["Analyser la graisse / l'huile (particules)", "Planifier le remplacement du roulement"] },
    ftf: { titre: "Roulement – défaut de cage", causes: ["Cage usée ou cassée", "Lubrification très insuffisante, défaut avancé"],
      actions: ["Défaut souvent avancé : remplacer le roulement au plus tôt", "Vérifier le graissage"] },
    usure: { titre: "Engrenage – usure des dentures", causes: ["Usure normale en fin de vie", "Huile dégradée, niveau bas, mauvaise viscosité", "Surcharge, jeu d'engrènement incorrect"],
      actions: ["Contrôler niveau et état de l'huile (couleur, limaille sur bouchon magnétique)", "Inspecter les dentures par la trappe de visite", "Vérifier le jeu d'engrènement et la portée de denture (bleu de Prusse)"] },
    align_eng: { titre: "Engrenage – mauvais alignement pignon / roue", causes: ["Arbres du pignon et de la roue non parallèles (carter déformé, alésages usés)", "Roulements usés qui laissent l'arbre se déplacer (jeu)", "Mauvais remontage, cales ou pattes de fixation du carter mal serrées", "La dent porte sur un seul bord : usure et piqûres d'un seul côté"],
      actions: ["Contrôler la portée de denture au bleu de Prusse (elle doit couvrir toute la largeur)", "Mesurer le jeu des roulements des deux arbres", "Vérifier le serrage du carter et des pattes, le pied boiteux", "Faire une mesure axiale (A) : un niveau axial élevé confirme"] },
    pignon: { titre: "Engrenage – défaut localisé sur le pignon", causes: ["Dent ébréchée, fissurée ou piquée (pitting)", "Excentricité ou faux-rond du pignon / arbre fléchi"],
      actions: ["Inspecter les dents du pignon (trappe de visite, endoscope)", "Contrôler le faux-rond de l'arbre", "Analyser l'huile"] },
    roue: { titre: "Engrenage – défaut localisé sur la roue", causes: ["Roue excentrée ou voilée", "Dent abîmée sur la roue, alésage usé"],
      actions: ["Contrôler le faux-rond de la roue", "Inspecter les dentures de la roue", "Vérifier les roulements de cet arbre (jeu)"] },
    dent: { titre: "Choc une fois par tour (dent cassée probable)", causes: ["Dent cassée ou fortement ébréchée", "Corps étranger, fissure d'arbre"],
      actions: ["Arrêter et inspecter rapidement les dentures de cet arbre", "Rechercher la limaille / morceaux de dent dans le carter"] },
    impuls: { titre: "Signal impulsionnel (chocs)", causes: ["Chocs répétés : roulement écaillé, dent abîmée, jeu important"],
      actions: ["Regarder le spectre d'enveloppe pour trouver la fréquence des chocs"] }
  };

  /* ---------- Diagnostic automatique ---------- */
  function diagnoseAuto(R, cfg, opt) {
    var res = { defauts: [], infos: [], scale: 1 }, F0 = computeFreqs(cfg);
    if (!R || !(F0.shafts[0].f > 0)) { res.infos.push("Indiquez la vitesse du moteur dans l'onglet Fréquences."); return res; }
    var S = R.calib ? R.vel : R.amp, A = R.amp, d = R.df, nyq = R.fs / 2;
    // 1) affinage de la vitesse à partir du pic 1× mesuré (±3 %)
    var f0n = F0.shafts[0].f, s0 = sig(S, d, f0n, Math.max(1.5 * d, 0.03 * f0n));
    if (opt && opt.fMes > 0) { res.fMes = opt.fMes; res.scale = opt.fMes / f0n; }
    else if (s0.ok && s0.ratio > 8 && Math.abs(s0.f - f0n) <= 0.03 * f0n + d) {
      // interpolation parabolique pour une meilleure précision
      var k = Math.round(s0.f / d);
      if (k > 1 && k < S.length - 1) { var y1 = S[k - 1], y2 = S[k], y3 = S[k + 1], den = y1 - 2 * y2 + y3; var dk = den !== 0 ? 0.5 * (y1 - y3) / den : 0; if (Math.abs(dk) <= 0.5) res.fMes = (k + dk) * d; else res.fMes = k * d; }
      else res.fMes = s0.f;
      res.scale = res.fMes / f0n;
    }
    var F = computeFreqs(cfg, res.scale), lim = (CLASSES[cfg.classe] || CLASSES.g2r).l;
    function fmt(v, n) { return (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n).replace(".", ","); }
    var U = R.calib ? " mm/s" : "";
    function add(key, organe, conf, preuves) { res.defauts.push({ key: key, titre: DEF[key].titre, organe: organe, conf: conf, preuves: preuves, causes: DEF[key].causes, actions: DEF[key].actions }); }

    var jeuF = [], court = S.length < 65;
    if (court) res.infos.push("Mesure trop courte pour juger la rotation : allongez la durée d'analyse.");
    // 2) défauts de rotation (balourd, désalignement, jeu) — spectre basse fréquence
    F.shafts.forEach(function (s, i) {
      var f = s.f; if (court || !(f > 4 * d) || f > nyq * 0.9) return;
      var vu2 = 2 * f < nyq * 0.95;
      var tol = Math.max(1.5 * d, 0.01 * f);
      // amplitude lue sur S (mm/s), émergence jugée sur l'accélération (bruit de fond plat)
      var sv = function (fx) { var p = sig(S, d, fx, tol), q = sig(A, d, fx, tol); return { a: p.a, f: p.f, ratio: Math.min(p.ratio, q.ratio), ok: p.ok }; };
      var r1 = sv(f), r2 = sv(2 * f), hc = 0, hh = 0;
      for (var h = 3; h <= 10; h++) { if (h * f < nyq && sv(h * f).ratio > 4) hc++; }
      [0.5, 1.5, 2.5].forEach(function (h) { if (sv(h * f).ratio > 4) hh++; });
      var sigOk = R.calib ? r1.a >= lim[0] : r1.ratio > 15;
      var jeu = hc >= 4 || (hh >= 2 && hc >= 2);
      if (jeu && (R.calib ? Math.max(r1.a, r2.a) >= lim[0] * 0.6 : true)) {
        jeuF.push(f);
        add("jeu", s.nom, hc >= 6 ? "élevée" : "moyenne", ["Nombreuses harmoniques de la rotation : " + hc + " pics entre 3× et 10×" + (hh ? ", " + hh + " demi-harmoniques (0,5× ; 1,5×…)" : ""), "1× = " + fmt(r1.a, 2) + U + " à " + fmt(r1.f, 1) + " Hz"]);
      }
      if (r2.ratio > 6 && r2.a >= 0.5 * r1.a && r1.ratio > 4 && (R.calib ? Math.max(r1.a, r2.a) >= lim[0] * 0.8 : true))
        add("desal", s.nom + " / accouplement", jeu ? "faible" : (r2.a >= r1.a ? "élevée" : "moyenne"), ["2× = " + fmt(r2.a, 2) + U + " (" + Math.round(100 * r2.a / Math.max(r1.a, 1e-12)) + " % du 1×)", "Confirmer par une mesure axiale (A) : un niveau axial élevé confirme le désalignement"]);
      else if (sigOk && r1.ratio > 8 && r1.a > 2 * r2.a && hc < 3 && R.calib && r1.a < lim[1])
        res.infos.push(s.nom + " : pic à la rotation (1×) de " + fmt(r1.a, 2) + U + ", niveau normal (sous la limite " + fmt(lim[1], 1) + U + ") : ce pic existe sur toute machine qui tourne, pas de balourd.");
      else if (sigOk && r1.ratio > 8 && r1.a > 2 * r2.a && hc < 3)
        add("balourd", s.nom, R.calib ? (r1.a >= lim[2] && vu2 ? "élevée" : "moyenne") : "faible", ["1× dominant = " + fmt(r1.a, 2) + U + " à " + fmt(r1.f, 2) + " Hz (" + Math.round(r1.f * 60) + " tr/min)", vu2 ? "2× faible (" + fmt(r2.a, 2) + U + ")" : "2× hors de portée de ce capteur : le désalignement ne peut pas être exclu", "Confirmer : vibration surtout radiale (H et V), sans grand niveau axial"]);
    });

    // 3) roulements — spectre d'enveloppe
    if (R.env) {
      var E = R.env, ed = R.edf, enyq = (E.length - 1) * ed;
      var harmShaft = function (fp) { // le pic est-il plutôt une harmonique d'un arbre ?
        var best = null;
        F.shafts.forEach(function (s) { if (s.f > 0) { var hN = Math.round(fp / s.f); if (hN >= 1 && hN <= 20) { var dd = Math.abs(fp - hN * s.f); if (!best || dd < best.dd) best = { dd: dd, s: s }; } } });
        return best;
      };
      // harmoniques de rotation présentes dans l'enveloppe (chocs une fois par tour)
      var envRot = F.shafts.map(function (s) {
        if (!(s.f > 3 * ed) || 5 * s.f > enyq) return 0;
        var tol = Math.max(1.5 * ed, 0.01 * s.f), c = 0;
        for (var h = 1; h <= 5; h++) if (sig(E, ed, h * s.f, tol).ratio > 5) c++;
        return c;
      });
      F.bearings.forEach(function (b) {
        [["bpfo", 1], ["bpfi", 1], ["bsf", 2], ["ftf", 1]].forEach(function (t) {
          var f = b[t[0]] * t[1]; if (!(f > 3 * ed) || f > enyq * 0.9) return;
          var tol = Math.max(1.5 * ed, 0.012 * f), hits = [], hcount = 0;
          for (var h = 1; h <= 3; h++) { var r = sig(E, ed, h * f, tol); hits.push(r); if (r.ratio > 4) hcount++; }
          var thr = Math.max.apply(null, envRot) >= 4 ? 10 : 6; // chocs par tour présents : exiger un pic plus net
          if (!(hits[0].ratio > thr && hcount >= 2)) return;
          var hs = harmShaft(hits[0].f);
          if (hs && hs.dd < ed * 1.2 && (hs.dd < Math.abs(hits[0].f - f) || envRot[F.shafts.indexOf(hs.s)] >= 3)) return; // c'est une harmonique d'arbre
          var pr = ["Spectre d'enveloppe : pic à " + fmt(hits[0].f, 1) + " Hz (" + t[0].toUpperCase() + (t[1] > 1 ? "×2" : "") + " calculée " + fmt(f, 1) + " Hz)", hcount + " harmonique(s) présente(s) sur 3"];
          if (t[0] === "bpfi") { var sb = sig(E, ed, f + b.fr, tol).ratio > 3 || sig(E, ed, f - b.fr, tol).ratio > 3; if (sb) pr.push("Bandes latérales à ± la rotation de l'arbre (" + fmt(b.fr, 1) + " Hz) : typique de la bague intérieure"); }
          if (t[0] === "bsf") { var sb2 = sig(E, ed, f + b.ftf, Math.max(ed, 0.3 * b.ftf)).ratio > 3; if (sb2) pr.push("Bandes latérales à ± FTF (rotation de la cage)"); }
          add(t[0], b.nom + " (" + (b.ref === "facteurs" ? "facteurs fabricant" : b.ref) + ")", hcount >= 3 ? "élevée" : "moyenne", pr);
        });
      });
      // choc une fois par tour (dent cassée) : harmoniques de la rotation dans l'enveloppe
      F.shafts.forEach(function (s, i) {
        var c = envRot[i];
        if (c >= 4 && R.kurt > 3.5) add("dent", s.nom, R.kurt > 5 ? "élevée" : "moyenne", ["Spectre d'enveloppe : " + c + " harmoniques de la rotation de cet arbre (" + fmt(s.f, 2) + " Hz)", "Kurtosis = " + fmt(R.kurt, 1) + " (chocs)"]);
      });
    } else {
      res.infos.push("Roulements : pas de spectre d'enveloppe avec cette source (fréquence d'échantillonnage trop basse). Utilisez le micro posé contre le palier.");
    }

    // 4) engrenages — spectre d'accélération
    F.gears.forEach(function (g) {
      if (!(g.gmf > 0) || g.gmf > nyq * 0.95) { if (g.gmf > 0) res.infos.push("Étage " + g.etage + " : engrènement à " + fmt(g.gmf, 0) + " Hz, au-delà de la limite de mesure (" + fmt(nyq, 0) + " Hz)."); return; }
      var tolG = Math.max(1.5 * d, 0.006 * g.gmf), a1 = sig(A, d, g.gmf, tolG), a2 = sig(A, d, 2 * g.gmf, tolG);
      if (a1.ratio < 6) return;
      res.infos.push("Étage " + g.etage + " : engrènement visible à " + fmt(a1.f, 1) + " Hz (" + g.z1 + "/" + g.z2 + " dents).");
      function sb(fm, fo) {
        if (!(fm > 0) || 1.5 * d >= 0.5 * fm) return -1;
        var n = 0, tol = Math.max(1.2 * d, Math.min(0.25 * fm, 0.004 * g.gmf));
        function harmJeu(fx) { return jeuF.some(function (fj) { var h = Math.round(fx / fj); return h >= 1 && Math.abs(fx - h * fj) <= tol + d; }); }
        function autre(fx) { if (!(fo > 0)) return false; for (var j = 1; j <= 3; j++) if (Math.abs(Math.abs(fx - g.gmf) - j * fo) <= tol + d) return true; return false; }
        for (var k = 1; k <= 3; k++) [g.gmf + k * fm, g.gmf - k * fm].forEach(function (fx) { var q = sig(A, d, fx, tol); if (!harmJeu(fx) && !autre(fx) && q.ratio > 4 && q.a >= 0.1 * a1.a) n++; });
        return n;
      }
      var si = sb(g.fin, g.fout), so = sb(g.fout, g.fin), sbt = Math.max(si, 0) + Math.max(so, 0), a3 = sig(A, d, 3 * g.gmf, tolG);
      var usure = a2.ratio > 6 && a2.a >= 0.5 * a1.a && sbt >= 4;
      var conf2 = F.gears.some(function (o) { if (o === g || !(o.gmf > 0)) return false; for (var k = -3; k <= 3; k++) { if (Math.abs(2 * g.gmf - (o.gmf + k * o.fin)) <= tolG + d || Math.abs(2 * g.gmf - (o.gmf + k * o.fout)) <= tolG + d) return true; } return false; });
      var align = a2.ratio > 6 && a2.a >= a1.a && sbt <= 3 && !conf2;
      if (a2.ratio > 6 && a2.a >= a1.a && conf2) res.infos.push("Étage " + g.etage + " : 2×GMF (" + fmt(2 * g.gmf, 0) + " Hz) coïncide avec l'engrènement d'un autre étage, alignement non jugé sur cet étage.");
      if (align)
        add("align_eng", "Étage " + g.etage + " (" + g.z1 + "/" + g.z2 + ")", a2.a >= 1.5 * a1.a ? "élevée" : "moyenne", ["2×GMF plus fort que GMF : " + Math.round(100 * a2.a / a1.a) + " % (" + fmt(2 * g.gmf, 0) + " Hz)" + (a3.ratio > 6 ? ", 3×GMF présent" : ""), "Peu de bandes latérales (" + sbt + ") : les dents ne sont pas usées, elles portent mal", "Confirmer par une mesure axiale (A) et la portée au bleu"]);
      else if (usure)
        add("usure", "Étage " + g.etage + " (" + g.z1 + "/" + g.z2 + ")", a2.a >= 0.8 * a1.a ? "élevée" : "moyenne", ["2×GMF = " + Math.round(100 * a2.a / a1.a) + " % de GMF (harmoniques d'engrènement élevées)", "Bandes latérales : " + Math.max(si, 0) + " à ± rotation du pignon, " + Math.max(so, 0) + " à ± rotation de la roue"]);
      else {
        if (si >= 3) add("pignon", "Étage " + g.etage + " – pignon z = " + g.z1 + " (" + F.shafts[g.etage - 1].nom.toLowerCase() + ")", si >= 5 ? "élevée" : "moyenne", [si + " bandes latérales autour de GMF espacées de " + fmt(g.fin, 2) + " Hz (rotation du pignon)"]);
        if (so >= 3) add("roue", "Étage " + g.etage + " – roue z = " + g.z2 + " (" + F.shafts[g.etage].nom.toLowerCase() + ")", so >= 5 ? "élevée" : "moyenne", [so + " bandes latérales autour de GMF espacées de " + fmt(g.fout, 2) + " Hz (rotation de la roue)"]);
      }
      if (si === -1 && so === -1) res.infos.push("Étage " + g.etage + " : résolution insuffisante pour séparer les bandes latérales.");
    });

    // 5) indicateurs globaux
    if (R.kurt > 4.5 && !res.defauts.some(function (x) { return /bp|bsf|ftf|dent/.test(x.key); }))
      add("impuls", "Signal global", R.kurt > 8 ? "moyenne" : "faible", ["Kurtosis = " + fmt(R.kurt, 1) + " (3 pour un signal sans choc)", "Facteur de crête = " + fmt(R.crest, 1)]);
    var ord = { "élevée": 0, "moyenne": 1, "faible": 2 };
    res.defauts.sort(function (a, b) { return ord[a.conf] - ord[b.conf]; });
    if (R.calib) { res.zone = isoZone(R.vrms, cfg.classe); }
    return res;
  }

  /* ---------- Diagnostic par symptômes (questionnaire) ---------- */
  var SYMPTOMES = [
    ["s1", "Vibration forte à la fréquence de rotation (1×), surtout radiale (H, V)"],
    ["s2", "Vibration axiale importante (sens de l'arbre)"],
    ["s3", "Pic à 2× la rotation presque aussi haut que le 1×"],
    ["s4", "Nombreuses harmoniques, vibration irrégulière, cognements"],
    ["s5", "Sifflement ou crissement aigu continu au palier"],
    ["s6", "Grondement ; roulement « rugueux » quand on tourne l'arbre à la main"],
    ["s7", "Claquement régulier, une fois par tour"],
    ["s8", "Palier chaud (plus de 80 °C ou 40 °C au-dessus de l'ambiante)"],
    ["s9", "Bruit d'engrènement fort, qui change avec la charge"],
    ["s10", "Limaille ou particules sur le bouchon magnétique / dans l'huile"],
    ["s11", "Niveau d'huile bas, huile noire, mousseuse ou laiteuse"],
    ["s12", "Apparu après un démontage, un remplacement d'accouplement ou de moteur"],
    ["s13", "La vibration disparaît dès qu'on coupe le courant du moteur"],
    ["s14", "Très forte seulement à une vitesse précise (démarrage, variateur)"],
    ["s15", "Boulons desserrés, cale manquante, fissure du châssis"],
    ["s16", "Accouplement usé (élastiques abîmés, grille sèche)"],
    ["s17", "Dépôts de matière ou pale abîmée sur ventilateur / rotor"],
    ["s18", "Graisse qui s'échappe ou graisse noire / sèche au palier"],
    ["s19", "Dents usées ou piquées d'un seul côté (portée de denture sur un bord)"],
    ["s20", "Bruit d'engrènement aigu et régulier, sans chocs, apparu après remontage"],
    ["s21", "Dents usées, piquées ou écaillées sur toute leur largeur (vu par la trappe de visite)"]
  ];
  var CAUSES_Q = [
    { id: "balourd", nom: "Balourd", w: { s1: 3, s17: 3, s14: 1, s2: -1, s3: -1 } },
    { id: "desal", nom: "Désalignement de l'accouplement", w: { s2: 3, s3: 3, s12: 2, s16: 2, s8: 1, s1: 1 } },
    { id: "jeu", nom: "Desserrage / jeu mécanique", w: { s4: 3, s15: 3, s12: 1, s7: 1 } },
    { id: "roul_lub", nom: "Roulement mal lubrifié", w: { s5: 3, s8: 2, s18: 3 } },
    { id: "roul_use", nom: "Roulement usé ou écaillé", w: { s6: 3, s4: 1, s8: 1 } },
    { id: "roul_mont", nom: "Roulement mal monté (serrage, portée)", w: { s12: 2, s8: 2, s6: 1, s4: 1 } },
    { id: "usure", nom: "Usure des dentures du réducteur", w: { s9: 2, s10: 2, s11: 1, s21: 3 } },
    { id: "dent", nom: "Dent cassée ou ébréchée", w: { s7: 3, s10: 3, s9: 1 } },
    { id: "lub_red", nom: "Lubrification du réducteur insuffisante / huile dégradée", w: { s11: 3, s8: 1, s9: 1, s10: 1 } },
    { id: "align_eng", nom: "Mauvais alignement pignon / roue", w: { s19: 4, s20: 3, s2: 2, s9: 1, s12: 1 } },
    { id: "excent", nom: "Roue ou arbre excentré / arbre faussé", w: { s1: 1, s9: 2, s12: 1 } },
    { id: "elec", nom: "Origine électrique (moteur)", w: { s13: 4, s1: 1 } },
    { id: "reson", nom: "Résonance (fréquence propre du châssis)", w: { s14: 4, s15: 1 } }
  ];
  var CAUSE_TXT = {
    balourd: "Nettoyer le rotor et le ventilateur, vérifier clavettes et pièces tournantes, faire un équilibrage.",
    desal: "Contrôler et corriger l'alignement (comparateur / laser), vérifier le pied boiteux et l'accouplement.",
    jeu: "Resserrer toutes les fixations au couple, contrôler le châssis, les paliers et les portées de roulement.",
    roul_lub: "Graisser avec la bonne graisse et la bonne quantité (ni trop, ni trop peu), vérifier les joints.",
    roul_use: "Mesurer l'enveloppe au micro pour confirmer, puis planifier le remplacement du roulement.",
    roul_mont: "Vérifier ajustements arbre/logement, méthode de montage (chauffage par induction), jeu interne.",
    usure: "Analyser l'huile, inspecter les dentures, vérifier la portée et le jeu d'engrènement.",
    dent: "Arrêter et inspecter les dentures, récupérer les morceaux, remplacer le pignon ou la roue.",
    lub_red: "Faire l'appoint ou la vidange avec l'huile préconisée, rechercher la cause (fuite, eau).",
    align_eng: "Contrôler la portée de denture au bleu, le jeu des roulements, le parallélisme des arbres et le serrage du carter.",
    excent: "Contrôler le faux-rond des arbres et des roues au comparateur.",
    elec: "Faire contrôler le moteur par l'électricien (barres rotor, entrefer, alimentation).",
    reson: "Éviter cette vitesse, rigidifier le châssis ou ajouter des renforts."
  };
  function diagnoseQuestions(sel) {
    var out = CAUSES_Q.map(function (c) {
      var sc = 0, max = 0;
      Object.keys(c.w).forEach(function (s) { if (c.w[s] > 0) max += c.w[s]; if (sel[s]) sc += c.w[s]; });
      return { id: c.id, nom: c.nom, score: Math.max(0, sc), pct: max ? Math.round(100 * Math.max(0, sc) / max) : 0, action: CAUSE_TXT[c.id] };
    }).filter(function (c) { return c.score > 0; });
    out.sort(function (a, b) { return b.pct - a.pct || b.score - a.score; });
    return out;
  }

  /* ---------- Bilan par organe du réducteur ---------- */
  var ORGANES = [
    { id: "roul", nom: "Roulements", keys: ["bpfo", "bpfi", "bsf", "ftf"] },
    { id: "dents", nom: "Dents des engrenages (usure, casse)", keys: ["usure", "dent", "pignon", "roue"] },
    { id: "align", nom: "Alignement pignon / roue", keys: ["align_eng"] },
    { id: "arbres", nom: "Accouplement et arbres (désalignement, balourd, jeu)", keys: ["desal", "balourd", "jeu"] }
  ];
  function bilan(D, mes) { // mes : { roul, eng, rot } = organes mesurables
    return ORGANES.map(function (o) {
      var f = D.defauts.filter(function (x) { return o.keys.indexOf(x.key) >= 0; });
      var m = o.id === "roul" ? mes.roul : o.id === "arbres" ? mes.rot : mes.eng;
      var st = f.length ? (f.some(function (x) { return x.conf === "élevée"; }) ? "defaut" : "surveiller") : (m ? "bon" : "nonmesure");
      return { id: o.id, nom: o.nom, etat: st, defauts: f };
    });
  }

  /* ---------- Rééchantillonnage régulier (accéléromètre) ---------- */
  function resample(ts, vs, fs, N) { // ts croissants (ms), on prend les N derniers points réguliers
    var tEnd = ts[ts.length - 1], dt = 1000 / fs, out = new Float64Array(N), j = 0, t0 = tEnd - (N - 1) * dt;
    for (var i = 0; i < N; i++) {
      var t = t0 + i * dt;
      while (j < ts.length - 2 && ts[j + 1] < t) j++;
      var ta = ts[j], tb = ts[j + 1], u = tb > ta ? (t - ta) / (tb - ta) : 0;
      u = Math.min(1, Math.max(0, u));
      out[i] = vs[j] + (vs[j + 1] - vs[j]) * u;
    }
    return out;
  }

  G.AV = { fft: fft, analyse: analyse, pow2floor: pow2floor, pow2ceil: pow2ceil, BEARINGS: BEARINGS, bearingFactors: bearingFactors, factorsOf: factorsOf,
    computeFreqs: computeFreqs, markers: markers, shaftNames: shaftNames, CLASSES: CLASSES, ZONES: ZONES, isoZone: isoZone, TEST_DEFAUTS: TEST_DEFAUTS, genTest: genTest,
    sig: sig, topPeaks: topPeaks, identify: identify, DEF: DEF, diagnoseAuto: diagnoseAuto, ORGANES: ORGANES, bilan: bilan, SYMPTOMES: SYMPTOMES, CAUSES_Q: CAUSES_Q, diagnoseQuestions: diagnoseQuestions, resample: resample, gcd: gcd };
})(typeof window !== "undefined" ? window : globalThis);
