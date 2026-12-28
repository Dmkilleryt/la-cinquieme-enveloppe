// Gaston : un seul modele charge, autant de Gaston qu'il faut. Quinze os poses par calcul (pieds et poings vont ou on leur dit, rien ne glisse),
// son deguisement (tres mauvais) et son sac de linge sale. Le coffre et le casino s'en servent tous les deux.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const near = (a, b, vite, dt) => mix(a, b, 1 - Math.exp(-vite * dt)), tour = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const TITRE = "'Barlow Condensed', Impact, sans-serif";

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

// Le patron : la peau remise a plat une seule fois, et la place de chaque os au repos.
export function patron(modele) {
  let peau = null;
  modele.traverse(o => { if (o.isSkinnedMesh) peau = o; });
  decolle(peau.geometry);
  return { geo: peau.geometry, mat: peau.material, O: peau.skeleton.boneInverses.map(m => V().setFromMatrixPosition(m.clone().invert())) };
}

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

// Il n'a pas de doigts separes : on lui prete un index quand il fait « chut ».
export const index = () => { const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.0165, 0.06, 4, 10).translate(0, 0.045, 0), new THREE.MeshStandardMaterial({ color: 0xf0cfa0, roughness: 0.75 })); d.castShadow = true; d.visible = false; return d; };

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

const poseM = new THREE.Matrix4(), parent = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13];
// habille : au besoin, adapte chaque matiere aux lumieres du plateau.
export function gaston({ geo, mat, O }, { paint, habille = m => m }) {
  // Ordre des os dans le modele : bassin, dos, tete, bras gauche (3), bras droit (3), jambe gauche (3), jambe droite (3).
  const corps = new THREE.Group(), os = O.map(() => new THREE.Bone()), Q = O.map(() => new THREE.Quaternion()), P = O.map(() => V());
  os.forEach((b, i) => { b.position.copy(O[i]); if (i) { b.position.sub(O[parent[i]]); os[parent[i]].add(b); } });
  const peau = new THREE.SkinnedMesh(geo, habille(mat));
  corps.add(os[0], peau);
  corps.updateMatrixWorld(true);
  const squeletteOs = new THREE.Skeleton(os);
  peau.bind(squeletteOs, new THREE.Matrix4());
  peau.frustumCulled = false; peau.castShadow = peau.receiveShadow = true;
  let habits = null;
  // Le deguisement est cousu a la premiere demande.
  function deguise(oui) {
    if (oui && !habits) {
      const v = new THREE.SkinnedMesh(tissuVeste(geo), habille(new THREE.MeshStandardMaterial({ map: artVeste(paint), alphaTest: 0.5, roughness: 0.7, side: THREE.DoubleSide })));
      v.bind(squeletteOs, new THREE.Matrix4()); v.frustumCulled = false; v.castShadow = v.receiveShadow = true;
      const t = faux(paint); t.traverse(o => { if (o.isMesh) o.material = habille(o.material); }); t.position.copy(O[2]).negate(); os[2].add(t); corps.add(v);
      habits = [v, t];
    }
    habits?.forEach(o => { o.visible = oui; });
  }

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
  let souffle = 0;
  const etat = { assis: 0, parle: 0, marcheV: 0 };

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
    tete.vp = near(tete.vp, clamp(tp, -0.5, etat.assis > 0.9 ? 0.36 : 0.5) + tete.penche, 7 * k, dt); tete.p = near(tete.p, tete.vp, 9 * k, dt);
    tete.r = near(tete.r, tete.vr + (etat.parle > 0 ? Math.sin(souffle * 2.6) * 0.07 : 0), 5 * k, dt);
    buste.vp = near(buste.vp, buste.p, 6 * k, dt); buste.vy = near(buste.vy, buste.y + tete.y * 0.16, 5 * k, dt); buste.vr = near(buste.vr, buste.r, 5 * k, dt); buste.vb = near(buste.vb, buste.bp, 6 * k, dt);

    corps.position.set(ca.x, 0, ca.z); corps.rotation.y = ca.cap;
    // Hauteur du bassin : jamais plus haut que ce que les jambes permettent.
    versCorps(cheville(pieds[0], chG), chG); versCorps(cheville(pieds[1], chD), chD);
    let hy = ca.hy;
    if (etat.assis < 0.02) for (const [c, s] of [[chG, 1], [chD, -1]]) { const h = Math.hypot(c.x - s * 0.108 - ca.hx, c.z - ca.hz); hy = Math.min(hy, c.y + Math.sqrt(Math.max(0.01, 0.3937 - h * h)) + 0.006); }
    ca.y = near(ca.y, hy, (etat.assis > 0.02 ? 60 : 26) * k, dt);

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
    euler(Q[2], tete.p + (etat.parle > 0 ? Math.sin(souffle * 7.3) * 0.055 + Math.sin(souffle * 4.1) * 0.03 : 0) + sf * 0.006, tete.y, tete.r);

    // Les bras. En marche ils balancent a l'oppose des jambes, sinon le poing va ou on lui dit.
    for (const m of [G, D]) {
      const i = m.i;
      m.vw = near(m.vw, m.w, 7 * k, dt); m.pw = near(m.pw, m.w, 7 * k, dt); m.vep = near(m.vep, m.ep, 9 * k, dt);
      P[i].copy(O[i]).sub(O[1]).applyQuaternion(Q[1]).add(P[1]); P[i].y += m.vep + sf * 0.003;
      const oppose = m.s > 0 ? chD : chG, bal = clamp((oppose.z - ca.hz) / 0.24, -1, 1) * 0.42 * clamp(etat.marcheV / 0.5, 0, 1) + 0.07;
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
  return { corps, os, O, P, ca, buste, tete, oeil, regard, G, D, pieds, etat, squelette, versMonde, deguise };
}
