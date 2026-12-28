// Les quatre etapes de l'installation, cote a cote dans le meme lieu : l'atelier au soleil couchant, puis le motel a la nuit tombante.
// La trousse commune est dans decors.js, les murs et le ciel dans atelier-coque.js, chaque scene dans son atelier-pas.
import * as THREE from "three";
import { trousse, GAP, PI, mix, clamp } from "./decors.js";
import { coque } from "./atelier-coque.js";
import { pas1, LUMIERE as L1 } from "./atelier-pas1.js";
import { pas2, LUMIERE as L2 } from "./atelier-pas2.js";
import { pas3, LUMIERE as L3 } from "./atelier-pas3.js";
import { pas4, LUMIERE as L4 } from "./atelier-pas4.js";

const D = PI / 180;
// L'ambiance de chaque etape ; entre deux, on glisse de l'une a l'autre. soleil : [couleur, force, x, y, z depuis l'etape].
const AMBIANCES = [
  { ciel: 0xc4d8e6, sol: 0x35383a, hemi: 0.6, soleil: [0xffac54, 9, 5, 12.5, -18], brume: [0x36403e, 16, 80], eclat: [0.55, 0.8, 0.3] },
  { ciel: 0xd4e2ec, sol: 0x33393a, hemi: 0.8, soleil: [0xffd9a8, 1.1, -9, 17, 13], brume: [0x14292e, 17, 64], eclat: [0.65, 0.78, 0.32] },
  { ciel: 0xc4d8e6, sol: 0x35383a, hemi: 0.6, soleil: [0x7db8f4, 7, 9, 6.6, -20], brume: [0x24363f, 18, 84], eclat: [0.55, 0.8, 0.3] },
  { ciel: 0x7fb0b8, sol: 0x2a2620, hemi: 0.85, soleil: [0x9fc4d8, 0.9, -8, 15, 12], brume: [0x17383c, 20, 95], eclat: [0.75, 0.74, 0.34] }
];
// Sur un ecran en hauteur, le sujet vit dans la moitie haute : cadrages a part. [x, y vise, recul, hauteur de l'oeil, decalage]
const DEBOUT = [[0.35, 2.35, 19.5, 4.2, -0.27], [0.4, 2.3, 19, 4, -0.22], [0.9, 2.35, 20, 4, -0.2], [0.2, 2.5, 20, 3.4, -0.2]];

// Une petite scene dont on tire les reflets : des boites lumineuses dans une piece.
function boiteLumineuse(fond, liste) {
  const s = new THREE.Scene(), pose = (w, h, x, y, z, hex, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(fond);
  for (const l of liste) pose(...l);
  return s;
}
const atelierLumineux = () => boiteLumineuse(0x1d2a22, [[9, 5, -1, 4, -9, 0xffc27a, 7], [3, 3, 7, 7, 4, 0xfff0e0, 6], [4, 4, -7, 6, 2, 0x8fc4f0, 6], [12, 4, 0, 1, 12, 0x35513f, 1], [16, 16, 0, -6, 0, 0x44464a, 0.8], [2, 5, -10, 3, 0, 0x8fd0b8, 2]]);
const soirLumineux = () => boiteLumineuse(0x0e2a30, [[40, 4, 0, 1.4, -14, 0xff9a52, 2.4], [40, 9, 0, 8, -14, 0x2c6a6c, 1.6], [30, 30, 0, 14, 0, 0x123642, 1.2], [6, 3, -7, 4, 3, 0xff4a2c, 3], [9, 2, 2, 3, -4, 0xffb45e, 5], [30, 30, 0, -8, 0, 0x171c1c, 1]]);

export async function plateau(kit) {
  const { calm, etat, scene, lumieres: { hemi, key, pop, gyro } } = kit, o = trousse(kit), root = new THREE.Group();
  const L = [L1, L2, L3, L4].map((l, i) => o.lampes(i, l.k, l.l));
  const generateur = new THREE.PMREMGenerator(kit.renderer); o.soir = generateur.fromScene(soirLumineux(), 0.03).texture; generateur.dispose();
  await kit.souffle(); root.add(coque(o, L).root);
  const pas = [];
  for (const [i, f] of [pas1, pas2, pas3, pas4].entries()) { await kit.souffle(); const p = f(o, L[i]); p.t = 0; p.root.position.x = i * GAP; root.add(p.root); pas.push(p); }

  // La microcar et les personnages arrivent quand leurs modeles sont la ; sans eux, les scenes restent completes.
  const voiture = kit.modele("micro").then(g => { pas.forEach(p => p.gare?.(g.scene)); kit.eveille(); });
  const invites = import("./figurant.js").then(m => Promise.all(pas.map(p => p.invite && !(kit.leger && p.facultatif) ? m.figurant(kit, p.invite).then(f => { p.accueille(f); kit.eveille(); }).catch(() => {}) : 0))).catch(() => {});

  const look = { hemi: [0xc4d8e6, 0x35383a, 0.6], key: [0xffac54, 9, [5, 12.5, -18]], env: 0.5, fog: [0x36403e, 16, 80], bg: 0x12291f, pop: 0, eclat: [0.55, 0.8, 0.3], pose: true, reculHaut: 1, syHaut: -0.22, ciel: atelierLumineux, cielFlou: 0.03, cadreOmbre: { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }, creux: 0.8, creuxRayon: 0.5, ton: { contraste: 1.06, couleur: 1.04, ombres: [0, 0.006, 0.012], clairs: [0.004, 0.002, 0.002] } };
  const a = new THREE.Color(), b = new THREE.Color(), entre2 = (c, x, y, k) => c.copy(a.set(x)).lerp(b.set(y), k), debout = [0, 0, 0, 0, 0];
  let u = 0;
  function ambiance() {
    const i = Math.min(2, Math.floor(u)), k = clamp(u - i), A = AMBIANCES[i], B = AMBIANCES[i + 1], s = A.soleil, q = B.soleil;
    entre2(hemi.color, A.ciel, B.ciel, k); entre2(hemi.groundColor, A.sol, B.sol, k); hemi.intensity = mix(A.hemi, B.hemi, k);
    // Le soleil baisse un instant pendant le trajet : son changement de cote ne se voit pas.
    entre2(key.color, s[0], q[0], k); key.intensity = mix(s[1], q[1], k) * (1 - 0.9 * Math.sin(k * PI)); look.key[2][0] = mix(s[2], q[2], k); key.position.y = mix(s[3], q[3], k); key.position.z = mix(s[4], q[4], k);
    if (scene.fog) { entre2(scene.fog.color, A.brume[0], B.brume[0], k); scene.fog.near = mix(A.brume[1], B.brume[1], k); scene.fog.far = mix(A.brume[2], B.brume[2], k); }
    for (let j = 0; j < 3; j++) look.eclat[j] = mix(A.eclat[j], B.eclat[j], k);
    for (let j = 0; j < 5; j++) debout[j] = mix(DEBOUT[i][j] + (j ? 0 : i * GAP), DEBOUT[i + 1][j] + (j ? 0 : (i + 1) * GAP), k);
    look.syHaut = debout[4];
  }
  return {
    root, look,
    shots: {
      pas1: { a: -7 * D, r: 10.4, h: 2.3, y: 2.6, sx: 0.2, sy: 0.02 },
      pas2: { x: GAP, a: 9 * D, r: 10.4, h: 2.5, y: 2.75, sx: -0.21, sy: 0.02 },
      pas3: { x: GAP * 2, a: -5 * D, r: 10.8, h: 2.4, y: 2.5, sx: 0.2, sy: 0.02 },
      pas4: { x: GAP * 3, a: 7 * D, r: 9.6, h: 2, y: 2.35, sx: -0.22, sy: 0.03 }
    },
    pret: () => Promise.all([voiture.catch(() => {}), invites]),
    // Au bureau, le tapis cache le sol : pas de reflet, donc une image de moins a calculer.
    entre() { for (const p of pas) p.t = 0; scene.onBeforeRender = (...a) => { if (Math.abs(u - 1) > 0.02) o.reflet(...a); }; },
    sort() { scene.onBeforeRender = () => {}; },
    avance(dt) {
      u = clamp(etat.lens.x / GAP, 0, 3);
      ambiance();
      const clock = calm ? 3 : etat.clock;
      pop.userData.base = gyro.intensity = 0;
      pas.forEach((p, i) => {
        const loin = Math.abs(u - i), avant = p.t;
        p.root.visible = loin < 0.98;
        if (!p.root.visible) { p.t = 0; return; }
        // Une etape se joue quand on y arrive ; elle se rembobine seulement une fois hors de vue.
        if (calm) p.t = p.duree; else if (p.t > 0 || loin < 0.35) p.t += dt;
        p.joue(p.t, avant, clock, dt, 1 - loin, pop, gyro);
      });
    },
    cadre(_, { tall, oeil, cible }) {
      if (!tall) return;
      const [x, y, r, h] = debout, angle = etat.lens.a * 0.7;
      cible.set(x, y, 0); oeil.set(x + Math.sin(angle) * r, h, Math.cos(angle) * r);
    }
  };
}
