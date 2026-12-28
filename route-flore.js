// La foret et les herbes. Les feuillages sont peints une fois (rameaux, aiguilles, feuilles, fougere, ecorce), puis poses par petites cartes
// sur de vraies branches : chaque arbre a une masse douce, sombre au coeur et claire au bout. De loin, une photo de l'arbre le remplace.
import * as THREE from "three";
import { V, PI, mix, clamp, hasard, hauteur, monde, peint, devant, MONDE, REGLES, AXE, barre, assembleur, bille, tube } from "./route-matiere.js";

const CASE = 512, UV = (c, u, v) => [(c % 4 + mix(0.015, 0.985, u)) / 4, 1 - ((c / 4 | 0) + 1 - mix(0.015, 0.985, v)) / 2], BLANC = UV(7, 0.97, 0.03);
const RAMEAU = 0, AIGUILLES = 1, RONDES = 2, ERABLE = 3, FOUGERE = 4, PETITES = 5, EPI = 6, ECORCE = 7;

// ---- La planche des feuillages ----

function planche() {
  const R = hasard(4242), encre = document.createElement("canvas"); encre.width = 2048; encre.height = 1024;
  const g = encre.getContext("2d"), FONDS = ["#2c5b47", "#3b6a50", "#d6cfa6", "#d8cda0", "#3f7a4a", "#c9cfa4", "#a98a35", "#8a8078"];
  const c1 = new THREE.Color(), teinte = (a, b, t) => "#" + c1.set(a).lerp(new THREE.Color(b), clamp(t)).getHexString(THREE.LinearSRGBColorSpace);
  THREE.ColorManagement.enabled = false; // on melange des couleurs de peinture, pas de la lumiere
  const dans = (c, f) => { g.save(); g.beginPath(); g.rect(c % 4 * CASE, (c / 4 | 0) * CASE, CASE, CASE); g.clip(); g.translate(c % 4 * CASE, (c / 4 | 0) * CASE); g.lineCap = "round"; f(); g.restore(); };
  const trait = (x, y, X, Y, l, c) => { g.lineWidth = l; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
  dans(RAMEAU, () => {
    for (let k = 0; k <= 17; k++) {
      const t = k / 17, y = 506 - 470 * t, L = 232 * (t < 0.22 ? 0.42 + 0.58 * t / 0.22 : 1 - ((t - 0.22) / 0.78) ** 1.25 * 0.9);
      for (const s of [-1, 1]) {
        const a = s * (1.12 - 0.42 * t) + R(-0.07, 0.07), l = L * R(0.86, 1.06), n = l / 5.2 | 0, dx = Math.sin(a), dy = -Math.cos(a);
        trait(256, y, 256 + dx * l * 0.95, y + dy * l * 0.95, 6, "#1c382f");
        for (let j = 0; j < n; j++) { const q = j / n, x = 256 + dx * l * q, Y = y + dy * l * q, len = 27 * (1 - q * 0.35), clair = q * 0.62 + t * 0.3 + R(-0.14, 0.16); for (const e of [-0.72, 0.72]) trait(x, Y, x + Math.sin(a + e + R(-0.12, 0.12)) * len, Y - Math.cos(a + e) * len, 3.5, teinte("#173a31", clair > 0.7 ? "#bcd08a" : "#5f9468", clair)); }
      }
    }
    trait(256, 510, 256, 60, 8, "#4a3a2b");
  });
  dans(AIGUILLES, () => {
    trait(256, 508, 256, 330, 12, "#5b4634");
    for (let i = 0; i < 420; i++) { const t = i / 420, a = R(-1.75, 1.75), l = R(150, 252) * (1 - Math.abs(a) * 0.12), y = 420 - R(0, 110); g.lineWidth = 3.6; g.strokeStyle = teinte("#214b41", "#93b67d", t * 0.75 + R(-0.1, 0.25)); g.beginPath(); g.moveTo(256, y); g.quadraticCurveTo(256 + Math.sin(a) * l * 0.55, y - Math.cos(a) * l * 0.62, 256 + Math.sin(a) * l, y - Math.cos(a) * l * 0.9 + Math.abs(a) * 16); g.stroke(); }
  });
  const formes = {
    ronde: s => { g.moveTo(0, s * 0.62); g.bezierCurveTo(s * 0.62, s * 0.36, s * 0.5, -s * 0.4, 0, -s * 0.72); g.bezierCurveTo(-s * 0.5, -s * 0.4, -s * 0.62, s * 0.36, 0, s * 0.62); },
    pointue: s => { g.moveTo(0, s * 0.8); g.quadraticCurveTo(s * 0.4, 0, 0, -s * 0.9); g.quadraticCurveTo(-s * 0.4, 0, 0, s * 0.8); },
    erable: s => { [[0, 0.7], [0.12, 0.34], [0.62, 0.42], [0.46, 0.1], [0.92, -0.16], [0.42, -0.26], [0.44, -0.62], [0.16, -0.44], [0, -0.98]].forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * s, y * s)); [[0.16, -0.44], [0.44, -0.62], [0.42, -0.26], [0.92, -0.16], [0.46, 0.1], [0.62, 0.42], [0.12, 0.34]].forEach(([x, y]) => g.lineTo(-x * s, y * s)); }
  };
  const amas = (c, forme, n, s0, s1) => dans(c, () => {
    for (let k = 0; k < 9; k++) { const a = R(0, 6.28); trait(256, 270, 256 + Math.cos(a) * 190, 270 + Math.sin(a) * 190, 5, "#7a6a50"); }
    for (let i = 0; i < n; i++) {
      const t = i / n, a = R(0, 6.28), r = Math.sqrt(R()) * 212 * (1 - 0.35 * t), s = R(s0, s1), L = 0.42 + 0.5 * t + R(-0.1, 0.1);
      g.save(); g.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); g.rotate(a + PI / 2 + R(-0.9, 0.9)); g.scale(R(0.62, 1), 1);
      g.beginPath(); formes[forme](s); g.closePath(); g.fillStyle = teinte("#77705a", "#fffbe6", L); g.fill();
      g.lineWidth = 2; g.strokeStyle = teinte("#77705a", "#fffbe6", L + 0.2); g.beginPath(); g.moveTo(0, s * 0.6); g.lineTo(0, -s * 0.6); g.stroke(); g.restore();
    }
  });
  amas(RONDES, "ronde", 165, 28, 42); amas(ERABLE, "erable", 105, 38, 54); amas(PETITES, "pointue", 260, 26, 38);
  dans(FOUGERE, () => {
    for (let k = 0; k < 34; k++) { const t = k / 34, y = 500 - 480 * t, l = 218 * Math.sin(PI * Math.min(1, 0.16 + t * 0.9)) ** 0.8 * (1 - t * 0.35); for (const s of [-1, 1]) { g.save(); g.translate(256, y); g.rotate(s * (1.35 - t * 0.5)); g.beginPath(); g.moveTo(-9, 0); for (let j = 0; j <= 9; j++) g.lineTo(-13 * (1 - j / 10) * (j % 2 ? 1 : 0.55), -l * j / 9); for (let j = 9; j >= 0; j--) g.lineTo(13 * (1 - j / 10) * (j % 2 ? 1 : 0.55), -l * j / 9); g.closePath(); g.fillStyle = teinte("#2a5a3c", "#a8c56e", 0.25 + t * 0.5 + R(-0.1, 0.12)); g.fill(); g.restore(); } }
    trait(256, 510, 256, 20, 6, "#6f8a4a");
  });
  dans(EPI, () => {
    trait(256, 510, 256, 90, 7, "#4f6b3a");
    for (let k = 0; k < 11; k++) { const y = 470 - k * 22, s = k % 2 ? 1 : -1; g.save(); g.translate(256, y); g.rotate(s * 0.95); g.beginPath(); formes.pointue(46); g.fillStyle = teinte("#3f6336", "#7f9a4c", R()); g.fill(); g.restore(); }
    for (let i = 0; i < 900; i++) { const t = R(), l = 116 * Math.sin(PI * (0.12 + t * 0.85)), s = R(-1, 1); g.fillStyle = teinte("#a9731c", "#ffd968", R(0.2, 1)); g.beginPath(); g.arc(256 + s * l, 250 - t * 215 + Math.abs(s) * 34, R(4, 8), 0, 7); g.fill(); }
  });
  dans(ECORCE, () => {
    g.fillStyle = "#9b8d80"; g.fillRect(0, 0, 250, 512);
    for (let i = 0; i < 620; i++) { const x = R(0, 250), y = R(-40, 512), l = R(20, 90); trait(x, y, x + R(-6, 6), y + l, R(1.5, 6), teinte("#4d4038", "#d8cbbb", R())); }
    g.fillStyle = "#e9e2d2"; g.fillRect(250, 0, 200, 512);
    for (let i = 0; i < 90; i++) { const x = R(250, 440), y = R(0, 512), l = R(8, 60); g.fillStyle = teinte("#2b2723", "#b7ad9c", R() ** 2); g.fillRect(x, y, l, R(2, 6)); }
    g.fillStyle = "#fff"; g.fillRect(450, 0, 62, 512);
  });
  THREE.ColorManagement.enabled = true;
  // La couleur sans trou d'un cote, la decoupe de l'autre : pas de lisere noir autour des feuilles.
  const toile = f => { const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; f(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const map = toile(c => { FONDS.forEach((f, i) => { c.fillStyle = f; c.fillRect(i % 4 * CASE, (i / 4 | 0) * CASE, CASE, CASE); }); c.drawImage(encre, 0, 0); });
  map.colorSpace = THREE.SRGBColorSpace;
  const alphaMap = toile(c => { c.drawImage(encre, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = "#fff"; c.fillRect(0, 0, 2048, 1024); c.globalCompositeOperation = "destination-over"; c.fillStyle = "#000"; c.fillRect(0, 0, 2048, 1024); });
  return { map, alphaMap };
}

// ---- Les arbres, branche par branche ----

function tisseur() {
  const P = [], N = [], T = [], C = [], c = new THREE.Color(), a = V(), b = V(), haut = V(0, 1, 0);
  const point = (p, n, uv, teinte, k) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); T.push(...uv); C.push(teinte.r * k, teinte.g * k, teinte.b * k); };
  const quatre = (q, x, y, z, w) => { for (const i of [x, y, z, y, w, z]) point(...q[i]); };
  return {
    // Une branche de conifere : quatre facettes pliees sur la nervure, qui retombent au bout.
    rame(o, az, l, large, tombe, hex, k0, k1) {
      const d = V(Math.cos(az), 0, Math.sin(az)), cote = V(-d.z, 0, d.x), t = c.set(hex).clone(), q = [];
      for (const s of [0, 0.52, 1]) { const m = V().copy(o).addScaledVector(d, l * s); m.y += l * (0.14 * Math.sin(PI * s * 0.8) - tombe * s * s); for (const e of [-1, 0, 1]) { const p = V().copy(m).addScaledVector(cote, e * large * 0.5); if (e) p.y -= large * 0.17; q.push([p, V().copy(d).multiplyScalar(0.62).addScaledVector(cote, e * 0.4).add(haut).normalize(), UV(RAMEAU, e * 0.5 + 0.5, s), t, mix(k0, k1, s) * (e ? 1 : 0.86)]); } }
      for (const r of [0, 3]) for (const e of [0, 1]) quatre(q, r + e, r + e + 1, r + e + 3, r + e + 4);
    },
    // Une carte de feuilles, debout sur sa base (racine) ou centree.
    carte(p, axe, l, h, c0, normale, hex, k0, k1, tour = 0, racine = false) {
      a.copy(axe).normalize(); b.crossVectors(a, Math.abs(a.y) > 0.9 ? V(1, 0, 0) : haut).normalize().applyAxisAngle(a, tour);
      const t = c.set(hex).clone(), y0 = racine ? 0 : -0.5, q = [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]].map(([x, y]) => [V().copy(p).addScaledVector(b, x * l).addScaledVector(a, (y + y0) * h), normale, UV(c0, x + 0.5, y), t, mix(k0, k1, y)]);
      quatre(q, 0, 1, 2, 3);
    },
    // Un tronc un peu conique, d'un point a un autre. u0, u1 : la bande d'ecorce.
    tronc(p, q, r0, r1, hex, u0, u1, n = 7) {
      a.subVectors(q, p).normalize(); b.crossVectors(a, Math.abs(a.y) > 0.9 ? V(1, 0, 0) : haut).normalize();
      const t = c.set(hex).clone(), e = V().crossVectors(a, b), s = [];
      for (let i = 0; i <= n; i++) { const w = i / n * PI * 2, d = V().addScaledVector(b, Math.cos(w)).addScaledVector(e, Math.sin(w)); for (const [o, r, v] of [[p, r0, 0], [q, r1, 1]]) s.push([V().copy(o).addScaledVector(d, r), d, UV(ECORCE, mix(u0, u1, i / n), v), t, v ? 0.8 : 0.62]); }
      for (let i = 0; i < n; i++) quatre(s, i * 2 + 2, i * 2, i * 2 + 3, i * 2 + 1);
    },
    // Le coeur sombre : on ne voit jamais le ciel a travers la masse.
    coeur(geo, hex, x, y, z, sx, sy, sz) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, t = c.set(hex).clone(); for (let i = 0; i < p.count; i++) { const n = V().fromBufferAttribute(p, i); point(V(n.x * sx + x, n.y * sy + y, n.z * sz + z), n.clone().normalize(), BLANC, t, 0.75 + 0.25 * n.y); } },
    coule() { const g = new THREE.BufferGeometry(); for (const [n, v, k] of [["position", P, 3], ["normal", N, 3], ["uv", T, 2], ["color", C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, k)); g.computeBoundingBox(); return g; }
  };
}

function conifere(R, { h, r, etages, branches, tombe, hex, bas = 0.1, large = 1.25 }) {
  const t = tisseur(), penche = V(R(-0.25, 0.25), 0, R(-0.25, 0.25)), axe = y => V(penche.x * (y / h) ** 2, y, penche.z * (y / h) ** 2);
  t.tronc(V(0, -0.4, 0), axe(h * 0.55), r * 0.105 + 0.05, r * 0.05 + 0.02, 0xa58a72, 0, 0.24);
  t.coeur(new THREE.ConeGeometry(1, 1, 7, 1, true), 0x16352c, penche.x * 0.4, h * (0.985 + bas) / 2, penche.z * 0.4, r * 0.4, h * (0.985 - bas), r * 0.4);
  for (let e = 0; e < etages; e++) {
    const k = e / (etages - 1), y = h * mix(bas, 0.945, k ** 0.94), ray = r * ((1 - k) ** 0.86 * 0.9 + 0.13), n = Math.round(mix(branches, 4, k)), o = axe(y);
    for (let i = 0; i < n; i++) { const l = ray * R(0.7, 1.24), w = Math.min(2.1, l * large * Math.tan(PI / n) * 1.9 + 0.18), ombre = mix(0.6, 1.08, k); t.rame(V(o.x, o.y + l * R(-0.06, 0.24), o.z), (i + e * 0.5 + R(-0.22, 0.22)) / n * PI * 2, l, w, tombe * R(0.75, 1.2), hex, 0.34 * ombre, 1.12 * ombre); }
  }
  for (let i = 0; i < 3; i++) t.rame(V(axe(h).x, h * 0.93, axe(h).z), i * 2.1, 0.2, 0.34, -2.6, hex, 0.8, 1.2);
  return t.coule();
}
function pin(R) {
  const t = tisseur(), h = 10.6, haut = y => V(0.55 * Math.sin(y * 0.22), y, 0.3 * Math.sin(y * 0.31 + 1));
  for (let k = 0; k < 4; k++) t.tronc(haut(k * 2.5 - (k ? 0 : 0.4)), haut(k * 2.5 + 2.55), 0.3 - k * 0.055, 0.245 - k * 0.055, 0xb08a70, 0, 0.24, 6);
  for (const [y, l, az, s] of [[4.6, 2.3, 0.4, 1], [5.4, 2.5, 3.5, 1.1], [6.4, 2.1, 1.9, 1.05], [7.1, 2.0, 5.1, 1], [8.1, 1.4, 0.9, 0.95], [8.6, 1.3, 3.3, 0.9], [9.6, 0.5, 2, 1], [10.5, 0.1, 0, 0.75]]) {
    const o = haut(y - 0.5), p = haut(y).add(V(Math.cos(az) * l, 0.25, Math.sin(az) * l)); t.tronc(o, p, 0.085, 0.04, 0x9a7a62, 0, 0.12, 4);
    t.coeur(new THREE.IcosahedronGeometry(1, 0), 0x17382e, p.x, p.y + 0.1, p.z, 1.05 * s, 0.26 * s, 1.05 * s);
    for (let i = 0; i < 19; i++) { const a = i * 2.4 + R(-0.3, 0.3), q = Math.sqrt((i + 0.4) / 19), d = V(Math.cos(a) * q, mix(1.05, 0.16, q), Math.sin(a) * q).normalize(), k = mix(1.12, 0.72, q) * mix(0.8, 1.08, y / h); t.carte(V(p.x + d.x * 0.95 * s * q, p.y + d.y * 0.16, p.z + d.z * 0.95 * s * q), d, 1.05 * s, 0.98 * s, AIGUILLES, V(d.x * 0.7, 1, d.z * 0.7).normalize(), 0xf0f4e4, 0.4 * k, 1.15 * k, R(0, PI), true); }
  }
  return t.coule();
}
// Un feuillu : des touffes rondes sur une charpente. masses : [x, y, z, rayon].
function feuillu(R, { masses, n, taille, c0, hexs, tronc, h, u = [0, 0.24], coeur }) {
  const t = tisseur(), mi = masses.reduce((s, m) => s + m[1], 0) / masses.length;
  if (tronc) { t.tronc(V(0, -0.4, 0), V(0.08, h * 0.5, 0.05), tronc, tronc * 0.6, u[0] ? 0xffffff : 0xa89482, ...u); for (const [x, y, z] of masses) t.tronc(V(0.06, h * 0.32 + y * 0.12, 0.04), V(x * 0.8, y, z * 0.8), tronc * 0.42, tronc * 0.18, u[0] ? 0xe9e2d2 : 0x9a8674, ...u, 4); }
  masses.forEach(([x, y, z, r], m) => {
    t.coeur(new THREE.IcosahedronGeometry(1, 0), coeur, x, y, z, r * 0.55, r * 0.45, r * 0.55);
    for (let i = 0; i < n; i++) {
      const v = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + m, q = Math.sqrt(1 - v * v), d = V(Math.cos(a) * q, v, Math.sin(a) * q), e = r * (i % 4 ? R(0.55, 0.95) : R(1, 1.38)), p = V(x + d.x * e, y + d.y * e * 0.8, z + d.z * e), nn = V(p.x * 0.5 + d.x * 0.6, (p.y - mi) * 0.35 + d.y * 0.5 + 0.5, p.z * 0.5 + d.z * 0.6).normalize();
      const k = mix(0.42, 1.12, clamp(d.y * 0.42 + 0.55 + (y - mi) * 0.12)) * R(0.86, 1.1), axe = V(d.x + R(-0.5, 0.5), d.y + R(-0.2, 0.9), d.z + R(-0.5, 0.5));
      t.carte(p, V().crossVectors(d, axe).add(V(0, 0.5, 0)), taille * R(0.85, 1.2), taille * R(0.85, 1.2), c0, nn, hexs[(i + m) % hexs.length], k * 0.86, k, R(-0.5, 0.5));
    }
  });
  return t.coule();
}

export const ESPECES = ["sapin", "epinette", "pin", "pruche", "bouleau", "erable", "buisson", "vinaigrier"];

export function flore({ road, renderer, leger, carte }) {
  const R = hasard(1789), { map, alphaMap } = planche(), n = leger ? 0.6 : 1;
  const geos = [
    conifere(R, { h: 8.6, r: 2.35, etages: 10, branches: 9, tombe: 0.34, hex: 0xe9f2ea }),
    conifere(R, { h: 10.6, r: 1.4, etages: 13, branches: 7, tombe: 0.62, hex: 0xbfd6d4, bas: 0.07, large: 1.1 }),
    pin(R),
    conifere(R, { h: 6.4, r: 2.25, etages: 9, branches: 9, tombe: 0.7, hex: 0xf6eec0, bas: 0.05, large: 1.3 }),
    feuillu(R, { h: 8, tronc: 0.15, u: [0.5, 0.86], n: 22 * n | 0, taille: 1.1, c0: RONDES, coeur: 0x6a4a18, hexs: [0xd9a23c, 0xc08a30, 0xe6bd58, 0xa8a040], masses: [[0.05, 7.4, 0, 0.62], [0.5, 6.4, 0.2, 0.85], [-0.55, 5.9, -0.3, 0.9], [0.25, 5.1, 0.7, 0.95], [-0.35, 4.7, -0.75, 0.9], [0.85, 3.9, -0.2, 0.8], [-0.8, 3.4, 0.35, 0.7]] }),
    feuillu(R, { h: 6.6, tronc: 0.22, n: 23 * n | 0, taille: 1.25, c0: ERABLE, coeur: 0x5a2c14, hexs: [0xc46a30, 0xa8522c, 0xd9933e, 0xb98a3a, 0xc9552c], masses: [[0.2, 6.3, 0, 0.95], [1, 5.5, 0.5, 1.05], [-0.95, 5.3, -0.3, 1.1], [0.3, 4.5, 1.3, 1], [-0.4, 4.4, -1.35, 1.05], [1.85, 4, -0.2, 0.85], [-1.9, 3.7, 0.3, 0.9], [0.1, 3.3, 0.2, 0.8]] }),
    feuillu(R, { n: 26 * n | 0, taille: 0.78, c0: PETITES, coeur: 0x1d3a28, hexs: [0x5f8a4c, 0x4c7a47, 0x7d9a52], masses: [[0, 0.62, 0, 0.72], [0.72, 0.42, 0.2, 0.5], [-0.62, 0.46, -0.2, 0.55]] }),
    feuillu(R, { h: 1.6, tronc: 0.05, n: 13 * n | 0, taille: 0.78, c0: PETITES, coeur: 0x4a2414, hexs: [0x96502a, 0xb06a32, 0x7f4426, 0x8f7a34], masses: [[0, 1.55, 0, 0.36], [0.62, 1.25, 0.25, 0.4], [-0.6, 1.35, -0.15, 0.42], [0.2, 0.95, 0.55, 0.36], [-0.25, 0.9, -0.5, 0.38], [1.1, 0.8, -0.15, 0.32]] })
  ];
  const tailles = geos.map(g => { const b = g.boundingBox; return [Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 2 + 0.2, b.max.y + 0.1]; });
  const decoupe = { map, alphaMap, alphaTest: 0.42, side: THREE.DoubleSide };

  // ---- La photo de chaque arbre, prise au chargement ----

  const album = new THREE.WebGLRenderTarget(leger ? 1024 : 2048, leger ? 256 : 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.SRGBColorSpace, samples: 4 });
  {
    const s = new THREE.Scene(), oeil = new THREE.OrthographicCamera(-0.5, 0.5, 1, 0, 0.1, 60), l = album.width / 8, image = renderer.getRenderTarget(), vide = renderer.autoClear;
    const fond = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ blending: THREE.NoBlending, depthTest: false, depthWrite: false, uniforms: { c: { value: new THREE.Color() } }, vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "uniform vec3 c; void main(){ gl_FragColor = vec4(c, 0.); }" }));
    fond.frustumCulled = false; fond.renderOrder = -1;
    const m = new THREE.MeshBasicMaterial({ ...decoupe, vertexColors: true, toneMapped: false });
    album.scissorTest = true; oeil.position.set(0, 0, 30);
    geos.forEach((g, i) => {
      s.clear(); s.add(fond, new THREE.Mesh(g, m)); fond.material.uniforms.c.value.set([0x24493a, 0x203f38, 0x2b5442, 0x3a5a34, 0xa06a1e, 0x8e3418, 0x3f6238, 0x7c3220][i]);
      Object.assign(oeil, { left: -tailles[i][0] / 2, right: tailles[i][0] / 2, top: tailles[i][1], bottom: 0 }); oeil.updateProjectionMatrix();
      album.viewport.set(i * l, 0, l, album.height); album.scissor.set(i * l, 0, l, album.height);
      renderer.setRenderTarget(album); renderer.autoClear = true; renderer.render(s, oeil);
    });
    renderer.setRenderTarget(image); renderer.autoClear = vide; m.dispose(); fond.material.dispose();
  }
  const carton = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), CASIER = "attribute float casier;";
  // Des photos d'arbres plantees dans le decor. arbres : [{ e: espece, x, y, z, s, sy, t: teinte, fixe }]
  function affiches(arbres, options, ombre = false) {
    const g = carton.clone(), d = new THREE.Object3D(), c = new THREE.Color();
    g.setAttribute("casier", new THREE.InstancedBufferAttribute(new Float32Array(arbres.map(a => a.e)), 1));
    const lecture = { tete: `varying float vC; varying vec2 vU; uniform sampler2D album;`, uniforms: { album: { value: album.texture } } };
    // Le numero de la case passe par l'uv : la photo se lit dans la bonne colonne.
    const m = monde(new THREE.MeshLambertMaterial({ alphaTest: 0.4, side: THREE.DoubleSide, alphaToCoverage: !leger }), { affiche: "cameraPosition.xz - pw.xz", feuille: true, fil: 0.5, ...options, ...lecture });
    const avant = m.onBeforeCompile, brancher = s => { s.vertexShader = s.vertexShader.replace("void main() {", `${CASIER} void main() { vC = casier; vU = uv;`); s.fragmentShader = s.fragmentShader.replace("#include <alphatest_fragment>", "vec4 ph = texture2D(album, vec2((vC + clamp(vU.x, .02, .98)) / 8., vU.y)); diffuseColor.rgb *= ph.rgb; diffuseColor.a = min(1., ph.a * 1.25);\n#include <alphatest_fragment>"); };
    m.onBeforeCompile = s => { avant(s); brancher(s); };
    const im = new THREE.InstancedMesh(g, m, arbres.length);
    arbres.forEach((a, i) => { d.position.set(a.x, a.y, a.z); d.scale.set(tailles[a.e][0] * a.s, tailles[a.e][1] * a.s * (a.sy ?? 1), a.fixe ? 0 : 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.setHSL(...(a.t ?? [0.15, 0.1, 0.8]))); });
    im.frustumCulled = false;
    if (ombre) {
      // La meme photo, tournee vers le soleil, fait l'ombre : une foret entiere pour presque rien.
      const p = monde(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, side: THREE.DoubleSide }), { boucle: options.boucle, affiche: "vec2(-10., 20.)", plat: true, ...lecture }), a2 = p.onBeforeCompile;
      p.onBeforeCompile = s => { a2(s); brancher(s); };
      im.customDepthMaterial = p; im.castShadow = true;
    }
    return im;
  }

  // ---- Planter ----

  const fixe = new THREE.Group(); fixe.position.x = AXE; road.add(fixe);
  const arbres = [];
  const libre = (x, z, r, trous) => trous.every(t => { let dz = Math.abs(t.z - z); dz = Math.min(dz, MONDE - dz); return Math.hypot((t.x - x) / (t.rx ?? t.r), dz / (t.rz ?? t.r)) > 1; });
  function plante(trous) {
    const cases = new Map(), cle = (x, z) => `${x / 6 | 0},${z / 6 | 0}`;
    const loin = (x, z, d) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const a of cases.get(`${(x / 6 | 0) + i},${(z / 6 | 0) + j}`) ?? []) if (Math.hypot(a.x - x, a.z - z) < d) return false; return true; };
    const met = (e, x, z, s, d) => { if (!libre(x, z, 1, trous) || !loin(x, z, d)) return; const a = { e, x, z, y: hauteur(x, z) - 0.08, s, sy: R(0.9, 1.16), a: R(0, 6.28), t: e < 4 ? [R(0.05, 0.3), R(0.02, 0.2), R(0.62, 0.9)] : [R(0.04, 0.14), R(0.05, 0.3), R(0.66, 0.9)] }; arbres.push(a); const k = cle(x, z); cases.has(k) || cases.set(k, []); cases.get(k).push(a); };
    // Des bosquets : la meme espece se tient ensemble, avec quelques intrus.
    const coin = (x, z) => Math.sin(z * 0.047 + x * 0.05) + Math.sin(z * 0.021 - x * 0.09 + 2) + Math.sin(z * 0.11 + 4) * 0.5;
    for (let i = 0; i < 2600 * n && arbres.length < 470 * n; i++) {
      const f = R() ** 1.45, x = 13.5 + f * 78, z = R(0, MONDE), c = coin(x, z) + R(-0.7, 0.7), e = f > 0.5 ? (c > 0 ? 0 : 1) : c > 1.15 ? 4 : c > 0.62 ? 2 : c > -0.2 ? 0 : c > -0.9 ? 1 : c > -1.35 ? 3 : 5;
      met(e, x, z, R(0.72, 1.12) * mix(e === 5 || e === 4 ? 0.8 : 0.86, 1.18, f), e === 2 ? 4.6 : e > 3 ? 4 : 2.9 + f);
    }
    // A droite, la prairie reste ouverte sur la baie : quelques sujets seulement, loin du passage de la camera.
    for (let i = 0; i < 900 * n && arbres.length < 575 * n; i++) { const f = R(), x = -27 - f * 42, z = R(0, MONDE), c = coin(x * 0.4 + 9, z); if (c < 0.75) continue; met(c > 1.6 ? 5 : c > 1.25 ? 2 : R() < 0.5 ? 0 : 4, x, z, R(0.6, 0.95), 4.4); }
    for (let i = 0; i < 260 * n; i++) { const g = i % 3, x = g ? R(10.8, 24) : -R(17, 44); met(R() < 0.8 ? 6 : 7, x, R(0, MONDE), R(0.55, 1.15), 1.9); }
    for (const a of arbres) a.fixe = a.x > 52 || a.x < -58;
    fixe.add(affiches(arbres, { boucle: MONDE, fondu: -1 }, true));
    arbres.forEach(a => a.fixe || proches[a.e].liste.push(a));
    for (const p of proches) { p.liste.forEach(a => { d.position.set(a.x, a.y, a.z); d.rotation.set(0, a.a, 0); d.scale.set(a.s, a.s * a.sy, a.s); d.updateMatrix(); a.m = d.matrix.clone(); a.c = new THREE.Color().setHSL(...a.t); }); p.mesh = new THREE.InstancedMesh(p.geo, feuillage, Math.max(1, p.liste.length)); p.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); p.mesh.frustumCulled = false; p.mesh.receiveShadow = false; fixe.add(p.mesh); }
    return arbres;
  }
  const d = new THREE.Object3D();
  const feuillage = monde(new THREE.MeshLambertMaterial({ ...decoupe, vertexColors: true, alphaToCoverage: !leger }), { boucle: MONDE, fondu: 1, vent: 0.02, feuille: true, fil: 0.75 });
  const proches = geos.map(geo => ({ geo, liste: [], vus: -1 }));

  // Chaque image, on ne garde que les arbres complets que la camera voit. Rien n'est recalcule si la liste n'a pas change.
  const axe = V();
  function trie(camera) {
    camera.getWorldDirection(axe);
    const px = camera.position.x - AXE, pz = camera.position.z, large = Math.cos(Math.min(1.45, Math.atan(Math.tan(camera.fov * PI / 360) * Math.max(camera.aspect, 1) * 1.45) + 0.12));
    for (const p of proches) {
      let k = 0, somme = 0;
      p.liste.forEach((a, i) => {
        const z = devant(a.z); if (Math.abs(z) > REGLES.pres + 1) return;
        const x = a.x - px, w = z - pz, l = Math.hypot(x, w); if (l > 9 && (x * axe.x + w * axe.z) / l < large) return;
        a.k = k++; somme = (somme * 31 + i + 7) % 1000003; p.liste[i].vu = true;
      });
      const cle = k * 1000003 + somme;
      if (cle !== p.vus) { p.vus = cle; let j = 0; for (const a of p.liste) if (a.vu) { p.mesh.setMatrixAt(j, a.m); p.mesh.setColorAt(j++, a.c); } p.mesh.count = k; p.mesh.instanceMatrix.needsUpdate = p.mesh.instanceColor.needsUpdate = true; }
      for (const a of p.liste) a.vu = false;
      p.mesh.visible = k > 0;
    }
  }

  // ---- Les herbes : tout tourne en rond autour du char, dans la carte graphique ----

  const TOUR = 120, vert = plus => monde(peint({ side: THREE.DoubleSide }), { boucle: TOUR, feuille: true, carte, ...plus });
  const seme = (geo, m, places, teinte) => {
    const im = new THREE.InstancedMesh(geo, m, places.length), c = new THREE.Color();
    places.forEach(([x, z, s, sy = 1], i) => { d.position.set(x, hauteur(x, z) - 0.03, z); d.rotation.set(0, R(0, 6.28), 0); d.scale.set(s, s * sy, s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); teinte && im.setColorAt(i, c.setHSL(...teinte(x, z))); });
    im.frustumCulled = false; im.receiveShadow = true; fixe.add(im);
  };
  const place = (n, a, b, s0, s1, p = 1.7) => Array.from({ length: n }, (_, i) => [(i % 2 ? 1 : -1) * (a + R() ** p * (b - a)), R(0, TOUR), R(s0, s1), R(0.75, 1.25)]);
  const brins = (n, large, h, ouvert, bas, haut, simple = false) => {
    const p = [], c = [], N = [], A = new THREE.Color(bas), B = new THREE.Color(haut);
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R(0, 0.7), r = R(0.02, 0.2), o = R(0.35, 1) * ouvert, H = h * R(0.6, 1), x = Math.cos(a) * r, z = Math.sin(a) * r, X = -Math.sin(a) * large, Z = Math.cos(a) * large, mx = x + Math.cos(a) * o * 0.35, mz = z + Math.sin(a) * o * 0.35, my = H * 0.6; if (simple) { p.push(x - X, 0, z - Z, x + X, 0, z + Z, x + Math.cos(a) * o, H, z + Math.sin(a) * o); for (const k of [0, 0, 1]) { c.push(mix(A.r, B.r, k), mix(A.g, B.g, k), mix(A.b, B.b, k)); N.push(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35); } continue; } p.push(x - X, 0, z - Z, x + X, 0, z + Z, mx + X * 0.7, my, mz + Z * 0.7, x - X, 0, z - Z, mx + X * 0.7, my, mz + Z * 0.7, mx - X * 0.7, my, mz - Z * 0.7, mx - X * 0.7, my, mz - Z * 0.7, mx + X * 0.7, my, mz + Z * 0.7, x + Math.cos(a) * o, H, z + Math.sin(a) * o); for (const k of [0, 0, 0.6, 0, 0.6, 0.6, 0.6, 0.6, 1]) { c.push(mix(A.r, B.r, k), mix(A.g, B.g, k), mix(A.b, B.b, k)); N.push(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); return g;
  };
  const q = leger ? 0.34 : 1, sec = (x, z) => clamp(0.5 + 0.5 * Math.sin(x * 0.31 + z * 0.105) * Math.cos(z * 0.21 - x * 0.12) + R(-0.25, 0.25));
  // Pres de la route, des brins qui plient ; plus loin, une lame simple suffit.
  const herbe = vert({ vent: 0.34, fil: 1.1 }), verdure = (x, z) => [mix(0.27, 0.12, sec(x, z)), 0.32, R(0.62, 0.86)];
  seme(brins(6, 0.026, 0.52, 0.24, 0x274c2c, 0xb6c468), herbe, place(1000 * q | 0, 6.15, 13, 0.55, 1.35, 1.5), verdure);
  seme(brins(7, 0.034, 0.5, 0.26, 0x274c2c, 0xb6c468, true), herbe, place(1300 * q | 0, 9, 34, 0.7, 1.5, 1.25), verdure);
  seme(brins(7, 0.02, 1.02, 0.3, 0x4d5a2e, 0xf0d590), vert({ vent: 0.3, fil: 1.3 }), place(620 * q | 0, 7.8, 34, 0.6, 1.2, 1.3).filter(([x, z]) => sec(x, z) > 0.42), () => [R(0.09, 0.13), 0.4, R(0.7, 0.88)]);
  // Les quenouilles, les pieds dans le fosse.
  seme((() => { const { pose, coule } = assembleur(); for (let k = 0; k < 4; k++) { const x = R(-0.3, 0.3), z = R(-0.35, 0.35), h = R(1.05, 1.5); barre(pose, V(x, 0, z), V(x, h, z), 0.01, 0x6b7a3c, 3); pose(tube(0.028, 0.026, 0.19, 6), 0x3f3024, x, h, z); barre(pose, V(x, h + 0.09, z), V(x, h + 0.22, z), 0.005, 0xa98f5e, 3); } return coule(); })(), vert({ vent: 0.12, fil: 0.6 }), Array.from({ length: 22 * q | 0 }, (_, i) => [(i % 2 ? 1 : -1) * R(7.9, 9), 14 + (R(0, 1) + R(0, 1)) * 14 + (R() < 0.5 ? 0 : 62), i % 2 ? R(0.85, 1.2) : R(0.65, 0.85)]));
  const cartes = plus => monde(new THREE.MeshLambertMaterial({ ...decoupe, vertexColors: true, alphaToCoverage: !leger }), { boucle: TOUR, feuille: true, carte, ...plus });
  const enCartes = cartes({ vent: 0.13, fil: 0.9 });
  seme((() => { const t = tisseur(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + R(-0.3, 0.3), l = R(0.62, 0.86), dd = V(Math.cos(a), 0, Math.sin(a)), t0 = V(dd.x * 0.05, 0, dd.z * 0.05), t1 = V(dd.x * l * 0.52, l * 0.52, dd.z * l * 0.52); t.carte(t0, V(dd.x, 1.1, dd.z), 0.42, l, FOUGERE, V(dd.x * 0.5, 1, dd.z * 0.5).normalize(), 0xf4ffd8, 0.4, 1.05, 0, true); t.carte(t1, V(dd.x, 0.12, dd.z), 0.4, l * 0.72, FOUGERE, V(dd.x * 0.5, 1, dd.z * 0.5).normalize(), 0xf4ffd8, 0.72, 1.12, 0, true); } return t.coule(); })(), enCartes, place(150 * q | 0, 10.4, 30, 0.8, 1.5).map(p => [Math.abs(p[0]), ...p.slice(1)]));
  seme((() => { const t = tisseur(); for (let k = 0; k < 5; k++) { const a = k * 1.9, r = R(0.05, 0.3); for (const e of [0, 1.57]) t.carte(V(Math.cos(a) * r, 0, Math.sin(a) * r), V(R(-0.12, 0.12), 1, R(-0.12, 0.12)), 0.34, R(0.75, 1.05), EPI, V(0, 1, 0), 0xffffff, 0.6, 1.1, a + e, true); } return t.coule(); })(), enCartes, place(105 * q | 0, 7.4, 24, 0.75, 1.15, 1.2).map(([x, z, s]) => [x, 30 + z % 34, s]));
  // Des asters, en petites taches.
  seme((() => { const { pose, coule } = assembleur(); for (let k = 0; k < 9; k++) { const x = R(-0.45, 0.45), z = R(-0.45, 0.45), h = R(0.26, 0.5), t = -1.1 + R(-0.3, 0.3); pose(new THREE.PlaneGeometry(0.016, h), 0x44743a, x, h / 2, z); pose(new THREE.CircleGeometry(0.058, 6), k % 3 ? 0xb9a2d0 : 0xf5ead6, x, h, z, t); pose(new THREE.CircleGeometry(0.02, 4), 0xe9b949, x, h + 0.008, z + 0.004, t); } return coule(); })(), vert({ vent: 0.2 }), place(44 * q | 0, 6.9, 18, 0.8, 1.3).map(([x, z, s]) => [x, 78 + z % 30, s]));

  // Les roches moussues et les souches.
  const mousse = monde(peint({}), { boucle: TOUR, carte });
  const roche = (() => { const g = new THREE.IcosahedronGeometry(1, leger ? 1 : 2), p = g.attributes.position, c = [], A = new THREE.Color(), M = new THREE.Color(0x6f8a4a), v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.2 * Math.sin(v.x * 2.6 + 1) * Math.cos(v.z * 2.9) + 0.13 * Math.sin(v.y * 5 + v.x * 4.2) + 0.05 * Math.sin(v.z * 11 + v.x * 9); p.setXYZ(i, v.x * k * 1.1, Math.max(-0.35, v.y * k * 0.72), v.z * k); A.set(0x8b867b).multiplyScalar(0.72 + 0.34 * clamp(v.y + 0.4)).lerp(M, clamp((v.y - 0.32 + 0.3 * Math.sin(v.x * 7) * Math.cos(v.z * 6)) * 2.4) * 0.9); c.push(A.r, A.g, A.b); } g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute("uv"); g.computeVertexNormals(); return g; })();
  { // Des normales lisses : la meme pour tous les sommets confondus.
    const p = roche.attributes.position, no = roche.attributes.normal, s = new Map(), cle = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < p.count; i++) { const k = cle(i); s.has(k) || s.set(k, V()); s.get(k).add(V().fromBufferAttribute(no, i)); } for (let i = 0; i < p.count; i++) no.setXYZ(i, ...s.get(cle(i)).normalize().toArray());
  }
  seme(roche, mousse, Array.from({ length: leger ? 14 : 24 }, (_, i) => { const gros = i < 7, c = i % 2 ? 1 : -1; return [c * (gros ? R(10.5, 17) : R(6.6, 12)), R(0, TOUR), gros ? R(0.55, 1.15) : R(0.12, 0.3), R(0.8, 1.2)]; }));
  seme((() => { const { pose, coule } = assembleur(); pose(tube(0.42, 0.3, 0.55, 9), 0x6a5240, 0, 0.25, 0); pose(tube(0.285, 0.285, 0.02, 9), 0xd9b684, 0, 0.535, 0); pose(tube(0.17, 0.17, 0.024, 9), 0xb98f5e, 0, 0.54, 0); for (let k = 0; k < 5; k++) barre(pose, V(Math.cos(k * 1.26) * 0.25, 0.24, Math.sin(k * 1.26) * 0.25), V(Math.cos(k * 1.26) * 0.62, -0.06, Math.sin(k * 1.26) * 0.62), 0.075, 0x5c4635, 5); pose(bille(0.2, 7), 0x6f8a4a, 0.27, 0.34, 0.1, 0, 0, 0, [0.7, 0.8, 1]); return coule(); })(), mousse, Array.from({ length: 7 }, () => [R(11.5, 19), R(0, TOUR), R(0.8, 1.5)]));

  return { plante, trie, affiches, tailles, compte: () => proches.map(p => p.mesh.count) };
}
