// La Banque Meridian : de la rue jusqu'a la salle du butin, en un seul plan. Tout depend de u (0 a 1) : remonter la page rejoue le film a l'envers.
// Le decor vient de banque.dat (banque-matieres.js), les textes peints de banque-peint.js, ce qui vole de banque-effets.js.
import * as THREE from "three";
import { ouvre } from "./banque-matieres.js";
import { peint } from "./banque-peint.js";
import { effets, chute, Morceaux, volantQuiRoule } from "./banque-effets.js";
import { gaston, sacLinge } from "./gaston.js";

const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, seg = (t, a, b) => ease((t - a) / (b - a)), near = (a, b, vite, dt) => mix(a, b, 1 - Math.exp(-vite * dt));
const Y = 2.7, LONG = 2.8, FACE = 0.46, PLANCHE = 0.95, GP = 1.3, TX = 0, TZ = 34.05;
const quat = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));

export async function film(kit) {
  const { souffle, calm, leger, rnd, boom, hum, scene } = kit, [DRILL, THROUGH] = window.banque.forage;
  const images = {}, m = await ouvre({ renderer: kit.renderer, leger, images }), peints = peint(kit.paint, m.fichier.affiches, leger);
  Object.assign(images, peints.surfaces);
  const root = new THREE.Group(), dehors = new THREE.Group(), hall = new THREE.Group(), dedans = new THREE.Group(), meca = m.fichier.mecanique; root.add(dehors, hall, dedans);

  // ---- Les pieces : les fixes prennent leur lumiere cuite, les mobiles celle de la scene ----
  const N = {}, geos = {}, PERCE = new Set(["porte", "couronne", "bielle", "pene"]);
  const blanc = (geo, val) => { const a = new Uint8Array(geo.attributes.position.count * 4).fill(val); geo.setAttribute("cuit", new THREE.BufferAttribute(a, 4, true)); };
  const pieces = n => n.parts.map(q => {
    const geo = m.fichier.geo(q), clients = n.nom === "hallClients" || n.nom.startsWith("haut"), zone = clients ? "clients" : n.zone, cuite = !!geo.attributes.cuit, perce = PERCE.has(n.nom) || n.nom.startsWith("plaque");
    const genre = q.f !== "tranche" && geo.attributes.uvl ? "planche" : n.zone && (cuite || q.f === "vitre" || q.f === "lueur") ? "cuite" : "mobile";
    if (!cuite && genre !== "planche") blanc(geo, 255);
    if (perce) { const p = n.nom.startsWith("plaque") ? [n.p[0], n.p[1] - Y, n.p[2]] : n.nom === "couronne" ? n.p : [0, 0, 0], a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i++) a[i] = p[i % 3]; geo.setAttribute("repos", new THREE.BufferAttribute(a, 3)); }
    return { geo, mat: m.matiere(q.f, genre, zone, perce), genre, fam: q.f };
  });
  for (const n of m.fichier.noeuds) {
    await souffle();
    const g = new THREE.Group(), l = pieces(n); geos[n.nom] = l; N[n.nom] = g; g.name = n.nom; g.position.set(...n.p); if (n.ry) g.rotation.y = n.ry;
    for (const { geo, mat, genre, fam } of l) {
      const o = new THREE.Mesh(geo, mat); o.receiveShadow = fam !== "lueur" && fam !== "vitre" && n.zone !== "dehors"; o.castShadow = genre === "mobile" && !["affiche", "verre", "braise", "tranche"].includes(fam) && n.zone !== "dehors";
      if (fam === "verre") o.renderOrder = 4; if (fam === "affiche") o.renderOrder = 1; if (fam === "tranche") o.frustumCulled = false;
      g.add(o);
    }
  }
  for (const n of m.fichier.noeuds) {
    if (["pignon", "pene", "bielle", "axe", "poignee", "sentBon"].includes(n.nom) || /^(gravat|copeau)/.test(n.nom)) continue; // repetees ou posees plus bas
    if (n.parent) N[n.parent].add(N[n.nom]); else (n.zone === "dehors" ? dehors : n.zone === "salle" ? dedans : hall).add(N[n.nom]);
  }
  const repete = (nom, combien, ou = hall) => geos[nom].map(({ geo, mat }) => { const o = new THREE.InstancedMesh(geo, mat, combien); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; ou.add(o); return o; });
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(260, 40, 20), new THREE.MeshBasicMaterial({ map: m.ciel, side: THREE.BackSide, fog: false, depthWrite: false })); ciel.scale.x = -1; ciel.rotation.y = -PI / 2; ciel.renderOrder = -3; dehors.add(ciel);

  await souffle();
  // ---- Le mecanisme : une couronne, cinq pignons, dix bielles, dix penes. Les dents s'engrenent pour vrai ----
  const porte = N.porte, bielles = repete("bielle", 10, porte), penes = repete("pene", 10, porte), pignons = Array.from({ length: 5 }, () => { const g = new THREE.Group(); for (const { geo, mat } of geos.pignon) { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); } hall.add(g); return g; });
  const axes = [0, 1].map(() => { const g = N.axe.clone(); hall.add(g); return g; }), d = new THREE.Object3D(), PHI = i => (108 + 72 * i) * PI / 180;
  // Le pivot est au pied de la porte : elle bascule vers nous quand les gonds lachent.
  const bascule = new THREE.Group(); bascule.position.set(0, 0.42, 0.36); hall.add(bascule); bascule.add(porte); porte.position.set(0, Y - 0.42, -0.36);
  function mecanisme(a) {
    N.couronne.rotation.z = a;
    for (let i = 0; i < 10; i++) {
      const b = PI / 2 + i / 10 * TAU, r = meca.couronne.manetons, x = Math.cos(b + a) * r, y = Math.sin(b + a) * r, bout = Math.cos(a) * r + Math.sqrt(meca.bielle ** 2 - (Math.sin(a) * r) ** 2), px = Math.cos(b) * bout, py = Math.sin(b) * bout;
      d.scale.setScalar(1); d.position.set(x, y, 0.225); d.rotation.set(0, 0, Math.atan2(py - y, px - x) - PI / 2); d.updateMatrix(); for (const o of bielles) o.setMatrixAt(i, d.matrix);
      d.position.set(px, py, 0.27); d.rotation.set(0, 0, b - PI / 2); d.updateMatrix(); for (const o of penes) o.setMatrixAt(i, d.matrix);
    }
    for (const o of [...bielles, ...penes]) o.instanceMatrix.needsUpdate = true;
  }
  const dentDe = (i, a) => PHI(i) + PI + PI / 12 - 3 * (a - PHI(i));

  // ---- La perceuse et son chariot ----
  const rig = new THREE.Group(), quai = new THREE.Group(), outil = new THREE.Group(); rig.position.y = Y; hall.add(rig); rig.add(quai, outil); quai.add(N.chariot); outil.add(N.outil, N.meche); N.meche.position.set(0, 0, 0); N.outil.position.set(0, 0, 0); N.chariot.position.set(0, 0, 0);
  const roues = [];
  // Le petit sapin sent-bon, pour ceux qui percent sans rien bruler.
  const sapin = N.sentBon; sapin.position.set(0, Y + 1.27, 0.16); sapin.visible = false; hall.add(sapin);

  await souffle();
  // ---- Ce qui se detache, chaque morceau a son moment ----
  const fx = effets({ root, calm, leger, rnd, bouffee: peints.bouffee, halo: peints.halo, billet: peints.billet, tuyau: [V(...meca.bec), V(0.09, 1.18, 2.95), V(0.05, 1.04, 2.82), V(0, 0.9, 2.74)] });
  quai.add(fx.filet); fx.rayons.position.set(0, Y, 0); fx.lueur.position.set(0, Y, 0.7);
  const eclats = new Morceaux(), PLAQUE = DRILL + (THROUGH - DRILL) / 3 - 0.004, MECA = DRILL + (THROUGH - DRILL) * 2 / 3 - 0.004, cogne = (force, grave) => p => { fx.souleve(p.x, p.z, force); boom(0.18 * force, grave, 0.5); };
  for (const n of m.fichier.noeuds) if (n.groupe === "plaque") { const c = Math.cos(n.am), s = Math.sin(n.am); eclats.ajoute(N[n.nom], chute(V(...n.p), V(c * 1.5 + rnd(-0.2, 0.2), 1.1 + s * 1.3, rnd(1.3, 2.3)), V(0.5, 0.42, 0.06), { repos: quat(-PI / 2, rnd(0, TAU), 0), tours: rnd(0, 1) < 0.5 ? 0 : 1 }), PLAQUE, { retard: rnd(0, 0.16), sonne: cogne(0.5, 70) }); }
  const volant = N.volant; eclats.ajoute(volant, volantQuiRoule(volant.position.clone(), 0.9), DRILL + 0.012, { sonne: cogne(0.5, 95) });
  pignons.forEach((g, i) => { const a = PHI(i), pos = V(Math.cos(a) * meca.pignon.centre, Y + Math.sin(a) * meca.pignon.centre, 0.2); g.position.copy(pos); eclats.ajoute(g, chute(pos, V(Math.cos(a) * 1.7, 1.4 + Math.sin(a) * 1.6, rnd(1.6, 3)), V(0.32, 0.32, 0.06), { pose: quat(0, 0, dentDe(i, 0.62)), repos: quat(-PI / 2, rnd(0, TAU), 0), tours: 1 }), MECA, { retard: i * 0.05, sonne: cogne(0.22, 180) }); });
  axes.forEach((g, i) => { const pos = V(2.95, Y + (i ? 1.35 : -1.35), 0.3); g.position.copy(pos); eclats.ajoute(g, chute(pos, V(rnd(0.3, 0.9), i ? 2.4 : 3.6, rnd(1.6, 2.4)), V(0.1, 0.6, 0.1), { repos: quat(0, rnd(0, TAU), PI / 2), tours: 1 }), THROUGH - 0.02 + i * 0.008, { sonne: cogne(0.25, 150) }); });
  const NG = leger ? 12 : 26, NC = leger ? 14 : 34;
  for (const nom of ["gravat0", "gravat1", "gravat2", "copeau0", "copeau1"]) {
    const grav = nom.startsWith("gravat"), nb = grav ? NG : NC, l = repete(nom, nb); l.forEach(o => { o.castShadow = grav; });
    for (let i = 0; i < nb; i++) {
      const u = mix(DRILL + 0.004, THROUGH + (grav ? 0.01 : 0), (i + rnd(0, 1)) / nb), a = rnd(0, TAU), k = grav ? rnd(0.7, 1.9) : rnd(0.7, 1.4), r = 1.2 * clamp((u - DRILL) / 0.16, 0.2, 1);
      const t = chute(V(Math.cos(a) * r, Y + Math.sin(a) * r, 0.5), V(Math.cos(a) * rnd(0.4, 2.2), rnd(0.2, 2.4), rnd(0.5, 2.6)), V(0.07 * k, 0.05 * k, 0.07 * k), { repos: quat(rnd(-0.4, 0.4), rnd(0, TAU), grav ? 0 : PI / 2), tours: rnd(1, 3), rebond: 0.3 });
      for (const o of l) eclats.ajoute([o, i], t, u, { taille: k, cache: true });
    }
  }

  await souffle();
  // ---- Les enveloppes, dans l'eventail au-dessus du sac ----
  const eventail = new THREE.Group(), lettres = []; eventail.position.set(-0.32, 2.0, -7); dedans.add(eventail);
  for (let i = 0; i < 5; i++) { const g = kit.partage.enveloppe(i); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); lettres.push(g); eventail.add(g); }

  // ---- Le film ----
  // u, l'oeil, le point vise, la place a l'ecran, la focale. La rue, la porte tournante, le hall, son dos, sa face, la porte, le trou, le butin.
  const pente = keys => ({ keys, slope: keys.map((k, i) => k.map((v, c) => i && i < keys.length - 1 ? (keys[i + 1][c] - keys[i - 1][c]) / (keys[i + 1][0] - keys[i - 1][0]) : 0)) });
  const fin = [[0.55, -0.4, 2.75, 6.6, 0, 2.7, -1, 0.03, 38], [0.6, 0, 2.62, 1.9, 0, 2.5, -5, 0, 44], [0.655, -0.9, 2.1, -1.6, 0.2, 2.1, -7.2, 0.06, 50]];
  const large = pente([[0, 22, 2.6, 60, 5, 6.2, 35, 0.16, 32], [0.045, 15, 2.7, 55, 3.4, 5.4, 35, 0.14, 33], [0.085, 3.4, 3.05, 46, 0.9, 3.7, 34, 0.09, 36], [0.118, 0.75, 3.25, 34.05, 0.3, 3.2, 20, 0.02, 42], [0.145, 0, 3.7, 24, 0, 2.9, 0, 0.1, 40], [0.17, -1.8, 3.2, 15.6, 0, 2.7, 2, 0.13, 38], [0.2, -4.8, 3, 10.9, -0.1, 2.5, 4.4, 0.14, 38],
    [0.25, -5.4, 2.9, 5.8, -0.1, 2.6, 4.2, 0.13, 38], [0.27, -4.5, 2.7, 4.1, -0.1, 2.6, 5, 0.12, 37], [0.29, -4.5, 2.7, 3.8, -0.1, 2.6, 4.9, 0.12, 37], [0.325, -6, 3.3, 5.4, 0, 2.5, 2.4, 0.13, 38], [0.352, -4.7, 2.3, 3.1, -0.1, 2.6, 2.9, 0.12, 37], [0.37, -4, 2, 2.3, -0.1, 2.6, 3.4, 0.12, 36], [0.386, -4, 2.1, 2.4, -0.1, 2.6, 3.3, 0.12, 36], [0.43, -4.4, 3, 7.6, 0, 2.6, 1.5, 0.13, 38], [0.476, -4.1, 2.7, 7.4, 0, 2.6, 1, 0.12, 38], [0.505, -3.4, 2.6, 8.4, 0.1, 2.6, 0.8, 0.08, 39], ...fin,
    [0.74, -1.9, 2.35, -1.3, 0.75, 1.75, -7.2, 0.1, 52], [0.86, -1.5, 2.45, -1.05, 0.95, 1.6, -7, 0.09, 53], [1, -0.9, 2.6, -0.95, 0.9, 1.6, -7, 0.09, 53]]);
  const haut = pente([[0, 11, 2.8, 66, 2.2, 7.6, 35, 0, 46], [0.045, 7, 2.8, 58, 1.4, 6.6, 35, 0, 46], [0.085, 1.8, 3.05, 46, 0.8, 4, 34, 0, 48], [0.118, 0.75, 3.25, 34.05, 0.3, 3.2, 20, 0, 52], [0.145, 0, 3.7, 24, 0, 2.9, 0, 0, 48], [0.17, -1, 3.3, 15.6, 0, 2.7, 2, 0, 44], [0.2, -2.5, 3.2, 11.6, -0.2, 2.4, 4.6, 0, 40],
    [0.25, -4.2, 2.9, 6.6, -0.3, 2.5, 4.6, 0, 38], [0.27, -3.8, 2.7, 4.2, -0.3, 2.5, 5.1, 0, 38], [0.29, -3.8, 2.7, 4, -0.3, 2.5, 5, 0, 38], [0.325, -3.4, 3.4, 7.4, -0.1, 2.4, 2.6, 0, 38], [0.352, -3.7, 2.2, 3.4, -0.2, 2.5, 3.1, 0, 38], [0.37, -3.4, 2, 2.4, -0.3, 2.5, 3.5, 0, 38], [0.386, -3.4, 2.1, 2.5, -0.3, 2.5, 3.4, 0, 38], [0.43, -2.2, 3.2, 8, -0.1, 2.5, 1.7, 0, 38], [0.476, -2.2, 2.9, 7.6, -0.1, 2.5, 1.1, 0, 38], [0.505, -1.8, 2.7, 8, 0, 2.6, 0.8, 0, 40], [0.55, -0.4, 2.75, 6.6, 0, 2.7, -1, 0, 44], [0.6, 0, 2.62, 1.9, 0, 2.5, -5, 0, 54], [0.655, -0.9, 2.1, -1.6, 0.1, 2.1, -7.2, 0, 64],
    [0.74, -1.2, 2.4, -2.2, 0.1, 1.8, -7.4, 0, 64], [0.86, -1.5, 2.5, -1.6, 0.75, 1.6, -7, 0, 64], [1, -1.1, 2.75, -1.4, 0.85, 1.55, -7, 0, 64]]);
  const chemin = (u, out, { keys, slope }) => {
    let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], t = clamp((u - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    for (let c = 1; c < 9; c++) out[c] = (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * slope[i][c] + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * h * slope[i + 1][c];
    return out;
  };
  // Trois etapes, comme dans le jeu : la plaque, le mecanisme, les gonds. Entre deux, la meche recule et Gaston nous regarde.
  const fond = [1, -0.75, -1.95, -3.45], PAS = (THROUGH - DRILL) / 3;
  function forage(u) {
    const at = clamp(Math.floor((u - DRILL) / PAS), 0, 2), t = (u - DRILL - at * PAS) / PAS, TRAVAIL = at < 2 ? 0.62 : 0.94, pause = u >= DRILL && at < 2 ? clamp((t - TRAVAIL) / (1 - TRAVAIL), 0, 1) : 0;
    return { tip: u < DRILL ? fond[0] : mix(fond[at], fond[at + 1], seg(t, 0, TRAVAIL)), recul: u < DRILL ? 0 : Math.min(1, Math.sin(pause * PI) * 1.6) * 0.5, mord: u >= DRILL && u < THROUGH && t < TRAVAIL + 0.04 ? 1 : 0, at, pause };
  }

  // ---- Le mini-jeu : on tient le bouton, Gaston perce. Trop longtemps d'affilee, la meche surchauffe ----
  const jeu = { tenu: false, chaleur: 0, brule: false, propre: true, joue: false, dit: "" };
  addEventListener("perce", e => { jeu.tenu = !!e.detail && kit.etat.stage === "banque" && !calm; if (jeu.tenu && !jeu.joue) { jeu.joue = true; jeu.propre = true; } if (jeu.tenu) annonce(true); });
  function annonce(vite, u = dernier) {
    const at = forage(u).at, fait = u >= THROUGH, k = [jeu.chaleur.toFixed(2), jeu.brule, at, fait].join();
    if (k === jeu.dit && !vite) return; jeu.dit = k;
    document.dispatchEvent(new CustomEvent("forage", { detail: { chaleur: +jeu.chaleur.toFixed(2), surchauffe: jeu.brule, etape: at, fait, propre: jeu.propre } }));
  }
  function mene(dt, u) {
    const perce = jeu.tenu && u < THROUGH + 0.004;
    jeu.chaleur = clamp(jeu.chaleur + (perce && !jeu.brule ? dt * (0.15 + 0.045 * forage(u).at) : -dt * (jeu.tenu ? 0.16 : 0.42)), 0, 1);
    if (jeu.chaleur >= 1 && !jeu.brule) { jeu.brule = true; jeu.propre = false; boom(0.3, 60, 0.8); for (let i = 0; i < 9; i++) fx.fume(rnd(-0.6, 0.6), Y + rnd(-0.3, 0.6), 1.2, { vy: 1.5, taille: 0.7, vie: 2.8, dose: 0.45 }); }
    if (jeu.brule && jeu.chaleur < 0.38) jeu.brule = false;
    if (perce && !jeu.brule) scrollBy({ top: Math.min(0.05, dt) * 1000 * document.querySelector("#banque").offsetHeight / 30000, behavior: "instant" });
    if (u < DRILL - 0.03) { jeu.joue = false; jeu.propre = true; }
    annonce(false, u);
  }

  const film = { eye: V(), look: V(), popAt: V(), popColor: new THREE.Color(), gyroAt: V(), sx: 0, sy: 0, fov: 38, pop: 0, hemi: 0.5, key: [-5, 9, 10], keyZ: 0, gyro: 0, gyroColor: new THREE.Color(), shake: 0 };
  const rouge = new THREE.Color(0xff2a18), bleu = new THREE.Color(0x2a66ff), chaud = new THREE.Color(0xffc672), braise = new THREE.Color(0xff8a2e), f = [], to = V(), but = V(), vise = V(), oeil = V(), choc = { v: 0, p: 0 }, BRUME = { rue: new THREE.Color(0x1d4247), hall: new THREE.Color(0x1d150c), salle: new THREE.Color(0x0d0805) };
  let tours = 0, puissance = 0, dernier = 0, angle = 0, eclair = 0, cale = false, vues = 0, compte = 0, penche = 0, basculeV = 0, tete0 = 0, volP = -1, roule = 0;
  mecanisme(0);

  function drive(dt, clock, u, tall, aspect) {
    if (!calm) mene(dt, u);
    const { tip, recul, mord, at, pause } = forage(u), la = seg(u, 0.125, 0.19), parti = seg(u, THROUGH + 0.022, THROUGH + 0.09), ouvert = seg(u, THROUGH - 0.012, THROUGH + 0.05), loin = u < DRILL ? (1 - seg(u, 0.165, DRILL)) * 1.1 : 0, saut = Math.abs(u - dernier) > 0.1, net = calm || saut || !cale;
    if (dernier < THROUGH && u >= THROUGH) { boom(0.6, 34, 1.4); if (!net) { eclair = 1; choc.v = 5; basculeV = 1.4; } }
    dernier = u;

    // La camera. L'oeil suit le film avec un peu de retard ; un saut dans la page la recale d'un coup.
    chemin(u, f, tall ? haut : large);
    const recule = (tall ? mix(1, 1.5, seg(u, 0.17, 0.25)) : clamp(1.7 / aspect, 1, 1.35)), k = mix(recule, 1, Math.max(seg(u, 0.47, 0.6), 1 - seg(u, 0.17, 0.2))) - 1;
    but.set(f[4], f[5], f[6]); to.set(f[1] + (f[1] - f[4]) * k, f[2] + (f[2] - f[5]) * k, f[3] + (f[3] - f[6]) * k);
    if (net) { oeil.copy(to); vise.copy(but); cale = true; } else { oeil.lerp(to, 1 - Math.exp(-5.5 * dt)); vise.lerp(but, 1 - Math.exp(-7 * dt)); }
    film.look.copy(vise); film.eye.copy(oeil);
    if (!calm) {
      choc.v += (-choc.p * 70 - choc.v * 9) * dt; choc.p += choc.v * dt; // recul a l'ouverture
      const souffle = 1 - seg(u, 0.07, 0.1) * (1 - seg(u, 0.13, 0.16));
      film.eye.x += Math.sin(clock * 0.41) * 0.06 * souffle + Math.sin(clock * 37) * 0.006 * puissance; film.eye.y += Math.sin(clock * 0.53 + 1) * 0.05 * souffle + Math.sin(clock * 43 + 2) * 0.008 * puissance; film.eye.z += choc.p * 1.1;
      film.look.y += Math.sin(clock * 31) * 0.005 * puissance + choc.p * 0.12;
    }
    film.sx = f[7]; film.sy = tall ? mix(-0.17, -0.2, seg(u, 0.6, 0.67)) : 0; film.fov = f[8] + (calm ? 0 : eclair * 4); film.shake = calm ? 0 : puissance * 0.2 + eclair * 1.1;
    const ez = film.eye.z, rue = ez > 34.4 ? 1 : 0, salle = seg(-ez, -0.6, 1.2);

    // On ne dessine que ce qu'on peut voir. Les premieres images montrent tout : la carte graphique est prete d'avance.
    dehors.visible = ez > 32.4 || vues < 3; hall.visible = (ez < 60 && u < 0.7) || vues < 3; dedans.visible = u > 0.45 || vues < 3; vues++;
    for (const n of ["hallDecor", "portailDecor"]) N[n].visible = ez < 48 || vues < 3;
    const b = scene.fog; b.color.copy(rue ? BRUME.rue : salle > 0.5 ? BRUME.salle : BRUME.hall); b.near = rue ? 45 : 22; b.far = rue ? 230 : 95;
    scene.environment = salle > 0.5 ? m.reflets.salle : m.reflets.hall;

    // La rue : la porte tourne juste quand on la passe, l'horloge donne la vraie heure, le pigeon s'ennuie.
    N.tourniquet.rotation.y = Math.atan2(film.eye.x - TX, ez - TZ) - PI / 4;
    if (dehors.visible) {
      const h = new Date(), mn = h.getMinutes() + h.getSeconds() / 60; N.minutes.rotation.z = -mn / 60 * TAU; N.heures.rotation.z = -(h.getHours() % 12 + mn / 60) / 12 * TAU;
      const t = calm ? 0 : clock, coup = Math.max(0, Math.sin(t * 0.9)) > 0.86 ? Math.abs(Math.sin(t * 9)) : 0; tete0 = near(tete0, Math.sin(Math.floor(t * 0.7) * 2.4) * 0.9, 14, dt); N.pigeonTete.rotation.set(coup * 0.7, tete0, 0); N.pigeon.rotation.y = 0.5 + Math.sin(t * 0.13) * 0.4;
    }
    // Le gardien dort debout. Presque.
    { const t = calm ? 0 : clock, dort = Math.sin(t * 1.1); N.gardienTete.rotation.x = 0.16 + dort * 0.05 - (jeu.brule ? 0.3 : 0); N.journal.rotation.x = Math.sin(t * 1.1 - 0.5) * 0.03; }

    // Il arrive par la droite sur son chariot, perce, puis se sauve.
    puissance = calm ? 0 : mix(puissance, mord * (jeu.brule ? 0.12 : 1), 1 - Math.exp(-7 * dt));
    tours += dt * (calm ? 0 : (la > 0.6 && parti < 0.5 ? 2.5 : 0) + puissance * 19); N.meche.rotation.z = -tours;
    rig.visible = la > 0.001 && parti < 0.999; rig.position.x = (1 - la) * 9 + parti * 13;
    quai.position.z = tip + recul + loin + parti * 3.4; outil.position.z = quai.position.z + (calm ? 0 : Math.sin(clock * 90) * 0.011 * puissance); outil.position.y = calm ? 0 : Math.sin(clock * 73) * 0.011 * puissance; outil.rotation.z = calm ? 0 : (Math.sin(clock * 61) * 0.004 + Math.sin(clock * 7) * 0.006) * puissance;
    m.f.pointe.value = u < DRILL ? 9 : tip; m.f.temps.value = clock; m.f.chaud.value = u < DRILL ? 0 : mix(0.35 + puissance * 0.65 + jeu.chaleur * 0.3, 0.1, seg(u, THROUGH, 0.6));
    N.tranche.visible = u >= DRILL && tip < -0.2; N.bourrelet.visible = tip < -2.55;

    // Le mecanisme lutte pendant la deuxieme etape, puis lache d'un coup.
    const veut = at === 0 && u < PLAQUE ? 0 : mix(0.05, 0.62, seg(u, PLAQUE + 0.01, MECA)); angle = net ? veut : near(angle, veut, 9, dt);
    const lutte = angle + (calm ? 0 : Math.sin(clock * 47) * 0.012 * puissance * (at === 1 ? 1 : 0.2)); if (Math.abs(lutte - compte) > 0.0004 || net) { compte = lutte; mecanisme(lutte); }
    eclats.avance(u, dt, net);
    if (u < MECA) pignons.forEach((g, i) => { if (g.position.z < 0.21) { g.rotation.set(0, 0, dentDe(i, lutte)); g.position.z = 0.13; } });
    for (const g of [...bielles, ...penes, N.couronne]) g.visible = tip > -2.9; // le trou a tout avale

    // Les gonds lachent : la porte pique du nez, hesite, puis s'ecrase dans notre dos.
    const cible = u < THROUGH - 0.006 ? 0 : u < 0.63 ? 0.05 + 0.32 * seg(u, THROUGH, 0.61) : 1.5;
    if (net) { penche = cible; basculeV = 0; } else { basculeV += ((cible - penche) * (cible > 1 ? 9 : 34) - basculeV * (cible > 1 ? 2.2 : 5)) * dt; penche += basculeV * dt; if (penche > 1.5) { penche = 1.5; if (basculeV > 0.8) { choc.v = 2; boom(0.5, 30, 1); } basculeV *= -0.18; } penche = Math.max(0, penche); }
    bascule.rotation.x = penche;

    // Ce que le contact crache : etincelles, copeaux, fumee et liquide de refroidissement.
    const contact = 1.25 * clamp((FACE - tip) / LONG, 0.04, 1), zc = mix(FACE + 0.05, 0.3, seg(u, PLAQUE, PLAQUE + 0.03));
    if (puissance > 0.25 && !net) { fx.crache(dt, puissance * (jeu.brule ? 0.2 : 1), Y, zc, contact, clock); volP += dt * (5 + 9 * jeu.chaleur) * puissance; while (volP > 1) { volP--; const a = rnd(0, TAU); fx.fume(Math.cos(a) * contact, Y + Math.sin(a) * contact, zc + 0.15, { vy: 0.9, vz: 0.7, taille: 0.3 + contact * 0.3, dose: 0.14 + jeu.chaleur * 0.16, chaud: 0.8 }); } }
    if (!net && ouvert > 0.05 && ouvert < 0.95) { roule += dt * 16; while (roule > 1) { roule--; const a = rnd(0, TAU); fx.fume(Math.cos(a) * 1.2, Y + Math.sin(a) * 1.2, 0.6, { vx: Math.cos(a), vy: 0.5, vz: 2.4, taille: 0.8, dose: 0.26, vie: 3 }); } }
    fx.vole(dt, net); fx.flotte(dt, net); fx.filet.visible = puissance > 0.4 && !jeu.brule;
    fx.air.uTemps.value = calm ? 0 : clock; fx.air.uTaille.value = innerHeight * Math.min(devicePixelRatio, 1.75); fx.air.uDose.value = rue ? 0 : mix(0.35, 0.55, salle);
    eclair = calm ? 0 : eclair * Math.exp(-3.2 * dt);
    const sort = ouvert * (1 - seg(u, 0.555, 0.6)); fx.jour.uDose.value = sort * (0.55 + eclair); fx.rayons.visible = sort > 0.01; fx.lueur.visible = eclair > 0.01 || sort > 0.01; fx.lueur.scale.setScalar(5 + eclair * 9); fx.lueur.material.opacity = Math.min(1, eclair * 0.95 + sort * 0.28);
    fx.jaillit(u, THROUGH + 0.004, dt, net, clock, u > 0.6);
    sapin.visible = jeu.joue && jeu.propre && u > THROUGH + 0.02 && u < 0.64; if (sapin.visible) sapin.rotation.z = Math.sin(clock * 2.3) * 0.14;

    // Les lumieres : le hall se calme pendant le percage, l'alarme tourne, la salle s'ouvre comme un four.
    const alarme = u > PLAQUE && u < 0.62 ? 1 : 0, force = m.f.force;
    force.hall.value.setScalar(1.25 * mix(1, 0.95, seg(u, 0.17, 0.22)) * mix(1, 0.85, ouvert)); force.salle.value.setRGB(1.5, 1.46, 1.4).multiplyScalar(ouvert * (1 + eclair)); force.dehors.value.setScalar(1);
    for (const c of [N.oeil0, N.oeil1]) { const v = Math.atan2((rig.visible ? rig.position.x : Math.sin(clock * 0.4 + c.position.x) * 3) - c.position.x, 4); c.rotation.order = "YXZ"; c.rotation.y = calm ? v : near(c.rotation.y, v, 2, dt); c.rotation.x = 0.42; }
    film.hemi = mix(0.85, 1, salle); film.key = salle > 0.5 ? [2.4, 10, -3.4] : [-4.5, 10, 9]; film.keyZ = salle > 0.5 ? -6 : 1.6;
    if (ouvert > 0.02) { film.popAt.set(0, 3.6, salle > 0.5 ? -4 : 1.4); film.popColor.copy(chaud); film.pop = mix(ouvert * 34, 9, salle); }
    else { film.popAt.set(0.3, Y - 0.2, FACE + 1.2); film.popColor.copy(braise); film.pop = puissance * (15 + Math.random() * 11) + jeu.chaleur * 5; }
    // Les gyrophares arrivent a la fin, par le trou.
    const police = seg(u, 0.8, 0.86), bat = calm ? 0.5 : Math.sin(clock * 4) * 0.5 + 0.5;
    if (salle > 0.5) { film.gyroAt.set(0, 2.9, -1.1); film.gyro = police * 46 * (calm ? 0.6 : 0.35 + Math.abs(bat - 0.5) * 1.3); film.gyroColor.copy(bat > 0.5 ? rouge : bleu); }
    else { const a = clock * 3.4; film.gyroAt.set(Math.cos(a) * 4.6, 6.1, 3 + Math.sin(a) * 2.2); film.gyro = alarme * (calm ? 9 : 15); film.gyroColor.copy(rouge); }
    hum(puissance);
    joue(dt, clock, u, { pause, at, net });

    // Quatre enveloppes montent du sac, en eventail. La cinquieme, rouge, vient se placer devant.
    lettres.forEach((g, i) => {
      const k = seg(u, 0.715 + i * 0.014, 0.765 + i * 0.016), cote = i === 4 ? 0 : i - 1.5, cinq = i === 4 ? 1 : 0;
      g.visible = k > 0.001; g.position.set(cote * 0.92 * k, mix(-0.4, 1.0 - cote * cote * 0.13 - cinq * 0.24, k) + (calm ? 0 : Math.sin(clock * 1.3 + i) * 0.035), mix(-0.3, i * 0.02, k) + cinq * 0.7 * k);
      g.rotation.set(-0.08, -cote * 0.1 + (1 - k) * 3, (cinq * 0.05 - cote * 0.11) * k); g.scale.setScalar(Math.max(0.001, k * (1 + cinq * 0.12)));
    });
    eventail.scale.setScalar(tall ? 0.5 : 0.62);
    return film;
  }

  await souffle();
  // ---- Gaston. Dehors il perce, dedans il remplit son sac de linge sale ----
  let lui = null, gars = null, sac = null, lieu = -1, vuNous = 0, bravo = 0; const cibleG = V(), loc = V(), poignee = N.poignee;
  function invite(patron) {
    lui = gaston(patron, { paint: kit.paint }); lui.deguise(true);
    gars = new THREE.Group(); gars.scale.setScalar(GP); gars.add(lui.corps); sac = sacLinge(kit.paint); sac.position.set(0.01, 0.93, 0.02); poignee.scale.setScalar(0.62 / GP); gars.add(sac, poignee);
    lieu = -1; quai.add(gars); joue(0.05, 0, dernier, { pause: 0, at: 0, net: true });
  }
  // Un point du chantier (repere de la perceuse), vu par lui.
  const versLui = (x, y, z, out) => out.set((x - gars.position.x) / GP, (outil.position.y + y - gars.position.y) / GP, (outil.position.z + z - quai.position.z - gars.position.z) / GP);
  function joue(dt, clock, u, { pause, at, net }) {
    if (!lui) return;
    const { ca, buste, tete, regard, G, D, pieds, etat, squelette } = lui, ici = u > 0.59 ? 1 : 0, t = calm ? 0.6 : clock;
    if (ici !== lieu) {
      lieu = ici; net = true; (lieu ? dedans : quai).add(gars); sac.visible = !!lieu; poignee.visible = false; etat.assis = lieu; G.w = D.w = G.vw = D.vw = G.pw = D.pw = 0; G.rou = lieu ? 0 : 1.2; D.rou = lieu ? 0.6 : 0.2;
      if (lieu) { gars.position.set(2.05, 0, -4.7); gars.rotation.y = -0.42; Object.assign(ca, { x: 0, z: 0, cap: 0, hx: 0, hz: -0.02, hy: 0.475, y: 0.475 }); buste.bp = -0.04; }
      else { gars.position.set(-0.3, PLANCHE - Y, 5.32); gars.rotation.y = 0; Object.assign(ca, { x: 0, z: 0, cap: PI, hx: 0, hz: 0.05, hy: 0.72, y: 0.72 }); }
    }
    if (lieu) {
      // Assis sur sa caisse, il bourre son sac. Les gyrophares arrivent : il fait celui qui n'est pas la.
      const fige = seg(u, 0.8, 0.83), k = calm ? 0.9 : clock * 0.62 % 1, va = k < 0.4 ? 1 - ease(k / 0.4) : ease((k - 0.4) / 0.35), pris = fige > 0.5;
      vuNous = near(vuNous, u > 0.78 || Math.sin(t * 0.7) > 0.72 ? 1 : 0, 5, dt); loc.copy(film.eye); gars.worldToLocal(loc); regard.set(-0.2, 0.6, 0.6).lerp(loc, net ? (pris ? 1 : 0) : vuNous);
      sac.position.set(0.02, 0.83, 0.34); G.p.set(0.1, 0.87, 0.35); cibleG.set(mix(-0.43, -0.03, va), mix(0.48, 0.98, va) + Math.sin(va * PI) * 0.08, mix(0.2, 0.34, va));
      if (fige > 0.01) { const a = ca.cap + tete.y; cibleG.lerp(loc.set(Math.sin(a) * 0.25 - 0.02, 1.08, 0.05 + Math.cos(a) * 0.25), fige); }
      D.p.lerp(cibleG, net ? 1 : 1 - Math.exp(-14 * dt)); poignee.visible = !calm && fige < 0.5 && k > 0.38 && k < 0.8; poignee.position.copy(D.poing).add(loc.set(-0.02, -0.03, 0.05)); poignee.rotation.set(0.3, 0.4, 0.2);
      buste.p = 0.16 - fige * 0.08; buste.y = -0.05; pieds.forEach((q, i) => Object.assign(q, { x: q.s * 0.15, z: 0.4, cap: q.s * 0.2, haut: calm || pris ? 0 : Math.max(0, Math.sin(t * 5.2 + i * 3)) * 0.025, bas: 0 }));
      lui.main("G", "poing"); lui.main("D", pris ? "chut" : poignee.visible ? "poing" : "ouverte"); lui.expression(pris ? "innocent" : vuNous > 0.5 ? "surpris" : "fier");
    } else {
      const nous = u < DRILL ? 1 : Math.max(Math.min(1, Math.sin(pause * PI) * 3), seg(u, THROUGH, THROUGH + 0.008), jeu.brule ? 0.55 : 0), effort = calm ? 0 : puissance, p = Math.min(1, Math.sin(pause * PI) * 2.4), souffle = jeu.brule && p < 0.1 ? 1 : 0;
      vuNous = near(vuNous, nous, 9, dt); bravo = near(bravo, seg(u, THROUGH - 0.004, THROUGH + 0.004), 10, dt);
      loc.copy(film.eye); gars.worldToLocal(loc); regard.set(0.1, 1.15, -2.2).lerp(loc, nous > 0.4 && !souffle ? 1 : 0);
      ca.cap = PI + vuNous * 0.42; ca.x = -vuNous * 0.05 + Math.sin(clock * 71) * 0.004 * effort; ca.hz = 0.05 - effort * 0.03 - souffle * 0.06; ca.hy = 0.74;
      buste.p = 0.2 + puissance * 0.1 - vuNous * 0.1 - bravo * 0.12 + souffle * (0.16 + Math.sin(t * 5) * 0.06); buste.y = vuNous * 0.12; buste.r = Math.sin(clock * 9) * 0.03 * effort; tete.vr = Math.sin(clock * 47) * 0.12 * effort + vuNous * 0.1;
      // La main droite reste sur la gachette. La gauche pousse, fait « chut », nous chasse, puis fete ca.
      versLui(0.02, -0.52, 4.66, D.p); versLui(-0.13, 0.03, 5.06, cibleG);
      if (p > 0.01) { const a = ca.cap + tete.y; cibleG.lerp(at ? loc.set(-0.62 + Math.sin(t * 11) * 0.1, 1.3, -0.2) : loc.set(Math.sin(a) * 0.25 - Math.sin(a + PI / 2) * 0.03, 1.29, Math.cos(a) * 0.25 - 0.03), p); }
      else if (souffle) cibleG.set(-0.42, 1.18 + Math.sin(t * 16) * 0.09, -0.42);
      if (bravo > 0.01) cibleG.lerp(loc.set(-0.36, 1.66 + Math.sin(t * 13) * 0.07, -0.08), bravo);
      G.p.lerp(cibleG, net ? 1 : 1 - Math.exp(-(p > 0.01 || bravo > 0.01 || souffle ? 9 : 26) * dt)); G.rou = near(G.rou, p > 0.3 || souffle ? 0.2 : 1.2, 8, dt);
      pieds.forEach((q, i) => Object.assign(q, { x: q.s * -0.15, z: i ? 0.15 : -0.05, cap: PI + q.s * 0.2 + vuNous * 0.18, haut: 0, bas: 0 }));
      lui.main("D", "pointe"); lui.main("G", bravo > 0.5 ? "poing" : p > 0.5 ? (at ? "ouverte" : "chut") : souffle ? "ouverte" : "poing"); lui.expression(bravo > 0.5 ? "fier" : souffle ? "catastrophe" : p > 0.5 ? (at ? "catastrophe" : "louche") : "concentre");
    }
    squelette(net ? 0.4 : dt, net);
  }
  return { root, drive, invite, reflets: m.reflets, jeu, N };
}
