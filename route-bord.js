// Le bord de la route : poteaux, panneaux, affiches, boites aux lettres, kiosque de Frankie, garage Cle d'or, police cachee.
// Le parcours est coupe en huit bornes de 60 metres ; chaque borne est un ou deux maillages, avec une seule image pour toutes les lettres.
import * as THREE from "three";
import { V, PI, mix, hasard, hauteur, monde, assembleur, bloc, boite, tube, cone, bille, barre, devant, MONDE, PAS } from "./route-matiere.js";
import { rat } from "./enveloppe.js";

const T = "'Barlow Condensed', Impact, sans-serif", BELLE = "Shrikhand, Georgia, serif", COTE = 2048;
const BOIS = 0x7a5a40, FER = 0xa3a8a6, ENCRE = 0x23262a, BLANC = [0.998, 0.002];
// Ou est peinte chaque chose sur la planche : x, y, largeur, hauteur.
const PLANCHE = { casino: [0, 0, 1024, 463], cle: [1024, 0, 1024, 463], meridian: [0, 463, 1024, 463], enseigne: [1024, 463, 1024, 200], auvent: [1024, 663, 512, 256], ville: [1536, 663, 512, 230], merci: [0, 926, 768, 300], vole: [768, 926, 300, 300], char: [1068, 926, 300, 300], max: [1368, 926, 220, 270], bob: [1588, 926, 250, 330], garage: [0, 1226, 1024, 170], vitrine: [0, 1396, 1024, 300], police: [1024, 1260, 512, 110], porte: [1024, 1370, 330, 300], planches: [1536, 1260, 440, 440], arret: [1368, 1200, 200, 56], caisse: [1354, 1390, 180, 180], dalle: [0, 1696, 512, 340] };
const cadre = (n, miroir) => { const [x, y, w, h] = PLANCHE[n], u = [(x + 2) / COTE, 1 - (y + h - 2) / COTE, (x + w - 2) / COTE, 1 - (y + 2) / COTE]; return miroir ? [u[2], u[1], u[0], u[3]] : u; };

function planche(paint) {
  const R = hasard(7331);
  const vieux = (g, w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = R() < 0.5 ? "#00000012" : "#ffffff10"; g.fillRect(R(0, w), R(0, h), R(1, 4), R(1, 18)); } const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#0000"); q.addColorStop(1, "#00000030"); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  const ecrit = (g, t, x, y, f, c, a = "left") => { g.font = f; g.fillStyle = c; g.textAlign = a; g.fillText(t, x, y); };
  const goutte = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y - s * 1.5); g.bezierCurveTo(x + s * 0.3, y - s * 0.7, x + s, y - s * 0.2, x + s, y + s * 0.4); g.arc(x, y + s * 0.4, s, 0, PI); g.bezierCurveTo(x - s, y - s * 0.2, x - s * 0.3, y - s * 0.7, x, y - s * 1.5); };
  const enveloppe = (g, x, y, l, h, c, e) => { g.fillStyle = c; g.strokeStyle = e; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.rect(x - l / 2, y - h / 2, l, h); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - l / 2, y - h / 2); g.lineTo(x, y + h * 0.12); g.lineTo(x + l / 2, y - h / 2); g.stroke(); };
  const losange = (g, w) => { g.fillStyle = "#f0b429"; g.fillRect(0, 0, w, w); g.strokeStyle = "#1b1b1b"; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, w - 24); g.translate(w / 2, w / 2); g.rotate(-PI / 4); };
  const dessins = {
    casino(g, w, h) {
      const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#74131a"); q.addColorStop(1, "#3c0a12"); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.save(); g.globalAlpha = 0.16; for (let i = 0; i < 60; i++) { g.fillStyle = "#e9b949"; goutte(g, i % 12 * 92 + (i / 12 & 1) * 46, (i / 12 | 0) * 100 + 40, 11); g.fill(); } g.restore();
      const o = g.createLinearGradient(700, 40, 930, 420); o.addColorStop(0, "#ffe9a8"); o.addColorStop(0.45, "#e9b949"); o.addColorStop(1, "#a86a18"); g.fillStyle = o; goutte(g, 826, 250, 132); g.fill(); g.lineWidth = 8; g.strokeStyle = "#fff1c4"; g.stroke(); ecrit(g, "7", 818, 368, `400 190px ${BELLE}`, "#8c1a12", "center");
      ecrit(g, "Les Sept", 52, 168, `400 122px ${BELLE}`, "#fff6dc"); ecrit(g, "Larmes", 52, 290, `400 122px ${BELLE}`, "#fff6dc"); ecrit(g, "CASINO · OUVERT DÈS 16 H", 56, 392, `700 58px ${T}`, "#f2cf74"); vieux(g, w, h, 300);
    },
    cle(g, w, h) {
      g.fillStyle = "#edc877"; g.fillRect(0, 0, w, h); g.fillStyle = "#8c1a12"; g.fillRect(0, h - 98, w, 98); g.fillStyle = "#c9992f"; g.fillRect(0, h - 106, w, 8);
      ecrit(g, "Clé d’or", 50, 192, `400 156px ${BELLE}`, "#14231b"); ecrit(g, "CHEZ SACHA · SEPT VÉHICULES", 54, 298, `700 62px ${T}`, "#14231b"); ecrit(g, "ON LIVRE SUR LE PARVIS", 54, h - 30, `700 56px ${T}`, "#fff6dc");
      g.strokeStyle = "#14231b"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.arc(850, 118, 58, 0, 7); g.stroke(); g.beginPath(); g.moveTo(850, 178); g.lineTo(850, 322); g.moveTo(850, 318); g.lineTo(912, 318); g.moveTo(850, 268); g.lineTo(896, 268); g.stroke(); vieux(g, w, h, 300);
    },
    meridian(g, w, h) {
      g.fillStyle = "#123828"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e9b949"; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40);
      g.fillStyle = "#e9b949"; g.beginPath(); g.moveTo(94, 170); g.lineTo(190, 104); g.lineTo(286, 170); g.fill(); g.fillRect(94, 176, 192, 14); for (let k = 0; k < 4; k++) g.fillRect(108 + k * 50, 198, 24, 104); g.fillRect(88, 308, 204, 18);
      ecrit(g, "Banque Meridian", 330, 176, `400 84px ${BELLE}`, "#fff6dc"); ecrit(g, "VOTRE ARGENT DORT BIEN.", 334, 280, `700 70px ${T}`, "#f2cf74"); ecrit(g, "NOUS AUSSI.", 334, 360, `700 70px ${T}`, "#f2cf74"); vieux(g, w, h, 260);
    },
    enseigne(g, w, h) { g.fillStyle = "#f4e3b4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8c1a12"; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24); ecrit(g, "Chez Frankie", 50, 128, `400 104px ${BELLE}`, "#a8231a"); ecrit(g, "OUVERT.", 950, 92, `700 56px ${T}`, "#1d3a2b", "right"); ecrit(g, "D’HABITUDE.", 950, 154, `700 56px ${T}`, "#1d3a2b", "right"); vieux(g, w, h, 120); },
    auvent(g, w, h) { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#f6ead0" : "#bb2a1d"; g.fillRect(k * w / 8, 0, w / 8 + 1, h); } vieux(g, w, h, 90); },
    ville(g, w, h) { g.fillStyle = "#16613f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 18); g.stroke(); ecrit(g, "Hyland Point", 34, 98, `700 84px ${T}`, "#fff"); ecrit(g, "Motel", 34, 190, `700 84px ${T}`, "#fff"); ecrit(g, "2", w - 34, 98, `700 84px ${T}`, "#fff", "right"); ecrit(g, "3", w - 34, 190, `700 84px ${T}`, "#fff", "right"); },
    merci(g, w, h) { g.fillStyle = "#1c4635"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f5dfa0"; g.lineWidth = 7; g.beginPath(); g.roundRect(11, 11, w - 22, h - 22, 20); g.stroke(); ecrit(g, "Hyland Point", w / 2, 106, `400 82px ${BELLE}`, "#fff6dc", "center"); ecrit(g, "MERCI D’ÊTRE PASSÉ.", w / 2, 184, `700 62px ${T}`, "#f5dfa0", "center"); ecrit(g, "ON N’A RIEN VU.", w / 2, 254, `700 62px ${T}`, "#f5dfa0", "center"); vieux(g, w, h, 120); },
    vole(g, w) { losange(g, w); enveloppe(g, 0, 8, 128, 84, "#fff6dc", "#1b1b1b"); g.lineWidth = 9; g.strokeStyle = "#1b1b1b"; g.fillStyle = "#1b1b1b"; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(s * 72, -14 + k * 17); g.quadraticCurveTo(s * 100, -40 + k * 17, s * (122 - k * 14), -46 + k * 24); g.stroke(); } },
    char(g, w) { losange(g, w); g.fillStyle = "#1b1b1b"; g.beginPath(); g.roundRect(-84, 6, 168, 40, 20); g.fill(); g.fillStyle = "#f0b429"; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-60 + k * 30, 27, 9, 0, 7); g.fill(); } g.fillStyle = "#1b1b1b"; g.fillRect(-66, -10, 132, 14); g.beginPath(); g.roundRect(-34, -42, 72, 32, 8); g.fill(); g.fillRect(34, -34, 74, 10); },
    max(g, w, h) { g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1b1b1b"; g.lineWidth = 9; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 14); g.stroke(); ecrit(g, "MAXIMUM", w / 2, 66, `700 48px ${T}`, "#1b1b1b", "center"); ecrit(g, "50", w / 2, 210, `700 160px ${T}`, "#1b1b1b", "center"); ecrit(g, "(MÊME EN CHAR)", w / 2, 246, `700 27px ${T}`, "#1b1b1b", "center"); vieux(g, w, h, 40); },
    bob(g, w, h) { g.fillStyle = "#f3e6c4"; g.fillRect(0, 0, w, h); ecrit(g, "PLOMBERIE", w / 2, 60, `700 58px ${T}`, "#a8231a", "center"); g.strokeStyle = "#23262a"; g.lineWidth = 17; g.lineJoin = "round"; g.beginPath(); g.moveTo(58, 106); g.lineTo(150, 106); g.lineTo(150, 168); g.lineTo(196, 168); g.stroke(); g.fillStyle = "#3f7f9a"; goutte(g, 60, 146, 13); g.fill(); ecrit(g, "DEMANDEZ BOB", w / 2, 232, `700 46px ${T}`, "#23262a", "center"); ecrit(g, "(C’EST PAS GASTON)", w / 2, 268, `700 31px ${T}`, "#23262a", "center"); g.strokeStyle = "#8d8166"; g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(k * w / 7, 288); g.lineTo(k * w / 7, h); g.stroke(); } vieux(g, w, h, 60); },
    garage(g, w, h) { g.fillStyle = "#1a1f1e"; g.fillRect(0, 0, w, h); ecrit(g, "Clé d’or", 60, 124, `400 118px ${BELLE}`, "#f0c04a"); ecrit(g, "IMPORTS ET TROUVAILLES", 940, 106, `700 52px ${T}`, "#f5dfa0", "right"); },
    vitrine(g, w, h) {
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#ffe2a0"); q.addColorStop(0.7, "#d9983f"); q.addColorStop(1, "#7a4a1e"); g.fillStyle = q; g.fillRect(0, 0, w, h);
      for (const [x, c, l] of [[70, "#1c3fa8", 250], [390, "#e9e6dc", 240], [720, "#2f7d3a", 200]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, 236); g.quadraticCurveTo(x + 6, 196, x + l * 0.24, 188); g.quadraticCurveTo(x + l * 0.36, 146, x + l * 0.6, 150); g.quadraticCurveTo(x + l * 0.76, 156, x + l * 0.84, 190); g.quadraticCurveTo(x + l, 198, x + l, 236); g.fill(); g.fillStyle = "#1a1a1a"; for (const k of [0.2, 0.8]) { g.beginPath(); g.arc(x + l * k, 238, 23, 0, 7); g.fill(); } g.fillStyle = "#26323a"; g.beginPath(); g.moveTo(x + l * 0.32, 186); g.quadraticCurveTo(x + l * 0.4, 158, x + l * 0.58, 160); g.quadraticCurveTo(x + l * 0.72, 162, x + l * 0.78, 188); g.fill(); }
      g.fillStyle = "#14191a"; for (let k = 0; k <= 7; k++) g.fillRect(k * (w - 12) / 7, 0, 12, h); g.fillRect(0, 0, w, 12); g.fillRect(0, h - 14, w, 14); g.fillStyle = "#ffffff20"; g.beginPath(); g.moveTo(120, 0); g.lineTo(330, 0); g.lineTo(130, h); g.lineTo(-80, h); g.fill();
    },
    police(g, w, h) { g.fillStyle = "#f3f1ea"; g.fillRect(0, 0, w, h); g.fillStyle = "#1c3f86"; g.fillRect(0, 12, w, 15); g.fillRect(0, h - 27, w, 15); ecrit(g, "POLICE", w / 2, 80, `700 66px ${T}`, "#1c3f86", "center"); },
    porte(g, w, h) { g.fillStyle = "#5d6a6c"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 25) { g.fillStyle = "#ffffff26"; g.fillRect(0, y, w, 4); g.fillStyle = "#00000038"; g.fillRect(0, y + 21, w, 4); } ecrit(g, "ATELIER", w / 2, 160, `700 74px ${T}`, "#e9b949", "center"); },
    planches(g, w, h) { for (let k = 0; k < 6; k++) { const y = k * h / 6; g.fillStyle = ["#b98a5c", "#a97c50", "#c0935f", "#b08357", "#a27449", "#bb8d5e"][k]; g.fillRect(0, y, w, h / 6); for (let i = 0; i < 46; i++) { g.fillStyle = R() < 0.5 ? "#5b3a1e22" : "#ffe3b41c"; g.fillRect(R(-40, w), y + R(3, h / 6 - 5), R(40, 260), R(1, 3)); } g.fillStyle = "#3a2413a0"; g.fillRect(0, y, w, 3); } },
    arret(g, w, h) { g.fillStyle = "#8c1a12"; g.fillRect(0, 0, w, h); ecrit(g, "BIENTÔT", w / 2, 44, `700 46px ${T}`, "#fff6dc", "center"); },
    caisse(g, w, h) { g.fillStyle = "#a97c50"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a5330"; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); g.save(); g.translate(w / 2, h / 2); g.rotate(-0.12); ecrit(g, "FRAGILE", 0, 0, `700 44px ${T}`, "#8c1a12", "center"); ecrit(g, "(LE VENDEUR)", 0, 32, `700 25px ${T}`, "#8c1a12", "center"); g.restore(); },
    dalle(g, w, h) { g.fillStyle = "#aaa9a2"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = R() < 0.5 ? "#0000000f" : "#ffffff14"; g.fillRect(R(0, w), R(0, h), R(2, 6), R(2, 6)); } g.fillStyle = "#6d6c67"; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); }
  };
  const t = paint(COTE, COTE, g => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, COTE, COTE);
    for (const [n, f] of Object.entries(dessins)) { const [x, y, w, h] = PLANCHE[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(g, w, h); g.restore(); }
  });
  return t;
}
// Une couleur qui eclaire toute seule, malgre le soir. e : force.
const luit = (g, e) => { const c = g.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] *= 1 + e; return g; };

export const POTEAUX = Array.from({ length: 16 }, (_, k) => 9 + k * 30), X_POTEAU = 9.6, LAMPE = [X_POTEAU - 2.55, 7.05];

export function bord({ moving, paint, carte, leger }) {
  const R = hasard(31415), map = planche(paint), bornes = [], trous = [], lueurs = [];
  const LUEUR = "{ float lu = max(vColor.r, max(vColor.g, vColor.b)); if (lu > 1.02) outgoingLight = outgoingLight / lu + diffuseColor.rgb * (1. - 1. / lu); }";
  const mats = [monde(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.82 }), { frag: LUEUR }), monde(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.3, metalness: 0.25 }), { frag: LUEUR })];
  for (let i = 0; i < MONDE / PAS; i++) bornes.push({ tas: [[], []], g: new THREE.Group(), z: (i + 0.5) * PAS });
  const M = new THREE.Matrix4();
  // Un objet : construit autour de zero, puis pose sur le terrain a (x, z), tourne de a. p : mat, l : brillant.
  function objet(x, z, a, fabrique, { y, vide, sol } = {}) {
    const b = bornes[Math.floor(z / PAS) % bornes.length], A = [assembleur(BLANC), assembleur(BLANC)], n = [0, 0];
    const outil = k => (...q) => { n[k]++; return A[k].pose(...q); };
    fabrique(outil(0), outil(1));
    M.makeRotationY(a).setPosition(x, y ?? hauteur(x, z), z - b.z);
    n.forEach((c, k) => { if (c) b.tas[k].push(A[k].coule().applyMatrix4(M)); });
    if (vide) trous.push({ x, z, rx: vide[0], rz: vide[1] });
    if (sol) carte.tache("b", x + (sol[3] ?? 0), z, sol[0], sol[1], sol[2] ?? 1);
  }
  const face = (p, n, l, h, x, y, z, e = 0, plus) => { const g = p(new THREE.PlaneGeometry(l, h), 0xffffff, x, y, z, 0, plus ?? 0, 0, 1, cadre(n)); if (e) luit(g, e); return g; };

  // ---- Les poteaux, leurs fils et leurs lampes ----

  const fil = (p, a, b, creux, r) => { const n = leger ? 5 : 8; for (let i = 0; i < n; i++) { const q = t => V(mix(a.x, b.x, t), mix(a.y, b.y, t) - creux * 4 * t * (1 - t), mix(a.z, b.z, t)); barre(p, q(i / n), q((i + 1) / n), r, 0x1d2224, 3); } };
  POTEAUX.forEach((z, k) => objet(X_POTEAU, z, 0, (p, l) => {
    const penche = R(-0.018, 0.018); p(tube(0.19, 0.125, 9.6, 10), 0x6e5540, 0, 4.4, 0, 0, 0, penche);
    p(bloc(2.5, 0.16, 0.13), 0x5c4532, 0, 8.45, -0.12); p(bloc(1.7, 0.13, 0.12), 0x5c4532, 0, 7.65, -0.12);
    for (const s of [-1, 1]) barre(p, V(s * 0.78, 8.4, -0.12), V(0, 7.8, -0.12), 0.022, 0x7f8583);
    for (const s of [-1.05, -0.4, 1.05]) { l(tube(0.05, 0.03, 0.1, 8), 0x9cc7b4, s, 8.6, -0.12); l(tube(0.062, 0.05, 0.05, 8), 0x9cc7b4, s, 8.68, -0.12); }
    if (k % 3 === 1) { l(tube(0.29, 0.29, 0.86, 16), 0xa9afab, -0.46, 6.55, 0); l(tube(0.31, 0.27, 0.09, 16), 0x838a87, -0.46, 7.02, 0); for (const s of [-0.12, 0.12]) p(tube(0.035, 0.025, 0.2, 6), 0x6b4a3a, -0.46 + s, 7.16, 0); }
    // Le bras de la lampe, au-dessus de la chaussee.
    barre(l, V(0, 6.8, 0), V(-1.3, 7.28, 0), 0.035, FER); barre(l, V(-1.3, 7.28, 0), V(-2.4, 7.16, 0), 0.035, FER); l(bloc(0.62, 0.12, 0.26, 0.04), 0x8b918e, -2.6, 7.14, 0); p(tube(0.1, 0.05, 0.2, 5), 0x8d9390, 0.02, 1.7, -0.16);
    for (const s of [-1.05, -0.4, 1.05]) fil(p, V(s, 8.72, -0.12), V(s, 8.72, 29.88), 0.95, 0.017);
    fil(p, V(-0.1, 6.35, 0), V(-0.1, 6.35, 30), 0.7, 0.026);
    if (k % 5 === 2) { const g = face(p, "bob", 0.56, 0.74, 0, 1.75, -0.19, 0, PI); g.rotateZ(0.02); }
    if (k % 5 === 4) face(p, "bob", 0.56, 0.74, 0, 1.75, 0.18);
  }, { y: 0.02 - 0.3, vide: [3.4, 2.6] }));

  // ---- Les grandes affiches ----

  function affiche(x, z, a, n) {
    objet(x, z, a, (p, l) => { // de face, on regarde vers -z local
      for (const e of [-3.3, 0, 3.3]) { p(bloc(0.24, 8.2, 0.2), 0x4c4a47, e, 3.5, -0.24); barre(p, V(e, 5.4, -0.3), V(e, -0.4, -2.3), 0.07, 0x4c4a47); }
      for (const y of [1.6, 3.1]) barre(p, V(-3.3, y, -0.32), V(3.3, y + (y < 2 ? 1.5 : 0), -0.32), 0.045, 0x4c4a47);
      p(bloc(8.9, 4.2, 0.2, 0.05), 0x3a3f3b, 0, 5.75, -0.06); face(p, n, 8.4, 3.8, 0, 5.75, 0.05, 0.5);
      for (const y of [3.7, 7.8]) p(bloc(9, 0.16, 0.3, 0.04), 0x8a7a5a, 0, y, 0);
      p(bloc(8.9, 0.06, 0.8, 0.02), 0x5c5a56, 0, 3.3, 0.5);
      for (const e of [-2.9, 0, 2.9]) { barre(l, V(e, 7.8, 0.02), V(e, 8.35, 1.05), 0.028, 0x5d625f); l(cone(0.2, 0.26, 12), 0x23443a, e, 8.27, 1.12, 0.55); luit(p(bille(0.075, 8), 0xffe0a0, e, 8.15, 1.06), 4); }
    }, { vide: [7.5, 4.5] });
    const c = Math.cos(a), s = Math.sin(a); for (const e of [-2.9, 0, 2.9]) lueurs.push({ x: x + e * c + 1.06 * s, y: hauteur(x, z) + 8.1, z: z - e * s + 1.06 * c, t: 1.5, c: 0xffcf86 });
  }
  affiche(-22, 158, PI - 0.36, "cle"); affiche(-21, 292, PI - 0.3, "meridian"); affiche(-23, 396, PI - 0.36, "casino");
  affiche(20.5, 26, -0.3, "casino"); affiche(21, 236, -0.3, "cle"); affiche(20.5, 452, -0.3, "meridian");

  // ---- Les panneaux ----

  const patte = (p, x, h) => { p(bloc(0.075, h + 0.5, 0.055, 0.01), FER, x, h / 2 - 0.25, 0); for (let y = 0.5; y < h; y += 0.28) p(tube(0.012, 0.012, 0.006, 5), 0x4d5250, x, y, 0.03, PI / 2); };
  const panneau = (x, z, n, l, h, y, dos, ecart = 0, tourne = 0) => objet(x, z, dos ? PI : 0, (p, L) => { for (const s of ecart ? [-ecart, ecart] : [0]) patte(p, s, y + (tourne ? 0.1 : h / 2)); const g = L(bloc(l, h, 0.03, 0.008), 0x59645f, 0, 0, 0); if (tourne) g.rotateZ(PI / 4); g.translate(0, y, 0.045); const f = face(p, n, l * 0.985, h * 0.985, 0, 0, 0, 0.06); if (tourne) f.rotateZ(PI / 4); f.translate(0, y, 0.064); });
  // A droite, tout ce qui est haut reste passe le fosse : la camera de Josephine roule entre la route et ces poteaux.
  panneau(-12.4, 92, "vole", 1.3, 1.3, 2.7, true, 0, 1); panneau(-12.4, 268, "char", 1.3, 1.3, 2.7, true, 0, 1); panneau(-12.2, 134, "max", 0.96, 1.17, 2.5, true);
  panneau(-13.6, 204, "ville", 3.2, 1.42, 2.9, true, 0.95); panneau(8, 66, "merci", 2.9, 1.13, 2.5, false, 0.85); panneau(8, 306, "merci", 2.9, 1.13, 2.5, false, 0.85); panneau(8, 186, "vole", 0.98, 0.98, 2.35, false, 0, 1); panneau(8, 426, "max", 0.74, 0.9, 2.2, false);

  // ---- La cloture, la glissiere et le ponceau ----

  for (const [z0, z1, x] of [[18, 60, -12.4], [172, 250, -12.8], [420, 474, -12.6]]) for (let z = z0; z < z1; z += 3) objet(x, z, 0, p => { p(tube(0.085, 0.07, 1.5, 7), 0x8a6d50, 0, 0.45, 0, R(-0.05, 0.05), 0, R(-0.05, 0.05)); const dy = hauteur(x, z + 3) - hauteur(x, z); for (const y of [0.48, 0.96]) p(bloc(0.045, 0.13, 3.08, 0.012), 0x9a7c5c, 0.08, y + dy / 2 + R(-0.03, 0.03), 1.5, -Math.atan2(dy, 3) + R(-0.012, 0.012)); });
  const onde = new THREE.Shape(); [[0, 0], [0.05, 0.05], [0.05, 0.11], [0, 0.16], [0.05, 0.21], [0.05, 0.27], [0, 0.32], [-0.012, 0.32], [0.036, 0.265], [0.036, 0.215], [-0.014, 0.16], [0.036, 0.105], [0.036, 0.055], [-0.012, 0]].forEach(([x, y], i) => onde[i ? "lineTo" : "moveTo"](x, y));
  const lame = new THREE.ExtrudeGeometry(onde, { depth: 4.02, bevelEnabled: false, steps: 1 });
  for (let z = 316; z < 372; z += 4) objet(-6.5, z, 0, (p, l) => { p(bloc(0.14, 1.3, 0.16, 0.02), 0x8a6d50, -0.05, 0.3, 0); l(lame.clone(), 0xc4c9c6, 0.06, 0.5, 0); l(bloc(0.03, 0.09, 0.07, 0.006), 0xf0a02c, 0.13, 0.66, 0); }, { y: 0 });
  for (const [z, s] of [[316, -1], [372, 1]]) objet(-6.44, z, 0, (p, l) => l(tube(0.17, 0.17, 0.34, 12, 1), 0xf0a02c, 0, 0.66, s * 0.12), { y: 0 });
  for (const s of [-1, 1]) objet(s * 7.3, 345, s > 0 ? PI / 2 : -PI / 2, p => { p(bloc(3.4, 1.7, 0.34, 0.05), 0xa9a69c, 0, -0.25, 0); p(bloc(3.7, 0.2, 0.48, 0.04), 0xb9b6ab, 0, 0.66, 0); p(tube(0.52, 0.52, 0.06, 20), 0x8d8a80, 0, -0.2, 0.17, PI / 2); p(tube(0.42, 0.42, 0.08, 20), 0x0c1110, 0, -0.2, 0.175, PI / 2); }, { y: -0.3, vide: [4, 4] });

  // ---- Les boites aux lettres : la troisieme n'en peut plus ----

  const kraft = [0xc49a64, 0xb58a55, 0xd2ab78, 0xf3e6c4];
  objet(-7.75, 72, -PI / 2, (p, l) => {
    p(bloc(2.5, 0.12, 0.14, 0.02), 0x8a6d50, 0, 0.98, 0); for (const x of [-0.95, 0.95]) p(bloc(0.12, 1.5, 0.12, 0.02), 0x8a6d50, x, 0.3, 0);
    [0x2f6b4f, 0xd9cfae, 0xb3261a].forEach((c, k) => { const x = -0.84 + k * 0.84, ouvre = k === 2; l(bloc(0.32, 0.2, 0.56, 0.03), c, x, 1.15, -0.02); l(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 16, 1, false, -PI / 2, PI).rotateX(PI / 2), c, x, 1.24, -0.02, 0, 0, 0); l(new THREE.CircleGeometry(0.155, 16, 0, PI), ouvre ? 0x1a0d0a : c, x, 1.245, 0.262); if (ouvre) l(bloc(0.31, 0.34, 0.02, 0.01), c, x, 0.98, 0.36, 1.15); l(bloc(0.015, 0.2, 0.05, 0.004), 0xf0c14a, x + 0.175, k ? 1.4 : 1.24, 0.02); });
    for (let i = 0; i < 13; i++) p(bloc(0.29 + R(0, 0.1), 0.012, 0.2, 0.004), kraft[i % 4], 0.84 + R(-0.05, 0.05), 1.09 + i * 0.024, 0.2 + R(0, 0.15), R(-0.2, 0.25), R(-0.5, 0.5), R(-0.25, 0.25));
    for (let i = 0; i < 17; i++) p(bloc(0.32, 0.012, 0.21, 0.004), kraft[i % 4], 0.84 + R(-0.62, 0.55), -0.02 + (i > 10 ? 0.02 : 0) + R(0, 0.03), 0.45 + R(-0.3, 0.75), R(-0.12, 0.12), R(0, 6), R(-0.12, 0.12));
  }, { y: hauteur(-7.75, 72) - 0.14, sol: [1.6, 1.8, 0.8] });

  // ---- Le kiosque de Frankie ----

  objet(-20.4, 112, PI * 0.5 + 0.28, (p, l) => {
    const l0 = 6.2, bois = cadre("planches"); // la face regarde +z local
    p(bloc(l0 + 0.5, 0.22, 3.5, 0.04), 0x8f8a7e, 0, 0.02, -0.2); p(boite(l0, 2.9, 0.14), 0xffffff, 0, 1.5, -1.6, 0, 0, 0, 1, bois); for (const s of [-1, 1]) { p(boite(0.14, 2.9, 2.6), 0xd8402e, s * l0 / 2, 1.5, -0.35); p(bloc(0.2, 3, 0.2, 0.03), 0xf4ead2, s * l0 / 2, 1.55, 0.95); }
    p(boite(l0, 0.98, 0.1), 0xffffff, 0, 0.6, 0.72, 0, 0, 0, 1, bois); p(bloc(l0 + 0.16, 0.09, 0.66, 0.03), 0x7a4f30, 0, 1.13, 0.62); p(boite(l0, 0.1, 2.9), 0x4b3626, 0, 3, -0.35);
    luit(p(boite(l0 - 0.2, 1.7, 0.02), 0xffd9a0, 0, 2.05, -1.51, 0, 0, 0, 1, bois), 0.7);
    for (const y of [1.65, 2.25]) { p(bloc(l0 - 0.5, 0.06, 0.36, 0.015), 0x6b4a30, 0, y, -1.34); for (let k = 0; k < 9; k++) { const x = -2.5 + k * 0.62, t = R(0.2, 0.34); luit(p(bloc(t, t * R(0.8, 1.4), 0.26, 0.02), [0x2f6b4f, 0xe9b949, 0xa8231a, 0x5c7f8a, 0xd2ab78][(k * 3 + (y > 2 ? 1 : 0)) % 5], x, y + 0.18, -1.32), 0.35); } }
    // L'auvent raye, avec sa frange, puis la guirlande.
    p(new THREE.PlaneGeometry(l0 + 0.7, 2.1), 0xffffff, 0, 2.98, 1.42, -PI / 2 + 0.42, 0, 0, 1, cadre("auvent")); p(new THREE.PlaneGeometry(l0 + 0.7, 2.1), 0x8a7a66, 0, 2.965, 1.42, PI / 2 + 0.42, 0, 0, 1, cadre("auvent")); p(new THREE.PlaneGeometry(l0 + 0.7, 0.32), 0xffffff, 0, 2.4, 2.385, 0, 0, 0, 1, cadre("auvent")); p(new THREE.PlaneGeometry(l0 + 0.7, 0.32), 0x9a8a76, 0, 2.4, 2.38, 0, PI, 0, 1, cadre("auvent"));
    for (const s of [-1, 1]) barre(p, V(s * 3.3, 2.5, 2.34), V(s * 3.1, 1.3, 1), 0.03, 0xf4ead2);
    p(bloc(6.4, 1.32, 0.14, 0.04), 0x8c1a12, 0, 3.98, 0.5); face(p, "enseigne", 6.2, 1.16, 0, 3.98, 0.585, 0.55); for (const s of [-2.4, 2.4]) barre(p, V(s, 3.9, 0.42), V(s, 3, -0.7), 0.045, 0x4b3626);
    for (let k = 0; k < 9; k++) { const x = -2.9 + k * 0.725, y = 2.2 - 0.1 * Math.sin(k / 8 * PI); luit(p(bille(0.055, 7), 0xffd07a, x, y, 2.3), 5); lueurs.push({ o: [-20.4, 112, PI * 0.5 + 0.28], x, y: y + 0.05, z: 2.3, t: 0.55, c: 0xffc061 }); }
    // Dehors : caisses, barils, tabouret, sac de sable.
    for (const [x, y, z, s, a] of [[-3.9, 0.36, 0.9, 0.72, 0.2], [-3.75, 1.02, 0.85, 0.58, -0.3], [-4.5, 0.32, 1.5, 0.64, 0.7]]) p(bloc(s, s, s, 0.03), 0xffffff, x, y, z, 0, a, 0, 1, cadre("caisse"));
    for (const [x, z, c] of [[3.8, 0.7, 0x2f6b4f], [4.35, 1.25, 0xb3321f]]) { l(tube(0.3, 0.3, 0.88, 18), c, x, 0.46, z); for (const y of [0.18, 0.46, 0.74]) l(tube(0.318, 0.318, 0.035, 18), c, x, y, z); }
    p(tube(0.2, 0.2, 0.06, 14), 0x8c1a12, 1.5, 0.72, 1.75); for (let k = 0; k < 4; k++) barre(p, V(1.5, 0.7, 1.75), V(1.5 + Math.cos(k * 1.57 + 0.78) * 0.22, 0, 1.75 + Math.sin(k * 1.57 + 0.78) * 0.22), 0.018, 0x5d625f, 5);
    // Le rat a la cle surveille du bord du toit.
    p(bille(0.13, 10), 0x5b534d, 2.75, 3.2, 1.35, 0, 0, 0, [1, 0.9, 1.5]); p(bille(0.085, 9), 0x665d56, 2.75, 3.3, 1.55); for (const s of [-1, 1]) p(new THREE.CircleGeometry(0.052, 9), 0xc99a8c, 2.75 + s * 0.07, 3.38, 1.54);
  }, { vide: [10, 9], sol: [7.5, 7.5, 1, 4] });

  // ---- Le garage Cle d'or, un peu en retrait ----

  objet(-44, 226, PI * 0.5 + 0.34, (p, l) => {
    p(bloc(21, 0.3, 11, 0.05), 0x8f8a7e, 0, 0, -1); p(boite(20, 4.4, 9), 0x3f4a4a, 0, 2.2, -1.4); p(bloc(21, 1.25, 10.4, 0.06), 0x1a1f1e, 0, 4.6, -1); p(bloc(21.2, 0.14, 10.6, 0.03), 0xd9a93c, 0, 3.95, -1);
    face(p, "vitrine", 13.4, 3.5, 2.9, 2.05, 3.13, 1.5); face(p, "porte", 4.4, 3.2, -6.9, 1.85, 3.13, 0.1); face(p, "garage", 12.4, 1.05, 2.4, 4.62, 4.23, 1.1);
    for (let k = 0; k < 3; k++) p(bloc(0.2, 4, 0.2, 0.03), 0xd9a93c, -9.9 + k * 9.9, 2, 4); for (const [x, c] of [[-4, 0x8d9390], [5, 0xa3a8a6]]) l(bloc(1.6, 0.8, 1.2, 0.05), c, x, 5.6, -2);
    for (let k = 0; k < 6; k++) p(boite(0.12, 0.02, 4.2), 0xe8dfc4, -7.5 + k * 3, 0.17, 7.2);
  }, { vide: [17, 17], sol: [12, 15, 1, 10] });
  lueurs.push({ o: [-44, 226, PI * 0.5 + 0.34], x: 2.4, y: 3.4, z: 5, t: 9, c: 0xffb45a });

  // ---- L'auto de police, derriere l'affiche de la banque ----

  objet(-18.2, 300, PI + 0.12, (p, l) => {
    const profil = pts => { const s = new THREE.Shape(); pts.forEach((q, i) => i ? (q.length > 2 ? s.quadraticCurveTo(...q) : s.lineTo(...q)) : s.moveTo(...q)); return s; };
    const corps = new THREE.ExtrudeGeometry(profil([[-2.3, 0.32], [-2.36, 0.74], [-2.3, 0.98, -1.9, 1.0], [1.15, 1.0], [2.16, 0.92, 2.32, 0.66], [2.34, 0.32]]), { depth: 1.66, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 2, curveSegments: 5 }).rotateY(-PI / 2).translate(0.83, 0, 0);
    const cabine = new THREE.ExtrudeGeometry(profil([[-1.55, 0.98], [-1.05, 1.44, -0.65, 1.47], [0.12, 1.47], [0.42, 1.44, 1.05, 0.98]]), { depth: 1.36, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.04, bevelSegments: 2, curveSegments: 5 }).rotateY(-PI / 2).translate(0.68, 0, 0);
    l(corps, 0xf3f1ea); l(cabine, 0x1c2830); l(bloc(1.36, 0.05, 1.05, 0.02), 0xf3f1ea, 0, 1.51, -0.28);
    for (const s of [-1, 1]) { const f = face(l, "police", 2.6, 0.44, 0, 0, 0); f.rotateY(s * PI / 2).translate(s * 0.905, 0.68, -0.1); for (const z of [-1.42, 1.42]) { p(tube(0.34, 0.34, 0.22, 20), 0x17191a, s * 0.82, 0.34, z, 0, 0, PI / 2); l(tube(0.19, 0.19, 0.24, 14), 0xb9bebb, s * 0.825, 0.34, z, 0, 0, PI / 2); } l(bille(0.1, 9), 0xfff6dc, s * 0.6, 0.74, 2.33, 0, 0, 0, [1.3, 0.8, 0.5]); l(bloc(0.3, 0.12, 0.04, 0.01), 0x9c1f14, s * 0.62, 0.78, -2.36); }
    l(bloc(1.1, 0.06, 0.28, 0.02), 0x23262a, 0, 1.56, -0.28); l(bloc(0.46, 0.13, 0.24, 0.04), 0xb3261a, -0.29, 1.63, -0.28); l(bloc(0.46, 0.13, 0.24, 0.04), 0x2a52b8, 0.29, 1.63, -0.28);
  }, { vide: [4, 6], sol: [2.4, 4.5, 0.8] });

  // ---- Le trottoir, quand la ville approche ----

  for (let z = 404; z < 452; z += 4) objet(-6.4, z, 0, p => { p(bloc(0.2, 0.3, 3.98, 0.03), 0xc2bfb4, 1.02, 0.02, 2); p(boite(1.84, 0.26, 3.98), 0xffffff, 0, 0.02, 2, 0, 0, 0, 1, cadre("dalle")); }, { y: 0 });
  objet(7.4, 420, PI / 2 + PI, (p, l) => { for (const y of [0.45, 0.56, 0.68]) p(bloc(1.7, 0.05, 0.13, 0.012), 0x9a6a40, 0, y > 0.5 ? y + 0.12 : y, y > 0.5 ? -0.22 : (y - 0.45)); p(bloc(1.7, 0.05, 0.36, 0.012), 0x9a6a40, 0, 0.45, 0); for (const s of [-0.7, 0.7]) { l(bloc(0.06, 0.45, 0.4, 0.015), 0x23262a, s, 0.22, 0); l(bloc(0.06, 0.5, 0.05, 0.015), 0x23262a, s, 0.66, -0.24, -0.14); } l(tube(0.045, 0.04, 2.5, 8), 0x23262a, 1.5, 1.25, 0); l(tube(0.24, 0.24, 0.04, 18), 0x8c1a12, 1.5, 2.5, 0, PI / 2); face(p, "arret", 0.62, 0.17, 1.5, 2.12, 0.03, 0.05); }, { y: 0.15 });
  objet(-6.7, 432, 0, (p, l) => { l(tube(0.13, 0.12, 0.5, 12), 0xc22c1e, 0, 0.27, 0); l(tube(0.17, 0.17, 0.06, 12), 0xa3231a, 0, 0.03, 0); l(bille(0.13, 12), 0xc22c1e, 0, 0.53, 0); l(tube(0.04, 0.04, 0.06, 6), 0xe9b949, 0, 0.68, 0); for (const s of [-1, 1]) l(tube(0.06, 0.06, 0.1, 8), 0xe9b949, s * 0.15, 0.36, 0, 0, 0, PI / 2); }, { y: 0.15 });

  // ---- Coulage ----

  for (const b of bornes) {
    b.tas.forEach((t, k) => { if (!t.length) return; const m = new THREE.Mesh(fusion(t), mats[k]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; b.g.add(m); });
    delete b.tas; b.g.position.z = b.z; moving.add(b.g);
  }
  function fusion(liste) {
    const n = liste.reduce((s, g) => s + g.attributes.position.count, 0), g = new THREE.BufferGeometry();
    for (const [k, l] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 3]]) { const a = new Float32Array(n * l); let o = 0; for (const q of liste) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, l)); }
    liste.forEach(q => q.dispose()); return g;
  }
  const sens = V();
  // Les lueurs donnees dans le repere d'un objet passent dans celui de la route.
  for (const q of lueurs) if (q.o) { const [x, z, a] = q.o, c = Math.cos(a), s = Math.sin(a); [q.x, q.z] = [x + q.x * c + q.z * s, z - q.x * s + q.z * c]; q.y += hauteur(x, z); delete q.o; }

  return {
    trous, lueurs,
    // Une borne derriere la camera n'est pas dessinee, sauf la plus proche, dont l'ombre peut depasser.
    avance(camera) { camera.getWorldDirection(sens); for (const b of bornes) { const z = devant(b.z); b.g.position.z = z; b.g.visible = Math.abs(z) < 225 && (z - camera.position.z) * sens.z > -46; for (const m of b.g.children) m.castShadow = Math.abs(z) < 60; } }
  };
}
