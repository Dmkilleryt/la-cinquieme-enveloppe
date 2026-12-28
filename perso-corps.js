// Le corps de tous les personnages : meme squelette, memes noms d'os. Pieds, mains, regard et visage vont ou on leur dit, par calcul.
// gaston.js et figurant.js s'en servent. Toutes les longueurs sont lues dans le modele.
import * as THREE from "three";

const PI = Math.PI, RAD = PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const near = (a, b, vite, dt) => mix(a, b, 1 - Math.exp(-vite * dt)), tour = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// Quinze os de corps, douze de visage (yeux, paupieres du haut puis du bas, sourcils, machoire, coins de la bouche, levre), six par main.
const PARENT = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13, ...Array(12).fill(2), 5, 27, 5, 29, 5, 31, 8, 33, 8, 35, 8, 37];
const OEIL = 15, HAUT = 17, BAS = 19, SOURCIL = 21, MACHOIRE = 23, COIN = 24, LEVRE = 26, DOIGTS = [27, 33];

// Les poses de main. p : pouce (s'oppose, se replie, bout), i : index, d : les autres doigts (base, bout), en radians a partir de la main molle.
// a et n : au besoin, ou vont les doigts et la paume, dans le repere du corps ; x compte vers le dehors du corps.
export const POSES = {
  repos: { p: [0.25, 0.12, 0.3], i: [0.38, 0.45], d: [0.52, 0.6] },
  ouverte: { p: [-0.1, -0.3, -0.15], i: [-0.14, -0.34], d: [-0.12, -0.32] },
  poing: { p: [0.95, 0.5, 0.75], i: [1.36, 1.5], d: [1.4, 1.52] },
  pointe: { p: [0.95, 0.5, 0.75], i: [-0.1, -0.36], d: [1.4, 1.52] },
  carte: { p: [0.85, 0.12, 0.1], i: [0.82, 0.3], d: [1.0, 0.75] },
  verre: { p: [0.95, -0.12, 0.35], i: [0.62, 0.72], d: [0.66, 0.78], a: [-0.3, 0, 0.95], n: [-0.95, 0, -0.3] },
  pouce: { p: [-0.5, -0.55, -0.4], i: [1.36, 1.5], d: [1.4, 1.52], a: [-0.45, 0, 0.9], n: [-0.9, 0, -0.45] },
  chut: { p: [0.95, 0.5, 0.75], i: [-0.14, -0.4], d: [1.4, 1.52], a: [-0.12, 1, 0.1], n: [-0.75, 0, -0.65] }
};

// Les visages. s : sourcils gauche et droit (hauteur, interieur qui monte), h et b : paupieres du haut et du bas en degres, c : coins de la bouche (haut, large),
// l : levre du haut, m : machoire, o : pupille, r : la tete se penche, fuite : le regard se sauve.
export const VISAGES = {
  neutre: {},
  louche: { s: [[-0.005, -0.12], [0.012, 0.1]], h: -22, b: 14, c: [[0.0035, 0], [-0.002, -0.002]], fuite: 0.34, r: 0.05 },
  surpris: { s: [[0.02, 0.16], [0.02, 0.16]], h: 26, b: -8, c: [[-0.003, -0.012], [-0.003, -0.012]], m: 0.62, o: 0.78 },
  fier: { s: [[0.009, 0.06], [0.009, 0.06]], h: -17, b: 9, c: [[0.0095, 0.006], [0.0095, 0.006]], l: 0.001, r: 0 },
  catastrophe: { s: [[0.012, 0.52], [0.012, 0.52]], h: 14, b: -4, c: [[-0.013, 0.003], [-0.013, 0.003]], m: 0.36, o: 0.84, fuite: 0.1 },
  innocent: { s: [[0.019, 0.34], [0.019, 0.34]], h: 12, b: 7, c: [[0.0075, -0.007], [0.0075, -0.007]], o: 1.12, r: 0.13 },
  concentre: { s: [[-0.007, -0.16], [-0.007, -0.16]], h: -20, b: 18, c: [[-0.002, -0.005], [0.002, -0.004]], l: -0.0015, o: 0.92 }
};
const REPOS = { s: [[0, 0], [0, 0]], h: 0, b: 0, c: [[0, 0], [0, 0]], l: 0, m: 0, o: 1, r: 0, fuite: 0 };

// La peau laisse passer un peu de lumiere chaude sur ses bords ; le tissu y accroche la lumiere. Rouge de l'image « matiere » : 1 = peau.
function finition(mat) {
  if (mat.userData.fini) return mat;
  mat.userData.fini = true;
  const avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (s, r) {
    avant.call(this, s, r);
    s.fragmentShader = s.fragmentShader.replace("#include <aomap_fragment>", `
      { float peau = texture2D(roughnessMap, vRoughnessMapUv).r, rase = 1. - saturate(dot(normal, normalize(vViewPosition)));
        vec3 recu = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, blanc = recu / max(diffuseColor.rgb, vec3(.09));
        reflectedLight.indirectDiffuse += recu * vec3(.42, .10, .03) * peau * rase * rase + blanc * (1. - peau) * .055 * pow(rase, 3.5); }
      #include <aomap_fragment>`);
  };
  mat.customProgramCacheKey = () => cle + "corps";
  return mat;
}

// Le patron : la peau, la place de chaque os au repos, et la carrure (pour que les mains ne traversent pas le ventre).
export function patron(modele) {
  let peau = null;
  modele.traverse(o => { if (o.isSkinnedMesh) peau = o; });
  const O = peau.skeleton.boneInverses.map(m => V().setFromMatrixPosition(m.clone().invert())), { position: p, skinIndex: si } = peau.geometry.attributes;
  const large = Array(20).fill(0.1), devant = Array(20).fill(0.1);
  for (let i = 0; i < p.count; i++) { const o = si.getX(i); if (o < 2 || o === 9 || o === 12) { const k = Math.min(19, Math.floor(p.getY(i) * 10)); large[k] = Math.max(large[k], Math.abs(p.getX(i))); devant[k] = Math.max(devant[k], p.getZ(i)); } }
  return { geo: peau.geometry, mat: peau.material, O, infos: { oeil: 0.045, paupieres: [30, -50], main: 1, ...peau.userData }, large, devant };
}

// habille : au besoin, adapte la matiere aux lumieres du plateau.
export function corps({ geo, mat, O, infos, large, devant }, { habille = m => m } = {}) {
  const racine = new THREE.Group(), os = O.map(() => new THREE.Bone()), Q = O.map(() => new THREE.Quaternion()), P = O.map(() => V());
  os.forEach((b, i) => { b.position.copy(O[i]); if (i) { b.position.sub(O[PARENT[i]]); os[PARENT[i]].add(b); } });
  const peau = new THREE.SkinnedMesh(geo, finition(habille(mat))), chair = new THREE.Skeleton(os);
  racine.add(os[0], peau); racine.updateMatrixWorld(true); chair.calculateInverses();
  peau.bind(chair, new THREE.Matrix4()); peau.frustumCulled = false; peau.castShadow = peau.receiveShadow = true;

  const POING = 0.06 * infos.main, CHEVILLE = O[11].y, HANCHE = O[9].x, DEBOUT = O[0].y - 0.01, FESSE = 0.1;
  const longueur = (a, b) => O[a].distanceTo(O[b]), JAMBE = (longueur(9, 10) + longueur(10, 11) - 0.002) ** 2, BRAS = longueur(3, 4) + longueur(4, 5) + POING, PENDANT = BRAS * 0.985;
  // Le corps : place au sol, direction, puis le bassin par rapport a cette place.
  const ca = { x: 0, z: 0, cap: 0, hx: 0, hy: DEBOUT, hz: 0, roul: 0, lace: 0, y: DEBOUT };
  // Chaque valeur visee a sa valeur lissee, en v.
  const buste = { p: 0.05, y: 0, r: 0, bp: 0, vp: 0.05, vy: 0, vr: 0, vb: 0, plus: 0 };
  const tete = { p: 0, y: 0, r: 0, vp: 0, vy: 0, vr: 0, penche: 0 };
  const oeil = V(0, 1.4, 4), regard = V(0, 1.2, 3);
  const etat = { assis: 0, parle: 0, marcheV: 0, vie: 1 };
  const pieds = [1, -1].map(s => ({ s, x: s * HANCHE, z: 0, cap: s * 0.12, haut: 0, bas: 0 }));

  // ---- Les mains ----
  const e1 = new THREE.Euler(0, 0, 0, "YXZ"), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), qm = new THREE.Quaternion(), m1 = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), t6 = V(), bas1 = V(), a1 = V(), n1 = V(), rien = new THREE.Quaternion();
  const bras = (nom, s, i) => {
    const a = O[i + 2].clone().sub(O[i + 1]).normalize(), d = DOIGTS[s > 0 ? 0 : 1], y = O[d + 2].clone().sub(O[d + 4]); y.addScaledVector(a, -y.dot(a)).normalize();
    const n = V().crossVectors(a, y).multiplyScalar(s), axe = (de, vers) => V().crossVectors(de, vers).normalize(), po = O[d + 1].clone().sub(O[d]).normalize(), vers = y.clone().multiplyScalar(-0.8).addScaledVector(n, 0.45);
    const prise = new THREE.Object3D(); os[i + 2].add(prise);
    prise.position.copy(a).multiplyScalar(POING * 1.08).addScaledVector(n, 0.024 * infos.main); prise.quaternion.setFromRotationMatrix(m1.makeBasis(V().crossVectors(y, n), y, n));
    // w = 1 : le bras balance avec la marche. w = 0 : la main est en p, dans le decor. rou : la paume tourne vers le sol.
    return { nom, s, i, p: V(), poing: V(), bal: null, w: 1, vw: 1, pw: 1, rou: 0, n: 0, ep: 0, vep: 0, coude: null, prise, pose: "repos", vers: null, chut: false,
      rep: { a, n, inv: new THREE.Quaternion().setFromRotationMatrix(m1.makeBasis(a, y, V().crossVectors(a, y))).invert() }, qr: new THREE.Quaternion(), d, v: [0, 0, 0, 0, 0, 0, 0], vite: 11,
      plie: axe(a, n), oppose: axe(y, n), pouce: axe(po, vers), bout: axe(O[d + 1].clone().sub(O[d]), vers) };
  };
  const G = bras("G", 1, 3), D = bras("D", -1, 6), MAINS = [G, D];
  // qui : "G", "D" ou "GD". doigts et paume : au besoin, vers ou ils pointent (repere du monde).
  function main(qui, pose = "repos", { doigts = null, paume = null, vite = 11 } = {}) {
    for (const m of MAINS) if (qui.includes(m.nom)) { m.pose = POSES[pose] ? pose : "repos"; m.vite = vite; m.vers = doigts && paume ? { a: doigts.clone().normalize(), n: paume.clone().normalize() } : null; }
  }
  const tourne = (i, axe, angle) => os[i].quaternion.setFromAxisAngle(axe, angle);
  function doigts(m, dt, net) {
    const c = POSES[m.chut ? "chut" : m.pose], v = m.v, k = net ? 1e3 : m.vite, vit = m.pose === "repos" && !m.chut ? Math.sin(souffle * 0.9 + m.i) * 0.035 : 0;
    // L'index part le premier, le petit doigt suit : le poing se ferme comme une vague.
    for (let j = 0; j < 3; j++) v[j] = near(v[j], c.p[j], k * 0.85, dt);
    for (let j = 0; j < 2; j++) { v[3 + j] = near(v[3 + j], c.i[j] + vit, k * (1.1 - j * 0.15), dt); v[5 + j] = near(v[5 + j], c.d[j] + vit * 1.3, k * (0.9 - j * 0.15), dt); }
    tourne(m.d, m.oppose, v[0]).multiply(q1.setFromAxisAngle(m.pouce, v[1])); tourne(m.d + 1, m.bout, v[2]);
    tourne(m.d + 2, m.plie, v[3]); tourne(m.d + 3, m.plie, v[4]); tourne(m.d + 4, m.plie, v[5]); tourne(m.d + 5, m.plie, v[6]);
  }

  // ---- Le visage ----
  const face = { nom: "neutre", force: 1, so: [[0, 0], [0, 0]], h: 0, b: 0, c: [[0, 0], [0, 0]], l: 0, m: 0, o: 1, r: 0, fuite: 0 };
  const yeux = { cil: rnd(1, 3), ferme: 0, t: -1, encore: false, saut: 0, dx: 0, dy: 0, y: [0, 0], p: [0, 0], vif: [false, false] }, voix = { t: 0, v: 0, bouche: 0 };
  const expression = (nom, force = 1) => { if (VISAGES[nom] && face.nom !== nom && !face.muet) yeux.cil = Math.min(yeux.cil, 0.05); face.nom = VISAGES[nom] ? nom : "neutre"; face.force = force; };
  const cligne = () => { yeux.t = 0; };
  function visage(dt, net) {
    const e = { ...REPOS, ...VISAGES[face.nom] }, f = face.force, k = net ? 1e3 : 10, va = (a, b, v = 1) => near(a, b, k * v, dt);
    // Les paupieres : fermer vite, rouvrir plus doucement, parfois deux fois.
    if ((yeux.cil -= dt) < 0) { yeux.t = 0; yeux.encore = Math.random() < 0.18; yeux.cil = rnd(2.2, 5.6); }
    if (yeux.t >= 0) { yeux.t += dt; yeux.ferme = yeux.t < 0.07 ? ease(yeux.t / 0.07) : 1 - ease((yeux.t - 0.1) / 0.15); if (yeux.t > 0.25) { yeux.t = yeux.encore ? 0 : -1; yeux.encore = false; yeux.ferme = 0; } }
    if (net) yeux.ferme = 0;
    // Il parle : des syllabes irregulieres, avec de vrais silences.
    voix.t += dt;
    const syl = etat.parle > 0 ? Math.max(0, Math.sin(voix.t * 17) * 0.55 + Math.sin(voix.t * 11.3 + 1) * 0.5) * clamp(Math.sin(voix.t * 2.3) * 2 + 1.3, 0, 1) : 0;
    voix.v = near(voix.v, syl, 26, dt); face.m = va(face.m, (e.m || 0) * f); const ouvre = Math.min(1, face.m + voix.v * 0.62); voix.bouche = ouvre;
    os[MACHOIRE].rotation.x = ouvre * 0.3;
    face.l = va(face.l, e.l * f); os[LEVRE].position.copy(base[LEVRE]); os[LEVRE].position.y += face.l + ouvre * 0.0035;
    face.h = va(face.h, e.h * f, 1.4); face.b = va(face.b, e.b * f, 1.2); face.o = va(face.o, mix(1, e.o, f)); face.r = va(face.r, e.r * f, 0.6); face.fuite = va(face.fuite, e.fuite * f);
    // Le regard : de petits sauts, jamais un glissement.
    if ((yeux.saut -= dt) < 0) { yeux.saut = face.fuite > 0.05 ? rnd(0.5, 1.5) : rnd(0.6, 2); const g = 0.02 + face.fuite; yeux.dx = rnd(-g, g); yeux.dy = rnd(-g, g) * 0.35; }
    versCorps(regard, a1).sub(P[2]).applyQuaternion(q1.copy(Q[2]).invert()).add(O[2]);
    for (let c = 0; c < 2; c++) {
      const s = c ? -1 : 1, i = OEIL + c; t1.copy(a1).sub(O[i]);
      const y = clamp(Math.atan2(t1.x, Math.max(0.05, t1.z)), -0.62, 0.62) + (net ? 0 : yeux.dx), p = clamp(Math.atan2(t1.y, Math.hypot(t1.x, t1.z)), -0.42, 0.36) + (net ? 0 : yeux.dy);
      const loin = Math.hypot(y - yeux.y[c], p - yeux.p[c]); yeux.vif[c] = loin > (yeux.vif[c] ? 0.008 : 0.045);
      const vite = net ? 1e3 : yeux.vif[c] ? 42 : 9; yeux.y[c] = near(yeux.y[c], y, vite, dt); yeux.p[c] = near(yeux.p[c], p, vite, dt);
      os[i].quaternion.setFromEuler(e1.set(-yeux.p[c], yeux.y[c], 0)); os[i].scale.set(face.o, face.o, 1);
      const [h0, b0] = infos.paupieres, pd = yeux.p[c] / RAD, haut = mix(clamp(h0 + face.h + pd * 0.6, -14, 74), -15, yeux.ferme), bas = mix(Math.min(haut - 3, b0 + face.b + pd * 0.3), -18, yeux.ferme * 0.75);
      const so = face.so[c], es = e.s[c]; so[0] = va(so[0], es[0] * f - yeux.ferme * 0.002, 1.2); so[1] = va(so[1], es[1] * f, 1.2);
      os[HAUT + c].rotation.set((h0 - haut) * RAD, 0, -s * so[1] * 0.35); os[BAS + c].rotation.x = (b0 - bas) * RAD;
      os[SOURCIL + c].position.copy(base[SOURCIL + c]); os[SOURCIL + c].position.y += so[0] + voix.v * 0.002; os[SOURCIL + c].rotation.z = -s * so[1];
      const co = face.c[c], ec = e.c[c]; co[0] = va(co[0], ec[0] * f); co[1] = va(co[1], ec[1] * f);
      os[COIN + c].position.copy(base[COIN + c]); os[COIN + c].position.x += s * (co[1] - voix.v * 0.006); os[COIN + c].position.y += co[0] - ouvre * 0.006;
    }
  }
  const base = os.map(b => b.position.clone());

  // ---- Le squelette ----
  let souffle = rnd(0, 20), vie = 0;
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
    const zp = f.bas > 0 ? 0.105 : -0.055, c = Math.cos(f.bas), s = Math.sin(f.bas), y = CHEVILLE * c + zp * s, z = zp + CHEVILLE * s - zp * c;
    return out.set(f.x + Math.sin(f.cap) * z, y + f.haut, f.z + Math.cos(f.cap) * z);
  };
  const epaule = V(), but = V(), pole = V(), av = V(), chG = V(), chD = V();
  let ox = 0, oz = 0, or = 0; // le poids du corps qui passe d'une jambe a l'autre
  const penche = plus => {
    euler(Q[0], buste.vb + plus * 0.3, ca.lace, ca.roul + or); P[0].set(ca.hx + ox, ca.y, ca.hz + oz);
    Q[1].copy(Q[0]).multiply(euler(q2, buste.vp + plus * 0.7 + Math.sin(souffle * 1.7) * 0.012, buste.vy, buste.vr - ca.roul - or * 1.6));
    P[1].copy(O[1]).sub(O[0]).applyQuaternion(Q[0]).add(P[0]);
  };

  function squelette(dt, net = false) {
    souffle += dt;
    const k = net ? 200 : 1, sf = Math.sin(souffle * 1.7);
    vie = near(vie, etat.vie * (etat.assis < 0.1 && etat.marcheV < 0.05 ? 1 : 0), 2, dt);
    const va = Math.sin(souffle * 0.43 + 1.7 * Math.sin(souffle * 0.17)) * (net ? 0 : vie); ox = va * 0.014; or = -va * 0.02; oz = Math.sin(souffle * 0.31) * 0.006 * vie;
    // La tete suit le regard, le dos l'aide un peu.
    versCorps(regard, but).sub(P[2]);
    const ty = Math.atan2(but.x, but.z), tp = -Math.atan2(but.y - 0.12, Math.hypot(but.x, but.z));
    tete.vy = near(tete.vy, clamp(ty, -1.15, 1.15), 7 * k, dt); tete.y = near(tete.y, tete.vy, 9 * k, dt);
    tete.vp = near(tete.vp, clamp(tp, -0.5, etat.assis > 0.9 ? 0.36 : 0.5) + tete.penche, 7 * k, dt); tete.p = near(tete.p, tete.vp, 9 * k, dt);
    tete.r = near(tete.r, tete.vr + face.r + (etat.parle > 0 ? Math.sin(souffle * 2.6) * 0.07 : 0), 5 * k, dt);
    buste.vp = near(buste.vp, buste.p, 6 * k, dt); buste.vy = near(buste.vy, buste.y + tete.y * 0.16, 5 * k, dt); buste.vr = near(buste.vr, buste.r, 5 * k, dt); buste.vb = near(buste.vb, buste.bp, 6 * k, dt);

    racine.position.set(ca.x, 0, ca.z); racine.rotation.y = ca.cap;
    // Hauteur du bassin : jamais plus haut que ce que les jambes permettent.
    versCorps(cheville(pieds[0], chG), chG); versCorps(cheville(pieds[1], chD), chD);
    let hy = ca.hy;
    if (etat.assis < 0.02) for (const [c, s] of [[chG, 1], [chD, -1]]) { const h = Math.hypot(c.x - s * HANCHE - ca.hx - ox, c.z - ca.hz - oz); hy = Math.min(hy, c.y + Math.sqrt(Math.max(0.01, JAMBE - h * h)) + O[0].y - O[9].y); }
    ca.y = near(ca.y, hy, (etat.assis > 0.02 ? 60 : 26) * k, dt);

    // Le dos se penche tout seul quand une main va loin.
    let voulu = 0;
    for (const m of MAINS) if (!m.w) for (let e = 0; e < 0.75; e += 0.075) {
      penche(e); epaule.copy(O[m.i]).sub(O[1]).applyQuaternion(Q[1]).add(P[1]);
      if (epaule.distanceTo(versCorps(m.p, but)) < BRAS - 0.012) break;
      voulu = Math.max(voulu, e + 0.075);
    }
    buste.plus = near(buste.plus, voulu, 9 * k, dt);
    penche(buste.plus);
    P[2].copy(O[2]).sub(O[1]).applyQuaternion(Q[1]).add(P[1]);
    euler(Q[2], tete.p + (etat.parle > 0 ? Math.sin(souffle * 7.3) * 0.055 + Math.sin(souffle * 4.1) * 0.03 : 0) + sf * 0.006, tete.y, tete.r);
    visage(dt, net);

    // Les bras. En marche ils balancent a l'oppose des jambes, sinon la main va ou on lui dit.
    for (const m of MAINS) {
      const i = m.i, { a, n, inv } = m.rep;
      m.vw = near(m.vw, m.w, 7 * k, dt); m.pw = near(m.pw, m.w, 7 * k, dt); m.vep = near(m.vep, m.ep, 9 * k, dt);
      P[i].copy(O[i]).sub(O[1]).applyQuaternion(Q[1]).add(P[1]); P[i].y += m.vep + sf * 0.0035;
      const oppose = m.s > 0 ? chD : chG, bal = clamp((oppose.z - ca.hz) / 0.24, -1, 1) * 0.42 * clamp(etat.marcheV / 0.5, 0, 1) + 0.07;
      // Bras le long du corps, mais jamais dans le ventre.
      const yb = P[i].y - PENDANT * 0.97, cote = Math.max(0.072, large[clamp(Math.floor(yb * 10 + 0.5), 0, 19)] + 0.05 * infos.main - Math.abs(O[i].x));
      const chute = Math.sqrt(Math.max(0.05, PENDANT * PENDANT - cote * cote)); av.set(m.s * cote + P[i].x, P[i].y - chute * Math.cos(bal), P[i].z + chute * Math.sin(bal) + 0.035);
      m.bal ||= av.clone(); m.bal.set(av.x, av.y, near(m.bal.z, av.z, 16 * k, dt));
      versCorps(m.p, but).lerp(m.bal, m.vw);
      if (m.coude) pole.set(m.s * m.coude.x, m.coude.y, m.coude.z).normalize(); else pole.set(m.s * mix(0.62, 0.12, m.pw), mix(-0.62, -0.1, m.pw), mix(-0.5, -1, m.pw)).normalize();
      // D'abord l'avant-bras, pour savoir comment la main se presente ; ensuite le poignet, pour que le creux de la main soit pile au bon endroit.
      membre(i, but, pole, POING);
      qm.copy(Q[i + 1]).premultiply(q2.setFromAxisAngle(bas1, m.rou * (1 - m.pw) * m.s));
      m.chut = m.pose === "chut";
      const c = POSES[m.chut ? "chut" : m.pose], libre = 1 - m.vw;
      a1.copy(a).applyQuaternion(qm); n1.copy(n).applyQuaternion(qm); q3.identity();
      if ((c.a || m.vers) && libre > 0.02) {
        if (m.vers && !m.chut) { const s = Math.sin(-ca.cap), co = Math.cos(ca.cap), t = v => t2.set(co * v.x + s * v.z, v.y, -s * v.x + co * v.z); t3.copy(t(m.vers.a)); t4.copy(t(m.vers.n)); }
        else { t3.set(m.s * c.a[0], c.a[1], c.a[2]); t4.set(m.s * c.n[0], c.n[1], c.n[2]); }
        t3.normalize(); t5.crossVectors(t4, t3).multiplyScalar(m.s).normalize(); t6.crossVectors(t3, t5);
        q3.setFromRotationMatrix(m1.makeBasis(t3, t5, t6)).multiply(inv).multiply(q2.copy(qm).invert());
      } else if (libre > 0.02 && m.pose !== "poing") {
        // Une main posee se met a plat, comme sur une table.
        const r = Math.hypot(a1.y, n1.y), f = libre * ease((a1.y + 1) / 0.35);
        if (r > 0.12) { const c0 = Math.atan2(n1.y, a1.y), x = Math.acos(clamp(-0.12 / r, -1, 1)), u = tour(0, x - c0), w = tour(0, -x - c0); q3.setFromAxisAngle(t2.crossVectors(n1, a1).normalize(), clamp(Math.abs(u) < Math.abs(w) ? u : w, -0.9, 0.9) * f); }
      }
      if (q3.w < 0) q3.set(-q3.x, -q3.y, -q3.z, -q3.w);
      const angle = 2 * Math.acos(Math.min(1, q3.w)); if (angle > 1.75) q3.slerp(rien, 1 - 1.75 / angle);
      m.qr.slerp(q3, net ? 1 : 1 - Math.exp(-13 * dt));
      Q[i + 2].copy(m.qr).multiply(qm); a1.copy(a).applyQuaternion(Q[i + 2]);
      but.addScaledVector(a1, -POING); membre(i, but, pole, 0);
      // L'avant-bras prend la moitie de la torsion du poignet.
      q3.copy(Q[i + 2]).multiply(q2.copy(Q[i + 1]).invert()); const t = 2 * Math.atan2(q3.x * bas1.x + q3.y * bas1.y + q3.z * bas1.z, q3.w);
      Q[i + 1].premultiply(q2.setFromAxisAngle(bas1, tour(0, t) * 0.5));
      versMonde(but.copy(P[i + 2]).addScaledVector(a1, POING), m.poing);
      doigts(m, dt, net);
    }
    // Les jambes.
    for (const [f, c, i] of [[pieds[0], chG, 9], [pieds[1], chD, 12]]) {
      const cap = tour(ca.cap, f.cap);
      P[i].copy(O[i]).sub(O[0]).applyQuaternion(Q[0]).add(P[0]);
      membre(i, c, pole.set(Math.sin(cap * 0.6) + f.s * 0.1, 0.12, Math.cos(cap * 0.6)).normalize(), 0);
      euler(Q[i + 2], f.bas, cap, 0);
    }
    os[0].position.copy(P[0]); os[0].quaternion.copy(Q[0]);
    for (let i = 1; i < 15; i++) { os[i].quaternion.copy(Q[PARENT[i]]).invert().multiply(Q[i]); if (i === 3 || i === 6) os[i].position.copy(P[i]).sub(P[1]).applyQuaternion(q1.copy(Q[1]).invert()); }
  }

  // S'asseoir sur un siege (x, z au milieu, cap, h la hauteur) ; k va de 0 (debout devant) a 1 (assis, le dos contre le dossier). Les pieds ne bougent pas.
  function assieds({ x = 0, z = 0, cap = 0, h = 0.4, dossier = 0.1 }, k = 1) {
    const d = 0.345, sx = Math.sin(cap), sz = Math.cos(cap); ca.cap = cap; ca.x = x + sx * d; ca.z = z + sz * d;
    pieds.forEach(f => { f.x = ca.x + sz * f.s * (HANCHE + 0.035) + sx * 0.02; f.z = ca.z - sx * f.s * (HANCHE + 0.035) + sz * 0.02; f.cap = cap + f.s * 0.18; f.haut = f.bas = 0; });
    etat.assis = k; ca.hz = -d * ease(k * 1.15); ca.hy = mix(DEBOUT, h + FESSE, ease((k - 0.1) / 0.9));
    buste.bp = Math.sin(PI * k) * 0.42 - k * dossier; buste.p = 0.05 + Math.sin(PI * k) * 0.3 + k * dossier * 0.5;
  }
  return { corps: racine, os, O, P, ca, buste, tete, oeil, regard, G, D, pieds, etat, squelette, versMonde, versCorps, main, expression, cligne, assieds, voix, face, peau, chair, infos, large, devant, DEBOUT };
}
