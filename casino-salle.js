// La salle autour de la table de Gaston : le bar, la roulette, les lustres, les appliques, et les habitues (Frankie a sa machine, Sacha au comptoir).
// Tout le decor fixe passe par les outils de casino.js et finit dans les memes maillages. Seuls bougent la roulette, la bille et les deux clients.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { figurant } from "./figurant.js";

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TITRE = "'Barlow Condensed', Impact, sans-serif", BELLE = "Shrikhand, Georgia, serif";

export async function salle({ souffle, root, part, paint, rnd, outils, MUR, leger }) {
  const { pose, coule, boite, tube, bloc, lathe, cadre, repere, OR, BOIS, BOIS2, NOIR } = outils;
  const add = more => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...more });
  const voile = paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,.42)"); r.addColorStop(0.65, "rgba(255,255,255,.1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  // Toutes les lueurs dans un seul maillage : x, y, z, largeur, hauteur, teinte, a plat au sol ou non.
  const lueurs = l => {
    const teinte = new THREE.Color(), t = l.map(([x, y, z, w, h, c, sol]) => { const g = new THREE.PlaneGeometry(w, h); if (sol) g.rotateX(-PI / 2); g.translate(x, y, z); teinte.set(c); g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: 4 }, () => [teinte.r, teinte.g, teinte.b]).flat(), 3)); return g; });
    const m = new THREE.Mesh(mergeGeometries(t), add({ map: voile, vertexColors: true })); m.renderOrder = 3; root.add(m); return m;
  };
  const chaud = 0x8a4c18, doux = 0x4a2a10, halos = [];

  // ---- Le bar, a droite de la porte ----

  const BX0 = 2.72, BX1 = 7.2, BZ = -3.05, BL = BX1 - BX0, BC = (BX0 + BX1) / 2, HB = 1.04;
  {
    // Le meuble du fond : trois niches eclairees, des colonnes et une corniche.
    pose("laque", boite(BL, 0.95, 0.42), BOIS, BC, 0.475, MUR + 0.21); pose("laque", boite(BL + 0.06, 0.05, 0.48), BOIS2, BC, 0.97, MUR + 0.24); pose("metal", boite(BL + 0.06, 0.014, 0.012), OR, BC, 0.985, MUR + 0.485);
    pose("laque", boite(BL + 0.1, 0.26, 0.46), BOIS, BC, 2.98, MUR + 0.23); pose("laque", boite(BL + 0.22, 0.07, 0.56), BOIS2, BC, 3.13, MUR + 0.26); pose("metal", boite(BL + 0.12, 0.02, 0.012), OR, BC, 2.87, MUR + 0.465);
    const N = 3, L = BL / N;
    for (let i = 0; i <= N; i++) {
      const x = BX0 + i * L, xx = Math.min(BX1 - 0.09, Math.max(BX0 + 0.09, x));
      pose("laque", boite(0.18, 1.9, 0.4), BOIS, xx, 1.92, MUR + 0.2); pose("laque", tube(0.055, 0.05, 1.62, 14), BOIS2, xx, 1.9, MUR + 0.42); for (const y of [1.06, 2.74]) pose("metal", tube(0.075, 0.075, 0.05, 16), OR, xx, y, MUR + 0.42);
    }
    const fond = paint(256, 384, (g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, "#ffb75c"); c.addColorStop(0.35, "#c8681f"); c.addColorStop(1, "#5a230b"); g.fillStyle = c; g.fillRect(0, 0, w, h); for (const y of [0.34, 0.68, 1]) { const q = g.createLinearGradient(0, h * y - 90, 0, h * y); q.addColorStop(0, "rgba(255,214,140,0)"); q.addColorStop(1, "rgba(255,222,156,.75)"); g.fillStyle = q; g.fillRect(0, h * y - 90, w, 90); } g.fillStyle = "#1a0a04"; g.globalAlpha = 0.35; for (const x of [0, w - 22]) g.fillRect(x, 0, 22, h); });
    const niches = [];
    for (let i = 0; i < N; i++) { const x = BX0 + (i + 0.5) * L; niches.push(new THREE.PlaneGeometry(L - 0.16, 1.86).translate(x, 1.92, MUR + 0.03)); for (const y of [1.62, 2.25]) { pose("laque", boite(L - 0.18, 0.028, 0.26), BOIS2, x, y, MUR + 0.16); pose("metal", boite(L - 0.18, 0.012, 0.01), OR, x, y, MUR + 0.295); } halos.push([x, 1.95, MUR + 0.5, L * 1.5, 2.5, 0x3a1c08]); }
    root.add(new THREE.Mesh(mergeGeometries(niches), new THREE.MeshBasicMaterial({ map: fond, color: new THREE.Color(1.05, 1, 0.95), toneMapped: false, fog: false })));

    // Les bouteilles : trois silhouettes, une couleur chacune, rangees sans jamais se toucher.
    const formes = [[[0, 0], [0.042, 0], [0.044, 0.012], [0.044, 0.2], [0.036, 0.235], [0.015, 0.262], [0.014, 0.33], [0.018, 0.334], [0.018, 0.352], [0, 0.354]], [[0, 0], [0.056, 0], [0.06, 0.02], [0.058, 0.13], [0.03, 0.172], [0.016, 0.2], [0.016, 0.246], [0.024, 0.25], [0.024, 0.286], [0, 0.29]], [[0, 0], [0.036, 0], [0.038, 0.01], [0.034, 0.19], [0.026, 0.27], [0.013, 0.31], [0.012, 0.39], [0.016, 0.394], [0.016, 0.41], [0, 0.412]]];
    const pots = [0x8a3a0c, 0x1f6b3e, 0xc88a24, 0x5a1010, 0x2a5a66, 0xd8c08a, 0x40220c, 0x7a1c30], rangs = formes.map(() => []), d = new THREE.Object3D(), t = new THREE.Color();
    for (let i = 0; i < N; i++) for (const y of [0.995, 1.634, 2.264]) for (let x = BX0 + i * L + 0.2; x < BX0 + (i + 1) * L - 0.16; x += rnd(0.105, 0.17)) { if (Math.random() < 0.12) { x += 0.08; continue; } rangs[Math.floor(rnd(0, 3))].push([x, y, MUR + rnd(0.15, 0.2), pots[Math.floor(rnd(0, pots.length))]]); }
    const verre = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.05, emissive: 0x2a1204, emissiveIntensity: 0.6, envMapIntensity: 1.5 }), etiquette = [];
    rangs.forEach((l, k) => { const m = new THREE.InstancedMesh(lathe(formes[k], leger ? 7 : 10), verre, l.length); l.forEach(([x, y, z, c], i) => { d.position.set(x, y, z); d.rotation.y = rnd(0, 6); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, t.set(c)); etiquette.push(new THREE.CylinderGeometry([0.0455, 0.0605, 0.0385][k], [0.0455, 0.0605, 0.039][k], [0.085, 0.06, 0.08][k], 10, 1, true, -0.9, 1.8).translate(x, y + [0.11, 0.075, 0.1][k], z)); }); m.frustumCulled = false; root.add(m); });
    root.add(new THREE.Mesh(mergeGeometries(etiquette), new THREE.MeshStandardMaterial({ color: 0xe9dcb8, roughness: 0.8 })));

    // Le comptoir : cannele, dessus de marbre, barre d'appui en laiton et lumiere cachee dessous.
    pose("laque", boite(BL, HB - 0.1, 0.5), BOIS2, BC, (HB - 0.1) / 2, BZ); pose("laque", boite(0.5, HB - 0.1, 0.5), BOIS2, BX0 + 0.05, (HB - 0.1) / 2, BZ);
    for (let x = BX0 - 0.12; x < BX1; x += 0.115) pose("laque", tube(0.042, 0.042, 0.72, 8), BOIS, x, 0.53, BZ + 0.252);
    pose("laque", boite(BL + 0.3, 0.12, 0.6), BOIS, BC - 0.12, 0.09, BZ); pose("metal", boite(BL + 0.3, 0.016, 0.014), OR, BC - 0.12, 0.155, BZ + 0.302); pose("metal", boite(BL + 0.3, 0.016, 0.014), OR, BC - 0.12, 0.905, BZ + 0.3);
    pose("lueur", boite(BL + 0.24, 0.012, 0.012), 0xffb050, BC - 0.12, 0.925, BZ + 0.285);
    pose("metal", tube(0.022, 0.022, BL + 0.2, 12), OR, BC - 0.12, 0.24, BZ + 0.44, 0, 0, PI / 2); for (let x = BX0; x < BX1; x += 0.86) { pose("metal", boite(0.02, 0.02, 0.16), OR, x, 0.24, BZ + 0.36); }
    const marbre = paint(1024, 256, (g, w, h) => { g.fillStyle = "#1a2a24"; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.strokeStyle = i % 4 ? "#3d5a4c40" : "#c9b98a55"; g.lineWidth = i % 4 ? 5 : 1.4; g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(10, 70); y += rnd(-34, 34); g.lineTo(x, y); } g.stroke(); } });
    root.add(part(bloc(BL + 0.36, 0.055, 0.68, 0.02), new THREE.MeshStandardMaterial({ map: marbre, roughness: 0.16, metalness: 0.1, envMapIntensity: 1.3 }), BC - 0.12, HB - 0.05, BZ + 0.02));
    marbre.wrapS = marbre.wrapT = THREE.RepeatWrapping; marbre.repeat.set(0.45, 0.9);
    // Sur le comptoir : la tireuse, deux verres, un seau a glace et une cloche.
    pose("metal", tube(0.05, 0.05, 0.3, 16), OR, 4.3, HB + 0.15, BZ - 0.05); pose("metal", tube(0.045, 0.045, 0.44, 14), OR, 4.3, HB + 0.32, BZ - 0.05, 0, 0, PI / 2); for (const [x, c] of [[-0.15, 0xb3261a], [0, 0xf0dcae], [0.15, 0x17513a]]) { pose("metal", tube(0.012, 0.012, 0.1, 8), OR, 4.3 + x, HB + 0.28, BZ + 0.02, 0.5); pose("laque", tube(0.014, 0.022, 0.14, 10), c, 4.3 + x, HB + 0.43, BZ - 0.05); }
    pose("metal", lathe([[0, 0], [0.07, 0], [0.1, 0.16], [0.106, 0.165], [0.095, 0.16], [0.066, 0.01], [0, 0.01]], 22), 0xc2c7d1, 5.35, HB, BZ); pose("metal", new THREE.SphereGeometry(0.05, 18, 10, 0, PI * 2, 0, PI / 2), OR, 3.35, HB + 0.008, BZ + 0.12); pose("metal", new THREE.SphereGeometry(0.01, 8, 6), OR, 3.35, HB + 0.064, BZ + 0.12);
    // Les tabourets.
    for (const x of [3.55, 4.45, 5.4, 6.3]) { pose("velours", bloc(0.36, 0.09, 0.36, 0.04, 3), 0x6b0f1a, x, 0.7, BZ + 0.78); pose("metal", new THREE.TorusGeometry(0.17, 0.011, 8, 30), OR, x, 0.7, BZ + 0.78, PI / 2); pose("metal", tube(0.024, 0.024, 0.68, 12), OR, x, 0.35, BZ + 0.78); pose("metal", lathe([[0, 0], [0.19, 0], [0.18, 0.02], [0.04, 0.045], [0.024, 0.08]], 26), OR, x, 0, BZ + 0.78); pose("metal", new THREE.TorusGeometry(0.13, 0.009, 7, 26), OR, x, 0.24, BZ + 0.78, PI / 2); }
    // Trois globes ambres au-dessus.
    for (const x of [3.3, 4.75, 6.2]) { pose("metal", tube(0.006, 0.006, 1.3, 5), 0x8a6a2c, x, 3.05, BZ + 0.02); pose("metal", tube(0.05, 0.03, 0.07, 16), OR, x, 2.42, BZ + 0.02); pose("lueur", new THREE.SphereGeometry(0.1, 20, 14), 0xffc070, x, 2.3, BZ + 0.02); halos.push([x, 2.3, BZ + 0.14, 1.3, 1.3, chaud], [x, HB + 0.02, BZ + 0.05, 1.5, 0.7, 0x5a3414, 1]); }
    halos.push([BC - 0.5, 0.02, BZ + 0.7, BL + 1, 1.7, 0x2c1406, 1]);
  }

  await souffle();
  // ---- Les murs : pilastres, appliques, tableau de Corvo ----

  for (const x of [-0.02, 2.42]) { pose("laque", boite(0.24, 3.5, 0.16), BOIS, x, 1.8, MUR + 0.09); for (const s of [-0.07, 0, 0.07]) pose("laque", boite(0.03, 2.2, 0.03), BOIS2, x + s, 2.2, MUR + 0.175); pose("laque", boite(0.34, 0.12, 0.24), BOIS2, x, 3.5, MUR + 0.12); pose("metal", boite(0.36, 0.03, 0.26), OR, x, 3.42, MUR + 0.12); pose("metal", boite(0.26, 0.05, 0.18), OR, x, 1.12, MUR + 0.1); }
  const applique = (x, y) => { pose("metal", tube(0.035, 0.05, 0.03, 16), OR, x, y - 0.02, MUR + 0.2, PI / 2); pose("metal", new THREE.TorusGeometry(0.06, 0.009, 8, 16, PI), OR, x, y, MUR + 0.26, 0, PI / 2, PI); pose("lueur", lathe([[0.018, 0], [0.05, 0.05], [0.062, 0.12], [0.058, 0.12], [0.046, 0.05], [0.014, 0.004]], 20), 0xffd08a, x, y + 0.02, MUR + 0.3); halos.push([x, y + 0.22, MUR + 0.2, 1.5, 1.9, chaud], [x, y + 0.1, MUR + 0.34, 0.4, 0.4, 0xffb464]); };
  applique(-0.02, 1.98); applique(2.42, 1.98);
  // Corvo surveille la salle, meme en peinture.
  { const y = 2.32, x = 0.42; const toile = paint(320, 400, (g, w, h) => {
      const c = g.createRadialGradient(w / 2, 150, 20, w / 2, 190, 260); c.addColorStop(0, "#6b5230"); c.addColorStop(1, "#1a120a"); g.fillStyle = c; g.fillRect(0, 0, w, h);
      g.fillStyle = "#0d0c10"; g.beginPath(); g.moveTo(20, h); g.quadraticCurveTo(40, 272, 130, 250); g.lineTo(194, 250); g.quadraticCurveTo(284, 272, 302, h); g.fill(); g.fillStyle = "#e8dcc0"; g.beginPath(); g.moveTo(134, 252); g.lineTo(162, 352); g.lineTo(190, 252); g.fill(); g.fillStyle = "#8c1a12"; g.beginPath(); g.moveTo(152, 268); g.lineTo(172, 268); g.lineTo(178, 350); g.lineTo(162, 372); g.lineTo(146, 350); g.fill();
      g.fillStyle = "#15131a"; g.beginPath(); g.ellipse(160, 168, 62, 74, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(176, 144); g.quadraticCurveTo(276, 158, 292, 200); g.quadraticCurveTo(230, 192, 180, 204); g.fill(); g.fillStyle = "#3a3440"; g.beginPath(); g.moveTo(190, 152); g.quadraticCurveTo(262, 164, 286, 194); g.quadraticCurveTo(232, 176, 188, 172); g.fill();
      g.fillStyle = "#e8b23c"; g.beginPath(); g.arc(178, 146, 13, 0, 7); g.fill(); g.fillStyle = "#0a0808"; g.beginPath(); g.arc(181, 147, 6.5, 0, 7); g.fill(); g.strokeStyle = "#ffffff14"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(130 + i * 5, 190 + i * 8, 40, 2.4, 3.6); g.stroke(); }
      g.fillStyle = "#ffffff08"; for (let i = 0; i < 500; i++) g.fillRect(rnd(0, w), rnd(0, h), 7, 1.5);
    });
    root.add(part(new THREE.PlaneGeometry(0.46, 0.575), new THREE.MeshStandardMaterial({ map: toile, roughness: 0.45 }), x, y, MUR + 0.05, false)); cadre("metal", OR, x - 0.23, y - 0.2875, x + 0.23, y + 0.2875, MUR + 0.05, 0.05, 0.05); cadre("laque", BOIS2, x - 0.28, y - 0.3375, x + 0.28, y + 0.3375, MUR + 0.04, 0.022, 0.05); pose("metal", boite(0.22, 0.05, 0.02), OR, x, y - 0.4, MUR + 0.05); pose("metal", tube(0.013, 0.013, 0.26, 8), OR, x, y + 0.42, MUR + 0.14, 0, 0, PI / 2); halos.push([x, y + 0.12, MUR + 0.09, 0.9, 1, 0x4a3010]); }

  await souffle();
  // ---- La roulette, sous sa lampe ----

  const RT = new THREE.Matrix4().makeRotationY(-0.5).setPosition(3.75, 0, -0.75), HR = 0.86;
  const feutre = paint(1024, 512, (g, w, h) => {
    g.fillStyle = "#0f4a33"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? "#1a5a4020" : "#0a382620"; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); }
    const rouges = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]), x0 = 420, y0 = 90, l = 44, c = 74; g.strokeStyle = "#e2bd68"; g.lineWidth = 3; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 34px ${TITRE}`;
    for (let n = 1; n <= 36; n++) { const X = x0 + Math.floor((n - 1) / 3) * l, Y = y0 + (2 - (n - 1) % 3) * c; g.fillStyle = rouges.has(n) ? "#a81d14" : "#14110f"; g.fillRect(X, Y, l, c); g.strokeRect(X, Y, l, c); g.save(); g.translate(X + l / 2, Y + c / 2); g.rotate(-PI / 2); g.fillStyle = "#fff6dc"; g.fillText(n, 0, 2); g.restore(); }
    ["1 – 18", "PAIR", "ROUGE", "NOIR", "IMPAIR", "19 – 36"].forEach((t, i) => { g.strokeRect(x0 + i * l * 2, y0 + 3 * c, l * 2, 62); g.fillStyle = "#e2bd68"; g.font = `700 27px ${TITRE}`; g.fillText(t, x0 + (i + 0.5) * l * 2, y0 + 3 * c + 32); });
  });
  const table = new THREE.Group(); table.applyMatrix4(RT); root.add(table);
  table.add(part(new THREE.PlaneGeometry(2.05, 1.025).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: feutre, roughness: 0.93 }), 0, HR + 0.002, 0));
  repere(RT);
  pose("laque", boite(2.05, 0.1, 1.02), BOIS2, 0, HR - 0.052, 0); for (const [w, p, x, z] of [[2.25, 0.12, 0, 0.56], [2.25, 0.12, 0, -0.56], [0.12, 1.24, 1.07, 0], [0.12, 1.24, -1.07, 0]]) { pose("laque", bloc(w, 0.09, p, 0.03), 0x4a1a12, x, HR - 0.05, z); } pose("metal", boite(2.27, 0.016, 0.01), OR, 0, HR - 0.07, 0.622);
  for (const x of [-0.72, 0.72]) { pose("laque", lathe([[0, 0], [0.3, 0], [0.3, 0.06], [0.13, 0.14], [0.09, 0.32], [0.13, 0.62], [0.2, 0.76], [0, 0.76]], 24), BOIS, x, 0.02, 0); pose("metal", new THREE.TorusGeometry(0.1, 0.014, 8, 26), OR, x, 0.34, 0, PI / 2); }
  const CX = -0.56; pose("laque", lathe([[0.4, 0], [0.42, 0.05], [0.41, 0.085], [0.375, 0.09], [0.33, 0.045], [0.27, 0.03], [0.27, 0]], 52), 0x5a2a16, CX, HR + 0.004, 0); pose("metal", new THREE.TorusGeometry(0.4, 0.01, 8, 56), OR, CX, HR + 0.09, 0, PI / 2);
  for (const [x, z, n, c] of [[0.2, -0.12, 7, 0xb3261a], [0.46, 0.02, 4, 0x1c3f86], [0.7, -0.14, 5, 0x17130f], [0.62, 0.3, 9, 0xe9ddc0], [0.9, 0.36, 12, 0xb3261a], [0.98, 0.3, 8, 0x1c3f86]]) for (let k = 0; k < n; k++) pose("laque", tube(0.032, 0.032, 0.0098, 14), k % 4 === 3 ? 0xf3e9cf : c, x + rnd(-0.002, 0.002), HR + 0.008 + k * 0.0102, z);
  repere();
  const cadran = paint(512, 512, g => { const NB = 37; g.translate(256, 256); for (let i = 0; i < NB; i++) { g.fillStyle = i ? i % 2 ? "#b01f15" : "#14110f" : "#17784a"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 254, i / NB * PI * 2, (i + 1.02) / NB * PI * 2); g.fill(); g.save(); g.rotate((i + 0.5) / NB * PI * 2 + PI / 2); g.fillStyle = "#fff6dc"; g.font = `700 25px ${TITRE}`; g.textAlign = "center"; g.fillText(i, 0, -226); g.restore(); } g.strokeStyle = "#e2bd68"; g.lineWidth = 5; for (const r of [250, 214, 168]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } const c = g.createRadialGradient(0, 0, 10, 0, 0, 166); c.addColorStop(0, "#8a4a26"); c.addColorStop(1, "#4a2212"); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 165, 0, 7); g.fill(); });
  const roue = new THREE.Group(); roue.position.set(CX, HR + 0.03, 0); roue.add(part(new THREE.CircleGeometry(0.27, 48).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: cadran, roughness: 0.3, metalness: 0.1 })), part(lathe([[0.1, 0], [0.06, 0.02], [0.025, 0.04], [0.02, 0.1], [0.032, 0.115], [0, 0.14]], 20), outils.familles.metal.clone(), 0, 0, 0));
  roue.children[1].material.vertexColors = false; roue.children[1].material.color.set(OR); const bille = part(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 }), 0, 0, 0, false); table.add(roue, bille);

  // Une suspension verte au-dessus, avec son rond de lumiere.
  { const x = 3.75, z = -0.75, y = 2.5; pose("metal", tube(0.007, 0.007, 1.3, 6), 0x8a6a2c, x, y + 0.7, z); pose("laque", lathe([[0.03, 0.06], [0.12, 0.045], [0.26, -0.03], [0.38, -0.15], [0.385, -0.17], [0.37, -0.165], [0.25, -0.045], [0.11, 0.03], [0.03, 0.045]].reverse(), 40), 0x0f5138, x, y, z); pose("metal", new THREE.TorusGeometry(0.384, 0.009, 8, 48), OR, x, y - 0.168, z, PI / 2); pose("lueur", new THREE.SphereGeometry(0.075, 18, 12), 0xffe6b0, x, y - 0.08, z); halos.push([x, y - 0.12, z + 0.1, 1.5, 1.1, chaud], [x, HR + 0.03, z, 3, 1.9, 0x54401c, 1], [x, 0.015, z + 0.2, 4.6, 3.4, 0x2c1608, 1]); }

  // Le cordon de velours qui garde l'allee.
  { const P = [[2.42, -1.7], [2.2, -0.45], [2.62, 0.5]]; for (const [x, z] of P) { pose("metal", lathe([[0, 0], [0.13, 0], [0.125, 0.016], [0.03, 0.04], [0.018, 0.07], [0.018, 0.82], [0.032, 0.84], [0.034, 0.87], [0.018, 0.885], [0.036, 0.92], [0, 0.955]], 20), OR, x, 0, z); }
    for (let i = 0; i < 2; i++) { const [a, b] = [P[i], P[i + 1]], c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => { const u = k / 8; return V(a[0] + (b[0] - a[0]) * u, 0.83 - 0.24 * (1 - (2 * u - 1) ** 2), a[1] + (b[1] - a[1]) * u); })); pose("velours", new THREE.TubeGeometry(c, 22, 0.022, 9), 0x8c1622); } }

  // Le lustre du fond de la salle : des perles de verre sur trois cercles de laiton.
  { const x = 1.5, z = -2.6, y = 3.12, perles = []; pose("metal", tube(0.012, 0.012, 0.7, 8), OR, x, y + 0.35, z); for (const [r, h, n] of [[0.46, 0, 30], [0.31, 0.14, 20], [0.16, 0.26, 12]]) { pose("metal", new THREE.TorusGeometry(r, 0.011, 8, 48), OR, x, y + h, z, PI / 2); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; for (let k = 1; k < 4; k++) perles.push([x + Math.cos(a) * r * (1 - k * 0.05), y + h - k * 0.036, z + Math.sin(a) * r * (1 - k * 0.05), 0.015 - k * 0.0025]); } }
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xfff0d0, roughness: 0.05, metalness: 0.2, emissive: 0xffb860, emissiveIntensity: 0.7, envMapIntensity: 2 }), perles.length), q = new THREE.Matrix4(); perles.forEach(([a, b, c, s], i) => m.setMatrixAt(i, q.makeScale(s, s * 1.4, s).setPosition(a, b, c))); m.frustumCulled = false; root.add(m); pose("lueur", new THREE.SphereGeometry(0.05, 14, 10), 0xffdca0, x, y + 0.1, z); halos.push([x, y + 0.04, z + 0.2, 2.2, 1.5, chaud], [x, 0.018, z, 3.4, 2.6, 0x3a2210, 1]); }
  // Un plafond a caissons, pour que le regard ne tombe pas dans le vide.
  pose("mat", boite(14.4, 0.06, 7), 0x1a0c08, 1.2, 3.86, -1.2); for (let x = -5; x < 8.4; x += 1.5) pose("laque", boite(0.14, 0.12, 7), BOIS2, x, 3.8, -1.2); for (let z = -4; z < 2.3; z += 1.5) pose("laque", boite(14.4, 0.12, 0.14), BOIS2, 1.2, 3.79, z);

  coule(root, false);
  lueurs(halos);

  await souffle();
  // ---- Les habitues ----

  const gens = {}, h = { root, gens, T: 0, tourne: 0.7, elan: 0 };
  // moment : ce qui vient d'arriver a Gaston. Les autres lui repondent, chacun a sa facon.
  h.moment = quoi => { for (const g of Object.values(gens)) g.reagit?.(quoi); };
  async function invite(kit, { gaston, joueMachine, camera }) {
    const vers = V(), tete = () => vers.set(gaston.ca.x + 0.02, 1.5, gaston.ca.z + 0.1);
    const sacha = figurant(kit, "sacha").then(f => {
      const { lui } = f, { G, D, etat } = lui; let occupe = 0;
      f.place(1.98, -2.98, -0.36); lui.main("G", "repos"); lui.main("D", "verre"); lui.expression("fier"); lui.buste.r = -0.05;
      const verre = new THREE.Group(); verre.add(new THREE.Mesh(lathe([[0, 0.004], [0.03, 0.004], [0.036, 0.09], [0.038, 0.09], [0.034, 0], [0, 0]], 20), new THREE.MeshStandardMaterial({ color: 0xdfeee8, roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })), new THREE.Mesh(tube(0.03, 0.034, 0.045, 18), new THREE.MeshStandardMaterial({ color: 0x9a1420, roughness: 0.12, emissive: 0x3a0408 })));
      verre.children[1].position.y = 0.028; verre.position.set(0, -0.045, 0); D.prise.add(verre);
      const porteG = [2.47, HB + 0.045, BZ + 0.1], tient = [...f.devant(D, 0.2, f.h - 0.17, 0.27)];
      G.w = D.w = 0; G.p.set(...porteG); D.p.set(...tient); G.rou = 1.1; for (let k = 0; k < 6; k++) lui.squelette(0.05, true);
      f.regarde(vers.set(-0.4, 1.4, 3));
      f.joue(function* () {
        for (;;) {
          f.regarde(Math.random() < 0.55 && gaston.corps.visible ? tete() : camera.position); lui.expression(["fier", "louche", "neutre"][Math.floor(rnd(0, 3))]); yield rnd(1.6, 3.4);
          if (occupe > f.T) continue;
          if (Math.random() < 0.55) { yield* f.va(D, ...f.devant(D, 0.055, f.h + 0.075, 0.24), 0.6, 0.02); lui.tete.penche = -0.16; yield 0.7; lui.tete.penche = 0; yield* f.va(D, ...tient, 0.6, 0.02); }
          else { etat.parle = 1.8; yield* f.va(D, ...f.devant(D, 0.36, f.h - 0.12, 0.34), 0.45, 0.05); yield 0.7; yield* f.va(D, ...tient, 0.5, 0.03); }
        }
      }());
      f.reagit = q => { if (q === "perd") { f.regarde(tete()); lui.expression("louche"); lui.tete.vr = 0.1; f.joue(function* () { yield 1.4; lui.tete.vr = 0; }()); } if (q === "gagne") { f.regarde(tete()); lui.expression("surpris"); etat.parle = 1; } if (q === "coup") { f.regarde(tete()); lui.expression("surpris"); } if (q === "sac") { f.regarde(tete()); lui.expression("louche"); } };
      gens.sacha = f; root.add(f.root); return f;
    });
    const frankie = figurant(kit, "frankie").then(f => {
      const { lui } = f, { D, etat } = lui, bouton = [-0.56, 1.235, MUR + 0.42 + 0.33], ecran = V(-0.62, 1.44, MUR + 0.5);
      f.place(-0.06, -3.4, -2); f.regarde(ecran);
      f.joue(function* () {
        for (;;) {
          f.regarde(ecran); lui.expression("concentre"); yield rnd(0.5, 1.4);
          lui.main("D", "pointe"); f.regarde(vers.set(...bouton)); yield* f.va(D, bouton[0], bouton[1] + 0.06, bouton[2] + 0.02, 0.55, 0.05); yield* f.va(D, bouton[0], bouton[1] - 0.004, bouton[2], 0.1, 0); joueMachine(0); yield* f.va(D, bouton[0], bouton[1] + 0.06, bouton[2] + 0.02, 0.16, 0); f.lache(D);
          f.regarde(ecran); lui.buste.p = 0.16; lui.expression("concentre"); yield 2.3; lui.buste.p = 0.05;
          const a = Math.random();
          if (a < 0.42) { lui.expression("catastrophe"); f.geste("hausse"); yield 1.7; }
          else if (a < 0.68) { lui.expression("louche"); lui.main("D", "poing"); yield* f.va(D, ...f.devant(D, 0.1, 1.42, 0.36), 0.3, 0.03); yield* f.va(D, ...f.devant(D, 0.02, 1.3, 0.5), 0.09, 0); yield 0.4; f.lache(D); }
          else if (a < 0.84) { f.geste("rit"); yield 1.8; }
          f.regarde(Math.random() < 0.6 && gaston.corps.visible ? tete() : camera.position); lui.expression("neutre"); yield rnd(1.8, 4);
        }
      }());
      f.reagit = q => { if (q === "perd" && Math.random() < 0.7) { f.regarde(tete()); f.geste("rit"); } if (q === "gagne" || q === "coup") { f.regarde(tete()); lui.expression("surpris"); etat.parle = 0.8; } };
      gens.frankie = f; root.add(f.root); return f;
    });
    await Promise.allSettled(leger ? [frankie] : [frankie, sacha]);
  }
  const p = V();
  // La roulette tourne toute seule ; la bille court dans l'autre sens, perd de la vitesse, tombe, puis repart.
  let angle = 0, tb = 0;
  function avance(dt) {
    h.T += dt; tb = (tb + dt) % 13; const u = Math.min(1, tb / 7), r = 0.36 - 0.155 * (u > 0.72 ? 1 - (1 - (u - 0.72) / 0.28) ** 2 : 0);
    roue.rotation.y += (0.5 + 1.1 * Math.max(0, 1 - tb / 9)) * dt;
    angle += u < 1 ? -9 * (1 - u) ** 0.8 * dt : (0.5 + 1.1 * Math.max(0, 1 - tb / 9)) * dt;
    bille.position.copy(p.set(CX + Math.cos(-angle) * r, HR + 0.045 + (r > 0.3 ? 0.03 : 0) + (u > 0.8 && u < 1 ? Math.abs(Math.sin(tb * 21)) * 0.018 : 0), Math.sin(-angle) * r));
    for (const g of Object.values(gens)) g.avance(dt);
  }
  return Object.assign(h, { invite, avance });
}
