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
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = T.SRGBColorSpace;

const scene = new T.Scene();
// fond : dégradé clair de studio, comme dans un logiciel de CAO
{
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#8fa6bd'); g.addColorStop(0.5, '#dfe7ee'); g.addColorStop(1, '#f4f6f8');
  c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; scene.background = t;
}
scene.fog = new T.Fog(0x59636c, 110, 420);
const camera = new T.PerspectiveCamera(38, 1, 0.8, 600);

const TAU = Math.PI * 2, TAU0 = TAU;
// ---------- environnement (reflets du métal) ----------
(function () {
  const s = new T.Scene();
  const g = new T.SphereGeometry(60, 32, 16), col = [], p = g.attributes.position;
  const a = new T.Color(0xffffff), b = new T.Color(0x565d66), c = new T.Color();
  for (let i = 0; i < p.count; i++) { c.copy(b).lerp(a, Math.min(1, Math.max(0, p.getY(i) / 60 * 0.5 + 0.5))); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const blanc = new T.MeshBasicMaterial({ color: 0xffffff });
  [[20, 30, 20, 26, 2, 26], [-35, 12, 10, 2, 22, 30], [10, 8, -40, 40, 16, 2], [-10, 40, -10, 6, 1, 50], [30, 40, -10, 6, 1, 50], [45, 6, 25, 2, 10, 20]].forEach(v => {
    const m = new T.Mesh(new T.BoxGeometry(v[3], v[4], v[5]), blanc); m.position.set(v[0], v[1], v[2]); s.add(m);
  });
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(s, 0.03).texture; scene.environmentIntensity = 1.15;
  pm.dispose();
})();
scene.add(new T.HemisphereLight(0xdfe8f2, 0x4a4038, 0.7));
const soleil = new T.DirectionalLight(0xffffff, 1.7);
soleil.position.set(16, 46, 30); soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -42, right: 42, top: 36, bottom: -36, near: 1, far: 150 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.14;
soleil.target.position.set(-1, -3, 2);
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
  peint: { color: 0x0b6db8, metalness: 0.1, roughness: 0.42 },       // bleu SEW (comme sur la photo du réducteur)
  peintSombre: { color: 0x095a9a, metalness: 0.12, roughness: 0.55 },
  acier: { color: 0xc3c8ce, metalness: 0.95, roughness: 0.25 },
  denture: { color: 0xd3d8dd, metalness: 0.92, roughness: 0.3 },
  rectif: { color: 0xd8dce0, metalness: 0.95, roughness: 0.22 },
  brut: { color: 0x969da4, metalness: 0.75, roughness: 0.5 },
  sombre: { color: 0x5a6068, metalness: 0.85, roughness: 0.45 },
  bronze: { color: 0x8a6a3a, metalness: 0.9, roughness: 0.35 },
  roul: { color: 0x9da3a9, metalness: 0.95, roughness: 0.2 },
  caoutchouc: { color: 0x17181a, metalness: 0, roughness: 0.85 },
  moteur: { color: 0x8a939b, metalness: 0.35, roughness: 0.6 },
  chassis: { color: 0x6a737b, metalness: 0.25, roughness: 0.62 },     // châssis mécano-soudé peint gris
  tole: { color: 0x0f78c2, metalness: 0.2, roughness: 0.45 },
  verre: { color: 0xdfe9ee, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.16 },
  inox: { color: 0xc7ccd0, metalness: 0.85, roughness: 0.35 }
};
// ---------- poussière de bauxite (rouge-brun) et faces de coupe hachurées ----------
const U = { uPous: { value: 0 }, uCoupe: { value: 0 }, uT: { value: 0 }, uAgit: { value: 0 } };
const planCoupe = new T.Plane(new T.Vector3(0, 0, -1), 3.3);
renderer.localClippingEnabled = true;
function habiller(sh) {
  sh.uniforms.uPous = U.uPous; sh.uniforms.uCoupe = U.uCoupe;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl; varying vec3 vNl;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl = position; vNl = normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vPl; varying vec3 vNl; uniform float uPous; uniform float uCoupe;
float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float br(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
float bru = br(vPl * .9) * .55 + br(vPl * 3.7) * .3 + br(vPl * 11.) * .15;
float pous = clamp(uPous * (smoothstep(.3, .95, normalize(vNl).y) * (.45 + .9 * bru) + .9 * smoothstep(.42, .75, bru) * (.25 + .75 * uPous)), 0., .93);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .105, .045) * (.75 + .5 * bru), pous);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .96, pous);')
    .replace('#include <opaque_fragment>', `if (uCoupe > .5 && !gl_FrontFacing) { float ha = step(.72, fract((gl_FragCoord.x + gl_FragCoord.y) / 11.)); outgoingLight = mix(vec3(.62, .13, .06), vec3(.95, .42, .2), ha); }
#include <opaque_fragment>`);
}
const matsPiece = {}, cache = {}, matsCarter = [];
function M(id, cle) {
  const k = id + ':' + cle;
  if (!cache[k]) {
    const PEINT = ['peint', 'peintSombre', 'tole', 'chassis', 'moteur'], USINE = ['acier', 'roul', 'inox'];
    const m = cle === 'denture' || cle === 'rectif'
      ? new T.MeshPhysicalMaterial({ ...BASE[cle], clearcoat: 0.7, clearcoatRoughness: 0.18 })     // film d'huile sur les dentures
      : PEINT.includes(cle) ? new T.MeshPhysicalMaterial({ ...BASE[cle], clearcoat: 0.55, clearcoatRoughness: 0.22 }) : new T.MeshStandardMaterial(BASE[cle]);    // peinture laquée vernie
    if (PEINT.includes(cle)) { m.bumpMap = TX_FONTE; m.bumpScale = cle === 'tole' ? 0.15 : 0.6; m.roughnessMap = TX_RUG; }
    if (USINE.includes(cle)) { m.roughnessMap = TX_USINE; m.bumpMap = TX_USINE; m.bumpScale = 0.25; }
    m.side = T.DoubleSide; m.userData.op = m.opacity; m.userData.tr = m.transparent;
    (matsPiece[id] = matsPiece[id] || []).push(m);
    if (['carterInf', 'carterSup', 'couvercles', 'visite'].includes(id) || k === 'ventilateur:tole' || k === 'ventilateur:sombre') matsCarter.push(m);
    if (PEINT.includes(cle) || matsCarter.includes(m)) m.onBeforeCompile = habiller;
    cache[k] = m;
  }
  return cache[k];
}
const matHuile = new T.MeshPhysicalMaterial({ color: 0xa86200, emissive: 0x2a1600, transparent: true, opacity: 0.78, roughness: 0.12, metalness: 0, envMapIntensity: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.08, side: T.DoubleSide, depthWrite: false });   // CLP HC 320 synthétique
matsPiece.huile = [matHuile];
matHuile.onBeforeCompile = sh => {            // surface agitée par le barbotage
  sh.uniforms.uCoupe = U.uCoupe;            // en coupe : ambre franc, sans reflets
  sh.fragmentShader = 'uniform float uCoupe;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'if (uCoupe > .5) { outgoingLight = gl_FrontFacing ? vec3(.72, .36, .04) : vec3(.5, .22, .015); diffuseColor.a = .9; }\n#include <opaque_fragment>');
  sh.uniforms.uT = U.uT; sh.uniforms.uAgit = U.uAgit;
  sh.vertexShader = 'uniform float uT; uniform float uAgit;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float hau = step(.5, normal.y) * uAgit; objectNormal = normalize(objectNormal + hau * vec3(cos(position.x * 2.6 - uT * 5.) + .6 * cos(position.x * 1.1 + position.z * 3. + uT * 3.), 0., cos(position.z * 2.9 + uT * 4.)) * 1.1);`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (position.y > 0.) transformed.y += uAgit * .5 * (sin(position.x * 2.6 - uT * 5.) + .6 * sin(position.x * 1.1 + position.z * 3. + uT * 3.));');
};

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
// Contour d'une denture en développante de cercle (angle de pression 20°, petit jeu de fonctionnement).
// Renvoie [angle, h] (h = hauteur par rapport au cercle primitif, en modules). x = déport ; zv = nombre de dents équivalent (roue conique : z / cos δ).
function contour(z, x = 0, zv = z, jeu = 0.008, tete = 1) {
  const p = TAU / z, rp = zv / 2, rb = rp * Math.cos(Math.PI / 9), inv = u => Math.tan(u) - u, pts = [], N = 8;
  const demi = r => { const e = Math.PI / (2 * zv) + 2 * x * Math.tan(Math.PI / 9) / zv + inv(Math.PI / 9) - inv(Math.acos(Math.min(1, rb / Math.max(r, rb)))); return e * zv / z - jeu * p; };
  const prof = [];
  for (let i = 0; i <= N; i++) { const h = -1.25 + x + (1.25 + tete) * i / N; prof.push([-Math.max(0.03 * p, demi(rp + h)) - (i === 0 ? 0.025 * p : 0), h]); }   // léger congé en pied
  for (let k = 0; k < z; k++) {
    const c = k * p;
    prof.forEach(([a, h]) => pts.push([c + a, h]));
    for (let j = N; j >= 0; j--) pts.push([c - prof[j][0], prof[j][1]]);
    pts.push([c + 0.5 * p, -1.25 + x]);
  }
  return pts;
}
// Construit une roue dentée. map(θ, r, t) -> [x, y, z] ; t ∈ [0,1] le long de la largeur.
function roueGeo(z, m, rp, rIn, map, nT, x, zv, jeu, tete) {
  const pts = contour(z, x, zv, jeu, tete).map(([a, h]) => [a, rp + h * m]);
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
  for (const t of [0, 1]) faces.forEach(f => tri(...(t ? f : [f[2], f[1], f[0]]).map(i => map(tous[i][0], tous[i][1], t, i >= pts.length))));   // face t = 0 retournée : normales vers l'extérieur
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// roue cylindrique hélicoïdale : largeur b, angle d'hélice beta (signé), centrée sur z = 0
function cylindrique(z, m, b, beta, rIn, x) {
  const rp = m * z / 2, tw = b * Math.tan(beta) / rp;
  return roueGeo(z, m, rp, rIn, (a, r, t) => { const aa = a + tw * (t - 0.5); return [r * Math.cos(aa), r * Math.sin(aa), b * (t - 0.5)]; }, 5, x);
}
const JEU_C = 0.03, TETE_C = 0.85;      // couple conique : jeu et saillie de tête (dents tronquées, comme sur un couple spiral réel)
// roue conique à denture spirale : grande extrémité (cercle primitif rp) en z = 0, sommet du cône en z = +aAx ; b = largeur ; tw = vrille de la denture
function conique(z, m, aAx, b, rIn, tw, x) {
  const rp = m * z / 2, L = Math.hypot(rp, aAx), k0 = 1 - b / L;
  return roueGeo(z, m, rp, rIn, (a, r, t, trou) => {
    const k = 1 - (1 - k0) * t, aa = trou ? a : a + tw * t, c = Math.cos(aa), s = Math.sin(aa);
    if (trou) return [rIn * c, rIn * s, aAx + k * (-aAx - 1.25 * m * rp / L)];
    const h = r - rp;
    return [k * (rp * c + h * aAx / L * c), k * (rp * s + h * aAx / L * s), aAx + k * (-aAx + h * rp / L)];
  }, 7, x, z * L / aAx, JEU_C, TETE_C);                                      // cos δ = aAx / L
}

// ---------- outils de construction ----------
// ex = décalage en vue éclatée ; o.ch = trajet de démontage (points de passage successifs, le dernier = pièce posée)
const groupes = [], cliquables = [];
function piece(id, parent, ex, ancre, o = {}) {
  const g = new T.Group(); g.userData.id = id; parent.add(g);
  if (o.pos) g.position.set(...o.pos);
  const pts = [[0, 0, 0], ...(o.ch || [ex])].map(p => new T.Vector3(...p)), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  groupes.push({ g, id, base: g.position.clone(), ex: new T.Vector3(...ex), ancre: new T.Vector3(...ancre), rep: o.rep !== false, pts, cum });
  return g;
}
const vCh = new T.Vector3();
function surTrajet(G, v) {          // position le long du trajet de démontage, v ∈ [0,1], départ et arrivée adoucis
  const L = G.cum[G.cum.length - 1], s = v * v * (3 - 2 * v) * L;
  for (let i = 1; i < G.pts.length; i++) if (s <= G.cum[i] || i === G.pts.length - 1) return vCh.lerpVectors(G.pts[i - 1], G.pts[i], L ? Math.min(1, (s - G.cum[i - 1]) / Math.max(1e-6, G.cum[i] - G.cum[i - 1])) : 0);
  return vCh.set(0, 0, 0);
}
function maille(g, geo, mat, x = 0, y = 0, z = 0, ombre = true) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = ombre;
  g.add(m); cliquables.push(m); return m;
}
const boite = (g, mat, x0, x1, y0, y1, z0, z1) => {        // pavé, à arêtes adoucies dès que l'épaisseur le permet
  const l = x1 - x0, h = y1 - y0, p = z1 - z0; let geo;
  if (Math.min(l, h, p) >= 0.25) { const f = new T.Shape(); f.moveTo(-l / 2, -h / 2); f.lineTo(l / 2, -h / 2); f.lineTo(l / 2, h / 2); f.lineTo(-l / 2, h / 2); f.closePath(); geo = extr(f, p, 0.05); }
  else geo = new T.BoxGeometry(l, h, p);
  return maille(g, geo, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};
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
// extrusion d'une forme 2D sur l'épaisseur e, centrée sur z = 0 ; ch = chanfrein
function extr(forme, e, ch = 0, seg = 32) {
  const g = new T.ExtrudeGeometry(forme, { depth: e - 2 * ch, bevelEnabled: ch > 0, bevelThickness: ch, bevelSize: ch, bevelOffset: -ch, bevelSegments: 2, curveSegments: seg });
  g.translate(0, 0, -(e - 2 * ch) / 2); return g;
}
const rond = (r, x = 0, y = 0) => new T.Path().absarc(x, y, r, 0, TAU, true);
function anneauZ(re, ri, e, ch = 0, trous = []) {           // disque percé (trous : [rayon, rayon d'implantation, nombre])
  const f = new T.Shape().absarc(0, 0, re, 0, TAU, false); if (ri) f.holes.push(rond(ri));
  trous.forEach(([r, rc, n]) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; f.holes.push(rond(r, rc * Math.cos(a), rc * Math.sin(a))); } });
  return extr(f, e, ch, 40);
}
const anneauX = (re, ri, e, ch) => anneauZ(re, ri, e, ch).rotateY(Math.PI / 2);
const racine = new T.Group(); scene.add(racine);
const YSOL = -12.2;                                       // sol de l'atelier (massif béton sous le châssis)

// ---------- roulements à rouleaux : bague extérieure fixe, cage à ≈ 0,43 × la vitesse, bague intérieure avec l'arbre ----------
const roulants = [];
function roulement(spin, arbre, z, ri, re, l) {
  const g = piece('roulements', spin.parent, [0, 0, 0], [0, 0, 0], { rep: false });
  const mr = M('roulements', 'roul'), mc = M('roulements', 'bronze'), e = re - ri, rr = e * 0.27, rm = (re + ri) / 2;
  maille(g, anneauZ(re, re - e * 0.23, l, 0.03), mr, 0, 0, z);
  const cage = new T.Group(), bi = new T.Group(); g.add(cage, bi);
  maille(bi, anneauZ(ri + e * 0.23, ri - 0.01, l, 0.03), mr, 0, 0, z);
  maille(cage, anneauZ(rm + rr * 0.45, rm - rr * 0.45, l * 0.8), mc, 0, 0, z);
  const n = Math.floor(TAU * rm / (rr * 2.45));
  for (let i = 0; i < n; i++) { const a = i / n * TAU; maille(cage, cylZ(rr, l * 0.86, 14), mr, rm * Math.cos(a), rm * Math.sin(a), z); }
  roulants.push({ cage, bi, arbre });
}

// ---------- arbre 1 : entrée (axe X, y = 0, z = ZA) ----------
// cadre « axe » : son z local = +X monde ; la rotation de l'arbre se fait autour de ce z local.
function cadreX(parent) { const a = new T.Group(); a.rotation.y = Math.PI / 2; parent.add(a); const s = new T.Group(); a.add(s); return s; }
const RB1 = 1.1, VRILLE = 0.62;                           // alésage de la cartouche d'entrée (le pignon conique passe dedans) ; vrille de la denture spirale
const gA1 = piece('arbre1', racine, [-5, 0, 0], [-2.0, 1.4, ZA], { pos: [0, 0, ZA], ch: [[-4.2, 0, 0], [-4.2, 0, 17], [-5, -10.75, 17]] });
const spin1 = cadreX(gA1);
{
  maille(spin1, conique(z1, MB, R2, 0.7, 0.42, VRILLE, 0.35), M('arbre1', 'rectif'), 0, 0, -R2);
  maille(spin1, cylZ(0.5, 3.1), M('arbre1', 'acier'), 0, 0, -R2 - 1.4);
  maille(spin1, cylZ(0.72, 0.3), M('arbre1', 'acier'), 0, 0, -R2 - 0.2);
  maille(spin1, cylZ(0.42, 2.1), M('arbre1', 'acier'), 0, 0, -5.6);
  boite(spin1, M('arbre1', 'sombre'), -0.07, 0.07, 0.36, 0.48, -6.6, -5.5);
  roulement(spin1, 1, -3.0, 0.5, RB1, 0.55); roulement(spin1, 1, -3.95, 0.5, RB1, 0.55);
  const g = piece('couvercles', spin1.parent, [0, 0, 0], [0, 0, 0], { rep: false });       // couvercle de la cartouche d'entrée
  maille(g, anneauZ(1.38, 0.5, 0.2, 0.04), M('couvercles', 'peint'), 0, 0, -4.55);
  vis(g, M('couvercles', 'sombre'), 8, 1.22, 0.1, 0, 0, -4.7, 'z', 0.12);
}

// ---------- ventilateur + capot ----------
const gVent = piece('ventilateur', racine, [-9.6, 0, 0], [-4.8, 5.9, ZA], { pos: [0, 0, ZA], ch: [[-3.5, 0, 0], [-3.5, 0, 17], [-12, -5.95, 17]] });
const spinV = cadreX(gVent), palesCassables = [], R_VENT = 4.3;
{
  // hélice de grand diamètre calée sur l'arbre d'entrée (8 pales vrillées et cambrées)
  const mv = new T.MeshStandardMaterial({ color: 0xd3d8dc, metalness: 0.55, roughness: 0.38, side: T.DoubleSide });
  (matsPiece.ventilateur = matsPiece.ventilateur || []).push(mv);
  maille(spinV, anneauZ(0.95, 0.42, 0.6, 0.05), mv, 0, 0, -5.12); maille(spinV, cylZ(0.62, 0.16), M('ventilateur', 'sombre'), 0, 0, -5.46);
  for (let i = 0; i < 8; i++) {
    const p = new T.BoxGeometry(R_VENT - 0.8, 0.05, 1, 12, 1, 6), q = p.attributes.position;
    for (let k = 0; k < q.count; k++) {
      const u = q.getX(k) / (R_VENT - 0.8) + 0.5, r = 0.8 + u * (R_VENT - 0.8), corde = 0.95 + 0.75 * Math.sin(u * 2.2), cal = 0.85 - 0.45 * u;   // corde et calage variables du pied au bout
      const w = q.getZ(k) * corde, h = q.getY(k) + 0.12 * (1 - 4 * q.getZ(k) ** 2), a = Math.PI / 2 - cal;
      q.setXYZ(k, r, w * Math.sin(a) + h * Math.cos(a), (w * Math.cos(a) - h * Math.sin(a)) * 0.8);
    }
    p.computeVertexNormals(); p.rotateZ(i / 8 * TAU);
    const pale = maille(spinV, p, mv, 0, 0, -5.12); pale.userData.seul = true;
    if (i % 2 === 1 || i === 2) palesCassables.push(pale);     // pales arrachées quand on provoque la panne « ventilateur cassé »
    if (i === 0) { const rep = new T.Mesh(p, new T.MeshStandardMaterial({ color: 0xf0a020, roughness: 0.5, side: T.DoubleSide })); rep.position.z = -5.125; rep.scale.set(1.002, 1.002, 1.06); spinV.add(rep); }   // pale repère peinte : on voit la rotation
  }
}
const gCapot = new T.Group(); gVent.add(gCapot);
{
  // capot en tôle presque aussi haut que le réducteur, devant la face d'entrée du carter
  const mt = M('ventilateur', 'tole'), grille = M('ventilateur', 'sombre');
  const x0 = -5.75, x1 = XG - 0.36, y0 = -6.1, y1 = 5.6, zr = -3.55 - ZA, zv = 7.2 - ZA, ep = 0.1;   // repère local du groupe (z = 0 sur l'axe d'entrée)
  boite(gCapot, mt, x0, x1, y1 - ep, y1, zr, zv); boite(gCapot, mt, x0, x1, y0, y0 + ep, zr, zv);
  boite(gCapot, mt, x0, x1, y0, y1, zr, zr + ep); boite(gCapot, mt, x0, x1, y0, y1, zv - ep, zv);
  // face avant : tôle à ouverture ronde + grille à anneaux concentriques (on voit l'hélice tourner)
  const f = new T.Shape(); f.moveTo(zr, y0); f.lineTo(zv, y0); f.lineTo(zv, y1); f.lineTo(zr, y1); f.closePath(); f.holes.push(rond(R_VENT + 0.08));
  maille(gCapot, extr(f, ep, 0, 48).rotateY(-Math.PI / 2), mt, x0 + ep / 2, 0, 0);
  const tore = (r, e) => new T.TorusGeometry(r, e, 6, 64).rotateY(Math.PI / 2);
  for (let r = 1.0; r < R_VENT; r += 0.42) maille(gCapot, tore(r, 0.028), grille, x0, 0, 0, false);
  maille(gCapot, tore(R_VENT + 0.1, 0.07), grille, x0, 0, 0, false);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, m = maille(gCapot, new T.BoxGeometry(0.05, 0.09, R_VENT - 0.9), grille, x0 + 0.03, Math.sin(a) * (R_VENT + 1.1) / 2, Math.cos(a) * (R_VENT + 1.1) / 2, false); m.rotation.x = -a; }
  [[y0 + 0.25, zr + 0.25], [y0 + 0.25, zv - 0.25], [y1 - 0.25, zr + 0.25], [y1 - 0.25, zv - 0.25]].forEach(([y, z]) => maille(gCapot, cylX(0.12, 0.12, 6), grille, x0 - 0.05, y, z, false));
}

// ---------- accouplement d'entrée ----------
const gAccE = piece('accEntree', racine, [-11, 0, 0], [-6.6, 1.9, ZA], { pos: [0, 0, ZA], ch: [[-1.6, 0, 0], [-1.6, 0, 11], [-3, -10.9, 11]] });
const spinAE = cadreX(gAccE);
{
  const m1 = M('accEntree', 'brut'), mc = M('accEntree', 'caoutchouc');
  maille(spinAE, anneauZ(1.25, 0.42, 0.5, 0.05), m1, 0, 0, -6.35); maille(spinAE, anneauZ(1.25, 0.42, 0.5, 0.05), m1, 0, 0, -7.05);
  maille(spinAE, anneauZ(0.78, 0.42, 0.4, 0.04), m1, 0, 0, -6.0);  maille(spinAE, anneauZ(0.78, 0.42, 0.8, 0.04), m1, 0, 0, -7.6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; maille(spinAE, cylZ(0.17, 0.3), mc, Math.cos(a) * 0.95, Math.sin(a) * 0.95, -6.7, false); }
}

// ---------- moteur (taille réelle ≈ 500 kW, 4 pôles : hauteur d'axe 400 mm) ----------
const gMot = piece('moteur', racine, [-13.5, 0, 0], [-13, 5.6, ZA], { ch: [[-5, 0, 0]] });
{
  const mm = M('moteur', 'moteur'), ms = M('moteur', 'sombre');
  maille(gMot, cylX(3.4, 10.2, 72), mm, -14.6, 0, ZA);
  for (let i = 0; i < 52; i++) { const a = i / 52 * TAU; if (Math.sin(a) < -0.86 || Math.sin(a) > 0.93) continue; maille(gMot, new T.BoxGeometry(9.8, 0.42, 0.09), mm, -14.6, Math.sin(a) * 3.58, ZA + Math.cos(a) * 3.58).rotation.x = Math.PI / 2 - a; }
  [-9.3, -19.9].forEach(x => maille(gMot, anneauX(3.75, 0.5, 0.6, 0.1), mm, x, 0, ZA));                         // flasques
  vis(gMot, ms, 8, 3.5, 0.13, -8.95, 0, ZA, 'x', 0.14);
  maille(gMot, anneauX(1.7, 0.5, 0.5, 0.1), mm, -8.85, 0, ZA);                                                 // chapeau de palier
  maille(gMot, cylX(0.42, 2.2), M('moteur', 'acier'), -8.2, 0, ZA);
  maille(gMot, cylX(3.8, 2.3, 64), M('moteur', 'tole'), -21.3, 0, ZA);                                         // capot de ventilation
  for (let r = 0.5; r < 3.5; r += 0.45) { const t = new T.TorusGeometry(r, 0.05, 6, 48).rotateY(Math.PI / 2); maille(gMot, t, ms, -22.46, 0, ZA, false); }
  boite(gMot, mm, -14.2, -10.6, 3.2, 5.0, ZA - 1.5, ZA + 1.5); boite(gMot, ms, -14.3, -10.5, 5.0, 5.14, ZA - 1.6, ZA + 1.6);   // boîte à bornes
  [ZA + 1.75].forEach(z => [-13.2, -11.6].forEach(x => maille(gMot, cylZ(0.38, 0.5, 20), ms, x, 4.0, z)));      // presse-étoupes
  [-2.75, 2.75].forEach(dz => { boite(gMot, mm, -18.6, -10.4, -4.0, -3.55, ZA + dz - 0.7, ZA + dz + 0.7); [-18.1, -14.5, -10.9].forEach(x => boite(gMot, mm, x - 0.12, x + 0.12, -3.6, -2.0, ZA + dz - 0.6, ZA + dz + 0.6)); [-17.4, -11.6].forEach(x => maille(gMot, new T.CylinderGeometry(0.26, 0.26, 0.3, 6), ms, x, -3.42, ZA + dz * 1.08)); });   // pattes
  [-17.8].forEach(x => maille(gMot, new T.TorusGeometry(0.45, 0.13, 10, 24), ms, x, 4.0, ZA));                  // anneau de levage
}

// ---------- arbres 2, 3, 4 (axes Z) ----------
const RB = { 2: 1.02, 3: 1.3, 4: 2.04 }, ZP = [ZAR - 0.2, ZAV + 0.2], LP = 0.8;          // rayon des alésages, plan des roulements (au milieu des parois), largeur
function arbreZ(id, x, ex, ancre, ch) { const g = piece(id, racine, ex, ancre, { pos: [x, 0, 0], ch }); const s = new T.Group(); g.add(s); return [g, s]; }
const [gA2, spin2] = arbreZ('arbre2', X2, [-2.5, 8.5, 0], [0, 2.6, 1.8], [[0, 11, 0], [-4.5, 11, 20], [-4.5, YSOL + 2.75, 20]]);
{
  const md = M('arbre2', 'denture'), ma = M('arbre2', 'acier'), mb = M('arbre2', 'brut');
  maille(spin2, conique(z2, MB, R1, 0.7, 1.45, -VRILLE * z1 / z2, -0.35), md, 0, 0, ZA - R1).rotation.z = Math.PI + Math.PI / z2;
  maille(spin2, anneauZ(1.62, 0.5, 0.3, 0.04), mb, 0, 0, ZA - R1 - 0.12); vis(spin2, M('arbre2', 'sombre'), 10, 1.3, 0.09, 0, 0, ZA - R1 + 0.08, 'z', 0.12);
  maille(spin2, cylZ(0.95, 0.5, 40), mb, 0, 0, ZA - R1 - 0.42);
  maille(spin2, cylindrique(z3, M2, 1.1, 0.21, 0.3, 0.2), md, 0, 0, 0.55);
  maille(spin2, cylZ(0.55, 8.1), ma, 0, 0, 0.65); maille(spin2, cylZ(0.68, 1.1), ma, 0, 0, -2.0); maille(spin2, cylZ(0.68, 1.3), ma, 0, 0, 3.2);
  ZP.forEach(z => roulement(spin2, 2, z, 0.55, RB[2], LP));
}
const [gA3, spin3] = arbreZ('arbre3', X3, [0, 8.5, 0], [0, 3.5, 0.55], [[0, 12, 0], [-1.9, 12, 20], [-1.9, YSOL + 3.7, 20]]);
{
  const md = M('arbre3', 'denture'), ma = M('arbre3', 'acier'), mb = M('arbre3', 'brut');
  maille(spin3, cylindrique(z4, M2, 1.0, -0.21, 2.65, -0.2), md, 0, 0, 0.55).rotation.z = Math.PI + Math.PI / z4;
  maille(spin3, anneauZ(2.68, 0.65, 0.36, 0.03, [[0.44, 1.85, 6]]), mb, 0, 0, 0.55);         // voile réellement percé
  maille(spin3, cylZ(1.1, 1.0), mb, 0, 0, 0.55);
  maille(spin3, cylindrique(z5, M3, 1.6, -0.2, 0.3), md, 0, 0, -1.15);
  maille(spin3, cylZ(0.7, 8.1), ma, 0, 0, 0.65); maille(spin3, cylZ(0.85, 2.6), ma, 0, 0, 2.5);
  ZP.forEach(z => roulement(spin3, 3, z, 0.7, RB[3], LP));
}
const [gA4, spin4] = arbreZ('arbre4', X4, [4, 8.5, 0], [0, 6.6, -1.1], [[0, 14, 0], [0, 14, 20], [0, YSOL + 6.55, 20]]);
{
  const md = M('arbre4', 'denture'), ma = M('arbre4', 'acier'), mb = M('arbre4', 'brut');
  maille(spin4, cylindrique(z6, M3, 1.55, 0.2, 5.4), md, 0, 0, -1.15).rotation.z = Math.PI + Math.PI / z6;
  maille(spin4, anneauZ(5.43, 1.0, 0.42, 0.04, [[0.95, 3.6, 6]]), mb, 0, 0, -1.15);          // voile réellement percé de 6 trous
  maille(spin4, cylZ(1.8, 1.6, 48), mb, 0, 0, -1.15);
  maille(spin4, cylZ(1.1, 8.1), ma, 0, 0, 0.65); maille(spin4, cylZ(1.3, 3.2), ma, 0, 0, 2.1);
  maille(spin4, cylZ(0.95, 3.4), ma, 0, 0, -4.9);
  boite(spin4, M('arbre4', 'sombre'), -0.13, 0.13, 0.84, 1.06, -6.4, -4.1);    // clavette
  ZP.forEach(z => roulement(spin4, 4, z, 1.1, RB[4], LP));
}

// ---------- accouplement de sortie ----------
const gAccS = piece('accSortie', racine, [0, 0, -8], [2.6, 2.0, -5.0], { pos: [X4, 0, 0], ch: [[0, 0, -6], [12.5, 0, -6], [12.5, YSOL + 2.4, -6]] });
const spinAS = new T.Group(); gAccS.add(spinAS);
{
  const m1 = M('accSortie', 'brut'), mv = M('accSortie', 'sombre');
  maille(spinAS, anneauZ(1.55, 0.95, 1.0, 0.06), m1, 0, 0, -4.75);
  maille(spinAS, anneauZ(2.35, 0.95, 0.4, 0.05), m1, 0, 0, -5.4);
  maille(spinAS, anneauZ(2.35, 0.95, 0.4, 0.05), m1, 0, 0, -5.85);
  maille(spinAS, cylZ(1.55, 1.1, 48), m1, 0, 0, -6.6);
  maille(spinAS, cylZ(1.0, 3.0), M('accSortie', 'acier'), 0, 0, -8.4);
  vis(spinAS, mv, 10, 1.95, 0.14, 0, 0, -5.13, 'z', 0.15);
  vis(spinAS, mv, 10, 1.95, 0.14, 0, 0, -6.12, 'z', 0.15);
}

// ---------- carter (deux moitiés, vrais demi-alésages au plan de joint) ----------
const gInf = piece('carterInf', racine, [0, 0, 0], [13.5, -3.2, ZAV + 0.6]);
const gSup = piece('carterSup', racine, [0, 17.5, 0], [16, 5.8, ZAV + 0.5], { ch: [[0, 13, 0], [0, 13, -20], [0, YSOL + 0.65, -20]] });
const BOSS = [[X2, 1.45, RB[2]], [X3, 1.74, RB[3]], [X4, 2.5, RB[4]]];         // bossages de paliers (x, rayon extérieur, alésage)
const RC = 0.35;                                                               // rayon des angles verticaux
const Z0 = ZAR - EP, Z1 = ZAV + EP;                                            // faces extérieures
function moitie(g, mat, h) {                    // h = hauteur signée : YB (carter inférieur) ou YBB (carter supérieur)
  const bas = h < 0, sens = bas;                // sens de parcours des arcs
  // forme d'une paroi u ∈ [a, b], entre le plan de joint et h, entaillée de demi-alésages
  const paroi = (a, b, al) => { const f = new T.Shape(); f.moveTo(a, h); f.lineTo(b, h); f.lineTo(b, 0); [...al].sort((p, q) => q[0] - p[0]).forEach(([u, r]) => { f.lineTo(u + r, 0); f.absarc(u, 0, r, 0, Math.PI, sens); }); f.lineTo(a, 0); f.closePath(); return extr(f, EP, 0, 32); };
  const al = BOSS.map(([x, , r]) => [x, r]);
  maille(g, paroi(XG + RC, XD - RC, al), mat, 0, 0, Z0 + EP / 2); maille(g, paroi(XG + RC, XD - RC, al), mat, 0, 0, Z1 - EP / 2);
  maille(g, paroi(Z0 + RC, Z1 - RC, [[ZA, RB1]]).rotateY(-Math.PI / 2), mat, XG + EP / 2, 0, 0); maille(g, paroi(Z0 + RC, Z1 - RC, []).rotateY(-Math.PI / 2), mat, XD - EP / 2, 0, 0);
  // angles verticaux arrondis
  [[XD - RC, Z1 - RC, 0], [XG + RC, Z1 - RC, 1], [XG + RC, Z0 + RC, 2], [XD - RC, Z0 + RC, 3]].forEach(([x, z, k]) => {
    const f = new T.Shape(), a = k * Math.PI / 2; f.absarc(0, 0, RC, a, a + Math.PI / 2, false); f.absarc(0, 0, RC - EP, a + Math.PI / 2, a, true); f.closePath();
    maille(g, extr(f, Math.abs(h), 0, 8).rotateX(Math.PI / 2), mat, x, h / 2, z);
  });
  // fond / dessus plat à bords arrondis
  { const f = new T.Shape(); f.absarc(XD - RC, Z1 - RC, RC, 0, Math.PI / 2); f.absarc(XG + RC, Z1 - RC, RC, Math.PI / 2, Math.PI); f.absarc(XG + RC, Z0 + RC, RC, Math.PI, Math.PI * 1.5); f.absarc(XD - RC, Z0 + RC, RC, Math.PI * 1.5, TAU); f.closePath();
    maille(g, extr(f, EP, 0.07, 10).rotateX(Math.PI / 2), mat, 0, h - Math.sign(h) * EP / 2, 0); }
  // segments [a, b] libres entre les bossages, à la cote y
  const libres = (a, b, y, bos) => { const c = bos.filter(([, r]) => Math.abs(y) < r + 0.1).map(([u, r]) => { const w = Math.sqrt((r + 0.1) ** 2 - y * y); return [u - w, u + w]; }).sort((p, q) => p[0] - q[0]); const s = []; let u = a; c.forEach(([p, q]) => { if (p > u) s.push([u, p]); u = Math.max(u, q); }); if (u < b) s.push([u, b]); return s.filter(([p, q]) => q - p > 0.12); };
  const bE = [[ZA, 1.4]];
  // ailettes de refroidissement horizontales, interrompues par les bossages
  for (let y = 0.85; y < Math.abs(h) - 0.3; y += 0.46) {
    if (bas && y > 6.1) break;
    const Y = Math.sign(h) * y;
    libres(XG + RC, XD - RC, Y, BOSS).forEach(([a, b]) => { boite(g, mat, a, b, Y - 0.05, Y + 0.05, Z0 - 0.38, Z0); boite(g, mat, a, b, Y - 0.05, Y + 0.05, Z1, Z1 + 0.38); });
  }
  // bride du plan de joint
  const j0 = bas ? -0.4 : 0, j1 = bas ? 0 : 0.4;
  libres(XG - 0.3, XD + 0.3, 0.2, BOSS).forEach(([a, b]) => { boite(g, mat, a, b, j0, j1, Z0 - 0.45, Z0 + 0.02); boite(g, mat, a, b, j0, j1, Z1 - 0.02, Z1 + 0.45); });
  libres(Z0, Z1, 0.2, bE).forEach(([a, b]) => boite(g, mat, XG - 0.3, XG + 0.02, j0, j1, a, b)); boite(g, mat, XD - 0.02, XD + 0.3, j0, j1, Z0, Z1);
  // demi-bossages de paliers (demi-anneaux)
  BOSS.forEach(([x, R, r]) => [ZAR - 0.2, ZAV + 0.2].forEach(z => {
    const f = new T.Shape(), a = bas ? -Math.PI : Math.PI; f.absarc(0, 0, R, 0, a, bas); f.absarc(0, 0, r, a, 0, !bas); f.closePath();
    maille(g, extr(f, 1.1, 0, 32), mat, x, 0, z);
  }));
}
{
  const mi = M('carterInf', 'peint'), mp = M('carterInf', 'peintSombre'), mv = M('carterInf', 'sombre');
  moitie(gInf, mi, YB);
  // pattes de fixation avec goussets
  [[-2.8, 0.2], [5.4, 8.4], [15.8, 19.0]].forEach(([a, b]) => [[Z0, -1], [Z1, 1]].forEach(([z, s]) => {
    boite(gInf, mp, a, b, YB, YB + 0.7, Math.min(z, z + s * 1.2), Math.max(z, z + s * 1.2));
    [a + 0.12, b - 0.12].forEach(x => { const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(s * 1.1, 0); f.lineTo(0, 1.6); f.closePath(); maille(gInf, extr(f, 0.2).rotateY(-Math.PI / 2), mp, x, YB + 0.7, z); });
    maille(gInf, new T.CylinderGeometry(0.3, 0.3, 0.3, 6), mv, (a + b) / 2, YB + 0.85, z + s * 0.72); maille(gInf, new T.CylinderGeometry(0.17, 0.17, 0.5, 12), M('carterInf', 'acier'), (a + b) / 2, YB + 1.05, z + s * 0.72);
  }));
  maille(gInf, anneauX(1.4, RB1, 1.2, 0), mi, XG - 0.6, 0, ZA);                 // cartouche de l'arbre d'entrée (anneau complet)
}
{
  moitie(gSup, M('carterSup', 'peint'), YBB);                                  // carter supérieur plat : même hauteur sur toute la longueur (comme le réducteur réel)
  const mo = M('carterSup', 'peintSombre'), mv = M('carterSup', 'sombre');
  [[XG + 1.2, ZAR + 0.8], [XG + 1.2, ZAV - 0.8], [XD - 1.5, ZAR + 0.8], [XD - 1.5, ZAV - 0.8]].forEach(([x, z]) => { maille(gSup, new T.CylinderGeometry(0.42, 0.42, 0.14, 20), mo, x, YBB + 0.07, z); maille(gSup, new T.TorusGeometry(0.42, 0.13, 10, 28), mo, x, YBB + 0.6, z); });   // 4 anneaux de levage
  // vis du plan de joint (elles partent avec le carter supérieur)
  for (let x = XG + 0.4; x < XD + 0.1; x += 1.3) {
    if (BOSS.some(([bx, br]) => Math.abs(x - bx) < br + 0.25)) continue;
    [Z0 - 0.23, Z1 + 0.23].forEach(z => { maille(gSup, new T.CylinderGeometry(0.17, 0.17, 0.05, 16), M('carterSup', 'acier'), x, 0.42, z, false); maille(gSup, new T.CylinderGeometry(0.14, 0.14, 0.2, 6), mv, x, 0.54, z, false); });
  }
}
// trappe de visite + reniflard
const gVis = piece('visite', racine, [0, 21, 0], [12.3, YBB + 0.9, 0.3], { ch: [[0, 4, 0], [17, 4, 10], [17, YSOL - YBB + 0.02, 10]] });
{
  const mt = M('visite', 'tole'), ms = M('visite', 'sombre');
  boite(gVis, mt, 9.6, 15.2, YBB, YBB + 0.18, -1.6, 2.9);
  for (let i = 0; i < 12; i++) { const t = i / 12, x = t < 0.5 ? 9.9 + t * 2 * 5.0 : 9.9 + (t - 0.5) * 2 * 5.0; maille(gVis, new T.CylinderGeometry(0.13, 0.13, 0.12, 6), ms, x, YBB + 0.24, t < 0.5 ? -1.35 : 2.65, false); }
  maille(gVis, new T.CylinderGeometry(0.22, 0.22, 0.5, 16), M('visite', 'acier'), 13.8, YBB + 0.43, 0.6);
  maille(gVis, new T.CylinderGeometry(0.45, 0.32, 0.55, 16), ms, 13.8, YBB + 0.95, 0.6);
}
// couvercles de paliers (deux faces) : chacun se pose debout devant ou derrière la machine
const COUV = [[X2, 1.4, 1.2, 8, 0.55, -2], [X3, 1.7, 1.5, 10, 0.7, 0], [X4, 2.45, 2.25, 14, 0.96, 0]];      // x, rayon, rayon des vis, nombre, arbre, décalage au sol
[[ZAV, 1], [ZAR, -1]].forEach(([zp, sg]) => COUV.forEach(([x, r, rv, n, ra, dx], k) => {
  const g = piece('couvercles', racine, [0, 0, sg * 3.5], sg > 0 ? [0, 1.9, ZAV + 1.3] : [0, 1.6, ZAR - 1.3], { rep: k === 1 && sg > 0, pos: [x, 0, 0], ch: [[0, 0, sg * 5.5], [dx, YSOL + r, sg * 5.5]] });
  const mc = M('couvercles', 'peint'), mv = M('couvercles', 'sombre'), z0 = zp + sg * 0.75, sortie = sg < 0 && x === X4;
  maille(g, anneauZ(r, sortie ? ra : 0, 0.24, 0.05), mc, 0, 0, z0 + sg * 0.12);
  maille(g, anneauZ(RB[k + 2] * 0.72, sortie ? ra : 0, 0.24, 0.06), sortie ? mv : mc, 0, 0, z0 + sg * 0.33);  // bossage, ou joint à lèvres côté sortie
  vis(g, mv, n, rv, 0.12, 0, 0, z0 + sg * 0.3, 'z', 0.14);
}));
// voyant de niveau, vidange, plaque (paroi droite x = XD)
const gNiv = piece('niveau', racine, [2.5, 0, 0], [XD + 0.5, -3.1, 2.9]);
{
  boite(gNiv, M('niveau', 'sombre'), XD, XD + 0.25, -6.3, -2.6, 2.55, 3.25);
  boite(gNiv, M('niveau', 'verre'), XD + 0.3, XD + 0.33, -6.05, -2.85, 2.7, 3.1);
  var nivVoyant = boite(gNiv, new T.MeshStandardMaterial({ color: 0xa05a00, emissive: 0x4a2400, roughness: 0.3 }), XD + 0.22, XD + 0.29, -6.05, Y_HUILE, 2.74, 3.06); nivVoyant.userData.seul = true;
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
const gVid = piece('vidange', racine, [2.5, 0, 0], [XD + 0.9, -6.4, -1.5], { ch: [[1.2, 0.3, 0], [1.2, 0.3, -2.4], [0, -0.25, -2.4]] });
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
const bain = maille(gHuile, new T.BoxGeometry(XD - XG - 2 * EP - 0.02, Y_HUILE - YB - EP, ZAV - ZAR - 0.02, 70, 1, 22), matHuile, (XG + XD) / 2, (YB + EP + Y_HUILE) / 2, (ZAR + ZAV) / 2, false);
bain.renderOrder = 5; bain.userData.seul = true;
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
  if (cote !== null) { d.z = cote + (alea() - 0.5) * 0.4; d.y = -5.8 + alea() * 11.5; }
  else { d.y = r < 0.9 ? YBB + 0.5 + alea() * 0.4 : -6.9; d.z = ZAR + alea() * (ZAV - ZAR); }
  d.v = 0.8 + alea() * 0.4;
}
adat.forEach(d => { nouvelAir(d); d.x = -4 + alea() * (XD + 5); });
// bac de récupération de 300 L (1,0 × 0,6 × 0,5 m), jet de vidange (parabole) et jet de remplissage
const bac = new T.Group(); racine.add(bac);
const BX0 = XD + 1.9, BX1 = XD + 7.9, BZ0 = -6.5, BZ1 = 3.5, matBac = matHuile.clone(); matBac.opacity = 0.92;
const surfBac = new T.Mesh(new T.PlaneGeometry(BX1 - BX0 - 0.2, BZ1 - BZ0 - 0.2).rotateX(-Math.PI / 2), matBac);
{
  const mb = new T.MeshStandardMaterial({ color: 0xb98a18, metalness: 0.25, roughness: 0.55 }), b = (x0, x1, y0, y1, z0, z1) => { const m = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mb); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; bac.add(m); };
  const y0 = YSOL, y1 = YSOL + 5;
  b(BX0, BX1, y0, y0 + 0.1, BZ0, BZ1); b(BX0, BX0 + 0.1, y0, y1, BZ0, BZ1); b(BX1 - 0.1, BX1, y0, y1, BZ0, BZ1); b(BX0, BX1, y0, y1, BZ0, BZ0 + 0.1); b(BX0, BX1, y0, y1, BZ1 - 0.1, BZ1);
  [[BX0 - 0.12, BX0 + 0.12, BZ0, BZ1], [BX1 - 0.12, BX1 + 0.12, BZ0, BZ1], [BX0, BX1, BZ0 - 0.12, BZ0 + 0.12], [BX0, BX1, BZ1 - 0.12, BZ1 + 0.12]].forEach(([a, c, d, e]) => b(a, c, y1 - 0.2, y1, d, e));
  surfBac.position.set((BX0 + BX1) / 2, y0, (BZ0 + BZ1) / 2); bac.add(surfBac);
}
const matJet = new T.MeshStandardMaterial({ color: 0xd39a2a, emissive: 0x3a2200, roughness: 0.1, transparent: true, opacity: 0.88 });
const jet = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([0, 0.2, 0.4, 0.6, 0.8, 1].map(t => new T.Vector3(XD + 0.05 + 3.6 * t, -6.35 - 5.5 * t * t, -1.5))), 32, 0.16, 10), matJet);
racine.add(jet);
const jetRemp = new T.Group(); racine.add(jetRemp);
{
  const c = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 3.2, 10), matJet); c.position.set(13.8, YBB + 2.6, 0.6); jetRemp.add(c);
  const e = new T.Mesh(new T.CylinderGeometry(0.7, 0.12, 0.9, 24, 1, true), new T.MeshStandardMaterial({ color: 0x9aa1a8, metalness: 0.8, roughness: 0.35, side: T.DoubleSide }));
  e.position.set(13.8, YBB + 4.4, 0.6); jetRemp.add(e);
}

// ---------- châssis, massif béton et atelier ----------
const atelier = new T.Group(); scene.add(atelier);
{
  const mc = M('chassis', 'chassis'), XC0 = -28.2, XC1 = XD + 1.0;
  boite(racine, mc, XC0, XC1, YB - 0.7, YB, ZAR - 2.0, ZAV + 2.0);
  [ZA - 2.75, ZA + 2.75].forEach(z => { boite(racine, mc, -27.8, -9.4, YB, YB + 0.25, z - 0.9, z + 0.9); boite(racine, mc, -27.8, -9.4, -4.3, -4.0, z - 0.9, z + 0.9); boite(racine, mc, -27.8, -9.4, YB, -4.0, z - 0.15, z + 0.15); for (let x = -27; x < -9.5; x += 2.9) boite(racine, mc, x - 0.1, x + 0.1, YB, -4.0, z - 0.85, z + 0.85); });   // longerons en I du moteur
  [-27.4, -9.8].forEach(x => boite(racine, mc, x - 0.15, x + 0.15, YB, -4.3, ZA - 2.75, ZA + 2.75));
  const beton = (n2, rx, ry) => { const t = texBruit(512, (c, n) => {
    c.fillStyle = n2; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 26000; i++) { const v = 70 + alea() * 80 | 0; c.fillStyle = `rgba(${v},${v - 3},${v - 9},0.16)`; c.fillRect(alea() * n, alea() * n, 1 + alea() * 2, 1 + alea() * 2); }
    for (let i = 0; i < 26; i++) { const x = alea() * n, y = alea() * n, r = 30 + alea() * 80, g = c.createRadialGradient(x, y, 0, x, y, r), s = alea() < 0.5; g.addColorStop(0, s ? 'rgba(40,34,28,0.13)' : 'rgba(150,88,56,0.13)'); g.addColorStop(1, 'rgba(60,50,40,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n); }
  }); t.colorSpace = T.SRGBColorSpace; t.repeat.set(rx, ry); return t; };
  const fixe = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; atelier.add(m); return m; };
  const massif = new T.MeshStandardMaterial({ map: beton('#8d8a84', 3, 1), roughness: 0.95 });
  fixe(new T.BoxGeometry(XC1 - XC0 + 0.8, YB - 0.7 - YSOL, ZAV - ZAR + 5.2), massif, (XC0 + XC1) / 2, (YB - 0.7 + YSOL) / 2, (ZAV + ZAR) / 2).castShadow = true; scene.add(atelier.children[0]);
  const sol = fixe(new T.PlaneGeometry(280, 280), new T.MeshStandardMaterial({ map: beton('#7d7b76', 5, 5), roughness: 0.82, metalness: 0 }), 0, YSOL, 0); sol.rotation.x = -Math.PI / 2;
  // marquage jaune de la zone de sécurité
  const mj = new T.MeshStandardMaterial({ color: 0xd9a514, roughness: 0.7 }), xa = -33, xb = 34, za = -29, zb = 30;
  [[(xa + xb) / 2, za, xb - xa, 0.5], [(xa + xb) / 2, zb, xb - xa, 0.5], [xa, (za + zb) / 2, 0.5, zb - za], [xb, (za + zb) / 2, 0.5, zb - za]].forEach(([x, z, l, p]) => fixe(new T.BoxGeometry(l, 0.02, p), mj, x, YSOL + 0.012, z));
  // murs : soubassement béton, bardage nervuré, bandeau vitré lumineux (visibles seulement de l'intérieur)
  const dessin = lum => texBruit(512, (c, n) => {
    c.fillStyle = lum ? '#000' : '#5d666e'; c.fillRect(0, 0, n, n);
    if (!lum) { for (let x = 0; x < n; x += 16) { c.fillStyle = 'rgba(0,0,0,0.20)'; c.fillRect(x, 0, 4, n); c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(x + 6, 0, 4, n); } c.fillStyle = '#77736c'; c.fillRect(0, n * 0.8, n, n * 0.2); c.fillStyle = 'rgba(150,80,45,0.25)'; c.fillRect(0, n * 0.92, n, n * 0.08); }
    for (let k = 0; k < 4; k++) { c.fillStyle = lum ? '#8fa3b4' : '#c9d8e4'; c.fillRect(k * n / 4 + 8, n * 0.16, n / 4 - 16, n * 0.2); }
  });
  const H = 78, D = 134, tm = dessin(false), te = dessin(true); tm.repeat.set(4, 1); te.repeat.set(4, 1); tm.colorSpace = te.colorSpace = T.SRGBColorSpace;
  const mur = new T.MeshStandardMaterial({ map: tm, emissive: 0xffffff, emissiveMap: te, roughness: 0.9 }), pil = new T.MeshStandardMaterial({ color: 0x3f464d, metalness: 0.4, roughness: 0.6 });
  [0, 1, 2, 3].forEach(k => {
    const a = k * Math.PI / 2, m = fixe(new T.PlaneGeometry(2 * D, H), mur, -Math.sin(a) * D, YSOL + H / 2, -Math.cos(a) * D); m.rotation.y = a;
    for (let i = -2; i <= 2; i++) { const u = i * 53; fixe(new T.BoxGeometry(k % 2 ? 1 : 4, H, k % 2 ? 4 : 1), pil, -Math.sin(a) * (D - 1.5) + Math.cos(a) * u, YSOL + H / 2, -Math.cos(a) * (D - 1.5) + Math.sin(a) * u); }
  });
  const plaf = fixe(new T.PlaneGeometry(2 * D, 2 * D), new T.MeshStandardMaterial({ color: 0x3a4148, roughness: 1 }), 0, YSOL + H, 0); plaf.rotation.x = Math.PI / 2;
}
// cales en bois sous les pièces posées au sol (visibles une fois la pièce arrivée)
const cales = [];
{
  const bois = new T.MeshStandardMaterial({ color: 0xa87a48, roughness: 0.85 });
  const cale = (id, x, z, l, h, p) => { const m = new T.Mesh(new T.BoxGeometry(l, h, p), bois); m.position.set(x, YSOL + h / 2, z); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); cales.push({ m, id }); };
  [[-4.5, 2.75 - 0.55, 1], [2.51, 3.7 - 0.7, 1.2], [X4, 6.55 - 1.1, 1.6]].forEach(([x, h, l], i) => [17.75, 23.4].forEach(z => cale('arbre' + (i + 2), x, z, l, h, 0.55)));
  [-2, 8, 18].forEach(x => cale('carterSup', x, -20 + (ZAR + ZAV) / 2, 0.9, 0.64, 9.6));
  cale('arbre1', -8.7, 17 + ZA, 0.5, 0.92, 1.8); cale('arbre1', -10.4, 17 + ZA, 0.5, 1.02, 1.8);
}
// palan : visible pendant le levage d'une pièce lourde
const palan = new T.Group(); scene.add(palan); palan.visible = false;
{
  const mj = new T.MeshStandardMaterial({ color: 0xe0a010, roughness: 0.5 }), ma = new T.MeshStandardMaterial({ color: 0x8b9096, metalness: 0.9, roughness: 0.35 });
  const a = (geo, m, x, y) => { const q = new T.Mesh(geo, m); q.position.set(x, y, 0); q.castShadow = true; palan.add(q); return q; };
  a(new T.CylinderGeometry(0.09, 0.09, 80, 8), ma, -0.3, 45.5); a(new T.CylinderGeometry(0.09, 0.09, 80, 8), ma, 0.3, 45.5);
  a(new T.BoxGeometry(1.6, 1.9, 0.9), mj, 0, 4.7); a(new T.TorusGeometry(0.5, 0.14, 10, 24, Math.PI * 1.5), ma, 0, 3.1);
}
const LEVAGE = { carterSup: [(XG + XD) / 2, YBB + 1, 0.65, 8.5], arbre2: [0, 1, 0.65, 2.6], arbre3: [0, 1.2, 0.65, 2.6], arbre4: [0, 1.6, 0.65, 2.6], moteur: null };
const elingues = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xf0b030 })); elingues.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(24), 3)); elingues.frustumCulled = false; elingues.visible = false; scene.add(elingues);

// ---------- fusion des maillages fixes (moins d'appels de dessin : fluide sur téléphone) ----------
{
  const garder = new Set(cliquables), parents = new Set(cliquables.map(m => m.parent)); cliquables.length = 0;
  parents.forEach(p => {
    const lots = new Map();
    p.children.filter(m => garder.has(m)).forEach(m => { if (m.userData.seul) { cliquables.push(m); return; } const k = m.material.uuid + m.castShadow; (lots.get(k) || lots.set(k, []).get(k)).push(m); });
    lots.forEach(L => {
      if (L.length < 2) { cliquables.push(...L); return; }
      const geos = L.map(m => { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return g.applyMatrix4(m.matrix); });
      const n = geos.reduce((s, g) => s + g.attributes.position.count, 0), G = new T.BufferGeometry();
      [['position', 3], ['normal', 3], ['uv', 2]].forEach(([a, t]) => { const v = new Float32Array(n * t); let o = 0; geos.forEach(g => { if (g.attributes[a]) v.set(g.attributes[a].array, o); o += g.attributes.position.count * t; }); G.setAttribute(a, new T.BufferAttribute(v, t)); });
      const f = new T.Mesh(G, L[0].material); f.castShadow = f.receiveShadow = L[0].castShadow; L.forEach(m => p.remove(m)); p.add(f); cliquables.push(f);
    });
  });
}
const matsCoupe = new Set([...matsCarter, matHuile, ...['niveau', 'vidange', 'plaque'].flatMap(id => matsPiece[id] || [])]);

// ---------- arêtes vives (affichage « ombré avec arêtes » comme en CAO) ----------
const matArete = new T.LineBasicMaterial({ color: 0x0c1218, transparent: true, opacity: 0.32 }), matAreteCarter = new T.LineBasicMaterial({ color: 0x03203c, transparent: true, opacity: 0.6 }), aretes = [];
cliquables.forEach(m => {
  if (m.material === matHuile || m.material === cache['ventilateur:sombre'] || m.material.map) return;
  const l = new T.LineSegments(new T.EdgesGeometry(m.geometry, 38), matsCarter.includes(m.material) ? matAreteCarter : matArete);
  l.raycast = () => {}; m.add(l); aretes.push(l);
  m.material.polygonOffset = true; m.material.polygonOffsetFactor = 1; m.material.polygonOffsetUnits = 1;
});
matsCoupe.add(matAreteCarter);
// ---------- décor : studio clair (type CAO) ou atelier ----------
const studio = new T.Group(); scene.add(studio);
{ const m = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ color: 0x1b2a3a, opacity: 0.42, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = YSOL; m.receiveShadow = true; studio.add(m); }
const brume = scene.fog;
function decor(at) {
  etat.atelier = at; atelier.visible = at; studio.visible = !at; scene.fog = at ? brume : null;
  scene.traverse(o => { if (o.material && o.material.fog) o.material.needsUpdate = true; });
}
// ---------- occlusion ambiante (ombrage de contact dans les creux) + anticrénelage ----------
const AO = (() => {
  const gl = renderer.getContext();
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const cible3 = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); cible3.depthTexture = new T.DepthTexture(4, 4, T.FloatType);
  const ao = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const u = { tD: { value: cible3.depthTexture }, tC: { value: cible3.texture }, tA: { value: ao.texture }, pInv: { value: camera.projectionMatrixInverse }, foc: { value: 1 }, px: { value: new T.Vector2() } };
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const lire = `varying vec2 vUv; uniform sampler2D tD; uniform mat4 pInv; uniform vec2 px;
vec3 P(vec2 q){ vec4 c = pInv * vec4(vec3(q, texture2D(tD, q).x) * 2. - 1., 1.); return c.xyz / c.w; }`;
  const m1 = new T.ShaderMaterial({ uniforms: u, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: lire + `uniform float foc;
void main(){
  if (texture2D(tD, vUv).x > .99999) { gl_FragColor = vec4(1.); return; }
  vec3 p = P(vUv), a = P(vUv + vec2(px.x, 0.)) - p, b = p - P(vUv - vec2(px.x, 0.)), c = P(vUv + vec2(0., px.y)) - p, d = p - P(vUv - vec2(0., px.y));
  vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
  float an = 6.2832 * fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))), s = 0., R = 2.2;
  float ry = min(R * foc / -p.z, .25);
  for (int i = 0; i < 18; i++) {
    float t = (float(i) + .5) / 18.; float g = an + float(i) * 2.39996;
    vec3 v = P(vUv + vec2(cos(g) * px.x / px.y, sin(g)) * ry * t) - p;
    float l = dot(v, v); s += max(0., dot(v, n) + p.z * .0012) / (l + .06) * smoothstep(R * R, 0., l);
  }
  gl_FragColor = vec4(vec3(mix(max(0., 1. - s * 1.9 / 18.), 1., smoothstep(100., 170., -p.z))), 1.);
}` });
  const m2 = new T.ShaderMaterial({ uniforms: u, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: lire + `uniform sampler2D tC; uniform sampler2D tA;
void main(){
  float z = P(vUv).z, s = 0., w = 0.;
  for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) { vec2 q = vUv + (vec2(i, j) + .5) * px * 2.; float k = 1. / (.02 + abs(P(q).z - z)); s += texture2D(tA, q).x * k; w += k; }
  float o = s / w; vec4 c = texture2D(tC, vUv);
  gl_FragColor = vec4(c.rgb * mix(vec3(.10, .12, .16), vec3(1.), o), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m1), sc = new T.Scene(), ca = new T.Camera(); q.frustumCulled = false; sc.add(q); const v = new T.Vector2();
  return () => {
    renderer.getDrawingBufferSize(v);
    if (cible3.width !== v.x || cible3.height !== v.y) { cible3.setSize(v.x, v.y); ao.setSize(Math.ceil(v.x / 2), Math.ceil(v.y / 2)); }
    u.px.value.set(1 / v.x, 1 / v.y); u.foc.value = camera.projectionMatrix.elements[5] / 2;
    renderer.setRenderTarget(cible3); renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = false;
    q.material = m1; renderer.setRenderTarget(ao); renderer.render(sc, ca);
    q.material = m2; renderer.setRenderTarget(null); renderer.render(sc, ca);
    renderer.shadowMap.autoUpdate = true;
  };
})();
// qualité adaptée à l'appareil : si l'image saccade, on allège par paliers
let qual = 0, qT = 0, qN = 0;
const dprMax = Math.min(window.devicePixelRatio || 1, 2);
function dessiner(ms) {
  if (AO && qual < 2) AO(); else renderer.render(scene, camera);
  if (ms > 0 && ms < 400 && location.hash !== '#qmax') { qT += ms; if (++qN >= 50) { if (qT / qN > 42 && qual < 3) { qual++; renderer.setPixelRatio(qual >= 3 ? Math.min(1, dprMax) : qual >= 1 ? Math.min(1.4, dprMax) : dprMax); taille(); } qT = qN = 0; } }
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
poserFleche(gAccE, 1.75, -6.7, 0, 0, true, 1);
poserFleche(gA2, 1.0, 0, 0, ZAV + 1.75, false, 2);
poserFleche(gA3, 1.1, 0, 0, ZAV + 1.75, false, 3);
poserFleche(gAccS, 1.5, 0, 0, -9.9, false, 4);

// ---------- caméra (1 doigt : tourner ; 2 doigts : zoom + déplacement) ----------
const cam = { az: 0, el: 0, d: 50, c: new T.Vector3() }, cible = { az: 0, el: 0, d: 50, c: new T.Vector3() };
const VUES = {
  normale: { az: -0.6, el: 0.3, d: 66, c: [-0.5, -2.8, 1] },
  ouvert: { az: -0.3, el: 0.7, d: 44, c: [7.6, -2.5, 0.6] },
  transparent: { az: -0.45, el: 0.34, d: 48, c: [6, -1.5, 0.6] },
  coupe: { az: -0.2, el: 0.16, d: 42, c: [7, -0.4, 0] },
  eclatee: { az: -0.5, el: 0.24, d: 92, c: [-4, 5.5, 0] },
  atelier: { az: -0.35, el: 0.62, d: 86, c: [3, -7, 3] },
  voyant: { az: 1.2, el: 0.12, d: 10, c: [XD, -4.4, 2.4] },
  vidange: { az: 0.85, el: 0.36, d: 44, c: [18, -6.5, 0] },
  vent: { az: -0.72, el: 0.42, d: 30, c: [-5.4, -0.3, ZA + 0.6] }
};
function cadrer(nom) {
  const v = VUES[nom], asp = vue.clientWidth / Math.max(1, vue.clientHeight);
  cible.az = v.az; cible.el = v.el; cible.d = Math.min(125, v.d * Math.max(1, 1.45 / asp)); cible.c.set(...v.c);
}
function majCam(dt) {
  const k = 1 - Math.exp(-dt * 6);
  cam.az += (cible.az - cam.az) * k; cam.el += (cible.el - cam.el) * k; cam.d += (cible.d - cam.d) * k; cam.c.lerp(cible.c, k);
  const ce = Math.cos(cam.el);
  camera.position.set(cam.c.x + cam.d * ce * Math.sin(cam.az), cam.c.y + cam.d * Math.sin(cam.el), cam.c.z + cam.d * ce * Math.cos(cam.az));
  if (camera.position.y < YSOL + 1) camera.position.y = YSOL + 1;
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
    else { cible.az -= dx * 0.008; cible.el = Math.max(-0.15, Math.min(1.45, cible.el + dy * 0.008)); }
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (geste) { cible.d = Math.max(4, Math.min(125, cible.d * geste.d / Math.max(1, d))); deplacer(mx - geste.mx, my - geste.my); }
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
canvas.addEventListener('wheel', e => { e.preventDefault(); cible.d = Math.max(4, Math.min(125, cible.d * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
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
    if (U.uCoupe.value && matsCoupe.has(mat) && h.point.z > planCoupe.constant) continue;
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
  if (id === 'ventilateur' && !demonte()) cadrer('vent');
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
  ang: 0, sens: true,
  dem: {}, demCible: {}, huile: 1, huileCible: 1, etape: 0
};
const DEMONTABLES = ['moteur', 'accEntree', 'ventilateur', 'arbre1', 'arbre2', 'arbre3', 'arbre4', 'accSortie', 'carterSup', 'visite', 'couvercles', 'niveau', 'vidange', 'plaque'];
const niveauRel = () => etat.huile * (etat.niveauOK ? 1 : 0.64);   // 1 = au repère MAX
const demonte = () => DEMONTABLES.some(id => (etat.demCible[id] || 0) > 0 || (etat.dem[id] || 0) > 0) || etat.huileCible < 1 || etat.huile < 0.99;
const vitesses = () => { const n1 = etat.n1, n2 = n1 * z1 / z2, n3 = n2 * z3 / z4; return [n1, n2, n3, n3 * z5 / z6]; };
function puissance() { return etat.n1 > 1 ? etat.charge * P_NOM * Math.min(1, etat.n1 / N_NOM) : 0; }
function pertes() {
  if (etat.n1 < 1) return 0;
  const f = etat.n1 / N_NOM;
  return (puissance() * (1 - ETA - 3.5 / P_NOM) * (etat.niveauOK ? 1 : 1.35) + 3.5 * f);          // pertes dentures + barbotage (3,5 kW) = 17,5 kW à 472 kW, soit η = 0,963
}
function simuler(dt) {
  const cible = etat.marche ? N_SYN - (N_SYN - N_NOM) * Math.min(2, etat.charge) : 0;
  const tau = etat.marche ? 1.6 + etat.charge * 1.2 : demonte() ? 0.6 : 4.5;                         // démontage demandé : arrêt accéléré
  etat.n1 += (cible - etat.n1) * (1 - Math.exp(-dt / tau));
  if (!etat.marche && etat.n1 < 2) etat.n1 = 0;
  // thermique (temps accéléré)
  const ref = etat.n1 / N_NOM, G = 0.45 * (etat.ventOK ? 0.45 + 0.55 * ref : 0.45) * (etat.propre ? 1 : 0.55) + 0.02;
  const C_TH = 12;                                                // kJ/K « équivalent accéléré »
  etat.temp += (pertes() - (etat.temp - T_AMB) * G) / C_TH * dt;
  if (etat.temp > 110 && etat.marche) { etat.marche = false; etat.declenche = true; dire('Déclenchement : température d\'huile > 110 °C. Le moteur est arrêté par la protection thermique.'); }
  if (etat.marche && puissance() > P_NOM * FS) { etat.marche = false; etat.declenche = true; dire('Surcharge > capacité du réducteur (Fs dépassé) : le disjoncteur moteur déclenche.'); }
}
// Les pièces sortent une par une dans l'ordre réel, et reviennent dans l'ordre inverse
const ORDRE = ['vidange', 'plaque', 'niveau', 'moteur', 'accSortie', 'accEntree', 'visite', 'couvercles', 'carterSup', 'arbre4', 'arbre3', 'arbre2', 'ventilateur', 'arbre1'];
function bouger(dt) {
  const v = id => etat.dem[id] || 0, c = id => etat.demCible[id] || 0;
  const rentre = ORDRE.filter(id => v(id) > c(id)).reverse(), sort = ORDRE.filter(id => v(id) < c(id)), file = [...rentre, ...sort];
  if (!dt || etat.n1 > 5) return;                                  // on ne touche à rien tant que les arbres tournent
  const pas = dt / 2.6 * (1 + 0.3 * (file.length - 1));
  for (const id of file) {
    if (id === 'carterSup' && c(id) > v(id) && etat.huile > 0.02) break;   // vidange terminée avant d'ouvrir
    const r = v(id) > c(id); etat.dem[id] = r ? Math.max(c(id), v(id) - pas) : Math.min(c(id), v(id) + pas);
    if (etat.dem[id] !== c(id)) break;
  }
}
function montrerPalan() {
  let G = null;
  if (etat.ecl < 0.02) for (const id in LEVAGE) { const v = etat.dem[id] || 0; if (LEVAGE[id] && v > 0.004 && v < 0.996) G = groupes.find(g => g.id === id); }
  palan.visible = elingues.visible = !!G; if (!G) return;
  const [dx, dy, dz, e] = LEVAGE[G.id], p = G.g.position, arb = G.id !== 'carterSup';
  palan.position.set(p.x + dx, p.y + dy + (arb ? 5.5 : 4.5), p.z + dz);
  const q = elingues.geometry.attributes.position, cx = palan.position.x, cy = palan.position.y + 2.6, cz = palan.position.z;
  const at = arb ? [[0, -e], [0, e], [0, -e], [0, e]] : [[XG + 1.2 - dx, ZAR + 0.8 - dz], [XG + 1.2 - dx, ZAV - 0.8 - dz], [XD - 1.5 - dx, ZAR + 0.8 - dz], [XD - 1.5 - dx, ZAV - 0.8 - dz]];
  at.forEach(([x, z], i) => { q.setXYZ(2 * i, cx, cy, cz); q.setXYZ(2 * i + 1, cx + x, p.y + (arb ? 0.6 : YBB + 0.9), cz + z); }); q.needsUpdate = true;
}
function appliquer(dtR) {
  const [n1, n2, n3, n4] = vitesses();
  const kVis = 0.02 * (etat.lent ? 0.25 : 1);                    // ralenti de l'affichage
  etat.ang += TAU * n1 / 60 * kVis * dtR; U.uT.value += dtR; U.uAgit.value += ((etat.dem.arbre4 ? 0 : Math.min(1, n1 / N_NOM) * 0.1) - U.uAgit.value) * Math.min(1, dtR * 3);
  const a1 = etat.ang, a2 = -a1 * z1 / z2, a3 = -a2 * z3 / z4, a4 = -a3 * z5 / z6;
  spin1.rotation.z = spinV.rotation.z = spinAE.rotation.z = a1;
  spin2.rotation.z = a2;
  spin3.rotation.z = a3; spin4.rotation.z = spinAS.rotation.z = a4;
  const angs = [0, a1, a2, a3, a4]; roulants.forEach(r => { r.bi.rotation.z = angs[r.arbre]; r.cage.rotation.z = angs[r.arbre] * 0.43; });
  // vue éclatée / transparence
  const k = 1 - Math.exp(-dtR * 5) || 0;
  etat.ecl += (etat.eclCible - etat.ecl) * (dtR ? k : 1);
  if (Math.abs(etat.ecl - etat.eclCible) < 1e-3) etat.ecl = etat.eclCible;
  bouger(dtR);
  groupes.forEach(G => { G.g.position.copy(G.base).addScaledVector(G.ex, etat.ecl); const v = etat.dem[G.id] || 0; if (v) G.g.position.addScaledVector(surTrajet(G, v), 1 - etat.ecl); });
  cales.forEach(c => { c.m.visible = (etat.dem[c.id] || 0) > 0.86 && etat.ecl < 0.05; });
  montrerPalan();
  // niveau d'huile (vidange / remplissage), débit visible au bouchon de vidange
  const vit = 0.09;   // fraction du volume par seconde (temps accéléré)
  const dv = etat.dem.vidange || 0, ferme = !dv && !etat.dem.carterSup && !etat.dem.visite && !etat.dem.couvercles;      // on ne vidange que bouchon ôté, on ne remplit que carter fermé
  if (dtR && (etat.huileCible > etat.huile ? ferme : dv > 0.5)) etat.huile += Math.max(-vit * dtR, Math.min(vit * dtR, etat.huileCible - etat.huile));
  const hn = Math.max(0.002, niveauRel()), yN = YB + EP + (Y_HUILE - YB - EP) * hn;
  bain.scale.y = hn; bain.position.y = (YB + EP + yN) / 2;
  const yV = Math.max(-6.049, yN);                                  // le voyant montre le même niveau que le bain
  nivVoyant.scale.y = (yV + 6.05) / (Y_HUILE + 6.05); nivVoyant.position.y = (yV - 6.05) / 2; nivVoyant.visible = yN > -6.04;
  jet.visible = etat.huileCible < etat.huile - 0.002 && (etat.dem.vidange || 0) > 0.5;
  jetRemp.visible = ferme && etat.huileCible > etat.huile + 0.002;
  bac.visible = etat.huileCible < 1;                                 // le plein se fait avec de l'huile neuve : le bac d'huile usée est parti
  surfBac.visible = etat.huile < 0.99; surfBac.position.y = YSOL + 0.12 + 3.9 * (1 - etat.huile);      // 229 L dans un bac de 1,0 × 0,6 m = 38 cm
  palesCassables.forEach(p => { p.visible = etat.ventOK; });
  U.uPous.value += ((etat.propre ? (etat.atelier ? 0.22 : 0) : 1) - U.uPous.value) * (dtR ? Math.min(1, dtR * 2) : 0);      // poussière de bauxite
  const tr = etat.transpCible;
  if (tr !== etat.transp) {
    etat.transp = tr;
    matsCarter.forEach(m => { m.transparent = tr ? true : m.userData.tr; m.opacity = tr ? 0.09 : m.userData.op; m.depthWrite = !tr; m.needsUpdate = true; });
    matAreteCarter.opacity = tr ? 0.16 : 0.6;
  }
  const cp = etat.vue === 'coupe' && !demonte() ? 1 : 0;            // pièces au sol : pas de plan de coupe
  if (cp !== U.uCoupe.value) { U.uCoupe.value = cp; matsCoupe.forEach(m => { m.clippingPlanes = cp ? [planCoupe] : null; m.clipShadows = !!cp; m.needsUpdate = true; }); }
  gSup.visible = gVis.visible = etat.vue !== 'ouvert' || demonte();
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
    air.setMatrixAt(i, soufle && etat.vue !== 'coupe' && !(etat.vue === 'ouvert' && d.y > 0) ? mt.makeTranslation(d.x, d.y, d.z) : cache0);
  }
  air.instanceMatrix.needsUpdate = true;
}

// ---------- vues ----------
function majVue(nom) {
  etat.vue = nom;
  document.querySelectorAll('#vues .btn').forEach(b => b.classList.toggle('on', b.dataset.v === nom));
  etat.eclCible = nom === 'eclatee' ? 1 : 0;
  etat.transpCible = nom === 'transparent' ? 1 : 0;
  $('#lCoupe').style.display = nom === 'coupe' ? 'block' : 'none';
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
  const C1 = n1 > 1 ? 9550 * P / n1 : 0, C2 = n1 > 1 ? 9550 * Math.max(0, P - pe) / n4 : 0;
  $('#mC1').textContent = fmt(C1) + ' N·m'; $('#mC2').textContent = fmt(C2) + ' N·m';
  const nv = niveauRel(), yN = YB + EP + (Y_HUILE - YB - EP) * nv;
  $('#mN').textContent = (etat.n1 > 1 ? '(en marche : lire à l\'arrêt) ' : '') + (nv > 0.995 ? 'au repère MAX ✔' : yN >= Y_MIN ? 'entre MIN et MAX' : nv < 0.01 ? 'vide' : 'sous le MIN ✖');
  $('#mN').style.color = nv > 0.995 ? 'var(--ok)' : yN >= Y_MIN ? 'var(--acc)' : 'var(--ko)';
  $('#mV').textContent = fmt(229 * nv) + ' L sur 229 L';
  $('#dLit').innerHTML = `Huile dans le réducteur : <b>${fmt(229 * etat.huile)} L</b> sur <b>229 L</b> (capacité plaque, CLP HC 320)` + (etat.huileCible < 1 && etat.huile < 0.999 ? ` · dans le bac : ${fmt(229 * (1 - etat.huile))} L` : '');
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
    else if (etat.charge > 1.02) { t = 'Surcharge par rapport à la puissance prévue (472 kW). Le réducteur l\'accepte grâce au facteur de service, mais il s\'use plus vite (sur le terrain, le relais thermique du moteur déclencherait).'; c = 'msg w'; }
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
$('#bVueVent').onclick = () => { majVue('normale'); cadrer('vent'); };
$('#bDecor').onclick = () => { decor(!etat.atelier); $('#bDecor').classList.toggle('on', etat.atelier); };
$('#bAretes').onclick = () => { const v = !aretes[0].visible; aretes.forEach(l => { l.visible = v; }); $('#bAretes').classList.toggle('on', v); };
decor(false);
$('#sCoupe').oninput = e => { planCoupe.constant = +e.target.value; };
$('#bSon').onclick = () => { basculerSon(); $('#bSon').classList.toggle('on', sonOn); };
$('#bLent').onclick = () => { etat.lent = !etat.lent; };
$('#bPause').onclick = () => { etat.pause = !etat.pause; };
$('#sCh').oninput = e => { etat.charge = +e.target.value / 100; $('#vCh').textContent = e.target.value + ' %'; };
$('#bVent').onclick = () => { etat.ventOK = !etat.ventOK; dire(etat.ventOK ? 'Ventilateur réparé.' : 'Ventilateur cassé : l\'air ne circule plus sur les ailettes, la température monte.'); };
$('#bSale').onclick = () => { etat.propre = !etat.propre; dire(etat.propre ? 'Ailettes nettoyées.' : 'Ailettes couvertes de poussière : la chaleur s\'évacue mal.'); };
$('#bBas').onclick = () => { etat.niveauOK = !etat.niveauOK; dire(etat.niveauOK ? 'Niveau d\'huile complété au repère.' : 'Fuite : le niveau d\'huile a baissé sous le repère du voyant.'); };
$('#bRepare').onclick = () => { etat.ventOK = etat.propre = etat.niveauOK = true; etat.declenche = false; dire('Ventilateur, ailettes et niveau d\'huile remis en état.'); };

// ---------- son synthétisé : ronflement du moteur, engrènement (z1 × n1) et souffle du ventilateur ----------
let ac = null, sonOn = false, son = null;
function basculerSon() {
  sonOn = !sonOn;
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { sonOn = false; return; }
    ac = new AC(); const g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
    const osc = (type, vol) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; v.gain.value = vol; o.connect(v); v.connect(g); o.start(); return [o, v]; };
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), vb = ac.createGain(); n.buffer = b; n.loop = true; f.type = 'lowpass'; n.connect(f); f.connect(vb); vb.connect(g); n.start();
    son = { g, ron: osc('sawtooth', 0.05), eng: osc('triangle', 0.09), eng2: osc('sine', 0.12), f, vb };
  }
  ac.resume();
}
function majSon() {
  if (!son) return;
  const x = etat.n1 / N_NOM, t = ac.currentTime, r = (p, v) => p.setTargetAtTime(v, t, 0.08);
  r(son.g.gain, sonOn && !etat.pause && !document.hidden && x > 0.01 ? Math.min(1, x) * 0.5 : 0);
  r(son.ron[0].frequency, 100 * Math.max(0.2, x)); r(son.eng[0].frequency, Math.max(20, etat.n1 / 60 * z1)); r(son.eng2[0].frequency, Math.max(20, etat.n1 / 60 * z1 / z2 * z3));
  r(son.eng[1].gain, (0.03 + 0.07 * etat.charge) * (etat.niveauOK ? 1 : 2)); r(son.f.frequency, 150 + 700 * x); r(son.vb.gain, etat.ventOK ? 0.35 : 0.1);
}
document.addEventListener('visibilitychange', majSon);

// ---------- démontage pas à pas ----------
// pour déposer une pièce, celles-ci doivent déjà être déposées (et inversement au remontage)
const AVANT = { accEntree: ['moteur'], ventilateur: ['accEntree'], couvercles: ['accSortie'], carterSup: ['couvercles'], arbre4: ['carterSup'], arbre3: ['arbre4'], arbre2: ['arbre3'], arbre1: ['arbre2', 'ventilateur'] };
const ARBRES_INT = ['arbre2', 'arbre3', 'arbre4'];
function basculerPiece(id) {
  const v = (etat.demCible[id] || 0) > 0.5 ? 0 : 1, sorti = x => (etat.demCible[x] || 0) > 0.5;
  const nom = x => PIECES.find(p => p.id === x).nom.toLowerCase();
  const manque = (AVANT[id] || []).find(x => !sorti(x));
  if (v && manque) return `Impossible : déposer d'abord « ${nom(manque)} ».`;
  const gene = Object.keys(AVANT).find(x => AVANT[x].includes(id) && sorti(x));
  if (!v && gene) return `Impossible : remonter d'abord « ${nom(gene)} ».`;
  if (v && (id === 'carterSup' || ARBRES_INT.includes(id)) && etat.huile > 0.05) {
    etat.demCible.vidange = 1; etat.huileCible = 0;           // on vidange avant d'ouvrir
  }
  etat.marche = etat.pause = false; etat.demCible[id] = v;
  if (id === 'vidange') etat.huileCible = v ? 0 : etat.huileCible;
  if (v && ['eclatee', 'coupe'].includes(etat.vue)) majVue('normale');
  if (v) cadrer(id === 'vidange' ? 'vidange' : 'atelier');          // on voit où la pièce est posée
}
function allerEtape(k) {
  k = Math.max(0, Math.min(DEMONTAGE.length - 1, k)); etat.etape = k;
  const E = DEMONTAGE[k];
  if (k > 0) etat.marche = false; etat.pause = false;
  DEMONTABLES.forEach(id => { etat.demCible[id] = E.dem.includes(id) ? 1 : 0; });
  etat.huileCible = E.huile;
  majVue(E.vue === 'eclatee' ? 'normale' : E.vue); if (E.vue === 'eclatee') cadrer('atelier'); if (E.cam) cadrer(E.cam);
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
let tAv = 0, tPrec = performance.now(), tAff = 0;
function pas(dt) {
  if (!etat.pause) { simuler(dt); hist.t += dt; if (hist.t > 0.25) { hist.t = 0; hist.d.push([etat.n1, etat.temp, puissance() / P_NOM]); if (hist.d.length > 200) hist.d.shift(); } }
  appliquer(etat.pause ? 0 : dt);
}
function boucle(t) {
  const dt = Math.min(0.05, (t - tPrec) / 1000); tPrec = t;
  pas(dt); majCam(dt); dessiner(t - tAv); tAv = t; majReperes();
  if (t - tAff > 150) { afficher(); majSon(); courbe(); tAff = t; }
  requestAnimationFrame(boucle);
}
afficher(); requestAnimationFrame(boucle);
window.__etat = etat; window.__groupes = groupes; window.__T = { Vector3: T.Vector3, Box3: T.Box3 };
window.__pique = (x, y) => { toucher(x, y); return choisie; };
window.__avance = n => { for (let i = 0; i < n; i++) { pas(0.05); majCam(0.05); } afficher(); };
window.__vue = majVue;
window.__setCam = v => { cible.az = cam.az = v.az; cible.el = cam.el = v.el; cible.d = cam.d = v.d; cible.c.set(...v.c); cam.c.set(...v.c); };
