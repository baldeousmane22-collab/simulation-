// Variateur de vitesse + moteur asynchrone triphasé — simulation 3D
// Unité de la scène : 1 = 100 mm. Axe du moteur = X (bout d'arbre côté +X), sol en y = 0.
// Marche avant = sens horaire vu du bout d'arbre (côté +X) = rotation négative autour de X.
import * as T from '../../hydraulique/vendor/three.min.js';
import { PIECES, PLAQUE_HTML, SCHEMA_HTML, COURS_HTML, PANNES, QUIZ } from './donnees.js';

const $ = s => document.querySelector(s);
const canvas = $('#c3d'), vue = $('#vue');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new T.Scene();
scene.background = new T.Color(0x1b2026);
scene.fog = new T.Fog(0x1b2026, 45, 110);
const camera = new T.PerspectiveCamera(38, 1, 0.3, 300);

// ---------- environnement (reflets) et lumières ----------
(function () {
  const s = new T.Scene();
  const g = new T.SphereGeometry(60, 32, 16), col = [], p = g.attributes.position;
  const a = new T.Color(0xe9eef4), b = new T.Color(0x2b3036), c = new T.Color();
  for (let i = 0; i < p.count; i++) { c.copy(b).lerp(a, Math.min(1, Math.max(0, p.getY(i) / 60 * 0.5 + 0.5))); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const blanc = new T.MeshBasicMaterial({ color: 0xffffff });
  [[20, 30, 20, 26, 2, 26], [-35, 12, 10, 2, 22, 30], [10, 8, -40, 40, 16, 2]].forEach(v => {
    const m = new T.Mesh(new T.BoxGeometry(v[3], v[4], v[5]), blanc); m.position.set(v[0], v[1], v[2]); s.add(m);
  });
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(s, 0.03).texture;
  pm.dispose();
})();
scene.add(new T.HemisphereLight(0xdfe8f2, 0x30343a, 0.55));
const soleil = new T.DirectionalLight(0xffffff, 1.6);
soleil.position.set(10, 24, 18); soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.03;
soleil.target.position.set(-2, 0, -1); scene.add(soleil.target);
scene.add(soleil);

// ---------- matériaux ----------
const BASE = {
  peinture: { color: 0x3e5568, metalness: 0.25, roughness: 0.55 },
  acier: { color: 0xc3c8ce, metalness: 0.95, roughness: 0.25 },
  sombre: { color: 0x4a4f56, metalness: 0.8, roughness: 0.45 },
  toles: { color: 0x5d636b, metalness: 0.85, roughness: 0.38 },
  cuivre: { color: 0xb8733a, metalness: 0.9, roughness: 0.3 },
  alu: { color: 0xcfd3d6, metalness: 0.7, roughness: 0.4 },
  caoutchouc: { color: 0x17181a, metalness: 0, roughness: 0.85 },
  chassis: { color: 0x5b6067, metalness: 0.5, roughness: 0.65 },
  plastique: { color: 0x26292d, metalness: 0.1, roughness: 0.6 },
  capot: { color: 0x34383d, metalness: 0.2, roughness: 0.5 },
  pcb: { color: 0x1e5a34, metalness: 0.2, roughness: 0.55 },
  puce: { color: 0x111214, metalness: 0.3, roughness: 0.5 },
  condo: { color: 0x2c4a6e, metalness: 0.3, roughness: 0.45 },
  module: { color: 0x2b2d31, metalness: 0.15, roughness: 0.55 },
  cable: { color: 0x202224, metalness: 0.1, roughness: 0.7 },
  cableGris: { color: 0x6c7075, metalness: 0.1, roughness: 0.65 },
  marqueur: { color: 0xffa020, metalness: 0.1, roughness: 0.5 },
  sol: { color: 0x44484c, metalness: 0, roughness: 0.95 },
  roue: { color: 0x7a8088, metalness: 0.7, roughness: 0.4 },
  bande: { color: 0x1d1e20, metalness: 0, roughness: 0.9 },
  minerai: { color: 0x7a4b32, metalness: 0, roughness: 0.95 }
};
const matsCoupe = [], matsPiece = {}, cache = {};
function M(id, cle, coupable = false) {
  const k = id + ':' + cle;
  if (!cache[k]) {
    const m = new T.MeshStandardMaterial(BASE[cle]);
    if (coupable) { m.side = T.DoubleSide; matsCoupe.push(m); }
    (matsPiece[id] = matsPiece[id] || []).push(m);
    cache[k] = m;
  }
  return cache[k];
}

// ---------- géométries ----------
const TAU = Math.PI * 2, AY = 2.2;   // hauteur de l'axe moteur
function cylX(r, l, seg = 48) { const g = new T.CylinderGeometry(r, r, l, seg); g.rotateZ(-Math.PI / 2); return g; }
function cylY(r, l, seg = 32) { return new T.CylinderGeometry(r, r, l, seg); }
function anneauX(ri, ro, l, seg = 64) {
  const sh = new T.Shape(); sh.absarc(0, 0, ro, 0, TAU, false);
  const h = new T.Path(); h.absarc(0, 0, ri, 0, TAU, true); sh.holes.push(h);
  const g = new T.ExtrudeGeometry(sh, { depth: l, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -l / 2); g.rotateY(Math.PI / 2); return g;
}
const cliquables = [], pieces = {};
function piece(id, parent, ancre, zone = null) {
  const g = new T.Group(); g.userData.id = id; parent.add(g);
  if (!pieces[id]) pieces[id] = { g, ancre: new T.Vector3(...ancre), zone };
  return g;
}
function maille(g, geo, mat, x = 0, y = 0, z = 0, rx = 0) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true;
  g.add(m); cliquables.push(m); return m;
}
function radial(g, geo, mat, x, r, a) { return maille(g, geo, mat, x, r * Math.cos(a), r * Math.sin(a), a); }

// ---------- sol et châssis ----------
const sol = new T.Mesh(new T.PlaneGeometry(240, 240), new T.MeshStandardMaterial(BASE.sol));
sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
const chassis = new T.Mesh(new T.BoxGeometry(7.7, 0.6, 2.8), new T.MeshStandardMaterial(BASE.chassis));
chassis.position.set(0.75, 0.3, 0); chassis.castShadow = chassis.receiveShadow = true; scene.add(chassis);

// ======================= MOTEUR =======================
const moteur = new T.Group(); scene.add(moteur);
const tournant = new T.Group(); tournant.position.y = AY; scene.add(tournant);   // rotor, arbre, ventilateur, demi-accouplement
const XC = -0.2;   // milieu du paquet de tôles

// carcasse à ailettes, flasques, pattes
const gCar = piece('carcasse', moteur, [0.6, AY + 1.45, 0.9]);
const mPeint = M('carcasse', 'peinture', true);
maille(gCar, anneauX(1.2, 1.3, 3.4), mPeint, XC, AY, 0);
for (let i = 0; i < 24; i++) {
  const a = i / 24 * TAU; if (Math.cos(a) < -0.8 || Math.cos(a) > 0.97) continue;
  radial(gCar, new T.BoxGeometry(3.2, 0.2, 0.05), mPeint, XC, 1.38, a).position.y += AY;
}
[-1.95, 1.55].forEach(x => {
  maille(gCar, anneauX(0.42, 1.3, 0.14), mPeint, x, AY, 0);
  maille(gCar, anneauX(0.21, 0.46, 0.3), mPeint, x + (x < 0 ? -0.08 : 0.08), AY, 0);
});
[-1.2, 0.8].forEach(x => {
  maille(gCar, new T.BoxGeometry(0.55, 0.12, 2.5), mPeint, x, 0.66, 0);
  maille(gCar, new T.BoxGeometry(0.4, 0.45, 1.6), mPeint, x, 0.92, 0);
});
// anneau de levage
maille(gCar, new T.TorusGeometry(0.16, 0.05, 8, 20), M('carcasse', 'acier'), -1.5, AY + 1.6, 0);

// stator : culasse + 36 dents (chaque dent a sa propre couleur pour le champ tournant)
const gSta = piece('stator', moteur, [XC + 1.0, AY + 1.05, -0.25], 'mot');
maille(gSta, anneauX(1.0, 1.2, 2.2), M('stator', 'toles', true), XC, AY, 0);
const NE = 36, dents = [];
for (let i = 0; i < NE; i++) {
  const a = i / NE * TAU, m = new T.MeshStandardMaterial({ color: 0x41464d, metalness: 0.35, roughness: 0.55 });
  m.side = T.DoubleSide; matsCoupe.push(m); matsPiece.stator.push(m);
  const d = radial(gSta, new T.BoxGeometry(2.2, 0.23, 0.1), m, XC, 0.895, a); d.position.y += AY;
  dents.push({ a, m });
}
// bobinage : conducteurs dans les encoches + têtes de bobines
const gBob = piece('bobinage', moteur, [XC - 1.25, AY + 0.95, 0.2], 'mot');
const mCu = M('bobinage', 'cuivre', true);
for (let i = 0; i < NE; i++) { const a = (i + 0.5) / NE * TAU; radial(gBob, new T.BoxGeometry(2.25, 0.17, 0.075), mCu, XC, 0.9, a).position.y += AY; }
[XC - 1.22, XC + 1.22].forEach(x => { const g = new T.TorusGeometry(0.9, 0.13, 12, 48); g.rotateY(Math.PI / 2); g.scale(1.6, 1, 1); maille(gBob, g, mCu, x, AY, 0); });

// boîte à bornes
const gBoi = piece('boite', moteur, [XC, AY + 1.95, 0.5]);
const mBoi = M('boite', 'peinture', true);
maille(gBoi, new T.BoxGeometry(0.95, 0.5, 0.95), mBoi, XC, AY + 1.5, 0);
maille(gBoi, new T.BoxGeometry(1.0, 0.07, 1.0), mBoi, XC, AY + 1.78, 0);
maille(gBoi, cylY(0.13, 0.2).rotateX(Math.PI / 2), M('boite', 'plastique', true), XC, AY + 1.5, 0.56);

// pièces tournantes du moteur
const gRot = piece('rotor', tournant, [XC + 0.5, AY - 0.85, 0.15], 'mot');
const mTole = M('rotor', 'toles', true), mAl = M('rotor', 'alu', true);
maille(gRot, cylX(0.68, 2.2, 56), mTole, XC, 0, 0);
for (let i = 0; i < 28; i++) radial(gRot, new T.BoxGeometry(2.24, 0.09, 0.07), i === 0 ? M('rotor', 'marqueur', true) : mAl, XC, 0.71, i / 28 * TAU);
[XC - 1.17, XC + 1.17].forEach(x => maille(gRot, anneauX(0.42, 0.76, 0.14), mAl, x, 0, 0));
const gArb = piece('arbre', tournant, [2.2, AY + 0.3, 0.2]);
const mArb = M('arbre', 'acier', true);
maille(gArb, cylX(0.19, 5.35), mArb, -0.075, 0, 0);
maille(gArb, new T.BoxGeometry(0.6, 0.06, 0.1), M('arbre', 'sombre', true), 2.2, 0.2, 0);
[-1.97, 1.57].forEach(x => maille(gArb, anneauX(0.19, 0.4, 0.22), M('arbre', 'sombre', true), x, 0, 0));
const gVm = piece('ventMot', tournant, [-2.4, AY + 1.35, 0.6]);
maille(gVm, cylX(0.3, 0.25), M('ventMot', 'plastique', true), -2.4, 0, 0);
for (let i = 0; i < 9; i++) radial(gVm, new T.BoxGeometry(0.3, 0.75, 0.04), M('ventMot', 'plastique', true), -2.4, 0.62, i / 9 * TAU);
// capot de ventilateur (fixe)
const gCap = piece('ventMot', moteur, [-2.4, AY + 1.35, 0.6]);
const mCapot = M('ventMot', 'peinture', true);
maille(gCap, anneauX(1.18, 1.23, 0.95), mCapot, -2.4, AY, 0);
[[0.18, 0.3], [0.48, 0.58], [0.78, 0.88], [1.08, 1.23]].forEach(r => maille(gCap, anneauX(r[0], r[1], 0.05), mCapot, -2.88, AY, 0));
for (let i = 0; i < 8; i++) radial(gCap, new T.BoxGeometry(0.05, 1.05, 0.06), mCapot, -2.88, 0.7, i / 8 * TAU).position.y += AY;

// accouplement élastique
const chargeG = new T.Group(); scene.add(chargeG);
const charge = new T.Group(); charge.position.y = AY; chargeG.add(charge);  // partie tournante de la charge
const gAcc = piece('accoupl', tournant, [2.95, AY + 0.75, 0.3]);
maille(gAcc, cylX(0.5, 0.38), M('accoupl', 'sombre'), 2.77, 0, 0);
const gAcc2 = piece('accoupl', charge, [2.95, AY + 0.75, 0.3]);
maille(gAcc2, cylX(0.5, 0.38), M('accoupl', 'sombre'), 3.23, 0, 0);
maille(gAcc2, cylX(0.47, 0.1), M('accoupl', 'caoutchouc'), 3.0, 0, 0);
maille(gAcc2, cylX(0.22, 2.7), M('charge', 'acier'), 4.75, 0, 0);
// flèche du sens de rotation
const fleche = new T.Group(); fleche.position.set(2.45, AY, 0); scene.add(fleche);
(function () {
  const mF = new T.MeshBasicMaterial({ color: 0xf0a330 });
  const t = new T.Mesh(new T.TorusGeometry(0.72, 0.035, 8, 40, Math.PI * 1.5), mF); t.rotation.y = Math.PI / 2; fleche.add(t);
  const c = new T.Mesh(new T.ConeGeometry(0.1, 0.25, 12), mF);
  // début de l'arc : point (0, 0, -0.72) ; pointe vers -Y = sens horaire vu du bout d'arbre (+X)
  c.position.set(0, 0, -0.72); c.rotation.x = Math.PI; fleche.add(c);
})();

// paliers de la charge
const gPal = piece('charge', chargeG, [4.1, AY + 0.9, 0.7]);
[3.9].forEach(x => {
  maille(gPal, new T.BoxGeometry(0.6, 0.25, 1.6), M('charge', 'peinture'), x, 0.72, 0);
  maille(gPal, new T.BoxGeometry(0.5, AY - 0.85, 0.8), M('charge', 'peinture'), x, (AY - 0.85) / 2 + 0.85, 0);
  maille(gPal, cylX(0.5, 0.5), M('charge', 'peinture'), x, AY, 0);
});
// ventilateur centrifuge (roue ouverte, volute retirée)
const vent = new T.Group(); charge.add(vent);
const gRoue = piece('charge', vent, [5.6, AY + 1.6, 1.2]);
const mRoue = M('charge', 'roue');
maille(gRoue, cylX(1.9, 0.08, 64), mRoue, 5.35, 0, 0);
maille(gRoue, cylX(0.38, 0.5), mRoue, 5.45, 0, 0);
for (let i = 0; i < 10; i++) radial(gRoue, new T.BoxGeometry(0.7, 1.25, 0.06), mRoue, 5.74, 1.2, i / 10 * TAU).rotation.x += 0.45;
maille(gRoue, anneauX(0.9, 1.9, 0.06), mRoue, 6.12, 0, 0);
const garde = new T.Mesh(new T.TorusGeometry(2.05, 0.05, 8, 64), new T.MeshStandardMaterial(BASE.marqueur));
garde.rotation.y = Math.PI / 2; garde.position.set(5.75, AY, 0); chargeG.add(garde);
// convoyeur : tambour + bande + minerai
const conv = new T.Group(); chargeG.add(conv);
const tambour = new T.Group(); charge.add(tambour);
const gTam = piece('charge', tambour, [5.4, AY + 1.3, 1.0]);
maille(gTam, cylX(1.0, 1.9, 56), M('charge', 'caoutchouc'), 5.4, 0, 0);
for (let i = 0; i < 12; i++) radial(gTam, new T.BoxGeometry(1.9, 0.04, 0.12), M('charge', 'sombre'), 5.4, 1.0, i / 12 * TAU);
const mBande = new T.MeshStandardMaterial(BASE.bande);
[[AY + 1.04], [AY - 1.04]].forEach(([y]) => { const b = new T.Mesh(new T.BoxGeometry(1.7, 0.06, 8), mBande); b.position.set(5.4, y, -4); b.castShadow = b.receiveShadow = true; conv.add(b); });
const enroul = new T.Mesh(new T.CylinderGeometry(1.07, 1.07, 1.7, 48, 1, true, -Math.PI / 2, Math.PI), mBande);
enroul.geometry.rotateZ(-Math.PI / 2); enroul.position.set(5.4, AY, 0); conv.add(enroul);
enroul.material = mBande.clone(); enroul.material.side = T.DoubleSide;
const tasseaux = [], mMin = new T.MeshStandardMaterial(BASE.minerai);
for (let i = 0; i < 9; i++) {
  const m = new T.Mesh(new T.DodecahedronGeometry(0.18 + (i % 3) * 0.05, 0), mMin);
  m.castShadow = true; conv.add(m); tasseaux.push({ m, z0: -i * 0.9, x: 5.4 + ((i * 37) % 7 - 3) * 0.15 });
}
const tete = new T.Mesh(cylX(1.0, 1.9, 40), M('charge', 'caoutchouc')); tete.position.set(5.4, AY, -8); conv.add(tete);

// ======================= VARIATEUR =======================
const VX = -7.5, VY = 3.6;
const armoire = new T.Group(); scene.add(armoire);
// platine de montage + pieds
const mPlat = new T.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.4, roughness: 0.6 });
[[VX, 3.4, -1.15, 3.6, 6.8, 0.08], [VX - 1.7, 3.4, -1.0, 0.15, 6.8, 0.3], [VX + 1.7, 3.4, -1.0, 0.15, 6.8, 0.3]].forEach(v => {
  const m = new T.Mesh(new T.BoxGeometry(v[3], v[4], v[5]), mPlat); m.position.set(v[0], v[1], v[2]); m.castShadow = m.receiveShadow = true; armoire.add(m);
});
const gVar = piece('caisson', armoire, [VX - 1.1, VY + 1.6, 0.6]);
const mBoit = M('caisson', 'capot');
maille(gVar, new T.BoxGeometry(2.2, 3.6, 0.08), mBoit, VX, VY, -1.04);          // fond
[-1.1, 1.1].forEach(x => maille(gVar, new T.BoxGeometry(0.06, 3.6, 1.8), mBoit, VX + x, VY, -0.15));
[-1.8, 1.8].forEach(y => maille(gVar, new T.BoxGeometry(2.2, 0.06, 1.8), mBoit, VX, VY + y, -0.15));
for (let i = 0; i < 6; i++) maille(gVar, new T.BoxGeometry(1.6, 0.02, 0.06), M('caisson', 'puce'), VX, VY + 1.84, -0.7 + i * 0.22);
// capot avant (retiré en vue « Variateur ouvert »)
const capot = new T.Group(); armoire.add(capot);
const gCapot = piece('caisson', capot, [VX - 1.1, VY + 1.6, 0.6]);
maille(gCapot, new T.BoxGeometry(2.2, 3.6, 0.08), mBoit, VX, VY, 0.74);
for (let i = 0; i < 7; i++) maille(gCapot, new T.BoxGeometry(1.3, 0.05, 0.02), M('caisson', 'puce'), VX, VY - 1.55 + i * 0.13, 0.79);
// afficheur (texture dessinée) + clavier
const ecranC = document.createElement('canvas'); ecranC.width = 256; ecranC.height = 128;
const ecranX = ecranC.getContext('2d'), ecranT = new T.CanvasTexture(ecranC); ecranT.colorSpace = T.SRGBColorSpace;
const gClav = piece('clavier', capot, [VX + 0.75, VY + 1.05, 0.85]);
maille(gClav, new T.BoxGeometry(1.5, 1.45, 0.06), M('clavier', 'plastique'), VX, VY + 0.65, 0.8);
const ecran = new T.Mesh(new T.PlaneGeometry(1.2, 0.6), new T.MeshBasicMaterial({ map: ecranT, toneMapped: false }));
ecran.position.set(VX, VY + 0.95, 0.835); gClav.add(ecran); cliquables.push(ecran);
const touches = [];
[[-0.4, 0.42, 0x3fbf6f], [0, 0.42, 0x555a60], [0.4, 0.42, 0xb3262b], [-0.4, 0.25, 0x555a60], [0, 0.25, 0x555a60], [0.4, 0.25, 0x555a60]].forEach(v => {
  const t = maille(gClav, cylY(0.07, 0.05, 20).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: v[2], roughness: 0.5 }), VX + v[0], VY + v[1], 0.84);
  touches.push(t);
});
const ledRun = new T.Mesh(new T.CircleGeometry(0.04, 16), new T.MeshBasicMaterial({ color: 0x113311 })); ledRun.position.set(VX - 0.55, VY + 1.32, 0.836); capot.add(ledRun);
const ledDef = new T.Mesh(new T.CircleGeometry(0.04, 16), new T.MeshBasicMaterial({ color: 0x331111 })); ledDef.position.set(VX - 0.4, VY + 1.32, 0.836); capot.add(ledDef);

// intérieur
const gRad = piece('radiateur', armoire, [VX - 0.85, VY - 1.15, -0.6], 'var');
const mRad = M('radiateur', 'alu');
maille(gRad, new T.BoxGeometry(1.9, 3.0, 0.08), mRad, VX, VY, -0.55);
for (let i = 0; i < 13; i++) maille(gRad, new T.BoxGeometry(0.03, 3.0, 0.42), mRad, VX - 0.9 + i * 0.15, VY, -0.8);
const gPont = piece('pont', armoire, [VX - 0.55, VY - 0.25, -0.25], 'var');
maille(gPont, new T.BoxGeometry(0.62, 0.5, 0.2), M('pont', 'module'), VX - 0.55, VY - 0.55, -0.41);
for (let i = 0; i < 5; i++) maille(gPont, cylY(0.04, 0.05, 10).rotateX(Math.PI / 2), M('pont', 'acier'), VX - 0.78 + i * 0.115, VY - 0.42, -0.29);
const gIgbt = piece('igbt', armoire, [VX + 0.45, VY - 0.2, -0.25], 'var');
maille(gIgbt, new T.BoxGeometry(0.85, 0.62, 0.22), M('igbt', 'module'), VX + 0.45, VY - 0.55, -0.4);
for (let i = 0; i < 6; i++) maille(gIgbt, cylY(0.045, 0.05, 10).rotateX(Math.PI / 2), M('igbt', 'acier'), VX + 0.15 + (i % 3) * 0.3, VY - 0.4 - Math.floor(i / 3) * 0.3, -0.27);
const gCond = piece('condos', armoire, [VX - 0.5, VY + 1.0, 0.1], 'var');
[-0.78, -0.3].forEach(dx => {
  maille(gCond, cylY(0.21, 0.85, 32), M('condos', 'condo'), VX + dx, VY + 0.5, -0.25);
  maille(gCond, cylY(0.17, 0.03, 24), M('condos', 'alu'), VX + dx, VY + 0.94, -0.25);
});
const mBarre = M('condos', 'cuivre');
maille(gCond, new T.BoxGeometry(1.5, 0.08, 0.02), mBarre, VX - 0.05, VY + 0.0, -0.18);
maille(gCond, new T.BoxGeometry(1.5, 0.08, 0.02), mBarre, VX - 0.05, VY - 0.13, -0.18);
const gCarte = piece('carte', armoire, [VX + 0.55, VY + 1.05, 0.25], 'var');
maille(gCarte, new T.BoxGeometry(0.95, 1.05, 0.03), M('carte', 'pcb'), VX + 0.5, VY + 0.6, 0.3);
[[0.35, 0.8, 0.28, 0.28], [0.65, 0.75, 0.16, 0.2], [0.4, 0.45, 0.2, 0.12], [0.7, 0.4, 0.12, 0.12]].forEach(v => maille(gCarte, new T.BoxGeometry(v[2], v[3], 0.04), M('carte', 'puce'), VX + v[0], VY + v[1], 0.33));
maille(gCarte, new T.BoxGeometry(0.8, 0.12, 0.1), M('carte', 'cableGris'), VX + 0.5, VY + 0.13, 0.33);
const gVv = piece('ventVar', armoire, [VX + 0.5, VY + 1.75, -0.2], 'var');
maille(gVv, new T.BoxGeometry(0.7, 0.12, 0.7), M('ventVar', 'plastique'), VX, VY + 1.62, -0.6);
const heliceVar = new T.Group(); heliceVar.position.set(VX, VY + 1.53, -0.6); gVv.add(heliceVar);
for (let i = 0; i < 7; i++) { const b = new T.Mesh(new T.BoxGeometry(0.26, 0.02, 0.09), new T.MeshStandardMaterial(BASE.plastique)); const a = i / 7 * TAU; b.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15); b.rotation.y = -a; b.rotation.x = 0.4; heliceVar.add(b); cliquables.push(b); }
const gBL = piece('bornesL', armoire, [VX - 0.6, VY - 1.25, 0.35], 'var');
const gBU = new T.Group(); gBU.userData.id = 'cableMot'; armoire.add(gBU);
for (let i = 0; i < 3; i++) {
  maille(gBL, new T.BoxGeometry(0.18, 0.28, 0.3), M('bornesL', 'plastique'), VX - 0.85 + i * 0.22, VY - 1.5, 0.05);
  maille(gBU, new T.BoxGeometry(0.18, 0.28, 0.3), M('cableMot', 'plastique'), VX + 0.4 + i * 0.22, VY - 1.5, 0.05);
}
// résistance de freinage
const gRes = piece('resistance', armoire, [VX + 0.6, VY + 2.6, 0], null);
const mRes = new T.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.45 });
matsPiece.resistance = [mRes];
maille(gRes, new T.BoxGeometry(1.5, 0.35, 0.35), mRes, VX, VY + 2.45, -0.8);
for (let i = 0; i < 10; i++) maille(gRes, new T.BoxGeometry(0.03, 0.55, 0.55), mRes, VX - 0.68 + i * 0.15, VY + 2.45, -0.8);

// câbles
const mCab = new T.MeshStandardMaterial(BASE.cable);
const P = (x, y, z) => new T.Vector3(x, y, z);
const courbeRes = new T.CatmullRomCurve3([P(VX - 0.63, 0.05, -0.9), P(VX - 0.63, 0.6, -0.3), P(VX - 0.63, VY - 2.3, 0.05), P(VX - 0.63, VY - 1.65, 0.05)]);
const courbeMot = new T.CatmullRomCurve3([P(VX + 0.62, VY - 1.65, 0.05), P(VX + 0.62, VY - 2.3, 0.1), P(VX + 0.8, 0.4, 0.6), P(-4.5, 0.12, 1.9), P(-1.0, 0.12, 1.9), P(XC, 1.2, 1.4), P(XC, AY + 1.5, 0.95), P(XC, AY + 1.5, 0.62)], false, 'centripetal');
const courbeFr = new T.CatmullRomCurve3([P(VX - 0.1, VY + 1.85, -0.3), P(VX - 0.1, VY + 2.15, -0.5), P(VX - 0.3, VY + 2.3, -0.8)]);
const gCR = piece('reseau', armoire, [VX - 1.3, 1.4, 0.2]);
maille(gCR, new T.TubeGeometry(courbeRes, 40, 0.09, 10), M('reseau', 'cableGris'));
const gCM = piece('cableMot', armoire, [-3.5, 0.55, 2.1]);
maille(gCM, new T.TubeGeometry(courbeMot, 120, 0.1, 10), M('cableMot', 'cable', true));
maille(gRes, new T.TubeGeometry(courbeFr, 16, 0.05, 8), mCab);

// ---------- flux d'énergie (billes) ----------
function chemin(pts) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, L, tot: L[L.length - 1], at(u, v) { const d = u * this.tot; let i = 1; while (i < this.L.length - 1 && this.L[i] < d) i++; const k = (d - this.L[i - 1]) / Math.max(1e-6, this.L[i] - this.L[i - 1]); return v.lerpVectors(this.pts[i - 1], this.pts[i], Math.min(1, Math.max(0, k))); } };
}
const cheminA = chemin([...courbeRes.getPoints(30), P(VX - 0.63, VY - 1.35, 0.05), P(VX - 0.55, VY - 0.55, -0.25), P(VX - 0.55, VY - 0.13, -0.15), P(VX - 0.55, VY + 0.5, -0.0)]);
const cheminB = chemin([P(VX - 0.55, VY + 0.5, -0.0), P(VX - 0.3, VY + 0.0, -0.15), P(VX + 0.45, VY + 0.0, -0.15), P(VX + 0.45, VY - 0.55, -0.25), P(VX + 0.62, VY - 1.35, 0.05), ...courbeMot.getPoints(90)]);
const cheminC = chemin([P(VX - 0.55, VY + 0.5, -0.0), P(VX - 0.1, VY + 1.2, -0.2), ...courbeFr.getPoints(10), P(VX + 0.4, VY + 2.45, -0.8)]);
function billes(n, col) {
  const g = new T.InstancedMesh(new T.SphereGeometry(0.1, 10, 8), new T.MeshBasicMaterial({ color: col, toneMapped: false }), n);
  g.frustumCulled = false; scene.add(g); return { g, n, u: 0 };
}
const fluxA = billes(14, 0xf0c040), fluxB = billes(34, 0xf0c040), fluxC = billes(8, 0xff5a3c);
const mat4 = new T.Matrix4(), vt = new T.Vector3();
function majFlux(f, ch, dt, sens, vis) {
  f.u = (f.u + dt * 0.12 * sens + 1) % 1;
  f.g.visible = vis;
  if (!vis) return;
  for (let i = 0; i < f.n; i++) { ch.at((f.u + i / f.n) % 1, vt); mat4.makeTranslation(vt.x, vt.y, vt.z); f.g.setMatrixAt(i, mat4); }
  f.g.instanceMatrix.needsUpdate = true;
}

// ======================= MODÈLE PHYSIQUE =======================
const MOT = { PN: 7500, nN: 1455, IN: 15.2, p: 2, fN: 50, UN: 400 };
MOT.CN = MOT.PN / (MOT.nN * Math.PI / 30);          // ≈ 49,2 N·m
const DNK = 243;                                     // glissement (tr/min) au couple maximal
const CBUS = 2.0e-3, R_FREIN = 40, U_RED = 540;
const s = {
  run: false, dir: 1, fRef: 50, f: 0, out: false, w: 0, n: 0, C: 0, Cr: 0, I: 0, U: 0, phi: 1,
  Udc: U_RED, E: 0.5 * CBUS * U_RED * U_RED, Pres: 0, Pinv: 0, Pch: 0, chop: false, th: 0, Tv: 35,
  fault: null, limI: false, tenu: false, charge: 'vent', ch: 1.0, acc: 5, dec: 5, adapt: true, res: false,
  panne: { cc: false, phase: false, vent: false }, tPh: 0, t: 0
};
function J() { return 0.045 + (s.charge === 'vent' ? 1.6 : 0.5); }
function coupleCharge(n) {
  const sg = Math.sign(n);
  if (s.charge === 'vent') return s.ch * MOT.CN * (n / MOT.nN) * Math.abs(n / MOT.nN) + 0.01 * MOT.CN * sg;
  return (s.ch * MOT.CN + 0.02 * MOT.CN) * sg;
}
function coupleMoteur(f, n) {
  const ns = 60 * f / MOT.p, phi = Math.abs(f) <= MOT.fN ? 1 : MOT.fN / Math.abs(f);
  const Cmax = 2.7 * MOT.CN * phi * phi, x = (ns - n) / DNK;
  return { C: 2 * Cmax * x / (1 + x * x), phi };
}
function defaut(code) {
  if (s.fault) return;
  s.fault = code; s.out = false; s.run = false; s.f = 0; s.C = 0; s.I = 0; s.U = 0; s.chop = false;
}
function pas(h) {
  s.t += h;
  // --- rampe de fréquence ---
  const fT = s.run ? s.dir * s.fRef : 0;
  if (s.run && !s.out && !s.fault) {                       // démarrage (reprise à la volée si le moteur tourne encore)
    if (s.panne.cc) { defaut('OCF'); return; }
    s.out = true; s.f = s.n * MOT.p / 60;
  }
  s.tenu = false;
  if (s.out) {
    const monte = Math.abs(fT) > Math.abs(s.f) && (Math.sign(fT) === Math.sign(s.f) || Math.abs(s.f) < 1e-9);
    const vit = 50 / (monte ? s.acc : s.dec);
    let df = Math.sign(fT - s.f) * Math.min(Math.abs(fT - s.f), vit * h);
    const fr = s.n * MOT.p / 60;                            // fréquence « vue » par le rotor
    if (s.I > 1.45 * MOT.IN && df !== 0 && Math.sign(df) === Math.sign(s.f - fr)) { df = 0; s.tenu = true; }   // limitation de courant
    if (!monte && s.adapt && s.Udc > 720) { df = (fr - s.f) * Math.min(1, 40 * h); s.tenu = true; }           // adaptation de rampe
    s.f += df;
    if (!s.run && Math.abs(s.f) < 0.05 && Math.abs(s.n) < 40) { s.out = false; s.f = 0; }
  }
  // --- couple moteur et courant ---
  if (s.out) {
    const r = coupleMoteur(s.f, s.n); s.phi = r.phi;
    const Clim = 1.55 * MOT.CN * r.phi;
    s.limI = Math.abs(r.C) > Clim;
    s.C = Math.max(-Clim, Math.min(Clim, r.C));
    const im = 0.4 * r.phi, ia = 0.917 * (s.C / MOT.CN) / r.phi;
    s.I = MOT.IN * Math.sqrt(im * im + ia * ia);
    const Ub = 400 * Math.min(1, Math.abs(s.f) / 50) + 12 * Math.max(0, 1 - Math.abs(s.f) / 25);
    s.U = Math.min(400, Ub);
  } else { s.C = 0; s.I = 0; s.U = 0; s.limI = false; }
  // --- mécanique ---
  s.Cr = coupleCharge(s.n);
  let acc = (s.C - s.Cr) / J();
  if (Math.abs(s.w) < 0.05 && s.charge === 'conv' && Math.abs(s.C) <= s.ch * MOT.CN + 0.02 * MOT.CN) { s.w = 0; acc = 0; s.Cr = s.C; }
  const w0 = s.w; s.w += acc * h;
  if (!s.out && w0 !== 0 && Math.sign(s.w) !== Math.sign(w0)) s.w = 0;   // roue libre : s'arrête, ne repart pas en arrière
  s.n = s.w * 30 / Math.PI;
  // --- puissances et bus continu ---
  const Pm = s.C * s.w;
  const pertesMot = s.out ? 0.045 * MOT.PN * (s.I / MOT.IN) ** 2 + 0.02 * MOT.PN * Math.min(1, Math.abs(s.f) / 50) : 0;
  const pertesVar = s.out ? 0.02 * MOT.PN * (s.I / MOT.IN) + 60 : 60;
  s.Pinv = Pm + pertesMot + pertesVar;                      // puissance prise sur le bus (négative = renvoyée)
  s.E -= s.Pinv * h;
  s.Udc = Math.sqrt(Math.max(1, 2 * s.E / CBUS));
  if (s.res && s.out) { if (s.Udc > 760) s.chop = true; else if (s.Udc < 730) s.chop = false; } else s.chop = false;
  s.Pch = s.chop ? s.Udc * s.Udc / R_FREIN : 0;
  s.E -= s.Pch * h;
  const U0 = (s.panne.phase ? 515 : U_RED) - 0.0012 * Math.max(0, s.Pinv);
  s.Udc = Math.sqrt(Math.max(1, 2 * s.E / CBUS));
  if (s.Udc <= U0) { s.Pres = s.Pinv + s.Pch; s.Udc = U0; s.E = 0.5 * CBUS * U0 * U0; }
  else s.Pres = 60;
  s.Pres = Math.max(60, s.Pres);
  if (s.Udc > 820) defaut('ObF');
  // --- perte de phase réseau ---
  if (s.panne.phase && s.out && s.Pinv > 600) { s.tPh += h; if (s.tPh > 0.8) defaut('PHF'); } else s.tPh = Math.max(0, s.tPh - h);
  // --- échauffement moteur (constante de temps raccourcie pour la démonstration) ---
  const refroid = 0.35 + 0.65 * Math.min(1, Math.abs(s.n) / MOT.nN);
  const cible = (s.I / MOT.IN) ** 2 / refroid;
  s.th += (cible - s.th) * h / 60;
  if (s.th > 1.15) defaut('OLF');
  // --- température du variateur ---
  const cibleT = 35 + (s.out ? 22 * (0.3 + s.I / MOT.IN) : 0) * (s.panne.vent ? 3.2 : 1);
  s.Tv += (cibleT - s.Tv) * h / 30;
  if (s.Tv > 85) defaut('OHF');
}
function simuler(dt) { const N = Math.max(1, Math.round(dt / 0.001)); for (let i = 0; i < N; i++) pas(dt / N); }

// ======================= CAMÉRA ET GESTES =======================
const cam = { az: 0.5, el: 0.3, d: 22, c: new T.Vector3(-2, 2.6, 0) }, cible = { az: 0.6, el: 0.28, d: 30, c: new T.Vector3(-2, 2.6, 0) };
const VUES = {
  ensemble: { az: 0.5, el: 0.3, d: 22, c: [-0.8, 2.6, -0.5], large: 1 },
  variateur: { az: 0.18, el: 0.12, d: 10.5, c: [VX, VY + 0.3, 0] },
  moteur: { az: 0.2, el: 0.22, d: 12, c: [-0.3, AY + 0.1, 0] },
  champ: { az: Math.PI / 2 - 0.12, el: 0.08, d: 7.5, c: [-0.3, AY, 0] }
};
function cadrer(nom) {
  const v = VUES[nom], asp = vue.clientWidth / Math.max(1, vue.clientHeight);
  cible.az = v.az; cible.el = v.el; cible.d = v.d * (v.large ? Math.max(1, 1.3 / asp) : Math.max(1, 0.85 / asp)); cible.c.set(...v.c);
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
    else { cible.az -= dx * 0.008; cible.el = Math.max(-0.2, Math.min(1.45, cible.el + dy * 0.008)); }
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (geste) { cible.d = Math.max(2.5, Math.min(70, cible.d * geste.d / Math.max(1, d))); deplacer(mx - geste.mx, my - geste.my); }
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
canvas.addEventListener('wheel', e => { e.preventDefault(); cible.d = Math.max(2.5, Math.min(70, cible.d * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---------- sélection ----------
const rayon = new T.Raycaster(), v2 = new T.Vector2();
let choisie = null, vueAct = 'ensemble';
const planZ = new T.Plane(new T.Vector3(0, 0, -1), 0);          // garde z <= 0
const planX = new T.Plane(new T.Vector3(-1, 0, 0), -0.25);       // garde x <= -0,25
function visibleVrai(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
function coupe(pt) { return (vueAct === 'moteur' && pt.z > 0.001) || (vueAct === 'champ' && pt.x > -0.249); }
function toucher(x, y) {
  const r = canvas.getBoundingClientRect();
  v2.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
  rayon.setFromCamera(v2, camera);
  for (const h of rayon.intersectObjects(cliquables, false)) {
    if (!visibleVrai(h.object)) continue;
    if (matsCoupe.includes(h.object.material) && coupe(h.point)) continue;
    let o = h.object; while (o && !o.userData.id) o = o.parent;
    if (o) { choisir(o.userData.id); return; }
  }
  choisir(null);
}
function choisir(id) {
  if (choisie && matsPiece[choisie]) matsPiece[choisie].forEach(m => m.emissive.setHex(0));
  choisie = id;
  document.querySelectorAll('#tPieces tr.lig').forEach(t => t.classList.toggle('sel', t.dataset.id === id));
  const f = $('#fiche');
  if (!id) { f.style.display = 'none'; return; }
  (matsPiece[id] || []).forEach(m => m.emissive.setHex(0x7a4a00));
  const p = PIECES.find(q => q.id === id);
  $('#ficheT').innerHTML = `<b>${p.n} — ${p.nom}</b><br><i>${p.mat}</i><br>${p.role}`;
  f.style.display = 'block';
}
$('#ficheX').onclick = () => choisir(null);

// ---------- repères ----------
let repOn = true;
const labels = $('#labels'), reps = [];
PIECES.forEach(p => {
  if (!pieces[p.id]) return;
  const d = document.createElement('div'); d.className = 'rep'; d.textContent = p.n;
  d.onclick = () => choisir(p.id); labels.appendChild(d); reps.push({ d, p: pieces[p.id], id: p.id });
});
const vp = new T.Vector3();
function majReperes() {
  const w = vue.clientWidth, h = vue.clientHeight;
  reps.forEach(r => {
    const z = r.p.zone;
    let ok = repOn && visibleVrai(r.p.g);
    if (ok && z === 'var') ok = vueAct === 'variateur';
    if (ok && z === 'mot') ok = vueAct === 'moteur' || vueAct === 'champ';
    if (ok && vueAct === 'champ' && !['stator', 'bobinage', 'rotor', 'arbre', 'carcasse'].includes(r.id)) ok = false;
    if (ok && vueAct === 'variateur' && r.p.ancre.x > -4) ok = false;
    if (ok && vueAct === 'moteur' && r.p.ancre.x < -4) ok = false;
    if (ok) { vp.copy(r.p.ancre).project(camera); ok = vp.z < 1 && Math.abs(vp.x) < 1.05 && Math.abs(vp.y) < 1.05; }
    r.d.style.display = ok ? 'flex' : 'none';
    if (ok) { r.d.style.left = (vp.x * 0.5 + 0.5) * w + 'px'; r.d.style.top = (-vp.y * 0.5 + 0.5) * h + 'px'; r.d.classList.toggle('sel', r.id === choisie); }
  });
}
$('#bRep').classList.add('on');
$('#bRep').onclick = () => { repOn = !repOn; $('#bRep').classList.toggle('on', repOn); };
let fluxOn = true;
$('#bFlux').onclick = () => { fluxOn = !fluxOn; $('#bFlux').classList.toggle('on', fluxOn); };
$('#bCentre').onclick = () => cadrer(vueAct);

// ---------- vues ----------
function appliquerVue(v) {
  vueAct = v;
  document.querySelectorAll('#vues .btn').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  capot.visible = v !== 'variateur';
  const pl = v === 'moteur' ? [planZ] : v === 'champ' ? [planX] : [];
  matsCoupe.forEach(m => { m.clippingPlanes = pl; m.needsUpdate = true; });
  chargeG.visible = v !== 'champ';
  gAcc.visible = v !== 'champ';
  cadrer(v);
}
document.querySelectorAll('#vues .btn').forEach(b => b.onclick = () => appliquerVue(b.dataset.v));

// ---------- commandes ----------
let lente = false, pause = false;
function majBoutons() {
  $('#bAv').classList.toggle('on', s.run && s.dir > 0);
  $('#bAr').classList.toggle('on', s.run && s.dir < 0);
  $('#bStop').classList.toggle('on', !s.run);
}
function marche(d) {
  if (s.fault) { message('a', `<b>Variateur en défaut ${s.fault}</b> : il refuse de démarrer. Supprimez la cause puis appuyez sur « Réarmer ».`); bloqueMsg = 3; return; }
  s.run = true; s.dir = d; majBoutons();
}
$('#bAv').onclick = () => marche(1);
$('#bAr').onclick = () => marche(-1);
$('#bStop').onclick = () => { s.run = false; majBoutons(); };
$('#sF').oninput = e => { s.fRef = +e.target.value; $('#vF').textContent = s.fRef + ' Hz → ' + Math.round(60 * s.fRef / MOT.p) + ' tr/min'; };
$('#bLent').onclick = () => { lente = !lente; $('#bLent').classList.toggle('on', lente); };
$('#bPause').onclick = () => { pause = !pause; $('#bPause').classList.toggle('on', pause); $('#bPause').textContent = pause ? '▶ Reprendre' : '⏸ Pause'; };
$('#bReset').onclick = reArmer;
function reArmer() {
  if (!s.fault) { message('', 'Aucun défaut à réarmer.'); bloqueMsg = 2; return; }
  const raison = { OCF: s.panne.cc && 'le court-circuit est toujours présent sur le câble moteur', PHF: s.panne.phase && 'une phase réseau manque toujours (fusible F2)', OHF: s.Tv > 70 && 'le radiateur est encore trop chaud (' + s.Tv.toFixed(0) + ' °C)', OLF: s.th > 0.95 && 'le moteur est encore trop chaud (' + Math.round(s.th * 100) + ' %) : laissez-le refroidir', ObF: s.Udc > 600 && 'le bus continu n\'est pas encore redescendu' }[s.fault];
  if (raison) { message('a', `Réarmement refusé : ${raison}.`); bloqueMsg = 4; return; }
  s.fault = null; message('', 'Défaut réarmé. Le variateur est prêt.'); bloqueMsg = 2; majBoutons();
}
document.querySelectorAll('#charges .btn').forEach(b => b.onclick = () => {
  s.charge = b.dataset.c; document.querySelectorAll('#charges .btn').forEach(x => x.classList.toggle('on', x === b));
  vent.visible = garde.visible = s.charge === 'vent'; tambour.visible = conv.visible = s.charge === 'conv';
});
$('#sCh').oninput = e => { s.ch = +e.target.value / 100; $('#vCh').textContent = e.target.value + ' %'; };
$('#sAcc').oninput = e => { s.acc = +e.target.value; $('#vAcc').textContent = s.acc + ' s'; };
$('#sDec').oninput = e => { s.dec = +e.target.value; $('#vDec').textContent = s.dec + ' s'; };
function majFrein() {
  $('#bAdapt').classList.toggle('on', s.adapt); $('#bAdapt').textContent = 'Adaptation de rampe : ' + (s.adapt ? 'OUI' : 'NON');
  $('#bRes').classList.toggle('on', s.res); $('#bRes').textContent = 'Résistance de freinage : ' + (s.res ? 'OUI' : 'NON');
  gRes.visible = s.res;
}
$('#bAdapt').onclick = () => { s.adapt = !s.adapt; majFrein(); };
$('#bRes').onclick = () => { s.res = !s.res; majFrein(); };
function regler(id, v) { const e = $(id); e.value = v; e.oninput({ target: e }); }

// ---------- onglets et pages ----------
document.querySelectorAll('#onglets button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#onglets button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === b.dataset.p));
  if (b.dataset.p === 'pReg') dessinerUf();
});
$('#pSchema').innerHTML = SCHEMA_HTML;
$('#pPlaque').innerHTML = PLAQUE_HTML;
$('#pCours').innerHTML = COURS_HTML;
$('#tPieces').innerHTML = '<tr><th>N°</th><th>Pièce</th><th>Rôle</th></tr>' + PIECES.map(p => `<tr class="lig" data-id="${p.id}"><td class="n">${p.n}</td><td><b>${p.nom}</b><br><span class="note">${p.mat}</span></td><td>${p.role}</td></tr>`).join('');
document.querySelectorAll('#tPieces tr.lig').forEach(t => t.onclick = () => {
  const id = t.dataset.id, z = pieces[id].zone;
  if (z === 'var' && vueAct !== 'variateur') appliquerVue('variateur');
  if (z === 'mot' && vueAct !== 'moteur' && vueAct !== 'champ') appliquerVue('moteur');
  if (id === 'resistance' && !s.res) { s.res = true; majFrein(); }
  choisir(id);
});
// pannes : tableau + pannes à provoquer
$('#pPannes').innerHTML = `<h3>Provoquer une panne</h3>
<div class="rang"><button class="btn" id="pObF">Arrêt brutal d'un gros ventilateur</button><button class="btn" id="pOLF">Convoyeur surchargé</button></div>
<div class="rang"><button class="btn" id="pOCF">Câble moteur abîmé</button><button class="btn" id="pPHF">Fusible F2 fondu</button><button class="btn" id="pOHF">Ventilateur du variateur bloqué</button></div>
<div class="rang"><button class="btn vert on" id="pRep">🔧 Tout réparer</button></div>
<div class="msg w" id="pMsg">Choisissez une panne, observez l'afficheur du variateur, puis trouvez la cause et la solution dans le tableau.</div>
<h3>Codes de défaut</h3>
<table><tr><th>Code</th><th>Symptôme et cause</th><th>Solution</th></tr>${PANNES.map(p => `<tr><td class="code">${p.code}</td><td><b>${p.nom}</b><br>${p.sympt}<br><i>${p.cause}</i></td><td>${p.sol}</td></tr>`).join('')}</table>`;
function pMsg(t) { $('#pMsg').innerHTML = t; }
function majPannesBtns() { $('#pOCF').classList.toggle('on', s.panne.cc); $('#pPHF').classList.toggle('on', s.panne.phase); $('#pOHF').classList.toggle('on', s.panne.vent); }
$('#pObF').onclick = () => {
  document.querySelector('#charges [data-c="vent"]').onclick();
  regler('#sCh', 100); regler('#sDec', 1); regler('#sF', 50); s.adapt = false; s.res = false; majFrein(); marche(1);
  pMsg('Ventilateur lancé à 50 Hz, décélération réglée à <b>1 s</b>, sans adaptation de rampe ni résistance. Quand la vitesse est stable, appuyez sur <b>■ Arrêt</b> et regardez la tension du bus continu.');
};
$('#pOLF').onclick = () => {
  document.querySelector('#charges [data-c="conv"]').onclick();
  regler('#sCh', 140); regler('#sF', 50); marche(1);
  pMsg('Convoyeur chargé à <b>140 %</b>. Le courant dépasse I<sub>N</sub> : surveillez « Échauffement mot. ». (Temps accéléré pour la démonstration.)');
};
$('#pOCF').onclick = () => { s.panne.cc = !s.panne.cc; majPannesBtns(); if (s.panne.cc && s.out) defaut('OCF'); pMsg(s.panne.cc ? 'Défaut d\'isolement sur le câble moteur. Donnez un ordre de marche.' : 'Câble moteur réparé.'); };
$('#pPHF').onclick = () => { s.panne.phase = !s.panne.phase; majPannesBtns(); pMsg(s.panne.phase ? 'Le fusible de la phase L2 est fondu. Démarrez le moteur en charge.' : 'Fusible remplacé.'); };
$('#pOHF').onclick = () => { s.panne.vent = !s.panne.vent; majPannesBtns(); pMsg(s.panne.vent ? 'Le ventilateur du variateur est bloqué. Faites tourner le moteur en charge et surveillez l\'afficheur.' : 'Ventilateur débloqué.'); };
$('#pRep').onclick = () => { s.panne = { cc: false, phase: false, vent: false }; s.adapt = true; majFrein(); regler('#sDec', 5); majPannesBtns(); pMsg('Pannes réparées, décélération remise à 5 s, adaptation de rampe activée. Pensez à <b>Réarmer</b> si un défaut est affiché (et à attendre le refroidissement).'); };
// quiz
(function () {
  const z = $('#pQuiz'); let bon = 0, fait = 0;
  z.innerHTML = '<p class="note" id="score">Répondez aux questions.</p>' + QUIZ.map((q, i) => `<div class="q" data-i="${i}"><p>${i + 1}. ${q.q}</p>${q.r.map((r, j) => `<button data-j="${j}">${r}</button>`).join('')}<div class="exp">${q.e}</div></div>`).join('');
  z.querySelectorAll('.q').forEach(d => d.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (d.dataset.fait) return; d.dataset.fait = 1; fait++;
    const q = QUIZ[+d.dataset.i], j = +b.dataset.j;
    if (j === q.ok) bon++; else b.classList.add('ko');
    d.querySelectorAll('button')[q.ok].classList.add('ok'); d.querySelector('.exp').style.display = 'block';
    $('#score').textContent = 'Score : ' + bon + ' / ' + fait + (fait === QUIZ.length ? ' — terminé' + (bon >= QUIZ.length * 0.8 ? ', très bien !' : ', revoyez le cours.') : '');
  }));
})();

// ======================= GRAPHIQUES =======================
const osc = $('#oscillo'), ox = osc.getContext('2d');
let modeG = 'osc';
[['#gOsc', 'osc'], ['#gCN', 'cn'], ['#gDC', 'dc']].forEach(([id, m]) => $(id).onclick = () => { modeG = m; ['#gOsc', '#gCN', '#gDC'].forEach(x => $(x).classList.toggle('on', x === id)); });
const hist = [];
function grille(c, w, h) {
  c.fillStyle = '#101316'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#262b31'; c.lineWidth = 1;
  for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(i * w / 10, 0); c.lineTo(i * w / 10, h); c.stroke(); }
  for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i * h / 6); c.lineTo(w, i * h / 6); c.stroke(); }
}
function texte(c, t, x, y, col, al = 'left') { c.fillStyle = col; c.textAlign = al; c.fillText(t, x, y); }
function dessinerOsc() {
  const w = osc.width, h = osc.height, c = ox;
  grille(c, w, h); c.font = '20px system-ui';
  if (modeG === 'osc') {
    const f = Math.abs(s.f), y0 = h * 0.5;
    if (!s.out || f < 0.2) { texte(c, 'Onduleur à l\'arrêt : pas de tension de sortie', w / 2, y0 - 8, '#9aa4ad', 'center'); texte(c, 'Bus continu : ' + Math.round(s.Udc) + ' V', w / 2, y0 + 24, '#9aa4ad', 'center'); return; }
    const per = 2, mf = 15, m = Math.min(1.15, s.U / (0.612 * s.Udc)), kU = h * 0.42 / 820, Ipk = s.I * Math.SQRT2, kI = h * 0.4 / 40;
    const phi = Math.atan2(0.917 * (s.C / MOT.CN) / s.phi, 0.4 * s.phi) - Math.PI / 2;  // retard du courant (≈ −φ)
    const ref = th => Math.sin(th) + Math.sin(3 * th) / 6;
    const tri = x => { const u = (x / TAU * mf) % 1; return u < 0.5 ? 4 * u - 1 : 3 - 4 * u; };
    c.strokeStyle = '#f0a330'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i <= w * 2; i++) {
      const th = i / (w * 2) * per * TAU, sg = s.dir;
      const a = m * ref(th) > tri(th) ? 1 : -1, b = m * ref(th - sg * TAU / 3) > tri(th) ? 1 : -1;
      const y = y0 - (a - b) / 2 * s.Udc * kU, x = i / 2;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke();
    c.strokeStyle = '#3fbf6f'; c.lineWidth = 3; c.beginPath();
    for (let x = 0; x <= w; x++) {
      const th = x / w * per * TAU;
      const y = y0 - (Ipk * Math.sin(th + phi) + 0.04 * Ipk * tri(th)) * kI;
      if (x) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke();
    texte(c, 'Tension U-V (impulsions MLI) — crête ' + Math.round(s.Udc) + ' V', 10, 24, '#f0a330');
    texte(c, 'Courant phase U — ' + s.I.toFixed(1) + ' A eff.', 10, h - 12, '#3fbf6f');
    texte(c, 'Fenêtre : 2 périodes = ' + (2000 / f).toFixed(0) + ' ms', w - 10, h - 12, '#9aa4ad', 'right');
  } else if (modeG === 'cn') {
    const nx = n => 40 + (n / 1900) * (w - 60), cy = C => h - 30 - (C / MOT.CN + 0.4) / 3.4 * (h - 50);
    c.strokeStyle = '#555c64'; c.beginPath(); c.moveTo(40, cy(0)); c.lineTo(w - 10, cy(0)); c.moveTo(40, 10); c.lineTo(40, h - 25); c.stroke();
    const tracer = (f, col, lw) => {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
      for (let n = 0; n <= 1900; n += 10) { const r = coupleMoteur(f, n); const C = Math.max(-0.4 * MOT.CN, Math.min(1.55 * MOT.CN * r.phi, r.C)); const x = nx(n), y = cy(C); if (n) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke();
    };
    [10, 20, 30, 40, 50, 60].forEach(f => tracer(f, '#3a4048', 1.5));
    if (s.out) tracer(Math.abs(s.f), '#f0a330', 3);
    c.strokeStyle = '#3a7bd5'; c.lineWidth = 2.5; c.beginPath();
    for (let n = 0; n <= 1900; n += 10) { const C = s.charge === 'vent' ? s.ch * MOT.CN * (n / MOT.nN) ** 2 : s.ch * MOT.CN; const y = cy(Math.min(3 * MOT.CN, C)); if (n) c.lineTo(nx(n), y); else c.moveTo(nx(n), y); }
    c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(nx(Math.abs(s.n)), cy(s.C * Math.sign(s.dir || 1)), 7, 0, TAU); c.fill();
    texte(c, 'Couple moteur à la fréquence actuelle', 48, 24, '#f0a330');
    texte(c, 'Couple résistant de la charge', 48, 48, '#3a7bd5');
    texte(c, 'n (tr/min) →', w - 10, cy(0) - 8, '#9aa4ad', 'right');
    [500, 1000, 1500].forEach(n => texte(c, n, nx(n), h - 8, '#9aa4ad', 'center'));
    texte(c, 'C_N', 36, cy(MOT.CN) + 6, '#9aa4ad', 'right');
  } else {
    const n = hist.length, xs = i => i / 200 * w;
    const tr = (k, max, col, lab, y) => { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); hist.forEach((v, i) => { const yy = h - 10 - v[k] / max * (h - 40); if (i) c.lineTo(xs(i), yy); else c.moveTo(xs(i), yy); }); c.stroke(); texte(c, lab, 10, y, col); };
    c.strokeStyle = '#e5484d'; c.setLineDash([8, 6]); c.beginPath(); const yd = h - 10 - 820 / 900 * (h - 40); c.moveTo(0, yd); c.lineTo(w, yd); c.stroke(); c.setLineDash([]);
    texte(c, 'seuil défaut 820 V', w - 10, yd - 6, '#e5484d', 'right');
    tr('u', 900, '#f0a330', 'Bus continu (0 à 900 V)', 24);
    tr('n', 1900, '#3fbf6f', 'Vitesse moteur (0 à 1900 tr/min)', 48);
    tr('f', 64, '#3a7bd5', 'Fréquence (0 à 64 Hz)', 72);
    texte(c, '20 dernières secondes', w - 10, h - 12, '#9aa4ad', 'right');
    if (!n) return;
  }
}
const ufc = $('#uf'), ufx = ufc.getContext('2d');
function dessinerUf() {
  const w = ufc.width, h = ufc.height, c = ufx; grille(c, w, h); c.font = '20px system-ui';
  const X = f => 40 + f / 62 * (w - 60), Y = u => h - 30 - u / 440 * (h - 50);
  c.strokeStyle = '#f0a330'; c.lineWidth = 3; c.beginPath();
  for (let f = 0; f <= 60; f += 0.5) { const u = Math.min(400, 400 * f / 50 + 12 * Math.max(0, 1 - f / 25)); if (f) c.lineTo(X(f), Y(u)); else c.moveTo(X(f), Y(u)); }
  c.stroke();
  c.strokeStyle = '#555c64'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(50), Y(0)); c.lineTo(X(50), Y(420)); c.stroke();
  texte(c, 'U (V)', 44, 22, '#9aa4ad'); texte(c, 'f (Hz) →', w - 10, h - 6, '#9aa4ad', 'right');
  [10, 20, 30, 40, 50, 60].forEach(f => texte(c, f, X(f), h - 6, '#9aa4ad', 'center'));
  texte(c, '400 V', X(50) - 8, Y(400) - 8, '#e8ecef', 'right'); texte(c, 'boost', X(1), Y(12) - 12, '#9aa4ad');
  texte(c, 'défluxage', X(51), Y(400) + 26, '#9aa4ad');
  if (s.out) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(Math.abs(s.f)), Y(s.U), 7, 0, TAU); c.fill(); }
}

// ======================= AFFICHAGE =======================
let bloqueMsg = 0;
function message(cl, t) { const m = $('#msg'); m.className = 'msg' + (cl ? ' ' + cl : ''); m.innerHTML = t; }
const NOMS_DEF = Object.fromEntries(PANNES.map(p => [p.code, p]));
function etatTexte() {
  if (s.fault) return ['def', 'DÉFAUT ' + s.fault];
  if (!s.out) return ['', 'ARRÊT'];
  if (!s.run) return ['bloque', 'RALENTIT'];
  if (s.tenu || s.limI) return ['bloque', 'LIMITATION'];
  const fT = s.dir * s.fRef;
  if (Math.abs(fT - s.f) > 0.05) return ['bloque', Math.abs(fT) > Math.abs(s.f) ? 'ACCÉLÈRE' : 'RALENTIT'];
  return ['', s.dir > 0 ? 'MARCHE AV' : 'MARCHE AR'];
}
function afficher() {
  const f = s.f, ns = 60 * f / MOT.p, g = Math.abs(ns) > 1 ? (ns - s.n) / ns * 100 : 0;
  $('#mF').textContent = Math.abs(f).toFixed(1) + ' Hz';
  $('#mN').textContent = Math.round(Math.abs(s.n)) + ' tr/min';
  $('#mG').textContent = s.out ? g.toFixed(1) + ' %' : '–';
  $('#mU').textContent = Math.round(s.U) + ' V';
  $('#mI').textContent = s.I.toFixed(1) + ' A';
  $('#mC').textContent = (s.C * Math.sign(s.dir)).toFixed(0) + ' N·m';
  $('#mDC').textContent = Math.round(s.Udc) + ' V';
  $('#mP').textContent = (s.Pres / 1000).toFixed(2) + ' kW';
  $('#mT').textContent = Math.round(s.th * 100) + ' %';
  $('#mDC').style.color = s.Udc > 700 ? '#e5484d' : '';
  $('#mT').style.color = s.th > 0.95 ? '#e5484d' : '';
  const [cl, tx] = etatTexte(), e = $('#etat'); e.className = cl; e.textContent = tx;
  // explication
  if (bloqueMsg > 0) { bloqueMsg -= 0.15; }
  else if (s.fault) { const d = NOMS_DEF[s.fault]; message('a', `<b>Défaut ${s.fault} — ${d.nom}.</b> Le variateur a coupé l'onduleur : le moteur s'arrête en roue libre.<br><i>Cause probable :</i> ${d.cause}<br><i>Remède :</i> ${d.sol}`); }
  else if (!s.out && !s.run) message('', 'Variateur prêt. Le bus continu est chargé à ≈ 540 V par le redresseur. Réglez la consigne puis appuyez sur « Marche ».');
  else if (s.chop) message('a', `<b>Freinage sur résistance.</b> Le moteur fonctionne en génératrice : l'énergie remonte dans le bus continu (${Math.round(s.Udc)} V), le hacheur l'envoie dans la résistance (${(s.Pch / 1000).toFixed(1)} kW de chaleur).`);
  else if (s.out && s.C * s.w < -50) message('w', `<b>Le moteur freine : il fonctionne en génératrice.</b> La fréquence descend plus vite que la machine ne ralentit, le rotor dépasse le champ (glissement négatif). L'énergie revient dans le bus continu : ${Math.round(s.Udc)} V.${s.tenu ? ' L\'adaptation de rampe retient la fréquence pour ne pas dépasser le seuil.' : ''}`);
  else if (s.tenu || s.limI) message('w', `<b>Limitation de courant</b> (${s.I.toFixed(1)} A ≈ ${(s.I / MOT.IN).toFixed(2)} × I<sub>N</sub>) : le couple demandé est trop fort, le variateur retient la rampe. Allonger l'accélération ou réduire la charge.`);
  else if (Math.abs(f) > 50.5) message('w', `<b>Défluxage</b> : au-dessus de 50 Hz la tension reste à 400 V, le flux baisse (${Math.round(s.phi * 100)} %) et le couple maximal aussi. Vitesse ${Math.round(Math.abs(s.n))} tr/min.`);
  else if (s.out && Math.abs(f) < 30 && s.I > 0.8 * MOT.IN) message('w', `Basse vitesse avec un courant élevé : le ventilateur du moteur (calé sur l'arbre) souffle peu. Surveillez l'échauffement (${Math.round(s.th * 100)} %).`);
  else if (s.out) message('', `f = ${Math.abs(f).toFixed(1)} Hz → ns = 60 × ${Math.abs(f).toFixed(1)} / 2 = <b>${Math.round(Math.abs(ns))} tr/min</b>. Le rotor tourne à ${Math.round(Math.abs(s.n))} tr/min : glissement ${g.toFixed(1)} %. Loi U/f : U = ${Math.round(s.U)} V.${s.charge === 'vent' ? ` Puissance réseau ${(s.Pres / 1000).toFixed(2)} kW (ventilateur : P ∝ n³).` : ''}`);
  dessinerEcran();
  if ($('#pReg').classList.contains('on')) dessinerUf();
}
let clign = 0;
function dessinerEcran() {
  const c = ecranX; clign++;
  c.fillStyle = '#0b1a12'; c.fillRect(0, 0, 256, 128);
  c.fillStyle = s.fault ? (clign % 4 < 2 ? '#ff6b5a' : '#6b2a24') : '#7dffb0';
  c.font = 'bold 50px monospace'; c.textAlign = 'center';
  if (s.fault) { c.fillText(s.fault, 128, 62); c.font = 'bold 18px monospace'; c.fillText('DÉFAUT', 128, 100); }
  else if (!s.out) { c.fillText('rdY', 128, 62); c.font = '18px monospace'; c.fillText('PRÊT  ' + Math.round(s.Udc) + ' V', 128, 100); }
  else {
    c.fillText(Math.abs(s.f).toFixed(1), 118, 60); c.font = 'bold 22px monospace'; c.fillText('Hz', 226, 60);
    c.font = '18px monospace'; c.fillText(Math.round(Math.abs(s.n)) + ' tr/min  ' + s.I.toFixed(1) + ' A', 128, 100);
  }
  ecranT.needsUpdate = true;
  ledRun.material.color.setHex(s.out ? 0x3fff70 : 0x113311);
  ledDef.material.color.setHex(s.fault && clign % 4 < 2 ? 0xff3030 : 0x331111);
}

// ======================= ANIMATION 3D =======================
let angR = 0, angC = 0, angV = 0, bandeS = 0;
const cN = new T.Color(0xc0392b), cS = new T.Color(0x2f6fd0);
function animer(dt) {
  const kv = lente ? 0.01 : 0.125;
  angR += s.w * dt * kv;
  angC += (TAU * s.f / MOT.p) * dt * kv;
  tournant.rotation.x = -angR; charge.rotation.x = -angR;
  bandeS += s.w * 1.0 * dt * kv;   // rayon du tambour = 1
  tasseaux.forEach(t => { const z = ((t.z0 - bandeS) % 8 - 8) % 8; t.m.position.set(t.x, AY + 1.2, z); t.m.rotation.set(t.z0, t.z0 * 2, 0); t.m.visible = z < -0.3; });
  // champ tournant : couleur des dents (N rouge, S bleu)
  const intens = s.out ? Math.min(1, 0.35 + s.phi * 0.5) : 0;
  if (choisie !== 'stator') dents.forEach(d => {
    const b = Math.cos(MOT.p * (d.a + angC)) * intens;
    d.m.emissive.copy(b > 0 ? cN : cS).multiplyScalar(Math.abs(b) * 1.6);
  });
  // ventilateur du variateur
  if (s.out && !s.panne.vent) angV += dt * (lente ? 1 : 14);
  heliceVar.rotation.y = angV;
  // résistance qui chauffe
  if (choisie !== 'resistance') mRes.emissive.setRGB(Math.min(1, s.Pch / 12000) * 0.8, Math.min(1, s.Pch / 12000) * 0.15, 0);
  // flèche du sens
  fleche.visible = Math.abs(s.n) > 5 && vueAct !== 'champ';
  fleche.scale.z = s.n >= 0 ? 1 : -1;
  // flux d'énergie
  const vis = fluxOn && !pause, visB = vis && vueAct !== 'moteur' && vueAct !== 'champ';
  majFlux(fluxA, cheminA, dt, 1, vis && s.Pres > 300);
  majFlux(fluxB, cheminB, dt, s.Pinv >= 0 ? 1 : -1, visB && s.out && Math.abs(s.Pinv) > 300);
  majFlux(fluxC, cheminC, dt, 1, vis && s.Pch > 100);
  fluxB.g.material.color.setHex(s.Pinv >= 0 ? 0xf0c040 : 0x50e080);
}

// ======================= BOUCLE =======================
function taille() {
  const w = vue.clientWidth, h = vue.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(taille).observe(vue); taille();
document.querySelector('#charges [data-c="vent"]').onclick();
majFrein(); majBoutons(); appliquerVue('ensemble');
Object.assign(cam, { az: cible.az, el: cible.el, d: cible.d }); cam.c.copy(cible.c);
let tPrec = performance.now(), tAff = 0, tHist = 0;
function boucle(t) {
  const dt = Math.min(0.05, (t - tPrec) / 1000); tPrec = t;
  if (!pause) {
    simuler(dt); animer(dt);
    tHist += dt; if (tHist > 0.1) { tHist = 0; hist.push({ u: s.Udc, n: Math.abs(s.n), f: Math.abs(s.f) }); if (hist.length > 200) hist.shift(); }
  }
  majCam(dt); renderer.render(scene, camera); majReperes();
  if (t - tAff > 150) { afficher(); dessinerOsc(); tAff = t; }
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);
window.__s = s;
window.__sim = sec => { for (let i = 0; i < sec * 50; i++) simuler(0.02); };
window.__vue = appliquerVue;
window.__pique = (x, y) => { toucher(x, y); return choisie; };
