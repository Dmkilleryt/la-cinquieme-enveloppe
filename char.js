// Josephine : sa masse sur ses ressorts, sa tourelle, son canon, et tout ce qui balance dessus.
// Le modele sort de atelier-char (Blender). Les chenilles sont dans chenilles.js, la fumee dans char-fumee.js.
import * as THREE from "three";
import { chenilles, contreJour } from "./chenilles.js";
import { nuee } from "./char-fumee.js";

const PI = Math.PI;
const RECUL = 0.44, POSE = { yaw: 0.34, pitch: 0.09 }; // la belle pose du mode calme
const TOURELLE = { max: 2.3, accel: 8.5, gain: 5.5 };  // un moteur, pas un aimant
const LAMPES = [[0.785, 1.45, 3.98], [-0.785, 1.45, 3.98]], ARRIERE = [1.3, 1.66, -1.3, -1.66].map(x => [x, 1.36, -3.96]);

// Un ressort amorti. frequence en battements par seconde ; amorti : 1 s'arrete net, 0,2 balance longtemps.
const ressort = (frequence, amorti) => ({ x: 0, v: 0, w: frequence * 2 * PI, a: amorti });
const suit = (r, but, dt) => { r.v += (r.w * r.w * (but - r.x) - 2 * r.a * r.w * r.v) * dt; r.x += r.v * dt; };

// La route sous les chenilles : un peu de grain, et de temps en temps une bosse ou un creux, d'un cote ou des deux.
const sort = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
function relief(s, cote) {
  const n = Math.floor(s / 7.3);
  let h = 0.0035 * Math.sin(s * 3.1 + cote) + 0.0025 * Math.sin(s * 7.7 + cote * 2);
  for (let k = n - 1; k <= n + 1; k++) {
    if (sort(k, 1) < 0.3) continue;
    const d = (s - (k + 0.2 + 0.6 * sort(k, 2)) * 7.3) / (0.3 + 0.4 * sort(k, 3)), c = sort(k, 4);
    if (d * d < 9) h += (sort(k, 5) < 0.25 ? -0.02 : 0.016 + 0.034 * sort(k, 6)) * (c < 0.35 ? (cote > 0 ? 1 : 0.2) : c < 0.7 ? (cote > 0 ? 0.2 : 1) : 1) * Math.exp(-d * d);
  }
  return h;
}

// Rend le char tout de suite ; charge() amene le modele.
export function char(kit) {
  const { paint, rnd, calm, leger, near, turn, clamp, mix, trouve, modele, souris, camera } = kit;
  const root = new THREE.Group(), corps = new THREE.Group(), v = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion();
  const tank = { root, corps, yaw: calm ? POSE.yaw : 0, pitch: calm ? POSE.pitch : 0, ready: 0 };
  const fumee = nuee(kit, leger ? 44 : 96);
  root.add(corps, fumee.maille);

  // ---- La caisse et ce qui balance ----

  const pompe = ressort(1.45, 0.24), tangue = ressort(1.05, 0.2), roule = ressort(1.2, 0.22), glisse = ressort(1.6, 0.34);
  const antennes = [], des = [], arme = ressort(1.7, 0.3);
  let route = rnd(0, 400), lacet = 0, dernier = -9, dirX = 0, dirZ = 1, avant = 0, pousse = 0, moteur = 0, cote = 1, poussiere = 0, volutes = 0;
  const bosse = (z, c) => relief(route + z, c);

  // Une antenne plie de plus en plus vers la pointe. Elle tourne a l'envers de la tourelle : son fanion flotte toujours vers l'arriere.
  function antenne(m, frequence) {
    const flex = { value: new THREE.Vector2() }, temps = { value: 0 };
    m.material = m.material.clone();
    m.material.side = THREE.DoubleSide;
    m.material.onBeforeCompile = s => {
      Object.assign(s.uniforms, { flex, temps });
      s.vertexShader = "uniform vec2 flex; uniform float temps;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        float haut = max(position.y - .12, 0.), loin = max(-position.z - .03, 0.);
        transformed.x += (sin(temps * 9. + loin * 15.) + .5 * sin(temps * 14.3 + loin * 24.)) * loin * .13;
        transformed.y += sin(temps * 6.1 + loin * 9.) * loin * .06 - dot(flex, flex) * haut * haut * haut * .6;
        transformed.xz += flex * haut * haut;`);
    };
    m.castShadow = false;
    return { m, flex, temps, x: ressort(frequence, 0.09), z: ressort(frequence, 0.09) };
  }

  // ---- Les phares et les feux : verre allume, halo, et la lumiere des phares posee sur la route ----

  const tache = (r, g, b) => paint(64, 64, c => { const d = c.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, `rgba(${r},${g},${b},1)`); d.addColorStop(0.2, `rgba(${r},${g},${b},.42)`); d.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = d; c.fillRect(0, 0, 64, 64); });
  const halo = (places, taille, ...teinte) => {
    const m = new THREE.SpriteMaterial({ map: tache(...teinte), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 });
    for (const place of places) { const h = new THREE.Sprite(m); h.position.set(...place); h.scale.setScalar(taille); corps.add(h); }
    return m;
  };
  const lueur = halo(LAMPES, 1.9, 255, 214, 150), rouge = halo(ARRIERE, 0.72, 255, 62, 28);
  const nappe = new THREE.Mesh(new THREE.PlaneGeometry(9, 13).rotateX(-PI / 2), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4, polygonOffset: true, polygonOffsetFactor: -3,
    map: paint(128, 192, (c, w, h) => { for (const x of [0.41, 0.59]) for (let k = 0; k < 26; k++) { const t = k / 25, y = h * (0.97 - t * 0.86), r = w * (0.05 + t * 0.26), d = c.createRadialGradient(w * (x + (x - 0.5) * t * 0.8), y, 0, w * (x + (x - 0.5) * t * 0.8), y, r); d.addColorStop(0, `rgba(255,196,116,${0.16 * (1 - t) ** 1.4 + 0.004})`); d.addColorStop(1, "rgba(255,196,116,0)"); c.fillStyle = d; c.fillRect(0, 0, w, h); } })
  }));
  nappe.position.set(0, 0.03, 4.1 + 6.4);
  nappe.renderOrder = 1;
  root.add(nappe);

  // ---- L'eclair du canon, et la douille qui saute de la trappe ----

  const eclair = new THREE.Group(), feu = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, color: new THREE.Color(2.2, 1.5, 0.8),
    map: paint(128, 128, (c, w) => { c.translate(w / 2, w / 2); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + 0.2, l = w * (k % 2 ? 0.3 : 0.48), g = c.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); g.addColorStop(0, "rgba(255,240,200,.95)"); g.addColorStop(0.5, "rgba(255,170,70,.6)"); g.addColorStop(1, "rgba(255,90,20,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(Math.cos(a + 1.3) * w * 0.07, Math.sin(a + 1.3) * w * 0.07); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.lineTo(Math.cos(a - 1.3) * w * 0.07, Math.sin(a - 1.3) * w * 0.07); c.fill(); } })
  });
  for (const [l, h, z, ...tourne] of [[2.2, 2.2, 0.1, 0, 0, 0], [2.9, 1.1, 1.25, 0, PI / 2, 0], [2.9, 1.1, 1.25, PI / 2, 0, PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), feu); m.rotation.set(...tourne); m.position.z = z; eclair.add(m); }
  eclair.visible = false;
  const DOUILLES = 3, laiton = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.075, 0.02], [0.066, 0.03], [0.064, 0.42], [0.052, 0.46], [0.05, 0.46], [0.045, 0.05], [0, 0.05]].map(a => new THREE.Vector2(...a)), leger ? 8 : 14).translate(0, -0.23, 0), new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.75, roughness: 0.32, side: THREE.DoubleSide }), DOUILLES);
  const douilles = Array.from({ length: DOUILLES }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), libre: true })), pose = new THREE.Object3D();
  laiton.castShadow = true;
  laiton.frustumCulled = laiton.visible = false;
  root.add(laiton);
  let douille = 0;
  function tombe(dt, vitesse) {
    if (!laiton.visible) return;
    let reste = false;
    douilles.forEach((d, i) => {
      if (!d.libre) {
        d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); d.r.addScaledVector(d.w, dt); d.p.z -= vitesse * dt;
        if (d.p.y < 0.075 && d.v.y < 0) { d.p.y = 0.075; if (d.v.y < -0.8) { d.v.set(d.v.x * 0.6, -d.v.y * 0.36, d.v.z * 0.5); d.w.multiplyScalar(0.55); } else { d.v.set(d.v.x * 0.9, 0, d.v.z * 0.9); d.w.set(0, d.w.y * 0.9, 0); d.r.z += (PI / 2 - d.r.z) * 0.3; d.r.x += -d.r.x * 0.3; } }
        if (d.p.z < -34) { d.libre = true; d.p.y = -9; }
        reste ||= !d.libre;
      }
      pose.position.copy(d.p); pose.rotation.set(d.r.x, d.r.y, d.r.z); pose.updateMatrix(); laiton.setMatrixAt(i, pose.matrix);
    });
    laiton.instanceMatrix.needsUpdate = true;
    laiton.visible = reste;
  }

  // ---- Le modele ----

  async function charge() {
    const { scene } = await modele("josephine");
    corps.add(scene);
    scene.traverse(o => { if (o.isMesh && o.material.name.startsWith("Peinture")) o.material.onBeforeCompile = contreJour; });
    const cherche = nom => trouve(scene, nom);
    Object.assign(tank, { coque: cherche("Ch"), turret: cherche("Tourelle"), gun: cherche("Canon"), tube: cherche("Tube"), mg: cherche("Mitrailleuse"), mouth: cherche("Bouche_Canon"), pots: [cherche("Pot_G"), cherche("Pot_D")] });
    tank.mouth.add(eclair);
    antennes.push(antenne(cherche("Antenne_G"), 2.3), antenne(cherche("Antenne_D"), 1.9));
    for (const [nom, f] of [["De_1", 1.0], ["De_2", 0.78]]) des.push({ m: cherche(nom), x: ressort(f, 0.07), z: ressort(f, 0.07) });
    const allume = (nom, force) => { const m = cherche(nom); m.castShadow = false; m.material.emissiveIntensity = force; return m.material; };
    tank.phares = allume("Phares", 3.2);
    tank.feux = allume("Feux", 3);
    tank.chenilles = chenilles({ corps, paint, rnd, calm, leger });
    place();
  }

  // ---- Le tir ----

  // Le coup part : le tube recule, la caisse s'ecrase. sortie recoit le point d'ou part l'obus. Faux si le canon n'est pas pret.
  function tire(sortie) {
    const { clock } = kit.etat;
    if (!tank.tube || clock < tank.ready) return false;
    tank.ready = clock + 0.55;
    dernier = clock;
    curieux = 0;
    tank.mouth.getWorldPosition(sortie);
    tank.mouth.getWorldQuaternion(q);
    v.set(0, 0, 1).applyQuaternion(q);
    dirX = v.x; dirZ = v.z;
    if (calm) return true;
    tangue.v -= 0.42 * dirZ; roule.v += 0.4 * dirX; pompe.v -= 0.62; glisse.v += 1.5; lacet += rnd(-0.22, 0.22); arme.v += 2.4;
    for (const a of antennes) { a.x.v += dirX * 2.6; a.z.v += dirZ * 2.6; }
    for (const d of des) { d.x.v -= dirZ * rnd(2.4, 4); d.z.v += dirX * rnd(2.4, 4); }
    eclair.visible = true; eclair.rotation.z = rnd(0, 6.28);
    // Le souffle souleve la poussiere tout autour.
    for (let i = 0; i < (leger ? 7 : 14); i++) { const a = rnd(0, 2 * PI), r = rnd(1.6, 3); p.set(Math.cos(a) * r + dirX, 0.2, Math.sin(a) * r * 1.4 + dirZ * 2.5); fumee.souffle(p, Math.cos(a) * 4.5, 0.6, Math.sin(a) * 4.5, rnd(0.9, 1.7), 0.5, rnd(1.6, 2.6), 0xcfa777, 0.42, 0.35); }
    // La douille saute de la trappe du chargeur.
    const d = douilles[douille++ % DOUILLES], ty = tank.yaw, x = 0.48, z = -0.6;
    d.p.set(x * Math.cos(ty) + z * Math.sin(ty), 2.75, -x * Math.sin(ty) + z * Math.cos(ty) + 0.19); d.v.set(rnd(2.1, 2.7), rnd(3, 3.8), rnd(-0.4, 0.6)); d.r.set(0, rnd(0, 6), 0.3); d.w.set(rnd(-3, 3), rnd(-3, 3), rnd(8, 13)); d.libre = false; laiton.visible = true;
    return true;
  }

  // ---- La tourelle : elle suit le regard du visiteur, ou s'ennuie ----

  // Personne ne bouge depuis un moment : elle regarde autour, les corneilles, la foret, puis le visiteur.
  const REGARDS = [[-8, 15, 34], [16, 3, 18], null, [-15, 4, 13], [2, 1.5, 40], [9, 9, 26]];
  let curieux = 0, vu = 0, change = 0, sx = 9, sy = 9;
  function regard(dt, clock, vise) {
    if (Math.abs(souris.x - sx) + Math.abs(souris.y - sy) > 0.004) { sx = souris.x; sy = souris.y; curieux = 0; }
    if ((curieux += dt) < 11) { change = 0; return vise; }
    if (clock > change) { change = clock + rnd(2.4, 5.2); vu = (vu + 1 + Math.floor(rnd(0, 3))) % REGARDS.length; }
    const r = REGARDS[vu];
    return r ? p.set(r[0], r[1] + Math.sin(clock * 0.9) * 0.6, r[2]) : p.copy(camera.position);
  }
  function pointe(dt, clock, vise) {
    const but = regard(dt, clock, vise), lent = but !== vise;
    tank.turret.getWorldPosition(v);
    const dx = but.x - v.x, dz = but.z - v.z, ecart = turn(tank.yaw, Math.atan2(dx, dz)), max = lent ? 0.75 : TOURELLE.max, accel = (lent ? 2.2 : TOURELLE.accel) * dt;
    lacet += clamp(clamp(ecart * TOURELLE.gain, -max, max) - lacet, -accel, accel);
    tank.yaw += lacet * dt;
    // Le canon vise dans le monde : il rattrape ce que la caisse fait bouger. Au-dessus du moteur, il ne descend pas.
    tank.pitch = near(tank.pitch, clamp(Math.atan2(but.y - 2.12, Math.hypot(dx, dz)), Math.cos(tank.yaw) < -0.3 ? 0 : -0.12, 0.5), lent ? 1.6 : 6, dt);
  }

  // Pose toutes les pieces d'apres l'etat.
  function place(recul = 0) {
    const cy = Math.cos(tank.yaw), si = Math.sin(tank.yaw);
    corps.position.set(-dirX * glisse.x * 0.5, pompe.x, -dirZ * glisse.x * 0.5);
    corps.rotation.set(tangue.x, 0, roule.x);
    tank.turret.rotation.y = tank.yaw;
    tank.gun.rotation.x = -(tank.pitch + (cy * tangue.x - si * roule.x) * 0.92);
    tank.tube.position.z = -recul * RECUL;
    tank.mg.rotation.set(arme.x * 0.05 - tank.pitch * 0.5, -lacet * 0.10, 0);
    for (const a of antennes) { a.m.rotation.y = -tank.yaw; a.flex.value.set(a.x.x, a.z.x); }
    for (const d of des) d.m.rotation.set(d.x.x * cy - d.z.x * si, 0, d.z.x * cy + d.x.x * si);
  }

  // Les phares tremblent un peu quand elle saute ; un halo ne se voit que de son cote.
  function brille(saut) {
    const cap = camera.position.z / Math.max(4, camera.position.length()) * 1.5;
    lueur.opacity = 0.75 * clamp(cap - 0.3, 0, 1) * (1 - saut);
    rouge.opacity = 0.8 * clamp(-cap - 0.3, 0, 1);
    nappe.position.z = 10.5 - tangue.x * 26;
    nappe.material.opacity = 0.42 * (1 - saut);
  }

  // vise : le point que la tourelle regarde ; vitesse : metres par seconde de la route.
  function avance(dt, clock, vise, vitesse) {
    if (!tank.turret) return;
    const depuis = clock - dernier;
    if (calm) { // une belle pose fixe ; on ne la quitte que pour tirer
      if (depuis < 1.3) { tank.turret.getWorldPosition(v); tank.yaw = Math.atan2(vise.x - v.x, vise.z - v.z); tank.pitch = clamp(Math.atan2(vise.y - 2.12, Math.hypot(vise.x - v.x, vise.z - v.z)), -0.12, 0.5); }
      place();
      brille(0);
      return;
    }
    const lacetAvant = lacet, tv = tangue.v, rv = roule.v, elan = (vitesse - avant) / Math.max(dt, 0.001);
    route += vitesse * dt;
    avant = vitesse;
    pousse = near(pousse, clamp(elan, -6, 6), 5, dt);
    pointe(dt, clock, vise);

    // Ce que les quatorze galets sentent de la route souleve, penche et fait rouler la caisse.
    let haut = 0, pente = 0, devers = 0;
    for (let k = 0; k < 7; k++) { const z = 2.4 - k * 0.8, g = bosse(z, 1), d = bosse(z, -1); haut += g + d; pente += (g + d) * z; devers += g - d; }
    const ralenti = Math.sin(clock * 41) * 0.0011 + Math.sin(clock * 27.3) * 0.0009; // le moteur ronronne
    for (let k = 0; k < 2; k++) {
      suit(pompe, haut / 14 * 1.3 + ralenti, dt / 2);
      suit(tangue, -pente / 36 * 1.7 - pousse * 0.012, dt / 2);
      suit(roule, devers / 14 / 1.46 * 1.5 - lacet * 0.004, dt / 2);
      suit(glisse, 0, dt / 2); suit(arme, 0, dt / 2);
    }
    pompe.x = clamp(pompe.x, -0.13, 0.12);

    // Les antennes et les des sentent les secousses de la caisse, la tourelle qui tourne et le vent.
    const vent = vitesse * 0.011 * (1 + 0.35 * Math.sin(clock * 1.7) + 0.25 * Math.sin(clock * 4.3)), ax = (roule.v - rv) * 2.6, az = (tangue.v - tv) * 2.6, tourne = lacet - lacetAvant, cy = Math.cos(tank.yaw), si = Math.sin(tank.yaw);
    antennes.forEach((a, i) => {
      const c = i ? -1.08 : 1.08;
      a.x.v += ax - tourne * (c * -si - 2.2 * cy) * 0.55; a.z.v -= az + tourne * (-c * cy + 2.2 * si) * 0.55;
      for (let k = 0; k < 2; k++) { suit(a.x, Math.sin(clock * 2.9 + i) * 0.008, dt / 2); suit(a.z, -vent, dt / 2); }
      a.x.x = clamp(a.x.x, -0.42, 0.42); a.z.x = clamp(a.z.x, -0.42, 0.42); a.temps.value = clock;
    });
    for (const d of des) {
      d.x.v += az * 1.5 + tourne * (3 * si - cy) * 0.55; d.z.v += ax * 1.5 + tourne * (3 * cy + si) * 0.55;
      for (let k = 0; k < 2; k++) { suit(d.x, vent * 1.6 + Math.sin(clock * 1.3) * 0.02, dt / 2); suit(d.z, Math.sin(clock * 1.9) * 0.03, dt / 2); }
      const loin = d.x.x * cy - d.z.x * si; // ils cognent le panier et rebondissent
      if (loin < -0.16) { d.x.v += (-0.16 - loin) * 14 * cy; d.z.v -= (-0.16 - loin) * 14 * si; }
      d.x.x = clamp(d.x.x, -0.75, 0.75); d.z.x = clamp(d.z.x, -0.75, 0.75);
    }

    // Le recul en deux temps : le tube part d'un coup, puis revient en freinant.
    const t = depuis / 0.075, r = (depuis - 0.11) / 0.62;
    place(t < 1 ? 1 - (1 - t) ** 2 : r < 0 ? 1 : r < 1 ? 1 - r * r * (3 - 2 * r) : 0);
    if (eclair.visible) { eclair.scale.setScalar(0.7 + depuis * 9); feu.opacity = Math.max(0, 1 - depuis / 0.09); eclair.visible = depuis < 0.09; }
    tank.chenilles.avance(dt, vitesse, bosse);
    souffle(dt, clock, vitesse, depuis);
    fumee.avance(dt, vitesse);
    tombe(dt, vitesse);

    brille(clamp(Math.abs(pompe.v) * 0.5, 0, 0.35));
  }

  // Echappement qui pulse, poussiere des chenilles, volutes a la bouche du canon.
  function souffle(dt, clock, vitesse, depuis) {
    const gaz = 0.55 + clamp(pousse * 0.3 + Math.max(0, tangue.v) * 0.8, 0, 0.7) + (depuis < 0.8 ? 0.4 : 0);
    if ((moteur += dt * (4.2 + gaz * 3)) > 1) {
      moteur -= 1 + rnd(0, 0.35); cote = -cote;
      tank.pots[cote > 0 ? 0 : 1].getWorldPosition(p);
      fumee.souffle(p, rnd(-0.15, 0.15), 0.5, vitesse - 2.6, rnd(0.9, 1.5), 0.13, rnd(0.6, 1.05), 0x574c41, 0.5 * gaz, 0.75);
    }
    const secousse = Math.abs(bosse(-2.5, cote) - bosse(-3.1, cote)) * 26;
    if ((poussiere += dt * vitesse * (0.85 + secousse) * (leger ? 0.6 : 1)) > 1) {
      poussiere %= 1;
      p.set((Math.random() < 0.5 ? -1.46 : 1.46) + rnd(-0.3, 0.3), 0.14, rnd(-3.4, -2.6));
      fumee.souffle(p, rnd(-0.5, 0.5) + Math.sign(p.x) * 0.5, rnd(0.3, 0.9), rnd(0.5, 2.4), rnd(1.4, 2.5), 0.24, rnd(1, 1.9), 0xd0a878, 0.3 + clamp(secousse, 0, 1) * 0.22, 0.28);
    }
    if (depuis < 1.6 && (volutes += dt * 15 * (1 - depuis / 1.7)) > 1) {
      volutes = 0;
      tank.mouth.getWorldPosition(p);
      fumee.souffle(p, dirX * rnd(0.2, 1.2) + rnd(-0.15, 0.15), 0.45, vitesse * 0.86 + dirZ * rnd(0.2, 1.2), rnd(0.8, 1.6), 0.09, rnd(0.45, 0.9), 0xe6d8c0, 0.5 * (1 - depuis / 1.7), 0.7);
    }
  }

  return { root, charge, tire, avance, occupe: () => tank.ready > 0 && kit.etat.clock < tank.ready + 1.2, tank };
}
