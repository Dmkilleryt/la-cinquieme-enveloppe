// Les deux habitues de l'atelier : le raton, qui touche a tout, et le chat, qui dort sur ce qui chauffe.
import * as THREE from "three";
import { PI, TAU, V, NOIR, BLANC, OR, ROUGE, clamp } from "./decors.js";

// Un tube de grosseur variable le long d'une courbe, decoupe en bandes de couleur.
function bandes(c, pts, rayon, couleurs, n, fam = "mat") {
  const courbe = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), m = 3, K = 10, F = courbe.computeFrenetFrames(n * m, false), p = V(), q = V();
  for (let b = 0; b < n; b++) {
    const pos = [], nor = [], ix = [];
    for (let j = 0; j <= m; j++) {
      const k = b * m + j, u = k / (n * m), r = rayon(u); courbe.getPointAt(u, p);
      for (let i = 0; i <= K; i++) { const a = i / K * TAU; q.copy(F.normals[k]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[k], Math.sin(a)); pos.push(p.x + q.x * r, p.y + q.y * r, p.z + q.z * r); nor.push(q.x, q.y, q.z); }
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i, d = a + K + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix);
    c[fam](g, couleurs[b % couleurs.length]);
  }
}
const ovale = (o, a, b, d, n = 18) => o.bille(1, n).scale(a, b, d);

export function raton(o, c) {
  const root = new THREE.Group(), corps = new THREE.Group(), tete = new THREE.Group(), queue = new THREE.Group(), bras = [new THREE.Group(), new THREE.Group()], paupieres = new THREE.Group();
  const POIL = 0x7f786c, FONCE = 0x3a3632, CLAIR = 0xd9d0bd, MASQUE = 0x231f1d;
  // Le corps, le ventre et les pattes.
  c.mat(ovale(o, 0.4, 0.47, 0.36, 20), POIL, 0, 0.5, 0); c.mat(ovale(o, 0.29, 0.36, 0.2), CLAIR, 0, 0.47, 0.2);
  for (const s of [-1, 1]) { c.mat(ovale(o, 0.17, 0.2, 0.2, 14), POIL, s * 0.23, 0.2, 0.08); c.mat(ovale(o, 0.12, 0.075, 0.2, 14), FONCE, s * 0.22, 0.075, 0.2); }
  c.coule(corps);
  // La tete : bajoues, masque, sourcils, museau.
  c.mat(ovale(o, 0.45, 0.35, 0.36, 22), POIL, 0, 0.12, 0);
  for (const s of [-1, 1]) {
    c.mat(ovale(o, 0.2, 0.15, 0.17), CLAIR, s * 0.27, -0.02, 0.13, 0, 0, s * 0.35);
    c.mat(ovale(o, 0.185, 0.115, 0.1), MASQUE, s * 0.18, 0.1, 0.28, 0, s * 0.5, s * -0.38);
    c.mat(ovale(o, 0.16, 0.05, 0.08, 14), CLAIR, s * 0.18, 0.255, 0.25, -0.3, s * 0.4, s * -0.3);
    c.mat(ovale(o, 0.13, 0.15, 0.06, 14), FONCE, s * 0.31, 0.42, -0.02, 0, 0, s * -0.4); c.mat(ovale(o, 0.08, 0.1, 0.04, 12), CLAIR, s * 0.31, 0.42, 0.035, 0, 0, s * -0.4);
    c.laque(ovale(o, 0.088, 0.092, 0.06, 16), BLANC, s * 0.155, 0.12, 0.345); c.laque(ovale(o, 0.042, 0.047, 0.02, 12), NOIR, s * 0.14, 0.108, 0.399);
  }
  c.mat(ovale(o, 0.16, 0.115, 0.17), CLAIR, 0, -0.03, 0.36); c.mat(ovale(o, 0.05, 0.12, 0.05, 10), FONCE, 0, 0.12, 0.35); c.laque(ovale(o, 0.058, 0.042, 0.04, 12), NOIR, 0, 0.03, 0.52);
  c.mat(o.tige([[-0.07, -0.075, 0.51], [0, -0.055, 0.53], [0.09, -0.095, 0.5]], 0.009, 8, 5), MASQUE);
  c.coule(tete); tete.position.y = 0.98; tete.scale.setScalar(1.08);
  // Les paupieres tombantes : il en a vu d'autres.
  for (const s of [-1, 1]) c.mat(new THREE.SphereGeometry(0.1, 14, 7, 0, TAU, 0, PI * 0.46).scale(1, 1.05, 0.72), MASQUE, s * 0.155, 0.12, 0.345, 0.32, 0, s * -0.12);
  c.coule(paupieres, false); tete.add(paupieres);
  for (const s of [-1, 1]) { const b = bras[s < 0 ? 0 : 1]; c.mat(o.tige([[0, 0, 0], [s * 0.06, -0.15, 0.06], [s * 0.03, -0.27, 0.17]], 0.082, 8, 9), POIL); c.mat(ovale(o, 0.09, 0.07, 0.1, 12), FONCE, s * 0.03, -0.29, 0.22); for (const k of [-1, 0, 1]) c.mat(ovale(o, 0.022, 0.022, 0.06, 8), FONCE, s * 0.03 + k * 0.045, -0.3, 0.31, 0, k * 0.3); c.coule(b); b.position.set(s * 0.33, 0.74, 0.08); }
  bandes(c, [[0, 0, 0], [0.14, 0.02, -0.26], [0.42, 0.12, -0.42], [0.66, 0.36, -0.36], [0.7, 0.62, -0.26]], u => 0.075 + 0.1 * Math.sin(PI * clamp(u * 0.86 + 0.1)), [POIL, FONCE], 8);
  c.coule(queue); queue.position.set(0, 0.2, -0.24);
  root.add(corps, tete, queue, ...bras);
  return {
    root, tete, bras, queue, corps,
    // c : horloge ; ecrase : 0 au repos, positif aplati, negatif etire ; vers : ou il regarde, de -1 a 1 ; haut : bras leves.
    vit(clock, ecrase = 0, vers = Math.sin(clock * 0.43) * 0.5 + Math.sin(clock * 0.19 + 2) * 0.4, haut = 0) {
      const souffle = Math.sin(clock * 2.1) * 0.012, y = 1 - ecrase * 0.3 + souffle, w = 1 + ecrase * 0.2 - souffle * 0.6;
      corps.scale.set(w, y, w); tete.position.y = 0.98 * y; bras.forEach((b, k) => { b.position.y = 0.74 * y; b.rotation.set(-haut * 2.5 + Math.sin(clock * 1.7 + k) * 0.05, 0, (k ? 1 : -1) * haut * 0.3); });
      tete.rotation.set(Math.sin(clock * 0.61) * 0.05 + ecrase * 0.2, vers * 0.6, Math.sin(clock * 0.37 + 1) * 0.07);
      queue.rotation.set(0, Math.sin(clock * 1.3) * 0.22 + Math.sin(clock * 0.53) * 0.15, 0);
      const cil = (clock * 0.23) % 1 < 0.03 || (clock * 0.23 + 0.47) % 1 < 0.02 ? 1 : 0; paupieres.rotation.x = cil * 0.28; paupieres.position.set(0, cil * -0.03, cil * 0.02);
    }
  };
}

export function chat(o, c) {
  const root = new THREE.Group(), corps = new THREE.Group(), tete = new THREE.Group(), queue = new THREE.Group(), dort = new THREE.Group(), veille = new THREE.Group();
  const ROUX = 0xd9833c, RAYE = 0xa85522, CLAIR = 0xf6e2c0;
  c.mat(ovale(o, 0.56, 0.27, 0.34, 22), ROUX, 0, 0.25, 0); c.mat(ovale(o, 0.3, 0.27, 0.32), ROUX, 0.3, 0.26, 0);
  for (const [x, r] of [[-0.12, 0.275], [0.06, 0.285], [0.24, 0.285], [0.42, 0.25]]) c.mat(o.tore(r, 0.03, 22, 6, PI * 0.8).scale(1.16, 1, 1.5), RAYE, x, 0.26, 0, 0, PI / 2, 0); // les rayures du dos
  for (const s of [-1, 1]) c.mat(ovale(o, 0.17, 0.075, 0.08, 12), CLAIR, -0.52, 0.075, s * 0.12 + 0.06);
  c.coule(corps);
  c.mat(ovale(o, 0.25, 0.21, 0.22, 18), ROUX, 0, 0, 0); c.mat(ovale(o, 0.11, 0.075, 0.08, 12), CLAIR, 0, -0.06, 0.18); c.laque(ovale(o, 0.03, 0.022, 0.02, 8), 0xb5564a, 0, -0.025, 0.255);
  for (const s of [-1, 1]) { c.mat(new THREE.ConeGeometry(0.095, 0.17, 4, 1).rotateY(PI / 4).scale(1, 1, 0.5), ROUX, s * 0.15, 0.21, 0, 0, 0, s * -0.25); c.mat(new THREE.ConeGeometry(0.055, 0.1, 4, 1).rotateY(PI / 4).scale(1, 1, 0.5), 0xe9a59a, s * 0.148, 0.2, 0.03, 0, 0, s * -0.25); }
  for (const x of [-0.07, 0, 0.07]) c.mat(ovale(o, 0.014, 0.06, 0.02, 8), RAYE, x, 0.15, 0.155, -0.6);
  c.peint(o.tore(0.2, 0.026, 24, 6), ROUGE, 0, -0.12, -0.02, PI / 2 - 0.25); c.metal(ovale(o, 0.035, 0.035, 0.03, 10), OR, 0, -0.19, 0.18);
  c.coule(tete); tete.position.set(-0.48, 0.34, 0.12);
  for (const s of [-1, 1]) c.mat(o.tore(0.042, 0.011, 10, 5, PI), 0x4a2412, s * 0.095, 0.035, 0.2, -0.1, s * 0.4, PI);
  c.coule(dort, false);
  for (const s of [-1, 1]) { c.laque(ovale(o, 0.05, 0.046, 0.03, 12), 0xbfd45a, s * 0.095, 0.03, 0.19, 0, s * 0.4); c.laque(ovale(o, 0.014, 0.036, 0.012, 8), NOIR, s * 0.1, 0.03, 0.218, 0, s * 0.4); }
  c.coule(veille, false); tete.add(dort, veille);
  bandes(c, [[0, 0, 0], [0.16, 0.02, 0.1], [0.14, 0.01, 0.34], [-0.12, 0, 0.44], [-0.42, 0.02, 0.42]], u => 0.075 - u * 0.02, [ROUX, RAYE], 7);
  c.coule(queue); queue.position.set(0.52, 0.09, 0.02);
  root.add(corps, tete, queue);
  return {
    root,
    // eveil : 0 il dort, 1 il leve la tete et regarde.
    vit(clock, eveil = 0) {
      corps.scale.y = 1 + Math.sin(clock * 1.5) * 0.022;
      tete.position.y = 0.27 + eveil * 0.21; tete.rotation.set(0.18 - eveil * 0.12, -0.12 + eveil * Math.sin(clock * 0.5) * 0.4, (1 - eveil) * 0.2);
      dort.visible = eveil < 0.5 || (clock * 0.21) % 1 < 0.03; veille.visible = !dort.visible;
      queue.rotation.y = Math.sin(clock * 0.9) * 0.05 + eveil * Math.sin(clock * 2.3) * 0.12;
    }
  };
}
