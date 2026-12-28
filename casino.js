// Le coin de casino de Gaston. Il arrive quand il veut, perd son argent, puis repart.
// Trois morceaux : le decor, le corps (pieds et mains poses par calcul, rien ne glisse), et la soiree (une suite d'actions ecrites en generateurs).
// Charge par scene.js seulement a l'approche de la section. Tout le temps passe par drive(dt) : rien ne tourne quand la section n'est pas a l'ecran.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function casino({ part, paint, ease, rnd, calm, boom, modele, annonce }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
  const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const near = (a, b, vite, dt) => mix(a, b, 1 - Math.exp(-vite * dt));
  const seg = (t, a, b) => ease((t - a) / (b - a)), doux = k => k * k * k * (10 + k * (6 * k - 15));
  const tour = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), pige = l => l[Math.floor(Math.random() * l.length)];
  const root = new THREE.Group(), d = new THREE.Object3D();

  // Mesures communes : dessus du tapis, bord de la table, rond ou il mise, mur du fond, porte.
  const H = 0.68, TZ = 0.55, RX = 1.2, RZ = 0.95, MX = -0.27, MUR = -4.6, PORTE = { x: 1.5, l: 0.62, h: 2.2 };

  // ---- Matieres et assemblage : tout le decor fixe finit dans quelques maillages ----

  const std = (roughness, metalness = 0) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness });
  const familles = { mat: std(0.82), laque: std(0.3, 0.06), metal: std(0.27, 0.85), velours: std(0.95), lueur: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) };
  let tas = {}, ici = new THREE.Matrix4();
  const teinte = new THREE.Color(), poseM = new THREE.Matrix4();
  const pose = (fam, geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a);
    teinte.set(hex);
    for (let i = 0; i < n; i++) c.set([teinte.r, teinte.g, teinte.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.setScalar(s); d.updateMatrix();
    g.applyMatrix4(poseM.multiplyMatrices(ici, d.matrix));
    (tas[fam] ||= []).push(g);
  };
  const coule = (parent, ombre = true) => {
    for (const [fam, l] of Object.entries(tas)) { parent.add(part(mergeGeometries(l), familles[fam], 0, 0, 0, ombre && fam !== "lueur")); l.forEach(g => g.dispose()); }
    tas = {};
  };
  const boite = (w, h, p) => new THREE.BoxGeometry(w, h, p), tube = (bas, haut, h, n = 20) => new THREE.CylinderGeometry(haut, bas, h, n);
  // Bloc aux aretes rondes, base en y = 0.
  const bloc = (w, h, p, r = 0.02, n = 3) => {
    const s = new THREE.Shape(), x = w / 2 - r, y = p / 2 - r, c = Math.min(r * 1.6, x, y);
    s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.quadraticCurveTo(x, -y, x, -y + c); s.lineTo(x, y - c); s.quadraticCurveTo(x, y, x - c, y);
    s.lineTo(-x + c, y); s.quadraticCurveTo(-x, y, -x, y - c); s.lineTo(-x, -y + c); s.quadraticCurveTo(-x, -y, -x + c, -y);
    return new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, h - r * 2), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: n, curveSegments: 5 }).translate(0, 0, r).rotateX(-PI / 2);
  };
  const forme = pts => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const relief = (pts, ep, b = 0.004) => new THREE.ExtrudeGeometry(forme(pts), { depth: ep, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 });
  const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  // Profil dessine de cote (z, y), etire de x = a a x = b.
  const dalle = (fam, hex, a, b, pts) => pose(fam, new THREE.ExtrudeGeometry(forme(pts), { depth: b - a, bevelEnabled: false }).rotateY(-PI / 2), hex, b);
  const cadre = (fam, hex, x0, y0, x1, y1, z, l = 0.012, p = 0.02) => {
    const w = x1 - x0 + l * 2, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    for (const y of [y0 - l / 2, y1 + l / 2]) pose(fam, boite(w, l, p), hex, cx, y, z);
    for (const x of [x0 - l / 2, x1 + l / 2]) pose(fam, boite(l, h, p), hex, x, cy, z);
  };
  const carreaux = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.needsUpdate = true; return t; };

  const OR = 0xd9a441, CHROME = 0xc2c7d1, PRUNE = 0x571a4a, PRUNE2 = 0x2b0d29, BOUTEILLE = 0x0d4f38, BOUTEILLE2 = 0x082b20, SANG = 0x850f12, SANG2 = 0x47090b, NOIR = 0x0a0a0c, ROUGE = 0xcc1214, BOIS = 0x3d2112, BOIS2 = 0x2a160b;
  // Les memes silhouettes que les machines du mod.
  const LARME = [[0, 0.48], [0.09, 0.26], [0.23, 0.03], [0.29, -0.14], [0.25, -0.31], [0.13, -0.42], [0, -0.45], [-0.13, -0.42], [-0.25, -0.31], [-0.29, -0.14], [-0.23, 0.03], [-0.09, 0.26]];
  const SEPT = [[-0.36, 0.44], [0.38, 0.44], [0.38, 0.27], [0.08, -0.44], [-0.17, -0.44], [0.1, 0.19], [-0.18, 0.19], [-0.18, 0.08], [-0.36, 0.08]];
  const CORBEAU = [[0.64, 0.23], [0.42, 0.34], [0.3, 0.43], [0.12, 0.42], [-0.04, 0.3], [-0.3, 0.06], [-0.7, -0.3], [-0.64, -0.4], [-0.36, -0.26], [-0.14, -0.35], [0.1, -0.34], [0.28, -0.18], [0.36, 0.04], [0.4, 0.2]];
  const trace = (g, pts, x, y, s, plein) => { g.beginPath(); pts.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](x + a * s, y - b * s)); g.closePath(); g.fillStyle = plein; g.fill(); };
  const TITRE = "'Barlow Condensed', Impact, sans-serif", BELLE = "Shrikhand, Georgia, serif";

  // ---- La salle ----

  {
    const tapis = carreaux(paint(512, 512, (g, w) => {
      g.fillStyle = "#4a0f16"; g.fillRect(0, 0, w, w);
      const losange = (x, y, r, c, l) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); if (l) { g.strokeStyle = c; g.lineWidth = l; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
      const coins = [[256, 256], [0, 0], [512, 0], [0, 512], [512, 512]];
      for (const [x, y] of coins) { losange(x, y, 236, "#651820"); losange(x, y, 214, "#a87832", 7); losange(x, y, 150, "#3b0b11"); losange(x, y, 118, "#1d4a37"); losange(x, y, 100, "#a87832", 5); trace(g, LARME, x, y, 92, "#c9973f"); }
      for (const [x, y] of [[256, 0], [0, 256], [512, 256], [256, 512]]) { losange(x, y, 26, "#c9973f"); losange(x, y, 14, "#4a0f16"); }
    }), 12, 10);
    const sol = part(new THREE.PlaneGeometry(14.4, 12), new THREE.MeshStandardMaterial({ map: tapis, roughness: 0.95 }), 1.2, 0, 1.2);
    sol.rotation.x = -PI / 2;
    sol.castShadow = false;
    const papier = paint(256, 256, (g, w) => {
      g.fillStyle = "#154030"; g.fillRect(0, 0, w, w);
      for (const [x, y] of [[64, 64], [192, 192]]) { trace(g, LARME, x, y, 74, "#1f5a43"); trace(g, LARME, x, y + 3, 46, "#154030"); trace(g, LARME, x, y + 5, 24, "#8d7434"); }
      for (const [x, y] of [[192, 64], [64, 192]]) { g.fillStyle = "#256a4f"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    });
    const mur = (l, h, x, y, z, ry = 0) => { const m = part(new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({ map: carreaux(papier.clone(), l / 0.62, h / 0.62), roughness: 0.88 }), x, y, z, false); m.receiveShadow = true; m.rotation.y = ry; return m; };
    const gauche = PORTE.x - PORTE.l - 2.215, droite = PORTE.x + PORTE.l + 2.8;
    root.add(sol, mur(4.33, 3.3, gauche, 2.75, MUR), mur(5.5, 3.3, droite, 2.75, MUR), mur(PORTE.l * 2 + 0.2, 2.1, PORTE.x, 3.3, MUR), mur(9, 3.3, -3.5, 2.75, 0, PI / 2));

    // Boiseries : panneaux, plinthe, filet de laiton et corniche.
    const lambris = (l, x) => {
      pose("laque", boite(l, 1.1, 0.06), BOIS, x, 0.55, MUR + 0.03); pose("laque", boite(l, 0.16, 0.1), BOIS2, x, 0.08, MUR + 0.05); pose("laque", boite(l, 0.05, 0.12), BOIS2, x, 1.11, MUR + 0.06); pose("metal", boite(l, 0.018, 0.02), OR, x, 1.055, MUR + 0.07);
      const n = Math.max(1, Math.round(l / 0.62));
      for (let i = 0; i < n; i++) cadre("laque", 0x5a3520, x - l / 2 + (i + 0.13) * l / n, 0.27, x - l / 2 + (i + 0.87) * l / n, 0.93, MUR + 0.066, 0.022, 0.016);
    };
    lambris(4.33, gauche); lambris(5.5, droite);
    pose("laque", boite(12, 0.16, 0.16), BOIS, 2.4, 3.72, MUR + 0.08); pose("metal", boite(12, 0.02, 0.02), OR, 2.4, 3.62, MUR + 0.13);
    ici.makeRotationY(PI / 2).setPosition(-3.5 - MUR, 0, 0); lambris(9, 0); pose("laque", boite(9, 0.16, 0.16), BOIS, 0, 3.72, MUR + 0.08); ici.identity();

    // Le cadre de la porte, le couloir et l'affiche rouge.
    for (const s of [-1, 1]) { pose("laque", boite(0.13, PORTE.h + 0.1, 0.2), BOIS2, PORTE.x + s * (PORTE.l + 0.065), PORTE.h / 2 + 0.05, MUR + 0.03); pose("metal", boite(0.02, PORTE.h, 0.02), OR, PORTE.x + s * (PORTE.l + 0.02), PORTE.h / 2, MUR + 0.135); }
    pose("laque", boite(PORTE.l * 2 + 0.36, 0.17, 0.24), BOIS2, PORTE.x, PORTE.h + 0.1, MUR + 0.04); pose("metal", boite(PORTE.l * 2 + 0.36, 0.02, 0.26), OR, PORTE.x, PORTE.h + 0.19, MUR + 0.04);
    pose("mat", boite(0.66, 0.24, 0.08), NOIR, PORTE.x, PORTE.h + 0.42, MUR + 0.05);
    coule(root);
    root.add(part(boite(2.4, 2.7, 2.6), new THREE.MeshStandardMaterial({ color: 0xc48a4a, roughness: 1, side: THREE.BackSide, emissive: 0x6b3a12, emissiveIntensity: 0.7 }), PORTE.x, 1.349, MUR - 1.31, false));
    const sortie = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({ toneMapped: false, map: paint(372, 120, (g, w, h) => { g.fillStyle = "#3a0504"; g.fillRect(0, 0, w, h); g.font = `700 104px ${TITRE}`; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#ff2a18"; g.shadowBlur = 16; g.fillStyle = "#ff5a40"; g.fillText("SORTIE", w / 2, h / 2 + 7); }) }));
    sortie.position.set(PORTE.x, PORTE.h + 0.42, MUR + 0.095);
    root.add(sortie);

    // Rideaux de velours, a droite de la porte et dans le coin.
    const velours = new THREE.MeshStandardMaterial({ color: 0x64100c, roughness: 0.9, side: THREE.DoubleSide });
    const rideau = (l, x, z, ry) => {
      const g = new THREE.PlaneGeometry(l, 3.62, Math.round(l * 34), 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i); p.setZ(i, Math.sin(u * 19) * 0.07 + Math.sin(u * 7.3) * 0.035); }
      g.computeVertexNormals();
      const m = part(g, velours, x, 1.83, z);
      m.rotation.y = ry;
      return m;
    };
    root.add(rideau(4.4, 4.75, MUR + 0.26, 0), rideau(0.62, -3.13, MUR + 0.3, 0.3));
  }

  // Les battants s'ouvrent dans le sens de sa marche, puis reviennent tout seuls.
  const battants = [-1, 1].map(s => {
    const g = new THREE.Group(), cx = -s * PORTE.l / 2;
    g.position.set(PORTE.x + s * PORTE.l, 0, MUR + 0.02);
    const f = forme([[-PORTE.l / 2 + 0.004, 0.015], [PORTE.l / 2 - 0.004, 0.015], [PORTE.l / 2 - 0.004, PORTE.h], [-PORTE.l / 2 + 0.004, PORTE.h]]);
    f.holes.push(new THREE.Path().absarc(0, 1.52, 0.15, 0, PI * 2, true));
    pose("velours", new THREE.ExtrudeGeometry(f, { depth: 0.045, bevelEnabled: false, curveSegments: 20 }), 0x5e110e, cx, 0, -0.022);
    for (const z of [-0.03, 0.03]) {
      pose("metal", new THREE.TorusGeometry(0.155, 0.014, 8, 32), OR, cx, 1.52, z);
      pose("metal", boite(0.05, 0.5, 0.012), OR, -s * (PORTE.l - 0.07), 1.02, z);
      pose("metal", boite(PORTE.l - 0.04, 0.2, 0.008), OR, cx, 0.13, z);
    }
    coule(g);
    g.userData = { s, a: 0, v: 0 };
    root.add(g);
    return g;
  });

  // ---- Les machines du mod : Les Sept Larmes, Cinq Enveloppes, La Roue de Frankie ----

  const enseignes = paint(1024, 768, (g, w) => {
    g.textAlign = "center"; g.textBaseline = "middle";
    [["LES SEPT LARMES", "#5a1748"], ["CINQ ENVELOPPES", "#0b4a34"], ["LA ROUE DE FRANKIE", "#8c1210"]].forEach(([t, c], i) => { g.fillStyle = "#ffeab8"; g.fillRect(0, i * 128, w, 128); g.fillStyle = c; g.font = `400 92px ${BELLE}`; g.fillText(t, w / 2, i * 128 + 68, w - 40); });
    ["TON TOUR ?", "PRESQUE, PRESQUE", "ELLE TOURNE POUR TOI"].forEach((t, i) => { g.fillStyle = "#0a0806"; g.fillRect(0, (i + 3) * 128, w, 128); g.shadowColor = "#ff8a1e"; g.shadowBlur = 14; g.fillStyle = "#ffb04a"; g.font = `700 92px ${TITRE}`; g.fillText(t, w / 2, (i + 3) * 128 + 70, w - 60); g.shadowBlur = 0; });
  });
  const ampoules = [[], [], []], plaques = [], rouleaux = [];
  const placeM = (x, z, ry, s) => new THREE.Matrix4().compose(V(x, 0.16, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(s, s, s));
  const plaque = (rang, w, h, x, y, z) => { const g = new THREE.PlaneGeometry(w, h).translate(x, y, z).applyMatrix4(ici), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setY(i, 1 - (rang + 1 - u.getY(i)) / 6); plaques.push(g); };
  const socle = (demi, haut, c, c2, bord) => {
    const i = demi - 0.03, incl = 0.356;
    pose("mat", boite(i * 2 - 0.04, 0.09, 0.5), NOIR, 0, 0.045, -0.02);
    dalle("laque", c, -i, i, [[-0.28, 0.08], [0.27, 0.08], [0.27, 0.8], [-0.28, 0.8]]);
    dalle("laque", c2, -i, i, [[-0.28, 0.8], [0.3, 0.8], [0.375, 0.838], [0.375, 0.866], [0.17, 0.942], [-0.28, 0.942]]);
    for (const [a, b] of [[-demi, -i], [i, demi]]) dalle("laque", c, a, b, [[-0.29, 0], [0.29, 0], [0.31, 0.1], [0.31, 0.78], [0.392, 0.83], [0.392, 0.876], [0.18, 0.956], ...(haut ? [[0.18, haut - 0.05], [0.13, haut], [-0.29, haut]] : [[-0.29, 0.956]])]);
    pose("metal", tube(0.013, 0.013, i * 2, 10), bord, 0, 0.852, 0.378, 0, 0, PI / 2); pose("metal", boite(i * 2, 0.05, 0.018), bord, 0, 0.11, 0.272);
    // Bac a pieces, boutons et fente a billets.
    pose("mat", boite(0.36, 0.1, 0.012), NOIR, 0, 0.245, 0.272); pose("metal", boite(0.4, 0.018, 0.1), bord, 0, 0.19, 0.315); pose("metal", boite(0.4, 0.055, 0.014), bord, 0, 0.215, 0.362);
    for (const [x, r, hex] of [[0, 0.042, 0xff8c2a], [-demi * 0.42, 0.022, 0xe6eaf2], [-demi * 0.64, 0.022, 0xe6eaf2]]) { pose("metal", tube(r + 0.012, r + 0.009, 0.012), CHROME, x, 0.913, 0.277, incl); pose("lueur", tube(r, r * 0.8, 0.026), hex, x, 0.922, 0.28, incl); }
    pose("mat", boite(0.105, 0.024, 0.075), NOIR, demi * 0.58, 0.92, 0.28, incl); pose("lueur", boite(0.074, 0.004, 0.008), 0x46ff92, demi * 0.58, 0.933, 0.283, incl);
  };
  const facade = (demi, haut, fx, bas, top, c, c2, bord) => {
    const i = demi - 0.03;
    for (const [x0, y0, x1, y1] of [[-i, 0.942, i, bas], [-i, top, i, haut], [-i, bas, -fx, top], [fx, bas, i, top]]) pose("laque", boite(x1 - x0, y1 - y0, 0.03), c, (x0 + x1) / 2, (y0 + y1) / 2, 0.13);
    pose("laque", boite(i * 2, haut - 0.942, 0.03), c2, 0, (0.942 + haut) / 2, -0.265); pose("laque", boite(i * 2, 0.03, 0.395), c, 0, haut - 0.015, -0.0825);
    pose("mat", boite(fx * 2 + 0.03, top - bas + 0.14, 0.01), NOIR, 0, (bas + top) / 2, -0.065);
    cadre("metal", bord, -fx, bas, fx, top, 0.152, 0.02, 0.02);
  };
  const arche = (r, c, pied, n = 26) => [[r, pied], ...Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * PI; return [Math.cos(a) * r, c + Math.sin(a) * r]; }), [-r, pied]];
  const ampoule = (g, x, y, z) => ampoules[g % 3].push(V(x, y, z).applyMatrix4(ici));
  const enveloppe = (x, y, z, s, rz = 0) => {
    pose("mat", boite(1.12, 0.74, 0.1), 0xf5edd9, x, y, z, 0, 0, rz, s); pose("mat", relief([[-0.545, 0.335], [0, -0.13], [0.545, 0.335]], 0.03, 0.01), 0xd6c7a6, x, y, z + 0.05 * s, 0, 0, rz, s);
    pose("laque", tube(0.15, 0.13, 0.05, 14), 0x9e0d12, x + Math.sin(rz) * 0.07 * s, y - Math.cos(rz) * 0.07 * s, z + 0.1 * s, PI / 2, 0, 0, s);
  };
  const nom = (rang, led, demi, y, yl, z, bordL = OR) => { plaque(rang, demi * 2, 0.084, 0, y, z); cadre("metal", OR, -demi, y - 0.042, demi, y + 0.042, z - 0.003, 0.01); plaque(led, demi * 2 - 0.05, 0.08, 0, yl, z); cadre("metal", bordL, -demi + 0.025, yl - 0.04, demi - 0.025, yl + 0.04, z - 0.003, 0.01); };
  const bobine = (machine, n, ecart, l, y) => { for (let i = 0; i < n; i++) rouleaux.push({ m: ici.clone().multiply(new THREE.Matrix4().makeTranslation((i - (n - 1) / 2) * ecart, y, -0.065)), l, a: Math.floor(rnd(0, 12)) * PI / 6 + PI / 12, machine, i, t: 0, d: 0 }); };
  let moyeu;
  {
    const E = 1.14, Z = MUR + 0.42;
    // Les Sept Larmes.
    ici = placeM(-0.62, Z, 0, E);
    socle(0.32, 1.5, PRUNE, PRUNE2, OR); facade(0.32, 1.5, 0.212, 1.012, 1.228, PRUNE, PRUNE2, OR); nom(0, 3, 0.25, 1.418, 1.318, 0.158);
    cadre("metal", OR, -0.235, 0.345, 0.235, 0.745, 0.274, 0.012, 0.012);
    pose("metal", tube(0.172, 0.166, 0.024, 40), OR, 0, 0.545, 0.277, PI / 2); pose("lueur", tube(0.15, 0.15, 0.026, 40), 0xffe7b4, 0, 0.545, 0.28, PI / 2); pose("mat", relief(CORBEAU, 0.1, 0.02), 0x12131c, 0, 0.55, 0.29, 0, 0, 0, 0.178);
    pose("metal", relief(arche(0.312, 1.64, 1.48), 0.28, 0.006), OR, 0, 0, -0.18); pose("laque", relief(arche(0.296, 1.64, 1.49), 0.06, 0.006), PRUNE, 0, 0, 0.06); pose("mat", relief(arche(0.248, 1.63, 1.505), 0.03, 0.002), 0x0c1022, 0, 0, 0.1);
    for (let i = 0; i < 7; i++) { const a = (168 - i * 26) * PI / 180, x = Math.cos(a) * 0.2, y = 1.622 + Math.sin(a) * 0.2; pose("metal", relief(LARME, 0.1, 0.05), OR, x, y, 0.131, 0, 0, a - PI / 2, 0.066); pose("lueur", relief(LARME, 0.24, 0.02), i < 6 ? 0x4fb8ff : 0x2b4a73, x, y, 0.135, 0, 0, a - PI / 2, 0.058); }
    for (let i = 0; i < 23; i++) { const a = (-14 + i * 208 / 22) * PI / 180; ampoule(i, Math.cos(a) * 0.274, 1.64 + Math.sin(a) * 0.274, 0.132); }
    pose("metal", tube(0.046, 0.04, 0.045), CHROME, 0.345, 1.02, 0.05, 0, 0, PI / 2); pose("metal", tube(0.0115, 0.0115, 0.36, 10), CHROME, 0.381, 1.2, 0.07, 0.12); pose("laque", new THREE.SphereGeometry(0.036, 16, 10), ROUGE, 0.381, 1.4, 0.093);
    bobine(0, 3, 0.137, 0.13, 1.12);
    // Cinq Enveloppes.
    ici = placeM(-1.6, Z, 0, E);
    socle(0.41, 1.54, BOUTEILLE, BOUTEILLE2, CHROME); facade(0.41, 1.54, 0.3, 1.03, 1.254, BOUTEILLE, BOUTEILLE2, CHROME); nom(1, 4, 0.33, 1.45, 1.345, 0.158, CHROME);
    cadre("metal", OR, -0.32, 0.345, 0.32, 0.745, 0.274, 0.012, 0.012); enveloppe(0, 0.55, 0.285, 0.4);
    pose("metal", relief(arche(0.31, 1.6, 1.535), 0.13, 0.006), OR, 0, 0, -0.11); pose("laque", relief(arche(0.292, 1.6, 1.54), 0.05, 0.004), BOUTEILLE2, 0, 0, -0.02);
    for (let i = 0; i < 5; i++) { const r = (56 - i * 28) * PI / 180, a = PI / 2 + r; enveloppe(Math.cos(a) * 0.185, 1.6 + Math.sin(a) * 0.185, 0.05 + (i % 2) * 0.02, 0.135, r); }
    enveloppe(0, 1.6, 0.095, 0.17);
    for (const s of [-1, 1]) { pose("lueur", boite(0.012, 0.5, 0.006), 0x46ff92, s * 0.395, 1.23, 0.184); pose("lueur", boite(0.012, 0.62, 0.006), 0x46ff92, s * 0.395, 0.44, 0.314); }
    for (let i = 0; i < 17; i++) { const a = i * PI / 16; ampoule(i, Math.cos(a) * 0.302, 1.6 + Math.sin(a) * 0.302, 0.035); }
    bobine(1, 5, 0.118, 0.112, 1.142);
    // La Roue de Frankie.
    ici = placeM(-2.62, Z, 0.08, E);
    socle(0.36, 0, SANG, SANG2, OR); nom(2, 5, 0.27, 0.7, 0.59, 0.287);
    for (const x of [-0.2, 0, 0.2]) { pose("metal", relief(SEPT, 0.08, 0.05), OR, x, 0.42, 0.275, 0, 0, 0, 0.13); pose("laque", relief(SEPT, 0.18, 0.01), ROUGE, x, 0.42, 0.275, 0, 0, 0, 0.13); }
    pose("laque", boite(0.3, 0.56, 0.12), SANG2, 0, 1.2, -0.12); pose("metal", tube(0.512, 0.505, 0.128, 48), OR, 0, 1.46, -0.016, PI / 2); pose("laque", tube(0.492, 0.492, 0.024, 48), SANG, 0, 1.46, 0.052, PI / 2); pose("metal", tube(0.436, 0.436, 0.012, 48), OR, 0, 1.46, 0.066, PI / 2);
    pose("metal", boite(0.09, 0.06, 0.1), OR, 0, 1.965, 0.07); pose("lueur", relief([[-0.02, 0.005], [0.02, 0.005], [0, -0.11]], 0.012, 0.002), 0xffefc4, 0, 1.955, 0.125);
    for (let i = 0; i < 24; i++) { const a = (i + 0.5) * PI / 12; ampoule(i, Math.cos(a) * 0.464, 1.46 + Math.sin(a) * 0.464, 0.068); }
    moyeu = ici.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1.46, 0.09));
    ici = new THREE.Matrix4();
    // Une estrade porte les trois.
    pose("laque", bloc(3.3, 0.16, 0.98, 0.02), BOIS2, -1.62, 0, Z + 0.02); pose("metal", boite(3.28, 0.018, 0.02), OR, -1.62, 0.15, Z + 0.51);
    coule(root);
  }
  root.add(new THREE.Mesh(mergeGeometries(plaques), new THREE.MeshBasicMaterial({ map: enseignes, color: 0xe8e2d6 })));
  const feux = ampoules.map(l => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0145, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc65c, toneMapped: false }), l.length);
    l.forEach((p, i) => m.setMatrixAt(i, poseM.makeTranslation(p.x, p.y, p.z)));
    m.frustumCulled = false;
    root.add(m);
    return m;
  });
  // Un seul ruban de symboles pour les huit rouleaux, decale a chacun.
  const ruban = paint(1536, 128, (g, w, h) => {
    g.fillStyle = "#f7f1df"; g.fillRect(0, 0, w, h);
    const sept = c => () => trace(g, SEPT, 0, 0, 88, c), larme = () => trace(g, LARME, 0, 0, 92, "#2a8cf0"), corbeau = () => trace(g, CORBEAU, 0, 0, 68, "#12131c");
    const cerise = () => { g.fillStyle = "#cc1214"; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 20, 18, 19, 0, 7); g.fill(); } g.strokeStyle = "#2a852a"; g.lineWidth = 6; g.beginPath(); g.moveTo(-20, 4); g.quadraticCurveTo(-8, -26, 12, -36); g.moveTo(20, 4); g.lineTo(12, -36); g.stroke(); };
    const lettre = () => { g.fillStyle = "#e9dcbd"; g.strokeStyle = "#7c6a44"; g.lineWidth = 4; g.fillRect(-40, -27, 80, 54); g.strokeRect(-40, -27, 80, 54); g.beginPath(); g.moveTo(-40, -27); g.lineTo(0, 8); g.lineTo(40, -27); g.stroke(); g.fillStyle = "#b3261a"; g.beginPath(); g.arc(0, 6, 11, 0, 7); g.fill(); };
    [sept("#cc1214"), cerise, larme, lettre, corbeau, cerise, sept("#d9a441"), lettre, larme, cerise, corbeau, lettre].forEach((f, i) => { g.fillStyle = "#cbbd9c"; g.fillRect(i * 128 - 1, 0, 3, h); g.save(); g.translate(i * 128 + 64, 64); g.rotate(PI / 2); f(); g.restore(); });
  });
  const bobines = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.15, 1, 36, 1, true).rotateZ(PI / 2), new THREE.MeshStandardMaterial({ map: ruban, roughness: 0.5, emissive: 0xffffff, emissiveMap: ruban, emissiveIntensity: 0.32 }), rouleaux.length);
  bobines.frustumCulled = false;
  const roueArt = paint(512, 512, (g, w) => {
    const c = w / 2, lots = ["X20", "2", "4", "0", "6", "2", "0", "4", "2", "0", "2", "6"], fonds = { X20: "#f2b333", 6: "#80298a", 4: "#1f57c7", 2: "#1a854d" };
    for (let i = 0; i < 24; i++) {
      const l = lots[i % 12], a = (i - 0.5) * PI / 12 - PI / 2;
      g.fillStyle = fonds[l] || (i % 2 ? "#2a2226" : "#17131a");
      g.beginPath(); g.moveTo(c, c); g.arc(c, c, c, a, a + PI / 12); g.fill(); g.strokeStyle = "#d9a441"; g.lineWidth = 3; g.stroke();
      g.save(); g.translate(c, c); g.rotate(a + PI / 24 + PI / 2); g.fillStyle = "#fff6dc"; g.font = `700 40px ${TITRE}`; g.textAlign = "center"; g.fillText(l, 0, -c + 50); g.restore();
    }
    g.fillStyle = "#d9a441"; g.beginPath(); g.arc(c, c, 82, 0, 7); g.fill(); trace(g, SEPT, c, c, 120, "#cc1214");
  });
  const roue = new THREE.Group(), disque = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshStandardMaterial({ map: roueArt, roughness: 0.5, emissive: 0xffffff, emissiveMap: roueArt, emissiveIntensity: 0.22 }));
  roue.applyMatrix4(moyeu); roue.add(disque);

  // Le neon au-dessus des machines : le nom de la suite et ses sept larmes.
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 0.62), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, map: paint(1024, 232, (g, w) => {
    g.font = `400 104px ${BELLE}`; g.textAlign = "center"; g.lineJoin = "round";
    for (const [b, c, l] of [[34, "#ff3a22", 7], [12, "#ff6a4a", 5], [0, "#ffe0cf", 2.4]]) { g.shadowColor = "#ff2a14"; g.shadowBlur = b; g.strokeStyle = c; g.lineWidth = l; g.strokeText("Les Sept Larmes", w / 2, 122); }
    for (let i = 0; i < 7; i++) { g.shadowColor = "#2a8cff"; g.shadowBlur = 20; trace(g, LARME, w / 2 + (i - 3) * 62, 186, 44, "#8fd0ff"); }
  }) }));
  neon.position.set(-1.62, 3.06, MUR + 0.12);
  root.add(bobines, roue, neon);

  // ---- La table ----

  const feutre = paint(1024, 405, (g, w, h) => {
    const px = w / (RX * 2), X = x => w / 2 + x * px, Z = z => h - (TZ - z) * px;
    g.fillStyle = "#17643f"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { g.fillStyle = Math.random() < 0.5 ? "#1c6f4726" : "#0f4e3026"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const or = "#e2bd68"; g.strokeStyle = or; g.fillStyle = or; g.lineWidth = 3;
    g.beginPath(); g.ellipse(X(0), Z(TZ), (RX - 0.13) * px, (RZ - 0.13) * px, 0, PI, PI * 2); g.stroke();
    // Le texte suit l'arc, lisible de notre cote : ici, le croupier, c'est le visiteur.
    g.font = `700 40px ${TITRE}`; g.textAlign = "center"; g.textBaseline = "middle";
    const phrase = [..."LA MAISON GAGNE TOUJOURS"], rx = 0.86 * px, rz = 0.5 * px;
    phrase.forEach((l, i) => { const a = -PI / 2 + (i - (phrase.length - 1) / 2) * 0.092; g.save(); g.translate(X(0) + Math.cos(a) * rx, Z(TZ) + Math.sin(a) * rz); g.rotate(Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx)); g.fillText(l, 0, 0); g.restore(); });
    g.lineWidth = 4; g.beginPath(); g.arc(X(MX), Z(-0.05), 0.062 * px, 0, 7); g.stroke();
  });
  feutre.repeat.set(1 / (RX * 2), 1 / RZ); feutre.offset.set(0.5, 0);
  {
    const f = new THREE.Shape(); f.absellipse(0, 0, RX, RZ, 0, PI, false);
    const dessus = part(new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: false, curveSegments: 56 }), [new THREE.MeshStandardMaterial({ map: feutre, roughness: 0.94 }), new THREE.MeshStandardMaterial({ color: BOIS, roughness: 0.4 })], 0, H - 0.05, TZ);
    dessus.rotation.x = -PI / 2;
    root.add(dessus);
    const arc = new THREE.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => { const a = i / 48 * PI; return V(Math.cos(a) * (RX + 0.015), H - 0.005, TZ - Math.sin(a) * (RZ + 0.015)); }));
    pose("laque", new THREE.TubeGeometry(arc, 90, 0.042, 10), 0x4a1a12); pose("metal", new THREE.TubeGeometry(arc, 90, 0.011, 6), OR, 0, -0.052);
    pose("laque", bloc(RX * 2 + 0.1, 0.09, 0.07, 0.02), BOIS, 0, H - 0.075, TZ + 0.03); pose("laque", boite(1.7, 0.1, 0.5), BOIS2, 0, H - 0.1, TZ - 0.3);
    for (const x of [-0.62, 0.62]) { pose("laque", tube(0.1, 0.07, 0.46, 18), BOIS, x, 0.33, 0.26); pose("metal", tube(0.085, 0.085, 0.03, 18), OR, x, 0.52, 0.26); pose("laque", bloc(0.16, 0.08, 0.7, 0.03), BOIS, x, 0, 0.26); }
    // Sabot, bac a jetons de la maison, fente a billets, defausse.
    ici = new THREE.Matrix4().makeRotationY(0.62).setPosition(0.86, H, 0.2);
    dalle("laque", 0x14100f, -0.065, 0.065, [[-0.11, 0], [0.16, 0], [0.16, 0.13], [0.08, 0.13], [-0.11, 0.035]]); pose("metal", boite(0.134, 0.008, 0.02), OR, 0, 0.036, -0.108); pose("mat", boite(0.1, 0.02, 0.012), 0xb3261a, 0, 0.018, -0.114);
    ici = new THREE.Matrix4();
    pose("laque", bloc(0.68, 0.022, 0.15, 0.008), 0x14100f, 0.02, H, 0.455);
    [0xb3261a, 0x1c3f86, 0x17130f, 0xe9ddc0, 0xb3261a].forEach((c, i) => { for (let k = 0; k < 11; k++) pose("laque", tube(0.034, 0.034, 0.0098, 16), k % 4 === 3 ? 0xf3e9cf : c, -0.236 + i * 0.128, H + 0.034, 0.404 + k * 0.0102, PI / 2); });
    pose("metal", boite(0.2, 0.008, 0.075), OR, 0.56, H + 0.004, 0.42); pose("mat", boite(0.15, 0.009, 0.014), NOIR, 0.56, H + 0.0045, 0.42);
    pose("laque", boite(0.13, 0.05, 0.17), 0x5c0f0b, -0.93, H + 0.025, 0.13, 0, 0.6); pose("mat", boite(0.1, 0.012, 0.145), 0xfff6e0, -0.93, H + 0.052, 0.13, 0, 0.6);
    coule(root);
    const minimum = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshStandardMaterial({ roughness: 0.5, map: paint(320, 160, (g, w, h) => { g.fillStyle = "#14100f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d9a441"; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = "#f5dfa0"; g.textAlign = "center"; g.font = `700 38px ${TITRE}`; g.fillText("LA MAIN", w / 2, 58); g.font = `700 74px ${TITRE}`; g.fillText("50 000 $", w / 2, 124); }) }));
    minimum.position.set(-0.97, H + 0.05, 0.41); minimum.rotation.set(-0.35, 0.22, 0, "YXZ");
    root.add(minimum);
  }

  // ---- Le fauteuil et son petit mot ----

  const chaise = new THREE.Group(), ASSISE = 0.375;
  {
    const rouge = 0x6b0f1a, fonce = 0x470a12, r = 0.29, e = 0.05, a = 1.15, b = 0.03;
    pose("velours", bloc(0.6, 0.13, 0.54, 0.045, 4), rouge, 0, ASSISE - 0.13, 0.01); pose("velours", bloc(0.62, 0.08, 0.57, 0.02), fonce, 0, ASSISE - 0.2, 0);
    // Dossier enveloppant : un arc epais, capitonne.
    const s = new THREE.Shape(); s.absarc(0, 0, r + e, PI / 2 - a, PI / 2 + a, false); s.absarc(0, 0, r, PI / 2 + a, PI / 2 - a, true);
    pose("velours", new THREE.ExtrudeGeometry(s, { depth: 0.56, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 24 }).translate(0, 0, b).rotateX(-PI / 2), rouge, 0, ASSISE - 0.05, 0.02);
    pose("metal", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => { const t = PI / 2 - 1.2 + i / 24 * 2.4; return V(Math.cos(t) * 0.325, ASSISE + 0.575, 0.02 - Math.sin(t) * 0.325); })), 40, 0.012, 8), OR);
    for (let y = 0; y < 3; y++) for (let i = 0; i < 5 - y % 2; i++) { const t = PI / 2 + (i - (4 - y % 2) / 2) * 0.42; pose("metal", new THREE.SphereGeometry(0.0105, 8, 6), OR, Math.cos(t) * 0.262, ASSISE + 0.14 + y * 0.15, 0.02 - Math.sin(t) * 0.262); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) pose("metal", tube(0.013, 0.022, ASSISE - 0.19, 12), OR, x * 0.25, (ASSISE - 0.19) / 2, z * 0.22, z * -0.1, 0, x * 0.1);
    coule(chaise);
    root.add(chaise);
  }
  const mot = new THREE.Group();
  {
    const art = paint(256, 176, (g, w, h) => { g.fillStyle = "#fff4d6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d8c594"; g.lineWidth = 3; for (let y = 48; y < h; y += 34) { g.beginPath(); g.moveTo(14, y + 9); g.lineTo(w - 14, y + 9); g.stroke(); } g.fillStyle = "#1d2f4a"; g.font = `400 42px ${BELLE}`; g.textAlign = "center"; g.fillText("Touche pas", w / 2, 66); g.fillText("à ma chaise", w / 2, 116); g.font = `400 30px ${BELLE}`; g.fillText("G.", w - 40, 158); });
    const m = new THREE.MeshStandardMaterial({ map: art, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x4a4230 });
    for (const y of [0, PI]) { const p = part(new THREE.PlaneGeometry(0.22, 0.151).translate(0, -0.0755, 0), m, 0, 0.133, 0); p.rotation.set(-0.5, y, 0, "YXZ"); mot.add(p); }
    root.add(mot);
  }

  // ---- La lampe ----

  const lampe = new THREE.Group();
  lampe.position.set(0, 3.7, 0.12);
  {
    const L = -1.42;
    pose("metal", tube(0.007, 0.007, 1.5, 6), 0x8a6a2c, 0, L / 2, 0); pose("metal", tube(0.05, 0.03, 0.1, 18), OR, 0, L + 0.08, 0);
    pose("laque", lathe([[0.03, 0.06], [0.1, 0.045], [0.2, -0.02], [0.29, -0.13], [0.3, -0.155], [0.288, -0.15], [0.19, -0.035], [0.09, 0.03], [0.03, 0.045]].reverse(), 40), 0x0f5138, 0, L, 0);
    pose("metal", new THREE.TorusGeometry(0.3, 0.008, 8, 48), OR, 0, L - 0.152, 0, PI / 2); pose("lueur", new THREE.SphereGeometry(0.062, 18, 12), 0xfff0c4, 0, L - 0.07, 0);
    coule(lampe, false);
    // Le faisceau : un voile peint, bords fondus, toujours face a nous.
    const faisceau = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.5), new THREE.MeshBasicMaterial({ map: paint(128, 128, (g, w, h) => {
      for (let y = 0; y < h; y++) {
        const k = y / h, l = mix(0.11, 0.48, k) * w, c = g.createLinearGradient(w / 2 - l, 0, w / 2 + l, 0), f = 0.34 * (1 - k) ** 1.5;
        for (const [t, a] of [[0, 0], [0.25, 0.3], [0.5, 1], [0.75, 0.3], [1, 0]]) c.addColorStop(t, `rgba(255,206,128,${(a * f).toFixed(3)})`);
        g.fillStyle = c; g.fillRect(0, y, w, 1);
      }
    }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    faisceau.position.y = L - 0.9;
    lampe.add(faisceau);
    root.add(lampe);
  }
  const spot = new THREE.SpotLight(0xffd39a, 8.6, 9, 1.02, 0.75, 1);
  spot.position.set(0, -1.49, 0.02);
  spot.target.position.set(0, -3.7, -0.3);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.012; spot.shadow.radius = 5;
  spot.shadow.camera.near = 0.2; spot.shadow.camera.far = 8;
  lampe.add(spot, spot.target);
  let elan = 0, elanV = 0;

  // ---- Verre, jetons, cartes, billets ----

  const verre = new THREE.Group(), VERRE = V(0.46, H, -0.13);
  {
    const v = new THREE.Mesh(lathe([[0, 0.004], [0.032, 0.004], [0.036, 0.1], [0.039, 0.1], [0.036, 0], [0, 0]], 24), new THREE.MeshStandardMaterial({ color: 0xdfeee8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
    const glace = part(boite(0.026, 0.026, 0.026), new THREE.MeshStandardMaterial({ color: 0xf2d9b0, roughness: 0.1 }), 0.004, 0.055, 0.004, false);
    glace.rotation.set(0.4, 0.6, 0.2);
    v.castShadow = true;
    verre.add(part(tube(0.031, 0.0335, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0xa8560f, roughness: 0.15, emissive: 0x3a1802 }), 0, 0.03, 0, false), glace, v);
    root.add(verre);
  }

  const JETONS = 40, HJ = 0.0112, RJ = 0.034;
  const jetons = Array.from({ length: JETONS }, () => ({ p: V(0, -9, 0), ry: rnd(0, 6) }));
  const marque = mergeGeometries([new THREE.TorusGeometry(RJ * 0.62, 0.0014, 5, 20).rotateX(PI / 2).translate(0, HJ * 0.47, 0), ...Array.from({ length: 6 }, (_, i) => boite(0.011, HJ * 0.96, 0.004).translate(0, 0, RJ - 0.0012).rotateY(i * PI / 3))].map(g => g.toNonIndexed()));
  const jetonM = new THREE.InstancedMesh(tube(RJ, RJ, HJ * 0.94), new THREE.MeshStandardMaterial({ roughness: 0.42 }), JETONS), marqueM = new THREE.InstancedMesh(marque, new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.5 }), JETONS);
  marqueM.instanceMatrix = jetonM.instanceMatrix;
  jetonM.castShadow = jetonM.receiveShadow = true;
  jetonM.frustumCulled = marqueM.frustumCulled = false;
  jetons.forEach((_, i) => jetonM.setColorAt(i, teinte.set([0xb3261a, 0x1c3f86, 0x1a1512][i % 3])));
  root.add(jetonM, marqueM);

  const RANGS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], SORTES = "♠♥♣♦", CW = 0.128, CH = 0.18;
  const planche = paint(1664, 720, g => {
    g.textAlign = "center"; g.textBaseline = "middle"; g.strokeStyle = "#b9ad90"; g.lineWidth = 3;
    for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) {
      const x = r * 128, y = s * 180;
      g.fillStyle = "#fffaf0"; g.fillRect(x, y, 128, 180); g.strokeRect(x + 1.5, y + 1.5, 125, 177);
      g.fillStyle = s % 2 ? "#c22018" : "#14181b"; g.font = "80px Arial, sans-serif"; g.fillText(SORTES[s] + "\ufe0e", x + 64, y + 94);
      g.font = "700 46px 'Barlow Condensed', Arial, sans-serif";
      for (const t of [0, PI]) { g.save(); g.translate(x + 64, y + 90); g.rotate(t); g.fillText(RANGS[r], -38, -60); g.restore(); }
    }
  });
  const dosArt = paint(128, 180, (g, w, h) => { g.fillStyle = "#fff9e8"; g.fillRect(0, 0, w, h); g.fillStyle = "#b3261a"; g.fillRect(9, 9, w - 18, h - 18); g.beginPath(); g.rect(9, 9, w - 18, h - 18); g.clip(); g.strokeStyle = "#f5dfa0"; g.lineWidth = 2.5; for (let i = -12; i < 18; i++) { g.beginPath(); g.moveTo(i * 16, 9); g.lineTo(i * 16 + 160, h - 9); g.moveTo(i * 16 + 160, 9); g.lineTo(i * 16, h - 9); g.stroke(); } });
  const faceM = new THREE.MeshStandardMaterial({ map: planche, roughness: 0.55 }), dosM = new THREE.MeshStandardMaterial({ map: dosArt, roughness: 0.55 }), dosGeo = new THREE.PlaneGeometry(CW, CH).rotateX(PI / 2);
  const cartes = Array.from({ length: 14 }, () => {
    const g = new THREE.Group(), f = new THREE.PlaneGeometry(CW, CH).rotateX(-PI / 2);
    g.add(part(f, faceM), part(dosGeo, dosM));
    g.rotation.order = "YXZ"; g.position.y = -1; g.userData.f = f; // sous le plancher : deja pretes quand la partie commence
    root.add(g);
    return g;
  });
  const peint = (c, r, s) => { const u = c.userData.f.attributes.uv, x0 = (r - 1) / 13, x1 = r / 13, y1 = 1 - s / 4, y0 = y1 - 0.25; [[x0, y1], [x1, y1], [x0, y0], [x1, y0]].forEach(([a, b], i) => u.setXY(i, a, b)); u.needsUpdate = true; };

  const BILLETS = 46, billetArt = paint(256, 116, (g, w, h) => {
    g.fillStyle = "#a8d2a4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#245f3c"; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, h - 18); g.lineWidth = 2; g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#245f3c"; g.beginPath(); g.ellipse(w / 2, h / 2, 36, 40, 0, 0, 7); g.fill(); trace(g, SEPT, w / 2, h / 2, 56, "#cfe8c6");
    g.fillStyle = "#245f3c"; g.font = "700 34px 'Barlow Condensed', Arial"; g.textAlign = "center"; for (const [x, y] of [[46, 44], [w - 46, 44], [46, h - 20], [w - 46, h - 20]]) g.fillText("100", x, y);
  });
  const billetGeo = new THREE.PlaneGeometry(0.168, 0.074, 6, 1).rotateX(-PI / 2);
  { const p = billetGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.006 * Math.cos(p.getX(i) * 28.6) + 0.004 * Math.sin(p.getX(i) * 40)); billetGeo.computeVertexNormals(); }
  const billetM = new THREE.InstancedMesh(billetGeo, new THREE.MeshStandardMaterial({ map: billetArt, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x16301c }), BILLETS);
  billetM.castShadow = billetM.receiveShadow = true;
  billetM.frustumCulled = false;
  root.add(billetM);
  // mode : 0 range, 1 en l'air, 2 pose, 3 pousse vers la fente.
  const billets = Array.from({ length: BILLETS }, () => ({ p: V(0, -9, 0), a: V(), b: V(), r: new THREE.Euler(0, 0, 0, "YXZ"), t: 0, d: 1, mode: 0, haut: 0, ph: 0, y1: 0, e: 1 }));
  const liasse = new THREE.Group();
  { const m = new THREE.MeshStandardMaterial({ map: billetArt, roughness: 0.8 }), t = new THREE.MeshStandardMaterial({ color: 0x9cc79a, roughness: 0.9 }); liasse.add(part(boite(0.168, 0.03, 0.074), [t, t, m, m, t, t]), part(boite(0.03, 0.033, 0.077), new THREE.MeshStandardMaterial({ color: 0xf5dfa0, roughness: 0.7 }))); liasse.visible = false; root.add(liasse); }

  // ---- Le corps : quinze os remis a plat, puis poses par calcul ----

  // Ordre des os dans le modele : bassin, dos, tete, bras gauche (3), bras droit (3), jambe gauche (3), jambe droite (3).
  let peau = null;
  modele.traverse(o => { if (o.isSkinnedMesh) peau = o; });
  // Dans le modele, au repos, les mains sont soudees aux hanches : la veste s'etirait des qu'il levait un bras.
  // Les lambeaux de veste restes avec la main reviennent au corps, puis on coupe la soudure (0,07 m sous l'aisselle et plus bas).
  function decolle(geo) {
    const { position: pos, skinIndex: si, skinWeight: sw } = geo.attributes, ix = geo.index.array, n = pos.count, BAS = 1.07;
    const camp = i => { let m = 0, b = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > m) { m = w; b = si.getComponent(i, k); } } return b < 3 || b > 8 ? 0 : b < 6 ? 1 : 2; };
    const camps = Uint8Array.from({ length: n }, (_, i) => camp(i)), par = new Int32Array(n), vus = new Map(), taille = new Int32Array(n);
    const pont = t => { const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]]; return (camps[a] !== camps[b] || camps[b] !== camps[c]) && Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) < BAS; };
    const chef = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < n; i++) { const c = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => Math.round(v * 1e4)).join(); if (!vus.has(c)) vus.set(c, i); par[i] = vus.get(c); }
    for (let t = 0; t < ix.length; t += 3) if (!pont(t)) for (const k of [1, 2]) par[chef(ix[t + k])] = chef(ix[t]);
    for (let i = 0; i < n; i++) taille[chef(i)]++;
    const seuls = [], hanches = [];
    for (let i = 0; i < n; i++) if (taille[chef(i)] < 200) { if (camps[i]) seuls.push(i); } else if (!camps[i] && pos.getY(i) < BAS && Math.abs(pos.getX(i)) > 0.1) hanches.push(i);
    for (const i of seuls) {
      let mieux = -1, dm = 9;
      for (const j of hanches) { const e = (pos.getX(i) - pos.getX(j)) ** 2 + (pos.getY(i) - pos.getY(j)) ** 2 + (pos.getZ(i) - pos.getZ(j)) ** 2; if (e < dm) { dm = e; mieux = j; } }
      for (let k = 0; k < 4; k++) { si.setComponent(i, k, si.getComponent(mieux, k)); sw.setComponent(i, k, sw.getComponent(mieux, k)); }
      camps[i] = 0;
    }
    const garde = [];
    for (let t = 0; t < ix.length; t += 3) if (!pont(t)) garde.push(ix[t], ix[t + 1], ix[t + 2]);
    geo.setIndex(garde);
  }
  decolle(peau.geometry);
  const corps = new THREE.Group(), O = [], os = [], Q = [], P = [], parent = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13];
  peau.skeleton.boneInverses.forEach((m, i) => { O[i] = V().setFromMatrixPosition(poseM.copy(m).invert()); os[i] = new THREE.Bone(); Q[i] = new THREE.Quaternion(); P[i] = V(); });
  os.forEach((b, i) => { b.position.copy(O[i]); if (i) { b.position.sub(O[parent[i]]); os[parent[i]].add(b); } });
  peau.removeFromParent();
  peau.position.set(0, 0, 0); peau.rotation.set(0, 0, 0); peau.scale.setScalar(1);
  corps.add(os[0], peau);
  corps.updateMatrixWorld(true);
  peau.bind(new THREE.Skeleton(os), new THREE.Matrix4());
  peau.frustumCulled = false; peau.castShadow = peau.receiveShadow = true;
  root.add(corps); // cache derriere le mur jusqu'a la premiere visite : la carte graphique le connait deja quand il entre

  const POING = 0.082, MAXBRAS = 0.548; // le bras vise le creux du poing, pas le poignet
  // Le corps : place au sol, direction, puis le bassin par rapport a cette place.
  const ca = { x: 0, z: -9, cap: 0, hx: 0, hy: 0.75, hz: 0, roul: 0, lace: 0, y: 0.75 };
  // Chaque valeur visee a sa valeur lissee, en v.
  const buste = { p: 0.05, y: 0, r: 0, bp: 0, vp: 0.05, vy: 0, vr: 0, vb: 0, plus: 0 };
  const tete = { p: 0, y: 0, r: 0, vp: 0, vy: 0, vr: 0, penche: 0 };
  const oeil = V(0, 1.4, 4), regard = V(0, 1.2, 3);
  // w = 1 : le bras balance avec la marche. w = 0 : le poing est en p, dans le decor.
  const bras = (nom, s, i) => ({ nom, s, i, p: V(), poing: V(), bal: null, w: 1, vw: 1, pw: 1, rou: 0, n: 0, ep: 0, vep: 0 });
  const G = bras("G", 1, 3), D = bras("D", -1, 6);
  const pieds = [1, -1].map(s => ({ s, x: 0, z: 0, cap: 0, haut: 0, bas: 0 }));
  let assis = 0, souffle = 0, parle = 0, marcheV = 0;

  const e1 = new THREE.Euler(0, 0, 0, "YXZ"), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), t6 = V(), bas1 = V();
  const euler = (q, p, y, r) => q.setFromEuler(e1.set(p, y, r, "YXZ"));
  const repere = (q, dir, axe) => { t5.crossVectors(axe, dir).normalize(); t6.crossVectors(dir, t5).normalize(); return q.setFromRotationMatrix(m1.makeBasis(t6, dir, t5)); };
  const repos = [];
  for (const [a, n] of [[3, -1], [6, -1], [9, 1], [12, 1]]) for (const i of [a, a + 1]) { const dir = O[i + 1].clone().sub(O[i]), l = dir.length(); repos[i] = { q: repere(new THREE.Quaternion(), dir.normalize(), V(n, 0, 0)).invert(), l }; }
  // Deux os vers une cible ; le coude ou le genou pousse vers « pole ». Tout est dans le repere du corps. Rend la direction du second os.
  function membre(i, but, pole, rallonge) {
    const l1 = repos[i].l, l2 = repos[i + 1].l + rallonge, st = t1.copy(but).sub(P[i]), loin = clamp(st.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002);
    st.normalize();
    const pp = t2.copy(pole).addScaledVector(st, -pole.dot(st)).normalize(), x = (l1 * l1 - l2 * l2 + loin * loin) / (2 * loin), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const axe = t3.crossVectors(pp, st).normalize(), haut = t4.copy(st).multiplyScalar(x).addScaledVector(pp, h), bas = bas1.copy(st).multiplyScalar(loin).sub(haut).normalize();
    P[i + 1].copy(P[i]).add(haut);
    Q[i].copy(repere(q1, haut.normalize(), axe)).multiply(repos[i].q);
    Q[i + 1].copy(repere(q1, bas, axe)).multiply(repos[i + 1].q);
    P[i + 2].copy(P[i + 1]).addScaledVector(bas, repos[i + 1].l);
    return bas;
  }
  const versCorps = (v, out) => { const c = Math.cos(ca.cap), s = Math.sin(ca.cap), x = v.x - ca.x, z = v.z - ca.z; return out.set(c * x - s * z, v.y, s * x + c * z); };
  const versMonde = (v, out) => { const c = Math.cos(ca.cap), s = Math.sin(ca.cap), x = v.x, z = v.z; return out.set(ca.x + c * x + s * z, v.y, ca.z - s * x + c * z); };
  // La cheville, quand le pied roule sur la pointe (bas > 0) ou le talon (bas < 0).
  const cheville = (f, out) => {
    const zp = f.bas > 0 ? 0.105 : -0.055, c = Math.cos(f.bas), s = Math.sin(f.bas), y = 0.126 * c + zp * s, z = zp + 0.126 * s - zp * c;
    return out.set(f.x + Math.sin(f.cap) * z, y + f.haut, f.z + Math.cos(f.cap) * z);
  };
  const epaule = V(), but = V(), pole = V(), av = V(), chG = V(), chD = V();
  const penche = plus => {
    euler(Q[0], buste.vb + plus * 0.3, ca.lace, ca.roul); P[0].set(ca.hx, ca.y, ca.hz);
    Q[1].copy(Q[0]).multiply(euler(q2, buste.vp + plus * 0.7 + Math.sin(souffle * 1.7) * 0.008, buste.vy, buste.vr - ca.roul));
    P[1].copy(O[1]).sub(O[0]).applyQuaternion(Q[0]).add(P[0]);
  };

  function squelette(dt, net = false) {
    souffle += dt;
    const k = net ? 200 : 1, sf = Math.sin(souffle * 1.7);
    // Le regard : la tete suit un point, le dos l'aide un peu.
    versCorps(regard, but).sub(P[2]);
    const ty = Math.atan2(but.x, but.z), tp = -Math.atan2(but.y - 0.12, Math.hypot(but.x, but.z));
    tete.vy = near(tete.vy, clamp(ty, -1.15, 1.15), 7 * k, dt); tete.y = near(tete.y, tete.vy, 9 * k, dt);
    tete.vp = near(tete.vp, clamp(tp, -0.5, assis > 0.9 ? 0.36 : 0.5) + tete.penche, 7 * k, dt); tete.p = near(tete.p, tete.vp, 9 * k, dt);
    tete.r = near(tete.r, tete.vr + (parle > 0 ? Math.sin(souffle * 2.6) * 0.07 : 0), 5 * k, dt);
    buste.vp = near(buste.vp, buste.p, 6 * k, dt); buste.vy = near(buste.vy, buste.y + tete.y * 0.16, 5 * k, dt); buste.vr = near(buste.vr, buste.r, 5 * k, dt); buste.vb = near(buste.vb, buste.bp, 6 * k, dt);

    corps.position.set(ca.x, 0, ca.z); corps.rotation.y = ca.cap;
    // Hauteur du bassin : jamais plus haut que ce que les jambes permettent.
    versCorps(cheville(pieds[0], chG), chG); versCorps(cheville(pieds[1], chD), chD);
    let hy = ca.hy;
    if (assis < 0.02) for (const [c, s] of [[chG, 1], [chD, -1]]) { const h = Math.hypot(c.x - s * 0.108 - ca.hx, c.z - ca.hz); hy = Math.min(hy, c.y + Math.sqrt(Math.max(0.01, 0.3937 - h * h)) + 0.006); }
    ca.y = near(ca.y, hy, (assis > 0.02 ? 60 : 26) * k, dt);

    // Le dos se penche tout seul quand une main va loin.
    let voulu = 0;
    for (const m of [G, D]) if (!m.w) for (let e = 0; e < 0.75; e += 0.075) {
      penche(e); epaule.copy(O[m.i]).sub(O[1]).applyQuaternion(Q[1]).add(P[1]);
      if (epaule.distanceTo(versCorps(m.p, but)) < MAXBRAS - 0.012) break;
      voulu = Math.max(voulu, e + 0.075);
    }
    buste.plus = near(buste.plus, voulu, 9 * k, dt);
    penche(buste.plus);
    P[2].copy(O[2]).sub(O[1]).applyQuaternion(Q[1]).add(P[1]);
    euler(Q[2], tete.p + (parle > 0 ? Math.sin(souffle * 7.3) * 0.055 + Math.sin(souffle * 4.1) * 0.03 : 0) + sf * 0.006, tete.y, tete.r);

    // Les bras. En marche ils balancent a l'oppose des jambes, sinon le poing va ou on lui dit.
    for (const m of [G, D]) {
      const i = m.i;
      m.vw = near(m.vw, m.w, 7 * k, dt); m.pw = near(m.pw, m.w, 7 * k, dt); m.vep = near(m.vep, m.ep, 9 * k, dt);
      P[i].copy(O[i]).sub(O[1]).applyQuaternion(Q[1]).add(P[1]); P[i].y += m.vep + sf * 0.003;
      const oppose = m.s > 0 ? chD : chG, bal = clamp((oppose.z - ca.hz) / 0.24, -1, 1) * 0.42 * clamp(marcheV / 0.5, 0, 1) + 0.07;
      av.set(m.s * 0.072 + P[i].x, P[i].y - 0.532 * Math.cos(bal), P[i].z + 0.532 * Math.sin(bal) + 0.035);
      m.bal ||= av.clone(); m.bal.set(av.x, av.y, near(m.bal.z, av.z, 16 * k, dt));
      versCorps(m.p, but).lerp(m.bal, m.vw);
      pole.set(m.s * mix(0.62, 0.12, m.pw), mix(-0.62, -0.1, m.pw), mix(-0.5, -1, m.pw)).normalize();
      const bas = membre(i, but, pole, POING), r = m.rou * (1 - m.pw) * m.s;
      Q[i + 1].premultiply(q2.setFromAxisAngle(bas, r * 0.45));
      Q[i + 2].copy(Q[i + 1]).premultiply(q2.setFromAxisAngle(bas, r * 0.55));
      versMonde(but.copy(P[i + 2]).addScaledVector(bas, POING), m.poing);
    }
    // Les jambes.
    for (const [f, c, i] of [[pieds[0], chG, 9], [pieds[1], chD, 12]]) {
      const cap = tour(ca.cap, f.cap);
      P[i].copy(O[i]).sub(O[0]).applyQuaternion(Q[0]).add(P[0]);
      membre(i, c, pole.set(Math.sin(cap * 0.6) + f.s * 0.1, 0.12, Math.cos(cap * 0.6)).normalize(), 0);
      euler(Q[i + 2], f.bas, cap, 0);
    }
    os[0].position.copy(P[0]); os[0].quaternion.copy(Q[0]);
    for (let i = 1; i < 15; i++) { os[i].quaternion.copy(Q[parent[i]]).invert().multiply(Q[i]); if (i === 3 || i === 6) os[i].position.copy(P[i]).sub(P[1]).applyQuaternion(q1.copy(Q[1]).invert()); }
  }

  // ---- Le metteur en scene : des generateurs. « yield 0.5 » attend une demi-seconde, « yield » attend une image ----

  let T = 0, pasT = 1 / 60, fils = [];
  const lance = g => { const f = { g, a: T, fini: false }; fils.push(f); return f; };
  function tisse() {
    for (const f of [...fils]) while (T >= f.a && !f.fini) { const r = f.g.next(); if (r.done) f.fini = true; else if (r.value > 0) f.a += r.value; else { f.a = T; break; } }
    fils = fils.filter(f => !f.fini);
  }
  function* anime(duree, f) { const t0 = T; while (T < t0 + duree) { f((T - t0) / duree); yield; } f(1); }
  function* ensemble(...l) { const r = l.map(lance); while (r.some(f => !f.fini)) yield; }
  const vois = (x, y, z) => regard.set(x, y, z), voisNous = () => regard.copy(oeil);
  function* va(m, x, y, z, duree = 0.5, arc = 0.05, rou = m.rou) {
    if (m.vw > 0.01) m.p.copy(m.poing);
    m.w = m.vw = 0;
    const n = ++m.n, a = m.p.clone(), r0 = m.rou, b = V(x, y, z);
    yield* anime(duree, k => { if (n !== m.n) return; const e = doux(k); m.p.lerpVectors(a, b, e); m.p.y += Math.sin(PI * e) * arc; m.rou = mix(r0, rou, e); });
  }
  const lache = () => { for (const m of [G, D]) { m.n++; m.w = 1; } };
  const RY = H + 0.047, reposG = (t = 0.55) => va(G, 0.2, RY, -0.27, t, 0.04, 1.1), reposD = (t = 0.55) => va(D, -0.2, RY, -0.27, t, 0.04, 1.1);

  // La marche. Chaque pied est pose a un endroit fixe du chemin et n'en bouge plus avant de se lever.
  const place = (x, z, cap) => { Object.assign(ca, { x, z, cap, hx: 0, hz: 0, hy: 0.75, y: 0.75 }); for (const f of pieds) Object.assign(f, { x: x + Math.cos(cap) * f.s * 0.1, z: z - Math.sin(cap) * f.s * 0.1, cap, haut: 0, bas: 0 }); };
  function* marche(points, vite) {
    const c = new THREE.CatmullRomCurve3(points.map(([x, z]) => V(x, 0, z)), false, "centripetal"), L = c.getLength(), N = Math.max(2, Math.round(L / 0.37)), pas = L / N, a = 0.62 * pas;
    const pt = V(), tg = V(), traces = new Map(), cap0 = ca.cap, depart = pieds.map(f => ({ x: f.x, z: f.z, cap: f.cap }));
    const empreinte = (k, i) => {
      if (k <= 0) return depart[i];
      const cle = k * 2 + i;
      if (!traces.has(cle)) { const u = Math.min(1, k * pas / L), s = pieds[i].s; c.getPointAt(u, pt); c.getTangentAt(u, tg); const cap = Math.atan2(tg.x, tg.z); traces.set(cle, { x: pt.x + Math.cos(cap) * s * 0.088, z: pt.z - Math.sin(cap) * s * 0.088, cap: cap + s * 0.09 }); }
      return traces.get(cle);
    };
    for (let s = 0; s < L;) {
      marcheV = near(marcheV, vite * Math.min(1, 0.32 + s / 0.35, 0.16 + Math.sqrt(L - s) / 0.72), 8, pasT);
      s = Math.min(L, s + Math.max(0.08, marcheV) * pasT);
      const amp = clamp(marcheV / 0.55, 0, 1), ph = PI * s / pas;
      pieds.forEach((f, i) => {
        const k = Math.floor((s / pas - i) / 2) * 2 + i, r = s - k * pas, dernier = k + 2 > N, debut = k < 0 ? 0 : k * pas + a, fin = dernier ? L : (k + 2) * pas - a;
        let u;
        if (r <= a && k >= 0) { u = 0; f.bas = k >= N ? 0 : 0.52 * ease((r / a - 0.35) / 0.65) * amp; }
        else if (s >= fin) { u = 1; f.bas = dernier ? 0 : -0.26 * ease((((k + 2) * pas - s) / a - 0.45) / 0.55) * amp; }
        else { u = clamp((s - debut) / Math.max(0.0001, fin - debut), 0, 1); f.bas = mix(k < 0 ? 0 : 0.52, dernier ? 0 : -0.26, ease(u * 1.15)) * amp; }
        const A = empreinte(k, i), B = empreinte(k + 2, i), e = u * u * (3 - 2 * u), l = Math.hypot(B.x - A.x, B.z - A.z);
        f.x = mix(A.x, B.x, e); f.z = mix(A.z, B.z, e); f.cap = A.cap + tour(A.cap, B.cap) * e; f.haut = Math.sin(PI * u) * Math.min(0.055, l * 0.12);
      });
      c.getPointAt(s / L, pt); c.getTangentAt(s / L, tg);
      ca.x = pt.x; ca.z = pt.z; ca.cap = cap0 + tour(cap0, Math.atan2(tg.x, tg.z)) * ease(s / Math.min(0.4, L));
      ca.hx = Math.cos(ph) * 0.02 * amp; ca.roul = -Math.cos(ph) * 0.03 * amp; ca.lace = -Math.sin(ph) * 0.09 * amp; buste.r = Math.cos(ph) * 0.025 * amp;
      yield;
    }
    marcheV = ca.hx = ca.roul = ca.lace = buste.r = 0;
  }
  // Pietiner jusqu'a une place et une direction, un pied apres l'autre.
  function* tourne(x, z, cap, duree, n = 2) {
    const x0 = ca.x, z0 = ca.z, c0 = ca.cap, dc = tour(c0, cap), depart = pieds.map(f => ({ ...f })), premier = dc > 0 ? 0 : 1;
    const plan = Array.from({ length: n }, (_, i) => { const f = (premier + i) % 2, k = i >= n - 2 ? 1 : (i + 1) / (n - 1), c = c0 + dc * k, s = pieds[f].s; return { f, x: mix(x0, x, k) + Math.cos(c) * s * 0.1, z: mix(z0, z, k) - Math.sin(c) * s * 0.1, cap: c }; });
    yield* anime(duree, t => {
      const e = doux(t); ca.x = mix(x0, x, e); ca.z = mix(z0, z, e); ca.cap = c0 + dc * e; ca.hx = Math.sin(t * PI * n) * 0.018 * (premier ? 1 : -1);
      const ou = depart.map(f => ({ x: f.x, z: f.z, cap: f.cap, haut: 0, bas: 0 }));
      plan.forEach((p, i) => { const u = clamp(t * n - i, 0, 1), f = ou[p.f], g = ease(u); f.x = mix(f.x, p.x, g); f.z = mix(f.z, p.z, g); f.cap += tour(f.cap, p.cap) * g; if (u > 0 && u < 1) f.haut = Math.sin(PI * u) * 0.045; });
      pieds.forEach((f, i) => Object.assign(f, ou[i]));
    });
    ca.hx = 0;
  }

  // ---- Les objets qu'il manipule ----

  const pile = [], mise = [], reserve = jetons.map((_, i) => i);
  let tenus = [], motEn = null, liasseEn = null, boire = 0, bosse = 0;
  const placePile = n => { const c = Math.floor(n / 6); return V(-0.6 + (c % 3) * 0.078 + (c > 2 ? 0.04 : 0), H + HJ * (0.5 + n % 6), -0.13 - (c % 2) * 0.05 + (c > 2 ? 0.08 : 0)); };
  const placeMise = n => V(MX + ((n * 7) % 5 - 2) * 0.0016, H + HJ * (0.5 + n), -0.05 + ((n * 3) % 5 - 2) * 0.0016);
  const secoue = f => { bosse = Math.max(bosse, f); elanV += rnd(0.5, 0.9) * f * (Math.random() < 0.5 ? -1 : 1); };
  function* glisse(p, b, duree, arc = 0) { const a = p.clone(); yield* anime(duree, k => { const e = doux(k); p.lerpVectors(a, b, e); p.y += Math.sin(PI * e) * arc; }); }
  function* tasse(id, attente, duree) { yield attente; yield* glisse(jetons[id].p, placePile(pile.indexOf(id)), duree, 0.05); }
  function* livre(n) { // la maison pousse des jetons vers lui
    const l = [];
    for (let i = 0; i < n && reserve.length && pile.length < 24; i++) { const id = reserve.pop(); jetons[id].p.set(rnd(-0.2, 0.26), H + 0.05, 0.42); pile.push(id); l.push(tasse(id, i * 0.045, 0.55)); }
    boom(0.08, 210, 0.09);
    yield* ensemble(...l);
  }
  function* encaisse() { // la maison ramasse la mise
    yield* ensemble(...mise.splice(0).map(function* (id, i) { yield (i % 3) * 0.05; yield* glisse(jetons[id].p, V(rnd(-0.2, 0.26), H + 0.045, 0.41), 0.5, 0.02); jetons[id].p.y = -9; reserve.push(id); }));
  }

  let siennes = [], maison = [], paquet = [], prochaine = 0;
  const DEFAUSSE = V(-0.93, H + 0.07, 0.13);
  const valeur = l => { let t = 0, as = 0; for (const c of l) { t += Math.min(10, c.r); if (c.r === 1) as++; } return as && t + 10 <= 21 ? t + 10 : t; };
  const pioche = () => paquet.splice(Math.floor(Math.random() * paquet.length), 1)[0];
  // De vraies mains, avec de vraies regles. On rebrasse jusqu'a tomber sur l'issue voulue : la maison gagne, presque toujours.
  function donne(gagne) {
    for (let i = 0; i < 400; i++) {
      paquet = Array.from({ length: 52 }, (_, c) => ({ r: c % 13 + 1, s: Math.floor(c / 13) }));
      const moi = [pioche(), pioche()], lui = [pioche(), pioche()], tetu = Math.random() < 0.3 ? 18 : 17;
      while (valeur(moi) < tetu) moi.push(pioche());
      const creve = valeur(moi) > 21;
      if (!creve) while (valeur(lui) < 17) lui.push(pioche());
      const a = valeur(moi), b = valeur(lui);
      if (!creve && a === b || moi.length > 5 || lui.length > 5) continue;
      if ((!creve && (b > 21 || a > b)) === gagne && (moi.length > 2 || Math.random() < 0.35)) return { moi, lui, creve };
    }
    return { moi: [{ r: 10, s: 0 }, { r: 6, s: 1 }, { r: 13, s: 2 }], lui: [{ r: 9, s: 3 }, { r: 8, s: 0 }], creve: true };
  }
  const placeCarte = (camp, i) => camp ? V(-0.07 + i * 0.137, H + 0.003 + i * 0.0012, 0.215) : V(-0.06 + i * 0.066, H + 0.003 + i * 0.0013, -0.19 + i * 0.008);
  function* sert(camp, i, c, cachee) {
    const m = cartes[prochaine++ % cartes.length], a = V(0.79, H + 0.03, 0.09), b = placeCarte(camp, i), yaw = rnd(-0.06, 0.06) + (camp ? 0 : -0.05 + i * 0.05);
    peint(m, c.r, c.s); m.visible = true; (camp ? maison : siennes).push(m);
    boom(0.035, 420, 0.05);
    yield* anime(0.42, k => { const e = doux(k); m.position.lerpVectors(a, b, e); m.position.y += Math.sin(PI * e) * 0.075; m.rotation.set(0, mix(0.62, yaw, e), cachee ? PI : PI * (1 - seg(k, 0.25, 0.85))); });
  }
  function* devoile(m) { const y = m.position.y; yield* anime(0.36, k => { m.rotation.z = PI * (1 - doux(k)); m.position.y = y + Math.sin(PI * k) * 0.075; }); }
  function* ramasseCartes() {
    yield* ensemble(...[...siennes, ...maison].map(function* (m, i) { yield i * 0.03; const a = m.position.clone(), r = m.rotation.y, z0 = m.rotation.z; yield* anime(0.5, k => { const e = doux(k); m.position.lerpVectors(a, DEFAUSSE, e); m.position.y += Math.sin(PI * e) * 0.09; m.rotation.set(0, mix(r, 0.5, e), mix(z0, PI, seg(k, 0.1, 0.8))); }); m.visible = false; }));
    siennes = []; maison = [];
  }

  // Un billet en l'air : il monte, papillonne, puis se pose a plat sur le tapis.
  let suivant = 0, couche = 0;
  const libre = (x, z) => z < TZ - 0.17 && (x / (RX - 0.17)) ** 2 + ((TZ - z) / (RZ - 0.17)) ** 2 < 1 && Math.hypot(x - VERRE.x, z - VERRE.z) > 0.13 && Math.hypot(x - 0.86, z - 0.2) > 0.22 && Math.hypot(x + 0.93, z - 0.13) > 0.2;
  function envoie(x0, y0, z0, haut, duree) {
    const b = billets[suivant++ % BILLETS];
    let x, z; do { x = rnd(-0.85, 0.72); z = rnd(-0.3, 0.31); } while (!libre(x, z));
    b.a.set(x0, y0, z0); b.b.set(x, H + 0.012 + (couche++ % 46) * 0.0011, z);
    Object.assign(b, { t: 0, d: duree, haut, ph: rnd(0, 6), y1: rnd(-PI, PI), mode: 1, e: 1 });
  }
  function* avale() { // la maison pousse les billets dans la fente
    yield* ensemble(...billets.filter(b => b.mode === 2).map(function* (b, i) {
      yield i * 0.022;
      b.mode = 3; const a = b.p.clone(), r = b.r.y;
      yield* anime(0.42, k => { const e = doux(k); b.p.set(mix(a.x, 0.56, e), mix(a.y, H + 0.02, e) + Math.sin(PI * e) * 0.03, mix(a.z, 0.42, e)); b.r.set(0, r + tour(r, 0) * e, 0); b.e = 1 - seg(k, 0.82, 1); });
      b.mode = 0;
    }));
    couche = 0;
  }

  // ---- Ses gestes ----

  function* appelle() { // deux petits coups sur le tapis : « carte »
    yield* va(D, -0.17, RY + 0.05, -0.16, 0.3, 0.02, 1.1);
    for (let i = 0; i < 2; i++) { yield* va(D, -0.17, RY - 0.004, -0.16, 0.09, 0); boom(0.05, 130, 0.07); yield* va(D, -0.17, RY + 0.045, -0.16, 0.13, 0); }
  }
  function* reste() { for (const [x, t] of [[-0.2, 0.28], [0.06, 0.24], [-0.2, 0.26]]) yield* va(D, x, RY + 0.04, -0.12, t, 0.01, 1.3); lance(reposD(0.4)); }
  function* mises(n) {
    n = Math.min(n, pile.length);
    const ids = pile.splice(pile.length - n), haut = jetons[ids[n - 1]].p.clone();
    vois(haut.x, H, haut.z); buste.y = -0.12;
    yield* va(D, haut.x, Math.max(haut.y + 0.032, RY), haut.z, 0.5, 0.05, 1.1);
    tenus = ids.map((id, i) => ({ id, dx: 0, dy: (i - n) * HJ - 0.026 }));
    vois(MX, H, -0.05);
    yield* va(D, MX, Math.max(H + n * HJ + 0.03, RY), -0.05, 0.55, 0.11, 1.1);
    tenus = []; boom(0.07, 260, 0.06);
    ids.forEach((id, i) => { mise.push(id); lance(glisse(jetons[id].p, placeMise(i), 0.12)); });
    buste.y = 0;
    yield 0.1;
    yield* reposD(0.5);
  }
  function* sortLiasse(m) { // la main va chercher une liasse dans la veste
    vois(ca.x, 0.6, ca.z + 0.5);
    yield* va(m, ca.x - m.s * 0.05, 0.86, ca.z - 0.15, 0.5, 0.02, 0.4);
    yield 0.16;
    liasse.visible = true; liasseEn = m; liasse.scale.set(1, 1, 1);
  }
  function* pluie(n) { // la liasse dans une main, l'autre fait voler les billets
    dis(TXT.pluie);
    yield* sortLiasse(G);
    vois(0, 1.5, 0.4);
    yield* ensemble(va(G, 0.13, 1.03, -0.28, 0.45, 0.02, 0.5), va(D, 0.02, 1.11, -0.3, 0.5, 0.04, 0.9));
    buste.p = -0.02;
    for (let i = 0; i < n; i++) {
      const x = 0.13 + Math.sin(i * 0.5) * 0.05;
      yield* va(D, x - 0.09, 1.12, -0.3, 0.085, 0);
      for (let j = 0; j <= i % 2; j++) envoie(x - 0.02 + j * 0.04, 1.1, -0.2, rnd(0.28, 0.62), rnd(1.25, 2.1));
      yield* va(D, x + 0.01, 1.08, -0.19, 0.09, 0.015);
      liasse.scale.y = 1 - (i + 1) / n * 0.93; if (i % 4 === 3) boom(0.03, 500, 0.04);
    }
    liasse.visible = false; liasseEn = null;
    buste.p = 0.1;
    vois(0, 1.05, 0.1);
    yield* ensemble(va(G, 0.33, 0.98, -0.32, 0.4, 0.03, 2.2), va(D, -0.33, 0.98, -0.32, 0.4, 0.03, 2.2));
    yield 0.75;
    yield* ensemble(reposG(), reposD());
  }
  function* claque(n) { // il abat la liasse sur la table, elle eclate
    dis(TXT.claque);
    yield* sortLiasse(D);
    voisNous();
    yield* va(D, -0.12, 1.2, -0.3, 0.42, 0.02, 1.1);
    yield 0.18;
    vois(0, H, -0.02);
    yield* anime(0.13, k => { D.p.set(mix(-0.12, -0.06, k), mix(1.2, RY + 0.014, k * k), mix(-0.3, -0.06, k)); });
    secoue(1); boom(0.22, 70, 0.35);
    liasse.visible = false; liasseEn = null;
    for (let i = 0; i < n; i++) envoie(rnd(-0.12, 0), H + 0.05, rnd(-0.12, 0), rnd(0.12, 0.42), rnd(0.7, 1.4));
    yield 0.5;
    voisNous();
    yield* reposD(0.6);
  }
  function* hausse() { // « ben coudonc »
    voisNous(); tete.vr = 0.16;
    G.ep = D.ep = 0.05; buste.p = -0.02;
    yield* ensemble(va(G, 0.36, 0.86, -0.33, 0.38, 0.05, 2.6), va(D, -0.36, 0.86, -0.33, 0.38, 0.05, 2.6));
    yield 0.65;
    G.ep = D.ep = 0; tete.vr = 0; buste.p = 0.1;
    yield* ensemble(reposG(), reposD());
  }
  function* tape() { // le poing sur la table, tout saute
    vois(0, H, 0.15); buste.p = 0;
    yield* va(D, -0.27, 1.16, -0.33, 0.34, 0.02, 0.7);
    yield* anime(0.1, k => { D.p.set(mix(-0.27, -0.24, k), mix(1.16, RY, k * k), mix(-0.33, -0.2, k)); });
    secoue(0.8); boom(0.24, 62, 0.4); buste.p = 0.17; tete.penche = 0.16;
    yield 0.5;
    voisNous(); tete.penche = 0; tete.vr = -0.08;
    yield 0.6;
    tete.vr = 0; buste.p = 0.1;
    yield* reposD();
  }
  function* boit() {
    vois(VERRE.x, H + 0.1, VERRE.z);
    yield* va(G, VERRE.x, H + 0.055, VERRE.z, 0.5, 0.05, 0);
    boire = 1; vois(0, 1.1, 1);
    const b = versMonde(P[2], V());
    yield* va(G, b.x + 0.035, b.y + 0.085, b.z + 0.235, 0.62, 0.02, 0);
    tete.penche = -0.26; yield* anime(0.35, k => { boire = 1 + ease(k); }); yield 0.55; yield* anime(0.3, k => { boire = 2 - ease(k); }); tete.penche = 0;
    vois(VERRE.x, H, VERRE.z);
    yield* va(G, VERRE.x, H + 0.055, VERRE.z, 0.6, 0.03, 0);
    boire = 0; boom(0.06, 160, 0.06);
    yield* reposG();
  }
  function* soupire() { vois(0, 0.4, -0.2); buste.p = 0.24; tete.penche = 0.2; for (const [r, t] of [[0.06, 0.7], [-0.07, 0.4], [0.05, 0.5]]) { tete.vr = r; yield t; } buste.p = 0.1; tete.penche = tete.vr = 0; }
  function* triomphe() {
    vois(0, 1.6, 2); buste.p = -0.08;
    const bras2 = (y, t, arc) => ensemble(va(G, 0.33, y, -0.56, t, arc, 0.3), va(D, -0.33, y, -0.56, t, arc, 0.3));
    yield* bras2(1.36, 0.34, 0.03);
    for (let i = 0; i < 3; i++) { yield* bras2(1.26, 0.14, 0); yield* bras2(1.37, 0.14, 0); }
    buste.p = 0.1;
    yield* ensemble(reposG(), reposD());
  }

  // ---- Ce que dit la petite ligne ----

  const TXT = {
    vide: ["La chaise est vide. Il va peut-être passer.", "Personne. Juste son petit mot sur la chaise.", "Les machines clignotent dans le vide. Il va peut-être passer."],
    parti: ["Parti. À quelle heure il revient ? Personne le sait.", "Parti. Il a dit « deux minutes ». On le connaît."],
    entre: ["Il vient d’entrer.", "Tiens, le v’là.", "La porte bouge. C’est lui."],
    mot: ["Il ramasse son mot. Personne a touché à sa chaise."],
    assis: ["Il s’installe. Ça commence.", "Il s’assoit. Le portefeuille a peur."],
    pluie: ["Il sort une liasse. Fallait s’y attendre.", "Il arrose la table. C’est pas de l’eau."],
    claque: ["Il claque sa paye d’un coup.", "Une autre liasse. C’est la dernière, qu’il dit."],
    mise: ["Il mise. Il le sent bien, celui-là.", "Il mise encore. Rien pour l’arrêter.", "Cinquante mille sur le tapis. Un mardi normal."],
    perdu: ["Il vient encore de perdre.", "Perdu. Il dit que la chaise penche.", "La maison ramasse. Merci, Gaston."],
    gagne: ["Il gagne ! Il comprend pas plus que nous autres.", "Une main gagnée. Il va la reperdre, inquiète-toi pas."],
    rince: ["Il vient encore de tout perdre.", "Plus un jeton. Il appelle ça une stratégie."],
    leve: ["Il se lève. Il dit qu’il a affaire.", "Il s’en va. La tête haute, les poches légères."],
    remet: ["Il remet son mot. La chaise est réservée."]
  };
  let la = false, texte = "", muet = false;
  const dis = l => { texte = typeof l === "string" ? l : pige(l.length > 1 ? l.filter(x => x !== texte) : l); if (!muet) annonce({ la, texte }); };

  // ---- La soiree ----

  const DEBOUT = -0.74, COTE = [0.62, -1.2], CHAISE = { x: 0.02, z: -1.34, cap: 0.5 };
  let etape = "vide", soir = 0;
  const poseMot = () => { motEn = null; mot.visible = true; mot.position.set(chaise.position.x + 0.02, ASSISE + 0.004, chaise.position.z + 0.04); mot.rotation.set(0, -0.12, 0); };
  // Sa main droite tire la chaise de sa place de repos (0) a la table (1), ou l'inverse.
  const deplace = (de, a, duree) => ensemble(
    va(D, mix(0.27, 0.24, a), ASSISE + 0.6, mix(CHAISE.z, DEBOUT - 0.36, a) - 0.17, duree, 0, 0.6),
    anime(duree, k => { const e = mix(de, a, doux(k)); chaise.rotation.y = mix(CHAISE.cap, 0, e); chaise.position.set(mix(CHAISE.x, 0, e), 0, mix(CHAISE.z, DEBOUT - 0.36, e)); }));
  const plie = (duree, sens, fin = 0.03) => anime(duree, k => { const e = sens ? doux(k) : 1 - doux(k); buste.bp = mix(fin, 0.55, e); ca.hy = mix(0.75, 0.62, e); ca.hz = -0.13 * e; });

  function* seLeve(sens) { // 1 : il s'assoit, 0 : il se leve. Les pieds restent en place, le bassin fait le chemin.
    const de = assis;
    yield* anime(sens ? 1.05 : 0.95, k => {
      assis = mix(de, sens, doux(k));
      ca.hz = -0.345 * ease(assis * 1.15); ca.hy = mix(0.75, 0.475, ease((assis - 0.1) / 0.9));
      buste.bp = Math.sin(PI * assis) * 0.42 - assis * 0.07; buste.p = 0.06 + Math.sin(PI * assis) * 0.3 + assis * 0.04;
    });
  }
  function* tireChaise(z1) { // il avance ou recule son siege par petits coups, les pieds suivent
    const z0 = ca.z, n = 3;
    for (let i = 0; i < n; i++) {
      const a = mix(z0, z1, i / n), b = mix(z0, z1, (i + 1) / n), f0 = pieds.map(f => f.z);
      boom(0.05, 95, 0.12);
      yield* anime(0.3, k => { const t = clamp(k * 1.25, 0, 1); ca.z = mix(a, b, ease(t)); chaise.position.z = ca.z - 0.36; ca.hy = 0.475 + Math.sin(PI * t) * 0.012; pieds.forEach((f, j) => { const u = clamp(k * 1.7 - j * 0.5, 0, 1); f.z = mix(f0[j], b, ease(u)); f.haut = Math.sin(PI * u) * 0.02; }); });
    }
  }
  const bord = (t, arc) => ensemble(va(G, 0.25, H + 0.075, -0.42, t, arc, 1.1), va(D, -0.25, H + 0.075, -0.42, t, arc, 1.1));

  function* arrive() {
    etape = "entree"; la = true; corps.visible = true; assis = 0;
    place(PORTE.x, MUR - 1.15, 0); buste.p = 0.09; buste.bp = 0.03; lache(); G.vw = D.vw = G.pw = D.pw = 1;
    dis(TXT.entre); vois(0, 0.6, -1);
    squelette(0.05, true);
    lance(function* () { yield 1.6; etape = "marche"; voisNous(); yield 1.5; vois(0, 0.45, -1.1); }());
    yield* marche([[PORTE.x, MUR - 1.15], [PORTE.x, MUR + 0.35], [1.28, -2.75], [0.95, -1.75], COTE], 0.92);
    etape = "mot"; vois(0.02, ASSISE, CHAISE.z);
    yield* tourne(...COTE, -PI / 2, 0.62, 2);
    // Il se penche, prend le mot, redresse la chaise et empoche le papier.
    dis(TXT.mot);
    lance(va(D, 0.27, ASSISE + 0.6, CHAISE.z - 0.17, 0.7, 0.02, 0.6));
    yield 0.15;
    lance(plie(0.6, true));
    yield* va(G, mot.position.x + 0.03, mot.position.y + 0.13, mot.position.z, 0.75, 0.04, 0.9);
    motEn = G;
    yield 0.12;
    lance(plie(0.65, false)); lance(deplace(0, 1, 0.8));
    vois(COTE[0] - 0.24, 1.2, COTE[1] + 0.03);
    yield* va(G, COTE[0] - 0.26, 1.2, COTE[1] + 0.05, 0.65, 0.03, 0.5);
    yield 0.45;
    yield* va(G, COTE[0] - 0.13, 1.04, COTE[1] - 0.05, 0.35, 0.02, 0.4);
    mot.visible = false; motEn = null; lache();
    // Entre la table et la chaise.
    etape = "assoit"; vois(0, 0.9, 0.2);
    yield* marche([COTE, [0.52, -0.86], [0.24, -0.69], [0.02, DEBOUT]], 0.6);
    yield* tourne(0, DEBOUT, 0, 0.72, 2);
    dis(TXT.assis);
    lance(bord(0.9, 0.06));
    yield* seLeve(1);
    yield* tireChaise(-0.375);
    buste.p = 0.1; buste.bp = -0.04;
    yield* ensemble(reposG(0.4), reposD(0.4));
  }

  function* partie(gagne) {
    etape = "mise"; dis(TXT.mise);
    yield* mises(2 + Math.floor(rnd(0, 4)));
    etape = "cartes";
    const { moi, lui, creve } = donne(gagne);
    vois(0.2, H, 0.05);
    yield* sert(0, 0, moi[0]); yield* sert(1, 0, lui[0]); yield* sert(0, 1, moi[1]); yield* sert(1, 1, lui[1], true);
    vois(-0.05, H - 0.1, -0.2); buste.p = 0.16; dis(`Il a ${valeur(moi.slice(0, 2))}. Il réfléchit.`);
    yield 0.9;
    vois(0, H, 0.24);
    yield 0.55;
    for (let n = 2; n < moi.length; n++) {
      if (valeur(moi.slice(0, n)) >= 12) dis(`Il a ${valeur(moi.slice(0, n))}. Il tire quand même.`);
      vois(-0.05, H, -0.15);
      yield* appelle();
      lance(reposD(0.35));
      yield* sert(0, n, moi[n]);
      vois(-0.02, H - 0.1, -0.2);
      yield 0.55;
    }
    buste.p = 0.1;
    if (creve) dis(`${valeur(moi)}. C’est trop. Il le savait.`);
    else { dis(`Il reste à ${valeur(moi)}. Il a l’air sûr de lui.`); yield* reste(); }
    vois(0, H, 0.25);
    yield* devoile(maison[1]);
    yield 0.3;
    if (!creve) {
      for (let i = 2; i < lui.length; i++) { yield* sert(1, i, lui[i]); yield 0.4; }
      yield 0.25;
      dis(gagne ? TXT.gagne : `La maison a ${valeur(lui)}, lui ${valeur(moi)}. Classique.`);
    }
    etape = gagne ? "gagne" : "perd";
    yield 0.35;
    const reaction = lance((gagne ? triomphe : pige([hausse, tape, tape, soupire, boit]))());
    if (gagne) {
      yield* livre(mise.length);
      yield* ensemble(...mise.splice(0).map((id, i) => { pile.push(id); return tasse(id, i * 0.05, 0.5); }));
    } else {
      yield 0.45;
      yield* encaisse();
      if (creve && Math.random() < 0.6) dis(TXT.perdu);
    }
    while (!reaction.fini) yield;
    yield* ramasseCartes();
  }
  function* achete(premier) {
    etape = "billets";
    yield* (premier || Math.random() < 0.55 ? pluie(premier ? 17 : 13) : claque(16));
    vois(0.3, H, 0.2);
    while (billets.some(b => b.mode === 1)) yield;
    yield 0.35;
    yield* avale();
    yield* livre(9 + Math.floor(rnd(0, 7)));
    yield 0.2;
  }
  function* repart() {
    etape = "depart"; dis(TXT.leve);
    if (pile.length) { // les jetons qui restent finissent dans sa poche
      const l = pile.splice(0); vois(-0.4, H, -0.15);
      yield* va(D, -0.38, H + 0.09, -0.15, 0.5, 0.04, 1.1);
      tenus = l.map((id, i) => ({ id, dx: Math.floor(i / 6) * 0.05 - 0.04, dy: (i % 6 - 5) * HJ - 0.02 }));
      yield* va(D, -0.13, 0.86, -0.5, 0.5, 0.04, 0.5);
      tenus = []; for (const id of l) { jetons[id].p.y = -9; reserve.push(id); }
    }
    vois(0, 1.1, 1.5);
    yield* bord(0.4, 0.04);
    yield* tireChaise(DEBOUT);
    yield* seLeve(0);
    buste.p = 0.07; buste.bp = 0.02; lache();
    yield 0.25;
    yield* tourne(0.04, DEBOUT, 1.75, 0.9, 3);
    vois(1, 1.2, -1.4);
    yield* marche([[0.04, DEBOUT], [0.27, -0.69], [0.54, -0.86], COTE], 0.6);
    vois(0, ASSISE, CHAISE.z);
    yield* tourne(...COTE, -PI / 2, 1.25, 4);
    // Il recule la chaise, puis remet son mot dessus.
    yield* va(D, 0.24, ASSISE + 0.6, DEBOUT - 0.53, 0.5, 0.03, 0.6);
    boom(0.05, 95, 0.12);
    yield* deplace(1, 0, 0.8);
    yield* va(G, COTE[0] - 0.13, 1.04, COTE[1] - 0.05, 0.4, 0.02, 0.4);
    mot.visible = true; motEn = G; dis(TXT.remet);
    lance(plie(0.75, true, 0.02));
    yield* va(G, CHAISE.x + 0.05, ASSISE + 0.134, CHAISE.z + 0.04, 0.85, 0.05, 0.9);
    poseMot();
    yield 0.15;
    lance(plie(0.6, false)); lache(); vois(PORTE.x, 1.4, MUR);
    yield 0.62;
    yield* tourne(...COTE, -PI - 0.3, 1.15, 4);
    lance(function* () { yield 0.9; voisNous(); yield 0.9; vois(PORTE.x, 1.4, MUR - 2); }());
    yield* marche([COTE, [0.95, -1.75], [1.3, -2.9], [PORTE.x, MUR + 0.45], [PORTE.x, MUR - 1.2]], 0.9);
    yield 0.5;
    corps.visible = false; la = false; etape = "vide"; dis(TXT.parti);
  }
  function* soirees() {
    place(0, -9, 0); chaise.position.set(CHAISE.x, 0, CHAISE.z); chaise.rotation.y = CHAISE.cap; poseMot(); dis(TXT.vide);
    for (let attente = rnd(3, 7); ; attente = rnd(12, 35)) {
      yield attente * 0.6;
      if (soir++) dis(TXT.vide);
      yield attente * 0.4;
      yield* arrive();
      // Il joue tant qu'il a des jetons, puis decide : une autre liasse, ou la porte.
      const fin = 3 + Math.floor(rnd(0, 5));
      let liasses = pige([1, 1, 2, 2, 3]);
      yield* achete(true);
      for (let n = 0; n < fin; n++) {
        if (!pile.length) { if (--liasses <= 0) break; yield* achete(false); }
        yield* partie(Math.random() < 0.2);
        yield rnd(0.2, 0.9);
      }
      if (!pile.length) { etape = "rince"; dis(TXT.rince); yield* hausse(); yield 0.4; }
      yield* repart();
    }
  }

  // Le bouton « Lui parler » : il leve la tete vers le visiteur, et une main accompagne si elle est libre.
  addEventListener("gaston", () => {
    if (!la || calm) return;
    parle = 3.4;
    if (assis < 0.98 || liasseEn || boire || !["mise", "cartes", "perd", "gagne"].includes(etape) || Math.hypot(G.p.x - 0.2, G.p.y - RY) > 0.02) return;
    lance(function* () { yield* va(G, 0.33, 0.93, -0.3, 0.35, 0.03, 1.9); yield* va(G, 0.36, 0.88, -0.24, 0.25, 0, 1.9); yield* va(G, 0.33, 0.95, -0.3, 0.3, 0, 1.9); yield 0.5; yield* reposG(); }());
  });

  // ---- Image par image ----

  const garde = V(), pause = [2, 5];
  let roueV = 0.35, prochainTour = 6;
  function avance(dt) {
    T += dt; pasT = dt;
    tisse();
    garde.copy(regard);
    if (parle > 0) { parle -= dt; regard.copy(oeil); }
    if (corps.visible) squelette(dt);
    regard.copy(garde);

    // Ce qu'il tient suit sa main.
    for (const { id, dx, dy } of tenus) jetons[id].p.set(D.poing.x + dx, D.poing.y + dy, D.poing.z + 0.02);
    if (motEn) { mot.position.set(motEn.poing.x - 0.03, motEn.poing.y - 0.13, motEn.poing.z + 0.01); mot.rotation.y += tour(mot.rotation.y, ca.cap + PI) * (1 - Math.exp(-6 * dt)); }
    if (liasseEn) { liasse.position.copy(liasseEn.poing).add(t1.set(0, 0.018, 0.045)); liasse.rotation.set(-0.25, liasseEn.s * 0.25, 0); }
    const saut = i => bosse > 0 ? Math.abs(Math.sin(bosse * 9 + i)) * 0.022 * bosse : 0;
    bosse = Math.max(0, bosse - dt * 3.2);
    if (boire) { const b = Math.max(0, boire - 1); verre.position.copy(G.poing).add(t1.set(0, -0.055 + b * 0.03, 0.02 - b * 0.03)); verre.rotation.x = -b * 1.05; }
    else { verre.position.copy(VERRE); verre.position.y += saut(1) * 0.6; verre.rotation.x = 0; }

    d.scale.setScalar(1);
    jetons.forEach((j, i) => { d.position.copy(j.p); d.position.y += saut(i % 6 * 0.2); d.rotation.set(0, j.ry, 0); d.updateMatrix(); jetonM.setMatrixAt(i, d.matrix); });
    jetonM.instanceMatrix.needsUpdate = true;
    billets.forEach((b, i) => {
      if (b.mode === 1) {
        b.t += dt;
        const u = Math.min(1, b.t / b.d), v = 1 - u, h = 1 - v * v, f = v ** 0.8 * Math.min(1, v * 5);
        b.p.set(mix(b.a.x, b.b.x, h) + Math.sin(u * 11 + b.ph) * 0.15 * v * u, mix(b.a.y, b.b.y, u * u * (1.6 - 0.6 * u)) + b.haut * 6 * u * v * v, mix(b.a.z, b.b.z, h) + Math.cos(u * 9 + b.ph) * 0.1 * v * u);
        b.p.y = Math.max(b.p.y, b.b.y + Math.min(0.03, v * 0.2));
        b.r.set(Math.sin(u * 13 + b.ph) * 1.5 * f, b.y1 * h, Math.sin(u * 17 + b.ph * 2) * 1.3 * f);
        if (u >= 1) { b.mode = 2; b.p.copy(b.b); }
      }
      d.position.copy(b.p); if (b.mode === 2) d.position.y += saut(i * 0.37) * 0.8;
      d.rotation.copy(b.r); d.scale.set(b.mode ? b.e : 0, b.mode ? 1 : 0, b.mode ? 1 : 0); d.updateMatrix();
      billetM.setMatrixAt(i, d.matrix);
    });
    billetM.instanceMatrix.needsUpdate = true;
    d.rotation.order = "XYZ";

    // La lampe balance a peine, un peu plus apres un coup.
    elanV += (-elan * 6.4 - elanV * 0.55) * dt; elan += elanV * dt;
    lampe.rotation.z = elan * 0.12 + Math.sin(T * 0.8) * 0.006; lampe.rotation.x = Math.sin(T * 0.63 + 1) * 0.005;

    // Les battants : un ressort, pousse quand il passe.
    const passe = corps.visible && Math.abs(ca.z - MUR) < 0.95 && Math.abs(ca.x - PORTE.x) < 0.7, vise = passe ? 1.42 * Math.sign(Math.cos(ca.cap)) : 0;
    for (const b of battants) { const u = b.userData; u.v += ((vise - u.a) * (passe ? 34 : 15) - u.v * (passe ? 9 : 2.6)) * dt; u.a += u.v * dt; b.rotation.y = u.a * u.s; }

    // Les machines font leur numero, meme quand il n'y a personne.
    const g = Math.floor(T * 3.4) % 3;
    feux.forEach((m, i) => m.material.color.setHex(i === g ? 0xffd27a : 0x5a3a16));
    pause.forEach((_, k) => { if ((pause[k] -= dt) < 0) { pause[k] = rnd(5, 11); for (const r of rouleaux) if (r.machine === k) Object.assign(r, { de: r.a, vers: r.a + PI * 2 * Math.round(rnd(3, 5)) + Math.floor(rnd(0, 12)) * PI / 6, t: 0, d: 1.5 + r.i * 0.32 }); } });
    rouleaux.forEach((r, i) => {
      if (r.t < r.d) { r.t += dt; const u = Math.min(1, r.t / r.d); r.a = mix(r.de, r.vers, 1 - (1 - u) ** 2.4); if (u >= 1) r.a %= PI * 2; }
      d.position.set(0, 0, 0); d.rotation.set(r.a, 0, 0); d.scale.set(r.l - 0.006, 1, 1); d.updateMatrix(); bobines.setMatrixAt(i, poseM.multiplyMatrices(r.m, d.matrix));
    });
    bobines.instanceMatrix.needsUpdate = true;
    if ((prochainTour -= dt) < 0) { roueV = rnd(6, 10); prochainTour = rnd(12, 20); }
    roueV = near(roueV, 0.25, 0.7, dt); disque.rotation.z -= roueV * dt;
    neon.material.color.setScalar(Math.sin(T * 41) + Math.sin(T * 17.3) > 1.86 ? 0.55 : 1);
  }

  // ---- Camera et lumiere, rendues a scene.js ----

  const film = { eye: V(), look: V(), fov: 34, sx: -0.235, sy: -0.2, shake: 0, pop: 5, popAt: V(-1.6, 1.75, -3.1), popColor: new THREE.Color(0xff9a4a), gyro: 3, gyroAt: V(PORTE.x, 1.9, MUR - 0.8), gyroColor: new THREE.Color(0xffb060) };
  let pres = 0;
  function cadrage(dt, tall, aspect, net) {
    const veut = assis > 0.9 && etape !== "depart" ? 1 : 0;
    pres = net ? veut : near(pres, veut, 0.9, dt);
    if (tall) { film.eye.set(mix(-0.5, -0.55, pres), mix(2.62, 2.45, pres), mix(6.2, 5.35, pres)); film.look.set(mix(0.3, 0.02, pres), mix(1.1, 0.96, pres), -0.6); film.fov = 35; }
    else { const r = clamp(1.7 / aspect, 1, 1.4); film.eye.set(mix(-0.5, -0.62, pres), mix(2.4, 2.12, pres), mix(4.1, 3.15, pres) * r); film.look.set(mix(0.14, 0.04, pres), mix(1.08, 1.02, pres), -0.6); film.fov = 34; }
    oeil.copy(film.eye); oeil.y -= 0.1;
  }

  // Avance le temps sans dessiner, pour l'image fixe et les essais.
  const saute = (jusqua, max = 400) => { for (let t = 0; t < max; t += 1 / 30) { avance(1 / 30); if (jusqua()) break; } };
  lance(soirees());
  if (calm) {
    // Image fixe : il est assis, les billets sont tombes, une main est servie.
    muet = true;
    cadrage(1, false, 1.7, true);
    saute(() => etape === "billets" && !liasseEn && billets.filter(b => b.mode === 2).length > 14 && !billets.some(b => b.mode === 1));
    fils = [];
    [[0, 0, 10, 1], [0, 1, 6, 0], [1, 0, 13, 2], [1, 1, 8, 3]].forEach(([camp, i, r, s], n) => { const m = cartes[n]; peint(m, r, s); m.visible = true; m.position.copy(placeCarte(camp, i)); m.rotation.set(0, 0, n === 3 ? PI : 0); });
    for (const b of billets) if (b.mode === 2 && Math.abs(b.p.x) < 0.3 && b.p.z < 0.36) b.mode = 0;
    for (let i = 0; i < 11; i++) { const id = reserve.pop(); pile.push(id); jetons[id].p.copy(placePile(i)); }
    vois(0, 0.95, 0.9); buste.p = 0.1;
    lance(reposG(0.3)); lance(reposD(0.3));
    for (let i = 0; i < 60; i++) avance(1 / 30);
    la = true; muet = false; etape = "fixe"; texte = "Il est à sa table. Il perd, mais il est là.";
  } else avance(1 / 60);
  annonce({ la, texte });

  function drive(dt, tall, aspect) {
    cadrage(dt, tall, aspect, calm);
    if (!calm && !window.FIGE?.casino) avance(dt);
    film.gyro = 2 + Math.abs(battants[0].userData.a) * 9;
    return film;
  }
  // Essais, dans la console : casinoEssai("billets", 1.5) avance jusqu'a 1,5 s apres le debut de l'etape. FIGE = { casino: true } arrete le temps.
  const essai = (nom, plus = 0) => { let t = 0; saute(() => etape === nom && (t += 1 / 30) > plus); pres = assis > 0.9 && etape !== "depart" ? 1 : 0; return { etape, texte, T: Math.round(T * 10) / 10 }; };
  return { root, drive, essai };
}
