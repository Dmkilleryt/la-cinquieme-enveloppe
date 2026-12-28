// Tout ce qui est loin et ne bouge pas : les montagnes boisees, Hyland Point au bord de la baie, et le manoir de Corvo sur sa colline.
// La ville est faite de vraies facades peintes : corniches, vitrines, fenetres. Les fenetres s'allument une a une.
import * as THREE from "three";
import { V, PI, mix, clamp, doux, hasard, monde, assembleur, bloc, boite, tube, cone, bille, barre, peint, EAU, SOLEIL, U, COURBE } from "./route-matiere.js";

const D = PI / 180, T = "'Barlow Condensed', Impact, sans-serif", BELLE = "Shrikhand, Georgia, serif";
const ou = (az, r) => [Math.sin(az * D) * r, Math.cos(az * D) * r], ecart = (a, b) => Math.atan2(Math.sin((a - b) * D), Math.cos((a - b) * D)) / D, AZ_SOLEIL = Math.atan2(SOLEIL.x, SOLEIL.z) / D;
export const MANOIR = [161, 245, 43]; // azimut, distance, hauteur de la colline

// ---- Les facades ----

// Huit immeubles. La couleur d'un cote ; de l'autre, la lumiere : rouge = force, vert = heure ou elle s'allume, bleu = teinte.
const FACADES = [
  { mur: "#a9604a", fonce: "#7c4030", etages: 5, col: 4, brique: 1 }, { mur: "#b9a88c", fonce: "#8f8068", etages: 7, col: 5 }, { mur: "#6f7f7c", fonce: "#53615f", etages: 9, col: 6 }, { mur: "#c4935c", fonce: "#94683c", etages: 4, col: 5, brique: 1 },
  { mur: "#8a4f42", fonce: "#653529", etages: 6, col: 4, brique: 1 }, { mur: "#d3c5a4", fonce: "#a5977a", etages: 5, col: 6 }, { mur: "#5d6e63", fonce: "#43524a", etages: 3, col: 6, hangar: 1 }, { mur: "#917a6a", fonce: "#6d594c", etages: 8, col: 4 }
];
function peindre(paint) {
  const R = hasard(8181), l = 512, lumiere = document.createElement("canvas"); lumiere.width = 2048; lumiere.height = 1024;
  const e = lumiere.getContext("2d"); e.fillStyle = "#000"; e.fillRect(0, 0, 2048, 1024);
  const map = paint(2048, 1024, g => FACADES.forEach((f, i) => {
    const X = i % 4 * l, Y = (i / 4 | 0) * l, W = l, H = l; // chaque facade tient dans 512 x 512
    g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.translate(X, Y); e.save(); e.beginPath(); e.rect(X, Y, W, H); e.clip(); e.translate(X, Y);
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, f.mur); q.addColorStop(1, f.fonce); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (f.brique) for (let y = 0; y < H; y += 9) for (let x = (y / 9 & 1) * 11; x < W; x += 22) { g.fillStyle = R() < 0.5 ? "#0000001c" : "#ffffff12"; g.fillRect(x, y, 20, 7); }
    else for (let i2 = 0; i2 < 260; i2++) { g.fillStyle = R() < 0.5 ? "#0000000d" : "#ffffff10"; g.fillRect(R(0, W), R(0, H), R(20, 90), R(2, 10)); }
    const haut = 40, bas = f.hangar ? 40 : 92, ph = (H - haut - bas) / f.etages, pl = W / f.col;
    const fen = (x, y, w, h2, arc) => {
      g.fillStyle = "#00000050"; g.fillRect(x - 6, y - 5, w + 12, h2 + 12); g.fillStyle = f.fonce; g.fillRect(x - 5, y - 6, w + 10, h2 + 10); g.fillStyle = "#c9bb9c"; g.fillRect(x - 7, y + h2 + 1, w + 14, 4);
      const v = g.createLinearGradient(x, y, x + w, y + h2); v.addColorStop(0, "#5b7074"); v.addColorStop(0.5, "#2c3b40"); v.addColorStop(1, "#1d292d"); g.fillStyle = v; g.fillRect(x, y, w, h2); if (arc) { g.beginPath(); g.arc(x + w / 2, y, w / 2, PI, 0); g.fill(); }
      const b = R(); if (b < 0.62) { const c = `rgb(${R(150, 255) | 0},${R(0, 235) | 0},${R() < 0.8 ? R(0, 90) | 0 : 200})`; e.fillStyle = c; e.fillRect(x, y, w, h2); e.fillStyle = "#0009"; if (R() < 0.4) e.fillRect(x, y, w, h2 * R(0.2, 0.6)); if (R() < 0.3) { e.beginPath(); e.arc(x + w * R(0.3, 0.7), y + h2 * 0.95, w * 0.2, PI, 0); e.fill(); } }
      g.fillStyle = "#6f6a5c"; g.fillRect(x + w / 2 - 2, y, 4, h2); g.fillRect(x, y + h2 * 0.45, w, 3); e.fillStyle = "#000"; e.fillRect(x + w / 2 - 2, y, 4, h2); e.fillRect(x, y + h2 * 0.45, w, 3);
    };
    for (let k = 0; k < f.etages; k++) { const y = haut + k * ph; g.fillStyle = "#00000026"; g.fillRect(0, y + ph - 3, W, 3); for (let c = 0; c < f.col; c++) fen(c * pl + pl * 0.24, y + ph * 0.2, pl * 0.52, ph * 0.54); }
    // Le rez-de-chaussee : des vitrines, un store.
    if (!f.hangar) { g.fillStyle = "#20302b"; g.fillRect(0, H - bas, W, bas); for (let c = 0; c < 3; c++) { const x = 14 + c * W / 3; g.fillStyle = "#3b4a48"; g.fillRect(x, H - bas + 26, W / 3 - 28, bas - 34); e.fillStyle = `rgb(235,${40 + c * 40},${c === 1 ? 120 : 20})`; e.fillRect(x, H - bas + 26, W / 3 - 28, bas - 34); g.fillStyle = ["#8c1a12", "#1c4635", "#c9992f"][(c + i) % 3]; g.fillRect(x - 6, H - bas + 8, W / 3 - 16, 20); } }
    g.fillStyle = "#00000040"; g.fillRect(0, 30, W, 6); g.fillStyle = "#eadcbd"; g.fillRect(0, 0, W, 14); g.fillStyle = f.fonce; g.fillRect(0, 14, W, 16); for (let x = 6; x < W; x += 24) { g.fillStyle = "#eadcbd"; g.fillRect(x, 14, 10, 12); }
    g.fillStyle = "#fff"; g.fillRect(W - 6, H - 6, 6, 6); e.fillStyle = "#000"; e.fillRect(W - 6, H - 6, 6, 6); // un coin blanc, pour tout ce qui est peint d'une seule couleur
    g.restore(); e.restore();
  }));
  const feu = new THREE.CanvasTexture(lumiere); feu.anisotropy = 4;
  return { map, feu };
}
const BLANC = [(512 - 3) / 2048, 1 - (512 - 3) / 1024], facade = i => [(i % 4 + 0.003) / 4, 1 - ((i / 4 | 0) + 0.988) / 2, (i % 4 + 0.985) / 4, 1 - ((i / 4 | 0) + 0.003) / 2];
const luit = (g, e) => { const c = g.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] *= 1 + e; return g; };

export function ville({ road, paint, affiches, leger }) {
  const R = hasard(1948), soir = { value: 0 }, { map, feu } = peindre(paint);

  // ---- Les montagnes : trois plans, avec leurs forets ----

  const bruit = (() => { const p = Array.from({ length: 12 }, () => R(0, 6.28)); return (a, f = 1) => { let s = 0, k = 0.5; for (let i = 0; i < 6; i++) { s += k * Math.sin(a * D * f * [3, 7, 13, 23, 41, 67][i] + p[i]); k *= 0.62; } return 0.5 + s * 0.52; }; })();
  const creux = (az, l0, l1) => doux(l0, l1, Math.abs(ecart(az, AZ_SOLEIL)));
  // profil(az) : hauteur de la crete ; le relief descend de part et d'autre, avec des ravins.
  function chaine({ r, large, pas, rangs, profil, bas, couleur, voile }) {
    const pos = [], col = [], ix = [], n = Math.round(360 / pas), c = new THREE.Color(), A = new THREE.Color(couleur[0]), B = new THREE.Color(couleur[1]), sols = [];
    for (let j = 0; j <= rangs; j++) for (let i = 0; i <= n; i++) {
      const az = i * pas, t = j / rangs, h = profil(az), rav = bruit(az * 1.7 + t * 14, 3.1) - 0.5, y = bas + (h - bas) * (1 - (1 - Math.min(1, t * 1.25)) ** 1.7) * (1 + rav * 0.42 * (1 - t) * 1.2) - (t > 0.8 ? (t - 0.8) * h : 0), rr = r + t * large + rav * large * 0.3, [x, z] = ou(az, rr);
      pos.push(x, y, z); c.copy(A).lerp(B, clamp(0.35 + rav * 1.3 + t * 0.25)); col.push(c.r, c.g, c.b); sols.push([x, y, z, az, h]);
    }
    for (let j = 0; j < rangs; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, k = a + n + 1; ix.push(a, k, b, b, k, k + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, monde(peint({ side: THREE.DoubleSide }), { voile })); m.frustumCulled = false; road.add(m);
    return sols;
  }
  const colline = (az, a0, l, h) => h * Math.exp(-(ecart(az, a0) ** 2) / (l * l));
  chaine({ r: 560, large: 90, pas: 2, rangs: 7, bas: -12, couleur: [0x4b5b66, 0xa39a90], voile: 0.72, profil: az => mix(7, 44 + 86 * Math.max(0, bruit(az, 1.1)) ** 1.25, creux(az, 12, 52)) });
  const milieu = az => mix(3.5, 20 + 48 * bruit(az + 70, 1.6), creux(az, 14, 60)) + colline(az, -52, 9, 20);
  chaine({ r: 408, large: 70, pas: 2, rangs: 7, bas: -8, couleur: [0x2c4a44, 0x55705a], voile: 0.56, profil: milieu });
  const rive = az => 1 - doux(100, 128, Math.abs(ecart(az, 130))); // rien devant la baie
  const pres = az => mix(-14, 9 + 17 * bruit(az + 31, 2.2), rive(az)) + colline(az, MANOIR[0], 11, MANOIR[2] - 12);
  chaine({ r: 188, large: 78, pas: 1.5, rangs: 8, bas: -9, couleur: [0x1a3328, 0x37543a], voile: 0.36, profil: pres });

  // Les forets : des photos d'arbres, serrees, de plus en plus petites avec la distance.
  const seme = (n, r, large, profil, bas, voile, s0, s1, garde) => {
    const l = [];
    for (let i = 0; i < n * (leger ? 0.45 : 1); i++) {
      const az = R(0, 360), t = R(0.04, 0.86), h = profil(az); if (h < bas + 7 || !garde(az, t)) continue;
      const rav = bruit(az * 1.7 + t * 14, 3.1) - 0.5, y = bas + (h - bas) * (1 - (1 - Math.min(1, t * 1.25)) ** 1.7) * (1 + rav * 0.42 * (1 - t) * 1.2) - (t > 0.8 ? (t - 0.8) * h : 0), [x, z] = ou(az, r + t * large + rav * large * 0.3), b = bruit(az * 3 + t * 40, 2);
      { const e = b > 0.7 && R() < 0.3 ? (R() < 0.5 ? 5 : 4) : R() < 0.5 ? 0 : 1; l.push({ e, x, y: y - 0.6, z, s: R(s0, s1) * (e > 3 ? 0.85 : 1), t: e > 3 ? [R(0.05, 0.12), 0.25, R(0.4, 0.6)] : [R(0.1, 0.4), R(0.02, 0.16), R(0.62, 0.9)] }); }
    }
    road.add(affiches(l, { voile, fil: 0.25 }));
  };
  const manoirLibre = (az, t) => !(Math.abs(ecart(az, MANOIR[0])) < 6.4 && t > 0.6);
  seme(3400, 188, 78, pres, -9, 0.3, 0.72, 1.15, manoirLibre); seme(2300, 408, 70, milieu, -8, 0.56, 1.0, 1.6, () => true);

  // ---- La ville ----

  const A = assembleur(BLANC), p = A.pose, N = assembleur(BLANC), n = N.pose, points = [];
  const point = (x, y, z, t, c, sorte = 0) => points.push([x, y, z, t, c, sorte]);
  const Q = -4.4; // le niveau du quai
  function immeuble(az, r, l, h, i, plus) {
    const [x, z] = ou(az, r), a = Math.atan2(-x, -z), c = Math.cos(a), s = Math.sin(a), P = (q, X, Y, Z, ...r2) => q(...r2.slice(0, 1), r2[1] ?? 0xffffff, x + X * c + Z * s, Q + Y, z - X * s + Z * c, 0, a + (r2[2] ?? 0), 0, r2[3] ?? 1, r2[4]);
    const f = FACADES[i], prof = Math.min(l, 11);
    p(boite(l, h, prof), 0xffffff, x, Q + h / 2, z, 0, a, 0, 1, facade(i));
    P(p, 0, h + 0.2, 0, boite(l + 0.7, 0.55, prof + 0.7), new THREE.Color(f.fonce).getHex()); P(p, 0, h + 0.75, 0, boite(l + 0.3, 0.7, prof + 0.3), new THREE.Color(f.mur).getHex());
    plus?.(P, h, l, prof);
    for (let k = 0; k < 2; k++) { const X = R(-l * 0.32, l * 0.32), Z = R(-2, 2); R() < 0.5 ? P(p, X, h + 1.5, Z, boite(R(1.2, 2.2), R(0.8, 1.4), 1.4), 0x7d837f) : P(p, X, h + 1.8, Z, tube(0.24, 0.24, 1.8, 7), 0x55524d); }
    if (R() < 0.4) { const X = R(-l * 0.3, l * 0.3); P(p, X, h + 3, 0, tube(0.05, 0.03, 4, 4), 0x3a3f40); P(p, X, h + 4, 0, boite(1.1, 0.05, 0.05), 0x3a3f40); }
  }
  const reservoir = (P, h, l) => { const X = l * 0.2; P(p, X, h + 3.6, 0, tube(1.15, 1.15, 2.2, 14), 0x8a5e44); P(p, X, h + 5.2, 0, cone(1.3, 1, 14), 0x5c4032); for (let k = 0; k < 4; k++) P(p, X + Math.cos(k * 1.57 + 0.78) * 0.8, h + 1.8, Math.sin(k * 1.57 + 0.78) * 0.8, tube(0.07, 0.07, 2, 4), 0x4a3c33); };
  // Le fond : des hauteurs, dans la brume.
  for (const [az, r, l, h, i] of [[13, 276, 13, 22, 1], [9.6, 284, 11, 30, 2], [6.6, 272, 12, 19, 7], [3.2, 286, 10, 33, 2], [0.4, 276, 12, 24, 1], [-2.4, 288, 11, 37, 7], [-5.4, 274, 13, 26, 2], [-8.6, 284, 11, 30, 1], [-11.4, 272, 12, 17, 4], [16.4, 282, 13, 16, 4], [19.4, 270, 12, 13, 3]]) immeuble(az, r, l, h, i, R() < 0.4 ? reservoir : null);
  // La rue de l'eau.
  for (const [az, r, l, h, i, plus] of [[18.2, 238, 15, 9, 6], [14.6, 236, 11, 13, 0], [11.8, 240, 10, 17, 4, reservoir], [8.9, 234, 12, 11, 3], [6.1, 239, 10, 19, 1], [3.6, 233, 10, 13, 0], [1.2, 238, 9, 16, 5], [-6.4, 237, 9, 15, 4, reservoir], [-8.5, 232, 8, 10, 3], [-15.1, 234, 9, 9, 0], [-17.2, 238, 12, 6, 6]]) immeuble(az, r, l, h, i, plus);

  // La Banque Meridian : colonnes, fronton, grandes fenetres claires.
  const place = (az, r) => { const [x, z] = ou(az, r), a = Math.atan2(-x, -z), c = Math.cos(a), s = Math.sin(a); return { x, z, a, P: (q, geo, hex, X, Y, Z, rx = 0, ry = 0, rz = 0, e = 1) => q(geo, hex, x + X * c + Z * s, Q + Y, z - X * s + Z * c, rx, a + ry, rz, e), L: (X, Y, Z) => [x + X * c + Z * s, Q + Y, z - X * s + Z * c] }; };
  {
    const { P, L } = place(-2.7, 226), PIERRE = 0xe6d6b4, CREME = 0xf4e8cc;
    for (let k = 0; k < 4; k++) P(p, bloc(19 - k * 0.9, 0.42, 13 - k * 0.9, 0.04), 0xcfc0a0, 0, 0.2 + k * 0.42, 0);
    P(p, bloc(16, 12, 9, 0.12), PIERRE, 0, 7.8, -1); P(p, bloc(17, 1.5, 11.6, 0.12), CREME, 0, 14.2, 0.1); P(p, bloc(17.6, 0.4, 12.2, 0.08), PIERRE, 0, 15.1, 0.1);
    const f = new THREE.Shape(); f.moveTo(-8.9, 0); f.lineTo(8.9, 0); f.lineTo(0, 4); P(p, new THREE.ExtrudeGeometry(f, { depth: 12, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 1 }), CREME, 0, 15.3, -5.9); P(n, tube(1.15, 1.15, 0.2, 24), 0xe9b949, 0, 16.8, 6.4, PI / 2);
    for (let k = 0; k < 6; k++) { const X = -7.4 + k * 2.96; P(p, tube(0.72, 0.6, 11.2, 14), CREME, X, 7.6, 4.9); P(p, bloc(1.7, 0.42, 1.7, 0.06), CREME, X, 13.3, 4.9); P(p, bloc(1.8, 0.4, 1.8, 0.06), PIERRE, X, 1.95, 4.9); }
    for (let k = 0; k < 5; k++) { const X = -5.92 + k * 2.96; P(n, boite(1.5, 7.6, 0.1), 0xffcf82, X, 6.6, 3.56); P(n, new THREE.CircleGeometry(0.75, 16, 0, PI), 0xffcf82, X, 10.4, 3.62); P(p, boite(0.1, 7.6, 0.12), 0x6a5232, X, 6.6, 3.62); for (const y of [4.6, 7.2, 9.8]) P(p, boite(1.5, 0.12, 0.12), 0x6a5232, X, y, 3.62); }
    for (const X of [-9.4, 9.4]) point(...L(X, 3.2, 6.5), 26, 0xffd79a);
  }
  // Le casino : une rotonde, des ampoules qui courent, et la grosse goutte d'or sur le toit.
  let goutte;
  {
    const { P, L } = place(-11.6, 224), ROUGE = 0x8c1f1c;
    P(p, bloc(19, 8.5, 11, 0.15), 0x5a1a1c, 0, 4.2, -2); P(p, tube(6.4, 6.4, 9.8, 36), ROUGE, 0, 4.9, 1.5); P(p, tube(7, 7, 0.7, 36), 0xe9b949, 0, 9.9, 1.5); P(p, tube(5.6, 5.2, 2.4, 36), ROUGE, 0, 11.3, 1.5); P(p, tube(5.7, 5.7, 0.4, 36), 0xe9b949, 0, 12.6, 1.5); P(p, tube(5, 1.2, 1.7, 36), 0x2f6b4f, 0, 13.6, 1.5);
    P(p, tube(7.6, 7.6, 1.5, 36), 0x2a0c0d, 0, 4.4, 1.7); P(n, tube(7.68, 7.68, 0.9, 36, 1), 0xffd489, 0, 4.4, 1.7);
    for (let k = -3; k <= 3; k++) { const a = k * 0.36; P(n, boite(1.3, 2.3, 0.1), 0xffc070, Math.sin(a) * 6.42, 7.4, 1.5 + Math.cos(a) * 6.42, 0, a); P(n, boite(1.5, 2.6, 0.1), 0xffa850, Math.sin(a) * 6.42, 1.9, 1.5 + Math.cos(a) * 6.42, 0, a); P(p, tube(0.2, 0.2, 9.6, 8), 0xe9b949, Math.sin(a + 0.18) * 6.5, 4.9, 1.5 + Math.cos(a + 0.18) * 6.5); }
    for (let k = -9; k <= 9; k++) { const a = k * 0.13; point(...L(Math.sin(a) * 7.8, 5.35, 1.7 + Math.cos(a) * 7.8), 7, 0xffe2a0, 2); point(...L(Math.sin(a) * 7.8, 3.45, 1.7 + Math.cos(a) * 7.8), 7, 0xffe2a0, 2); }
    const s = Array.from({ length: 25 }, (_, k) => { const q = PI * (1 - k / 24); return new THREE.Vector2(4.2 * Math.sin(q) * Math.sin(q / 2) ** 1.5 + 0.001, 4.9 * Math.cos(q)); });
    goutte = new THREE.Mesh(new THREE.LatheGeometry(s, 28), monde(new THREE.MeshStandardMaterial({ color: 0xf0b83c, roughness: 0.22, metalness: 0.85, side: THREE.DoubleSide, emissive: 0xb06a12, emissiveIntensity: 1.1 }), { voile: 0.05 }));
    const [gx, gy, gz] = L(0, 18.6, 1.5); goutte.position.set(gx, gy, gz); goutte.frustumCulled = false; road.add(goutte); point(gx, gy + 0.6, gz, 92, 0xffb93e, 4);
  }
  // Le chateau d'eau, aux lettres de la ville.
  {
    const { P, L } = place(5, 250), y = 27;
    for (let k = 0; k < 6; k++) { const a = k * PI / 3; barre((g, h, X, Y, Z, rx, ry, rz) => { const [x, yy, z] = L(X, Y, Z); return p(g, h, x, yy, z, rx, ry, rz); }, V(Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6), V(Math.cos(a) * 3.3, y, Math.sin(a) * 3.3), 0.2, 0x8f9a94, 5); }
    for (const Y of [9, 18]) P(p, new THREE.TorusGeometry(mix(4.6, 3.3, Y / y), 0.12, 5, 18).rotateX(PI / 2), 0x8f9a94, 0, Y, 0); P(p, tube(0.6, 0.6, y, 9), 0x9fa9a2, 0, y / 2, 0);
    P(p, bille(4.7, 20), 0xd9d3bd, 0, y + 2, 0, 0, 0, 0, [1, 0.62, 1]); P(p, tube(4.7, 4.7, 3, 26), 0xd9d3bd, 0, y + 3.2, 0); P(p, tube(4.75, 4.75, 0.9, 26), 0xa8332a, 0, y + 3.2, 0); P(p, cone(4.95, 2.5, 26), 0xa8332a, 0, y + 5.9, 0); P(p, bille(0.4, 8), 0xa8332a, 0, y + 7.2, 0); P(p, new THREE.TorusGeometry(5, 0.09, 5, 26).rotateX(PI / 2), 0x8f9a94, 0, y + 1.9, 0);
    point(...L(0, y + 7.8, 0), 22, 0xff3b22, 3);
  }
  // Le quai, les bateaux, la grue et le phare.
  { const g = new THREE.RingGeometry(214, 300, 44, 1, (90 - 22) * D, 46 * D).rotateX(-PI / 2).rotateY(PI); p(g.toNonIndexed(), 0x4e5a4c, 0, Q - 0.02, 0); const m = new THREE.CylinderGeometry(214, 214, 2.4, 44, 1, true, -22 * D, 46 * D); p(m, 0x8b8577, 0, Q - 1.2, 0); }
  for (let k = 0; k < 13; k++) { const [x, z] = ou(-21 + k * 3.4, 215.5); p(tube(0.09, 0.07, 3.6, 6), 0x2b3331, x, Q + 1.8, z); point(x, Q + 3.8, z, 17, 0xffcf8a); point(x, Q - 3.2, z - 3, 30, 0xffb765, 1); }
  { const { P } = place(-19.6, 219), G = 0xc79a35; for (const [X, Z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) P(p, tube(0.16, 0.16, 11, 5), G, X, 5.5, Z); P(p, bloc(4, 2, 4, 0.1), G, 0, 11.6, 0); P(p, bloc(17, 0.7, 0.7, 0.05), G, -4.4, 13.8, 0, 0, 0, -0.34); P(p, tube(0.05, 0.05, 9, 4), 0x2b3331, -11.6, 11.4, 0); P(p, bloc(1.2, 1.2, 1.2, 0.05), 0x2f6b4f, -11.6, 6.8, 0); }
  const bateau = (az, r, s, coque, tourne) => { const { P } = place(az, r), f = new THREE.Shape(); f.moveTo(-3.4, 1.2); f.quadraticCurveTo(-3, -0.4, -2.2, -0.5); f.lineTo(2.2, -0.5); f.quadraticCurveTo(3.4, -0.2, 4.2, 1.6); f.quadraticCurveTo(0, 0.9, -3.4, 1.2); const e = EAU - Q; P(p, new THREE.ExtrudeGeometry(f, { depth: 1.8, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.3, bevelSegments: 2 }).translate(0, 0, -0.9), coque, 0, e + 0.4 * s, 0, 0, tourne, 0, s); P(p, bloc(2, 1.5, 1.5, 0.1), 0xf3ead4, 0, e + 2.1 * s, 0, 0, tourne, 0, s); P(n, bloc(1.7, 0.5, 1.56, 0.04), 0xffcf82, 0, e + 2.3 * s, 0, 0, tourne, 0, s); P(p, tube(0.05, 0.04, 4.4, 5), 0x3a3f40, 0, e + 4.4 * s, 0, 0, 0, 0, s); };
  bateau(-24.6, 186, 1.1, 0x2f6b4f, 0.3); bateau(-33, 214, 1.35, 0x8c1a12, -0.5); bateau(-7, 206, 0.9, 0xd9cfae, 0.1);
  { const { P, L } = place(-27.5, 232); P(p, bloc(9, 2.2, 6, 0.4), 0x6d6a60, 0, -0.6, 0); for (let k = 0; k < 4; k++) P(p, tube(1.75 - k * 0.2, 1.55 - k * 0.2, 3.2, 18), k % 2 ? 0xb3321f : 0xf3ead4, 0, 2 + k * 3.2, 0); P(p, tube(1.6, 1.6, 0.3, 18), 0x2b3331, 0, 13.3, 0); P(n, tube(0.75, 0.75, 1.5, 14), 0xffe6a8, 0, 14.2, 0); P(p, cone(1.35, 1.3, 18), 0xb3321f, 0, 15.6, 0); point(...L(0, 14.3, 0), 46, 0xffe0a0, 5); }

  // ---- Le manoir de Corvo ----

  {
    const [az, r, h] = MANOIR, [x, z] = ou(az, r), a = Math.atan2(-x, -z), c = Math.cos(a), s = Math.sin(a), y0 = h - 2.6, CREME = 0xefe0bd, TOIT = 0x37424a;
    const P = (q, geo, hex, X, Y, Z, rx = 0, ry = 0, rz = 0, e = 1) => q(geo, hex, x + X * c + Z * s, y0 + Y, z - X * s + Z * c, rx, a + ry, rz, e);
    P(p, bloc(46, 7, 21, 0.4), 0x5f6a4c, 0, -2.9, 0); P(p, bloc(46.6, 0.5, 21.6, 0.1), 0xcfc4a4, 0, 0.7, 0);
    for (const [X, l, hh, pr] of [[0, 12, 9.4, 10], [-12.5, 13.4, 7.8, 8], [12.5, 13.4, 7.8, 8]]) { P(p, bloc(l, hh, pr, 0.1), CREME, X, 0.9 + hh / 2, 0); P(p, bloc(l + 0.7, 0.45, pr + 0.7, 0.08), 0xfff1d2, X, 1.1 + hh, 0); const t = new THREE.CylinderGeometry(0.62, 1, 1, 4, 1).rotateY(PI / 4); P(p, t, TOIT, X, 2.8 + hh, 0, 0, 0, 0, [l * 0.74, 3.1, pr * 0.74]); }
    const f = new THREE.Shape(); f.moveTo(-5.2, 0); f.lineTo(5.2, 0); f.lineTo(0, 2.6); P(p, new THREE.ExtrudeGeometry(f, { depth: 1.6, bevelEnabled: false }), 0xfff1d2, 0, 10.2, 4.8); for (let k = 0; k < 4; k++) P(p, tube(0.38, 0.32, 8.8, 12), 0xfff6e0, -4.2 + k * 2.8, 5.6, 6);
    for (const X of [-17.4, -14.6, -11.8, -9, 9, 11.8, 14.6, 17.4]) for (const Y of [3, 6.4]) P(n, boite(1.25, 2, 0.1), 0xffc974, X, Y, 4.08); for (const X of [-2.8, 0, 2.8]) for (const Y of [3.1, 7.4]) P(n, boite(1.35, Y < 4 ? 3 : 2.2, 0.1), 0xffcf7e, X, Y, 5.08);
    for (const X of [-15, -9.4, 9.4, 15]) P(p, bloc(1.3, 3.2, 1.3, 0.08), 0x9c4a38, X, 12, -1.6); for (const X of [-22, -7.5, 7.5, 22]) { P(p, cone(1.4, 6.4, 9), 0x21432f, X, 3.6, 8.6); }
    point(x, y0 + 5, z - 8 * c, 70, 0xffb65c, 4); for (const X of [-9, 9]) point(x + X * c, y0 + 2.6, z - X * s, 20, 0xffd394);
  }

  const lampes = { uniforms: { feu: { value: feu }, soir }, tete: "uniform sampler2D feu; uniform float soir;" };
  // Une fenetre s'allume quand son heure arrive. La couleur du sommet au-dessus de 1 marque ce qui eclaire toujours.
  const murs = new THREE.Mesh(A.coule(), monde(new THREE.MeshLambertMaterial({ map, vertexColors: true }), { voile: 0.34, ...lampes, frag: "{ vec3 f = texture2D(feu, vMapUv).rgb; float k = f.r * smoothstep(f.g - .015, f.g + .015, soir); outgoingLight = mix(outgoingLight * .82, mix(vec3(1.25, .72, .27), vec3(1.05, .92, .66), f.b) * 1.25, k); }" }));
  const feux = new THREE.Mesh(N.coule(), monde(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), { voile: 0.1 }));
  murs.frustumCulled = feux.frustumCulled = false; road.add(murs, feux);

  // Les lumieres : reverberes, reflets dans l'eau, ampoules qui courent, balise, goutte, phare.
  const g = new THREE.BufferGeometry(), c = new THREE.Color();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points.flatMap(q => q.slice(0, 3)), 3)); g.setAttribute("quoi", new THREE.Float32BufferAttribute(points.flatMap((q, i) => [q[3], q[5], i]), 3)); g.setAttribute("teinte", new THREE.Float32BufferAttribute(points.flatMap(q => { const k = c.set(q[4]).getRGB({}, THREE.SRGBColorSpace); return [k.r, k.g, k.b]; }), 3));
  const taille = { value: 1 };
  const lumieres = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uT: U.uT, soir, taille }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute vec3 quoi, teinte; uniform float uT, soir, taille; varying vec3 vC; varying float vS; ${COURBE}
      void main(){ vS = quoi.y; float k = smoothstep(fract(quoi.z * .37) * .5, fract(quoi.z * .37) * .5 + .06, soir + .12);
        if (vS > .5 && vS < 1.5) k *= .55 + .2 * sin(uT * 1.3 + quoi.z); if (vS > 1.5 && vS < 2.5) k = .35 + .65 * smoothstep(.2, 1., sin(uT * 3. - quoi.z * 1.05)); if (vS > 2.5 && vS < 3.5) k = .1 + smoothstep(.55, 1., sin(uT * 1.6)); if (vS > 3.5 && vS < 4.5) k = .62 + .1 * sin(uT * .9 + quoi.z); if (vS > 4.5) k = .25 + pow(max(sin(uT * .62), 0.), 10.) * 1.2;
        vC = teinte * k; gl_Position = projectionMatrix * viewMatrix * vec4(courbe((modelMatrix * vec4(position, 1.)).xyz), 1.); gl_PointSize = quoi.x * taille; }`,
    fragmentShader: `varying vec3 vC; varying float vS;
      void main(){ vec2 u = gl_PointCoord * 2. - 1.; float a; if (vS > .5 && vS < 1.5) a = smoothstep(1., 0., abs(u.y)) * smoothstep(.20 + .06 * sin(u.y * 22.), 0., abs(u.x)) * .5; else { float r = length(u); a = pow(max(1. - r, 0.), 2.8) * .8 + smoothstep(.2, .05, r) * (vS > 3.5 && vS < 4.5 ? 0. : .7); } gl_FragColor = vec4(vC * a, 1.); }`
  }));
  lumieres.frustumCulled = false; lumieres.renderOrder = 5; road.add(lumieres);

  return {
    avance(dt, T, haut) { soir.value = clamp(0.5 + T / 80, 0, 0.95); taille.value = haut / 630; goutte.rotation.y = T * 0.35; }
  };
}
