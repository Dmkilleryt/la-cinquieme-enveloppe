// Ce qui relie les quatre etapes : le ciel, qui passe de l'heure doree a la fin du crepuscule, l'horizon, les murs, les sols et la charpente.
import * as THREE from "three";
import { GAP, FOND, PI, TAU, V, mix, OR, GRIS, SOMBRE, NOIR, ROUGE, CREME, VERT, BOIS2 } from "./decors.js";

// Les ouvertures du mur du fond, par etape : [gauche, bas, droite, haut].
export const FENETRE = [-3.1, 2.25, 2.9, 6.55], NOIRE = [-4.15, 1.95, -2.15, 4.25], PORTE = [1.3, 0, 5.7, 4.35];

export function coque(o, L) {
  const { kit: { paint }, leger, alea, eclaire, carreaux, nuage, mur, beton, sol, cacheSoleil, boite, tube, bloc, rond, chantier, caches } = o;
  const root = new THREE.Group(), chez = (i, m) => { m.position.x += i * GAP; root.add(m); return m; };

  // ---- Le ciel : dore a gauche, bleu-vert a droite. Une seule image, vue par toutes les fenetres ----

  const LX = 150, X0 = -34, HY = 46, Y0 = -3;
  const image = paint(leger ? 1536 : 3072, leger ? 512 : 1024, (g, w, h) => {
    const degrade = (c, stops) => { const l = c.createLinearGradient(0, 0, 0, h); for (const [t, k] of stops) l.addColorStop(t, k); c.fillStyle = l; c.fillRect(0, 0, w, h); };
    degrade(g, [[0, "#1f4a50"], [0.4, "#4f7468"], [0.62, "#c98a4e"], [0.8, "#f2ab58"], [0.92, "#ffd48c"], [1, "#ffe2ac"]]);
    const nuit = document.createElement("canvas"); nuit.width = w; nuit.height = h; const n = nuit.getContext("2d");
    degrade(n, [[0, "#04101a"], [0.35, "#0a2834"], [0.62, "#17474e"], [0.78, "#3f6a60"], [0.87, "#b07a48"], [0.93, "#ec9a52"], [1, "#ffbe78"]]);
    const m = n.createLinearGradient(w * 0.34, 0, w * 0.5, 0); m.addColorStop(0, "#0000"); m.addColorStop(1, "#000"); n.globalCompositeOperation = "destination-in"; n.fillStyle = m; n.fillRect(0, 0, w, h);
    g.drawImage(nuit, 0, 0);
    // Des bancs de nuages, eclaires par dessous.
    const u = w / 3072;
    for (let i = 0; i < 46; i++) {
      const x = alea() * w, y = alea(0.36, 0.86) * h, l = alea(120, 420) * u, soir = x < w * 0.5;
      for (let k = 0; k < 9; k++) { const a = x + alea(-1, 1) * l, b = y + alea(-9, 9) * u, r = alea(0.25, 0.6) * l, c = g.createRadialGradient(0, 0, 0, 0, 0, r); c.addColorStop(0, k % 3 ? soir ? "#8a5a4a26" : "#1c3a4430" : soir ? "#ffd59a2c" : "#f0a06a22"); c.addColorStop(1, "#0000"); g.save(); g.translate(a, b); g.scale(1, 0.1); g.fillStyle = c; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
    }
    for (let i = 0; i < 260; i++) { const x = alea(0.5, 1) * w, y = alea() ** 1.6 * 0.56 * h; g.fillStyle = `rgba(255,246,220,${alea(0.2, 0.9)})`; g.beginPath(); g.arc(x, y, alea(0.7, 1.7) * u, 0, 7); g.fill(); }
    // Le croissant de lune, au-dessus du motel.
    g.fillStyle = "#fdf0cc"; g.beginPath(); g.arc(w * 0.765, h * 0.3, 21 * u, 0.6, 0.6 + PI); g.ellipse(w * 0.765, h * 0.3, 21 * u, 9 * u, 0.6, PI, 0, true); g.fill();
  });
  const ciel = new THREE.Mesh(new THREE.PlaneGeometry(LX, HY), new THREE.MeshBasicMaterial({ map: image, fog: false, toneMapped: false }));
  ciel.position.set(X0 + LX / 2, Y0 + HY / 2, -42); root.add(ciel);

  // Les collines et la ville de Hyland Point : de vraies formes, nettes a toutes les tailles.
  {
    const pos = [], col = [], a = new THREE.Color(), triangle = (x0, y0, x1, y1, z, bas, c) => { for (const [x, y] of [[x0, bas], [x1, bas], [x1, y1], [x0, bas], [x1, y1], [x0, y0]]) { pos.push(x, y, z); col.push(c.r, c.g, c.b); } };
    const teinte = (x, dore, nuit) => a.set(dore).lerp(new THREE.Color(nuit), Math.min(1, Math.max(0, (x - 16) / 24)));
    for (const [z, h, amp, f, dore, nuit] of [[-41, 4.6, 3.2, 0.09, 0xb9774a, 0x2c4a48], [-39, 2.6, 2.4, 0.16, 0x7d5a3e, 0x17363a]]) for (let x = X0; x < X0 + LX; x += 1) { const y = q => h + Math.sin(q * f) * amp * 0.5 + Math.sin(q * f * 2.7 + z) * amp * 0.25 + Math.sin(q * f * 7) * amp * 0.05; triangle(x, y(x), x + 1, y(x + 1), z, -2, teinte(x, dore, nuit)); }
    for (let x = 36; x < 108; x += alea(1.1, 2)) { const l = alea(0.9, 1.9), y = 1.6 + alea(0, 3.4) * Math.sin((x - 30) * 0.055) ** 2; triangle(x, y, x + l, y, -37, -2, teinte(x, 0x5a4638, 0x0f282c)); for (let j = 0.5; j < y; j += 0.42) for (let i = 0.25; i < l - 0.2; i += 0.42) if (alea() < 0.3) triangle(x + i, j + 0.2, x + i + 0.2, j + 0.2, -36.9, j, a.set(0xffc46e).multiplyScalar(alea(0.5, 1))); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide })));
  }

  // ---- Les murs, perces de leurs ouvertures ----

  const brique = mur(64, 25.6, ["#8a4a32", "#944f35", "#7d402b", "#9c5a3e", "#874630"], "#4a2c20", [330, ["#1f4c3a", "#234f3d", "#1b4534"]]);
  const crepi = mur(128, 64, ["#1f494a", "#1d4546", "#215051"], "#143536", [0, []]);
  const blocs = mur(128, 64, ["#5b6b72", "#62737b", "#55646b"], "#3a474d", [256, ["#b8862a", "#c08e30"]]);
  const pan = (i, x0, x1, trous, [map, bump], rough = 0.78) => {
    const s = new THREE.Shape(), porte = trous.find(t => t[1] === 0), h = 9;
    s.moveTo(x0, 0); if (porte) { s.lineTo(porte[0], 0); s.lineTo(porte[0], porte[3]); s.lineTo(porte[2], porte[3]); s.lineTo(porte[2], 0); } s.lineTo(x1, 0); s.lineTo(x1, h); s.lineTo(x0, h);
    for (const t of trous) if (t !== porte) { const p = new THREE.Path(); p.moveTo(t[0], t[1]); p.lineTo(t[0], t[3]); p.lineTo(t[2], t[3]); p.lineTo(t[2], t[1]); s.holes.push(p); }
    map.repeat.set(1 / 8, 1 / 9); bump.repeat.set(1 / 8, 1 / 9);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), eclaire(new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.4, roughness: rough, shadowSide: THREE.DoubleSide }), L[i]));
    m.position.z = FOND; m.castShadow = m.receiveShadow = true; chez(i, m);
  };
  pan(0, -11, 10, [FENETRE], brique); pan(1, -10, 10, [], crepi, 0.7); pan(2, -10, 10, [NOIRE, PORTE], blocs);

  // ---- Les sols ----

  const cire = beton("#868682", ["#a2a29c50", "#5e605e50", "#76889430"], true), cire2 = beton("#646662", ["#80827c40", "#44464450", "#566a7828"], true);
  const goudron = beton("#3a4244", ["#4c565855", "#252c2e66", "#5a5a5033"]);
  // Les flaques : des taches franches, entourees d'un sol simplement humide.
  const flaques = carreaux(paint(1024, 1024, (g, w) => {
    g.fillStyle = "#6c6c6c"; g.fillRect(0, 0, w, w); nuage(g, w, w, ["#a0a0a050", "#38383850"], 36, 60, 200);
    for (const [x, y, r] of [[200, 210, 120], [330, 260, 90], [640, 150, 80], [800, 470, 150], [700, 540, 90], [260, 640, 110], [410, 700, 140], [90, 860, 70], [860, 860, 110], [560, 380, 60]]) for (const [k, c] of [[1.1, "#909090"], [1.04, "#c4c4c4"], [1, "#ffffff"]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = r * k * (1 + 0.16 * Math.sin(a * 2 + x) + 0.1 * Math.sin(a * 3 + y) + 0.05 * Math.sin(a * 7)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.55); } g.fill(); }
  }), 1);
  const Z = FOND + 13;
  chez(0, sol(L[0], 40, 26, -10, Z, cire, 5, [0.85, 2.6, 0.012, 0])); chez(1, sol(L[1], 20, 26, 0, Z, cire2, 5, [0, 0, 0, 0])); chez(2, sol(L[2], 20, 26, 0, Z, cire, 5, [0.9, 2.4, 0.012, 0]));
  chez(2, sol(L[2], 24, 32, 0, FOND - 16, goudron, 6, [0.8, 2, 0.02, 0.02], {}, flaques));
  const cour = chez(3, sol(L[3], 70, 66, 25, -14, goudron, 9, [1, 1.7, 0.02, 0.02], { bumpScale: 0.6 }, flaques)); cour.material.bumpMap = cour.material.map;

  // ---- La charpente, les cloisons et les conduites ----

  for (const i of [0, 1, 2]) {
    const c = chantier(L[i]), g = new THREE.Group(), x0 = i ? -10 : -11, l = 10 - x0, m = (x0 + 10) / 2;
    c.bois(boite(l, 0.3, 0.12), i === 1 ? NOIR : BOIS2, m, 0.15, FOND + 0.06);
    if (i === 0) { c.peint(boite(l, 0.09, 0.05), CREME, m, 2.62, FOND + 0.02); }
    // A gauche, de hautes fenetres donnent sur le cote froid du ciel : c'est le bleu de la piece. Dessous, une tablette et ses pots.
    if (i !== 1) {
      const X = i ? -9.78 : -10.88; c.lueur(boite(0.02, 1.8, 4.6), 0x6aa6cc, X, 5, FOND + 3); for (const y of [4.08, 5, 5.92]) c.peint(bloc(0.14, 0.1, 4.8, 0.02), SOMBRE, X + 0.03, y, FOND + 3); for (let k = 0; k < 6; k++) c.peint(bloc(0.14, 1.9, 0.08, 0.02), SOMBRE, X + 0.03, 5, FOND + 0.7 + k * 0.92);
      c.bois(bloc(0.6, 0.09, 4.4, 0.02), BOIS2, X + 0.3, 1.75, FOND + 3); for (let k = 0; k < 7; k++) if (k !== 4) c.peint(rond(0.19, 0.4 + (k % 3) * 0.12, 18), [ROUGE, CREME, 0x2f5d78, OR][k % 4], X + 0.32, 1.8, FOND + 1.1 + k * 0.62);
    }
    // Poutres d'acier et tuyaux.
    for (const z of [-3.4, 0.4]) { for (const y of [7.3, 8.3]) c.peint(boite(l, 0.16, 0.2), 0x20302a, m, y, z); for (let x = x0 + 0.6; x < 10; x += 1.2) c.peint(boite(0.07, 1.2, 0.07), 0x20302a, x, 7.8, z, 0, 0, Math.round((x - x0) / 1.2) % 2 ? 0.7 : -0.7); }
    c.metal(tube(0.24, 0.24, l, 18), 0x7c8a82, m, 7.05, FOND + 0.55, 0, 0, PI / 2); for (let x = x0 + 1.5; x < 10; x += 3) c.metal(tube(0.27, 0.27, 0.1, 18), GRIS, x, 7.05, FOND + 0.55, 0, 0, PI / 2);
    c.peint(tube(0.06, 0.06, l, 10), ROUGE, m, 6.72, FOND + 0.2, 0, 0, PI / 2); c.peint(tube(0.045, 0.045, l, 10), OR, m, 6.56, FOND + 0.16, 0, 0, PI / 2);
    // Les cloisons, vues par la tranche quand on file vers l'etape suivante. Chaque face prend les lampes de sa piece.
    c.mat(boite(0.2, 9, 6.6), i === 2 ? 0x7a4632 : VERT, 9.9, 4.5, FOND + 3.3); c.mat(boite(0.2, 9, 6.6), i === 2 ? 0x6b7a6a : VERT, i ? -9.9 : -11, 4.5, FOND + 3.3); c.peint(boite(0.24, 0.1, 6.6), CREME, i ? -9.9 : -11, 2.62, FOND + 3.3);
    c.peint(bloc(0.62, 9, 0.5, 0.05), 0x24382f, 10, 4.5, FOND + 6.7);
    for (let k = 0; k < 5; k++) c.peint(bloc(0.66, 0.16, 0.54, 0.02), k % 2 ? NOIR : OR, 10, 0.16 + k * 0.17, FOND + 6.7);
    c.coule(g, false); chez(i, g);
  }
  // Le toit n'est pas dessine, mais il arrete le soleil : il n'entre que par les ouvertures.
  for (const i of [0, 2]) { const t = chez(i, cacheSoleil(24, 26, 0, 9, FOND + 12.9)); caches.push(t); const cote = chez(i, cacheSoleil(12, 16, i ? 10.4 : -11.4, 4.5, FOND - 2)); cote.rotation.z = PI / 2; caches.push(cote); }

  return { root, ciel };
}

// Un sapin a etages dentele, comme dans le jeu.
export function sapin(c, tube, x, z, s, hex, a = 0) {
  c.mat(tube(0.2, 0.14, 1.4, 7), 0x3a2618, x, 0.7 * s, z, 0, 0, 0, s);
  for (const [r, l, y] of [[1.75, 2, 1.9], [1.45, 1.9, 2.9], [1.15, 1.8, 3.9], [0.78, 1.7, 4.9]]) {
    const g = new THREE.ConeGeometry(r, l, 14, 1, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const k = Math.round(Math.atan2(p.getX(i), p.getZ(i)) / TAU * 14) & 1; p.setXYZ(i, p.getX(i) * (k ? 1.1 : 0.78), p.getY(i) + (k ? -0.18 : 0.14), p.getZ(i) * (k ? 1.1 : 0.78)); }
    const h = g.toNonIndexed(); h.computeVertexNormals();
    c.mat(h, hex, x, y * s, z, 0, a + y, 0, s);
  }
}
