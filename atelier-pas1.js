// Etape 1, ouvrir l'installateur : un drone livre la caisse, elle s'ouvre toute seule, et quelqu'un etait deja dedans.
import * as THREE from "three";
import { FOND, PI, TAU, V, OR, LAITON, ACIER, GRIS, SOMBRE, NOIR, BOIS, BOIS2, ROUGE, ROUGE2, CREME, BLANC, VERT, VERT2, KRAFT, BLEU, TITRE, BELLE, mix, clamp, seg, ressort } from "./decors.js";
import { FENETRE, sapin } from "./atelier-coque.js";
import { raton } from "./atelier-betes.js";

// Les lampes de l'etape : [x, y, z, portee, couleur, force, direction, ouverture].
export const LUMIERE = { k: [1, 0.8], l: [[0.6, 5.8, 3.4, 11, 0xffe4cc, 13], [3.9, 2.15, -3.7, 3.6, 0xffc070, 14], [0.2, 3.4, -3.4, 6, 0xff9a48, 20], [0, 1.8, 0.2, 4.4, 0xffc25a, 0], [1.6, 6.8, -3.4, 7, 0xffb870, 8], [-7.5, 4.6, 0.6, 13, 0x6aaee4, 15], [2.4, 4.3, 0.9, 3.4, 0xffe0a0, 5], [-7.3, 5.3, -1.6, 6, 0xffd0a0, 9]] };

export function pas1(o, L) {
  const { kit: { paint, flat, boom }, leger, alea, vignette, ecrit, etiquette, affiche, larme, coche, boite, bille, tube, tore, tourne, bloc, galet, rond, tige, feuilleGeo, suspension, chantier, halos, ombres, vapeur, ADD } = o;
  const g = new THREE.Group(), c = chantier(L), dehors = chantier(L), Z = FOND;

  // ---- Le decor ----

  { // La grande fenetre d'acier, son rebord et ce qui pousse dessus.
    const [x0, y0, x1, y1] = FENETRE, l = x1 - x0, h = y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (const [w, e, x, y] of [[l + 0.36, 0.2, mx, y0 - 0.02], [l + 0.36, 0.2, mx, y1], [0.2, h, x0, my], [0.2, h, x1, my]]) c.peint(bloc(w, e, 0.5, 0.03), SOMBRE, x, y, Z - 0.06);
    for (let k = 1; k < 5; k++) c.peint(boite(0.07, h, 0.1), SOMBRE, x0 + l * k / 5, my, Z - 0.05);
    for (let k = 1; k < 4; k++) c.peint(boite(l, k === 2 ? 0.12 : 0.06, 0.1), SOMBRE, mx, y0 + h * k / 4, Z - 0.05);
    c.peint(bloc(l + 0.5, 0.12, 0.62, 0.03), CREME, mx, y0 - 0.14, Z + 0.24);
    const Y = y0 - 0.08, F = Z + 0.3;
    c.peint(rond(0.17, 0.26, 18), 0xb5603a, -2.5, Y, F); c.feuille(bille(0.17, 12).scale(1, 1.5, 1), 0x4f8a4a, -2.5, Y + 0.42, F); for (const [x, y, a] of [[-0.17, 0.46, 0.7], [0.18, 0.56, -0.7]]) c.feuille(bille(0.075, 10).scale(1, 1.8, 1), 0x5f9a52, -2.5 + x, Y + y, F, 0, 0, a); c.lueur(bille(0.045, 8), 0xf0704a, -2.5, Y + 0.7, F); // un cactus, en fleur
    c.laque(rond(0.13, 0.2, 18), CREME, -1.95, Y, F); for (let k = 0; k < 9; k++) c.feuille(feuilleGeo(0.36, 0.09, 1.1, 4), k % 2 ? 0x4f8a4a : 0x3a7440, -1.95, Y + 0.18, F, 0, k * 0.7, 0);
    c.metal(rond(0.09, 0.22, 16), LAITON, 2.35, Y, F); c.metal(tige([[2.35, Y + 0.12, F], [2.52, Y + 0.2, F], [2.6, Y + 0.3, F]], 0.02), LAITON); c.metal(tore(0.08, 0.016, 14, 6), LAITON, 2.24, Y + 0.13, F); // l'arrosoir
  }
  // Dehors, des sapins a contre-jour ; leur ombre n'entre pas, le soleil doit toucher la caisse.
  for (const [x, z, s] of [[-7, -15, 1.25], [-3.6, -13, 0.95], [-1.4, -17, 1.2], [3.4, -14, 1.05], [5.8, -18, 1.5], [9, -15, 1.2]]) sapin(dehors, tube, x, z, s, 0x2f5a3c, x); dehors.coule(g, false);

  { // A droite, le comptoir de reception : on verifie avant d'ouvrir.
    const X = 4.35, Q = -4.05;
    c.bois(bloc(2.9, 0.13, 1.2, 0.03), BOIS, X, 1.42, Q); c.peint(bloc(2.6, 1.2, 0.95, 0.04), VERT, X, 0.72, Q); c.peint(boite(2.5, 0.1, 0.9), NOIR, X, 0.06, Q);
    for (let k = 0; k < 3; k++) { c.peint(bloc(0.78, 1.02, 0.05, 0.025), 0x3a7c5c, X - 0.85 + k * 0.85, 0.72, Q + 0.49); c.metal(bloc(0.26, 0.035, 0.05, 0.015), LAITON, X - 0.85 + k * 0.85, 1.1, Q + 0.53); }
    const T = 1.485;
    c.metal(rond(0.17, 0.04, 20, 0.015), LAITON, X - 1.1, T, Q - 0.1); c.metal(tige([[X - 1.1, T, Q - 0.1], [X - 1.18, T + 0.42, Q - 0.1], [X - 0.94, T + 0.72, Q + 0.02]], 0.02), LAITON); c.peint(tourne([[0.2, -0.12], [0.17, -0.02], [0.07, 0.07], [0.03, 0.1]], 22), ROUGE, X - 0.88, T + 0.7, Q + 0.05, 0.35, 0, -0.5); c.lueur(bille(0.075, 12), 0xffe2a8, X - 0.87, T + 0.63, Q + 0.08);
    c.laque(tourne([[0, 0], [0.12, 0], [0.13, 0.02], [0.14, 0.28], [0.125, 0.28], [0.115, 0.05], [0, 0.04]], 22), ROUGE, X - 0.3, T, Q + 0.32); c.laque(tore(0.085, 0.024, 16, 7, PI), ROUGE, X - 0.44, T + 0.15, Q + 0.32, 0, 0, PI / 2); c.mat(tube(0.122, 0.122, 0.01, 18), 0x2c170c, X - 0.3, T + 0.24, Q + 0.32);
    c.carton(bloc(0.8, 0.5, 0.62, 0.02), KRAFT, X + 0.62, T + 0.25, Q - 0.1, 0, 0.18); c.carton(bloc(0.5, 0.32, 0.44, 0.02), 0xa87f4c, X + 0.56, T + 0.66, Q - 0.1, 0, -0.24); c.peint(boite(0.1, 0.33, 0.445), ROUGE2, X + 0.56, T + 0.66, Q - 0.1, 0, -0.24);
    c.mat(bloc(0.44, 0.03, 0.58, 0.01), 0x7a4a26, X + 0.12, T + 0.02, Q + 0.32, 0, 0.12); c.mat(boite(0.38, 0.01, 0.48), BLANC, X + 0.12, T + 0.045, Q + 0.33, 0, 0.12); c.metal(bloc(0.16, 0.03, 0.06, 0.01), ACIER, X + 0.09, T + 0.055, Q + 0.08, 0, 0.12);
    c.colle(affiche("#f0dcae", null, (q, w, h) => { q.fillStyle = "#c22c1e"; q.fillRect(0, 0, w, 104); ecrit(q, "ON VÉRIFIE", w / 2, 54, 66, "#fff6dc", w - 30); q.strokeStyle = "#1c4635"; q.lineWidth = 20; q.beginPath(); q.arc(w / 2 - 12, 196, 58, 0, 7); q.moveTo(w / 2 + 32, 240); q.lineTo(w / 2 + 78, 286); q.stroke(); coche(q, w / 2 - 12, 196, 62, "#2f6b4f"); ecrit(q, "PUIS ON OUVRE", w / 2, 346, 50, "#1c4635", w - 30); }), 1.02, 1.36, X - 0.72, 3.72, Z + 0.05, 0, 0, -0.02);
    c.colle(affiche("#1c4635", "#e9b949", (q, w) => { q.fillStyle = "#f0dcae"; q.fillRect(62, 62, w - 124, 170); q.fillStyle = "#d9b08a"; q.beginPath(); q.roundRect(110, 104, 80, 96, 36); q.fill(); q.fillStyle = "#4d5a33"; q.beginPath(); q.ellipse(150, 112, 56, 24, -0.14, 0, 7); q.fill(); q.fillRect(84, 200, 132, 32); q.fillStyle = "#14231b"; q.fillRect(118, 134, 64, 15); q.fillStyle = "#f4f0e6"; q.beginPath(); q.ellipse(150, 170, 34, 9, 0, 0, 7); q.fill(); ecrit(q, "EMPLOYÉ DU MOIS", w / 2, 274, 38, "#e9b949", w - 50); ecrit(q, "Bob", w / 2, 334, 68, "#fff6dc", 200, BELLE); }), 0.86, 1.14, X + 0.42, 3.62, Z + 0.05, 0, 0, 0.025);
    c.peint(bloc(3, 0.09, 0.36, 0.02), SOMBRE, X, 4.92, Z + 0.2); [[-1.1, 0.5, KRAFT], [-0.45, 0.36, ROUGE2], [0.1, 0.44, 0xa87f4c], [0.75, 0.55, KRAFT]].forEach(([x, h, k]) => c.carton(bloc(0.52, h, 0.34, 0.02), k, X + x, 4.96 + h / 2, Z + 0.21, 0, x * 0.08));
  }
  { // Un grand caoutchouc devant la fenetre : ses feuilles prennent le soleil.
    const X = 3.35, Q = -2.9;
    c.laque(tourne([[0, 0], [0.3, 0], [0.34, 0.04], [0.42, 0.62], [0.4, 0.66], [0.35, 0.6], [0, 0.56]], 26), CREME, X, 0, Q); c.mat(tube(0.35, 0.35, 0.02, 20), 0x2c1c10, X, 0.58, Q); c.peint(tore(0.385, 0.028, 26, 6), VERT, X, 0.36, Q, PI / 2);
    for (const [a, h] of [[0.4, 2.1], [2.4, 1.7], [4.5, 1.9]]) c.mat(tige([[X, 0.55, Q], [X + Math.cos(a) * 0.08, h * 0.6, Q + Math.sin(a) * 0.08], [X + Math.cos(a) * 0.22, h + 0.3, Q + Math.sin(a) * 0.2]], 0.026), 0x5a4a2c);
    for (let k = 0; k < (leger ? 16 : 26); k++) { const a = k * 2.399, h = 0.95 + k * 0.058; c.feuille(feuilleGeo(0.78 - k * 0.008, 0.36, 0.9, 5), k % 3 ? 0x2f6b3c : 0x46854a, X + Math.cos(a) * 0.08, h * 0.98, Q + Math.sin(a) * 0.08, 0.95 - k * 0.018, -a, 0, 1); }
  }
  { // A gauche, dans la penombre : le rayonnage et des colis.
    for (const x of [-9.4, -7.3, -5.2]) for (const z of [Z + 0.35, Z + 1.35]) c.peint(boite(0.09, 5.2, 0.09), VERT, x, 2.6, z);
    [0.35, 1.7, 3.05, 4.4].forEach((y, j) => { c.bois(bloc(4.4, 0.08, 1.15, 0.02), BOIS, -7.3, y, Z + 0.85); for (let k = 0; k < 5; k++) if ((k + j) % 4) { const w = alea(0.55, 0.78), h = alea(0.4, 0.95); c.carton(bloc(w, h, 0.8, 0.02), [KRAFT, 0xa87f4c, 0xc9a06c][(k + j) % 3], -9 + k * 0.86, y + 0.04 + h / 2, Z + 0.85); if (k % 2) c.mat(boite(0.26, 0.16, 0.01), BLANC, -9.08 + k * 0.86, y + 0.04 + h * 0.6, Z + 1.256); } else c.peint(rond(0.26, 0.62, 18), [ROUGE2, BLEU, VERT][j % 3], -9 + k * 0.86, y + 0.04, Z + 0.85); });
    for (const [x, y, z, s, a] of [[-3.5, 0, -2.3, 1, 0.2], [-3.42, 0.8, -2.34, 0.72, -0.15], [-4.3, 0, -1.3, 0.7, 0.5]]) { c.repere(x, y, z, a, s, () => { c.carton(bloc(1, 0.8, 0.9, 0.02), s < 0.9 ? 0xa87f4c : KRAFT, 0, 0.4, 0); c.peint(boite(0.12, 0.806, 0.906), 0xd8b98a, 0, 0.4, 0); c.mat(boite(0.34, 0.2, 0.01), BLANC, -0.26, 0.5, 0.452); }); }
  }
  suspension(c, -7.3, 5.75, -1.7, VERT); suspension(c, -3.6, 5.6, -1.6, ROUGE);
  // Au sol, la piste des livraisons.
  c.colle(vignette(640, 640, (q, w) => {
    q.translate(w / 2, w / 2); q.strokeStyle = "#e9b949"; q.lineWidth = 16; q.beginPath(); q.arc(0, 0, 300, 0, 7); q.stroke(); q.lineWidth = 5; q.beginPath(); q.arc(0, 0, 212, 0, 7); q.stroke();
    q.font = `700 62px ${TITRE}`; q.fillStyle = "#e9b949"; const t = "LIVRAISONS  •  DOUCEMENT  •  "; for (let k = 0; k < t.length; k++) { q.save(); q.rotate((19 - k) / t.length * TAU); q.fillText(t[k], 0, 254); q.restore(); }
    q.globalCompositeOperation = "destination-out"; for (let k = 0; k < 900; k++) { q.fillStyle = `rgba(0,0,0,${alea(0.1, 0.6)})`; q.beginPath(); q.arc(alea(-320, 320), alea(-320, 320), alea(1, 5), 0, 7); q.fill(); }
  }), 5.6, 5.6, 0, 0.008, 0.25, -PI / 2, 0, -0.1);
  // Le chariot qui attend la caisse.
  const Y = 0.46;
  c.coule(g);
  const chariot = new THREE.Group(); chariot.position.z = 0.2;
  c.peint(bloc(2.9, 0.14, 2.1, 0.05, 2), VERT, 0, Y - 0.07, 0); c.tissu(boite(2.6, 0.02, 1.8), 0x3a4a42, 0, Y, 0); for (const x of [-1.15, 1.15]) for (const z of [-0.75, 0.75]) { c.mat(rond(0.15, 0.12, 20).rotateZ(PI / 2), NOIR, x + 0.06, 0.15, z); c.metal(rond(0.07, 0.14, 14).rotateZ(PI / 2), ACIER, x + 0.07, 0.15, z); c.metal(boite(0.2, 0.14, 0.16), GRIS, x, 0.27, z); }
  c.metal(tige([[1.42, 0.4, -0.85], [1.55, 1.2, -0.85], [1.62, 1.5, -0.7], [1.62, 1.5, 0.7], [1.55, 1.2, 0.85], [1.42, 0.4, 0.85]], 0.035, 40), ACIER); c.peint(tige([[1.625, 1.5, -0.5], [1.625, 1.5, 0.5]], 0.055, 4), ROUGE);
  c.coule(chariot); g.add(chariot);

  // ---- La caisse ----

  const W = 2.3, H = 1.55, P = 1.6, E = 0.05, caisse = new THREE.Group(), volets = [];
  {
    for (const s of [-1, 1]) { c.carton(boite(W, H, E), KRAFT, 0, H / 2, s * (P / 2 - E / 2)); c.carton(boite(E, H, P - E * 2), 0xb48650, s * (W / 2 - E / 2), H / 2, 0); }
    c.carton(boite(W, E, P), 0x7a5630, 0, E / 2, 0);
    const encre = "#4a2c14";
    c.colle(vignette(760, 420, (q, w) => { ecrit(q, "Installateur", w / 2, 118, 138, encre, w - 30, BELLE); q.strokeStyle = q.fillStyle = encre; q.lineWidth = 7; q.beginPath(); q.moveTo(90, 206); q.lineTo(w - 90, 206); q.stroke(); ecrit(q, "ÉDITION SOLO", w / 2 - 110, 262, 66, encre, 420); ecrit(q, "FRAGILE, COMME GASTON", w / 2 - 110, 336, 44, encre, 440); for (const x of [560, 650]) { q.beginPath(); q.moveTo(x, 362); q.lineTo(x, 270); q.moveTo(x - 30, 300); q.lineTo(x, 262); q.lineTo(x + 30, 300); q.stroke(); } q.fillRect(526, 374, 160, 8); }), 1.96, 1.083, 0, H * 0.41, P / 2 + 0.004);
    c.peint(boite(0.2, 0.3, 0.008), ROUGE, 0, H - 0.15, P / 2 + 0.004);
    c.coule(caisse);
    for (let k = 0; k < 4; k++) { // quatre volets : devant et derriere d'abord fermes par-dessus les cotes
      const large = k % 2 ? P : W, tour = new THREE.Group(), v = new THREE.Group(), pr = (k % 2 ? W : P) / 2; tour.rotation.y = k * PI / 2; v.position.set(0, H + (k % 2 ? 0 : 0.045), pr);
      c.carton(boite(large - 0.02, 0.035, P / 2 - 0.01), k % 2 ? 0xb48650 : 0xc79a64, 0, 0.018, -P / 4); if (!(k % 2)) c.peint(boite(0.2, 0.008, P / 2 - 0.01), ROUGE, 0, 0.04, -P / 4);
      c.coule(v); tour.add(v); caisse.add(tour); volets.push(v);
    }
  }
  // Le sceau de cire qui saute.
  const sceau = new THREE.Group();
  c.laque(tourne([[0, 0], [0.24, 0], [0.27, 0.03], [0.26, 0.07], [0.2, 0.085], [0.18, 0.06], [0, 0.06]], 26), ROUGE2, 0, 0, 0, PI / 2); c.colle(vignette(128, 128, (q, w) => { q.fillStyle = "#f0b8a0"; larme(q, w / 2, w / 2 - 4, 44); }), 0.26, 0.26, 0, 0, 0.066);
  c.coule(sceau); caisse.add(sceau);
  // La lumiere qui en sort.
  const jet = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.2), new THREE.MeshBasicMaterial({ ...ADD, map: paint(128, 128, (q, w, h) => { for (let y = 0; y < h; y++) { const k = 1 - y / h, l = mix(0.3, 0.5, k) * w, d = q.createLinearGradient(w / 2 - l, 0, w / 2 + l, 0), f = 0.42 * (1 - k) ** 1.7; for (const [t, a] of [[0, 0], [0.3, 0.5], [0.5, 1], [0.7, 0.5], [1, 0]]) d.addColorStop(t, `rgba(255,206,120,${(a * f).toFixed(3)})`); q.fillStyle = d; q.fillRect(0, y, w, 1); } }) }));
  jet.position.set(0, H + 1.5, 0); caisse.add(jet);
  g.add(caisse);

  // Celui qui etait dedans, avec son ecriteau.
  const R = raton(o, c); R.root.scale.setScalar(1.2); g.add(R.root);
  c.bois(tube(0.022, 0.022, 0.75, 8), BOIS, 0, 0.2, 0); c.laque(rond(0.27, 0.05, 30, 0.02).rotateX(PI / 2), BLANC, 0, 0.72, -0.025); c.laque(rond(0.225, 0.02, 30, 0.01).rotateX(PI / 2), 0x3a9a5c, 0, 0.72, 0.03); c.colle(vignette(128, 128, (q, w) => coche(q, w / 2, w / 2, 70, "#fff6dc")), 0.36, 0.36, 0, 0.72, 0.054);
  const ecriteau = c.coule(); ecriteau.position.set(0.03, -0.3, 0.24); ecriteau.rotation.x = 2.2; R.bras[1].add(ecriteau);
  // Les frisures de papier.
  const FRISE = leger ? 16 : 30, frises = new THREE.InstancedMesh(new THREE.TorusGeometry(0.1, 0.018, 4, 9, 4), c.matiere("mat"), FRISE), d = new THREE.Object3D(), vol = Array.from({ length: FRISE }, () => [alea(-1.5, 1.5), alea(3.2, 5.8), alea(-0.6, 2.2), alea(0, 6), alea(3, 9)]), teinte = new THREE.Color();
  frises.geometry.setAttribute("color", new THREE.Float32BufferAttribute(Array(frises.geometry.attributes.position.count * 3).fill(1), 3)); vol.forEach((_, k) => frises.setColorAt(k, teinte.set([0xe9cf98, 0xc22c1e, 0xf6e8c6, 0x9cc79a][k % 4]))); frises.frustumCulled = false; frises.castShadow = true; g.add(frises);

  // ---- Le drone ----

  const drone = new THREE.Group(), helices = [], pales = new THREE.MeshBasicMaterial({ color: 0xcfe0d6, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide });
  c.laque(bloc(1.05, 0.3, 0.72, 0.14, 3), BLANC, 0, 0, 0); c.laque(bloc(0.7, 0.16, 0.5, 0.075, 3), VERT, 0, 0.17, -0.02); c.peint(bloc(0.86, 0.09, 0.56, 0.04, 2), SOMBRE, 0, -0.17, 0); c.laque(boite(1.056, 0.05, 0.5), ROUGE, 0, 0.0, 0);
  c.laque(bille(0.13, 18), NOIR, 0, -0.04, 0.38); c.metal(tore(0.1, 0.018, 24, 8), LAITON, 0, -0.04, 0.46); c.lueur(bille(0.045, 10), 0xffd27a, 0, -0.04, 0.49);
  c.colle(vignette(300, 90, (q, w, h) => ecrit(q, "LIVRAISON DISCRÈTE", w / 2, h / 2, 44, "#1c4635", w - 14)), 0.62, 0.186, 0, 0.075, 0.363);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    c.peint(tige([[x * 0.42, 0.02, z * 0.24], [x * 0.75, 0.1, z * 0.46], [x * 0.98, 0.08, z * 0.62]], 0.05, 10, 8), SOMBRE); c.metal(rond(0.09, 0.2, 16), ACIER, x * 0.98, 0.02, z * 0.62); c.peint(tore(0.5, 0.032, 34, 8), z > 0 ? BLANC : CREME, x * 0.98, 0.18, z * 0.62, PI / 2); for (let k = 0; k < 3; k++) c.peint(boite(0.5, 0.018, 0.03), SOMBRE, x * 0.98 + Math.cos(k * TAU / 3) * 0.25, 0.17, z * 0.62 + Math.sin(k * TAU / 3) * 0.25, 0, -k * TAU / 3);
    c.lueur(bille(0.035, 8), x < 0 ? 0xff5a3c : 0x6dffa0, x * 0.98, 0.03, z * 0.62 + 0.1);
    const h = new THREE.Group(); h.position.set(x * 0.98, 0.25, z * 0.62); const f = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), pales); f.rotation.x = -PI / 2; h.add(f); for (const a of [0, PI]) { const p = new THREE.Mesh(boite(0.42, 0.012, 0.07).translate(0.22, 0, 0), c.matiere("laque")); p.geometry.setAttribute("color", new THREE.Float32BufferAttribute(Array(72).fill(0.12), 3)); p.rotation.y = a; h.add(p); } helices.push(h); drone.add(h);
  }
  c.coule(drone);
  // Les pinces et les cables.
  const pinces = new THREE.Group(); for (const x of [-1, 1]) { c.metal(tube(0.014, 0.014, 0.82, 6), ACIER, x * 0.5, -0.6, 0, 0, 0, x * 0.38); c.peint(bloc(0.16, 0.22, 0.3, 0.04), ROUGE, x * 0.66, -1.02, 0); }
  c.coule(pinces); drone.add(pinces);
  g.add(drone);

  // ---- La lumiere du soir et le reste ----

  const D = V(-5, -12.5, 18).normalize(), rais = [];
  for (let k = 0; k < 5; k++) { const [x0, y0, x1, y1] = FENETRE, x = x0 + (x1 - x0) * (k + 0.5) / 5, G = new THREE.BufferGeometry(), a = [x, y0 + 0.2, Z], b = [x, y1 - 0.2, Z], l = 9; G.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, a[0] + D.x * l, a[1] + D.y * l, a[2] + D.z * l, b[0] + D.x * l, b[1] + D.y * l, b[2] + D.z * l], 3)); G.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2)); G.setIndex([0, 2, 1, 1, 2, 3]); rais.push(G); }
  const rai = new THREE.MeshBasicMaterial({ ...ADD, side: THREE.DoubleSide, map: paint(128, 64, (q, w, h) => { const i = q.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y * w + x) * 4, v = Math.sin(y / h * PI) ** 0.6 * (1 - x / w) ** 1.4; i.data.set([255, 196, 118, 46 * v], p); } q.putImageData(i, 0, 0); }) });
  const lueurs = new THREE.Group(); rais.forEach(G => lueurs.add(new THREE.Mesh(G, rai)));
  g.add(lueurs, halos([[-0.1, 4.4, Z + 0.1, 11, 8, 0x4a2a0c], [3.48, 2.2, -3.9, 1.6, 1.5, 0x5a3a12]]), ombres([[0, 0.2, 4, 3.2], [4.35, -4, 3.6, 2], [3.35, -2.9, 1.6, 1.3], [-3.7, -2, 2.8, 2.4], [-7.3, -4.3, 5.4, 2]]));
  const fume = vapeur(4.05, 1.76, -3.72); g.add(fume);

  const DUREE = 6;
  return {
    root: g, duree: DUREE, place: { frankie: [2.75, 0, 0.1, -0.7] },
    joue(t, avant, clock) {
      const arrive = seg(t, 0, 1.9), pose = t > 1.9, choc = pose ? Math.exp(-(t - 1.9) * 6) * Math.sin((t - 1.9) * 22) : 0;
      if (avant < 1.9 && pose && t < 2.2) boom(0.3, 48, 0.6);
      // Le drone descend, lache la caisse, puis se range en vol pres de la fenetre.
      const part = seg(t, 2.25, 3.7), sx = mix(3.6, 0, arrive), sy = mix(8, Y, arrive) + Math.sin(arrive * PI) * 0.3;
      const flotte = Math.sin(clock * 1.1) * 0.09, lent = Math.sin(clock * 0.47) * 0.2;
      drone.position.set(mix(sx, 2.05 + lent, part), mix(sy + H + 1.16, 4.75 + flotte, part) + seg(t, 1.95, 2.3) * 0.12 * (1 - part), mix(0.2, 0.3, part) + part * Math.sin(clock * 0.33) * 0.14);
      const incline = (1 - arrive) * 0.16 * Math.min(1, arrive * 6 + 0.4) - Math.sin(part * PI) * 0.26;
      drone.rotation.set(Math.sin(clock * 0.9) * 0.03 + part * 0.08, part * -0.35 + Math.sin(clock * 0.29) * 0.12 * part, incline + Math.sin(clock * 1.3) * 0.03);
      helices.forEach((h, k) => { h.rotation.y = clock * (31 + k) * (k % 2 ? 1 : -1); });
      const lache = seg(t, 1.95, 2.25); pinces.children.forEach(m => { m.scale.set(1 + lache * 0.3 * (1 - part), mix(1, 0.32, part), 1); });
      caisse.position.set(sx, sy - (pose ? choc * 0.05 : 0), 0.2); caisse.rotation.z = (1 - arrive) * Math.sin(t * 3.4) * 0.09; caisse.rotation.y = (1 - arrive) * 0.7; caisse.scale.set(1 + choc * 0.03, 1 - choc * 0.05, 1 + choc * 0.03);
      chariot.position.y = -Math.max(0, choc) * 0.06;
      // Le sceau saute, les volets s'ouvrent l'un apres l'autre.
      const saut = Math.max(0, t - 2.55), tombe = Math.min(saut, 0.86); sceau.position.set(tombe * 1.5, H - 0.2 + tombe * 2.2 - tombe * tombe * 4.1, P / 2 + 0.01 + tombe * 1.15); sceau.rotation.set(-tombe * 1.826, Math.sin(tombe / 0.86 * PI) * 1.2, tombe * 5); sceau.position.y = Math.max(sceau.position.y, -Y + 0.03);
      volets.forEach((v, k) => { const s = ressort(t - [2.7, 3.02, 2.84, 3.1][k], 7.5, 4.2); v.rotation.x = s * (k === 0 ? 3.42 : 3.9) + (t > 3.6 ? Math.sin(clock * 1.4 + k * 2) * 0.012 : 0); });
      const ouvre = seg(t, 2.8, 3.5), feu = ouvre * (1 + 0.8 * Math.exp(-Math.max(0, t - 3.1) * 2.4)) * (0.94 + 0.06 * Math.sin(clock * 5)); jet.material.opacity = Math.min(1, feu); L.force(3, feu * 15);
      // Le raton sort la tete, regarde, puis leve son ecriteau.
      const sort = ressort(t - 3.25, 6.5, 4.6), haut = seg(t, 4.2, 4.65);
      R.root.visible = t > 2.7; R.root.position.set(sx, Y + mix(-0.6, 0.86, sort), 0.16); R.vit(clock, (1 - Math.min(1, sort)) * 0.4 - Math.max(0, sort - 1) * 1.4, undefined, 0); R.bras[1].rotation.x = -haut * (2.5 + Math.sin(clock * 1.9) * 0.1) - 0.1; R.bras[1].rotation.z = haut * 0.35 + Math.sin(clock * 2.2) * 0.05 * haut; R.bras[0].rotation.x = -0.6; ecriteau.visible = haut > 0.01; ecriteau.scale.setScalar(Math.max(0.01, haut));
      vol.forEach(([x, y, z, r, v], k) => { const s = clamp(t - 2.95 - k * 0.012, 0, 9), h = Y + H - 0.3 + y * s - 5.4 * s * s, bas = 0.03, f = (y + Math.sqrt(y * y + 21.6 * (Y + H - 0.33))) / 10.8, q = Math.min(s, f); d.position.set(x * q * 1.2, Math.max(bas, s < f ? h : bas), 0.2 + z * q * 0.9); d.rotation.set(s < f ? r + s * v : PI / 2, s < f ? s * v * 0.6 : r, r); d.scale.setScalar(t > 2.9 ? 1 : 0.001); d.updateMatrix(); frises.setMatrixAt(k, d.matrix); }); if (t < DUREE + 1) frises.instanceMatrix.needsUpdate = true;
      fume.userData.avance(clock);
    }
  };
}
