// Etape 2, cliquer sur Installer : la liste se coche a l'ecran, puis la piece « .NET 6 » s'enclenche dans la tour et reveille tout le poste.
import * as THREE from "three";
import { FOND, PI, TAU, V, OR, LAITON, ACIER, GRIS, SOMBRE, NOIR, BOIS, BOIS2, ROUGE, ROUGE2, CREME, BLANC, VERT, VERT2, KRAFT, BLEU, TITRE, BELLE, mix, seg } from "./decors.js";
import { chat } from "./atelier-betes.js";

export const LUMIERE = { k: [1, 0.8], l: [[0, 6.4, 4.4, 13, 0xffe8d2, 22], [-0.9, 2.9, 1.9, 5, 0xc8f2d4, 3], [-1.4, 3.3, -4.2, 7, 0xffb84a, 0], [1.9, 2.5, 1.7, 4.6, 0xffc860, 0], [-3.1, 2.75, 0.4, 4.6, 0xffb060, 14], [5.3, 5.1, -3.7, 4, 0xffb060, 9], [-7, 5, -1, 12, 0x6fb0e4, 15], [2, 3, 2.4, 3, 0xffe2a8, 0]] };

export function pas2(o, L) {
  const { kit: { paint, boom }, leger, vignette, ecrit, etiquette, affiche, larme, coche, boite, bille, tube, tore, tourne, bloc, galet, rond, tige, feuilleGeo, chantier, halos, ombres, vapeur, ADD } = o;
  const g = new THREE.Group(), c = chantier(L), Z = FOND, T = 1.42; // T : dessus du bureau

  // ---- La piece ----

  { // Un panneau de lattes de noyer derriere l'ecran.
    c.mat(boite(6.3, 4.5, 0.05), 0x14211b, -1.45, 3.35, Z + 0.04);
    for (let k = 0; k < 35; k++) c.bois(boite(0.1, 4.5, 0.1), [0x7a4c2a, 0x855533, 0x6f4324][k % 3], -4.5 + k * 0.18, 3.35, Z + 0.1);
    for (const y of [1.08, 5.62]) c.peint(bloc(6.4, 0.07, 0.17, 0.02), NOIR, -1.45, y, Z + 0.1);
    // L'etagere, ses livres et le petit char.
    const X = 5.5, Y = 5.6; c.bois(bloc(3.5, 0.1, 0.6, 0.025), BOIS, X, Y, Z + 0.32); for (const x of [-1.3, 1.3]) c.metal(boite(0.05, 0.34, 0.46), LAITON, X + x, Y - 0.2, Z + 0.26);
    [ROUGE2, VERT, 0xc9973f, BLEU, CREME, ROUGE, VERT2, 0x7a4c2a].forEach((h, k) => c.mat(bloc(0.12, 0.56 + (k % 3) * 0.09, 0.4, 0.015), h, X - 1.52 + k * 0.135, Y + 0.33 + (k % 3) * 0.045, Z + 0.32, 0, 0, k === 7 ? -0.16 : 0));
    const G = 0x5a6a3c; c.peint(bloc(0.7, 0.16, 0.36, 0.05), G, X + 0.1, Y + 0.2, Z + 0.34); c.peint(bloc(0.36, 0.13, 0.28, 0.05), G, X + 0.06, Y + 0.34, Z + 0.34); c.peint(tube(0.025, 0.025, 0.5, 8), G, X + 0.42, Y + 0.36, Z + 0.34, 0, 0, PI / 2); for (const z of [0.18, 0.5]) c.mat(bloc(0.76, 0.17, 0.09, 0.08), NOIR, X + 0.1, Y + 0.135, Z + z);
    c.laque(tourne([[0, 0], [0.16, 0], [0.2, 0.26], [0.17, 0.26], [0, 0.22]], 20), CREME, X + 1.1, Y + 0.05, Z + 0.34); for (let k = 0; k < 14; k++) c.feuille(feuilleGeo(0.42 + (k % 3) * 0.16, 0.11, 2.3, 5), k % 2 ? 0x4f8a4a : 0x3a7440, X + 1.1, Y + 0.28, Z + 0.34, -0.2, k * 0.9, 0);
    c.colle(affiche("#f0dcae", null, (q, w) => { q.fillStyle = "#c22c1e"; q.fillRect(0, 0, w, 112); ecrit(q, "Joséphine", w / 2, 58, 62, "#fff6dc", w - 24, BELLE); q.fillStyle = "#4d5a33"; q.beginPath(); q.roundRect(52, 236, 196, 40, 12); q.roundRect(98, 190, 104, 52, 14); q.roundRect(190, 204, 86, 13, 5); q.fill(); q.fillStyle = "#1c211a"; q.beginPath(); q.roundRect(38, 264, 224, 42, 21); q.fill(); q.fillStyle = "#6b7250"; for (let i = 0; i < 6; i++) { q.beginPath(); q.arc(62 + i * 35, 285, 13, 0, 7); q.fill(); } ecrit(q, "PETITE CITADINE", w / 2, 344, 44, "#1c4635", w - 34); }), 1.1, 1.46, -5.6, 4.2, Z + 0.03, 0, 0, -0.03);
    // A droite, dans l'ombre du texte : une desserte et des caisses.
    c.bois(bloc(3.4, 0.1, 1, 0.03), BOIS2, 7.6, 1.1, Z + 0.7); for (const x of [6.1, 9.1]) c.peint(boite(0.1, 1.1, 0.9), NOIR, x, 0.55, Z + 0.7); for (const [x, w, h] of [[6.7, 0.9, 0.6], [7.7, 0.7, 0.8], [8.6, 0.9, 0.5]]) c.carton(bloc(w, h, 0.7, 0.02), KRAFT, x, 1.15 + h / 2, Z + 0.7);
  }
  { // A gauche, une grande plante dans son panier.
    const X = -5.3, Q = -3.4; c.tissu(tourne([[0, 0], [0.42, 0], [0.5, 0.3], [0.44, 0.7], [0.38, 0.66], [0, 0.6]], 24), 0xc9a06c, X, 0, Q);
    for (let k = 0; k < (leger ? 9 : 15); k++) { const a = k * 2.399, h = 1.3 + (k % 5) * 0.42; c.feuille(tige([[X, 0.6, Q], [X + Math.cos(a) * 0.12, h * 0.7, Q + Math.sin(a) * 0.12], [X + Math.cos(a) * 0.5, h, Q + Math.sin(a) * 0.4]], 0.016, 6, 4), 0x3a6a3a); c.feuille(feuilleGeo(0.95, 0.62, 0.8, 5), k % 2 ? 0x2f6b3c : 0x417f48, X + Math.cos(a) * 0.5, h, Q + Math.sin(a) * 0.4, 0.75, -a + PI / 2, 0); }
  }
  // Le tapis rond.
  [[3.5, 0.035, 0x8c3a22], [3.1, 0.04, CREME], [2.98, 0.045, 0x6e2618]].forEach(([r, h, k]) => c.tissu(rond(r, h, 48, 0.02), k, 0.2, 0, 0.9));

  // ---- Le bureau ----

  c.bois(bloc(7.5, 0.13, 2.4, 0.045, 2), BOIS, 0.05, T - 0.065, 0.1);
  for (const x of [-3.2, 3.3]) { c.peint(bloc(0.14, T - 0.2, 0.2, 0.03), NOIR, x, (T - 0.13) / 2 + 0.04, 0); c.peint(bloc(0.2, 0.09, 2.1, 0.03), NOIR, x, 0.09, 0.1); c.peint(bloc(0.16, 0.07, 1.9, 0.02), NOIR, x, T - 0.17, 0.1); }
  c.peint(bloc(6.4, 0.3, 0.05, 0.02), NOIR, 0.05, T - 0.32, -0.7); // le chemin de cables, sous le plateau
  c.peint(bloc(1.5, 0.9, 1.5, 0.05), VERT, 2.2, 0.55, 0.1); for (let k = 0; k < 3; k++) { c.peint(bloc(1.36, 0.25, 0.05, 0.02), 0x3a7c5c, 2.2, 0.26 + k * 0.285, 0.86); c.metal(bloc(0.4, 0.035, 0.05, 0.015), LAITON, 2.2, 0.31 + k * 0.285, 0.9); } for (const x of [1.65, 2.75]) c.mat(bille(0.07, 10), NOIR, x, 0.09, 0.7);
  c.tissu(bloc(4.3, 0.025, 1.25, 0.012), 0x1d4a37, -0.95, T + 0.012, 0.62); for (const z of [0.03, 1.21]) c.peint(boite(4.2, 0.006, 0.02), OR, -0.95, T + 0.027, z); // le grand sous-main
  { // Le clavier : corps d'aluminium, touches creme et vertes, un seul Entree rouge.
    c.metal(galet(2.2, 0.82, 0.09, 0.09, 0.03).rotateX(-PI / 2), 0x3a4a43, -1.2, T + 0.075, 0.68, 0.05);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) if (r < 4 || k < 3 || k > 10) c.laque(bloc(0.118, 0.075, 0.118, 0.022), r === 2 && k === 13 ? ROUGE : !r && !k ? OR : k < 1 || k > 12 || r === 4 ? 0x3f7d5e : BLANC, -2.17 + k * 0.139, T + 0.152 - r * 0.008, 0.4 + r * 0.14, 0.05);
    c.laque(bloc(1.06, 0.075, 0.118, 0.022), BLANC, -1.2, T + 0.12, 0.96, 0.05);
    // La souris.
    c.laque(bille(0.2, 20).scale(0.72, 0.5, 1.12), 0x24332c, 0.5, T + 0.08, 0.68); c.mat(boite(0.012, 0.02, 0.18), NOIR, 0.5, T + 0.165, 0.56, 0.25); c.peint(rond(0.035, 0.03, 12).rotateZ(PI / 2), OR, 0.485, T + 0.17, 0.56);
  }
  { // La lampe et la tasse.
    c.metal(rond(0.24, 0.05, 26, 0.02), LAITON, -3.25, T, -0.35); c.metal(tige([[-3.25, T, -0.35], [-3.42, T + 0.8, -0.4], [-3.2, T + 1.42, -0.2], [-2.95, T + 1.5, 0.02]], 0.028, 24), LAITON); c.peint(tourne([[0.3, -0.16], [0.27, -0.03], [0.12, 0.1], [0.05, 0.15]], 26), ROUGE, -2.88, T + 1.44, 0.08, 0.4, 0, 0.3); c.lueur(bille(0.1, 14), 0xffe2a8, -2.85, T + 1.36, 0.12);
    c.laque(tourne([[0, 0], [0.14, 0], [0.155, 0.02], [0.165, 0.34], [0.148, 0.34], [0.135, 0.06], [0, 0.05]], 24), CREME, -3.2, T, 0.75); c.laque(tore(0.1, 0.028, 18, 7, PI), CREME, -3.365, T + 0.18, 0.75, 0, 0, PI / 2); c.mat(tube(0.145, 0.145, 0.01, 20), 0x2c170c, -3.2, T + 0.3, 0.75);
    c.colle(vignette(150, 120, q => { ecrit(q, "PAS", 75, 36, 46, "#8c1a12"); ecrit(q, "LOUCHE", 75, 84, 50, "#8c1a12", 140); }), 0.2, 0.16, -3.2, T + 0.18, 0.918);
  }

  // ---- L'ecran courbe ----

  const courbe = geo => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * 0.075); geo.computeVertexNormals(); return geo; };
  const E = V(-1.05, T + 1.42, -0.42), EW = 3.7, EH = 1.66;
  c.peint(courbe(new THREE.BoxGeometry(EW + 0.09, EH + 0.09, 0.05, 28, 1, 1)), 0x101613, E.x, E.y, E.z - 0.035); c.peint(bloc(1.3, 0.8, 0.16, 0.06), 0x1c2622, E.x, E.y, E.z - 0.12);
  c.peint(bloc(0.16, 1.1, 0.1, 0.04), SOMBRE, E.x, T + 0.6, E.z - 0.2); c.metal(galet(1.15, 0.62, 0.05, 0.2, 0.02).rotateX(-PI / 2), GRIS, E.x, T + 0.025, E.z - 0.05);
  const CW = leger ? 1200 : 1600, toile = document.createElement("canvas"); toile.width = CW; toile.height = Math.round(CW * EH / EW);
  const peinture = new THREE.CanvasTexture(toile); peinture.colorSpace = THREE.SRGBColorSpace; peinture.anisotropy = 8;
  const dalle = new THREE.Mesh(courbe(new THREE.PlaneGeometry(EW, EH, 28, 1)), new THREE.MeshBasicMaterial({ map: peinture, toneMapped: false })); dalle.position.copy(E); g.add(dalle);
  // Notre installateur, a sa facon : le bouton rouge et la liste de ce qu'il fait.
  const LISTE = ["Copie des sauvegardes", "MelonLoader", "S1API", "Les deux campagnes", ".NET 6"];
  let montre = "";
  function dessine(clic, faits) {
    const cle = clic + "/" + faits; if (cle === montre) return; montre = cle;
    const q = toile.getContext("2d"), fini = faits >= 5; q.save(); q.scale(CW / 1600, CW / 1600);
    const w = 1600, h = 718, f = q.createLinearGradient(0, 0, w, h); f.addColorStop(0, "#174332"); f.addColorStop(1, "#0a1f17"); q.fillStyle = f; q.fillRect(0, 0, w, h);
    q.fillStyle = "#ffffff07"; for (const [x, y, s] of [[180, 620, 210], [640, 90, 150], [760, 640, 120]]) larme(q, x, y, s);
    q.textBaseline = "middle"; q.textAlign = "left"; q.fillStyle = "#fff6dc"; q.font = `400 92px ${BELLE}`; q.fillText("La cinquième", 84, 128); q.fillText("enveloppe", 84, 222); q.fillStyle = "#e9b949"; q.font = `400 46px ${BELLE}`; q.fillText("+ Les Sept Larmes", 88, 312);
    const e = clic === 1 ? 6 : 0; q.fillStyle = "#00000050"; q.beginPath(); q.roundRect(84, 412, 560, 138, 26); q.fill(); q.fillStyle = fini ? "#2f8a52" : clic ? "#a3241a" : "#c8301f"; q.beginPath(); q.roundRect(84, 400 + e, 560, 138, 26); q.fill();
    q.fillStyle = "#fff6dc"; q.textAlign = "center"; q.font = `400 72px ${BELLE}`; q.fillText(fini ? "C’est prêt !" : "Installer", 364, 472 + e);
    LISTE.forEach((t, k) => {
      const y = 74 + k * 118, ok = k < faits, court = clic && k === faits; q.fillStyle = ok ? "#24593f" : court ? "#1d4a37" : "#123527"; q.beginPath(); q.roundRect(770, y, 760, 100, 20); q.fill();
      if (ok) { q.fillStyle = "#59c47d"; q.beginPath(); q.arc(832, y + 50, 31, 0, 7); q.fill(); coche(q, 832, y + 50, 36, "#0c2a1e"); } else { q.strokeStyle = court ? "#e9b949" : "#4d7a64"; q.lineWidth = 7; q.beginPath(); q.arc(832, y + 50, 27, 0, court ? 4.4 : 7); q.stroke(); }
      q.textAlign = "left"; q.fillStyle = ok || court ? "#fff6dc" : "#8fb3a0"; q.font = `700 62px ${TITRE}`; q.fillText(t, 892, y + 55);
    });
    q.fillStyle = "#ffffff1c"; q.beginPath(); q.roundRect(84, 606, 560, 22, 11); q.fill();
    q.restore(); peinture.needsUpdate = true;
  }
  // La jauge et le curseur sont a part : la grande image n'est repeinte qu'aux coches.
  const echelle = EW / 1600, jauge = new THREE.Mesh(new THREE.PlaneGeometry(560 * echelle, 22 * echelle).translate(280 * echelle, 0, 0), new THREE.MeshBasicMaterial({ color: 0xe9b949, toneMapped: false }));
  jauge.position.set(E.x - EW / 2 + 84 * echelle, E.y + EH / 2 - 617 * echelle, E.z + 0.25); jauge.rotation.y = 0.18; g.add(jauge);
  const main = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: paint(96, 96, q => { q.lineJoin = "round"; q.lineWidth = 7; q.strokeStyle = "#0c1a14"; q.fillStyle = "#fff6dc"; q.beginPath(); for (const [x, y] of [[20, 10], [20, 74], [36, 60], [47, 84], [60, 78], [49, 55], [70, 53]]) q.lineTo(x, y); q.closePath(); q.stroke(); q.fill(); }) })); g.add(main);

  // ---- La tour vitree ----

  c.coule(g);
  const tour = new THREE.Group(), e = chantier(L); tour.position.set(1.95, T, -0.05); tour.rotation.y = -0.1;
  const W = 2.15, H = 2.3, P = 1.1, F = P / 2;
  for (const y of [0.1, H]) c.peint(bloc(W, 0.1, P, 0.035, 2), 0x1b2622, 0, y, 0);
  for (const x of [-W / 2 + 0.04, W / 2 - 0.04]) for (const z of [-F + 0.04, F - 0.04]) c.metal(bloc(0.07, H - 0.1, 0.07, 0.025), LAITON, x, H / 2 + 0.05, z); for (const x of [-0.8, 0.8]) c.mat(bloc(0.3, 0.06, P * 0.8, 0.02), NOIR, x, 0.03, 0);
  c.peint(boite(W - 0.06, H - 0.12, 0.04), 0x15211c, 0, H / 2 + 0.05, -F + 0.05);
  // Dedans : la carte mere, le refroidisseur, la memoire, la grosse carte graphique.
  c.peint(bloc(1.24, 1.3, 0.05, 0.02), 0x1f4a38, -0.36, 1.52, -F + 0.1); for (const [x, y, w, h] of [[-0.86, 1.98, 0.14, 0.32], [-0.62, 2.06, 0.3, 0.12], [-0.8, 1.2, 0.2, 0.2], [0.12, 1.26, 0.18, 0.3]]) c.metal(bloc(w, h, 0.1, 0.02), 0x55645c, x, y, -F + 0.15);
  c.peint(rond(0.24, 0.16, 30, 0.03).rotateX(PI / 2), 0x18221e, -0.42, 1.68, -F + 0.12); for (const y of [-0.05, 0.05]) c.mat(tige([[-0.24, 1.72 + y, -0.32], [0.05, 1.95 + y, -0.2], [0.3, 2.12 + y, -0.25], [0.62, 2.18, -0.3]], 0.03, 20), NOIR);
  for (let k = 0; k < 4; k++) c.peint(bloc(0.045, 0.52, 0.16, 0.012), 0x2a3a33, k * 0.075, 1.7, -F + 0.18);
  c.peint(bloc(1.3, 0.3, 0.5, 0.05, 2), 0x26322d, -0.34, 1.08, -0.18); c.metal(bloc(1.2, 0.05, 0.46, 0.02), LAITON, -0.34, 1.24, -0.18); c.peint(bloc(W - 0.16, 0.05, P - 0.16, 0.02), 0x24332c, 0, 0.84, -0.02);
  // Le logement de la piece qui manque.
  c.metal(galet(1.28, 0.6, 0.06, 0.1, 0.02), LAITON, -0.34, 0.47, F - 0.03); c.mat(galet(1.18, 0.5, 0.05, 0.08, 0.02), 0x090d0b, -0.34, 0.47, F - 0.01);
  // Les lumieres du poste sont a part : elles s'allument une a une. met(k) : 0 eteint, 1 allume.
  const braise = hex => { const m = new THREE.MeshBasicMaterial({ toneMapped: false }), t = new THREE.Color(hex); return { m, met: k => m.color.copy(t).multiplyScalar(0.05 + k * 1.05) }; };
  const feux = { ventilo: [0, 1, 2].map(() => braise(0xffc24a)), pompe: braise(0xffd27a), barrettes: braise(0x7ce0a0), carte: braise(0xffb070), logement: braise(0x8dffb0), clavier: braise(0xffc860), mur: braise(0xffb84a), etagere: braise(0xffc27a) };
  const met = (geo, m, x, y, z, chez = tour) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); chez.add(q); return q; };
  const ventilos = [0, 1, 2].map(k => {
    const y = 0.54 + k * 0.62, x = 0.72, r = new THREE.Group();
    c.peint(galet(0.6, 0.6, 0.12, 0.09, 0.02), 0x18221e, x, y, 0.12); met(tore(0.255, 0.02, 34, 8), feux.ventilo[k].m, x, y, 0.2);
    for (let j = 0; j < 7; j++) { const a = j / 7 * TAU; e.laque(bloc(0.09, 0.18, 0.015, 0.007), 0x53665d, Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0, 0, 0.45, a - PI / 2 + 0.35); } e.laque(rond(0.055, 0.04, 16).rotateX(PI / 2), CREME, 0, 0, -0.02); e.coule(r, false); r.position.set(x, y, 0.21); tour.add(r); return r;
  });
  c.coule(tour);
  met(tore(0.2, 0.018, 34, 8), feux.pompe.m, -0.42, 1.68, -F + 0.3); met(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: paint(96, 96, (q, w) => { q.fillStyle = "#ffe0a0"; larme(q, w / 2, w / 2, 38); }) }), -0.42, 1.67, -F + 0.29);
  for (let k = 0; k < 4; k++) met(boite(0.04, 0.06, 0.15), feux.barrettes.m, k * 0.075, 1.985, -F + 0.18);
  Object.assign(feux.carte.m, { transparent: true, map: paint(600, 102, (q, w, h) => { q.textAlign = "center"; q.textBaseline = "middle"; ecrit(q, "Joséphine 5000", w / 2, h / 2, 76, "#ffffff", w - 20, BELLE); }) }); met(new THREE.PlaneGeometry(1, 0.17), feux.carte.m, -0.34, 1.08, 0.075);
  met(galet(1.3, 0.62, 0.03, 0.11, 0.012), feux.logement.m, -0.34, 0.47, F - 0.035);
  const vitre = met(new THREE.PlaneGeometry(W - 0.12, H - 0.9), new THREE.MeshBasicMaterial({ ...ADD, map: paint(256, 256, (q, w) => { q.fillStyle = "#1a2a24"; q.fillRect(0, 0, w, w); q.fillStyle = "#ffffff16"; for (const [x, l] of [[20, 60], [100, 22]]) { q.beginPath(); q.moveTo(x + 90, 0); q.lineTo(x + 90 + l, 0); q.lineTo(x + l - 40, w); q.lineTo(x - 40, w); q.fill(); } }) }), 0, 1.57, F - 0.01); vitre.renderOrder = 3;
  g.add(tour);
  // Le chat, sur ce qui chauffe.
  const C = chat(o, c); C.root.scale.setScalar(1.05); C.root.position.set(2, T + H + 0.05, -0.05); C.root.rotation.y = 0.12; g.add(C.root);

  // La piece « .NET 6 ».
  const piece = new THREE.Group(); c.laque(galet(1.14, 0.46, 0.24, 0.08, 0.035), BLANC, 0, 0, 0); c.peint(galet(1.15, 0.47, 0.1, 0.085, 0.02), VERT, 0, 0, -0.05); for (let k = 0; k < 9; k++) c.metal(boite(0.05, 0.2, 0.05), OR, -0.36 + k * 0.09, 0, -0.13);
  c.colle(etiquette(".NET 6", 420, 160, 158, "#1c4635"), 0.96, 0.366, 0, 0, 0.123); c.coule(piece); g.add(piece);
  const trainee = halos([[0, 0, -0.1, 2.4, 1.5, 0x7a5a24]]); piece.add(trainee);

  // Sous les touches, autour du panneau et sous l'etagere : les bandeaux.
  met(new THREE.PlaneGeometry(2.1, 0.72).rotateX(-PI / 2 + 0.05), feux.clavier.m, -1.2, T + 0.124, 0.68, g);
  for (const y of [5.56, 1.14]) met(boite(6.36, 0.035, 0.03), feux.mur.m, -1.45, y, Z + 0.2, g); met(boite(3.3, 0.03, 0.03), feux.etagere.m, 5.5, 5.53, Z + 0.56, g);
  const nappe = halos([[-1.45, 5.3, Z + 0.22, 8.4, 2.6, 0x6a430f], [-1.45, 1.5, Z + 0.22, 8.4, 2.4, 0x5a380c], [E.x, E.y, Z + 0.24, 7.4, 5, 0x5a4a18]]), lueurTour = halos([[1.95, T + 1.2, 0.75, 4.2, 4, 0x3a280c]]); g.add(nappe, lueurTour, halos([[-2.85, T + 1.2, 0.2, 1.5, 1.5, 0x5a3a12]]));
  // Le neon de la maison.
  const NEON = "Rien de louche ici", neon = met(new THREE.PlaneGeometry(3.7, 0.72), new THREE.MeshBasicMaterial({ ...ADD, map: paint(1180, 230, (q, w, h) => { q.textAlign = "center"; q.textBaseline = "middle"; q.lineJoin = "round"; q.font = `400 128px ${BELLE}`; for (const [f, l, t] of [[34, 13, "#ff7a3c70"], [16, 8, "#ff9a4e"], [0, 4, "#fff0d0"]]) { q.shadowBlur = f; q.shadowColor = "#ff6a24"; q.lineWidth = l; q.strokeStyle = t; q.strokeText(NEON, w / 2, h / 2, w - 60); } }) }), -1.05, 4.75, Z + 0.24, g);
  c.coule(g);
  g.add(ombres([[0, 0.1, 9, 3.6], [2.2, 0.2, 2.4, 2.2], [-5.3, -3.4, 1.7, 1.5], [7.6, -4.5, 4.4, 1.8]].map(q => [...q, 0.05])));
  const fume = vapeur(-3.2, T + 0.3, 0.76, 1.1); g.add(fume);

  const DEPOT = V(1.95 - 0.34 * Math.cos(0.1) - 0.05, T + 0.47, 0.6), DUREE = 6;
  return {
    root: g, duree: DUREE,
    joue(t, avant, clock) {
      // Le curseur vient cliquer, puis la liste se coche.
      const va = seg(t, 0.15, 0.62), clic = t < 0.75 ? 0 : t < 0.95 ? 1 : 2, faits = [1.25, 1.65, 2.05, 2.5, 3.75].filter(x => t > x).length, part = seg(t, 1.2, 2); dessine(clic, faits);
      main.position.set(mix(E.x + 0.5, E.x - 1.02, va) - part * 0.4, mix(E.y - 0.3, E.y - 0.36, va) - part * 0.32, E.z + 0.24); main.scale.setScalar(clic === 1 ? 0.85 : 1);
      jauge.scale.x = Math.max(0.001, seg(t, 0.95, 2.6) * 0.8 + seg(t, 3.3, 3.8) * 0.2); jauge.material.color.set(faits > 4 ? 0x59c47d : 0xe9b949);
      // La piece arrive, vise le logement, puis s'enclenche.
      const vol = seg(t, 1.5, 2.75), visse = seg(t, 2.8, 3.05), on = t > 3.02 ? 1 : 0; trainee.material.opacity = 1 - on;
      const choc = on ? Math.exp(-(t - 3.02) * 9) * Math.sin((t - 3.02) * 40) : 0; if (avant < 3.02 && on && t < 3.4) boom(0.35, 70, 0.5);
      piece.position.set(mix(4.9, DEPOT.x, vol) + Math.sin(vol * PI) * 0.7, mix(5.4, DEPOT.y, vol) + Math.sin(clock * 2) * 0.03 * (1 - vol), mix(mix(3.4, 1.25, vol), DEPOT.z - 0.02, visse * visse)); piece.rotation.set((1 - vol) * 0.7, -0.1 + (1 - vol) * 3.6, (1 - vol) * -0.4 + Math.sin(clock * 2.4) * 0.02 * (1 - visse)); piece.scale.setScalar(mix(1.35, 1, vol));
      L.place(7, piece.position.x, piece.position.y, piece.position.z + 0.5); L.force(7, vol * 4 * (1 - on * 0.6));
      tour.position.y = T + Math.abs(choc) * 0.035; tour.rotation.z = choc * 0.012;
      // Le reveil : du logement vers les ventilateurs, puis tout le poste.
      const k = (d, l = 0.35) => seg(t, 3.05 + d, 3.05 + d + l), souffle = 0.94 + 0.06 * Math.sin(clock * 1.7), mur = k(0.85, 0.5) * souffle, corps = k(0.2, 0.7);
      feux.logement.met(k(0, 0.15)); feux.ventilo.forEach((m, j) => m.met(k(0.15 + j * 0.16) * (0.88 + 0.12 * Math.sin(clock * 1.4 - j)))); feux.pompe.met(k(0.35)); feux.barrettes.met(k(0.45) * (0.85 + 0.15 * Math.sin(clock * 2.1))); feux.carte.met(0.12 + k(0.55) * 0.88); feux.clavier.met(k(0.7) * 0.85 * souffle); feux.mur.met(mur); feux.etagere.met(k(1.05));
      nappe.material.opacity = mur; lueurTour.material.opacity = corps; L.force(2, mur * 32); L.force(3, corps * 10 + Math.max(0, choc) * 14); L.force(1, 3 + k(0.7) * 4);
      const vite = Math.max(0, t - 3.15), tours = vite < 1.5 ? vite * vite * 3 : 6.75 + (vite - 1.5) * 9; ventilos.forEach((v, j) => { v.rotation.z = -tours * (1 + j * 0.07) - j; });
      const c0 = t - 4.05, vacille = c0 < 0 ? 0 : c0 < 0.5 ? (Math.sin(c0 * 60) + Math.sin(c0 * 37) > 0 ? 0.9 : 0.15) : 1; neon.material.color.setScalar(vacille * souffle);
      C.vit(clock, seg(t, 3.15, 3.5) * (1 - seg(t, 8, 9.5)) + seg(Math.sin(clock * 0.24), 0.9, 0.97) * seg(t, 10, 11));
      fume.userData.avance(clock);
    }
  };
}
