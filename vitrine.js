// Le garage Cle d'or : les quatre voitures de Sacha sur le plateau tournant. Le decor est dans garage.js, les matieres dans garage-matieres.js.
import * as THREE from "three";
import { decorGarage } from "./garage.js";
import { studio, habille, faisceau, fumee, lueur } from "./garage-matieres.js";

const PI = Math.PI, D = PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// rayon : ce que la voiture balaie en tournant ; elan, frein : m/s et m/s2 ; dur, mou : la suspension ; plonge : le nez au freinage.
const AUTOS = [
  { file: "porsche", rayon: 2.5, regard: 0.62, elan: 17, frein: 14, dur: 13, mou: 0.3, plonge: 0.0042, pots: [[-0.1, 0.3, -2.2], [0.1, 0.3, -2.2]] },
  { file: "amg", rayon: 2.62, regard: 0.66, elan: 15.5, frein: 11.5, dur: 9, mou: 0.24, plonge: 0.0062, pots: [[-0.49, 0.3, -2.2], [0.49, 0.3, -2.2]] },
  { file: "micro", rayon: 1.75, regard: 0.86, elan: 13, frein: 10.5, dur: 15, mou: 0.13, plonge: 0.013, pots: [[0.2, 0.2, -1]] },
  { file: "tondeuse", rayon: 1.55, regard: 0.68, elan: 11.5, frein: 9, dur: 19, mou: 0.16, plonge: 0.009, pots: [[-0.36, 0.5, -0.45]] }
];
const REPLI = -PI / 2, LOIN = 10.5; // le nez a gauche ; les voitures arrivent et repartent par la droite, jamais derriere le texte

export async function plateau(kit) {
  const { calm, leger, etat, paint, mix, clamp, near, turn, lumieres } = kit;
  const root = new THREE.Group(), decor = await decorGarage(kit), boule = lueur(paint), vent = fumee(kit, leger ? 26 : 54);
  root.add(decor.root, vent.objet);
  const look = {
    hemi: [0xfff1d6, 0x16362a, 0.7], key: [0xfff0d2, 3.4, [5, 13, 8]], env: 0.75, fog: [0x10291f, 14, 42], pop: 26, at: [-5, 5, 4], bg: 0x10291f,
    eclat: [0.62, 0.78, 0.36], reculHaut: 1, syHaut: -0.19, ciel: studio, cielFlou: 0.012,
    creux: 0.6, creuxRayon: 0.3, creuxLoin: 26, ton: { contraste: 1.1, couleur: 1.05, ombres: [-0.004, 0.006, 0.006], clairs: [0.014, 0.006, -0.012] }
  };
  const vue = { a: 8 * D, r: 10, h: 2.3, y: 0.7, z: 0, sx: 0.19, sy: 0.07, fov: 34 }, lieu = { root, look, shots: { garage: vue } };

  await kit.souffle();
  // ---- Les voitures ----

  // Sous chaque voiture, une ombre douce qui la colle au plateau, meme sans la finition du coeur.
  const tache = paint(128, 256, (g, w, h) => { g.filter = "blur(11px)"; g.fillStyle = "#000"; g.fillRect(27, 30, w - 54, h - 60); g.filter = "blur(5px)"; for (const x of [30, w - 30]) for (const y of [62, h - 62]) g.fillRect(x - 9, y - 17, 18, 34); });
  const cars = AUTOS.map(a => ({ ...a, root: new THREE.Group(), caisse: new THREE.Group(), roues: [], phares: [], state: "out", x: LOIN, z: 0, yaw: REPLI, v: 0, w: 0, braque: 0, feu: 0, clin: 0, tangue: [0, 0], roule: [0, 0], pompe: [0, 0], jeu: 0 }));
  let car = kit.partage.voiture ?? 0, tour = 0, spin = 0, cran = [0, 0], attente = 0, tremble = 0;
  cars.forEach(c => { c.root.visible = false; c.root.add(c.caisse); root.add(c.root); });

  const arrivees = cars.map(c => kit.modele(c.file).then(g => {
    const m = g.scene.clone(true), boite = new THREE.Box3();
    c.mat = habille(m, leger);
    m.updateMatrixWorld(true);
    for (const o of [...m.children]) {
      if (!o.name.startsWith("Roue")) { c.caisse.add(o); boite.expandByObject(o); continue; }
      // Chaque roue a un pivot qui braque ; dedans, elle tourne.
      const pivot = new THREE.Group(), b = new THREE.Box3().setFromObject(o);
      pivot.position.copy(o.position); o.position.set(0, 0, 0); pivot.add(o); c.root.add(pivot);
      c.roues.push({ o, pivot, avant: pivot.position.z > 0, r: (b.max.y - b.min.y) / 2 });
    }
    const ombre = new THREE.Mesh(new THREE.PlaneGeometry((boite.max.x - boite.min.x) * 1.22, (boite.max.z - boite.min.z) * 1.2), new THREE.MeshBasicMaterial({ map: tache, transparent: true, depthWrite: false, opacity: leger ? 0.85 : 0.62, color: 0x000000 }));
    ombre.rotation.x = -PI / 2; ombre.position.y = 0.006; ombre.renderOrder = 1; c.root.add(ombre);
    // Les phares : une lueur devant chacun et un faisceau dans la poussiere.
    const verre = kit.trouve(m, "Phares") ?? kit.trouve(c.caisse, "Phares");
    if (verre) for (const cote of [-1, 1]) {
      const p = verre.geometry.attributes.position, q = V(), somme = V(); let n = 0;
      for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).applyMatrix4(verre.matrixWorld); if (q.x * cote > 0) { somme.add(q); n++; } }
      if (!n) continue;
      somme.divideScalar(n);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: boule, color: 0xffe2ac, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      halo.position.copy(somme).add(V(0, 0, 0.12)); halo.renderOrder = 7; c.caisse.add(halo);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.72, 4.2, 28, 1, true).translate(0, -2.1, 0).rotateX(-PI / 2 + 0.055), faisceau(0xffdfa0, 0));
      cone.position.copy(somme); cone.renderOrder = 5; c.caisse.add(cone);
      c.phares.push({ halo, cone: cone.material.uniforms.force, cone3d: cone });
    }
    c.boite = boite;
    kit.eveille();
  }));

  // ---- Le va-et-vient ----

  const zut = { mot: null, t: 9 }; // le petit mot au-dessus de la voiture
  const lettres = ["", "", "pou…", "kof !"].map(t => t && paint(256, 128, (g, w, h) => { g.textAlign = "center"; g.font = "400 78px Shrikhand, serif"; g.lineWidth = 16; g.lineJoin = "round"; g.strokeStyle = "#14231b"; g.fillStyle = "#fff6dc"; g.strokeText(t, w / 2, 86); g.fillText(t, w / 2, 86); }));
  const bulle = new THREE.Sprite(new THREE.SpriteMaterial({ map: lettres[2], transparent: true, depthWrite: false, opacity: 0 }));
  bulle.visible = false; bulle.renderOrder = 8; root.add(bulle);
  const dit = i => { if (!lettres[i] || calm) return; bulle.material.map = lettres[i]; zut.t = 0; bulle.visible = true; };

  function show(i) {
    const net = calm || !document.hasFocus(), c = cars[i];
    if (net) for (const q of cars) { q.state = "out"; q.root.visible = false; }
    else if (cars[car] !== c && cars[car].state !== "out") { cars[car].state = "leaving"; cars[car].w = 0; }
    car = i; pres = 0; spin = 0;
    if (c.state === "out") { c.x = net ? 0 : LOIN; c.z = net ? 0 : 1.3; c.yaw = net ? 32 * D : REPLI; c.v = net ? 0 : -c.elan; c.w = 0; for (const k of ["tangue", "roule", "pompe"]) c[k][0] = c[k][1] = 0; }
    c.state = net ? "here" : "coming"; c.jeu = 0; c.root.visible = true;
    cadrage();
  }
  addEventListener("voiture", e => show(e.detail));

  // Un ressort amorti : s = [place, vitesse].
  const ressort = (s, but, dur, mou, dt) => { s[1] += ((but - s[0]) * dur * dur - 2 * mou * dur * s[1]) * dt; s[0] += s[1] * dt; };
  const pousse = (c, k, x, y, z, ...reste) => { const s = Math.sin(c.yaw), o = Math.cos(c.yaw); vent.lance(c.x + x * o + z * s, y, c.z - x * s + z * o, ...reste); };

  function roule(c, dt) {
    const v0 = c.v, z0 = c.z, y0 = c.yaw;
    if (c.state === "coming") {
      // Freiner juste assez pour s'arreter au centre, meme si on revient d'un depart.
      const but = -Math.sign(c.x) * Math.min(c.elan, Math.sqrt(2 * c.frein * Math.abs(c.x))), marge = 70 * dt;
      c.v += clamp(but - c.v, -marge, marge); c.x += c.v * dt;
      c.z = near(c.z, 1.3 * clamp((Math.abs(c.x) - 1.2) / 5, 0, 1), 7, dt);
      const cap = turn(0, c.yaw) > 0 ? PI / 2 : REPLI; c.yaw += turn(c.yaw, cap) * (1 - Math.exp(-9 * dt));
      if (Math.abs(c.x) < 0.03 && Math.abs(c.v) < 0.7) { c.x = c.z = c.v = 0; c.state = "here"; c.jeu = 0; cran[1] = -0.55; attente = 0.55; spin = 0; }
    } else if (c.state === "leaving") {
      c.v += (c.v < 0 ? 60 : 24) * dt; c.x += c.v * dt;
      c.z = near(c.z, -2.5 * clamp(c.x / 3.5, 0, 1), 6, dt);
      const cap = turn(0, c.yaw) > 0 ? PI / 2 : REPLI; // en avant ou de reculons, au plus court
      const w = c.w + (turn(c.yaw, cap) * 95 - c.w * 17) * dt; c.w = w; c.yaw += w * dt;
      if (c.x > LOIN) { c.state = "out"; c.root.visible = false; }
    }
    const sens = Math.sin(c.yaw), avance = c.v * sens, a = clamp((c.v - v0) / dt * sens, -30, 30);
    if (c.state !== "here") c.braque = near(c.braque, clamp(turn(y0, c.yaw) / dt * 0.12 + (c.z - z0) / dt * 0.1 * sens, -0.5, 0.5), 10, dt);
    else c.braque = near(c.braque, 0, 4, dt);
    for (const r of c.roues) { r.o.rotation.x = (r.o.rotation.x + (avance + (c.state === "leaving" && !r.avant ? sens * 9 : 0)) / r.r * dt) % (PI * 2); if (r.avant) r.pivot.rotation.y = c.braque; }
    ressort(c.tangue, -a * c.plonge, c.dur, c.mou, dt); ressort(c.roule, clamp(turn(y0, c.yaw) / dt * 0.02 * avance * 0.1, -0.06, 0.06), c.dur, c.mou, dt); ressort(c.pompe, 0, c.dur * 1.15, c.mou, dt);
    // La gomme qui fume : au depart derriere, a l'arrivee sous les quatre roues.
    const force = c.state === "leaving" ? 1 : c.state === "coming" && Math.abs(c.v) > 3 ? 0.5 : 0;
    if (force && Math.random() < dt * (leger ? 14 : 34) * (0.4 + force)) { const r = c.roues[Math.floor(Math.random() * c.roues.length)]; if (r) pousse(c, 0, r.pivot.position.x, 0.12, r.pivot.position.z, c.v * 0.25, (Math.random() - 0.5) * 1.4, 1.5 * Math.min(1, c.rayon / 2.4), 0.3 + force * 0.16, 1.7); }
    c.feu = near(c.feu, a < -2 ? 1 : 0.28, a < -2 ? 22 : 5, dt);
  }

  // Les manies de chacun, une fois sur le plateau.
  function manie(c, i, dt) {
    const t0 = c.jeu, t = c.jeu += dt, a = s => t0 < s && t >= s, cycle = i === 3 ? 9.5 : 17;
    if (i === 0 && a(0.35)) c.tangue[1] -= 0.1; // un dernier coup de gaz
    if (i === 1 && (a(0.4) || a(0.62))) { flamme = 1; c.pompe[1] += 0.1; kit.boom(0.18, 95, 0.4); for (const p of c.pots) pousse(c, 0, ...p, c.v, 0.2, 0.7, 0.4, 1.2); }
    if (i === 2) { if (a(0.32)) c.pompe[1] += 1.5; if (a(1.0) || a(1.28)) c.clin = 1; if (a(1.05)) dit(2); }
    if (i === 3) { const k = t % cycle, k0 = t0 % cycle; for (const s of [0.5, 0.82, 1.3]) if (k0 < s && k >= s) { c.pompe[1] += 0.75; c.tangue[1] += (Math.random() - 0.5) * 0.9; c.roule[1] += (Math.random() - 0.5) * 0.9; pousse(c, 0, ...c.pots[0], (Math.random() - 0.5) * 0.8, 0.5, 0.8, 0.5, 1.8); if (s === 0.5) dit(3); } tremble = 0.0022; } else tremble = 0;
    c.clin = near(c.clin, 0, 7, dt);
  }
  let flamme = 0;
  const etincelle = new THREE.Sprite(new THREE.SpriteMaterial({ map: boule, color: 0xff9a3c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  etincelle.visible = false; root.add(etincelle);

  // ---- Le visiteur : tourner, s'approcher, laisser faire ----

  let drag = null, clicT = -9, pres = 0, k = 0, pose = 0;
  const gros = { p: V(), n: V(), oeil: V(), cible: V() }, tmp = V(), pas = { h: 0, a: 0 };
  // De belles vues : hauteur et angle ajoutes au cadrage, l'une apres l'autre.
  const VUES = [[0, 0], [-0.95, 0.16], [0.5, -0.12], [-1.35, -0.05], [0.95, 0.1]];

  function approche() {
    const c = cars[car]; if (c.state !== "here") return;
    const h = kit.vise().intersectObject(c.root, true).find(q => q.face && q.object.material.name);
    if (!h) { pres = 0; return; }
    c.root.worldToLocal(gros.p.copy(h.point));
    gros.n.copy(h.face.normal).transformDirection(h.object.matrixWorld);
    tmp.copy(kit.camera.position).sub(h.point).normalize(); gros.n.lerp(tmp, 0.62); gros.n.y = clamp(gros.n.y, 0.06, 0.55); gros.n.normalize();
    pres = 6.5; // secondes de gros plan
  }

  let mesure = "";
  // La voiture occupe la place que le texte laisse, a toutes les proportions, sans jamais en sortir en tournant.
  function cadrage() {
    const vue = lieu.shots.garage, w = innerWidth, h = innerHeight, tall = w / h < 0.9, mot = document.querySelector("#garage .mot"), c = cars[car], t = Math.tan(vue.fov * D / 2);
    let texte = tall ? 0.6 : 0.5;
    if (mot) { const b = mot.getBoundingClientRect(), r = [...mot.children].map(e => e.getBoundingClientRect()); if (r.length && b.height) texte = tall ? clamp((Math.min(...r.map(q => q.top)) - b.top) / h, 0.42, 0.75) : clamp(Math.max(...r.map(q => q.right)) / w, 0.2, 0.62); }
    const bord = tall ? [0.02, 0.98] : [texte + 0.012, 0.985], place = (bord[1] - bord[0]) * t * w / h, haut = tall ? (texte - 0.08) * t : 0.62 * t;
    const d = Math.max(c.rayon * Math.sqrt(1 + 1 / (place * place)), (c.boite ? c.boite.max.y + 1 : 2.4) / 2 / haut + c.rayon * 0.6);
    vue.r = d / (tall ? 1 : clamp(1.7 * h / w, 1, 1.35)); vue.h = (0.215 * d + 0.15) / (tall ? 1.2 : 1); vue.y = c.regard;
    vue.sx = (bord[0] + bord[1]) / 2 - 0.5; look.syHaut = (texte + 0.08) / 2 - 0.5;
  }

  function avance(dt) {
    dt = Math.max(dt, 0.001); // les ressorts divisent par dt
    const c = cars[car], T = etat.clock, cle = `${innerWidth}x${innerHeight}/${car}`;
    if (cle !== mesure) { mesure = cle; cadrage(); }
    if (lieu.env) for (const q of cars) for (const m of q.mat?.corps ?? []) if (m.envMap !== lieu.env) m.envMap = lieu.env;
    if (!calm) {
      cars.forEach(q => { if (q.state === "coming" || q.state === "leaving" || q === c) roule(q, dt); });
      if (c.state === "here") manie(c, car, dt); else tremble = 0;
      // Le plateau s'enclenche, attend un instant, puis tourne ; il ralentit quand la voiture se montre bien.
      ressort(cran, 0, 26, 0.32, dt); attente = Math.max(0, attente - dt);
      if (c.state === "here" && drag === null) {
        const vers = Math.abs(turn(etat.lens.a, c.yaw)) / D, beau = Math.min(Math.abs(vers - 34), Math.abs(vers - 146)) / 15;
        spin = near(spin, attente || pres > 0 ? 0 : 0.36 * (1 - 0.6 * Math.exp(-beau * beau)), pres > 0 ? 6 : 1.7, dt);
        c.yaw += spin * dt; tour += spin * dt;
      }
      vent.avance(dt);
      pres = Math.max(0, pres - dt);
      // Au repos, la camera change doucement de point de vue.
      pose = T % 60 / 12; const p = VUES[Math.floor(pose) % 5], calme = drag !== null || k > 0.01 ? 0 : 0.55;
      pas.h = near(pas.h, p[0], calme, dt); pas.a = near(pas.a, p[1], calme, dt);
    }
    for (const q of cars) {
      if (!q.root.visible) continue;
      const vie = q === c ? tremble : 0;
      q.root.position.set(q.x, Math.hypot(q.x, q.z) < 2.6 ? cran[0] : 0, q.z); q.root.rotation.y = q.yaw;
      q.caisse.rotation.set(q.tangue[0] + Math.sin(T * 71) * vie, 0, q.roule[0] + Math.sin(T * 83) * vie); q.caisse.position.y = q.pompe[0] * 0.5 + Math.sin(T * 97) * vie;
      // Les phares : pleins feux en roulant, veilleuse une fois gare, et un clin d'oeil.
      const plein = q.state === "here" ? (q.jeu < 0.5 && !calm ? 1 : 0.5) : 1, l = clamp(plein + q.clin * Math.sin(q.clin * 9) * 1.2, 0, 1.4);
      q.lum = calm ? 0.5 : near(q.lum ?? 1, l, 12, dt);
      if (q.mat?.phares) q.mat.phares.emissiveIntensity = q.lum * 4.2;
      if (q.mat?.feux) q.mat.feux.emissiveIntensity = 0.5 + q.feu * 3.2;
      const face = Math.cos(turn(q.yaw, Math.atan2(kit.camera.position.x - q.x, kit.camera.position.z - q.z)));
      for (const f of q.phares) { const h = q.lum * Math.max(0, face) ** 3; f.halo.material.opacity = Math.min(1, h * 0.75); f.halo.scale.setScalar(0.22 + h * 0.85); f.cone.value = q.lum * q.lum * 0.2; }
    }
    // Une vraie lampe suit les phares de la voiture qui roule.
    const L = lumieres.gyro; L.color.set(0xffe0a8); L.position.set(c.x + Math.sin(c.yaw) * (c.rayon + 0.7), 0.5, c.z + Math.cos(c.yaw) * (c.rayon + 0.7)); L.intensity = (c.lum ?? 0) * 5;
    flamme = near(flamme, 0, 16, dt); etincelle.visible = flamme > 0.03;
    if (etincelle.visible) { const p = c.pots[0]; etincelle.position.set(c.x + p[0] * Math.cos(c.yaw) + p[2] * Math.sin(c.yaw), p[1], c.z - p[0] * Math.sin(c.yaw) + p[2] * Math.cos(c.yaw)); etincelle.scale.setScalar(0.3 + flamme * 0.7); etincelle.material.opacity = flamme; }
    if (bulle.visible) { zut.t += dt; const t = zut.t, g = Math.min(1, t * 6) * (1 + 0.18 * Math.exp(-t * 7) * Math.sin(t * 26)); bulle.position.set(c.x + 0.35, (c.boite?.max.y ?? 1.5) + 0.32 + t * 0.12, c.z); bulle.scale.set(0.92 * g, 0.46 * g, 1); bulle.material.opacity = clamp((1.5 - t) * 3, 0, 1); bulle.visible = t < 1.5; }
    decor.anime(T, tour, cran[0], dt, attente > 0 ? 1 : 0);
  }

  return Object.assign(lieu, {
    avance, cars, show,
    pret: () => Promise.allSettled([...arrivees, decor.pret]),
    entre: () => { if (cars[car].state === "out") show(car); },
    sort: () => { lumieres.gyro.color.set(0xff2a18); drag = null; pres = k = 0; },
    // La vue de repos bouge un peu ; le gros plan la remplace doucement.
    cadre(dt) {
      if (calm) return;
      const o = etat.oeil, d = Math.hypot(o.x, o.z), a = Math.atan2(o.x, o.z) + pas.a, h = Math.max(0.62, o.y + pas.h * d / 10), r = Math.sqrt(Math.max(1, d * d + o.y * o.y - h * h));
      o.set(Math.sin(a) * r, h, Math.cos(a) * r);
      k = near(k, pres > 0 ? 1 : 0, pres > 0 ? 3.4 : 2.6, dt);
      if (k < 0.002) return;
      const c = cars[car]; c.root.localToWorld(gros.cible.copy(gros.p));
      if (pres > 0) gros.oeil.copy(gros.cible).addScaledVector(gros.n, etat.tall ? 3.6 : 2.5); gros.oeil.y = Math.max(0.3, gros.oeil.y);
      o.lerp(gros.oeil, k); etat.cible.lerp(gros.cible, k);
    },
    prend: e => { drag = e.clientX; dernier = e.clientX; return true; },
    glisse: e => {
      if (drag === null) return;
      const d = (e.clientX - drag) * (etat.tall ? 0.009 : 0.0065), c = cars[car]; drag = e.clientX;
      if (c.state !== "here") return;
      c.yaw += d; tour += d; elan = mix(elan, d * 60, 0.45); if (Math.abs(e.clientX - dernier) > 6) pres = 0;
    },
    lache: () => { drag = null; spin = clamp(elan, -7, 7); elan = 0; },
    clic: e => {
      if (Math.abs(e.clientX - dernier) > 6) return;
      const t = performance.now(), deux = t - clicT < 380; clicT = deux ? -9 : t;
      if (deux && !calm) approche(); else if (pres > 0) pres = 0;
    }
  });
}
let dernier = 0, elan = 0;
