// Le garage Cle d'or, chez Sacha : l'atelier derriere le plateau tournant. Les voitures restent dans scene.js.
// Presque tout est fondu en un seul maillage, copie a l'envers sous le plancher cire pour faire le reflet.
import * as THREE from "three";
import { assembleur } from "./route.js";

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hasard = g => (a = 0, b = 1) => { g = g * 16807 % 2147483647; return a + g / 2147483647 * (b - a); };
const boite = (w, h, p) => new THREE.BoxGeometry(w, h, p), tube = (b, h, l, n = 12) => new THREE.CylinderGeometry(h, b, l, n);
const SOL = -0.16, MUR = -8;

export async function decorGarage({ souffle, paint, calm }) {
  const root = new THREE.Group(), R = hasard(1907), T = "'Barlow Condensed', Impact, sans-serif", BELLE = "Shrikhand, Georgia, serif";
  const pose = (geo, m, x = 0, y = 0, z = 0, ombre = false) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = ombre; root.add(o); return o; };
  const usure = (g, w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = R() < 0.5 ? "#00000014" : "#ffffff10"; g.fillRect(R(0, w), R(0, h), R(1, 5), R(1, 14)); } };

  // ---- Le plancher : beton cire, lignes peintes, taches d'huile ----

  const beton = paint(1024, 1024, (g, w) => {
    g.fillStyle = "#33463c"; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 70; i++) { const x = R(0, w), y = R(0, w), r = R(40, 190), q = g.createRadialGradient(x, y, 0, x, y, r), c = i % 2 ? "#4a5f52" : "#22332a"; q.addColorStop(0, c + "50"); q.addColorStop(1, c + "00"); g.fillStyle = q; g.fillRect(0, 0, w, w); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? "#6b8073" : "#1a2820"; g.globalAlpha = 0.16; g.fillRect(R(0, w), R(0, w), R(1, 3), R(1, 3)); }
    g.globalAlpha = 1; g.strokeStyle = "#17241d"; g.lineWidth = 3; for (const k of [w / 4, w * 3 / 4]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, w); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
    for (let i = 0; i < 9; i++) { const x = R(0, w), y = R(0, w), r = R(14, 46); g.fillStyle = "#0c1511a0"; g.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2, l = r * R(0.7, 1.15); g[k ? "lineTo" : "moveTo"](x + Math.cos(a) * l, y + Math.sin(a) * l * 0.8); } g.fill(); }
  });
  beton.wrapS = beton.wrapT = THREE.RepeatWrapping; beton.repeat.set(7, 5);
  const sol = pose(new THREE.PlaneGeometry(56, 40), new THREE.MeshStandardMaterial({ map: beton, roughness: 0.3, metalness: 0.12, transparent: true, opacity: 0.86 }), 0, SOL, 6);
  sol.rotation.x = -PI / 2; sol.renderOrder = 1;
  // Le damier autour du plateau, et les bandes de securite.
  const damier = paint(1024, 1024, (g, w) => {
    g.clearRect(0, 0, w, w); g.save(); g.translate(w / 2, w / 2);
    for (let k = 0; k < 72; k++) for (let j = 0; j < 2; j++) { g.fillStyle = (k + j) % 2 ? "#f5dfa0" : "#14231b"; g.beginPath(); g.arc(0, 0, 508 - j * 26, k * PI / 36, (k + 1) * PI / 36); g.arc(0, 0, 482 - j * 26, (k + 1) * PI / 36, k * PI / 36, true); g.fill(); }
    g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 2600; i++) { g.globalAlpha = R(0.1, 0.7); g.fillRect(R(-512, 512), R(-512, 512), R(1, 6), R(1, 4)); } g.restore();
  });
  const cercle = pose(new THREE.PlaneGeometry(9, 9), new THREE.MeshLambertMaterial({ map: damier, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 }), 0, SOL + 0.004, 0);
  cercle.rotation.x = -PI / 2; cercle.renderOrder = 2;

  await souffle();
  // ---- Le plateau tournant ----

  const tole = paint(1024, 1024, (g, w) => {
    g.fillStyle = "#6d6a5e"; g.fillRect(0, 0, w, w);
    // Tole larmee : des gouttes croisees, avec leur ombre.
    for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) { const X = x * w / 44 + 12, Y = y * w / 44 + 12, a = (x + y) % 2 ? PI / 4 : -PI / 4; for (const [d, c] of [[2.5, "#45433b"], [0, "#a8a28c"]]) { g.save(); g.translate(X + d, Y + d); g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 9, 3.4, 0, 0, 7); g.fill(); g.restore(); } }
    for (let i = 0; i < 60; i++) { g.strokeStyle = "#2a282222"; g.lineWidth = R(3, 16); g.beginPath(); g.arc(w / 2, w / 2, R(60, 500), R(0, 6), R(0, 6) + 1); g.stroke(); }
    g.lineWidth = 12; g.strokeStyle = "#f0dcae"; for (const r of [486, 318]) { g.beginPath(); g.arc(w / 2, w / 2, r, 0, 7); g.stroke(); }
    g.translate(w / 2, w / 2); g.fillStyle = "#f5dfa0"; g.font = `700 64px ${T}`; g.textAlign = "center"; g.letterSpacing = "6px";
    const mots = "GARAGE CLÉ D’OR   ·   CHEZ SACHA   ·   HYLAND POINT   ·   "; for (let i = 0; i < mots.length; i++) { g.save(); g.rotate(i / mots.length * PI * 2); g.fillText(mots[i], 0, -378); g.restore(); }
  });
  const disque = new THREE.Mesh(tube(3.3, 3.15, 0.16, 80), [new THREE.MeshStandardMaterial({ color: 0x2c2a26, roughness: 0.5, metalness: 0.7 }), new THREE.MeshStandardMaterial({ map: tole, roughness: 0.42, metalness: 0.35, bumpMap: tole, bumpScale: 0.7 }), new THREE.MeshBasicMaterial({ color: 0 })]);
  disque.position.y = -0.081; disque.receiveShadow = true; root.add(disque);
  const anneau = pose(new THREE.TorusGeometry(3.25, 0.035, 10, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4a2c).multiplyScalar(2), toneMapped: false }), 0, -0.03, 0);
  anneau.rotation.x = -PI / 2;

  await souffle();
  // ---- Le mur de brique ----

  const brique = paint(1024, 512, (g, w, h) => {
    g.fillStyle = "#0d211a"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const X = x * 64 + (y % 2 ? 32 : 0), Y = y * 32; g.fillStyle = ["#1e4636", "#1a3e30", "#23503d", "#193a2d", "#28543f"][Math.floor(R(0, 5))]; g.fillRect(X + 2, Y + 2, 60, 28); g.fillStyle = "#ffffff12"; g.fillRect(X + 2, Y + 2, 60, 3); g.fillStyle = "#00000030"; g.fillRect(X + 2, Y + 26, 60, 4); if (R() < 0.1) { g.fillStyle = "#8a4a32b0"; g.fillRect(X + R(4, 30), Y + 4, R(10, 30), R(8, 22)); } }
    usure(g, w, h, 900);
  });
  brique.wrapS = brique.wrapT = THREE.RepeatWrapping; brique.repeat.set(9, 3.4);
  pose(new THREE.PlaneGeometry(44, 9), new THREE.MeshStandardMaterial({ map: brique, bumpMap: brique, bumpScale: 2.2, roughness: 0.88 }), 0, SOL + 4.5, MUR);

  await souffle();
  // ---- Tout le mobilier, en un seul maillage ----

  const { pose: p, coule } = assembleur(), z0 = MUR + 0.02;
  const ACIER = 0x8b9290, SOMBRE = 0x23282a, ROUGE = 0xb3261a, CREME = 0xf0dcae, OR = 0xe3ab35, BOIS = 0x8a6238;
  // Plinthe, lisse creme et poutres.
  p(boite(44, 0.36, 0.16), 0x0c1a14, 0, SOL + 0.18, z0 + 0.08); p(boite(44, 0.09, 0.12), CREME, 0, 1.3, z0 + 0.06); p(boite(44, 0.05, 0.1), ROUGE, 0, 1.18, z0 + 0.05);
  for (const x of [-20, -13.8, -7.84, -1.7, 3.68, 9.4, 15.6]) { p(boite(0.42, 9, 0.42), 0x1b2622, x, SOL + 4.5, z0 + 0.18); p(boite(0.62, 0.2, 0.56), SOMBRE, x, SOL + 0.1, z0 + 0.26); for (let y = 1; y < 8; y += 1.4) p(new THREE.SphereGeometry(0.045, 6, 4), ACIER, x + 0.12, y, z0 + 0.4); }
  for (const z of [-6.5, -2.5, 1.5]) { p(boite(44, 0.2, 0.16), 0x18211e, 0, 6.6, z); p(boite(44, 0.14, 0.14), 0x18211e, 0, 7.5, z); for (let x = -20; x < 20; x += 1.4) p(boite(0.07, 1.15, 0.07), 0x18211e, x, 7.05, z, 0, 0, (Math.round(x / 1.4) % 2 ? 1 : -1) * 0.7); }
  p(boite(44, 0.1, 24), 0x0b1512, 0, 8.3, 2);
  // Conduite et gaine.
  p(tube(0.2, 0.2, 40, 14), 0x5d6664, 0, 5.7, z0 + 0.55, 0, 0, PI / 2); for (let x = -18; x < 19; x += 3) p(tube(0.23, 0.23, 0.1, 14), 0x7a8481, x, 5.7, z0 + 0.55, 0, 0, PI / 2);

  // Porte a rouleau, a gauche.
  { const x = -10.6, l = 5; p(boite(l + 0.5, 0.42, 0.5), SOMBRE, x, 4.5, z0 + 0.25); for (const s of [-1, 1]) p(boite(0.2, 4.6, 0.3), OR, x + s * (l / 2 + 0.1), 2.1, z0 + 0.15); for (let y = 0; y < 17; y++) { if (y === 11 || y === 12) continue; p(boite(l, 0.235, 0.09), y % 2 ? 0x9aa39f : 0x8a938f, x, SOL + 0.14 + y * 0.255, z0 + 0.1); } }
  // Rangee de pneus sur son support.
  { const x = -6.6; for (const y of [0.42, 1.62, 2.82]) { p(boite(2.1, 0.06, 0.08), ACIER, x, y - 0.2, z0 + 0.35); p(boite(2.1, 0.06, 0.08), ACIER, x, y - 0.2, z0 + 0.85); for (let k = 0; k < 5; k++) { p(new THREE.TorusGeometry(0.36, 0.15, 9, 22), 0x17191a, x - 0.84 + k * 0.42, y + 0.28, z0 + 0.6, 0, PI / 2, 0, [1, 1, 0.95]); p(tube(0.2, 0.2, 0.16, 12), k % 3 ? 0xa7adab : OR, x - 0.84 + k * 0.42, y + 0.28, z0 + 0.6, 0, 0, PI / 2); } } for (const s of [-1.08, 1.08]) for (const z of [0.3, 0.9]) p(boite(0.07, 3.8, 0.07), 0x2f6b50, x + s, SOL + 1.9, z0 + z); }
  // L'etabli, son etau et le panneau d'outils.
  { const x = -3.4; p(boite(2.9, 0.12, 0.85), BOIS, x, 0.92, z0 + 0.5); for (const s of [-1.35, 1.35]) for (const z of [0.16, 0.84]) p(boite(0.1, 1.05, 0.1), SOMBRE, x + s, 0.36, z0 + z); p(boite(2.7, 0.06, 0.7), 0x6f4e2c, x, 0.24, z0 + 0.5); p(boite(0.36, 0.2, 0.26), 0x3d6f8f, x - 1, 1.08, z0 + 0.7); p(boite(0.12, 0.26, 0.3), 0x3d6f8f, x - 1.16, 1.24, z0 + 0.7); p(boite(0.12, 0.26, 0.3), 0x3d6f8f, x - 0.86, 1.24, z0 + 0.7); p(tube(0.02, 0.02, 0.5, 6), ACIER, x - 0.72, 1.18, z0 + 0.95, PI / 2);
    for (const [k, c, h] of [[-0.3, 0x2f6b50, 0.34], [-0.05, OR, 0.28], [0.62, ROUGE, 0.3], [0.86, 0xd8d2c2, 0.22]]) { p(tube(0.1, 0.1, h, 12), c, x + k, 0.98 + h / 2, z0 + 0.4); p(tube(0.05, 0.04, 0.06, 10), SOMBRE, x + k, 1.0 + h, z0 + 0.4); }
    p(boite(0.62, 0.24, 0.32), ROUGE, x + 0.1, 0.4, z0 + 0.5); p(boite(0.34, 0.03, 0.05), SOMBRE, x + 0.1, 0.56, z0 + 0.5);
    p(boite(2.8, 1.75, 0.06), 0xc9a873, x, 2.45, z0 + 0.06); for (const s of [-1.4, 1.4]) p(boite(0.07, 1.85, 0.1), 0x5b4532, x + s, 2.45, z0 + 0.07); for (const s of [-0.9, 0.9]) p(boite(2.87, 0.07, 0.1), 0x5b4532, x, 2.45 + s, z0 + 0.07);
    const O = z0 + 0.13;
    for (let k = 0; k < 7; k++) { const h = 0.36 + k * 0.055, X = x - 1.2 + k * 0.2; p(boite(0.045, h, 0.03), ACIER, X, 3.1 - h / 2, O); p(new THREE.TorusGeometry(0.05, 0.02, 6, 12), ACIER, X, 3.13, O); p(new THREE.TorusGeometry(0.052, 0.022, 6, 10, PI * 1.5), ACIER, X, 3.07 - h, O, 0, 0, -PI / 4 - PI / 2); }
    for (const [k, c] of [[0.42, ROUGE], [0.6, OR], [0.78, 0x2f6b50], [0.96, ROUGE]]) { p(tube(0.045, 0.038, 0.24, 10), c, x + k, 3.02, O); p(tube(0.013, 0.013, 0.34, 6), ACIER, x + k, 2.74, O); }
    p(boite(0.05, 0.6, 0.045), BOIS, x + 1.2, 2.72, O); p(boite(0.26, 0.12, 0.09), SOMBRE, x + 1.2, 3.04, O);
    p(boite(0.62, 0.05, 0.03), ACIER, x - 0.85, 1.92, O, 0, 0, 0.05); p(boite(0.16, 0.17, 0.04), ROUGE, x - 1.12, 1.9, O); p(new THREE.TorusGeometry(0.2, 0.035, 8, 20), 0x1c1f20, x - 0.1, 2.1, O); p(new THREE.TorusGeometry(0.17, 0.035, 8, 20), ROUGE, x - 0.1, 2.1, O + 0.03);
    p(new THREE.TorusGeometry(0.19, 0.022, 8, 20), ACIER, x + 0.55, 2.1, O); p(new THREE.TorusGeometry(0.13, 0.022, 8, 20), ACIER, x + 0.98, 2.1, O); }
  // Le coffre a outils rouge.
  { const x = -0.7, z = z0 + 0.55; p(boite(1.5, 1.05, 0.72), ROUGE, x, 0.52, z); p(boite(1.42, 0.5, 0.6), 0x971d13, x, 1.32, z); p(boite(1.56, 0.05, 0.78), SOMBRE, x, 1.06, z); for (let k = 0; k < 4; k++) { p(boite(1.4, 0.205, 0.03), 0xc93424, x, 0.17 + k * 0.235, z + 0.365); p(boite(1.1, 0.03, 0.04), 0xd9dedc, x, 0.235 + k * 0.235, z + 0.395); } for (let k = 0; k < 2; k++) for (const s of [-0.35, 0.35]) { p(boite(0.66, 0.2, 0.03), 0xc93424, x + s, 1.2 + k * 0.23, z + 0.305); p(boite(0.42, 0.026, 0.04), 0xd9dedc, x + s, 1.26 + k * 0.23, z + 0.33); } for (const s of [-0.62, 0.62]) p(tube(0.08, 0.08, 0.07, 10), 0x111314, x + s, SOL + 0.08, z + 0.24, 0, 0, PI / 2); p(boite(0.28, 0.17, 0.2), OR, x - 0.42, 1.66, z); p(tube(0.07, 0.07, 0.24, 10), 0xe8e1cf, x + 0.3, 1.69, z); }
  // Les sept cles, sur leur tableau.
  { const x = 2.05, y = 1.95; p(boite(2.5, 0.92, 0.07), 0x5b3a22, x, y, z0 + 0.06); p(boite(2.36, 0.78, 0.03), 0x173a2c, x, y, z0 + 0.1); for (let k = 0; k < 7; k++) { const X = x - 0.99 + k * 0.33, Z = z0 + 0.16; p(tube(0.012, 0.012, 0.1, 6), ACIER, X, y + 0.24, Z - 0.02, PI / 2); if (k === 4) continue; p(new THREE.TorusGeometry(0.062, 0.02, 8, 16), OR, X, y + 0.17, Z); p(boite(0.03, 0.3, 0.025), OR, X, y - 0.04, Z); p(boite(0.075, 0.032, 0.025), OR, X + 0.045, y - 0.16, Z); p(boite(0.055, 0.032, 0.025), OR, X + 0.038, y - 0.09, Z); p(boite(0.1, 0.14, 0.015), [ROUGE, 0xd8d2c2, 0x3d6f8f, 0x2f6b50, 0, OR, ROUGE][k], X - 0.07, y - 0.02, Z + 0.02, 0, 0, 0.18); } }
  // La tablette de bidons, dessous.
  { const x = 2.05; p(boite(2.7, 0.06, 0.45), BOIS, x, 0.72, z0 + 0.3); p(boite(2.7, 0.06, 0.45), BOIS, x, 0.1, z0 + 0.3); for (const s of [-1.3, 0, 1.3]) p(boite(0.06, 0.95, 0.42), 0x5b4532, x + s, 0.3, z0 + 0.28); for (let k = 0; k < 8; k++) { const X = x - 1.13 + k * 0.32, c = [ROUGE, OR, 0x2f6b50, 0xe8e1cf, 0x3d6f8f][k % 5], h = 0.26 + (k % 3) * 0.05; p(boite(0.21, h, 0.13), c, X, 0.75 + h / 2, z0 + 0.32); p(boite(0.13, 0.08, 0.02), CREME, X, 0.75 + h * 0.5, z0 + 0.39); p(tube(0.03, 0.03, 0.05, 8), SOMBRE, X + 0.05, 0.78 + h, z0 + 0.32); } for (let k = 0; k < 4; k++) p(boite(0.48, 0.34, 0.34), k % 2 ? 0xa8835a : 0xb8936a, x - 0.98 + k * 0.62, 0.3, z0 + 0.3); }
  // Barils, pneus empiles, cones.
  { for (const [x, z, c] of [[4.55, 0.7, 0x2f6b50], [5.35, 0.62, ROUGE], [4.98, 1.4, 0x3d5f78]]) { p(tube(0.36, 0.36, 1.05, 20), c, x, SOL + 0.53, z0 + z); for (const y of [0.02, 0.36, 0.7, 1.04]) p(new THREE.TorusGeometry(0.365, 0.024, 6, 24), 0x1f2426, x, SOL + y, z0 + z, PI / 2); p(tube(0.05, 0.05, 0.05, 8), ACIER, x + 0.17, SOL + 1.08, z0 + z); }
    for (let k = 0; k < 4; k++) { const a = k * 1.3; p(new THREE.TorusGeometry(0.38, 0.16, 9, 24), 0x17191a, 7.1 + Math.sin(a) * 0.05, SOL + 0.17 + k * 0.29, z0 + 1 + Math.cos(a) * 0.05, PI / 2); }
    for (const [x, z] of [[-4.6, 1.6], [4.7, -0.6], [-5.3, -1.6]]) { p(boite(0.42, 0.04, 0.42), 0x25292a, x, SOL + 0.02, z); p(new THREE.ConeGeometry(0.16, 0.56, 16), 0xe0632e, x, SOL + 0.32, z); p(tube(0.118, 0.095, 0.09, 16), 0xf7efe0, x, SOL + 0.26, z); p(tube(0.074, 0.05, 0.08, 16), 0xf7efe0, x, SOL + 0.42, z); } }
  // Le cric rouleur et le palan.
  { p(boite(0.42, 0.14, 1.1), ROUGE, -3.9, SOL + 0.14, -4.6, 0, 0.5); p(tube(0.03, 0.03, 1.15, 8), ACIER, -4.25, 0.35, -5.1, -0.55, 0.5); for (const s of [-1, 1]) p(tube(0.07, 0.07, 0.08, 10), 0x111314, -3.9 + s * 0.26, SOL + 0.07, -4.25, 0, 0, PI / 2);
    p(boite(0.16, 0.24, 8), OR, 6.1, 5.3, -4); p(boite(0.4, 0.34, 0.5), SOMBRE, 6.1, 5, -4.4); for (let k = 0; k < 15; k++) p(new THREE.TorusGeometry(0.05, 0.016, 5, 10), ACIER, 6.1, 4.76 - k * 0.082, -4.4, 0, k % 2 ? PI / 2 : 0); p(new THREE.TorusGeometry(0.11, 0.03, 7, 14, PI * 1.5), OR, 6.1, 3.42, -4.4); }
  // Les abat-jour.
  const LAMPES = [[-3.4, -4.6], [0.7, -4.9], [4.8, -4.6]];
  for (const [x, z] of LAMPES) { p(tube(0.015, 0.015, 3.2, 5), 0x111314, x, 5.8, z); p(new THREE.CylinderGeometry(0.09, 0.44, 0.34, 24, 1, true), 0x1f5a42, x, 4.12, z); p(tube(0.09, 0.07, 0.16, 12), OR, x, 4.36, z); }

  const meubles = new THREE.Mesh(coule(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide }));
  meubles.castShadow = meubles.receiveShadow = true;
  root.add(meubles);
  const reflet = new THREE.Mesh(meubles.geometry, new THREE.MeshLambertMaterial({ vertexColors: true }));
  reflet.scale.y = -1; reflet.position.y = SOL * 2; root.add(reflet);

  await souffle();
  // ---- Ce qui brille ----

  const brille = (geo, map, x, y, z, k = 1.5, plus) => { const m = pose(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(k, k, k), ...plus }), x, y, z); const r = m.clone(); r.scale.y = -1; r.position.y = SOL * 2 - y; r.receiveShadow = false; root.add(r); return m; };
  // Le neon : le tube, sa lumiere au mur et son socle.
  const neon = paint(1400, 460, (g, w, h) => {
    g.lineJoin = g.lineCap = "round"; g.textAlign = "left"; g.font = `400 250px ${BELLE}`;
    const trace = f => { f(() => g.strokeText("Clé d’or", 60, 300)); f(() => { g.beginPath(); g.arc(1220, 130, 64, 0, 7); g.moveTo(1220, 196); g.lineTo(1220, 392); g.moveTo(1220, 384); g.lineTo(1288, 384); g.moveTo(1220, 326); g.lineTo(1272, 326); g.stroke(); }); f(() => { g.beginPath(); g.moveTo(80, 372); g.quadraticCurveTo(560, 420, 1090, 362); g.stroke(); }); };
    trace(k => { g.shadowColor = "#ffb52e"; g.shadowBlur = 60; g.strokeStyle = "#ff9d1c50"; g.lineWidth = 20; k(); k(); });
    g.shadowBlur = 16; trace(k => { g.strokeStyle = "#ffb63c"; g.lineWidth = 11; k(); }); g.shadowBlur = 0; trace(k => { g.strokeStyle = "#fff3cf"; g.lineWidth = 4.5; k(); });
  });
  const enseigne = brille(new THREE.PlaneGeometry(5.9, 1.94), neon, 0.75, 3.45, z0 + 0.42, 1.5);
  const lueur = paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,.32)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const halo = pose(new THREE.PlaneGeometry(11, 6), new THREE.MeshBasicMaterial({ map: lueur, color: 0x9a5a14, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 0.75, 3.3, z0 + 0.03);
  // Les ampoules, leurs cones de lumiere et leur rond au plancher.
  const cone = paint(16, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "rgba(255,226,160,.6)"); q.addColorStop(0.5, "rgba(255,214,140,.15)"); q.addColorStop(1, "rgba(255,210,130,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  for (const [x, z] of LAMPES) {
    pose(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 1.5), toneMapped: false }), x, 3.98, z);
    pose(new THREE.CylinderGeometry(0.4, 1.9, 4, 28, 1, true), new THREE.MeshBasicMaterial({ map: cone, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.42 }), x, 1.95, z).renderOrder = 4;
    const rond = pose(new THREE.PlaneGeometry(5.4, 5.4), new THREE.MeshBasicMaterial({ map: lueur, color: 0x6e542a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), x, SOL + 0.012, z); rond.rotation.x = -PI / 2; rond.renderOrder = 3;
  }
  // Le couchant par les fenetres de la porte.
  const vitre = paint(512, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#c9704a"); q.addColorStop(1, "#ffc478"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "#24453a"; for (let k = 0; k < 9; k++) { const x = 20 + k * 58, t = 18 + (k * 13) % 22; g.beginPath(); g.moveTo(x - 15, h); g.lineTo(x, h - t - 12); g.lineTo(x + 15, h); g.fill(); } g.fillStyle = "#1a2523"; for (let k = 0; k <= 5; k++) g.fillRect(k * w / 5 - 6, 0, 12, h); });
  brille(new THREE.PlaneGeometry(5, 0.5), vitre, -10.6, SOL + 0.14 + 11.5 * 0.255, z0 + 0.12, 1.35);

  // Les affiches au mur.
  const affiche = (l, h, x, y, w, dessin, a = 0) => { const m = pose(new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({ map: paint(w, Math.round(w * h / l), dessin), roughness: 0.8 }), x, y, z0 + 0.09); m.rotation.z = a; };
  affiche(1.25, 1.75, 4.55, 2.5, 420, (g, w, h) => {
    g.fillStyle = "#7c1a12"; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * 0.42); for (let k = 0; k < 28; k++) { g.fillStyle = k % 2 ? "#e9b949" : "#9d2418"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, w, k * PI / 14, (k + 1) * PI / 14); g.fill(); } g.fillStyle = "#fff6dc"; g.beginPath(); g.arc(0, 0, 116, 0, 7); g.fill(); g.fillStyle = "#c22c1e"; g.font = `400 210px ${BELLE}`; g.textAlign = "center"; g.fillText("7", -8, 74); g.restore();
    g.fillStyle = "#14231b"; g.fillRect(0, h - 150, w, 150); g.fillStyle = "#fff6dc"; g.textAlign = "center"; g.font = `400 58px ${BELLE}`; g.fillText("Les Sept Larmes", w / 2, h - 84); g.fillStyle = "#f2cf74"; g.font = `700 38px ${T}`; g.fillText("CE SOIR, DÈS 16 H", w / 2, h - 30); usure(g, w, h, 260);
  }, -0.02);
  affiche(1.5, 0.62, 5.95, 1.95, 420, (g, w, h) => { g.fillStyle = "#f0dcae"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8c1a12"; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = "#8c1a12"; g.textAlign = "center"; g.font = `700 62px ${T}`; g.fillText("ON LIVRE", w / 2, 78); g.font = `700 50px ${T}`; g.fillText("SUR LE PARVIS", w / 2, 138); usure(g, w, h, 90); }, 0.015);
  affiche(2.1, 0.26, 2.05, 2.56, 520, (g, w, h) => { g.fillStyle = "#e3ab35"; g.fillRect(0, 0, w, h); g.fillStyle = "#14231b"; g.textAlign = "center"; g.font = `700 50px ${T}`; g.letterSpacing = "6px"; g.fillText("LES SEPT CLÉS", w / 2, 49); usure(g, w, h, 60); });

  // La poussiere qui flotte dans la lumiere.
  const N = calm ? 0 : 70, grains = new THREE.BufferGeometry(), base = Float32Array.from({ length: N * 3 }, (_, i) => [R(-8, 8), R(0, 4), R(-6, 3)][i % 3]);
  grains.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
  const poussiere = new THREE.Points(grains, new THREE.PointsMaterial({ map: lueur, color: 0xffdca0, size: 0.045, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  poussiere.frustumCulled = false; root.add(poussiere);

  return {
    root,
    anime(T, yaw) {
      disque.rotation.y = yaw;
      if (calm) return;
      // Le neon gresille de temps en temps.
      const k = T % 9 < 0.5 && Math.sin(T * 61) > 0.1 ? 0.35 : 1;
      enseigne.material.color.setScalar(1.5 * k); halo.material.opacity = k;
      const a = grains.attributes.position;
      for (let i = 0; i < N; i++) a.setXYZ(i, base[i * 3] + Math.sin(T * 0.13 + i) * 0.7, (base[i * 3 + 1] + T * 0.05) % 4, base[i * 3 + 2] + Math.cos(T * 0.11 + i * 2) * 0.5);
      a.needsUpdate = true;
    }
  };
}
