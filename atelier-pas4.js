// Etape 4, aller au motel : la nuit tombe, l'enseigne s'allume, la voiture se gare, la porte 6 s'entrouvre sur l'enveloppe. CaseOh attend.
import * as THREE from "three";
import * as papeterie from "./enveloppe.js";
import { PI, TAU, V, OR, LAITON, ACIER, GRIS, SOMBRE, NOIR, BOIS, BOIS2, ROUGE, ROUGE2, CREME, BLANC, VERT, VERT2, BLEU, TITRE, BELLE, mix, clamp, seg, ressort } from "./decors.js";
import { sapin } from "./atelier-coque.js";
import { raton } from "./atelier-betes.js";

export const LUMIERE = { k: [1, 0.9], l: [[-2.3, 3.2, 1.7, 8.5, 0xff4a2c, 0], [-0.5, 2.5, -1.5, 5.6, 0xffb55c, 0], [0.75, 1.3, -1.6, 4.4, 0xffc46a, 0], [1.9, 1.4, -0.9, 3.8, 0xc4ece2, 0], [4, 2.6, -1.4, 5.6, 0xffb55c, 0], [1.2, 5.6, -1.1, 7, 0xffb060, 0], [9, 0.8, 1.6, 5.5, 0xfff0cc, 0], [0.75, 3, 0.2, 5, 0xfff2de, 0, [0, -1, -0.85], 0.8]] };

export function pas4(o, L) {
  const { kit: { paint, boom }, leger, alea, vignette, ecrit, etiquette, larme, boite, bille, tube, tore, tourne, bloc, galet, rond, tige, forme, feuilleGeo, chantier, halos, ombres, habille, ADD } = o;
  const g = new THREE.Group(), commun = { envMap: o.soir, envMapIntensity: 0.55 }, c = chantier(L, commun), e = chantier(L, commun);
  const F = -2.6, B = -1, SOL = 0.14, ET = 3.2, TOIT = 6.15, X0 = -1.8, LB = 2.9, X1 = X0 + LB * 3; // facade, bord de la coursive, trottoir, etage, toit, trois travees
  const PX = X0 + 2.1, PL = 0.98, PH = 2.12; // la porte 6
  const MURC = 0xb98a5c, CADRE = 0xf0dcae;

  // ---- Le batiment ----

  { // Le mur, perce de la porte 6. Un soubassement vert, une corniche, des pilastres.
    const s = forme([[X0 - 0.1, SOL], [PX - PL / 2, SOL], [PX - PL / 2, SOL + PH], [PX + PL / 2, SOL + PH], [PX + PL / 2, SOL], [X1 + 0.1, SOL], [X1 + 0.1, TOIT], [X0 - 0.1, TOIT]]);
    c.mat(new THREE.ShapeGeometry(s), MURC, 0, 0, F);
    c.mat(boite(0.12, TOIT, 5), 0xb89a6c, X0 - 0.14, TOIT / 2, F - 2.5); c.mat(boite(0.12, TOIT, 5), 0xb89a6c, X1 + 0.14, TOIT / 2, F - 2.5);
    for (const [a, b] of [[X0 - 0.1, PX - PL / 2 - 0.1], [PX + PL / 2 + 0.1, X1 + 0.1]]) { c.peint(bloc(b - a, 0.78, 0.08, 0.02), VERT, (a + b) / 2, SOL + 0.39, F + 0.03); c.peint(bloc(b - a, 0.06, 0.12, 0.02), CADRE, (a + b) / 2, SOL + 0.8, F + 0.05); }
    // Trottoir, dalle de l'etage, toit debordant et sa gouttiere.
    c.mat(bloc(X1 - X0 + 0.7, 0.28, 1.86, 0.05), 0x9a9482, (X0 + X1) / 2, 0, F + 0.92);
    c.mat(bloc(X1 - X0 + 0.5, 0.2, 1.75, 0.04), 0xa89c80, (X0 + X1) / 2, ET - 0.1, F + 0.86); c.peint(bloc(X1 - X0 + 0.54, 0.26, 0.09, 0.03), VERT, (X0 + X1) / 2, ET - 0.1, B + 0.15);
    c.peint(bloc(X1 - X0 + 0.9, 0.24, 6.6, 0.06), VERT2, (X0 + X1) / 2, TOIT + 0.12, F - 1.1); c.peint(bloc(X1 - X0 + 0.96, 0.1, 0.12, 0.04), LAITON, (X0 + X1) / 2, TOIT + 0.04, F + 2.2); c.mat(boite(X1 - X0 + 0.5, 0.06, 1.9), 0xc7ab7c, (X0 + X1) / 2, TOIT - 0.02, F + 1);
    // Les poteaux et le garde-corps de l'etage.
    for (let k = 0; k < 4; k++) { const x = X0 + k * LB + (k === 1 ? 0.3 : 0); c.peint(bloc(0.15, ET - 0.3, 0.15, 0.035), CADRE, x, SOL + (ET - 0.3) / 2, B + 0.05); c.peint(bloc(0.13, TOIT - ET, 0.13, 0.03), CADRE, x, (TOIT + ET) / 2, B + 0.05); c.peint(bloc(0.26, 0.1, 0.26, 0.03), CADRE, x, ET - 0.26, B + 0.05); c.peint(bloc(0.24, 0.16, 0.24, 0.03), VERT, x, SOL + 0.1, B + 0.05); }
    c.peint(bloc(X1 - X0, 0.07, 0.09, 0.03), CADRE, (X0 + X1) / 2, ET + 0.96, B + 0.05); c.peint(boite(X1 - X0, 0.045, 0.05), CADRE, (X0 + X1) / 2, ET + 0.14, B + 0.05); const pas = leger ? 0.36 : 0.242; for (let x = X0 + pas; x < X1 - 0.05; x += pas) c.peint(boite(0.03, 0.8, 0.03), CADRE, x, ET + 0.54, B + 0.05);
  }
  // Les travees : une porte, une fenetre, un climatiseur, une applique.
  const rideau = (fond, plis, nuit) => paint(192, 208, (q, w, h) => { const d = q.createLinearGradient(0, 0, 0, h); d.addColorStop(0, nuit ? "#28464c" : "#ffd58a"); d.addColorStop(1, nuit ? "#16303a" : "#e8a04c"); q.fillStyle = d; q.fillRect(0, 0, w, h); for (const s of [0, 1]) for (let k = 0; k < 9; k++) { const l = 9, x = s ? w - (k + 1) * l : k * l, r = q.createLinearGradient(x, 0, x + l, 0); r.addColorStop(0, plis); r.addColorStop(0.5, fond); r.addColorStop(1, plis); q.fillStyle = r; q.beginPath(); q.moveTo(x, 0); q.lineTo(x + l, 0); q.lineTo(x + l + (s ? 1 : -1) * k * 0.8, h); q.lineTo(x + (s ? 1 : -1) * k * 0.8, h); q.fill(); } });
  const chaud = rideau("#d98a44", "#a85c24"), froid = rideau("#4a6a68", "#2c4a4c", true), vitres = [];
  for (let b = 0; b < 3; b++) for (const n of [0, 1]) {
    const y = n ? ET + 0.02 : SOL, xf = X0 + LB * b + 0.78, xp = X0 + LB * b + 2.1, six = !b && !n, distri = b === 1 && !n;
    for (const [w, h, x, z] of [[0.1, PH + 0.1, xp - PL / 2 - 0.03, 0], [0.1, PH + 0.1, xp + PL / 2 + 0.03, 0], [PL + 0.26, 0.13, xp, PH + 0.02]]) c.peint(bloc(w, h, 0.16, 0.025), CADRE, x, y + (z ? z : h / 2), F + 0.05);
    if (!six) { c.peint(bloc(PL, PH, 0.08, 0.025), VERT, xp, y + PH / 2, F + 0.02); for (const v of [0.62, 1.55]) c.peint(bloc(PL - 0.3, 0.72, 0.03, 0.025), 0x24563f, xp, y + v, F + 0.065); c.metal(bille(0.05, 12), LAITON, xp - 0.36, y + 1.02, F + 0.12); c.colle(etiquette(String(6 + b + n * 10), 110, 90, 88, "#f0c860"), 0.3, 0.245, xp, y + 1.72, F + 0.086); }
    c.mat(bloc(PL + 0.06, 0.04, 0.42, 0.015), six ? 0x7a3a22 : 0x4a4438, xp, y + 0.02, F + 0.36);
    if (!distri) {
      for (const [w, h, x, q] of [[1.3, 0.1, 0, 0.66], [1.3, 0.1, 0, -0.66], [0.1, 1.42, -0.62, 0], [0.1, 1.42, 0.62, 0], [0.045, 1.3, 0, 0]]) c.peint(bloc(w, h, 0.15, 0.025), CADRE, xf + x, y + 1.62 + q, F + 0.05); c.peint(bloc(1.5, 0.08, 0.26, 0.025), CADRE, xf, y + 0.94, F + 0.12);
      const m = new THREE.MeshBasicMaterial({ map: n && b === 1 ? froid : chaud, toneMapped: false }), v = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), m); v.position.set(xf, y + 1.62, F + 0.03); g.add(v); vitres.push({ m, tele: n && b === 1, part: [0.95, 0.8, 0.2, 0.9, 0.55][vitres.length] });
      c.peint(bloc(0.8, 0.44, 0.3, 0.05), 0xd6d2c0, xf, y + 0.62, F + 0.16); for (let k = 0; k < 6; k++) c.mat(boite(0.68, 0.02, 0.01), 0x6a6a5e, xf, y + 0.47 + k * 0.055, F + 0.315);
    }
    c.metal(bloc(0.12, 0.2, 0.08, 0.02), LAITON, xp - 0.72, y + 2.32, F + 0.05); c.laque(tourne([[0.05, 0.09], [0.13, -0.09]], 16), VERT, xp - 0.72, y + 2.42, F + 0.16); c.lueur(bille(0.075, 12), 0xffe0a0, xp - 0.72, y + 2.34, F + 0.16);
  }
  // L'interieur de la chambre 6, en petit theatre.
  const chambre = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), new THREE.MeshBasicMaterial({ toneMapped: false, map: paint(416, 384, (q, w, h) => { const d = q.createRadialGradient(290, 150, 10, 260, 190, 330); d.addColorStop(0, "#ffe6a8"); d.addColorStop(0.35, "#f2ac54"); d.addColorStop(1, "#8a4218"); q.fillStyle = d; q.fillRect(0, 0, w, h); q.fillStyle = "#7a2c1c"; for (let x = 0; x < w; x += 34) q.fillRect(x, 0, 5, 250); q.fillStyle = "#5a2414"; q.fillRect(0, 268, w, 116); q.fillStyle = "#f6e6c0"; q.beginPath(); q.roundRect(150, 236, 250, 60, 14); q.fill(); q.fillStyle = "#b3261a"; q.fillRect(150, 262, 266, 56); q.fillStyle = "#fff2cc"; q.beginPath(); q.moveTo(266, 118); q.lineTo(316, 118); q.lineTo(336, 170); q.lineTo(246, 170); q.fill(); q.fillStyle = "#3a1c10"; q.fillRect(286, 170, 10, 66); }) })); chambre.position.set(PX + 0.3, SOL + 1.1, F - 1.3); g.add(chambre);
  const porte = new THREE.Group(); e.peint(bloc(PL, PH, 0.08, 0.025), ROUGE, PL / 2, PH / 2, 0); for (const v of [0.62, 1.55]) e.peint(bloc(PL - 0.3, 0.72, 0.03, 0.025), 0xa52318, PL / 2, v, 0.045); e.metal(bille(0.055, 12), LAITON, PL - 0.13, 1.02, 0.1); e.colle(etiquette("6", 170, 190, 150, "#f6d070", null, BELLE), 0.5, 0.56, PL / 2, 1.56, 0.066); e.coule(porte); porte.position.set(PX - PL / 2, SOL, F + 0.02); g.add(porte);
  // Le paillasson et l'enveloppe au sceau rouge.
  c.tissu(bloc(1.5, 0.035, 0.66, 0.015), 0x8a5a30, PX - 0.05, SOL + 0.02, F + 0.66); c.colle(vignette(420, 150, (q, w) => { ecrit(q, "BIENVENUE", w / 2, 46, 78, "#2c170c", w - 20); ecrit(q, "(ON T’A RIEN VU)", w / 2, 114, 50, "#2c170c", w - 20); }), 1.2, 0.43, PX - 0.05, SOL + 0.041, F + 0.67, -PI / 2);
  const lettre = new THREE.Group(); e.papier(new THREE.PlaneGeometry(0.01, 0.01).translate(0, -9, 0), 0); e.mat(galet(0.92, 0.62, 0.05, 0.02, 0.015), 0xf3e2b8);
  e.colle(vignette(460, 310, (q, w, h) => { q.fillStyle = "#f6e8c6"; q.fillRect(0, 0, w, h); q.strokeStyle = "#b08a4c"; q.lineWidth = 4; q.beginPath(); q.moveTo(0, h); q.lineTo(w * 0.42, h * 0.5); q.moveTo(w, h); q.lineTo(w * 0.58, h * 0.5); q.stroke(); q.fillStyle = "#efdcae"; q.beginPath(); q.moveTo(0, 0); q.lineTo(w / 2, h * 0.62); q.lineTo(w, 0); q.fill(); q.lineWidth = 6; q.strokeStyle = "#a87c3c"; q.stroke(); }), 0.9, 0.605, 0, 0, 0.027);
  e.laque(tourne([[0, 0], [0.105, 0], [0.125, 0.014], [0.12, 0.034], [0.092, 0.042], [0.085, 0.03], [0, 0.03]], 26), ROUGE, 0, -0.07, 0.027, PI / 2); e.colle(vignette(150, 150, q => { q.fillStyle = "#ff9a84"; papeterie.rat ? papeterie.rat(q, 75, 75, 62, "#ff9a84", null) : larme(q, 75, 72, 46); }), 0.15, 0.15, 0, -0.07, 0.06); e.coule(lettre); lettre.scale.setScalar(1.5); g.add(lettre);

  // ---- L'escalier, au bout de la coursive ----

  { const xa = X1 - 1.75, xb = X1 + 1.75, n = 13, z = B + 0.75; for (let k = 0; k < n; k++) c.mat(bloc(0.34, 0.07, 1.05, 0.02), 0x8c8674, mix(xa, xb, (k + 0.5) / n), (k + 1) * ET / n - 0.04, z);
    const l = Math.hypot(xb - xa, ET), a = Math.atan2(ET, xb - xa); for (const s of [-1, 1]) { c.peint(bloc(l, 0.24, 0.07, 0.02), VERT, (xa + xb) / 2, ET / 2 - 0.08, z + s * 0.55, 0, 0, a); c.peint(bloc(l, 0.06, 0.07, 0.025), CADRE, (xa + xb) / 2, ET / 2 + 0.95, z + s * 0.55, 0, 0, a); for (let k = 0; k <= 6; k++) c.peint(boite(0.035, 0.95, 0.035), CADRE, mix(xa, xb, k / 6), ET * k / 6 + 0.47, z + s * 0.55); }
    c.mat(bloc(1.5, 0.16, 1.9, 0.04), 0xa89c80, xb + 0.55, ET - 0.08, B + 0.3); for (const s of [-0.4, 0.9]) c.peint(bloc(0.13, ET, 0.13, 0.03), CADRE, xb + 1.1, ET / 2, B + s); }
  { // La distributrice, sous le porche.
    const X = X0 + LB + 0.98, Q = F + 0.52; c.laque(bloc(1.12, 2.02, 0.82, 0.07, 2), ROUGE2, X, SOL + 1.01, Q); c.laque(galet(0.76, 1.42, 0.04, 0.05, 0.015), NOIR, X - 0.12, SOL + 1.2, Q + 0.41); c.lueur(boite(0.7, 1.34, 0.01), 0x9fd8cc, X - 0.12, SOL + 1.2, Q + 0.43);
    for (let r = 0; r < 4; r++) { c.metal(boite(0.7, 0.02, 0.08), ACIER, X - 0.12, SOL + 0.62 + r * 0.33, Q + 0.46); for (let k = 0; k < 5; k++) c.laque(tube(0.052, 0.052, 0.2, 10), [ROUGE, VERT, OR, BLANC, BLEU][(r * 2 + k) % 5], X - 0.4 + k * 0.14, SOL + 0.74 + r * 0.33, Q + 0.465); }
    c.laque(bloc(0.17, 0.5, 0.03, 0.015), 0x2a2f2c, X + 0.41, SOL + 1.32, Q + 0.42); c.lueur(boite(0.11, 0.07, 0.01), 0x8dffb0, X + 0.41, SOL + 1.46, Q + 0.44); c.laque(bloc(0.6, 0.18, 0.04, 0.02), NOIR, X - 0.12, SOL + 0.3, Q + 0.41); c.colle(etiquette("Melon pétillant", 420, 74, 58, "#fff6dc", null, BELLE), 0.86, 0.15, X, SOL + 1.95, Q + 0.418); }

  // ---- L'enseigne : un totem, une lettre par etage ----

  const TX = -2.95, TZ = 0, TH = 3.9;
  c.mat(bloc(1.7, 0.4, 1, 0.06), 0x9a9482, TX, 0.2, TZ); for (let k = 0; k < 9; k++) c.feuille(feuilleGeo(0.5, 0.16, 0.7, 4), k % 2 ? 0x2f6b3c : 0x46854a, TX - 0.7 + k * 0.17, 0.36, TZ + 0.3, 0.3, k * 1.7, 0);
  for (const x of [-0.42, 0.42]) c.metal(bloc(0.12, 1.1, 0.14, 0.03), LAITON, TX + x, 0.85, TZ); c.peint(galet(1.34, TH, 0.42, 0.3, 0.06), VERT2, TX, 1.25 + TH / 2, TZ); c.peint(galet(1.12, TH - 0.22, 0.05, 0.22, 0.02), 0x0f2a20, TX, 1.25 + TH / 2, TZ + 0.21);
  const tubes = (w, h, f) => new THREE.MeshBasicMaterial({ ...ADD, map: paint(w, h, (q, a, b) => { q.lineJoin = q.lineCap = "round"; q.textAlign = "center"; q.textBaseline = "middle"; f(q, a, b); }) });
  const lettres = [..."MOTEL"].map((l, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.867), tubes(240, 204, (q, w, h) => { q.font = `400 158px ${BELLE}`; for (const [f, e, t] of [[26, 13, "#ff3a2090"], [12, 9, "#ff5a38"], [0, 4, "#ffe8d8"]]) { q.shadowBlur = f; q.shadowColor = "#ff2a10"; q.lineWidth = e; q.strokeStyle = t; q.strokeText(l, w / 2, h / 2 + 6, w - 44); } })); m.position.set(TX, 1.25 + TH - 0.5 - k * 0.725, TZ + 0.26); g.add(m); return m; });
  const cadre = new THREE.Mesh(new THREE.PlaneGeometry(1.5, TH + 0.16), tubes(300, 812, (q, w, h) => { for (const [f, l, t] of [[16, 6, "#ffb03a70"], [0, 3, "#ffe2a0"]]) { q.shadowBlur = f; q.shadowColor = "#ffa020"; q.lineWidth = l; q.strokeStyle = t; q.beginPath(); q.roundRect(38, 34, w - 76, h - 68, 44); q.stroke(); } })); cadre.position.set(TX, 1.25 + TH / 2, TZ + 0.25); g.add(cadre);
  c.laque(galet(1.5, 0.42, 0.24, 0.08, 0.03), SOMBRE, TX, 0.98, TZ + 0.12); const libre = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.34), new THREE.MeshBasicMaterial({ toneMapped: false, map: paint(560, 136, (q, w, h) => { q.fillStyle = "#fff0c4"; q.fillRect(0, 0, w, h); q.textAlign = "center"; q.textBaseline = "middle"; ecrit(q, "CHAMBRES LIBRES", w / 2, h / 2, 82, "#8c1a12", w - 30); }) })); libre.position.set(TX, 0.98, TZ + 0.245); g.add(libre);
  // Une guirlande, du totem jusqu'au toit.
  const pend = (a, b, creux, n) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [mix(a[0], b[0], k), mix(a[1], b[1], k) - Math.sin(k * PI) * creux, mix(a[2], b[2], k)]; }), fils = [pend([TX + 0.3, 5.1, TZ], [1.1, TOIT + 0.1, F + 2.2], 0.75, 12), pend([1.1, TOIT + 0.1, F + 2.2], [X1, TOIT + 0.1, F + 2.2], 0.5, 14)];
  for (const f of fils) c.mat(tige(f, 0.012, 24, 4), NOIR); const points = fils.flatMap(f => f.slice(1, -1)), guirlande = new THREE.InstancedMesh(bille(0.06, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), points.length), d = new THREE.Object3D(), teinte = new THREE.Color(); points.forEach((p, k) => { d.position.set(p[0], p[1] - 0.07, p[2]); d.updateMatrix(); guirlande.setMatrixAt(k, d.matrix); guirlande.setColorAt(k, teinte.set(0xffd58a)); }); g.add(guirlande);

  // ---- La cour ----

  for (let i = 0; i < 5; i++) c.mat(boite(0.1, 0.008, 3.2), 0xcfc7a8, 1.2 + i * 2.6, 0.006, 1.7, 0, 0.16);
  { // La poubelle, dont le couvercle a un locataire.
    c.peint(tourne([[0, 0], [0.33, 0], [0.38, 0.05], [0.42, 0.92], [0.44, 0.94], [0.4, 0.93], [0.36, 0.1], [0, 0.08]], 26), VERT, -2.02, 0, -0.55); for (const y of [0.3, 0.62]) c.peint(tore(0.392 + y * 0.03, 0.018, 28, 6), 0x3f7d5e, -2.02, y, -0.55, PI / 2);
    // A droite : une piscine hors terre, vide, et son canard.
    const X = 11.4, Q = -2.4; c.peint(new THREE.CylinderGeometry(1.95, 1.95, 1.2, 40, 1, true), 0x3f86a0, X, 0.6, Q); for (let k = 0; k < 20; k++) c.peint(bloc(0.07, 1.2, 0.07, 0.02), 0xd8e6e2, X + Math.cos(k / 20 * TAU) * 1.97, 0.6, Q + Math.sin(k / 20 * TAU) * 1.97); c.peint(tore(1.97, 0.09, 44, 8), 0xe8efe6, X, 1.22, Q, PI / 2);
    for (const s of [-0.24, 0.24]) c.metal(tige([[X - 1 + s, 0, Q + 2.3], [X - 1 + s, 1.6, Q + 1.95], [X - 1 + s, 1.6, Q + 1.4]], 0.03), ACIER); for (let k = 0; k < 4; k++) c.metal(tube(0.022, 0.022, 0.48, 6), ACIER, X - 1, 0.3 + k * 0.32, Q + 2.23 - k * 0.07, 0, 0, PI / 2);
    c.laque(tore(0.5, 0.2, 26, 12), OR, X + 0.5, 1.36, Q + 1.7, PI / 2 - 0.5); c.laque(bille(0.23, 16), OR, X + 0.35, 1.86, Q + 1.95); c.laque(bloc(0.16, 0.07, 0.16, 0.03), 0xe8662a, X + 0.32, 1.83, Q + 2.18);
    c.bois(tube(0.04, 0.04, 1.5, 8), BOIS2, X - 2.6, 0.75, Q + 1.9); c.colle(vignette(330, 190, (q, w, h) => { q.fillStyle = "#f0dcae"; q.fillRect(0, 0, w, h); ecrit(q, "PISCINE", w / 2, 62, 84, "#1c4635", w - 24); ecrit(q, "(EN CONGÉ)", w / 2, 136, 60, "#8c1a12", w - 24); }), 1.05, 0.6, X - 2.6, 1.5, Q + 1.95); }
  { // Un lampadaire, des poteaux, la cloture, les sapins.
    c.peint(tube(0.11, 0.07, 6, 12), SOMBRE, 10.6, 3, 0.4); c.peint(tige([[10.6, 5.9, 0.4], [10.5, 6.3, 0.5], [9.9, 6.4, 1]], 0.05), SOMBRE); c.peint(bloc(0.7, 0.1, 0.34, 0.04), SOMBRE, 9.75, 6.38, 1.1, 0, 0.6); c.lueur(boite(0.5, 0.02, 0.22), 0xffe0a0, 9.75, 6.32, 1.1, 0, 0.6);
    for (const x of [-9, 8.6, 25]) { c.bois(tube(0.15, 0.11, 8, 8), BOIS2, x, 4, -8); c.bois(boite(2, 0.14, 0.14), BOIS2, x, 7.3, -8); } for (const z of [-0.8, 0.8]) for (const [a, b] of [[-9, 8.6], [8.6, 25]]) c.mat(tige([[a + z, 7.4, -8], [(a + b) / 2, 6.4, -8], [b + z, 7.4, -8]], 0.016, 20, 4), NOIR);
    for (let i = 0; i < 26; i++) c.bois(boite(0.13, 1.2, 0.06), 0x5a4a34, X1 + 3 + i * 0.72, 0.6, -4.6); for (const y of [0.4, 0.92]) c.bois(boite(19, 0.09, 0.05), 0x5a4a34, X1 + 12, y, -4.56);
    for (let i = 0; i < (leger ? 14 : 22); i++) sapin(c, tube, -9.5 + i * 1.75 + alea(-0.6, 0.6), -9.6 - alea(0, 8), alea(1.05, 1.95), i % 2 ? 0x1f4d3c : 0x265644, i); }
  c.coule(g);

  // ---- Lueurs ----

  const rouge = halos([[TX, 3.2, TZ + 0.3, 5, 6.6, 0x6a1408], [TX + 0.6, 0.03, 2.2, 6, 5, 0x4a0e06, 1]]), chaudes = halos([[-0.42, 2.45, F + 0.3, 1.8, 1.8, 0x4a2c0e], [3.88, 2.45, F + 0.3, 1.8, 1.8, 0x4a2c0e], [2.5, 5.55, F + 0.3, 9, 1.8, 0x2a1808]]), froides = halos([[X0 + LB + 0.6, 1.35, F + 1.2, 2.4, 2.8, 0x1c4a44], [9.75, 6.2, 1.2, 2.8, 2.8, 0x7a5222]]); g.add(rouge, chaudes, froides);
  // L'eventail de lumiere que la porte 6 pose dehors.
  const rai = new THREE.BufferGeometry(); rai.setAttribute("position", new THREE.Float32BufferAttribute([PX - 0.05, SOL + 0.05, F + 0.05, PX + 0.5, SOL + 0.05, F + 0.05, PX - 0.1, SOL + 0.05, F + 1.86, PX + 1.35, SOL + 0.05, F + 1.86, PX - 0.12, 0.02, F + 1.9, PX + 1.38, 0.02, F + 1.9, PX - 0.3, 0.02, F + 5.2, PX + 2.9, 0.02, F + 5.2], 3)); rai.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0.62, 1, 0.62, 0, 0.62, 1, 0.62, 0, 0, 1, 0], 2)); rai.setIndex([0, 2, 1, 1, 2, 3, 4, 6, 5, 5, 6, 7]);
  const eventail = new THREE.Mesh(rai, new THREE.MeshBasicMaterial({ ...ADD, map: paint(64, 128, (q, w, h) => { const i = q.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) i.data.set([255, 188, 96, 150 * Math.sin((x + 0.5) / w * PI) ** 0.5 * (1 - y / h) ** 1.3], (y * w + x) * 4); q.putImageData(i, 0, 0); }) })); g.add(eventail); o.caches.push(eventail);
  g.add(ombres([[TX, TZ, 2.4, 1.8], [-2.02, -0.55, 1.3, 1.2], [X1 + 0.2, B + 0.8, 4.4, 1.6], [11.4, -2.4, 5.4, 5]]));

  // Le raton, dans la poubelle, coiffe du couvercle.
  const R = raton(o, e); R.root.position.set(-2.02, 0, -0.55); g.add(R.root); const couvercle = new THREE.Group(); e.metal(tourne([[0.47, 0], [0.46, 0.04], [0.3, 0.12], [0, 0.15]], 26), GRIS); e.metal(tore(0.09, 0.02, 14, 6, PI), GRIS, 0, 0.14, 0); e.coule(couvercle); g.add(couvercle);
  // Les papillons de nuit autour de l'applique.
  const NB = 9, papillons = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(NB * 3), 3)), new THREE.PointsMaterial({ map: o.halo, size: 0.085, color: 0xffeec8, transparent: true, depthWrite: false })); papillons.frustumCulled = false; g.add(papillons);

  // ---- Les invites : la voiture et CaseOh ----

  const auto = new THREE.Group(), feux = halos([[-0.42, 0.55, 1.35, 1.1, 1.1, 0xffe9b8], [0.42, 0.55, 1.35, 1.1, 1.1, 0xffe9b8], [0, 0.03, 3.1, 3.2, 4.6, 0x5a4a2a, 1]]), arrets = halos([[-0.45, 0.62, -1.3, 0.8, 0.8, 0xff2a14], [0.45, 0.62, -1.3, 0.8, 0.8, 0xff2a14]]); auto.add(feux, arrets, ombres([[0, 0, 2.3, 3.4]])); g.add(auto);
  const roues = [], CO = V(-0.98, SOL, F + 1.3), vers = V(3 * 20 + 3, 1.7, 12); let ami = null, salue = false;

  const DUREE = 7;
  return {
    root: g, duree: DUREE, invite: "caseoh",
    gare(modele) { const m = habille(modele.clone(true), L); m.traverse(q => { if (q.isMesh && q.name.startsWith("Roue")) roues.push(q); }); auto.add(m); },
    accueille(f) {
      const b = new THREE.Box3().setFromObject(f.root), h = b.max.y - b.min.y; if (h > 0.01) f.root.scale.multiplyScalar(1.98 / h);
      habille(f.root, L); f.root.position.copy(CO); f.root.rotation.y = 0.22; g.add(f.root, ombres([[CO.x, CO.z, 1.9, 1.5]])); ami = f;
    },
    joue(t, avant, clock, dt, _, pop, gyro) {
      // L'enseigne hesite, puis tient. Une lettre a la fois.
      let rougeur = 0; lettres.forEach((m, k) => { const s = t - 0.25 - k * 0.17, a = s < 0 ? 0 : s < 0.55 ? (Math.sin(s * 71 + k) + Math.sin(s * 43) > 0.1 ? 1 : 0.12) : k === 3 && Math.sin(clock * 0.71) > 0.985 ? 0.35 : 1; m.material.color.setScalar(a * (0.96 + 0.04 * Math.sin(clock * 9 + k))); rougeur += a / 5; });
      cadre.material.color.setScalar(seg(t, 0.9, 1.3)); libre.material.color.setScalar(0.14 + 0.82 * seg(t, 1.2, 1.35)); rouge.material.opacity = rougeur; L.force(0, rougeur * 21);
      gyro.position.set(3 * 20 - 2.2, 2.6, 1.7); gyro.intensity = rougeur * 7; pop.position.set(3 * 20 - 0.2, 2.5, 1.4); pop.color.set(0xffc27a); pop.userData.base = 9;
      // Les chambres et les lampes.
      let lit = 0; vitres.forEach(({ m, tele, part }, k) => { const a = seg(t, 0.5 + k * 0.22, 0.62 + k * 0.22), v = tele ? 1.1 + 0.5 * Math.sin(clock * 7 + Math.sin(clock * 3.1) * 3) * Math.sin(clock * 1.7) : 1; lit += a / 5; m.color.setScalar(0.07 + a * part * v); });
      chaudes.material.opacity = lit; L.force(1, lit * 9); L.force(4, lit * 4); L.force(5, lit * 6); L.force(3, 5.5 + Math.sin(clock * 23) * 0.1);
      points.forEach((_, k) => guirlande.setColorAt(k, teinte.set(0xffd58a).multiplyScalar(seg(t, 0.7 + k * 0.03, 0.8 + k * 0.03) * (0.9 + 0.1 * Math.sin(clock * 1.3 + k * 1.9)) + 0.06))); guirlande.instanceColor.needsUpdate = true;
      // La voiture entre, freine, se pose, et ses phares s'eteignent.
      const r = clamp((t - 0.5) / 2.5), k = 1 - (1 - r) ** 2.6, frein = t > 2.7 ? Math.exp(-(t - 2.7) * 3.4) * Math.sin((t - 2.7) * 9) : 0, phares = (1 - seg(t, 3.5, 3.9)) * seg(t, 0.2, 0.5);
      auto.position.set(mix(17, 6.1, k), 0, mix(3.4, 0.1, k)); auto.rotation.set(frein * 0.05, -PI / 2 + mix(-0.12, 0.42, seg(k, 0.35, 1)), 0, "YXZ"); feux.material.opacity = phares; arrets.material.opacity = seg(t, 1.6, 1.8) * (1 - seg(t, 3.5, 3.8)); L.place(6, auto.position.x - 2.6, 0.8, auto.position.z + 0.7); L.force(6, phares * 10);
      for (const w of roues) w.rotation.x = -auto.position.x / 0.3;
      // La porte 6 s'entrouvre ; l'enveloppe est la.
      const ouvre = ressort(t - 3.1, 3.2, 2.6), clair = clamp(ouvre) * (0.96 + 0.04 * Math.sin(clock * 2.7)); porte.rotation.y = ouvre * 0.92 + Math.sin(clock * 0.8) * 0.012; chambre.material.color.setScalar(0.25 + clair * 0.8); eventail.material.opacity = clair * 0.62; L.force(2, clair * 17);
      if (avant < 3.1 && t >= 3.1 && t < 3.4) boom(0.12, 90, 0.4);
      const pose = ressort(t - 3.55, 7, 5); lettre.visible = t > 3.5; L.force(7, pose * 26); lettre.position.set(PX + 0.62, SOL + 0.5 + (1 - Math.min(1, pose)) * 0.3, F + 0.75 + pose * 0.05); lettre.rotation.set(-0.2, 0.08 + (1 - pose) * 0.5, (1 - pose) * 0.5 + 0.035);
      // Le raton souleve son couvercle.
      const sort = ressort(t - 4.4, 7, 4.5) * (1 - seg(Math.sin(clock * 0.21 + 2), 0.93, 0.98) * seg(t, 9, 10) * 0.85); R.root.position.y = -0.62 + sort * 0.68; R.vit(clock, 0); R.root.visible = t > 4.3; R.queue.visible = false; couvercle.position.set(-2.02 - sort * 0.02, 0.95 + sort * 0.54, -0.57); couvercle.rotation.set(-0.06 * sort + R.tete.rotation.x * 0.6, 0, sort * 0.13 + R.tete.rotation.z);
      // Les papillons.
      const p = papillons.geometry.attributes.position; for (let i = 0; i < NB; i++) { const a = clock * (1.6 + i * 0.23) + i * 2.4, q = 0.2 + 0.16 * Math.sin(clock * 0.9 + i * 1.7); p.setXYZ(i, -0.42 + Math.cos(a) * q, 2.46 + Math.sin(a * 1.31 + i) * 0.2, F + 0.42 + Math.sin(a) * q); } p.needsUpdate = true; papillons.material.opacity = lit;
      if (ami) { ami.avance?.(dt); if (!salue && t > 4) { salue = true; try { ami.regarde?.(vers); ami.geste?.("salut"); } catch {} } if (t < 1) salue = false; }
    }
  };
}
