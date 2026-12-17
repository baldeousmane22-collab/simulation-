// Montage à chaud d'un roulement 6216 C3 sur un arbre Ø80 — animation 3D commentée.
// Unité de la scène : 1 = 10 mm. Axe de l'arbre = X. Dessus de l'établi : y = 0.
import * as T from '../../hydraulique/vendor/three.min.js';
import { ETAPES, PIECES, COURS_HTML, ERREURS, QUIZ } from './donnees.js';

const $ = s => document.querySelector(s);
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lis = e => e * e * (3 - 2 * e);
const seg = (t, a, b) => lis(cl((t - a) / (b - a)));
const mix = (a, b, k) => a + (b - a) * k;
const canvas = $('#c3d'), vue = $('#vue');

const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new T.Scene();
scene.background = new T.Color(0x1a1e23);
scene.fog = new T.Fog(0x1a1e23, 120, 320);
const camera = new T.PerspectiveCamera(36, 1, 0.5, 800);

// ---------- environnement d'atelier (reflets de l'acier) ----------
(function () {
  const s = new T.Scene();
  const g = new T.SphereGeometry(80, 32, 16), col = [], p = g.attributes.position;
  const haut = new T.Color(0xf2f4f6), bas = new T.Color(0x2a2c2f), c = new T.Color();
  for (let i = 0; i < p.count; i++) { c.copy(bas).lerp(haut, cl(p.getY(i) / 80 * 0.55 + 0.5)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const blanc = new T.MeshBasicMaterial({ color: 0xffffff }), chaud = new T.MeshBasicMaterial({ color: 0xffd9a8 });
  [[25, 45, 10, 40, 2, 8, blanc], [-25, 45, -10, 40, 2, 8, blanc], [-60, 15, 20, 2, 25, 40, chaud], [30, 10, -60, 60, 18, 2, blanc]].forEach(v => {
    const m = new T.Mesh(new T.BoxGeometry(v[3], v[4], v[5]), v[6]); m.position.set(v[0], v[1], v[2]); s.add(m);
  });
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(s, 0.02).texture;
  pm.dispose();
})();
scene.add(new T.HemisphereLight(0xe6edf5, 0x2c2a27, 0.5));
const soleil = new T.DirectionalLight(0xfff6ea, 2.2);
soleil.position.set(30, 70, 45); soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -55, right: 55, top: 45, bottom: -45, near: 10, far: 200 });
soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.04; soleil.shadow.radius = 3;
scene.add(soleil);
const appoint = new T.DirectionalLight(0xbfd4ff, 0.6); appoint.position.set(-50, 25, 30); scene.add(appoint);
const contre = new T.PointLight(0xffe2c0, 300, 0, 2); contre.position.set(10, 40, -30); scene.add(contre);

// ---------- textures procédurales ----------
function texCanvas(w, h, dessin, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(...rep);
  t.anisotropy = 4; return t;
}
const alea = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(12345);
// stries de tournage / rectification (circonférentielles : varient le long de v)
const texStries = texCanvas(8, 512, (g, w, h) => {
  for (let y = 0; y < h; y++) { const v = 150 + alea() * 70 + Math.sin(y * 0.9) * 14; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); }
}, [1, 6]);
const texBeton = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#6d6c69'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { const v = 80 + alea() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},0.35)`; g.fillRect(alea() * w, alea() * h, 2, 2); }
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(30,28,25,${0.05 + alea() * 0.08})`; g.beginPath(); g.arc(alea() * w, alea() * h, 20 + alea() * 70, 0, 7); g.fill(); }
}, [10, 10]);
const texTole = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#7d8186'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 100 + alea() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.fillRect(alea() * w, alea() * h, 3, 1); }
  g.strokeStyle = 'rgba(210,215,220,0.18)';
  for (let i = 0; i < 90; i++) { g.beginPath(); const x = alea() * w, y = alea() * h; g.moveTo(x, y); g.lineTo(x + (alea() - 0.5) * 120, y + (alea() - 0.5) * 30); g.stroke(); }
}, [3, 1.2]);
const texTricot = texCanvas(128, 128, (g, w, h) => {
  g.fillStyle = '#bfbfbf'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const v = 150 + alea() * 90 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x + 2, y + 2, 1.6, 2.2, (x / 4 + y / 4) % 2 ? 0.5 : -0.5, 0, 7); g.fill(); }
}, [3, 3]);
const texToles = texCanvas(64, 256, (g, w, h) => { // noyau feuilleté
  for (let y = 0; y < h; y += 4) { g.fillStyle = '#5c6066'; g.fillRect(0, y, w, 3); g.fillStyle = '#2b2e32'; g.fillRect(0, y + 3, w, 1); }
}, [1, 3]);

// ---------- matériaux ----------
const mats = {};
const coupePlan = new T.Plane(new T.Vector3(0, 0, -1), 0); // vue en coupe : garde z <= 0
const matsCoupables = [];
function mat(nom, o, coupable) {
  const m = new T.MeshStandardMaterial(o); mats[nom] = m;
  if (coupable) { matsCoupables.push(m); m.side = T.DoubleSide; }
  return m;
}
mat('acierRoul', { color: 0xc4c9cf, metalness: 1, roughness: 0.2, roughnessMap: texStries }, true);
mat('acierRoulExt', { color: 0xc0c5cb, metalness: 1, roughness: 0.22, roughnessMap: texStries }, true);
mat('bille', { color: 0xe6e9ec, metalness: 1, roughness: 0.06 }, true);
mat('cage', { color: 0x8d8a84, metalness: 0.9, roughness: 0.38 }, true);
mat('arbre', { color: 0xaeb3b8, metalness: 1, roughness: 0.32, roughnessMap: texStries, bumpMap: texStries, bumpScale: 0.6 }, true);
mat('bruni', { color: 0x3a3d42, metalness: 0.85, roughness: 0.42 }, true);
mat('rondelle', { color: 0x9a9fa5, metalness: 0.95, roughness: 0.35 }, true);
mat('huile', { color: 0xc88a1e, metalness: 0.2, roughness: 0.04, transparent: true, opacity: 0, depthWrite: false }, true);
mat('peinture', { color: 0x2d4a66, metalness: 0.25, roughness: 0.5 });
mat('peintureClaire', { color: 0xc9ced3, metalness: 0.2, roughness: 0.55 });
mat('noyau', { color: 0x6a6e74, metalness: 0.8, roughness: 0.45, map: texToles });
mat('caoutchouc', { color: 0x151617, metalness: 0, roughness: 0.9 });
mat('etabli', { color: 0x8a8e93, metalness: 0.75, roughness: 0.55, map: texTole, roughnessMap: texTole });
mat('chassis', { color: 0x3f5b45, metalness: 0.3, roughness: 0.6 });
mat('sol', { color: 0x8a8984, metalness: 0, roughness: 0.92, map: texBeton });
mat('mur', { color: 0x384148, metalness: 0, roughness: 0.95 });
mat('ves', { color: 0x4d5258, metalness: 0.7, roughness: 0.5 });
mat('micro', { color: 0x5d646c, metalness: 0.4, roughness: 0.55 });
mat('chrome', { color: 0xd8dcdf, metalness: 1, roughness: 0.12 });
mat('isolant', { color: 0x2a2c2f, metalness: 0, roughness: 0.7 });
mat('gant', { color: 0xa88a4e, metalness: 0, roughness: 1, map: texTricot, bumpMap: texTricot, bumpScale: 1.5 });
mat('gantManchette', { color: 0x8f969e, metalness: 0.3, roughness: 0.7 });
mat('bois', { color: 0x9c6b3c, metalness: 0, roughness: 0.7 });
mat('poils', { color: 0x2a2018, metalness: 0, roughness: 0.9 });
mat('cuivre', { color: 0xb8733a, metalness: 1, roughness: 0.35 });

const pickables = [];
const THERMIQUES = ['acierRoul', 'acierRoulExt', 'bille', 'cage', 'arbre'];
const clones = {};
function matPiece(m, id) {
  if (!id || !m.isMeshStandardMaterial || THERMIQUES.some(n => mats[n] === m)) return m;
  const k = m.uuid + '|' + id;
  if (!clones[k]) { clones[k] = m.clone(); if (matsCoupables.includes(m)) matsCoupables.push(clones[k]); }
  return clones[k];
}
function maille(geo, m, id, parent, ombre = true) {
  const o = new T.Mesh(geo, matPiece(m, id)); o.castShadow = ombre; o.receiveShadow = true;
  if (id) { o.userData.id = id; pickables.push(o); }
  if (parent) parent.add(o);
  return o;
}

// ---------- révolution d'un profil (r, axe) avec arêtes vives ----------
// pts : [[r, y, lisse?], ...] contour fermé. Axe de révolution final = X.
function revolve(pts, segs = 96, vEch = 1) {
  const n = pts.length, pos = [], nor = [], uv = [], idx = [];
  let aire = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; aire += a[0] * b[1] - b[0] * a[1]; }
  const sg = aire > 0 ? 1 : -1;
  const nAr = i => { const a = pts[(i + n) % n], b = pts[(i + 1) % n]; const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [sg * dy / l, -sg * dr / l]; };
  let vCum = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const ne = nAr(i);
    const na = a[2] ? (() => { const p = nAr(i - 1); const x = p[0] + ne[0], y = p[1] + ne[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; })() : ne;
    const nb = b[2] ? (() => { const p = nAr(i + 1); const x = p[0] + ne[0], y = p[1] + ne[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; })() : ne;
    const lg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const base = pos.length / 3;
    for (let k = 0; k <= segs; k++) {
      const th = k / segs * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      pos.push(a[0] * c, a[1], a[0] * s, b[0] * c, b[1], b[0] * s);
      nor.push(na[0] * c, na[1], na[0] * s, nb[0] * c, nb[1], nb[0] * s);
      uv.push(k / segs, vCum / vEch, k / segs, (vCum + lg) / vEch);
    }
    vCum += lg;
    // sens des triangles d'après la normale voulue
    const A = [a[0], a[1], 0], B = [b[0], b[1], 0], th1 = Math.PI * 2 / segs, C = [a[0] * Math.cos(th1), a[1], a[0] * Math.sin(th1)];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const inv = (cr[0] * ne[0] + cr[1] * ne[1]) < 0 && lg > 0;
    for (let k = 0; k < segs; k++) {
      const a0 = base + k * 2, b0 = a0 + 1, a1 = a0 + 2, b1 = a0 + 3;
      if (!inv) idx.push(a0, b0, a1, b0, b1, a1); else idx.push(a0, a1, b0, b0, a1, b1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.rotateZ(-Math.PI / 2);
  return g;
}
function arcPts(cr, cy, R, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cr + R * Math.cos(a), cy + R * Math.sin(a), i > 0 && i < n ? 1 : 0]); } return o; }

// =====================================================================
// DÉCOR : sol, mur, établi
// =====================================================================
const Y0 = 9; // hauteur de l'axe de l'arbre au-dessus de l'établi
{
  const sol = maille(new T.PlaneGeometry(600, 600), mats.sol, null, scene, false); sol.rotation.x = -Math.PI / 2; sol.position.y = -86;
  const mur = maille(new T.PlaneGeometry(600, 220), mats.mur, null, scene, false); mur.position.set(0, 20, -70);
  const bande = maille(new T.PlaneGeometry(600, 4), new T.MeshStandardMaterial({ color: 0xd6a21e, roughness: 0.8 }), null, scene, false); bande.position.set(0, -60, -69.9);
  const plateau = maille(new T.BoxGeometry(92, 1.6, 34), mats.etabli, 'etabli', scene); plateau.position.set(0, -0.8, 2);
  const ceinture = maille(new T.BoxGeometry(92, 6, 1), mats.chassis, 'etabli', scene); ceinture.position.set(0, -4.6, 18.6);
  [[-43, -13], [43, -13], [-43, 17], [43, 17]].forEach(([x, z]) => { const p = maille(new T.BoxGeometry(4, 84.4, 4), mats.chassis, 'etabli', scene); p.position.set(x, -43.8, z); });
  const etag = maille(new T.BoxGeometry(88, 1.2, 30), mats.chassis, 'etabli', scene); etag.position.set(0, -68, 2);
}

// =====================================================================
// ARBRE Ø80 + vés
// =====================================================================
const XS = -6.2;            // face de l'épaulement
const XB = XS + 1.3;        // centre du roulement monté
const arbre = new T.Group(); arbre.position.y = Y0; scene.add(arbre);
{
  const P = [[0, -34], [3.3, -34], [3.5, -33.8], [3.5, -8.65], [3.62, -8.52, 1], [3.75, -8.45, 1], [4.65, -8.4], [4.75, -8.3], [4.75, -6.3], [4.65, -6.2], [4.1, -6.2], [4.0, -6.1, 0], [4.0, -3.65], [3.94, -3.6], [3.6, -3.56], [3.6, -3.34]];
  for (let x = -3.3; x < -1.75; x += 0.2) { P.push([3.62, x]); P.push([3.75, x + 0.1]); }
  P.push([3.62, -1.7], [3.45, -1.6], [0, -1.6]);
  maille(revolve(P, 128, 3), mats.arbre, 'arbre', arbre);
  // rainure de la rondelle frein (dessus du filetage)
  const r = maille(new T.BoxGeometry(1.75, 0.08, 0.62), mats.bruni, 'arbre', arbre, false); r.position.set(-2.45, 3.74, 0);
  // centre d'usinage en bout
  const ctr = maille(new T.CircleGeometry(0.45, 24), mats.bruni, 'arbre', arbre, false); ctr.rotation.y = Math.PI / 2; ctr.position.x = -1.595;
}
// film d'huile sur la portée
const huile = maille(revolve([[4.012, -6.2], [4.035, -6.2], [4.035, -3.6], [4.012, -3.6]], 96), mats.huile, null, arbre, false);
// vés
[-27, -15].forEach(x => {
  const s = new T.Shape(); s.moveTo(-4.5, 0); s.lineTo(4.5, 0); s.lineTo(4.5, 7.5); s.lineTo(3.45, 7.5); s.lineTo(0, 4.05); s.lineTo(-3.45, 7.5); s.lineTo(-4.5, 7.5); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 1 });
  g.translate(0, 0, -1.8); g.rotateY(Math.PI / 2);
  const v = maille(g, mats.ves, 'ves', scene); v.position.x = x;
});

// =====================================================================
// ROULEMENT 6216 C3 (d 80, D 140, B 26) — 10 billes Ø18
// =====================================================================
const roul = new T.Group(); scene.add(roul);
const RP = 5.5, RB = 0.9, RG = 0.93, PH = Math.asin(0.784 / RG);
const profBI = [[4.1, -1.3], [4.88, -1.3], [5.0, -1.18], [5.0, -0.784]];
for (let i = 0; i <= 16; i++) { const f = -PH + 2 * PH * i / 16; profBI.push([RP - RG * Math.cos(f), RG * Math.sin(f), i > 0 && i < 16 ? 1 : 0]); }
profBI.push([5.0, 0.784], [5.0, 1.18], [4.88, 1.3], [4.1, 1.3], [4.0, 1.2], [4.0, -1.2]);
const profBE = [[6.12, -1.3], [6.88, -1.3], [7.0, -1.18], [7.0, 1.18], [6.88, 1.3], [6.12, 1.3], [6.0, 1.18], [6.0, 0.784]];
for (let i = 0; i <= 16; i++) { const f = PH - 2 * PH * i / 16; profBE.push([RP + RG * Math.cos(f), RG * Math.sin(f), i > 0 && i < 16 ? 1 : 0]); }
profBE.push([6.0, -0.784], [6.0, -1.18]);
const bi = maille(revolve(profBI, 128, 2), mats.acierRoul, 'bi', roul);
const tournant = new T.Group(); roul.add(tournant); // bague ext. + billes + cage (pour le contrôle final)
const be = maille(revolve(profBE, 128, 2), mats.acierRoulExt, 'be', tournant);
const billesG = new T.Group(); tournant.add(billesG);
const gBille = new T.SphereGeometry(RB, 32, 20), billes = [];
for (let i = 0; i < 10; i++) {
  const a = i / 10 * Math.PI * 2, b = maille(gBille, mats.bille, 'billes', billesG);
  b.position.set(0, RP * Math.cos(a), RP * Math.sin(a)); billes.push(b);
}
[-0.6, 0.6].forEach(x => {
  const g = revolve([[5.22, x - 0.06], [5.78, x - 0.06], [5.78, x + 0.06], [5.22, x + 0.06]], 96);
  maille(g, mats.cage, 'cage', billesG);
});
for (let i = 0; i < 10; i++) {
  const a = (i + 0.5) / 10 * Math.PI * 2, r = maille(new T.CylinderGeometry(0.13, 0.13, 1.5, 12), mats.cage, 'cage', billesG);
  r.rotation.z = Math.PI / 2; r.position.set(0, RP * Math.cos(a), RP * Math.sin(a));
}
// marquage sur la face extérieure de la bague extérieure (face +X)
{
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  const R = 1024 / 2, rr = R * (6.5 / 7.0);
  g.translate(R, R); g.font = 'bold 34px Arial'; g.fillStyle = 'rgba(40,42,46,0.85)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = '6216 C3   •   MADE IN EU   •   6216 C3   •   ', N = txt.length;
  for (let i = 0; i < N; i++) { g.save(); const a = -Math.PI / 2 + i / N * Math.PI * 2; g.rotate(a); g.translate(rr, 0); g.rotate(Math.PI / 2); g.fillText(txt[i], 0, 0); g.restore(); }
  const t = new T.CanvasTexture(c); t.anisotropy = 4;
  const d = maille(new T.RingGeometry(6.12, 6.88, 96), new T.MeshStandardMaterial({ map: t, transparent: true, metalness: 0.6, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'be', tournant, false);
  d.rotation.y = Math.PI / 2; d.position.x = 1.302;
  // le décalque est plan dans XY : RingGeometry (rayon 7 → UV 1) ; ajuster les UV au rayon 7
  const uvA = d.geometry.attributes.uv, pA = d.geometry.attributes.position;
  for (let i = 0; i < uvA.count; i++) uvA.setXY(i, pA.getX(i) / 14 + 0.5, pA.getY(i) / 14 + 0.5);
}

// gants anti-chaleur (enfants du roulement : ils le tiennent par les côtés)
const gants = new T.Group(); roul.add(gants);
[1, -1].forEach(s => {
  const g = new T.Group(); g.position.z = s * 7.65; gants.add(g);
  const paume = maille(new T.CapsuleGeometry(1.25, 2.6, 6, 16), mats.gant, 'gants', g); paume.scale.set(1.15, 1, 0.55);
  const doigts = maille(new T.CapsuleGeometry(0.55, 2.2, 6, 12), mats.gant, 'gants', g); doigts.rotation.x = s * 0.9; doigts.position.set(0, 2.6, -s * 0.6);
  const pouce = maille(new T.CapsuleGeometry(0.42, 1.2, 6, 12), mats.gant, 'gants', g); pouce.rotation.z = 0.9; pouce.position.set(1.3, -0.6, s * 0.2);
  const manchette = maille(new T.CylinderGeometry(1.45, 1.7, 4.5, 20), mats.gantManchette, 'gants', g); manchette.rotation.x = Math.PI / 2 - s * 0.35; manchette.position.set(0, -1.4, s * 2.4);
});

// flèches radiales de dilatation (chauffage)
function fleche(couleur, lg = 2, r = 0.12) {
  const g = new T.Group(), m = new T.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.95, depthTest: false });
  const c = new T.Mesh(new T.CylinderGeometry(r, r, lg, 10), m); c.position.y = lg / 2; g.add(c);
  const p = new T.Mesh(new T.ConeGeometry(r * 3, r * 6, 14), m); p.position.y = lg + r * 3; g.add(p);
  g.renderOrder = 5; c.renderOrder = 5; p.renderOrder = 5; g.userData.mat = m; return g;
}
const dilat = new T.Group(); roul.add(dilat);
for (let i = 0; i < 6; i++) { const f = fleche(0xff5a2a, 1.4, 0.1); f.rotation.x = i / 6 * Math.PI * 2 + 0.26; f.position.x = 1.6; f.userData.r0 = 0; dilat.add(f); }

// =====================================================================
// CHAUFFEUR À INDUCTION
// =====================================================================
const XH = 28, YH = 19; // centre du roulement accroché
const chauffeur = new T.Group(); scene.add(chauffeur);
{
  const s = new T.Shape(), w = 22, h = 10, r = 1.2, x0 = 17, y0 = 0;
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  const g = new T.ExtrudeGeometry(s, { depth: 13, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0.5, -6.5);
  maille(g, mats.peinture, 'chauffeur', chauffeur);
  const capot = maille(new T.BoxGeometry(20, 0.4, 12), mats.peintureClaire, 'chauffeur', chauffeur); capot.position.set(28, 11.1, 0);
  for (let i = 0; i < 4; i++) { const p = maille(new T.BoxGeometry(1.5, 0.6, 1.5), mats.caoutchouc, null, chauffeur); p.position.set(i < 2 ? 18.5 : 37.5, 0.3, i % 2 ? 5 : -5); }
  // poignées
  [16.2, 39.8].forEach(x => { const p = maille(new T.TorusGeometry(1.4, 0.3, 10, 24, Math.PI), mats.isolant, 'chauffeur', chauffeur); p.rotation.y = Math.PI / 2; p.rotation.z = Math.PI / 2 * Math.sign(28 - x); p.position.set(x, 8, 0); });
  // noyaux verticaux feuilletés + barre de culasse
  [21.5, 34.5].forEach(x => {
    const n = maille(new T.BoxGeometry(4, 8, 4), mats.noyau, 'noyau', chauffeur); n.position.set(x, 15, 0);
    const bob = maille(new T.CylinderGeometry(3.1, 3.1, 3.2, 32), mats.isolant, 'chauffeur', chauffeur); bob.position.set(x, 12.9, 0);
    for (let k = 0; k < 6; k++) { const sp = maille(new T.TorusGeometry(3.12, 0.12, 6, 32), mats.cuivre, 'chauffeur', chauffeur, false); sp.rotation.x = Math.PI / 2; sp.position.set(x, 11.6 + k * 0.52, 0); }
  });
}
const barre = new T.Group(); chauffeur.add(barre);
{
  const b = maille(new T.BoxGeometry(17, 4, 4), mats.noyau, 'barre', barre); b.position.set(28, 21, 0);
  [19.5, 36.5].forEach(x => { const e = maille(new T.BoxGeometry(0.3, 4.2, 4.2), mats.isolant, 'barre', barre); e.position.set(x, 21, 0); });
}
// afficheur (texture dynamique)
const ecranC = document.createElement('canvas'); ecranC.width = 512; ecranC.height = 256;
const ecranT = new T.CanvasTexture(ecranC);
{
  const cadre = maille(new T.BoxGeometry(8.4, 4.6, 0.3), mats.isolant, 'ecran', chauffeur); cadre.position.set(24, 5.6, 7.1);
  const e = maille(new T.PlaneGeometry(7.6, 3.8), new T.MeshBasicMaterial({ map: ecranT, toneMapped: false }), 'ecran', chauffeur, false); e.position.set(24, 5.6, 7.27);
  [[31, 0x2fbf5a], [33.4, 0xd23b32]].forEach(([x, c]) => {
    const bt = maille(new T.CylinderGeometry(0.8, 0.8, 0.5, 24), new T.MeshStandardMaterial({ color: c, roughness: 0.4 }), 'chauffeur', chauffeur); bt.rotation.x = Math.PI / 2; bt.position.set(x, 5.6, 7.2);
  });
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 64; const g = lc.getContext('2d');
  g.fillStyle = '#e8ecef'; g.font = 'bold 34px Arial'; g.fillText('CHAUFFEUR À INDUCTION', 18, 44);
  const et = maille(new T.PlaneGeometry(9, 1.12), new T.MeshBasicMaterial({ map: new T.CanvasTexture(lc), transparent: true }), 'chauffeur', chauffeur, false); et.position.set(25, 9, 7.02);
  const tc = document.createElement('canvas'); tc.width = tc.height = 128; const h = tc.getContext('2d');
  h.fillStyle = '#f2c018'; h.beginPath(); h.moveTo(64, 6); h.lineTo(124, 118); h.lineTo(4, 118); h.closePath(); h.fill(); h.lineWidth = 6; h.strokeStyle = '#111'; h.stroke();
  h.fillStyle = '#111'; h.font = 'bold 70px Arial'; h.textAlign = 'center'; h.fillText('!', 64, 106);
  const ap = maille(new T.PlaneGeometry(2.2, 2.2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(tc), transparent: true }), 'chauffeur', chauffeur, false); ap.position.set(36.5, 5.6, 7.02);
}
// câble d'alimentation
{
  const c = new T.CatmullRomCurve3([new T.Vector3(39, 3, -4), new T.Vector3(43, 2, -6), new T.Vector3(46, -1, -10), new T.Vector3(47, -30, -12), new T.Vector3(48, -85, -10)]);
  maille(new T.TubeGeometry(c, 60, 0.45, 10), mats.caoutchouc, 'chauffeur', scene);
}
// sonde magnétique + câble
const sonde = new T.Group(); scene.add(sonde);
{
  const corps = maille(new T.CylinderGeometry(0.55, 0.55, 0.9, 20), mats.isolant, 'sonde', sonde); corps.rotation.z = Math.PI / 2; corps.position.x = 0.45;
  const aim = maille(new T.CylinderGeometry(0.5, 0.5, 0.2, 20), mats.chrome, 'sonde', sonde); aim.rotation.z = Math.PI / 2; aim.position.x = 0.05;
}
const SONDE_PARC = new T.Vector3(37, 11.7, 4.5);
const SONDE_POSE = new T.Vector3(XH + 1.32, YH - 3.2, 3.2);
let cableSonde = null, cableCle = '';
function majCable() {
  const p = sonde.position, cle = p.x.toFixed(2) + p.y.toFixed(2) + p.z.toFixed(2);
  if (cle === cableCle) return; cableCle = cle;
  const a = p.clone().add(new T.Vector3(0.9, 0, 0)), fin = new T.Vector3(35.5, 7.2, 7.2);
  const m = a.clone().lerp(fin, 0.5); m.y -= 2.5; m.z += 1.5;
  const c = new T.CatmullRomCurve3([a, a.clone().add(new T.Vector3(1.2, -0.3, 0.3)), m, fin.clone().add(new T.Vector3(0, 0, 0.6)), fin]);
  if (cableSonde) { cableSonde.geometry.dispose(); scene.remove(cableSonde); }
  cableSonde = maille(new T.TubeGeometry(c, 40, 0.14, 8), mats.caoutchouc, 'sonde', scene);
}

// particules : flux magnétique (cyan) et courants induits (orange)
const flux = new T.Group(); scene.add(flux);
const fluxPts = [new T.Vector3(21.5, 12, 0), new T.Vector3(21.5, 21, 0), new T.Vector3(34.5, 21, 0), new T.Vector3(34.5, 12, 0)];
const fluxMat = new T.MeshBasicMaterial({ color: 0x38d6ff, transparent: true, opacity: 0, depthTest: false });
const indMat = new T.MeshBasicMaterial({ color: 0xffa020, transparent: true, opacity: 0, depthTest: false });
const fluxP = [], indP = [];
for (let i = 0; i < 28; i++) { const m = new T.Mesh(new T.SphereGeometry(0.32, 10, 8), fluxMat); m.renderOrder = 6; flux.add(m); fluxP.push(m); }
for (let i = 0; i < 24; i++) { const m = new T.Mesh(new T.SphereGeometry(0.2, 8, 6), indMat); m.renderOrder = 6; flux.add(m); indP.push(m); }
function cheminFlux(u) { // boucle fermée noyau gauche → barre → noyau droit → (base interne)
  const L = [9, 13, 9, 13], tot = 44; let d = (u % 1) * tot;
  for (let i = 0; i < 4; i++) { if (d <= L[i]) { const a = fluxPts[i], b = fluxPts[(i + 1) % 4]; return a.clone().lerp(b, d / L[i]); } d -= L[i]; }
  return fluxPts[0].clone();
}

// =====================================================================
// MICROMÈTRE, PINCEAU, RONDELLE, ÉCROU, CLÉ À ERGOT
// =====================================================================
const micro = new T.Group(); scene.add(micro);
const microBroche = new T.Group(), microTambour = new T.Group();
{
  const s = new T.Shape(); s.absarc(0, 0, 6.7, 0, Math.PI, false); s.lineTo(-6.7, -0.7); s.lineTo(-5.6, -0.7); s.absarc(0, 0, 5.6, Math.PI, 0, true); s.lineTo(5.6, -0.7); s.lineTo(6.7, -0.7); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 48 });
  g.translate(0, 0, -0.3); g.rotateY(Math.PI / 2);
  maille(g, mats.micro, 'micro', micro);
  const iso = maille(new T.BoxGeometry(0.75, 2.6, 2.2), mats.isolant, 'micro', micro); iso.position.set(0, 5.95, 0);
  const enc = maille(new T.CylinderGeometry(0.42, 0.42, 1.9, 16), mats.chrome, 'micro', micro); enc.rotation.x = Math.PI / 2; enc.position.set(0, 0, -4.95);
  const fourreau = maille(new T.CylinderGeometry(0.5, 0.5, 3.6, 20), mats.chrome, 'micro', micro); fourreau.rotation.x = Math.PI / 2; fourreau.position.set(0, 0, 7.6);
  const br = maille(new T.CylinderGeometry(0.33, 0.33, 2.4, 16), mats.chrome, 'micro', microBroche); br.rotation.x = Math.PI / 2; br.position.z = 1.2;
  micro.add(microBroche); microBroche.add(microTambour);
  const tamb = maille(new T.CylinderGeometry(0.68, 0.68, 3, 28), mats.chrome, 'micro', microTambour); tamb.rotation.x = Math.PI / 2; tamb.position.z = 4.6;
  const crq = maille(new T.CylinderGeometry(0.45, 0.45, 1, 16), mats.micro, 'micro', microTambour); crq.rotation.x = Math.PI / 2; crq.position.z = 6.6;
  const bloc = maille(new T.BoxGeometry(0.4, 0.6, 0.8), mats.chrome, 'micro', micro); bloc.position.set(0, 0.6, 6.0);
}
const pinceau = new T.Group(); scene.add(pinceau);
{
  const m = maille(new T.CylinderGeometry(0.3, 0.36, 7, 16), mats.bois, 'pinceau', pinceau); m.position.y = 4.4;
  const v = maille(new T.CylinderGeometry(0.5, 0.42, 1.2, 16), mats.chrome, 'pinceau', pinceau); v.position.y = 0.6;
  const p = maille(new T.BoxGeometry(1.6, 1.1, 0.55), mats.poils, 'pinceau', pinceau); p.position.y = -0.4;
}
// rondelle frein MB15
const rondelle = new T.Group(); scene.add(rondelle);
const languette = new T.Group();
{
  const s = new T.Shape(), N = 13, ri = 4.55, re = 5.25;
  for (let k = 0; k < N; k++) {
    const c = Math.PI / 2 + k / N * Math.PI * 2, hw = 0.3 / ri, hw2 = 0.27 / re, cn = Math.PI / 2 + (k + 1) / N * Math.PI * 2;
    if (k === 0) s.moveTo(ri * Math.cos(c - hw), ri * Math.sin(c - hw));
    if (k > 0) { s.lineTo(ri * Math.cos(c - hw), ri * Math.sin(c - hw)); s.lineTo(re * Math.cos(c - hw2), re * Math.sin(c - hw2)); s.lineTo(re * Math.cos(c + hw2), re * Math.sin(c + hw2)); }
    s.lineTo(ri * Math.cos(c + hw), ri * Math.sin(c + hw));
    s.absarc(0, 0, ri, c + hw, cn - hw, false);
  }
  const t = new T.Path(), a = 0.3 / 3.78; t.moveTo(3.78 * Math.cos(Math.PI / 2 + a), 3.78 * Math.sin(Math.PI / 2 + a));
  t.absarc(0, 0, 3.78, Math.PI / 2 + a, Math.PI * 2.5 - a, false); t.lineTo(3.4 * Math.cos(Math.PI / 2 - 0.09), 3.4 * Math.sin(Math.PI / 2 - 0.09)); t.lineTo(3.4 * Math.cos(Math.PI / 2 + 0.09), 3.4 * Math.sin(Math.PI / 2 + 0.09)); t.closePath();
  s.holes.push(t);
  const g = new T.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -0.075); g.rotateY(Math.PI / 2);
  maille(g, mats.rondelle, 'rondelle', rondelle);
  languette.position.set(0.075, 4.5, 0); rondelle.add(languette);
  const l = maille(new T.BoxGeometry(0.15, 0.78, 0.52), mats.rondelle, 'rondelle', languette); l.position.set(-0.075, 0.39, 0);
}
// écrou à encoches KM15
const ecrou = new T.Group(); scene.add(ecrou);
{
  const s = new T.Shape(), w = 0.4 / 4.9;
  for (let k = 0; k < 4; k++) {
    const a0 = k * Math.PI / 2 + w, a1 = (k + 1) * Math.PI / 2 - w;
    if (k === 0) s.moveTo(4.9 * Math.cos(a0), 4.9 * Math.sin(a0));
    s.absarc(0, 0, 4.9, a0, a1, false);
    s.lineTo(4.4 * Math.cos(a1), 4.4 * Math.sin(a1)); s.lineTo(4.4 * Math.cos(a1 + 2 * w), 4.4 * Math.sin(a1 + 2 * w)); s.lineTo(4.9 * Math.cos(a1 + 2 * w), 4.9 * Math.sin(a1 + 2 * w));
  }
  const t = new T.Path(); t.absarc(0, 0, 3.7, 0, Math.PI * 2, true); s.holes.push(t);
  const g = new T.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1, curveSegments: 20 });
  g.translate(0, 0, -0.7); g.rotateY(Math.PI / 2);
  maille(g, mats.bruni, 'ecrou', ecrou);
}
// clé à ergot (pivote autour de l'axe de l'arbre)
const cle = new T.Group(); scene.add(cle);
{
  const g = new T.TorusGeometry(5.3, 0.3, 10, 48, 1.75); g.rotateY(-Math.PI / 2); // angle a depuis +Z vers +Y
  maille(g, mats.bruni, 'cle', cle);
  const ergot = maille(new T.BoxGeometry(0.6, 0.75, 0.55), mats.bruni, 'cle', cle); ergot.position.set(0, 4.75, 0);
  const manche = maille(new T.BoxGeometry(0.6, 0.9, 13), mats.bruni, 'cle', cle); manche.position.set(0, 0, 5.3 + 6.5);
  const poign = maille(new T.CylinderGeometry(0.75, 0.75, 6, 18), mats.isolant, 'cle', cle); poign.rotation.x = Math.PI / 2; poign.position.set(0, 0, 15.5);
}
// flèches d'explication
const fPousse = fleche(0xff3b30, 3, 0.18); scene.add(fPousse); fPousse.rotation.z = Math.PI / 2; // pointe vers -X
const fRot = new T.Group(); scene.add(fRot);
{
  const m = new T.MeshBasicMaterial({ color: 0x35d07f, transparent: true, depthTest: false });
  const a = new T.Mesh(new T.TorusGeometry(8.3, 0.16, 8, 60, 4.2), m); a.rotation.y = Math.PI / 2; fRot.add(a);
  const p = new T.Mesh(new T.ConeGeometry(0.5, 1.2, 14), m); p.position.set(0, 8.3 * Math.sin(4.2), 8.3 * Math.cos(4.2)); p.rotation.x = 4.2 + Math.PI; fRot.add(p);
  fRot.userData.mat = m; a.renderOrder = p.renderOrder = 6;
}

// coupes : ajout du plan de coupe aux matériaux concernés
function majCoupe(on) { matsCoupables.forEach(m => { m.clippingPlanes = on ? [coupePlan] : []; m.needsUpdate = true; }); }

// =====================================================================
// THERMIQUE
// =====================================================================
const RAMPE = [[20, 0x2a4dff], [40, 0x1ec8ff], [60, 0x25d46a], [80, 0xf2e030], [100, 0xff8c1a], [120, 0xe8201c]].map(([t, c]) => [t, new T.Color(c)]);
function couleurT(t, out = new T.Color()) {
  if (t <= RAMPE[0][0]) return out.copy(RAMPE[0][1]);
  for (let i = 1; i < RAMPE.length; i++) if (t <= RAMPE[i][0]) return out.copy(RAMPE[i - 1][1]).lerp(RAMPE[i][1], (t - RAMPE[i - 1][0]) / (RAMPE[i][0] - RAMPE[i - 1][0]));
  return out.copy(RAMPE[RAMPE.length - 1][1]);
}
const base = {}; ['acierRoul', 'acierRoulExt', 'bille', 'cage', 'arbre'].forEach(k => base[k] = mats[k].color.clone());
const cTmp = new T.Color();
function teinter(nom, t, therm) {
  const m = mats[nom], k = therm ? cl((t - 23) / 12) * 0.85 : 0;
  couleurT(t, cTmp);
  m.color.copy(base[nom]).lerp(cTmp, k);
  m.emissive.copy(cTmp).multiplyScalar(k * 0.28);
}
const ALPHA = 12.5e-6, D_AL = 79.992, D_AR = 80.021;
const hex = c => '#' + couleurT(c).getHexString();

// =====================================================================
// ÉTAT DÉTERMINISTE : (étape i, avancement t ∈ [0,1]) → scène
// =====================================================================
const POSE_ETABLI = { p: new T.Vector3(9, 1.32, 11), q: new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI / 2)) };
const POSE_CHAUFF = { p: new T.Vector3(XH, YH, 0), q: new T.Quaternion() };
const POSE_PRE = { p: new T.Vector3(4.2, Y0, 0), q: new T.Quaternion() };
const POSE_MONTE = { p: new T.Vector3(XB, Y0, 0), q: new T.Quaternion() };
const PARC_ROND = { p: new T.Vector3(-10, 0.09, 12.5), q: new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI / 2)) };
const PARC_ECROU = { p: new T.Vector3(-21, 0.75, 12), q: new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI / 2)) };
const X_ROND = -3.51, X_ECROU = -3.42 + 0.75, PAS = 0.2;

function trajet(obj, A, B, k, haut = 6) {
  obj.position.copy(A.p).lerp(B.p, k); obj.position.y += Math.sin(k * Math.PI) * haut;
  obj.quaternion.copy(A.q).slerp(B.q, cl(k * 1.4));
}
function placer(obj, P) { obj.position.copy(P.p); obj.quaternion.copy(P.q); }

const S = { Ti: 20, To: 20, Ts: 20, ecran: 'PRÊT', chauffe: 0, demag: 0, temps: '', info: '' };
function temps(i, t) { // températures selon l'étape
  let Ti = 20, To = 20, Ts = 20;
  const ch = k => [20 + 90 * (1 - Math.pow(1 - k, 1.6)), 20 + 72 * Math.pow(k, 1.25)];
  if (i === 6) [Ti, To] = ch(t);
  else if (i === 7) { Ti = 110; To = mix(92, 96, t); }
  else if (i === 8) { Ti = mix(110, 105, t); To = mix(96, 95, t); }
  else if (i === 9) { Ti = mix(105, 99, t); To = mix(95, 91, t); Ts = mix(20, 24, t); }
  else if (i === 10) { Ti = mix(99, 62, t); To = mix(91, 60, t); Ts = mix(24, 33, t); }
  else if (i === 11) { const k = 1 - Math.exp(-3.2 * t); Ti = mix(62, 23, k); To = mix(60, 23, k); Ts = mix(33, 22, k); }
  else if (i > 11) { Ti = To = 22; Ts = 21.5; }
  return [Ti, To, Ts];
}

function poser(i, t) {
  const [Ti, To, Ts] = temps(i, t); Object.assign(S, { Ti, To, Ts, chauffe: 0, demag: 0, temps: '', info: '' });
  // valeurs par défaut
  micro.visible = i === 1; pinceau.visible = i === 3;
  gants.visible = false; dilat.visible = false; fPousse.visible = false; fRot.visible = false;
  cle.visible = i === 12 && t > 0.62; barre.position.x = 0;
  huile.material.opacity = i < 3 ? 0 : i === 3 ? 0.42 * seg(t, 0.15, 0.85) : i <= 9 ? 0.42 : 0;
  tournant.rotation.x = 0; billesG.rotation.x = 0; languette.rotation.z = 0;
  sonde.position.copy(SONDE_PARC); sonde.rotation.set(0, 0, 0);
  placer(rondelle, PARC_ROND); placer(ecrou, PARC_ECROU); ecrou.rotateX(0);
  S.ecran = 'PRÊT';
  // --- roulement ---
  if (i <= 3) placer(roul, POSE_ETABLI);
  else if (i === 4) {
    barre.position.x = 20 * seg(t, 0, 0.22) * (1 - seg(t, 0.68, 0.84));
    const k = seg(t, 0.22, 0.66); trajet(roul, POSE_ETABLI, POSE_CHAUFF, k, 9);
    gants.visible = t > 0.2 && t < 0.7;
    const ks = seg(t, 0.86, 1); sonde.position.copy(SONDE_PARC).lerp(SONDE_POSE, ks); sonde.position.y += Math.sin(ks * Math.PI) * 3;
  } else if (i <= 7) { placer(roul, POSE_CHAUFF); sonde.position.copy(SONDE_POSE); }
  else if (i === 8) {
    placer(roul, POSE_CHAUFF);
    const ks = seg(t, 0, 0.25); sonde.position.copy(SONDE_POSE).lerp(SONDE_PARC, ks); sonde.position.y += Math.sin(ks * Math.PI) * 3;
    gants.visible = t > 0.28; barre.position.x = 20 * seg(t, 0.5, 0.9);
  } else if (i === 9) {
    barre.position.x = 20 * (1 - seg(t, 0.75, 1));
    gants.visible = true;
    if (t < 0.5) trajet(roul, POSE_CHAUFF, POSE_PRE, seg(t, 0, 0.5), 5);
    else { const k = seg(t, 0.52, 0.9); placer(roul, POSE_PRE); roul.position.x = mix(POSE_PRE.p.x, XB, k); }
    if (t > 0.9) placer(roul, POSE_MONTE);
  } else placer(roul, POSE_MONTE);
  if (i === 10) { gants.visible = true; fPousse.visible = true; fPousse.position.set(XB + 1.3 + 3.6 + Math.sin(t * 40) * 0.08, Y0 + 4.5, 0); }
  // --- étape 1 : micromètre ---
  if (i === 1) {
    const desc = seg(t, 0, 0.32), ouv = 1 - seg(t, 0.36, 0.56), mont = seg(t, 0.82, 1);
    micro.position.set(XB, Y0 + (1 - desc) * 16 + mont * 16, 0);
    microBroche.position.z = 4.0 + ouv * 1.2; microTambour.rotation.z = ouv * 12;
    if (t > 0.5 && t < 0.86) S.info = 'Portée : Ø <b>80,021 mm</b> ✔<br><small>m6 : 80,011 … 80,030</small>';
  }
  if (i === 2 && t > 0.25) S.info = 'Alésage : Ø <b>79,992 mm</b><br>Serrage : <b>0,029 mm</b>';
  // --- étape 3 : pinceau ---
  if (i === 3) {
    const k = seg(t, 0, 0.15) * (1 - seg(t, 0.88, 1)), va = Math.sin(t * 22);
    pinceau.position.set(XS + 1.3 + va * 1.05, Y0 + 4.5 + (1 - k) * 12, 0.4 + Math.cos(t * 9) * 1.2);
    pinceau.rotation.set(0.25, 0, -0.35 * va);
  }
  // --- étapes 5-7 : écran, chauffe ---
  if (i === 5) S.ecran = t < 0.3 ? 'PRÊT' : 'CONSIGNE';
  if (i === 6) { S.ecran = 'CHAUFFE'; S.chauffe = Math.min(1, t * 8) * (1 - seg(t, 0.97, 1)); dilat.visible = true; S.temps = chrono(t * 215); }
  if (i === 7) { S.ecran = t < 0.75 ? 'DÉMAG' : 'FIN'; S.demag = t < 0.75 ? 1 - t / 0.75 : 0; }
  if (i === 8) S.ecran = 'FIN';
  if (i === 11) S.temps = chrono(seg(t, 0, 1) * 1500);
  // --- étape 12 : rondelle, écrou, clé ---
  if (i >= 12) {
    const rP = { p: new T.Vector3(X_ROND, Y0, 0), q: new T.Quaternion() };
    const eP = { p: new T.Vector3(X_ECROU, Y0, 0), q: new T.Quaternion() };
    if (i === 12) {
      const k1 = seg(t, 0, 0.18), k2 = seg(t, 0.18, 0.3);
      if (k2 === 0) trajet(rondelle, PARC_ROND, { p: new T.Vector3(3, Y0, 0), q: new T.Quaternion() }, k1, 6);
      else { placer(rondelle, rP); rondelle.position.x = mix(3, X_ROND, k2); }
      const k3 = seg(t, 0.3, 0.42), k4 = seg(t, 0.42, 0.62), xE = mix(3.5, X_ECROU, k4);
      if (k4 === 0) trajet(ecrou, PARC_ECROU, { p: new T.Vector3(3.5, Y0, 0), q: new T.Quaternion() }, k3, 7);
      else { placer(ecrou, eP); ecrou.position.x = xE; }
      const serre = seg(t, 0.7, 0.92), ang = (Math.min(xE, -1.6) - X_ECROU) / PAS * Math.PI * 2 * (k4 > 0 ? 1 : 0) + 0.55 * (1 - serre);
      if (k4 > 0) ecrou.rotation.x = ang;
      cle.position.set(X_ECROU, Y0, 0); cle.rotation.x = 0.55 * (1 - serre);
      cle.position.z = 0; cle.scale.setScalar(1); if (t < 0.7) cle.position.z = (1 - seg(t, 0.62, 0.7)) * 10;
    } else { placer(rondelle, rP); placer(ecrou, eP); }
    if (i === 13) languette.rotation.z = -Math.PI / 2 * seg(t, 0.2, 0.75);
    if (i > 13) languette.rotation.z = -Math.PI / 2;
  }
  if (i === 14) { const k = seg(t, 0.1, 0.95); tournant.rotation.x = -k * 14; billesG.rotation.x = k * 14 * 0.6; fRot.visible = t > 0.08; fRot.position.set(XB + 1.6, Y0, 0); }
}
function chrono(s) { s = Math.round(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

// =====================================================================
// AFFICHEUR, MESURES, COURBE
// =====================================================================
let ecranCle = '';
function majEcran() {
  const cle_ = S.ecran + Math.round(S.Ti);
  if (cle_ === ecranCle) return; ecranCle = cle_;
  const g = ecranC.getContext('2d');
  g.fillStyle = '#0b1a12'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#7dffb0'; g.font = 'bold 30px monospace'; g.fillText('SONDE', 22, 46); g.fillText('CONSIGNE', 300, 46);
  g.font = 'bold 92px monospace'; g.fillStyle = S.Ti > 100 ? '#ffb35a' : '#9dffc4'; g.fillText(Math.round(S.Ti) + '°', 18, 150);
  g.font = 'bold 60px monospace'; g.fillStyle = '#9dffc4'; g.fillText(etat.i >= 5 && !(etat.i === 5 && etat.t < 0.3) ? '110°' : '---', 300, 130);
  const c = { 'PRÊT': '#9dffc4', CONSIGNE: '#ffe680', CHAUFFE: '#ff9c40', 'DÉMAG': '#6fd8ff', FIN: '#7dffb0' }[S.ecran] || '#fff';
  g.fillStyle = c; g.fillRect(14, 190, 484, 52); g.fillStyle = '#0b1a12'; g.font = 'bold 36px monospace';
  g.fillText({ 'PRÊT': 'PRÊT', CONSIGNE: 'RÉGLAGE 110 °C', CHAUFFE: '▶ CHAUFFE', 'DÉMAG': 'DÉMAGNÉTISATION', FIN: '✔ FIN — BIP BIP' }[S.ecran], 30, 228);
  ecranT.needsUpdate = true;
}
function fmt(v, n = 3) { return v.toFixed(n).replace('.', ','); }
function majMesures() {
  const dB = D_AL * (1 + ALPHA * (S.Ti - 20)), dA = D_AR * (1 + 12e-6 * (S.Ts - 20)), j = dB - dA;
  $('#mTi').innerHTML = `<span style="color:${hex(S.Ti)}">${Math.round(S.Ti)} °C</span>`;
  $('#mTo').innerHTML = `<span style="color:${hex(S.To)}">${Math.round(S.To)} °C</span>`;
  $('#mD').textContent = 'Ø ' + fmt(dB) + ' mm';
  $('#mJ').innerHTML = j >= 0 ? `<span style="color:#3fbf6f">+${fmt(j)} mm</span>` : `<span style="color:#ff8c1a">${fmt(j)} mm</span>`;
  let h = `<span class="t" style="background:${hex(S.Ti)}"></span>Bague int. <b>${Math.round(S.Ti)} °C</b><br><span class="t" style="background:${hex(S.To)}"></span>Bague ext. <b>${Math.round(S.To)} °C</b>`;
  h += `<br>${j >= 0 ? '<span style="color:#3fbf6f">Jeu +' + fmt(j) + '</span>' : '<span style="color:#ffb35a">Serrage ' + fmt(-j) + '</span>'} mm`;
  if (S.temps) h += `<br>⏱ réel ≈ <b>${S.temps}</b>`;
  if (S.info) h += `<hr style="border:0;border-top:1px solid #444;margin:4px 0">${S.info}`;
  $('#mesure').innerHTML = h;
}
const courbe = $('#courbe'), cg = courbe.getContext('2d');
const COURBE = [];
for (let i = 6; i <= 11; i++) for (let k = 0; k <= 30; k++) COURBE.push([i, k / 30, ...temps(i, k / 30)]);
function majCourbe() {
  const W = courbe.width, H = courbe.height, px = n => 40 + (W - 52) * n / (COURBE.length - 1), py = t => H - 24 - (H - 40) * (t - 15) / 110;
  cg.clearRect(0, 0, W, H);
  cg.fillStyle = 'rgba(255,255,255,0.05)'; cg.fillRect(40, py(120), W - 52, py(110) - py(120));
  cg.strokeStyle = '#3a4046'; cg.fillStyle = '#9aa4ad'; cg.font = '20px system-ui'; cg.lineWidth = 1;
  [20, 50, 80, 110].forEach(t => { cg.beginPath(); cg.moveTo(40, py(t)); cg.lineTo(W - 12, py(t)); cg.stroke(); cg.fillText(t + '°', 2, py(t) + 6); });
  cg.fillText('chauffe', px(10), H - 4); cg.fillText('enfilage', px(92), H - 4); cg.fillText('refroidissement', px(140), H - 4);
  [[3, '#ff8c1a'], [2, '#ff3b30']].forEach(([c, col]) => { cg.strokeStyle = col; cg.lineWidth = 4; cg.beginPath(); COURBE.forEach((p, n) => n ? cg.lineTo(px(n), py(p[c])) : cg.moveTo(px(n), py(p[c]))); cg.stroke(); });
  let n = -1;
  if (etat.i < 6) n = 0; else if (etat.i > 11) n = COURBE.length - 1; else n = (etat.i - 6) * 31 + Math.round(etat.t * 30);
  cg.strokeStyle = '#fff'; cg.lineWidth = 2; cg.beginPath(); cg.moveTo(px(n), 8); cg.lineTo(px(n), H - 24); cg.stroke();
}

// =====================================================================
// CAMÉRA (rotation, pincement, déplacement)
// =====================================================================
const VUES = [
  { az: 0.5, el: 0.36, d: 118, c: [3, 6, 3] },
  { az: 0.65, el: 0.3, d: 34, c: [-5, 11, 0] },
  { az: 0.35, el: 0.75, d: 30, c: [9, 2, 11] },
  { az: 0.55, el: 0.38, d: 24, c: [-4.5, 10, 0] },
  { az: 0.35, el: 0.3, d: 62, c: [18, 12, 4] },
  { az: 0.12, el: 0.18, d: 36, c: [27, 11, 3] },
  { az: 0.4, el: 0.22, d: 44, c: [28, 17, 2] },
  { az: 0.12, el: 0.18, d: 36, c: [27, 12, 3] },
  { az: 0.55, el: 0.3, d: 46, c: [26, 17, 0] },
  { az: 0.3, el: 0.33, d: 66, c: [10, 11, 0] },
  { az: 0.8, el: 0.3, d: 34, c: [-3.5, 10, 0] },
  { az: 0.4, el: 0.3, d: 36, c: [-4.5, 10, 0] },
  { az: 1.05, el: 0.3, d: 30, c: [-2.5, 9, 0] },
  { az: 1.15, el: 0.5, d: 26, c: [-3, 11, 0] },
  { az: 0.85, el: 0.3, d: 34, c: [-4, 9, 0] }
];
const cam = { az: 0, el: 0, d: 50, c: new T.Vector3() }, cible = { az: 0, el: 0, d: 50, c: new T.Vector3() };
function cadrer(i) {
  const v = VUES[i], asp = vue.clientWidth / Math.max(1, vue.clientHeight);
  cible.az = v.az; cible.el = v.el; cible.d = v.d * Math.max(1, 1.25 / asp); cible.c.set(...v.c);
}
function majCam(dt) {
  const k = 1 - Math.exp(-dt * 3.2);
  cam.az += (cible.az - cam.az) * k; cam.el += (cible.el - cam.el) * k; cam.d += (cible.d - cam.d) * k; cam.c.lerp(cible.c, k);
  const ce = Math.cos(cam.el);
  camera.position.set(cam.c.x + cam.d * ce * Math.sin(cam.az), cam.c.y + cam.d * Math.sin(cam.el), cam.c.z + cam.d * ce * Math.cos(cam.az));
  camera.lookAt(cam.c);
}
const ptrs = new Map(); let geste = null, tap = null;
function deplacer(dx, dy) {
  const e = camera.matrixWorld.elements, f = cible.d * 0.0016;
  cible.c.x += (-dx * e[0] + dy * e[4]) * f; cible.c.y += (-dx * e[1] + dy * e[5]) * f; cible.c.z += (-dx * e[2] + dy * e[6]) * f;
}
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button });
  tap = ptrs.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; geste = null;
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 1) {
    if (p.b === 2 || e.shiftKey) deplacer(dx, dy);
    else { cible.az -= dx * 0.008; cible.el = cl(cible.el + dy * 0.008, -0.2, 1.45); }
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (geste) { cible.d = cl(cible.d * geste.d / Math.max(1, d), 6, 220); deplacer(mx - geste.mx, my - geste.my); }
    geste = { d, mx, my };
  }
});
function finPtr(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId); geste = null;
  if (tap && e.type === 'pointerup' && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 8 && performance.now() - tap.t < 500) toucher(e.clientX, e.clientY);
  tap = null;
}
canvas.addEventListener('pointerup', finPtr); canvas.addEventListener('pointercancel', finPtr);
canvas.addEventListener('wheel', e => { e.preventDefault(); cible.d = cl(cible.d * Math.exp(e.deltaY * 0.0012), 6, 220); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---------- sélection d'une pièce ----------
const rayon = new T.Raycaster(), v2 = new T.Vector2();
function visibleVrai(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
let choisie = null, selT = 0;
function toucher(x, y) {
  const r = canvas.getBoundingClientRect();
  v2.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
  rayon.setFromCamera(v2, camera);
  const h = rayon.intersectObjects(pickables.filter(visibleVrai), false).find(h => !(etat.coupe && h.point.z > 0.01 && matsCoupables.includes(h.object.material)));
  choisir(h ? h.object.userData.id : null);
}
function choisir(id) {
  choisie = id; selT = 0;
  document.querySelectorAll('#tPieces tr.lig').forEach(tr => tr.classList.toggle('sel', tr.dataset.id === id));
  if (!id) { $('#fiche').style.display = 'none'; return; }
  const p = PIECES[id]; $('#ficheT').innerHTML = `<b>${p[0]}</b><br><i>${p[1]}</i>`; $('#fiche').style.display = 'block';
}
$('#ficheX').onclick = () => choisir(null);
const surbr = new T.Color(0xf0a330);
function majSurbrillance(dt) {
  selT += dt;
  const k = choisie ? 0.3 + 0.22 * Math.sin(selT * 6) : 0;
  pickables.forEach(o => {
    const m = o.material; if (!m.emissive) return;
    if (!THERMIQUES.some(n => mats[n] === m)) m.emissive.setRGB(0, 0, 0);
  });
  if (choisie) { const vus = new Set(); pickables.forEach(o => { const m = o.material; if (o.userData.id === choisie && m.emissive && !vus.has(m)) { vus.add(m); m.emissive.r += surbr.r * k; m.emissive.g += surbr.g * k; m.emissive.b += surbr.b * k; } }); }
}

// =====================================================================
// VOIX (synthèse vocale française naturelle)
// =====================================================================
const voix = { aDemarre: false, phraseVoix: 0, on: true, liste: [], choisie: null, natif: null, parle: false, limite: 0, jeton: 0 };
function scoreVoix(v) {
  let s = 0; const n = v.name;
  if (/natural|neural|online|naturelle/i.test(n)) s += 8;
  if (/google/i.test(n)) s += 5;
  if (/premium|enhanced|amélie|amelie|thomas|audrey|aurélie|marie|denise|henri|eloise|vivienne|remy|rémy|daniel|chantal/i.test(n)) s += 3;
  if (/fr[-_]FR/i.test(v.lang)) s += 2;
  if (/compact|espeak/i.test(n)) s -= 6;
  return s;
}
function initVoix() {
  const C = window.Capacitor;
  if (C && C.isNativePlatform && C.isNativePlatform() && C.registerPlugin) {
    try { voix.natif = C.registerPlugin('TextToSpeech'); } catch (e) { voix.natif = null; }
  }
  const sel = $('#sVoix');
  if (voix.natif) { sel.style.display = 'none'; $('#nVoix').textContent = 'Voix du téléphone (synthèse vocale Android, français). Pour une voix plus naturelle : Paramètres → Synthèse vocale → moteur Google, langue française.'; return; }
  if (!('speechSynthesis' in window)) { sel.style.display = 'none'; $('#nVoix').textContent = "Ce navigateur n'a pas de synthèse vocale : les explications restent affichées en texte."; return; }
  const charger = () => {
    const l = speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang)).sort((a, b) => scoreVoix(b) - scoreVoix(a));
    if (!l.length) { sel.style.display = 'none'; $('#nVoix').textContent = 'Voix française par défaut du navigateur.'; return; }
    sel.style.display = '';
    voix.liste = l; const ancien = voix.choisie && voix.choisie.name;
    voix.choisie = l.find(v => v.name === ancien) || l[0];
    sel.textContent = ''; l.forEach((v, i) => { const o = document.createElement('option'); o.value = i; o.textContent = v.name + ' (' + v.lang + ')'; o.selected = v === voix.choisie; sel.appendChild(o); });
    $('#nVoix').textContent = 'La voix la plus naturelle disponible est choisie automatiquement.';
  };
  charger(); speechSynthesis.onvoiceschanged = charger;
  sel.onchange = () => { voix.choisie = voix.liste[+sel.value]; parler(ETAPES[etat.i].dit); };
}
function arreterVoix() {
  voix.jeton++; voix.parle = false; voix.aDemarre = false;
  if (voix.natif) voix.natif.stop().catch(() => {});
  else if ('speechSynthesis' in window) speechSynthesis.cancel();
}
const ecrit = t => t.replace(/\{([^|}]*)\|[^}]*\}/g, '$1'), oral = t => t.replace(/\{[^|}]*\|([^}]*)\}/g, '$1');
const phrasesDe = t => (t.match(/[^.!?:]+[.!?:]*\s*/g) || [t]).map(p => p.trim()).filter(Boolean);
function sousTitre(n) {
  const E = ETAPES[etat.i], ph = phrasesDe(E.dit); n = cl(n, 0, ph.length - 1);
  if (etat.phrase === n && etat.stI === etat.i) return; etat.phrase = n; etat.stI = etat.i;
  $('#sousTitre').innerHTML = `<b>${E.t} —</b> ${ecrit(ph[n])}`;
}
function parler(texte) {
  arreterVoix();
  if (!voix.on) return;
  const id = voix.jeton, ph = phrasesDe(texte); voix.parle = true; voix.limite = performance.now() + (texte.length * 0.095 + 4) * 1000;
  voix.phraseVoix = 0;
  if (voix.natif) {
    const suite = n => {
      if (id !== voix.jeton) return;
      if (n >= ph.length) { voix.parle = false; return; }
      voix.phraseVoix = n; sousTitre(n);
      voix.natif.speak({ text: oral(ph[n]), lang: 'fr-FR', rate: 1.0, pitch: 1.0, volume: 1.0, category: 'playback', queueStrategy: 0 })
        .then(() => suite(n + 1)).catch(() => { if (id === voix.jeton) voix.parle = false; });
    };
    suite(0); return;
  }
  if (!('speechSynthesis' in window)) { voix.parle = false; return; }
  setTimeout(() => {
    if (id !== voix.jeton) return;
    ph.forEach((p, n) => {
      const u = new SpeechSynthesisUtterance(oral(p)); u.lang = 'fr-FR';
      if (voix.choisie) u.voice = voix.choisie;
      u.rate = 1.0; u.pitch = 1.0;
      u.onstart = () => { if (id === voix.jeton) { voix.phraseVoix = n; voix.aDemarre = true; sousTitre(n); } };
      if (n === ph.length - 1) { u.onend = () => { if (id === voix.jeton) voix.parle = false; }; u.onerror = u.onend; }
      speechSynthesis.speak(u);
    });
  }, 80);
}

// =====================================================================
// LECTURE / INTERFACE
// =====================================================================
const etat = { phrase: -1, stI: -1, i: 0, t: 0, lecture: false, lent: false, therm: true, coupe: false };
const NE = ETAPES.length;
function aller(i, dire = true) {
  etat.i = cl(i, 0, NE - 1); etat.t = 0; cadrer(etat.i);
  const E = ETAPES[etat.i];
  $('#eTitre').textContent = (etat.i + 1) + '. ' + E.t;
  $('#eTexte').textContent = ecrit(E.dit); $('#ePourquoi').innerHTML = '<b>Pourquoi ?</b> ' + E.pq;
  $('#etape').textContent = `Étape ${etat.i + 1}/${NE} · ${E.t}`;
  etat.phrase = -1; sousTitre(0);
  document.querySelectorAll('#liste li').forEach((li, n) => { li.className = n < etat.i ? 'fait' : n === etat.i ? 'cour' : ''; });
  if (dire) parler(E.dit); else arreterVoix();
}
function majLecture() {
  $('#bLire').textContent = etat.lecture ? '⏸ Pause' : (etat.i === NE - 1 && etat.t >= 1 ? '↺ Revoir' : '▶ Démarrer');
  $('#bLire').classList.toggle('on', etat.lecture); $('#vLire').textContent = etat.lecture ? '⏸' : '▶';
}
function lire() {
  if (etat.lecture) { etat.lecture = false; arreterVoix(); }
  else {
    if (etat.i === NE - 1 && etat.t >= 1) aller(0, false);
    etat.lecture = true; parler(ETAPES[etat.i].dit);
  }
  majLecture();
}
$('#bLire').onclick = lire; $('#vLire').onclick = lire;
$('#bSuiv').onclick = $('#vSuiv').onclick = () => aller(etat.i + 1);
$('#bPrec').onclick = () => aller(etat.i - 1);
$('#bZero').onclick = () => { etat.lecture = false; aller(0, false); majLecture(); };
$('#bLent').onclick = () => { etat.lent = !etat.lent; $('#bLent').classList.toggle('on', etat.lent); };
$('#bTherm').onclick = () => { etat.therm = !etat.therm; $('#bTherm').classList.toggle('on', etat.therm); $('#legende').style.display = etat.therm ? '' : 'none'; };
$('#bCoupe').onclick = () => { etat.coupe = !etat.coupe; $('#bCoupe').classList.toggle('on', etat.coupe); majCoupe(etat.coupe); };
const basculerVoix = () => {
  voix.on = !voix.on; $('#vVoix').classList.toggle('on', voix.on); $('#vVoix').textContent = voix.on ? '🔊' : '🔇';
  $('#bVoix').classList.toggle('on', voix.on); $('#bVoix').textContent = voix.on ? '🔊 Voix activée' : '🔇 Voix coupée';
  if (!voix.on) arreterVoix(); else if (etat.lecture) parler(ETAPES[etat.i].dit);
};
$('#vVoix').onclick = basculerVoix; $('#bVoix').onclick = basculerVoix;
$('#bCentre').onclick = () => cadrer(etat.i);
$('#liste').innerHTML = ETAPES.map((e, n) => `<li data-n="${n}">${n + 1}. ${e.t}</li>`).join('');
$('#liste').onclick = e => { const li = e.target.closest('li'); if (li) aller(+li.dataset.n); };
document.querySelectorAll('#onglets button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#onglets button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === b.dataset.p));
});
$('#tPieces').innerHTML = '<tr><th>Pièce</th><th>Rôle</th></tr>' + Object.entries(PIECES).map(([id, p]) => `<tr class="lig" data-id="${id}"><td><b>${p[0]}</b></td><td>${p[1]}</td></tr>`).join('');
$('#tPieces').onclick = e => { const tr = e.target.closest('tr.lig'); if (tr) choisir(tr.dataset.id); };
$('#pCours').innerHTML = COURS_HTML;
$('#pErreurs').innerHTML = '<table><tr><th>Erreur</th><th>Conséquence</th><th>Bonne pratique</th></tr>' + ERREURS.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') + '</table>';
(function () {
  const z = $('#pQuiz'); let bon = 0, fait = 0;
  z.innerHTML = '<p id="score" class="msg">Répondez aux ' + QUIZ.length + ' questions.</p>' + QUIZ.map((q, i) => `<div class="q" data-i="${i}"><p>${i + 1}. ${q.q}</p>${q.r.map((r, j) => `<button data-j="${j}">${r}</button>`).join('')}<div class="exp">${q.e}</div></div>`).join('');
  z.querySelectorAll('.q').forEach(d => d.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (d.dataset.fait) return; d.dataset.fait = 1; fait++;
    const q = QUIZ[+d.dataset.i], j = +b.dataset.j;
    if (j === q.ok) bon++; else b.classList.add('ko');
    d.querySelectorAll('button')[q.ok].classList.add('ok'); d.querySelector('.exp').style.display = 'block';
    $('#score').textContent = 'Score : ' + bon + ' / ' + fait + (fait === QUIZ.length ? ' — terminé' + (bon >= QUIZ.length * 0.8 ? ', très bien !' : ', revoyez le cours.') : '');
  }));
})();

// =====================================================================
// BOUCLE
// =====================================================================
function appliquer(dt, tAbs) {
  poser(etat.i, etat.t);
  teinter('acierRoul', S.Ti, etat.therm); teinter('acierRoulExt', S.To, etat.therm);
  teinter('bille', (S.Ti + S.To) / 2, etat.therm); teinter('cage', (S.Ti + S.To) / 2, etat.therm);
  teinter('arbre', S.Ts, etat.therm);
  // flux magnétique et courants induits
  const a = S.chauffe;
  fluxMat.opacity = a * 0.9; indMat.opacity = a * 0.95; flux.visible = a > 0.01 || S.demag > 0.01;
  if (S.demag > 0) { fluxMat.opacity = S.demag * 0.7 * (0.5 + 0.5 * Math.sin(tAbs * 30)); indMat.opacity = 0; }
  fluxP.forEach((m, n) => m.position.copy(cheminFlux(n / fluxP.length + tAbs * 0.35)));
  indP.forEach((m, n) => { const an = n / indP.length * Math.PI * 2 + tAbs * 3; m.position.set(XH + (n % 2 ? 0.8 : -0.8), YH + 4.6 * Math.cos(an), 4.6 * Math.sin(an)); });
  // flèches de dilatation : longueur ∝ dilatation, couleur = température
  if (dilat.visible) { const k = cl((S.Ti - 20) / 90); dilat.children.forEach(f => { f.scale.setScalar(0.35 + k * 0.9); f.position.set(1.6, 0, 0); f.userData.mat.color.copy(couleurT(S.Ti)); f.translateY(4.1); }); }
  if (fRot.visible) fRot.userData.mat.opacity = 0.9;
  majCable(); majEcran();
}
function taille() {
  const w = vue.clientWidth, h = vue.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(taille).observe(vue); taille();
initVoix(); aller(0, false); majLecture();
Object.assign(cam, { az: cible.az, el: cible.el, d: cible.d }); cam.c.copy(cible.c);
let tPrec = performance.now(), tAff = 0, tAbs = 0;
function boucle(tm) {
  const dt = Math.min(0.05, (tm - tPrec) / 1000); tPrec = tm; tAbs += dt;
  if (etat.lecture) {
    if (etat.t < 1) etat.t = Math.min(1, etat.t + dt * (etat.lent ? 0.5 : 1) / ETAPES[etat.i].d);
    else if (!(voix.on && voix.parle && performance.now() < voix.limite)) {
      if (etat.i < NE - 1) aller(etat.i + 1); else { etat.lecture = false; majLecture(); }
    }
  }
  appliquer(dt, tAbs); majSurbrillance(dt); majCam(dt);
  renderer.render(scene, camera);
  if (!(voix.on && voix.parle && (voix.natif || voix.aDemarre))) { const n = phrasesDe(ETAPES[etat.i].dit).length; sousTitre(Math.floor(Math.min(0.999, etat.t) * n)); }
  if (tm - tAff > 120) { majMesures(); majCourbe(); tAff = tm; }
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);
window.__etat = etat;
window.__aller = (i, t) => { aller(i, false); etat.t = t; Object.assign(cam, { az: cible.az, el: cible.el, d: cible.d }); cam.c.copy(cible.c); };
window.__pique = (x, y) => { toucher(x, y); return choisie; };
