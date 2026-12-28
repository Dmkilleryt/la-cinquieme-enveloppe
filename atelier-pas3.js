// Etape 3, lancer le jeu : les fichiers sont au casier, le raton saute sur LANCER et la grande porte s'ouvre sur Hyland Point.
// Il faut deux departs, d'ou les deux ampoules. Et la fenetre noire reste ouverte, comme demande.
import * as THREE from "three";
import { FOND, PI, TAU, V, OR, LAITON, ACIER, GRIS, SOMBRE, NOIR, BOIS, BOIS2, ROUGE, ROUGE2, CREME, BLANC, VERT, VERT2, KRAFT, BLEU, TITRE, BELLE, mix, clamp, seg } from "./decors.js";
import { NOIRE, PORTE, sapin } from "./atelier-coque.js";
import { raton } from "./atelier-betes.js";

export const LUMIERE = { k: [1, 0.8], l: [[-1.2, 6, 4, 13, 0xffe6d0, 11], [-3.2, 5.3, -2.4, 6.5, 0xffcf98, 17], [3.4, 2.4, -3.6, 9, 0x6fb0f0, 0], [2.6, 1, -7, 9, 0xffe6b8, 0], [1.6, 3, 3.6, 5.2, 0xffe2c4, 11], [-2.2, 3.4, 0.2, 5.6, 0xffe4c8, 13], [-7.6, 4.6, 0.4, 12, 0x6aaee4, 13], [1.75, 1, 2.8, 2.4, 0xff6a3c, 0]] };

export function pas3(o, L) {
  const { kit: { paint, boom }, leger, alea, vignette, ecrit, etiquette, affiche, coche, boite, bille, tube, tore, tourne, bloc, galet, rond, tige, suspension, chantier, halos, ombres, habille, ADD } = o;
  const g = new THREE.Group(), c = chantier(L), dehors = chantier(L), Z = FOND;

  // ---- La fenetre noire, et son melon ----

  const [nx0, ny0, nx1, ny1] = NOIRE, nl = nx1 - nx0, nm = (nx0 + nx1) / 2;
  for (const [w, h, x, y] of [[nl + 0.3, 0.17, nm, ny1 + 0.03], [0.17, ny1 - ny0, nx0, (ny0 + ny1) / 2], [0.17, ny1 - ny0, nx1, (ny0 + ny1) / 2]]) c.laque(bloc(w, h, 0.42, 0.03), NOIR, x, y, Z);
  c.laque(bloc(nl + 0.5, 0.12, 0.72, 0.03), NOIR, nm, ny0 - 0.04, Z + 0.2);
  for (const z of [0, 0.09]) { const y0 = ny0 + 1.2 - z, y1 = ny1 - 0.06; for (const [w, h, x, y] of [[nl - 0.12, 0.09, nm, y0], [nl - 0.12, 0.09, nm, y1], [0.08, y1 - y0, nx0 + 0.1, (y0 + y1) / 2], [0.08, y1 - y0, nx1 - 0.1, (y0 + y1) / 2], [0.05, y1 - y0, nm, (y0 + y1) / 2]]) c.laque(bloc(w, h, 0.07, 0.015), 0x1c2320, x, y, Z + z); } // le chassis, releve
  c.bois(tube(0.026, 0.026, 1.12, 8), BOIS, nx1 - 0.26, ny0 + 0.56, Z + 0.1, 0, 0, 0.06); // le baton qui la tient
  c.laque(bloc(1.9, 0.4, 0.06, 0.03), NOIR, nm, ny1 + 0.42, Z + 0.06); c.colle(etiquette("MelonLoader", 560, 110, 100, "#fff6dc"), 1.7, 0.334, nm, ny1 + 0.42, Z + 0.095);
  { // Le melon : une bille rayee, et une tranche.
    const m = bille(0.34, 26), p = m.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(); for (let i = 0; i < p.count; i++) { const k = Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 8 + Math.sin(p.getY(i) * 22) * 0.5); a.set(k > 0.35 ? 0x1c5a2c : 0x63a84e); col.set([a.r, a.g, a.b], i * 3); }
    m.setAttribute("color", new THREE.BufferAttribute(col, 3)); m.deleteAttribute("uv"); const M = new THREE.Mesh(m, c.matiere("laque")); M.position.set(nm - 0.42, ny0 + 0.35, Z + 0.28); M.rotation.set(0.2, 0.4, 0.35); M.castShadow = true; g.add(M);
    c.laque(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 22, 1, false, 0, PI).rotateX(PI / 2), 0x2f7a3a, nm + 0.24, ny0 + 0.04, Z + 0.34, 0, 0.3, 0); c.laque(new THREE.CylinderGeometry(0.235, 0.235, 0.106, 22, 1, false, 0, PI).rotateX(PI / 2), 0xe2402e, nm + 0.24, ny0 + 0.045, Z + 0.34, 0, 0.3, 0);
  }
  // L'ecriteau qui pend au chassis.
  const pancarte = new THREE.Group(), e = chantier(L); e.laque(bloc(0.98, 0.44, 0.04, 0.03), CREME, 0, -0.38, 0); e.colle(vignette(400, 170, (q, w) => { ecrit(q, "LAISSE-LA", w / 2, 50, 74, "#8c1a12", w - 20); ecrit(q, "OUVERTE", w / 2, 122, 82, "#8c1a12", w - 20); }), 0.92, 0.39, 0, -0.38, 0.024); for (const s of [-1, 1]) e.mat(tube(0.01, 0.01, 0.34, 5), 0xd9c9a0, s * 0.2, -0.08, 0, 0, 0, s * 0.95); e.coule(pancarte); pancarte.position.set(nm + 0.2, ny0 + 1.1, Z + 0.2); g.add(pancarte);
  // Le rideau, que le vent du soir gonfle.
  const toile = new THREE.PlaneGeometry(0.72, 2.2, 8, 9), rideau = new THREE.Mesh(toile, o.eclaire(new THREE.MeshStandardMaterial({ color: CREME, roughness: 0.95, side: THREE.DoubleSide }), L)), repos = toile.attributes.position.array.slice(); rideau.position.set(nx0 + 0.1, ny1 - 1.1, Z + 0.3); rideau.castShadow = true; g.add(rideau);

  // ---- Le casier du jeu : les quatre dossiers y tombent un a un, puis les bacs se ferment et les voyants passent au vert ----

  const casier = new THREE.Group(), bacs = [], dossiers = [], NOMS = [["MelonLoader", 0x4f9a5a, 86], ["Mods", ROUGE, 128], ["Plugins", 0xd8962c, 118], ["UserLibs", 0x3f7f96, 110]], K = 1.28; casier.position.set(-2.2, 0, Z + 1.1); casier.scale.setScalar(K); g.add(casier);
  e.peint(bloc(4.1, 0.12, 1, 0.03), VERT2, 0, 0.12, 0); e.peint(bloc(4.1, 0.4, 1.02, 0.04), VERT, 0, 1.42, 0); e.peint(boite(4, 1.2, 0.05), 0x12241c, 0, 0.75, -0.46); for (let k = 0; k < 5; k++) e.peint(bloc(0.07, 1.3, 1, 0.02), VERT, -2.015 + k * 1.0075, 0.7, 0);
  e.colle(etiquette("Schedule I · dossier du jeu", 860, 110, 92, "#fff6dc"), 2.8, 0.358, -0.52, 1.42, 0.516); e.coule(casier);
  NOMS.forEach(([n, h, s], k) => {
    const b = new THREE.Group(), f = new THREE.Group(), nom = etiquette(n, 400, 160, s, "#14231b");
    e.carton(bloc(0.84, 0.9, 0.8, 0.03), h, 0, 0.45, 0); e.mat(bloc(0.76, 0.38, 0.02, 0.01), BLANC, 0, 0.5, 0.405); e.colle(nom, 0.74, 0.296, 0, 0.5, 0.418); e.metal(tore(0.07, 0.016, 16, 6), LAITON, 0, 0.17, 0.41); e.coule(b);
    e.mat(bloc(0.62, 0.8, 0.05, 0.02), BLANC, 0, 0, 0); e.peint(bloc(0.64, 0.24, 0.07, 0.02), h, 0, 0.29, 0); e.colle(nom, 0.56, 0.224, 0, 0.02, 0.027); for (const y of [-0.16, -0.25]) e.mat(boite(0.44, 0.03, 0.01), 0xb9ae94, 0, y, 0.026); e.coule(f); // le dossier qui vole
    b.position.set(-1.51 + k * 1.0075, 0.18, 0); casier.add(b, f); bacs.push(b); dossiers.push(f);
  });
  const lampions = new THREE.InstancedMesh(bille(0.075, 14), new THREE.MeshBasicMaterial({ toneMapped: false }), 4), d = new THREE.Object3D(), teinte = new THREE.Color(); NOMS.forEach((_, k) => { d.position.set(1.1 + k * 0.25, 1.42, 0.51); d.updateMatrix(); lampions.setMatrixAt(k, d.matrix); lampions.setColorAt(k, teinte.set(0x5a2a1a)); }); casier.add(lampions);

  // ---- Le pupitre de lancement ----

  const PX = 1.75, PZ = 1.35, PY = 1.22;
  c.peint(bloc(1.75, 0.14, 1.3, 0.04), SOMBRE, PX, 0.07, PZ); c.peint(bloc(1.5, 1.02, 1.08, 0.09, 2), VERT, PX, 0.63, PZ); c.peint(bloc(1.62, 0.12, 1.2, 0.05, 2), 0x24332c, PX, PY - 0.05, PZ);
  for (const x of [-0.7, 0.7]) c.metal(bloc(0.07, 0.9, 0.07, 0.02), LAITON, PX + x, 0.62, PZ + 0.54);
  c.colle(vignette(620, 200, (q, w, h) => { q.fillStyle = "#c22c1e"; q.beginPath(); q.roundRect(0, 0, w, h, 34); q.fill(); q.strokeStyle = "#f0dcae"; q.lineWidth = 7; q.beginPath(); q.roundRect(14, 14, w - 28, h - 28, 24); q.stroke(); ecrit(q, "Lancer", w / 2, h / 2 - 4, 140, "#fff6dc", w - 60, BELLE); }), 1.16, 0.374, PX, 0.86, PZ + 0.548);
  c.colle(vignette(620, 90, q => { ecrit(q, "1er DÉPART", 155, 46, 56, "#f0dcae", 290); ecrit(q, "2e DÉPART", 465, 46, 56, "#f0dcae", 290); }), 1.16, 0.168, PX, 0.27, PZ + 0.548);
  const ampoules = [-0.29, 0.29].map(x => { c.metal(tore(0.105, 0.022, 22, 8), LAITON, PX + x, 0.47, PZ + 0.55); const m = new THREE.Mesh(bille(0.092, 16), new THREE.MeshBasicMaterial({ toneMapped: false })); m.position.set(PX + x, 0.47, PZ + 0.555); g.add(m); return m; });
  c.metal(tourne([[0.6, 0], [0.62, 0.02], [0.6, 0.08], [0.54, 0.1], [0.5, 0.08]], 40), LAITON, PX, PY, PZ);
  const bouton = new THREE.Group(); e.laque(tourne([[0.0, 0.3], [0.2, 0.285], [0.38, 0.23], [0.49, 0.13], [0.5, 0.04], [0.47, 0]].reverse(), 40), ROUGE); e.coule(bouton); bouton.position.set(PX, PY + 0.04, PZ); g.add(bouton);
  // Le raton surveille le rangement du haut du casier.
  const SX = -0.35, SY = 1.62 * K, SZ = Z + 1.1;
  const R = raton(o, e); R.root.scale.setScalar(1.12); g.add(R.root);

  // ---- La grande porte ----

  const [px0, , px1, py1] = PORTE, pl = px1 - px0, pm = (px0 + px1) / 2, LAMES = 18, hl = py1 / LAMES;
  c.peint(bloc(pl + 0.7, 0.86, 0.8, 0.1, 2), 0x35463e, pm, py1 + 0.4, Z + 0.4); c.metal(bloc(pl + 0.74, 0.06, 0.84, 0.02), LAITON, pm, py1 + 0.02, Z + 0.4);
  for (const x of [px0 - 0.12, px1 + 0.12]) { c.peint(bloc(0.24, py1, 0.36, 0.03), 0x35463e, x, py1 / 2, Z + 0.16); for (let k = 0; k < 6; k++) c.peint(bloc(0.26, 0.17, 0.38, 0.02), k % 2 ? NOIR : OR, x, 0.12 + k * 0.17, Z + 0.16); }
  c.colle(vignette(760, 130, (q, w, h) => { ecrit(q, "Hyland Point", w / 2, h / 2, 104, "#f0dcae", w - 20, BELLE); }), 3.1, 0.53, pm, py1 + 0.42, Z + 0.806);
  const lame = bloc(pl, hl - 0.012, 0.07, 0.03), porte = new THREE.InstancedMesh(lame, c.matiere("peint"), LAMES); lame.deleteAttribute("uv"); lame.setAttribute("color", new THREE.Float32BufferAttribute(Array(lame.attributes.position.count * 3).fill(1), 3)); porte.castShadow = porte.receiveShadow = true; porte.frustumCulled = false; for (let k = 0; k < LAMES; k++) porte.setColorAt(k, teinte.set(k === 0 ? OR : k % 6 === 3 ? 0x86a596 : 0x6f9080)); g.add(porte);
  let ouvert = -1;
  const leve = k => { if (Math.abs(k - ouvert) < 1e-4) return; ouvert = k; for (let i = 0; i < LAMES; i++) { const y = (i + 0.5) * hl + k * (py1 - 0.1), haut = Math.max(0, y - py1 + 0.1); d.position.set(pm, Math.min(y, py1 + 0.12), Z + 0.1 + Math.min(haut, 0.2)); d.scale.setScalar(haut > 0.3 ? 0.001 : 1); d.rotation.set(0, 0, 0); d.updateMatrix(); porte.setMatrixAt(i, d.matrix); } porte.instanceMatrix.needsUpdate = true; };

  // ---- Au mur ----

  c.colle(affiche("#ecd7a4", null, (q, w) => { ecrit(q, "RECHERCHÉ", w / 2, 50, 70, "#4a2c14", w - 34); q.fillStyle = "#d2b67e"; q.fillRect(54, 92, 192, 176); q.fillStyle = "#6f675c"; q.beginPath(); q.ellipse(150, 190, 72, 56, 0, 0, 7); q.fill(); for (const s of [-1, 1]) { q.beginPath(); q.arc(150 + s * 48, 136, 20, 0, 7); q.fill(); } q.fillStyle = "#231f1d"; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(150 + s * 28, 186, 30, 17, s * 0.4, 0, 7); q.fill(); } q.fillStyle = "#fff6dc"; for (const s of [-1, 1]) { q.beginPath(); q.arc(150 + s * 25, 188, 9, 0, PI); q.fill(); } q.fillStyle = "#e2d6bc"; q.beginPath(); q.ellipse(150, 220, 26, 17, 0, 0, 7); q.fill(); q.fillStyle = "#231f1d"; q.beginPath(); q.arc(150, 212, 8, 0, 7); q.fill(); ecrit(q, "PÈSE SUR", w / 2, 306, 50, "#8c1a12", w - 40); ecrit(q, "TOUT CE QUI BRILLE", w / 2, 354, 40, "#8c1a12", w - 40); }), 0.92, 1.23, 7, 2.9, Z + 0.04, 0, 0, -0.03);
  c.colle(affiche("#c22c1e", "#fff6dc", (q, w) => { ecrit(q, "2", w / 2, 128, 190, "#fff6dc", w, BELLE); ecrit(q, "DÉPARTS,", w / 2, 258, 68, "#fff6dc", w - 50); ecrit(q, "C’EST NORMAL", w / 2, 328, 52, "#fff6dc", w - 50); }), 1.35, 1.8, -0.35, 3.3, Z + 0.04, 0, 0, 0.02);
  // L'horloge s'emballe pendant la preparation : ca peut prendre plusieurs minutes.
  c.peint(rond(0.42, 0.12, 40, 0.04).rotateX(PI / 2), NOIR, -1.22, 4.3, Z + 0.01); c.mat(rond(0.36, 0.02, 40, 0.01).rotateX(PI / 2), BLANC, -1.22, 4.3, Z + 0.12); for (let k = 0; k < 12; k++) c.mat(boite(0.022, k % 3 ? 0.05 : 0.09, 0.01), NOIR, -1.22 + Math.sin(k * PI / 6) * 0.3, 4.3 + Math.cos(k * PI / 6) * 0.3, Z + 0.143, 0, 0, -k * PI / 6);
  const aiguilles = [[0.2, 0.03, NOIR], [0.29, 0.018, ROUGE]].map(([l, w, h], k) => { const a = new THREE.Group(); e.mat(boite(w, l, 0.012).translate(0, l / 2 - 0.03, 0), h); e.coule(a, false); a.position.set(-1.22, 4.3, Z + 0.15 + k * 0.012); g.add(a); return a; });
  { // Deux suspensions rouges, deux barils, des cones, une gaine electrique.
    suspension(c, -3.2, 5.6, -2.4, ROUGE); suspension(c, -7.4, 5.6, -1.6, ROUGE);
    for (const [x, z, k] of [[7.4, -3.9, BLEU], [8.3, -4.2, ROUGE2]]) { c.peint(rond(0.44, 1.3, 26, 0.03), k, x, 0, z); for (const y of [0.42, 0.86]) c.peint(tore(0.445, 0.025, 28, 6), k, x, y, z, PI / 2); }
    for (const [x, z] of [[6.6, -3.7], [6.9, -2.8]]) { c.mat(bloc(0.5, 0.05, 0.5, 0.02), 0x2a2a28, x, 0.03, z); c.mat(tourne([[0.19, 0.04], [0.04, 0.72], [0, 0.73]], 20), 0xe8662a, x, 0, z); c.mat(tourne([[0.142, 0.26], [0.105, 0.44]], 20), BLANC, x, 0.002, z, 0, 0, 0, 1.01); }
    c.peint(bloc(0.5, 0.72, 0.2, 0.03), 0x6f8278, 6.9, 4.5, Z + 0.12); c.peint(tube(0.035, 0.035, 2.4, 8), 0x6f8278, 6.9, 5.8, Z + 0.1);
  }
  // Le marquage au sol, devant la porte.
  for (let k = 0; k < 9; k++) c.mat(boite(0.26, 0.008, 1.1), k % 2 ? 0x2a2f2c : OR, px0 + 0.28 + k * 0.57, 0.006, Z + 1.35, 0, 0.55); for (const z of [0.72, 1.98]) c.mat(boite(pl, 0.009, 0.08), OR, pm, 0.007, Z + z);

  // ---- Dehors : la rue de Hyland Point au soleil couchant ----

  for (let k = 0; k < 9; k++) c.mat(boite(0.16, 0.01, 1.7), 0xe9c26a, pm + 0.3 + k * 0.1, 0.008, Z - 2.4 - k * 3.4); for (const s of [-1, 1]) c.mat(boite(0.12, 0.01, 30), BLANC, pm + 0.9 + s * 3.4, 0.008, Z - 16, 0, -0.03);
  for (const [x, z, s] of [[-2.6, -14, 1.1], [-4.4, -18, 1.4], [-1.2, -22, 1.3], [10.2, -14, 1.15], [11.5, -18, 1.4], [1, -26, 1.5], [-7, -15, 1.2], [13, -14, 1.2]]) sapin(dehors, tube, x, z, s, 0x2f5a3c, x); dehors.coule(g, false); // leur ombre n'entre pas : le soleil doit traverser la porte
  for (const x of [0.2, 8]) { c.peint(tube(0.07, 0.05, 4.6, 10), SOMBRE, x, 2.3, -10.5); c.peint(tige([[x, 4.5, -10.5], [x - Math.sign(x) * 0.3, 4.85, -10.5], [x - Math.sign(x) * 0.9, 4.9, -10.5]], 0.045), SOMBRE); c.lueur(bloc(0.4, 0.05, 0.2, 0.02), 0xffdca0, x - Math.sign(x) * 0.95, 4.85, -10.5); }
  c.coule(g);
  g.add(ombres([[PX, PZ, 2.9, 2.4], [-2.2, Z + 1.2, 6.8, 2.6], [7.8, -4, 3, 2], [6.8, -3.2, 1.6, 1.8]]));
  const soir = halos([[pm, 2, Z - 0.6, 11, 7, 0x1c3c5c], [pm - 1.2, 0.02, Z + 3.4, 9, 9, 0x0e2438, 1]]); g.add(soir);

  // La microcar attend dehors, moteur en marche.
  const auto = new THREE.Group(), feux = halos([[-0.42, 0.55, 1.35, 0.9, 0.9, 0xc9a86a], [0.42, 0.55, 1.35, 0.9, 0.9, 0xc9a86a], [0, 0.03, 3, 3.4, 4.2, 0x7a5a2a, 1]]); auto.add(feux); g.add(auto);
  let roues = [];

  const DUREE = 13, PRESSE = [2.7, 9.65]; let verts = -1;
  return {
    root: g, duree: DUREE,
    gare(modele) { const m = habille(modele.clone(true), L); m.traverse(q => { if (q.isMesh && q.name.startsWith("Roue")) roues.push(q); }); auto.add(m); },
    joue(t, avant, clock) {
      // Les dossiers tombent dans leurs bacs, les bacs se ferment, les voyants passent au vert.
      let vus = 0; bacs.forEach((b, k) => {
        const a = 0.05 + k * 0.3, chute = seg(t, a, a + 0.6), s = seg(t, a + 0.62, a + 0.95), f = dossiers[k], x = b.position.x; b.position.z = (1 - s) * 0.95;
        f.position.set(mix(x + 2.2, x, chute), mix(3.6, 0.76, chute) + Math.sin(chute * PI) * 0.5, mix(2.6, 0.95, chute) - s * 0.95); f.rotation.set((1 - chute) * -0.5, (1 - chute) * 2.4, (1 - chute) * -0.6); f.scale.setScalar(mix(1.5, 1, chute)); if (s >= 1) vus |= 1 << k;
      });
      if (vus !== verts) { verts = vus; NOMS.forEach((_, k) => lampions.setColorAt(k, teinte.set(vus >> k & 1 ? 0x7dffa4 : 0x5a2a1a))); lampions.instanceColor.needsUpdate = true; }
      // Le raton prend son elan, saute sur le bouton, puis recommence pour le deuxieme depart.
      const elan = seg(t, 1.8, 2.12) * (1 - seg(t, 2.16, 2.26)), vol = clamp((t - 2.18) / 0.52), encore = clamp((t - 9.15) / 0.5), pese = PRESSE.reduce((s, p) => s + (t > p ? Math.exp(-(t - p) * 3.2) : 0), 0), choc = PRESSE.reduce((s, p) => s + (t > p ? Math.exp(-(t - p) * 7) * Math.cos((t - p) * 17) : 0), 0), elan2 = seg(t, 8.75, 9.1) * (1 - seg(t, 9.15, 9.25));
      const enfonce = 0.04 + 0.11 * Math.min(1, pese * 1.3); bouton.position.y = PY + 0.06 - enfonce * (t > PRESSE[0] ? 1 : 0.3);
      R.root.position.set(mix(SX, PX, vol), mix(SY, bouton.position.y + 0.27, vol) + Math.sin(vol * PI) * 1.1 + Math.sin(encore * PI) * 0.8, mix(SZ, PZ, vol)); R.root.rotation.y = mix(-0.2, 0, seg(t, 2.2, 2.9)) + Math.sin(vol * PI) * 0.5; R.root.rotation.z = -Math.sin(vol * PI) * 0.28;
      const enVol = Math.max(Math.sin(vol * PI), Math.sin(encore * PI)); R.vit(clock, elan * 1.1 + elan2 * 1.1 + choc * 0.9 - enVol * 0.7, t < 2.1 ? -0.7 : t > 3.1 && t < 5 ? Math.sin(t * 1.5) * 0.5 : undefined, Math.max(enVol, seg(t, 11.7, 12) * (1 - seg(t, 14, 14.6))) * 0.95);
      for (const p of PRESSE) if (avant < p && t >= p && t < p + 0.3) boom(0.4, 55, 0.7);
      // La porte monte, redescend, remonte.
      const k = seg(t, 2.85, 4.4) * (1 - seg(t, 7.2, 8.5)) + seg(t, 9.8, 11.5); leve(k * 0.985 + (k > 0.98 ? Math.sin(clock * 3) * 0.0004 : 0));
      soir.material.opacity = k; L.force(2, k * 16);
      // Les deux ampoules : orange pendant la preparation, vertes une fois parties.
      ampoules.forEach((m, j) => { const p = PRESSE[j], fini = p + 2; m.material.color.set(t > fini ? 0x7dffa4 : t > p ? 0xffb03a : 0x4a2a1c).multiplyScalar(t > p && t < fini ? 0.6 + 0.5 * Math.sin((t - p) * 11) : 1); });
      L.force(7, pese * 9);
      const vite = t - 0.35 * Math.sin(t * 0.7), h = clock * 0.02 + (seg(t, 2.3, 4.6) + seg(t, 9.5, 11.5)) * 3; aiguilles[0].rotation.z = -h * TAU / 12 - 1; aiguilles[1].rotation.z = -h * TAU - vite * 0.02;
      // La voiture avance vers la porte, phares allumes.
      const roule = seg(t, 3, 5.2), phares = seg(t, 2.8, 3.1) * (0.96 + 0.04 * Math.sin(clock * 31)); auto.position.set(mix(6, 5.2, roule), Math.sin(clock * 34) * 0.004, mix(-19, -8.6, roule)); auto.rotation.y = mix(-0.16, -0.2, roule); feux.material.opacity = phares; L.place(3, auto.position.x, 0.7, auto.position.z + 4.2); L.force(3, phares * 9);
      for (const r of roues) r.rotation.x = auto.position.z / 0.3;
      // Le vent.
      const p = toile.attributes.position, vent = 0.6 + 0.4 * Math.sin(clock * 0.6); for (let i = 0; i < p.count; i++) { const x = repos[i * 3], b = (1.1 - repos[i * 3 + 1]) / 2.2; p.setZ(i, Math.sin(clock * 1.9 - b * 4 + x * 5) * 0.09 * b + b * b * 0.62 * vent + Math.sin(x * 26) * 0.045); p.setX(i, x * (1 - 0.12 * b) + b * b * 0.16 * vent); } p.needsUpdate = true; toile.computeVertexNormals();
      pancarte.rotation.z = Math.sin(clock * 1.3) * 0.05 * vent; pancarte.rotation.x = Math.sin(clock * 1.1 + 1) * 0.06 * vent - 0.03;
    }
  };
}
