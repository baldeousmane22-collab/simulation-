// Réducteur SEW-Eurodrive X3KS230 — renvoi d'angle 3 trains (couple conique + 2 trains hélicoïdaux), arbre de sortie plein.
// Unité de la scène : 1 = 100 mm. Arbres 2, 3, 4 parallèles à Z ; arbre d'entrée parallèle à X. Plan de joint : y = 0.
import * as T from "../../hydraulique/vendor/three.min.js";
import { PIECES, PLAQUE, COURS_HTML, PANNES_HTML, QUIZ, DENTS, DEMONTAGE } from './donnees.js';

const $ = s => document.querySelector(s);
const canvas = $('#c3d'), vue = $('#vue');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.radius = 4;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = T.SRGBColorSpace;

const scene = new T.Scene();
// fond : atelier dans la pénombre (dégradé vertical)
{
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#3a4450'); g.addColorStop(0.55, '#20262d'); g.addColorStop(1, '#14181c');
  c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; scene.background = t;
}
scene.fog = new T.Fog(0x1c2229, 120, 260);
const camera = new T.PerspectiveCamera(38, 1, 0.5, 500);

const TAU = Math.PI * 2, TAU0 = TAU;
// ---------- environnement (reflets du métal) ----------
(function () {
  const s = new T.Scene();
  const g = new T.SphereGeometry(60, 32, 16), col = [], p = g.attributes.position;
  const a = new T.Color(0xe9eef4), b = new T.Color(0x2b3036), c = new T.Color();
  for (let i = 0; i < p.count; i++) { c.copy(b).lerp(a, Math.min(1, Math.max(0, p.getY(i) / 60 * 0.5 + 0.5))); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const blanc = new T.MeshBasicMaterial({ color: 0xffffff });
  [[20, 30, 20, 26, 2, 26], [-35, 12, 10, 2, 22, 30], [10, 8, -40, 40, 16, 2], [-10, 40, -10, 6, 1, 50], [30, 40, -10, 6, 1, 50], [45, 6, 25, 2, 10, 20]].forEach(v => {
    const m = new T.Mesh(new T.BoxGeometry(v[3], v[4], v[5]), blanc); m.position.set(v[0], v[1], v[2]); s.add(m);
  });
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(s, 0.03).texture;
  pm.dispose();
})();
scene.add(new T.HemisphereLight(0xdfe8f2, 0x30343a, 0.55));
const soleil = new T.DirectionalLight(0xffffff, 1.7);
soleil.position.set(14, 34, 22); soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 120 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.05;
soleil.target.position.set(3, -3, 0);
scene.add(soleil, soleil.target);
// lumière d'appoint (côté opposé, froide) et contre-jour (liseré sur les arêtes)
const appoint = new T.DirectionalLight(0xbcd2ff, 0.55); appoint.position.set(-26, 14, 30); scene.add(appoint);
const contre = new T.DirectionalLight(0xffe2b8, 0.7); contre.position.set(-10, 22, -34); scene.add(contre);

// ---------- textures procédurales (aucun fichier externe) ----------
function texBruit(n, f) {           // f(c, n) dessine sur un canvas n×n ; renvoie une texture répétée
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'); f(c, n);
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
let graine = 7; const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
// fonte peinte : grain de fonderie + peinture
const TX_FONTE = texBruit(256, (c, n) => {
  c.fillStyle = '#808080'; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 9000; i++) { const v = 90 + alea() * 80 | 0, r = 0.6 + alea() * 2.2; c.fillStyle = `rgba(${v},${v},${v},0.35)`; c.beginPath(); c.arc(alea() * n, alea() * n, r, 0, TAU0); c.fill(); }
});
TX_FONTE.repeat.set(3, 3);
// acier usiné : stries de tournage / rectification
const TX_USINE = texBruit(256, (c, n) => {
  c.fillStyle = '#6a6a6a'; c.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y++) { const v = 85 + alea() * 70 | 0; c.fillStyle = `rgba(${v},${v},${v},0.55)`; c.fillRect(0, y, n, 1); }
});
// rugosité de peinture légèrement irrégulière (traces, usure)
const TX_RUG = texBruit(256, (c, n) => {
  c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { const v = 110 + alea() * 120 | 0; c.fillStyle = `rgba(${v},${v},${v},0.18)`; c.beginPath(); c.ellipse(alea() * n, alea() * n, 4 + alea() * 26, 2 + alea() * 10, alea() * 3, 0, TAU0); c.fill(); }
});
TX_RUG.repeat.set(2, 2);

// ---------- matériaux ----------
const BASE = {
  peint: { color: 0x1580c4, metalness: 0.12, roughness: 0.5 },       // bleu SEW (comme sur la photo du réducteur)
  peintSombre: { color: 0x126ca6, metalness: 0.12, roughness: 0.55 },
  acier: { color: 0xc3c8ce, metalness: 0.95, roughness: 0.25 },
  denture: { color: 0xaeb4ba, metalness: 0.92, roughness: 0.3 },
  rectif: { color: 0x9aa1a8, metalness: 0.95, roughness: 0.22 },
  brut: { color: 0x6f757b, metalness: 0.75, roughness: 0.5 },
  sombre: { color: 0x3c4046, metalness: 0.85, roughness: 0.45 },
  bronze: { color: 0x8a6a3a, metalness: 0.9, roughness: 0.35 },
  roul: { color: 0x9da3a9, metalness: 0.95, roughness: 0.2 },
  caoutchouc: { color: 0x17181a, metalness: 0, roughness: 0.85 },
  moteur: { color: 0x5f666c, metalness: 0.35, roughness: 0.6 },
  chassis: { color: 0x7b4a36, metalness: 0.1, roughness: 0.72 },     // châssis mécano-soudé, peinture primaire brun-rouge
  tole: { color: 0x1a86c9, metalness: 0.2, roughness: 0.45 },
  verre: { color: 0xdfe9ee, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.16 },
  inox: { color: 0xc7ccd0, metalness: 0.85, roughness: 0.35 }
};
const matsPiece = {}, cache = {}, matsCarter = [];
function M(id, cle) {
  const k = id + ':' + cle;
  if (!cache[k]) {
    const PEINT = ['peint', 'peintSombre', 'tole', 'chassis', 'moteur'], USINE = ['acier', 'roul', 'inox'];
    const m = cle === 'denture' || cle === 'rectif'
      ? new T.MeshPhysicalMaterial({ ...BASE[cle], clearcoat: 0.7, clearcoatRoughness: 0.18 })     // film d'huile sur les dentures
      : new T.MeshStandardMaterial(BASE[cle]);
    if (PEINT.includes(cle)) { m.bumpMap = TX_FONTE; m.bumpScale = cle === 'tole' ? 0.4 : 1.6; m.roughnessMap = TX_RUG; }
    if (USINE.includes(cle)) { m.roughnessMap = TX_USINE; m.bumpMap = TX_USINE; m.bumpScale = 0.25; }
    m.side = T.DoubleSide; m.userData.op = m.opacity; m.userData.tr = m.transparent;
    (matsPiece[id] = matsPiece[id] || []).push(m);
    if (['carterInf', 'carterSup', 'couvercles', 'visite'].includes(id) || k === 'ventilateur:tole' || k === 'ventilateur:sombre') matsCarter.push(m);
    cache[k] = m;
  }
  return cache[k];
}
const matHuile = new T.MeshPhysicalMaterial({ color: 0xc98d22, emissive: 0x2a1600, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, side: T.DoubleSide, depthWrite: false });   // CLP HC 320 synthétique
matsPiece.huile = [matHuile];

const { z1, z2, z3, z4, z5, z6 } = DENTS;
const I_TOT = (z2 / z1) * (z4 / z3) * (z6 / z5);
// modules (scène) et rayons primitifs
const MB = 0.14, M2 = 0.14, M3 = 0.16;
const R1 = MB * z1 / 2, R2 = MB * z2 / 2, R3 = M2 * z3 / 2, R4 = M2 * z4 / 2, R5 = M3 * z5 / 2, R6 = M3 * z6 / 2;
const X2 = 0, X3 = R3 + R4, X4 = X3 + R5 + R6;           // entraxes
const ZA = 2.6;                                          // sommet des cônes = axe de l'arbre d'entrée
const XG = -3.25, XD = 19.4, XS = 6.6, ZAV = 4.15, ZAR = -2.85, YB = -7.0, YA = 3.9, YBB = 6.9, EP = 0.25;
const Y_HUILE = -4.9, Y_MIN = -5.55;            // niveau MAX (repère) et MIN du voyant

// ---------- géométrie des engrenages ----------
// Contour d'une denture : liste [angle, h] (h = hauteur par rapport au cercle primitif, en modules)
function contour(z) {
  const p = TAU / z, pts = [];
  const prof = [[-0.36, -1.25], [-0.31, -0.85], [-0.275, -0.4], [-0.25, 0], [-0.215, 0.45], [-0.17, 0.85], [-0.13, 1]];
  for (let k = 0; k < z; k++) {
    const c = k * p;
    prof.forEach(([a, h]) => pts.push([c + a * p, h]));
    for (let j = prof.length - 1; j >= 0; j--) pts.push([c - prof[j][0] * p, prof[j][1]]);
    pts.push([c + 0.5 * p, -1.25]);
  }
  return pts;
}
// Construit une roue dentée. map(θ, r, t) -> [x, y, z] ; t ∈ [0,1] le long de la largeur.
function roueGeo(z, m, rp, rIn, map, nT) {
  const pts = contour(z).map(([a, h]) => [a, rp + h * m]);
  const nIn = Math.max(24, Math.min(96, z * 2)), trou = [];
  for (let i = 0; i < nIn; i++) trou.push([-i / nIn * TAU, rIn]);
  const pos = [];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const quadStrip = (ring, closed) => {
    for (let s = 0; s < nT; s++) {
      const t0 = s / nT, t1 = (s + 1) / nT;
      for (let i = 0; i < ring.length; i++) {
        const A = ring[i], B = ring[(i + 1) % ring.length];
        const a0 = map(A[0], A[1], t0, closed), b0 = map(B[0], B[1], t0, closed), a1 = map(A[0], A[1], t1, closed), b1 = map(B[0], B[1], t1, closed);
        tri(a0, b0, b1); tri(a0, b1, a1);
      }
    }
  };
  quadStrip(pts, false); quadStrip(trou, true);
  // faces planes (triangulation du profil 2D avec le trou central)
  const v2 = pts.map(([a, r]) => new T.Vector2(r * Math.cos(a), r * Math.sin(a)));
  const h2 = trou.map(([a, r]) => new T.Vector2(r * Math.cos(a), r * Math.sin(a)));
  const faces = T.ShapeUtils.triangulateShape(v2, [h2]);
  const tous = pts.concat(trou);
  for (const t of [0, 1]) faces.forEach(f => tri(...f.map(i => map(tous[i][0], tous[i][1], t, i >= pts.length))));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// roue cylindrique hélicoïdale : largeur b, angle d'hélice beta (signé), centrée sur z = 0
function cylindrique(z, m, b, beta, rIn) {
  const rp = m * z / 2, tw = b * Math.tan(beta) / rp;
  return roueGeo(z, m, rp, rIn, (a, r, t) => { const aa = a + tw * (t - 0.5); return [r * Math.cos(aa), r * Math.sin(aa), b * (t - 0.5)]; }, 5);
}
// roue conique droite : grande extrémité (cercle primitif rp) en z = 0, sommet du cône en z = +aAx ; b = largeur de denture
function conique(z, m, aAx, b, rIn) {
  const rp = m * z / 2, L = Math.hypot(rp, aAx), k0 = 1 - b / L;
  return roueGeo(z, m, rp, rIn, (a, r, t, trou) => {
    const k = 1 - (1 - k0) * t, c = Math.cos(a), s = Math.sin(a);
    if (trou) return [rIn * c, rIn * s, aAx + k * (-aAx - 1.25 * m * rp / L)];
    const h = r - rp;
    return [k * (rp * c + h * aAx / L * c), k * (rp * s + h * aAx / L * s), aAx + k * (-aAx + h * rp / L)];
  }, 1);
}

// ---------- outils de construction ----------
const groupes = [], cliquables = [];
function piece(id, parent, ex, ancre, o = {}) {
  const g = new T.Group(); g.userData.id = id; parent.add(g);
  if (o.pos) g.position.set(...o.pos);
  groupes.push({ g, id, base: g.position.clone(), ex: new T.Vector3(...ex), ancre: new T.Vector3(...ancre), rep: o.rep !== false });
  return g;
}
function maille(g, geo, mat, x = 0, y = 0, z = 0, ombre = true) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = ombre;
  g.add(m); cliquables.push(m); return m;
}
const boite = (g, mat, x0, x1, y0, y1, z0, z1) => maille(g, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
function cylZ(r, l, seg = 40, r2) { const g = new T.CylinderGeometry(r2 ?? r, r, l, seg); g.rotateX(Math.PI / 2); return g; }   // r en z-l/2, r2 en z+l/2
function cylX(r, l, seg = 40) { const g = new T.CylinderGeometry(r, r, l, seg); g.rotateZ(Math.PI / 2); return g; }
function vis(g, mat, n, rc, rv, x, y, z, axe, h = 0.12) {   // couronne de n têtes de vis hexagonales
  const geo = new T.CylinderGeometry(rv, rv, h, 6);
  if (axe === 'z') geo.rotateX(Math.PI / 2); else geo.rotateZ(Math.PI / 2);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * TAU;
    if (axe === 'z') maille(g, geo, mat, x + rc * Math.cos(a), y + rc * Math.sin(a), z, false);
    else maille(g, geo, mat, x, y + rc * Math.sin(a), z + rc * Math.cos(a), false);
  }
}
const racine = new T.Group(); scene.add(racine);

// ---------- arbre 1 : entrée (axe X, y = 0, z = ZA) ----------
// cadre « axe » : son z local = +X monde ; la rotation de l'arbre se fait autour de ce z local.
function cadreX(parent) { const a = new T.Group(); a.rotation.y = Math.PI / 2; parent.add(a); const s = new T.Group(); a.add(s); return s; }
const gA1 = piece('arbre1', racine, [-3.5, 0, 0], [-2.0, 1.4, ZA], { pos: [0, 0, ZA] });
const spin1 = cadreX(gA1);
{
  const pig = maille(spin1, conique(z1, MB, R2, 0.7, 0.42), M('arbre1', 'rectif'), 0, 0, -R2);
  maille(spin1, cylZ(0.45, 5.4), M('arbre1', 'acier'), 0, 0, -R2 - 2.7);
  maille(spin1, cylZ(0.62, 0.5), M('arbre1', 'acier'), 0, 0, -R2 - 0.25);
  const gR = piece('roulements', spin1, [0, 0, 0], [0, 0, 0], { rep: false });
  [-3.0, -3.9].forEach(z => { maille(gR, cylZ(0.95, 0.45), M('roulements', 'roul'), 0, 0, z); maille(gR, cylZ(0.7, 0.47), M('roulements', 'sombre'), 0, 0, z); });
  pig.userData.pignon = true;
}
// arbre d'entrée vers l'accouplement (prolongé)
maille(spin1, cylZ(0.42, 2.4), M('arbre1', 'acier'), 0, 0, -6.6);

// ---------- ventilateur + capot ----------
const gVent = piece('ventilateur', racine, [-4.5, 0, 0], [-4.8, 2.7, ZA], { pos: [0, 0, ZA] });
const spinV = cadreX(gVent), palesCassables = [];
{
  // hélice de grand diamètre calée sur l'arbre d'entrée (8 pales vrillées)
  const mv = new T.MeshStandardMaterial({ color: 0xb9bec3, metalness: 0.8, roughness: 0.35, side: T.DoubleSide });
  (matsPiece.ventilateur = matsPiece.ventilateur || []).push(mv);
  maille(spinV, cylZ(0.85, 0.6), mv, 0, 0, -5.15);
  for (let i = 0; i < 8; i++) {
    const p = new T.BoxGeometry(2.3, 0.06, 0.75); p.translate(1.85, 0, 0); p.rotateX(0.45); p.rotateZ(i / 8 * TAU);
    const pale = maille(spinV, p, mv, 0, 0, -5.15);
    if (i % 2 === 1 || i === 2) palesCassables.push(pale);     // pales arrachées quand on provoque la panne « ventilateur cassé »
  }
  const rep = new T.Mesh(new T.BoxGeometry(0.5, 0.07, 0.78), new T.MeshBasicMaterial({ color: 0xe0a040 }));   // repère sur une pale : on voit la rotation
  rep.position.set(2.7, 0, 0); rep.rotation.x = 0.45; const hr = new T.Group(); hr.position.z = -5.15; hr.add(rep); spinV.add(hr);
}
const gCapot = new T.Group(); gVent.add(gCapot);
{
  // capot en tôle presque aussi haut que le réducteur, fixé sur la face d'entrée du carter
  const mt = M('ventilateur', 'tole'), grille = M('ventilateur', 'sombre');
  const x0 = -5.75, x1 = XG - 0.05, y0 = -6.1, y1 = 5.6, zr = -3.55 - ZA, zv = 6.0 - ZA, ep = 0.1;   // repère local du groupe (z = 0 sur l'axe d'entrée)
  boite(gCapot, mt, x0, x1, y1 - ep, y1, zr, zv); boite(gCapot, mt, x0, x1, y0, y0 + ep, zr, zv);
  boite(gCapot, mt, x0, x1, y0, y1, zr, zr + ep); boite(gCapot, mt, x0, x1, y0, y1, zv - ep, zv);
  // face avant : cadre + grille ajourée (on voit l'hélice tourner)
  boite(gCapot, mt, x0, x0 + ep, y0, y1, zr, zr + 0.5); boite(gCapot, mt, x0, x0 + ep, y0, y1, zv - 0.5, zv);
  boite(gCapot, mt, x0, x0 + ep, y1 - 0.5, y1, zr, zv); boite(gCapot, mt, x0, x0 + ep, y0, y0 + 0.5, zr, zv);
  for (let y = y0 + 0.9; y < y1 - 0.5; y += 0.55) boite(gCapot, grille, x0 - 0.02, x0 + 0.04, y - 0.035, y + 0.035, zr + 0.5, zv - 0.5);
  for (let z = zr + 0.9; z < zv - 0.5; z += 0.55) boite(gCapot, grille, x0 - 0.04, x0 + 0.02, y0 + 0.5, y1 - 0.5, z - 0.035, z + 0.035);
  const t = new T.TorusGeometry(1.0, 0.08, 8, 40); t.rotateY(Math.PI / 2); maille(gCapot, t, grille, x0, 0, 0, false);   // passage de l'arbre
  // vis de fixation du capot
  [[y0 + 0.25, zr + 0.25], [y0 + 0.25, zv - 0.25], [y1 - 0.25, zr + 0.25], [y1 - 0.25, zv - 0.25]].forEach(([y, z]) => maille(gCapot, cylX(0.12, 0.12, 6), grille, x0 - 0.05, y, z, false));
}

// ---------- accouplement d'entrée ----------
const gAccE = piece('accEntree', racine, [-6.5, 0, 0], [-6.6, 1.9, ZA], { pos: [0, 0, ZA] });
const spinAE = cadreX(gAccE);
{
  const m1 = M('accEntree', 'brut'), mc = M('accEntree', 'caoutchouc');
  maille(spinAE, cylZ(1.25, 0.55), m1, 0, 0, -6.25); maille(spinAE, cylZ(1.25, 0.55), m1, 0, 0, -7.0);
  maille(spinAE, cylZ(0.75, 0.9), m1, 0, 0, -5.8);  maille(spinAE, cylZ(0.75, 0.9), m1, 0, 0, -7.45);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; maille(spinAE, cylZ(0.17, 0.28), mc, Math.cos(a) * 0.95, Math.sin(a) * 0.95, -6.63, false); }
}

// ---------- moteur ----------
const gMot = piece('moteur', racine, [-9, 0, 0], [-10.8, 2.9, ZA]);
{
  const mm = M('moteur', 'moteur'), ms = M('moteur', 'sombre');
  maille(gMot, cylX(2.2, 6.2, 56), mm, -11.1, 0, ZA);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; if (Math.abs(Math.sin(a) + 1) < 0.25) continue; maille(gMot, new T.BoxGeometry(6.0, 0.09, 0.32), mm, -11.1, Math.sin(a) * 2.3, ZA + Math.cos(a) * 2.3).rotation.x = -a; }
  maille(gMot, cylX(2.05, 0.45), mm, -7.85, 0, ZA);
  maille(gMot, cylX(0.6, 0.6), ms, -7.5, 0, ZA);
  maille(gMot, cylX(2.25, 1.0), M('moteur', 'tole'), -14.7, 0, ZA);
  boite(gMot, mm, -12.6, -10.4, 2.05, 3.05, ZA - 0.9, ZA + 0.9);             // boîte à bornes
  boite(gMot, ms, -12.4, -10.6, 3.05, 3.15, ZA - 0.75, ZA + 0.75);
  boite(gMot, mm, -13.6, -8.5, -2.5, -1.7, ZA - 2.0, ZA + 2.0);              // pattes
  maille(gMot, cylX(0.42, 0.35), M('moteur', 'acier'), -7.25, 0, ZA);
}

// ---------- arbres 2, 3, 4 (axes Z) ----------
function arbreZ(id, x, ex, ancre) { const g = piece(id, racine, ex, ancre, { pos: [x, 0, 0] }); const s = new T.Group(); g.add(s); return [g, s]; }
const [gA2, spin2] = arbreZ('arbre2', X2, [0, 7.5, 3.5], [X2, 2.6, 1.8]);
{
  const md = M('arbre2', 'denture'), ma = M('arbre2', 'acier');
  maille(spin2, conique(z2, MB, R1, 0.7, 1.45), md, 0, 0, ZA - R1).rotation.z = Math.PI + Math.PI / z2;
  maille(spin2, cylZ(1.75, 0.28, 64), M('arbre2', 'brut'), 0, 0, ZA - R1 - 0.12);
  maille(spin2, cylZ(0.95, 0.75, 40), M('arbre2', 'brut'), 0, 0, ZA - R1 - 0.4);
  maille(spin2, cylindrique(z3, M2, 1.1, 0.21, 0.3), md, 0, 0, 0.55);
  maille(spin2, cylZ(0.55, 7.3), ma, 0, 0, 0.6);
}
const [gA3, spin3] = arbreZ('arbre3', X3, [0, 10.5, 0.5], [X3, 3.5, 0.55]);
{
  const md = M('arbre3', 'denture'), ma = M('arbre3', 'acier');
  maille(spin3, cylindrique(z4, M2, 1.0, -0.21, 2.55), md, 0, 0, 0.55).rotation.z = Math.PI + Math.PI / z4;
  maille(spin3, cylZ(2.6, 0.35, 64), M('arbre3', 'brut'), 0, 0, 0.55);
  maille(spin3, cylZ(1.05, 1.0), M('arbre3', 'brut'), 0, 0, 0.55);
  maille(spin3, cylindrique(z5, M3, 1.6, -0.2, 0.3), md, 0, 0, -1.15);
  maille(spin3, cylZ(0.7, 7.3), ma, 0, 0, 0.6);
}
const [gA4, spin4] = arbreZ('arbre4', X4, [0, 9.0, -4.5], [3.5, 6.6, -1.1]);
{
  const md = M('arbre4', 'denture'), ma = M('arbre4', 'acier'), mb = M('arbre4', 'brut');
  maille(spin4, cylindrique(z6, M3, 1.55, 0.2, 5.4), md, 0, 0, -1.15).rotation.z = Math.PI + Math.PI / z6;
  maille(spin4, cylZ(5.45, 0.4, 96), mb, 0, 0, -1.15);
  maille(spin4, cylZ(1.75, 1.6, 48), mb, 0, 0, -1.15);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; maille(spin4, cylZ(0.75, 0.42, 32), M('arbre4', 'sombre'), Math.cos(a) * 3.6, Math.sin(a) * 3.6, -1.15, false); }
  maille(spin4, cylZ(1.1, 7.2), ma, 0, 0, 0.6);
  maille(spin4, cylZ(0.95, 3.6), ma, 0, 0, -4.8);
  boite(spin4, M('arbre4', 'sombre'), -0.12, 0.12, 0.88, 1.0, -6.4, -3.6);    // clavette
}
// roulements des arbres 2, 3, 4 (dans les parois)
[[spin2, 0.55], [spin3, 0.7], [spin4, 1.1]].forEach(([s, r]) => {
  const g = piece('roulements', s, [0, 0, 0], [0, 0, 0], { rep: false });
  [ZAR + 0.05, ZAV - 0.05].forEach(z => { maille(g, cylZ(r * 1.85, 0.5, 40), M('roulements', 'roul'), 0, 0, z); maille(g, cylZ(r * 1.35, 0.52, 40), M('roulements', 'sombre'), 0, 0, z); });
});

// ---------- accouplement de sortie ----------
const gAccS = piece('accSortie', racine, [0, 0, -5], [X4 + 2.6, 2.0, -5.0], { pos: [X4, 0, 0] });
const spinAS = new T.Group(); gAccS.add(spinAS);
{
  const m1 = M('accSortie', 'brut'), mv = M('accSortie', 'sombre');
  maille(spinAS, cylZ(1.55, 1.1, 48), m1, 0, 0, -4.35);
  maille(spinAS, cylZ(2.35, 0.4, 64), m1, 0, 0, -5.05);
  maille(spinAS, cylZ(2.35, 0.4, 64), m1, 0, 0, -5.5);
  maille(spinAS, cylZ(1.55, 1.1, 48), m1, 0, 0, -6.25);
  maille(spinAS, cylZ(1.0, 3.0), M('accSortie', 'acier'), 0, 0, -8.2);
  vis(spinAS, mv, 10, 1.95, 0.14, 0, 0, -4.78, 'z', 0.15);
  vis(spinAS, mv, 10, 1.95, 0.14, 0, 0, -5.77, 'z', 0.15);
}

// ---------- carter ----------
const gInf = piece('carterInf', racine, [0, -1.2, 0], [13.5, -3.2, ZAV + 0.6]);
const gSup = piece('carterSup', racine, [0, 15, 0], [14.5, 5.8, ZAV + 0.5]);
const BOSS = [[X2, 1.45], [X3, 1.6], [X4, 2.2]];         // bossages de paliers (x, rayon)
function parois(g, mat, y0, y1, profil, ext) {
  // profil : liste de tronçons [x0, x1, yHaut] (ou yBas pour le carter inférieur)
  profil.forEach(([x0, x1, yh]) => {
    const ya = Math.min(y0, yh), yb = Math.max(y1, yh);
    boite(g, mat, x0, x1, ya, yb, ZAR - EP, ZAR);               // paroi arrière
    boite(g, mat, x0, x1, ya, yb, ZAV, ZAV + EP);               // paroi avant
    const yf = yh === ya ? ya : yb;                             // fond / dessus
    boite(g, mat, x0, x1, yf - (yh === ya ? 0 : EP), yf + (yh === ya ? EP : 0), ZAR - EP, ZAV + EP);
    // ailettes horizontales, interrompues par les bossages
    for (let y = Math.min(ya, yb) + 0.45; y < Math.max(ya, yb) - 0.3; y += 0.5) {
      const coupes = BOSS.filter(([bx, br]) => Math.abs(y) < br + 0.15).map(([bx, br]) => [bx - br - 0.15, bx + br + 0.15]).sort((a, b) => a[0] - b[0]);
      let xa = x0 + 0.15;
      const segs = [];
      coupes.forEach(([ca, cb]) => { if (cb > xa && ca < x1) { if (ca > xa) segs.push([xa, Math.min(ca, x1 - 0.15)]); xa = Math.max(xa, cb); } });
      if (xa < x1 - 0.15) segs.push([xa, x1 - 0.15]);
      segs.forEach(([a, b]) => { if (b - a > 0.3) { boite(g, mat, a, b, y - 0.05, y + 0.05, ZAR - EP - 0.32, ZAR - EP); boite(g, mat, a, b, y - 0.05, y + 0.05, ZAV + EP, ZAV + EP + 0.32); } });
    }
  });
  // parois d'extrémité
  const hG = profil[0][2], hD = profil[profil.length - 1][2];
  boite(g, mat, XG, XG + EP, Math.min(y0, hG), Math.max(y1, hG), ZAR - EP, ZAV + EP);
  boite(g, mat, XD - EP, XD, Math.min(y0, hD), Math.max(y1, hD), ZAR - EP, ZAV + EP);
  // bride du plan de joint (surépaisseur extérieure)
  const yj0 = y0 === 0 ? 0 : -0.4, yj1 = y0 === 0 ? 0.4 : 0;
  boite(g, mat, XG - 0.3, XD + 0.3, yj0, yj1, ZAR - EP - 0.45, ZAR - EP);
  boite(g, mat, XG - 0.3, XD + 0.3, yj0, yj1, ZAV + EP, ZAV + EP + 0.45);
  boite(g, mat, XG - 0.3, XG, yj0, yj1, ZAR - EP - 0.45, ZAV + EP + 0.45);
  boite(g, mat, XD, XD + 0.3, yj0, yj1, ZAR - EP - 0.45, ZAV + EP + 0.45);
  // demi-bossages de paliers
  BOSS.forEach(([bx, br]) => {
    [[ZAR - EP - 0.25, 0.5], [ZAV + EP + 0.25, 0.5]].forEach(([z, l]) => {
      const c = new T.CylinderGeometry(br, br, l, 48, 1, false, y0 === 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI); c.rotateX(Math.PI / 2);
      maille(g, c, mat, bx, 0, z);
    });
  });
}
{
  const mi = M('carterInf', 'peint');
  parois(gInf, mi, -0.001, 0, [[XG, XS, YB], [XS, XD, YB]]);
  // pattes de fixation
  const mp = M('carterInf', 'peintSombre');
  [[-2.8, 1.2], [5.0, 8.0], [15.8, 19.0]].forEach(([a, b]) => {
    boite(gInf, mp, a, b, YB, YB + 0.7, ZAR - EP - 1.1, ZAR - EP);
    boite(gInf, mp, a, b, YB, YB + 0.7, ZAV + EP, ZAV + EP + 1.1);
    [[ZAR - EP - 0.55], [ZAV + EP + 0.55]].forEach(([z]) => { maille(gInf, new T.CylinderGeometry(0.28, 0.28, 0.3, 6), M('carterInf', 'sombre'), (a + b) / 2, YB + 0.85, z); maille(gInf, new T.CylinderGeometry(0.16, 0.16, 0.45, 12), M('carterInf', 'acier'), (a + b) / 2, YB + 1.05, z); });
  });
  // vis du plan de joint
  const mv = M('carterInf', 'sombre');
  for (let x = XG + 0.5; x < XD; x += 1.55) {
    if (BOSS.some(([bx, br]) => Math.abs(x - bx) < br + 0.25)) continue;
    [ZAR - EP - 0.22, ZAV + EP + 0.22].forEach(z => maille(gInf, new T.CylinderGeometry(0.15, 0.15, 0.25, 6), mv, x, 0.52, z, false));
  }
  // bossage de l'arbre d'entrée (paroi gauche)
  maille(gInf, cylX(1.35, 1.2, 48), mi, XG - 0.6, 0, ZA);
}
{
  const ms = M('carterSup', 'peint');
  parois(gSup, ms, 0, 0.001, [[XG, XD, YBB]]);     // carter supérieur plat : même hauteur sur toute la longueur (comme le réducteur réel)
  // anneaux de levage
  const mo = M('carterSup', 'peintSombre');
  [[XG + 1.2, YBB], [XD - 1.5, YBB]].forEach(([x, y]) => { const t = new T.TorusGeometry(0.55, 0.16, 10, 24); maille(gSup, t, mo, x, y + 0.6, (ZAR + ZAV) / 2); });
}
// trappe de visite + reniflard
const gVis = piece('visite', racine, [0, 18.5, 0], [12.3, YBB + 0.9, 0.3]);
{
  const mt = M('visite', 'tole'), ms = M('visite', 'sombre');
  boite(gVis, mt, 9.6, 15.2, YBB, YBB + 0.18, -1.6, 2.9);
  for (let i = 0; i < 12; i++) { const t = i / 12, x = t < 0.5 ? 9.9 + t * 2 * 5.0 : 9.9 + (t - 0.5) * 2 * 5.0; maille(gVis, new T.CylinderGeometry(0.13, 0.13, 0.12, 6), ms, x, YBB + 0.24, t < 0.5 ? -1.35 : 2.65, false); }
  maille(gVis, new T.CylinderGeometry(0.22, 0.22, 0.5, 16), M('visite', 'acier'), 13.8, YBB + 0.43, 0.6);
  maille(gVis, new T.CylinderGeometry(0.45, 0.32, 0.55, 16), ms, 13.8, YBB + 0.95, 0.6);
}
// couvercles de paliers (deux faces)
const COUV = [[X2, 1.25, 10], [X3, 1.4, 10], [X4, 1.95, 12]];
[[ZAV, 1, [0, 0, 3.2]], [ZAR, -1, [0, 0, -3.2]]].forEach(([zp, sg, ex]) => {
  const g = piece('couvercles', racine, ex, sg > 0 ? [X3, 1.6, ZAV + 1.3] : [X2, 1.6, ZAR - 1.3], { rep: sg > 0 });
  const mc = M('couvercles', 'peint'), mv = M('couvercles', 'sombre');
  COUV.forEach(([x, r, n]) => {
    const z0 = zp + sg * (EP + 0.5);
    maille(g, cylZ(r, 0.22, 48), mc, x, 0, z0 + sg * 0.11);
    if (sg < 0 && x === X4) { maille(g, cylZ(1.15, 0.35, 40), mv, x, 0, z0 - 0.35); }      // joint de l'arbre de sortie
    else maille(g, cylZ(r * 0.62, 0.28, 40), mc, x, 0, z0 + sg * 0.3);
    vis(g, mv, n, r * 0.82, 0.13, x, 0, z0 + sg * 0.27, 'z', 0.13);
  });
});
// couvercle de l'arbre d'entrée (paroi gauche)
{
  const g = piece('couvercles', racine, [-2.2, 0, 0], [XG - 1.4, 1.4, ZA], { rep: false });
  maille(g, cylX(1.15, 0.2, 40), M('couvercles', 'peint'), XG - 1.3, 0, ZA);
  vis(g, M('couvercles', 'sombre'), 8, 0.95, 0.12, XG - 1.43, 0, ZA, 'x', 0.12);
}
// voyant de niveau, vidange, plaque (paroi droite x = XD)
const gNiv = piece('niveau', racine, [2.5, 0, 0], [XD + 0.5, -3.1, 2.9]);
{
  boite(gNiv, M('niveau', 'sombre'), XD, XD + 0.25, -6.3, -2.6, 2.55, 3.25);
  boite(gNiv, M('niveau', 'verre'), XD + 0.3, XD + 0.33, -6.05, -2.85, 2.7, 3.1);
  var nivVoyant = boite(gNiv, new T.MeshStandardMaterial({ color: 0xe58f00, emissive: 0x7a4000, roughness: 0.15 }), XD + 0.22, XD + 0.29, -6.05, Y_HUILE, 2.74, 3.06);
  // repères MAX (vert, niveau à l'arrêt) et MIN (rouge) + étiquette gravée
  const mMax = new T.MeshBasicMaterial({ color: 0x2fbf5f }), mMin = new T.MeshBasicMaterial({ color: 0xe5484d });
  boite(gNiv, mMax, XD + 0.25, XD + 0.35, Y_HUILE - 0.025, Y_HUILE + 0.025, 2.5, 3.3);
  boite(gNiv, mMin, XD + 0.25, XD + 0.35, Y_MIN - 0.025, Y_MIN + 0.025, 2.5, 3.3);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const c = cv.getContext('2d');
  c.fillStyle = '#1d2024'; c.fillRect(0, 0, 128, 512); c.font = 'bold 40px Arial'; c.textAlign = 'center';
  const yPx = y => (-2.6 - y) / 3.7 * 512;
  c.fillStyle = '#3fd26f'; c.fillText('MAX', 64, yPx(Y_HUILE) - 12); c.fillStyle = '#ff5a5f'; c.fillText('MIN', 64, yPx(Y_MIN) + 44);
  c.fillStyle = '#c9ced3'; c.font = '26px Arial'; c.fillText('HUILE', 64, 40); c.font = 'bold 30px Arial'; c.fillStyle = '#f0a330'; c.fillText('229 L', 64, 80); c.font = '20px Arial'; c.fillStyle = '#c9ced3'; c.fillText('CLP HC 320', 64, 108);
  const tl = new T.CanvasTexture(cv); tl.colorSpace = T.SRGBColorSpace;
  const pl = new T.PlaneGeometry(0.5, 3.7); pl.rotateY(Math.PI / 2);
  maille(gNiv, pl, new T.MeshBasicMaterial({ map: tl }), XD + 0.02, -4.45, 2.27, false);
  // vis de fixation du voyant
  [-6.18, -2.72].forEach(y => maille(gNiv, cylX(0.07, 0.1, 6), M('niveau', 'acier'), XD + 0.28, y, 2.9, false));
}
const gVid = piece('vidange', racine, [2.5, 0, 0], [XD + 0.9, -6.4, -1.5]);
{
  maille(gVid, cylX(0.32, 0.6, 20), M('vidange', 'acier'), XD + 0.3, -6.35, -1.5);
  maille(gVid, cylX(0.38, 0.25, 6), M('vidange', 'sombre'), XD + 0.7, -6.35, -1.5);
  maille(gVid, new T.BoxGeometry(0.1, 0.9, 0.12), M('vidange', 'sombre'), XD + 0.65, -5.95, -1.5);
}
const gPlq = piece('plaque', racine, [2.5, 0, 0], [XD + 0.3, -2.2, 0.4]);
{
  // plaque signalétique inox gravée, reproduite d'après la photo (réducteur livré en 2026)
  const W = 1100, H = 830, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#d9dcdf'); gr.addColorStop(0.45, '#eef0f1'); gr.addColorStop(0.6, '#c4c8cc'); gr.addColorStop(1, '#a9aeb3');
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 2) { c.fillStyle = `rgba(${alea() < 0.5 ? '255,255,255' : '60,60,60'},${0.03 + alea() * 0.05})`; c.fillRect(0, y, W, 1); }   // inox brossé
  c.strokeStyle = '#80868b'; c.lineWidth = 5; c.strokeRect(14, 14, W - 28, H - 28);
  [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]].forEach(([x, y]) => { const g = c.createRadialGradient(x - 4, y - 4, 2, x, y, 17); g.addColorStop(0, '#f4f4f4'); g.addColorStop(1, '#55595d'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 16, 0, TAU); c.fill(); });
  const txt = (t, x, y, px, gras, col = '#3a3d40', fam = 'Arial') => { c.font = `${gras ? 'bold ' : ''}${px}px ${fam}`; c.fillStyle = col; c.fillText(t, x, y); };
  txt('SEW-EURODRIVE', 80, 98, 76, true, '#5b5146', 'Arial Black, Arial');
  txt('76646 Bruchsal/Germany', 770, 92, 25, false, '#4b4f53', 'Georgia, serif');
  txt('Type', 60, 168, 26); txt('X3KS230/HT', 140, 170, 44, false, '#2c2f32', 'Georgia, serif');
  txt('Nr.', 60, 222, 26); txt('01.8752861001.0001.26', 140, 226, 42, false, '#2c2f32', 'Georgia, serif');
  txt('Min', 250, 282, 26, false, '#4b4f53');
  const L = [['PK1', 'kW', '472,0000'], ['MK2', 'Nm', '58100'], ['n1', 'r/min', '1500'], ['n2', 'r/min', '75']];
  L.forEach(([a, u, v], k) => { const y = 340 + k * 62; txt(a, 60, y, 26, true, '#4b4f53'); txt(u, 140, y, 26, true, '#4b4f53'); txt(v, 250, y, 36, false, '#2c2f32'); });
  const D = [['i', '', '20,08'], ['Fs', '', '2,03'], ['PM', 'kW', '520,00'], ['Ta', '°C', '0...35']];
  D.forEach(([a, u, v], k) => { const y = 340 + k * 62; txt(a, 640, y, 26, false, '#4b4f53'); txt(u, 720, y, 26, false, '#4b4f53'); txt(v, 820, y, 38, false, '#2c2f32'); });
  txt('IM', 60, 594, 26, false, '#4b4f53'); txt('M1 F1', 190, 596, 34, false, '#2c2f32'); txt('1743 895 0FR', 820, 586, 24, false, '#2c2f32');
  txt('Made in Germany', 80, 668, 30, false, '#4b4f53');
  txt('Poids  kg 3417,391  Année 2026', 560, 728, 30, false, '#3a3d40');
  // pictogramme burette d'huile
  c.strokeStyle = '#3a3d40'; c.lineWidth = 3; c.beginPath(); c.moveTo(70, 770); c.lineTo(130, 770); c.lineTo(150, 756); c.moveTo(85, 770); c.lineTo(95, 786); c.lineTo(125, 786); c.lineTo(130, 770); c.stroke();
  txt('CLP HC 320 Huile synthétique  ~229 l', 170, 790, 32, false, '#2c2f32');
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  const mP = new T.MeshStandardMaterial({ map: tx, metalness: 0.55, roughness: 0.32 });
  const pl = new T.PlaneGeometry(3.3, 3.3 * H / W); pl.rotateY(Math.PI / 2);
  maille(gPlq, pl, mP, XD + 0.035, -2.15, 0.3);
  // étiquette QR « Digital Services » sous la plaque
  const cq = document.createElement('canvas'); cq.width = 512; cq.height = 200; const q = cq.getContext('2d');
  q.fillStyle = '#f2f2ef'; q.fillRect(0, 0, 512, 200); q.fillStyle = '#111';
  for (let yy = 0; yy < 21; yy++) for (let xx = 0; xx < 21; xx++) {
    const coin = (a, b) => xx >= a && xx < a + 7 && yy >= b && yy < b + 7;
    let on = alea() < 0.5;
    for (const [a, b] of [[0, 0], [14, 0], [0, 14]]) if (coin(a, b)) { const u = xx - a, v = yy - b; on = u === 0 || v === 0 || u === 6 || v === 6 || (u > 1 && u < 5 && v > 1 && v < 5); }
    if (on) q.fillRect(14 + xx * 8, 14 + yy * 8, 8, 8);
  }
  q.font = 'bold 24px Arial'; q.fillText('SEW-EURODRIVE', 210, 40); q.font = '19px Arial'; q.fillText('01.8752861001.0001.26', 210, 72);
  q.strokeRect(300, 92, 46, 70); q.font = '22px Arial'; q.fillText('Digital Services', 210, 188);
  const tq = new T.CanvasTexture(cq); tq.colorSpace = T.SRGBColorSpace; tq.anisotropy = 8;
  const pq = new T.PlaneGeometry(1.5, 1.5 * 200 / 512); pq.rotateY(Math.PI / 2);
  maille(gPlq, pq, new T.MeshStandardMaterial({ map: tq, roughness: 0.4, metalness: 0 }), XD + 0.03, -4.0, 1.25);
  matsPiece.plaque = gPlq.children.map(m => m.material);
}

// ---------- huile (bain) ----------
const gHuile = piece('huile', racine, [0, 0, 0], [7.0, Y_HUILE + 0.2, ZAV - 0.4], { rep: true });
const bain = maille(gHuile, new T.BoxGeometry(XD - XG - 2 * EP - 0.02, Y_HUILE - YB - EP, ZAV - ZAR - 0.02), matHuile, (XG + XD) / 2, (YB + EP + Y_HUILE) / 2, (ZAR + ZAV) / 2, false);
bain.renderOrder = 5;
// gouttelettes projetées par la grande roue (barbotage)
const NG = 160, matG = new T.MeshStandardMaterial({ color: 0xc98a26, emissive: 0x3a2200, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.9 });
const gouttes = new T.InstancedMesh(new T.SphereGeometry(0.07, 8, 6), matG, NG); gouttes.frustumCulled = false; racine.add(gouttes);
const gdat = []; for (let i = 0; i < NG; i++) gdat.push({ vie: 0, p: new T.Vector3(), v: new T.Vector3() });
let gIdx = 0;
// flux d'air soufflé par le ventilateur de l'arbre d'entrée le long des ailettes
const NA = 140, air = new T.InstancedMesh(new T.BoxGeometry(0.7, 0.035, 0.035), new T.MeshBasicMaterial({ color: 0xd6f0ff, transparent: true, opacity: 0.75, depthWrite: false }), NA);
air.frustumCulled = false; racine.add(air);
const adat = []; for (let i = 0; i < NA; i++) adat.push({ x: 99, y: 0, z: 0, v: 1 });
function nouvelAir(d) {
  const r = alea(), cote = r < 0.4 ? ZAV + EP + 0.55 : r < 0.8 ? ZAR - EP - 0.55 : null;
  d.x = -4.0 - alea() * 1.5;
  if (cote !== null) { d.z = cote + (alea() - 0.5) * 0.4; d.y = -6.2 + alea() * 9.5; }
  else { d.y = r < 0.9 ? YBB + 0.5 + alea() * 0.4 : -6.9; d.z = ZAR + alea() * (ZAV - ZAR); }
  d.v = 0.8 + alea() * 0.4;
}
adat.forEach(d => { nouvelAir(d); d.x = -4 + alea() * (XD + 5); });
// bac de récupération, jet de vidange (parabole) et jet de remplissage
const bac = new T.Group(); racine.add(bac);
{
  const mb = new T.MeshStandardMaterial({ color: 0x2f3338, metalness: 0.6, roughness: 0.5, side: T.DoubleSide }), xb = XD + 2.5, zb = -1.5, yb = YB - 0.7;
  const cuve = new T.Mesh(new T.CylinderGeometry(0.95, 0.85, 0.8, 32, 1, true), mb); cuve.position.set(xb, yb + 0.4, zb); cuve.castShadow = true; bac.add(cuve);
  const fond = new T.Mesh(new T.CircleGeometry(0.85, 32), mb); fond.rotation.x = -Math.PI / 2; fond.position.set(xb, yb + 0.02, zb); bac.add(fond);
  const surf = new T.Mesh(new T.CircleGeometry(0.88, 32), matHuile); surf.rotation.x = -Math.PI / 2; surf.position.set(xb, yb + 0.55, zb); bac.add(surf);
}
const matJet = new T.MeshStandardMaterial({ color: 0xd39a2a, emissive: 0x3a2200, roughness: 0.1, transparent: true, opacity: 0.85 });
const jet = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(t => new T.Vector3(XD + 0.05 + 2.45 * t, -6.35 - 0.75 * t * t, -1.5))), 24, 0.13, 8), matJet);
racine.add(jet);
const jetRemp = new T.Group(); racine.add(jetRemp);
{
  const c = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 3.2, 10), matJet); c.position.set(13.8, YBB + 2.6, 0.6); jetRemp.add(c);
  const e = new T.Mesh(new T.CylinderGeometry(0.7, 0.12, 0.9, 24, 1, true), new T.MeshStandardMaterial({ color: 0x9aa1a8, metalness: 0.8, roughness: 0.35, side: T.DoubleSide }));
  e.position.set(13.8, YBB + 4.4, 0.6); jetRemp.add(e);
}

// ---------- châssis et sol ----------
{
  const mc = M('chassis', 'chassis');
  boite(racine, mc, -15.2, XD + 1.0, YB - 0.7, YB, ZAR - 2.2, ZAV + 2.2);
  boite(racine, mc, -14.0, -8.0, -7.0, -2.5, ZA - 2.2, ZA + 2.2);          // socle du moteur
  const tb = texBruit(512, (c, n) => {
    c.fillStyle = '#6d6c68'; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 26000; i++) { const v = 70 + alea() * 70 | 0; c.fillStyle = `rgba(${v},${v - 2},${v - 6},0.22)`; c.fillRect(alea() * n, alea() * n, 1 + alea() * 2, 1 + alea() * 2); }
    for (let i = 0; i < 5; i++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(25,20,12,0.16)'); g.addColorStop(1, 'rgba(25,20,12,0)'); c.save(); c.translate(alea() * n, alea() * n); c.scale(14 + alea() * 30, 12 + alea() * 26); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }   // taches d'huile
  });
  tb.colorSpace = T.SRGBColorSpace; tb.repeat.set(6, 6);
  const sol = new T.Mesh(new T.PlaneGeometry(140, 140), new T.MeshStandardMaterial({ color: 0x8a8a86, map: tb, roughnessMap: tb, roughness: 1, metalness: 0 }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = YB - 0.7; sol.receiveShadow = true; scene.add(sol);
  // marquage jaune de la zone de sécurité autour de la machine
  const mj = new T.MeshStandardMaterial({ color: 0xd9a514, roughness: 0.7 });
  [[2.5, ZAV + 4.6, 38, 0.35], [2.5, ZAR - 4.6, 38, 0.35]].forEach(([x, z, l, e]) => { const b = new T.Mesh(new T.BoxGeometry(l, 0.02, e), mj); b.position.set(x, YB - 0.69, z); b.receiveShadow = true; scene.add(b); });
  [-16.5, 21.5].forEach(x => { const b = new T.Mesh(new T.BoxGeometry(0.35, 0.02, ZAV - ZAR + 9.2), mj); b.position.set(x, YB - 0.69, (ZAV + ZAR) / 2); b.receiveShadow = true; scene.add(b); });
}

// ---------- flèches de sens de rotation ----------
const matFl = new T.MeshBasicMaterial({ color: 0xe0a040, transparent: true, opacity: 0.92, side: T.DoubleSide });
function fleche(r) {
  const g = new T.Group();
  g.add(new T.Mesh(new T.TorusGeometry(r, 0.09, 8, 48, Math.PI * 1.4), matFl));
  const c = new T.Mesh(new T.ConeGeometry(0.26, 0.6, 16), matFl);
  const a = Math.PI * 1.4; c.position.set(r * Math.cos(a), r * Math.sin(a), 0); c.rotation.z = a; g.add(c);
  return g;
}
const fleches = [];
function poserFleche(parentGroupe, r, x, y, z, axeX, arbre) {
  const f = fleche(r); const h = new T.Group(); h.position.set(x, y, z); if (axeX) h.rotation.y = Math.PI / 2; h.add(f); parentGroupe.add(h);
  fleches.push({ f, arbre }); return f;
}
poserFleche(gA1, 1.6, -5.8, 0, 0, true, 1);
poserFleche(gA2, 1.0, 0, 0, ZAV + 1.5, false, 2);
poserFleche(gA3, 1.1, 0, 0, ZAV + 1.5, false, 3);
poserFleche(gAccS, 1.5, 0, 0, -9.9, false, 4);

// ---------- caméra (1 doigt : tourner ; 2 doigts : zoom + déplacement) ----------
const cam = { az: 0, el: 0, d: 50, c: new T.Vector3() }, cible = { az: 0, el: 0, d: 50, c: new T.Vector3() };
const VUES = {
  normale: { az: -0.62, el: 0.32, d: 52, c: [2.5, -1.2, 1] },
  ouvert: { az: -0.35, el: 0.72, d: 40, c: [7.5, -2.5, 0.6] },
  transparent: { az: -0.5, el: 0.38, d: 44, c: [6, -1.5, 0.6] },
  eclatee: { az: -0.6, el: 0.3, d: 66, c: [3, 4, 0] },
  voyant: { az: 1.2, el: 0.12, d: 10, c: [XD, -4.4, 2.4] },
  vidange: { az: 0.95, el: 0.32, d: 36, c: [14, -3.5, 0] },
  vent: { az: -0.95, el: 0.62, d: 22, c: [-5, -0.5, ZA] }
};
function cadrer(nom) {
  const v = VUES[nom], asp = vue.clientWidth / Math.max(1, vue.clientHeight);
  cible.az = v.az; cible.el = v.el; cible.d = v.d * Math.max(1, 1.45 / asp); cible.c.set(...v.c);
}
function majCam(dt) {
  const k = 1 - Math.exp(-dt * 6);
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
    else { cible.az -= dx * 0.008; cible.el = Math.max(-0.6, Math.min(1.45, cible.el + dy * 0.008)); }
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (geste) { cible.d = Math.max(4, Math.min(160, cible.d * geste.d / Math.max(1, d))); deplacer(mx - geste.mx, my - geste.my); }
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
canvas.addEventListener('wheel', e => { e.preventDefault(); cible.d = Math.max(4, Math.min(160, cible.d * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---------- sélection d'une pièce ----------
const rayon = new T.Raycaster(), v2 = new T.Vector2();
let choisie = null;
function visibleVrai(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
function toucher(x, y) {
  const r = canvas.getBoundingClientRect();
  v2.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
  rayon.setFromCamera(v2, camera);
  for (const h of rayon.intersectObjects(cliquables, false)) {
    if (!visibleVrai(h.object)) continue;
    const mat = h.object.material;
    if (etat.vue === 'transparent' && matsCarter.includes(mat)) continue;
    if (mat === matHuile && etat.vue === 'normale') continue;
    let o = h.object; while (o && !o.userData.id) o = o.parent;
    if (o && o.userData.id !== 'chassis') { choisir(o.userData.id); return; }
  }
  choisir(null);
}
const INTERNES = ['arbre2', 'arbre3', 'arbre4', 'roulements', 'huile'];
function choisir(id, depuisListe) {
  if (choisie && matsPiece[choisie]) matsPiece[choisie].forEach(m => m.emissive && m.emissive.setHex(m === matHuile || m === matG ? 0x2a1600 : 0));
  choisie = id;
  document.querySelectorAll('#tPieces tr.lig').forEach(t => t.classList.toggle('sel', t.dataset.id === id));
  const f = $('#fiche');
  if (!id) { f.style.display = 'none'; return; }
  if (depuisListe && INTERNES.includes(id) && etat.vue === 'normale') majVue('ouvert');
  if (id === 'ventilateur') cadrer('vent');
  (matsPiece[id] || []).forEach(m => m.emissive && m.emissive.setHex(0x6a4200));
  const p = PIECES.find(q => q.id === id);
  const dem = DEMONTABLES.includes(id) ? `<br><button class="btn" id="bDemP" style="margin-top:6px;min-height:38px">${(etat.demCible[id] || 0) > 0.5 ? '⇦ Remonter cette pièce' : '⇨ Démonter cette pièce'}</button>` : '';
  $('#ficheT').innerHTML = `<b>${p.n} — ${p.nom}</b><br><i>${p.mat}</i><br>${p.role}${dem}`;
  if (dem) $('#bDemP').onclick = () => { const r = basculerPiece(id); choisir(id); if (r) $('#ficheT').insertAdjacentHTML('beforeend', `<div style="color:var(--ko);margin-top:4px">${r}</div>`); };
  f.style.display = 'block';
}
$('#ficheX').onclick = () => choisir(null);

// ---------- repères ----------
const boiteRep = $('#labels'); let repOn = false;
const vTmp = new T.Vector3();
groupes.forEach(G => {
  if (!G.rep) return;
  const p = PIECES.find(q => q.id === G.id); if (!p) return;
  const d = document.createElement('div'); d.className = 'rep'; d.textContent = p.n; d.title = p.nom; d.onclick = () => choisir(G.id);
  boiteRep.appendChild(d); G.el = d; G.p = p;
});
function majReperes() {
  const w = vue.clientWidth, h = vue.clientHeight;
  groupes.forEach(G => {
    if (!G.el) return;
    let vis = repOn && visibleVrai(G.g);
    if (G.id === 'huile') vis = vis && etat.vue !== 'normale' && etat.ecl < 0.05;
    if (INTERNES.includes(G.id) && etat.vue === 'normale') vis = false;
    if (vis) {
      vTmp.copy(G.ancre); G.g.parent.localToWorld(vTmp.add(G.g.position).sub(G.base));
      vTmp.project(camera);
      vis = vTmp.z < 1 && Math.abs(vTmp.x) < 1 && Math.abs(vTmp.y) < 1;
      if (vis) { G.el.style.left = ((vTmp.x + 1) / 2 * w) + 'px'; G.el.style.top = ((1 - vTmp.y) / 2 * h) + 'px'; }
    }
    G.el.style.display = vis ? 'flex' : 'none';
    G.el.classList.toggle('sel', G.id === choisie);
    const tx = w > 600 ? G.p.n + ' ' + G.p.court : '' + G.p.n; if (G.el.textContent !== tx) G.el.textContent = tx;
  });
}

// ---------- simulation ----------
const N_SYN = 1500, N_NOM = 1490, P_NOM = 472, ETA = 0.963, FS = 2.03, T_AMB = 30;
const etat = {
  vue: 'ouvert', ecl: 0, eclCible: 0, transp: 0, transpCible: 0,
  marche: false, n1: 0, charge: 0.8, pause: false, lent: false,
  temp: T_AMB, ventOK: true, propre: true, niveauOK: true, declenche: false,
  ang: 0, sens: true, propreVu: true,
  dem: {}, demCible: {}, huile: 1, huileCible: 1, etape: 0
};
const DEMONTABLES = ['moteur', 'accEntree', 'ventilateur', 'arbre1', 'arbre2', 'arbre3', 'arbre4', 'accSortie', 'carterSup', 'visite', 'couvercles', 'niveau', 'vidange', 'plaque'];
const niveauRel = () => etat.huile * (etat.niveauOK ? 1 : 0.64);   // 1 = au repère MAX
const demonte = () => DEMONTABLES.some(id => (etat.demCible[id] || 0) > 0) || etat.huileCible < 1;
const vitesses = () => { const n1 = etat.n1, n2 = n1 * z1 / z2, n3 = n2 * z3 / z4; return [n1, n2, n3, n3 * z5 / z6]; };
function puissance() { return etat.n1 > 1 ? etat.charge * P_NOM * Math.min(1, etat.n1 / N_NOM) : 0; }
function pertes() {
  if (etat.n1 < 1) return 0;
  const f = etat.n1 / N_NOM;
  return puissance() * (1 - ETA) * (etat.niveauOK ? 1 : 1.35) + 3.5 * f;          // pertes dentures + barbotage
}
function simuler(dt) {
  const cible = etat.marche ? N_SYN - (N_SYN - N_NOM) * Math.min(2, etat.charge) : 0;
  const tau = etat.marche ? 1.6 + etat.charge * 1.2 : 4.5;
  etat.n1 += (cible - etat.n1) * (1 - Math.exp(-dt / tau));
  if (!etat.marche && etat.n1 < 2) etat.n1 = 0;
  // thermique (temps accéléré)
  const ref = etat.n1 / N_NOM, G = 0.45 * (etat.ventOK ? 0.45 + 0.55 * ref : 0.45) * (etat.propre ? 1 : 0.55) + 0.02;
  const C_TH = 12;                                                // kJ/K « équivalent accéléré »
  etat.temp += (pertes() - (etat.temp - T_AMB) * G) / C_TH * dt;
  if (etat.temp > 110 && etat.marche) { etat.marche = false; etat.declenche = true; dire('Déclenchement : température d\'huile > 110 °C. Le moteur est arrêté par la protection thermique.'); }
  if (etat.marche && puissance() > P_NOM * FS) { etat.marche = false; etat.declenche = true; dire('Surcharge > capacité du réducteur (Fs dépassé) : le disjoncteur moteur déclenche.'); }
}
function appliquer(dtR) {
  const [n1, n2, n3, n4] = vitesses();
  const kVis = 0.02 * (etat.lent ? 0.25 : 1);                    // ralenti de l'affichage
  etat.ang += TAU * n1 / 60 * kVis * dtR;
  const a1 = etat.ang, a2 = -a1 * z1 / z2, a3 = -a2 * z3 / z4, a4 = -a3 * z5 / z6;
  spin1.rotation.z = spinV.rotation.z = spinAE.rotation.z = a1;
  spin2.rotation.z = a2;
  spin3.rotation.z = a3; spin4.rotation.z = spinAS.rotation.z = a4;
  // vue éclatée / transparence
  const k = 1 - Math.exp(-dtR * 5) || 0;
  etat.ecl += (etat.eclCible - etat.ecl) * (dtR ? k : 1);
  if (Math.abs(etat.ecl - etat.eclCible) < 1e-3) etat.ecl = etat.eclCible;
  for (const id of DEMONTABLES) {
    const c = etat.demCible[id] || 0, v = etat.dem[id] || 0;
    etat.dem[id] = Math.abs(c - v) < 1e-3 ? c : v + (c - v) * (dtR ? 1 - Math.exp(-dtR * 2.2) : 1);
  }
  groupes.forEach(G => G.g.position.copy(G.base).addScaledVector(G.ex, Math.max(etat.ecl, etat.dem[G.id] || 0)));
  // niveau d'huile (vidange / remplissage), débit visible au bouchon de vidange
  const vit = 0.09;   // fraction du volume par seconde (temps accéléré)
  if (dtR) etat.huile += Math.max(-vit * dtR, Math.min(vit * dtR, etat.huileCible - etat.huile));
  const hn = Math.max(0.002, niveauRel()), yN = YB + EP + (Y_HUILE - YB - EP) * hn;
  bain.scale.y = hn; bain.position.y = (YB + EP + yN) / 2;
  const yV = Math.max(-6.049, yN);                                  // le voyant montre le même niveau que le bain
  nivVoyant.scale.y = (yV + 6.05) / (Y_HUILE + 6.05); nivVoyant.position.y = (yV - 6.05) / 2; nivVoyant.visible = yN > -6.04;
  jet.visible = etat.huileCible < etat.huile - 0.002 && (etat.dem.vidange || 0) > 0.5;
  jetRemp.visible = etat.huileCible > etat.huile + 0.002;
  bac.visible = etat.huileCible < 1 || etat.huile < 0.999;
  palesCassables.forEach(p => { p.visible = etat.ventOK; });
  if (etat.propre !== etat.propreVu) {
    etat.propreVu = etat.propre;
    [M('carterInf', 'peint'), M('carterSup', 'peint')].forEach(m => m.color.setHex(etat.propre ? BASE.peint.color : 0x6f7a74));   // couche de poussière (bauxite)
  }
  const tr = etat.transpCible;
  if (tr !== etat.transp) {
    etat.transp = tr;
    matsCarter.forEach(m => { m.transparent = tr ? true : m.userData.tr; m.opacity = tr ? 0.16 : m.userData.op; m.depthWrite = !tr; m.needsUpdate = true; });
  }
  gSup.visible = gVis.visible = !(etat.vue === 'ouvert');
  gHuile.visible = etat.vue !== 'normale' || demonte() || etat.huile < 1;
  bain.visible = etat.ecl < 0.05;
  // flèches de sens
  const om = [n1, -n2, n3, -n4];
  fleches.forEach(F => { F.f.visible = etat.sens && etat.n1 > 20; F.f.scale.x = om[F.arbre - 1] >= 0 ? 1 : -1; });
  // gouttelettes de barbotage
  const voir = etat.n1 > 100 && etat.vue !== 'normale' && etat.ecl < 0.05 && dtR > 0;
  if (voir) {
    const nb = Math.random() < n1 / N_NOM * 0.9 ? 2 : 0;
    for (let i = 0; i < nb; i++) {
      // la grande roue tourne en sens inverse de l'arbre d'entrée (ω4 < 0) ; vitesse tangentielle = ω × r
      const w = -1, ry = Y_HUILE + 0.05, rx = w * Math.sqrt(Math.max(0, R6 * R6 - ry * ry));
      const d = gdat[gIdx]; gIdx = (gIdx + 1) % NG;
      d.p.set(X4 + rx, ry, -1.15 + (Math.random() - 0.5) * 1.4);
      d.v.set(-w * ry, w * rx, 0).normalize().multiplyScalar(5 + Math.random() * 3);
      d.v.z = (Math.random() - 0.5) * 2.5; d.vie = 0.9;
    }
  }
  const mt = new T.Matrix4(), cache0 = new T.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < NG; i++) {
    const d = gdat[i];
    if (d.vie > 0 && dtR > 0) { d.vie -= dtR; d.v.y -= 14 * dtR; d.p.addScaledVector(d.v, dtR); if (d.p.y < Y_HUILE || d.p.y > YBB - 0.4) d.vie = 0; }
    gouttes.setMatrixAt(i, d.vie > 0 && voir ? mt.makeTranslation(d.p.x, d.p.y, d.p.z) : cache0);
  }
  gouttes.instanceMatrix.needsUpdate = true;
  const soufle = etat.ventOK && n1 > 80 && etat.ecl < 0.05 && !(etat.dem.ventilateur > 0.05) && !(etat.dem.carterSup > 0.05);
  const va = 16 * n1 / N_SYN * (etat.propre ? 1 : 0.5);
  for (let i = 0; i < NA; i++) {
    const d = adat[i];
    if (dtR > 0) { d.x += va * d.v * dtR; const lim = XD + 1.5; if (d.x > lim) nouvelAir(d); }
    air.setMatrixAt(i, soufle ? mt.makeTranslation(d.x, d.y, d.z) : cache0);
  }
  air.instanceMatrix.needsUpdate = true;
}

// ---------- vues ----------
function majVue(nom) {
  etat.vue = nom;
  document.querySelectorAll('#vues .btn').forEach(b => b.classList.toggle('on', b.dataset.v === nom));
  etat.eclCible = nom === 'eclatee' ? 1 : 0;
  etat.transpCible = nom === 'transparent' ? 1 : 0;
  cadrer(nom);
}
function basculerRep() { repOn = !repOn; $('#bRep').classList.toggle('on', repOn); }

// ---------- affichage ----------
const fmt = (x, d = 0) => x.toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const gc = $('#graph').getContext('2d');
const hist = { t: 0, d: [] };
function courbe() {
  const w = 600, h = 240; gc.clearRect(0, 0, w, h);
  gc.strokeStyle = '#343a41'; gc.lineWidth = 1;
  for (let i = 1; i < 4; i++) { gc.beginPath(); gc.moveTo(0, h * i / 4); gc.lineTo(w, h * i / 4); gc.stroke(); }
  const trace = (f, col) => { gc.strokeStyle = col; gc.lineWidth = 3; gc.beginPath(); hist.d.forEach((p, i) => { const x = i / 199 * w, y = h - Math.max(0, Math.min(1, f(p))) * (h - 8) - 4; i ? gc.lineTo(x, y) : gc.moveTo(x, y); }); gc.stroke(); };
  trace(p => p[0] / 1500, '#5aa9e6'); trace(p => (p[1] - 20) / 100, '#e5484d'); trace(p => p[2] / 2, '#d9a441');
}
let direT = 0;
function dire(t) { const m = $('#msg'); m.textContent = t; m.className = 'msg a'; direT = performance.now(); }
function afficher() {
  const [n1, n2, n3, n4] = vitesses(), P = puissance(), pe = pertes();
  $('#n1').textContent = fmt(n1) + ' tr/min'; $('#n2').textContent = fmt(n2) + ' tr/min';
  $('#n3').textContent = fmt(n3) + ' tr/min'; $('#n4').textContent = fmt(n4, 1) + ' tr/min';
  $('#mP').textContent = fmt(P) + ' kW';
  const C1 = n1 > 1 ? 9550 * P / n1 : 0, C2 = C1 * I_TOT * ETA;
  $('#mC1').textContent = fmt(C1) + ' N·m'; $('#mC2').textContent = fmt(C2) + ' N·m';
  const nv = niveauRel(), yN = YB + EP + (Y_HUILE - YB - EP) * nv;
  $('#mN').textContent = (etat.n1 > 1 ? '(en marche : lire à l\'arrêt) ' : '') + (nv > 0.995 ? 'au repère MAX ✔' : yN >= Y_MIN ? 'entre MIN et MAX' : nv < 0.01 ? 'vide' : 'sous le MIN ✖');
  $('#mN').style.color = nv > 0.995 ? 'var(--ok)' : yN >= Y_MIN ? 'var(--acc)' : 'var(--ko)';
  $('#mV').textContent = fmt(229 * nv) + ' L sur 229 L';
  $('#dLit').innerHTML = `Huile dans le réducteur : <b>${fmt(229 * etat.huile)} L</b> sur <b>229 L</b> (capacité plaque, CLP HC 320)` + (etat.huile < 0.999 ? ` · dans le bac : ${fmt(229 * (1 - etat.huile))} L` : '');
  $('#mPe').textContent = fmt(pe, 1) + ' kW'; $('#mT').textContent = fmt(etat.temp) + ' °C';
  const u = P / (P_NOM * FS);
  $('#mU').textContent = fmt(u * 100) + ' %';
  const bar = $('#bar'); bar.style.width = Math.min(100, u * 100) + '%'; bar.style.background = u > 0.85 ? 'var(--ko)' : u > 0.55 ? 'var(--acc)' : 'var(--ok)';
  const e = $('#etat');
  if (etat.declenche && !etat.marche) { e.textContent = 'DÉCLENCHÉ'; e.className = 'alarme'; }
  else if (etat.marche && etat.temp > 90) { e.textContent = 'ALARME'; e.className = 'alarme'; }
  else if (etat.marche || etat.n1 > 1) { e.textContent = etat.marche ? 'MARCHE' : 'ARRÊT…'; e.className = etat.marche ? 'marche' : 'bloque'; }
  else { e.textContent = 'ARRÊT'; e.className = 'arret'; }
  if (performance.now() - direT > 6000) {
    const m = $('#msg'); let t, c = 'msg';
    if (!etat.marche && etat.n1 < 1) t = 'Réducteur à l\'arrêt. Appuyez sur « Démarrer ». (À l\'arrêt, on peut contrôler le niveau d\'huile au voyant.)';
    else if (etat.temp > 100) { t = 'Huile à ' + fmt(etat.temp) + ' °C : arrêter et chercher la cause (ventilateur, ailettes, niveau, surcharge).'; c = 'msg a'; }
    else if (etat.temp > 90) { t = 'Température élevée : l\'huile vieillit vite au-dessus de 90 °C. Vérifier le refroidissement.'; c = 'msg w'; }
    else if (u > 0.85) { t = 'Charge proche de la capacité du réducteur (Fs = 2,03) : risque pour les dentures et les roulements.'; c = 'msg w'; }
    else if (etat.charge > 1.02) { t = 'Surcharge par rapport à la puissance prévue (472 kW). Le réducteur l\'accepte grâce au facteur de service, mais il s\'use plus vite.'; c = 'msg w'; }
    else if (!etat.niveauOK) { t = 'Niveau d\'huile bas : les roues barbotent moins, les dentures et roulements sont mal lubrifiés → échauffement et usure.'; c = 'msg w'; }
    else t = 'Fonctionnement normal : ' + fmt(n1) + ' tr/min à l\'entrée, ' + fmt(n4, 1) + ' tr/min à la sortie (÷ ' + fmt(I_TOT, 2) + '). Le couple est multiplié par ≈ ' + fmt(I_TOT * ETA, 1) + '.';
    m.textContent = t; m.className = c;
  }
  $('#bMarche').classList.toggle('on', etat.marche); $('#bArret').classList.toggle('on', !etat.marche);
  $('#bVent').classList.toggle('on', !etat.ventOK); $('#bSale').classList.toggle('on', !etat.propre); $('#bBas').classList.toggle('on', !etat.niveauOK);
  $('#bLent').classList.toggle('on', etat.lent); $('#bPause').classList.toggle('on', etat.pause);
  $('#bSens').classList.toggle('on', etat.sens);
}

// ---------- commandes ----------
document.querySelectorAll('#onglets button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#onglets button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === b.dataset.p));
});
document.querySelectorAll('#vues .btn').forEach(b => b.onclick = () => majVue(b.dataset.v));
$('#bRep').onclick = basculerRep;
$('#bSens').onclick = () => { etat.sens = !etat.sens; };
$('#bCentre').onclick = () => cadrer(etat.vue);
$('#bVoy').onclick = () => { cadrer('voyant'); choisir('niveau'); };
$('#bPlein').onclick = () => { $('#app').classList.toggle('plein'); $('#bPlein').classList.toggle('on'); setTimeout(() => { taille(); cadrer(etat.vue); }, 30); };
$('#bMarche').onclick = () => {
  if (etat.temp > 95) { dire('Impossible de redémarrer : laisser refroidir l\'huile sous 95 °C et supprimer la cause.'); return; }
  if (demonte()) { dire('Démarrage refusé : le réducteur est ouvert ou vidangé. Remontez-le et refaites le plein (onglet « Démontage ») puis déconsignez.'); return; }
  if (!etat.niveauOK && etat.n1 < 1) dire('Attention : niveau d\'huile bas. Au travail, on complète AVANT de démarrer.');
  etat.marche = true; etat.declenche = false; etat.pause = false;
};
$('#bArret').onclick = () => { etat.marche = false; };
$('#bLent').onclick = () => { etat.lent = !etat.lent; };
$('#bPause').onclick = () => { etat.pause = !etat.pause; };
$('#sCh').oninput = e => { etat.charge = +e.target.value / 100; $('#vCh').textContent = e.target.value + ' %'; };
$('#bVent').onclick = () => { etat.ventOK = !etat.ventOK; dire(etat.ventOK ? 'Ventilateur réparé.' : 'Ventilateur cassé : l\'air ne circule plus sur les ailettes, la température monte.'); };
$('#bSale').onclick = () => { etat.propre = !etat.propre; dire(etat.propre ? 'Ailettes nettoyées.' : 'Ailettes couvertes de poussière : la chaleur s\'évacue mal.'); };
$('#bBas').onclick = () => { etat.niveauOK = !etat.niveauOK; dire(etat.niveauOK ? 'Niveau d\'huile complété au repère.' : 'Fuite : le niveau d\'huile a baissé sous le repère du voyant.'); };
$('#bRepare').onclick = () => { etat.ventOK = etat.propre = etat.niveauOK = true; etat.declenche = false; dire('Ventilateur, ailettes et niveau d\'huile remis en état.'); };

// ---------- démontage pas à pas ----------
const ARBRES_INT = ['arbre2', 'arbre3', 'arbre4'];
function basculerPiece(id) {
  const v = (etat.demCible[id] || 0) > 0.5 ? 0 : 1, sorti = x => (etat.demCible[x] || 0) > 0.5;
  if (v && ARBRES_INT.includes(id) && !sorti('carterSup')) return 'Impossible : déposer d\'abord le carter supérieur (et vidanger l\'huile).';
  if (v && id === 'arbre4' && !sorti('accSortie')) return 'Impossible : désaccoupler d\'abord l\'accouplement de sortie.';
  if (v && id === 'arbre1' && !(sorti('ventilateur') && sorti('accEntree'))) return 'Impossible : déposer d\'abord l\'accouplement d\'entrée et le ventilateur.';
  if (v && id === 'arbre1' && !sorti('arbre2')) return 'Impossible : sortir d\'abord l\'arbre 2 (roue conique), qui engrène avec le pignon conique.';
  if (v && id === 'arbre2' && !sorti('arbre3')) return 'Impossible : sortir d\'abord l\'arbre 3, qui engrène avec le pignon de l\'arbre 2.';
  if (v && id === 'arbre3' && !sorti('arbre4')) return 'Impossible : sortir d\'abord l\'arbre de sortie, dont la grande roue engrène avec l\'arbre 3.';
  if (v && id === 'ventilateur' && !sorti('accEntree')) return 'Impossible : déposer d\'abord l\'accouplement d\'entrée.';
  if (!v && id === 'carterSup' && ARBRES_INT.some(sorti)) return 'Remonter d\'abord les arbres avant de reposer le carter supérieur.';
  if (!v && id === 'accEntree' && sorti('arbre1')) return 'Remonter d\'abord l\'arbre d\'entrée.';
  if (v && (id === 'carterSup' || ARBRES_INT.includes(id)) && etat.huile > 0.05) {
    etat.demCible.vidange = 1; etat.huileCible = 0;           // on vidange avant d'ouvrir
  }
  etat.marche = false; etat.demCible[id] = v;
  if (id === 'vidange') etat.huileCible = v ? 0 : etat.huileCible;
  if (v && etat.vue === 'eclatee') majVue('normale');
}
function allerEtape(k) {
  k = Math.max(0, Math.min(DEMONTAGE.length - 1, k)); etat.etape = k;
  const E = DEMONTAGE[k];
  if (k > 0) etat.marche = false;
  DEMONTABLES.forEach(id => { etat.demCible[id] = E.dem.includes(id) ? 1 : 0; });
  etat.huileCible = E.huile;
  majVue(E.vue === 'eclatee' ? 'normale' : E.vue); if (E.vue === 'eclatee') cadrer('eclatee'); if (E.cam) cadrer(E.cam);
  $('#dTxt').innerHTML = `<b>Étape ${k + 1} / ${DEMONTAGE.length} — ${E.t}</b><br>${E.d}`;
  document.querySelectorAll('#etapes li').forEach((li, i) => li.className = i < k ? 'fait' : i === k ? 'cour' : '');
  $('#dPrec').disabled = k === 0; $('#dSuiv').disabled = k === DEMONTAGE.length - 1;
  choisir(null);
}
$('#etapes').innerHTML = DEMONTAGE.map(e => `<li>${e.t}</li>`).join('');
document.querySelectorAll('#etapes li').forEach((li, i) => li.onclick = () => allerEtape(i));
$('#dPrec').onclick = () => allerEtape(etat.etape - 1);
$('#dSuiv').onclick = () => allerEtape(etat.etape + 1);
$('#dDebut').onclick = () => { allerEtape(0); etat.huile = 1; DEMONTABLES.forEach(id => { etat.dem[id] = 0; }); };   // remise à neuf immédiate

// ---------- pages ----------
(function () {
  const t = $('#tPieces');
  t.innerHTML = '<tr><th>N°</th><th>Pièce</th><th>Matière</th></tr>' + PIECES.map(p => `<tr class="lig" data-id="${p.id}"><td class="n">${p.n}</td><td>${p.nom}</td><td>${p.mat}</td></tr>`).join('');
  t.querySelectorAll('tr.lig').forEach(r => r.onclick = () => choisir(r.dataset.id, true));
  $('#pPlaque').innerHTML = `<div class="plaque"><b>SEW-EURODRIVE</b> · X3KS230 · i = 20,08 · PK1 = 472 kW · n1 = 1500 / n2 = 75 tr/min · MK2 = 58 100 N·m · Fs = 2,03 · CLP HC 320 ≈ 229 L · 3 417 kg · 2026</div>
  <table><tr><th>Repère</th><th>Valeur</th><th>Signification</th></tr>${PLAQUE.map(([a, b, c]) => `<tr><td><b>${a}</b></td><td>${b}</td><td>${c}</td></tr>`).join('')}</table>
  <p class="note">Valeurs relevées sur la photo de la plaque (reflet sur une partie des colonnes du milieu). En cas de doute, la plaque réelle et la notice SEW font foi.</p>`;
  $('#pCours').innerHTML = COURS_HTML;
  $('#pPannes').innerHTML = PANNES_HTML;
  const q = $('#pQuiz'); let bon = 0, fait = 0;
  q.innerHTML = QUIZ.map((x, i) => `<div class="q" data-i="${i}"><p>${i + 1}. ${x.q}</p>${x.r.map((r, j) => `<button data-j="${j}">${r}</button>`).join('')}<div class="exp">${x.e}</div></div>`).join('') + '<p id="score" class="note"></p>';
  q.querySelectorAll('.q').forEach(d => d.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (d.dataset.ok) return;
    const x = QUIZ[+d.dataset.i], j = +b.dataset.j; d.dataset.ok = 1; fait++;
    if (j === x.b) { b.classList.add('ok'); bon++; } else { b.classList.add('ko'); d.querySelectorAll('button')[x.b].classList.add('ok'); }
    d.querySelector('.exp').style.display = 'block';
    $('#score').textContent = 'Score : ' + bon + ' / ' + fait + (fait === QUIZ.length ? ' — terminé' + (bon >= QUIZ.length * 0.8 ? ', très bien !' : ', revoyez le cours.') : '');
  }));
})();

// ---------- boucle ----------
function taille() {
  const w = vue.clientWidth, h = vue.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(taille).observe(vue); taille(); majVue('ouvert'); allerEtape(0); majVue('ouvert');
Object.assign(cam, { az: cible.az, el: cible.el, d: cible.d }); cam.c.copy(cible.c);
let tPrec = performance.now(), tAff = 0;
function pas(dt) {
  if (!etat.pause) { simuler(dt); hist.t += dt; if (hist.t > 0.25) { hist.t = 0; hist.d.push([etat.n1, etat.temp, puissance() / P_NOM]); if (hist.d.length > 200) hist.d.shift(); } }
  appliquer(etat.pause ? 0 : dt);
}
function boucle(t) {
  const dt = Math.min(0.05, (t - tPrec) / 1000); tPrec = t;
  pas(dt); majCam(dt); renderer.render(scene, camera); majReperes();
  if (t - tAff > 150) { afficher(); courbe(); tAff = t; }
  requestAnimationFrame(boucle);
}
afficher(); requestAnimationFrame(boucle);
window.__etat = etat;
window.__pique = (x, y) => { toucher(x, y); return choisie; };
window.__avance = n => { for (let i = 0; i < n; i++) { pas(0.05); majCam(0.05); } afficher(); };
window.__vue = majVue;
window.__setCam = v => { cible.az = cam.az = v.az; cible.el = cam.el = v.el; cible.d = cam.d = v.d; cible.c.set(...v.c); cam.c.set(...v.c); };
