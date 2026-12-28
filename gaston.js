// Gaston : son deguisement (tres mauvais), son sac de linge sale, et sa facon d'etre. Le corps, les mains et le visage sont dans perso-corps.js.
// Le coffre et le casino s'en servent tous les deux.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { corps } from "./perso-corps.js";
export { patron } from "./perso-corps.js";

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TITRE = "'Barlow Condensed', Impact, sans-serif";

// ---- Le deguisement : un loup, une moustache croche et une veste qui dit tout ----

// La veste reprend la peau du torse, un peu plus large. Ses bords sont coupes dans l'image, pas dans le maillage.
function tissuVeste(geo) {
  const { position: p, normal: n, skinIndex: si, skinWeight: sw } = geo.attributes, ix = geo.index.array, pos = [], nor = [], uv = [], ji = [], jw = [];
  const os = i => { let m = 0, b = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > m) { m = w; b = si.getComponent(i, k); } } return b; };
  const bon = Uint8Array.from({ length: p.count }, (_, i) => os(i) < 2 && p.getY(i) > 0.79 && p.getY(i) < 1.29 ? 1 : 0);
  for (let t = 0; t < ix.length; t += 3) {
    const l = [ix[t], ix[t + 1], ix[t + 2]];
    if (!l.some(i => bon[i])) continue;
    const dos = l.reduce((s, i) => s + n.getZ(i), 0) < 0;
    for (const i of l) {
      const x = p.getX(i), y = p.getY(i), e = 0.024;
      pos.push(x + n.getX(i) * e, y + n.getY(i) * e, p.getZ(i) + n.getZ(i) * e); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(dos ? 0.5 + (0.27 - x) / 1.08 : (x + 0.27) / 1.08, (y - 0.78) / 0.52);
      for (let k = 0; k < 4; k++) { ji.push(si.getComponent(i, k)); jw.push(sw.getComponent(i, k)); }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [nom, l] of [["position", pos], ["normal", nor], ["uv", uv]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(l, nom === "uv" ? 2 : 3));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(ji, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(jw, 4));
  return g;
}
const artVeste = paint => paint(1024, 512, (g, w, h) => {
  g.fillStyle = "#ff6512"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) { g.fillStyle = i % 2 ? "#00000012" : "#ffd9a814"; g.fillRect(Math.random() * w, Math.random() * h, 5, 1.5); }
  const bande = (x, y, l, k) => { g.fillStyle = "#e9e04a"; g.fillRect(x, y, l, k); const o = Math.min(l, k) * 0.22; g.fillStyle = "#dfe6e4"; if (l > k) g.fillRect(x, y + o, l, k - o * 2); else g.fillRect(x + o, y, l - o * 2, k); };
  bande(0, 392, w, 50);
  for (const m of [256, 768]) for (const s of [-1, 1]) bande(m + s * 122 - 17, 0, 34, 392);
  // Dans le dos, au gros crayon.
  g.save(); g.translate(762, 0); g.rotate(-0.045); g.textAlign = "center"; g.fillStyle = "#fff6dc"; g.fillRect(-108, 96, 216, 262);
  g.fillStyle = "#14110d"; g.font = `700 128px ${TITRE}`; g.fillText("PAS", 0, 208); g.font = `700 126px ${TITRE}`; g.fillText("GASTON", 0, 332, 204); g.restore();
  // Devant : ses medailles, qu'il n'a pas pu s'empecher de garder, et un faux nom.
  ["#c2281c", "#f4efe2", "#2448a8", "#f4efe2", "#d9a441", "#c2281c"].forEach((c, i) => { g.fillStyle = c; g.fillRect(312 + i * 13, 150, 13, 22); });
  g.save(); g.translate(140, 196); g.rotate(0.07); g.fillStyle = "#fffaf0"; g.fillRect(-52, -36, 104, 78); g.fillStyle = "#c22c1e"; g.fillRect(-52, -36, 104, 26); g.textAlign = "center"; g.fillStyle = "#fffaf0"; g.font = `700 22px ${TITRE}`; g.fillText("BONJOUR", 0, -16); g.fillStyle = "#14110d"; g.font = `700 50px ${TITRE}`; g.fillText("BOB", 0, 35); g.restore();
  // Elle ferme pas : ouverte devant. Emmanchures, ourlet et encolure.
  g.globalCompositeOperation = "destination-out"; g.beginPath(); g.moveTo(178, 0); g.lineTo(334, 0); g.lineTo(290, 170); g.lineTo(282, h); g.lineTo(230, h); g.lineTo(222, 170); g.fill();
  g.fillRect(0, h - 26, w, 26); g.fillRect(0, 0, w, 8);
  for (const m of [256, 768]) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(m + s * 256, 0); g.lineTo(m + s * 172, 0); g.bezierCurveTo(m + s * 172, 130, m + s * 178, 226, m + s * 214, 258); g.lineTo(m + s * 256, 258); g.fill(); } g.beginPath(); g.ellipse(m, 0, 92, m > 500 ? 26 : 60, 0, 0, 7); g.fill(); }
  g.globalCompositeOperation = "source-over";
});
const CX = -0.017; // le milieu de sa face
function faux(paint) {
  const tete = new THREE.Group(), noir = new THREE.MeshStandardMaterial({ color: 0x15110f, roughness: 0.55, side: THREE.DoubleSide });
  const loup = new THREE.PlaneGeometry(0.32, 0.14, 40, 8), p = loup.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.156 * Math.sqrt(Math.max(0, 1 - (p.getX(i) / 0.166) ** 2)) - Math.max(0, -p.getY(i)) * 0.06);
  loup.computeVertexNormals();
  const art = paint(512, 224, (g, w, h) => {
    g.translate(w / 2, h / 2); g.fillStyle = "#181310";
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(s * 40, -84, s * 120, -98); g.quadraticCurveTo(s * 220, -104, s * 254, -40); g.quadraticCurveTo(s * 246, 40, s * 178, 88); g.quadraticCurveTo(s * 110, 112, s * 48, 88); g.quadraticCurveTo(s * 20, 70, 0, 44); g.fill(); }
    g.fillRect(-3, -30, 6, 74); g.globalCompositeOperation = "destination-out";
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 95, 8 - s * 5, 68, 68, 0, 0, 7); g.fill(); }
  });
  const masque = new THREE.Mesh(loup, new THREE.MeshStandardMaterial({ map: art, alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide }));
  masque.position.set(CX, 1.522, 0);
  const ruban = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.024, 44, 1, true, 1.05, PI * 2 - 2.1).scale(0.172, 1, 0.196), noir);
  ruban.position.set(CX, 1.53, -0.012);
  for (const [a, l] of [[0.5, 0.1], [-0.4, 0.085], [2.1, 0.05], [-2.1, 0.05]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, l, 0.006).translate(0, -l / 2, 0), noir); b.position.set(CX, 1.53, -0.212); b.rotation.set(0.12, 0, a); tete.add(b); }
  const croc = s => {
    const c = new THREE.CatmullRomCurve3([[0.004, 0], [0.034, 0.004], [0.066, -0.01], [0.096, -0.004], [0.114, 0.018], [0.11, 0.038]].map(([x, y]) => V(s * x, y, -3.4 * x * x))), t = new THREE.TubeGeometry(c, 30, 1, 10), p = t.attributes.position, o = V();
    for (let i = 0; i <= 30; i++) { c.getPointAt(i / 30, o); const u = i / 30, r = 0.004 + 0.018 * Math.sin(PI * Math.min(1, 0.32 + u * 0.72)) ** 1.3; for (let k = 0; k <= 10; k++) { const n = i * 11 + k; p.setXYZ(n, o.x + (p.getX(n) - o.x) * r, o.y + (p.getY(n) - o.y) * r, o.z + (p.getZ(n) - o.z) * r * 0.8); } }
    t.computeVertexNormals();
    return t;
  };
  const moustache = new THREE.Mesh(mergeGeometries([croc(1), croc(-1)]), new THREE.MeshStandardMaterial({ color: 0x3a2012, roughness: 0.8, side: THREE.DoubleSide }));
  moustache.position.set(CX + 0.006, 1.436, 0.158); moustache.rotation.z = 0.13;
  tete.add(masque, ruban, moustache);
  tete.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return tete;
}

// Le sac : l'origine est au goulot, la ou on le tient. Il mesure 0,36 sous le goulot.
export function sacLinge(paint) {
  const g = new THREE.LatheGeometry([[0.001, 0], [0.12, 0], [0.168, 0.03], [0.188, 0.1], [0.184, 0.18], [0.15, 0.26], [0.09, 0.325], [0.05, 0.36], [0.06, 0.385], [0.094, 0.425], [0.088, 0.425], [0.045, 0.37], [0.001, 0.35]].map(([x, y]) => new THREE.Vector2(x, y)), 40), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + Math.sin(a * 11) * 0.09 * clamp((y - 0.2) / 0.12, 0, 1) + Math.sin(a * 3 + y * 14) * 0.035; p.setXYZ(i, x * k, y - 0.36, z * k); }
  g.computeVertexNormals(); g.rotateY(PI);
  const art = paint(1024, 512, (c, w, h) => {
    c.fillStyle = "#e4d6b4"; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) for (let x = (y / 6 % 2) * 6; x < w; x += 12) { c.fillStyle = "#c9b88f66"; c.fillRect(x, y, 6, 6); }
    for (let i = 0; i < 40; i++) { c.fillStyle = "#8a734418"; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 10 + Math.random() * 30, 0, 0, 7); c.fill(); }
    c.fillStyle = "#1c2c4a"; c.textAlign = "center"; for (const x of [0, w / 2, w]) { c.save(); c.translate(x, 0); c.scale(1.7, 1); c.font = `700 60px ${TITRE}`; c.fillText("LINGE", 0, 358); c.fillText("SALE", 0, 412); c.restore(); }
  });
  const sac = new THREE.Group(), toile = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: art, roughness: 0.95, side: THREE.DoubleSide }));
  const corde = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.01, 6, 24).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0xa8732e, roughness: 0.9 }));
  toile.castShadow = toile.receiveShadow = corde.castShadow = true;
  sac.add(toile, corde);
  return sac;
}

// ---- Un Gaston ----

// habille : au besoin, adapte chaque matiere aux lumieres du plateau.
export function gaston(patron, { paint, habille = m => m }) {
  const lui = corps(patron, { habille }), { os, O, chair, corps: racine } = lui;
  let habits = null;
  // Le deguisement est cousu a la premiere demande.
  lui.deguise = oui => {
    if (oui && !habits) {
      const v = new THREE.SkinnedMesh(tissuVeste(patron.geo), habille(new THREE.MeshStandardMaterial({ map: artVeste(paint), alphaTest: 0.5, roughness: 0.7, side: THREE.DoubleSide })));
      v.bind(chair, new THREE.Matrix4()); v.frustumCulled = false; v.castShadow = v.receiveShadow = true;
      const t = faux(paint); t.traverse(o => { if (o.isMesh) o.material = habille(o.material); }); t.position.copy(O[2]).negate(); os[2].add(t); racine.add(v);
      habits = [v, t];
    }
    habits?.forEach(o => { o.visible = oui; });
  };
  return lui;
}
