// Le coeur du decor 3D : le rendu, la camera, les lumieres communes et le passage d'un lieu a l'autre.
// Chaque lieu est un module qui exporte plateau(kit) et rend { root, look, shots, avance, ... }. Il arrive quand on en approche.
// La section visible choisit le lieu et le cadrage ; on ne dessine rien quand une section opaque couvre tout.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { eclat } from "./eclat.js";
import { boom, hum, son } from "./sons.js";

// La vraie progression, pour l'ecran de chargement : polices, code, modele du char en octets, premieres images.
let part0 = 0;
const progres = (part, fini = false) => { part0 = Math.max(part0, part); document.dispatchEvent(new CustomEvent("chargement", { detail: { part: part0, fini } })); };
// Les lettres peintes dans le decor ont besoin de la police du site.
progres(0.04);
await Promise.race([Promise.allSettled([document.fonts.load("700 60px 'Barlow Condensed'"), document.fonts.load("600 30px Barlow"), document.fonts.load("400 60px Shrikhand")]), new Promise(r => setTimeout(r, 1500))]);

progres(0.14);
const html = document.documentElement, calm = html.classList.contains("calme"); // choisi dans index.html
const canvas = document.querySelector("#scene"), veil = document.querySelector("#voile");
const tactile = matchMedia("(pointer: coarse)").matches;
// Petit appareil : on garde moins de lieux prets d'avance.
const ALLEGES = new Set(["josephine", "porsche", "amg", "micro", "tondeuse"]); // les modeles qui ont une version legere
const leger = tactile || navigator.deviceMemory <= 4 || !!navigator.connection?.saveData;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const near = (a, b, speed, dt) => mix(a, b, 1 - Math.exp(-speed * dt));
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const rnd = (a, b) => a + Math.random() * (b - a);
const attends = ms => new Promise(r => setTimeout(r, ms));
// Un lieu se construit par tranches de quelques millisecondes : l'image d'a cote continue de bouger. Derriere l'iris ferme, on se presse.
let tranche = 0;
const souffle = async () => { if (performance.now() - tranche > (hate ? 14 : 6)) { await attends(hate ? 0 : 20); tranche = performance.now(); } };

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default" });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer), salle = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = salle;
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 900);
const hemi = new THREE.HemisphereLight(0xffffff, 0x223322, 1);
const key = new THREE.DirectionalLight(0xffffff, 3);
key.castShadow = true;
key.shadow.mapSize.setScalar(tactile ? 1024 : 2048);
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.03;
const OMBRE = { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 70 };
Object.assign(key.shadow.camera, OMBRE);
const pop = new THREE.PointLight(0xffb45a, 0, 40, 1.6);
// Toujours presente, meme eteinte : changer le nombre de lumieres ferait saccader.
const gyro = new THREE.PointLight(0xff2a18, 0, 30, 1.4);
gyro.position.set(0, 2.9, -0.9);
scene.add(hemi, key, key.target, pop, gyro);

// ---- La trousse remise a chaque lieu ----

const flat = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...more });
const part = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = shadow;
  return m;
};
const paint = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const loader = new GLTFLoader(), modeles = new Map();
// Un modele n'est charge qu'une fois. Celui qui le modifie doit d'abord le cloner.
const modele = (nom, suivi) => {
  const lit = f => loader.loadAsync(f, e => suivi?.(e.total ? Math.min(1, e.loaded / e.total) : 1 - Math.exp(-e.loaded / 2e6)));
  // Un petit appareil prend la version legere, si elle existe.
  if (!modeles.has(nom)) modeles.set(nom, (leger && ALLEGES.has(nom) ? lit(`modeles/leger/${nom}.glb`).catch(() => lit(`modeles/${nom}.glb`)) : lit(`modeles/${nom}.glb`)).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.material.map) o.material.map.anisotropy = 8; } });
    return g;
  }).catch(e => { modeles.delete(nom); throw e; }));
  return modeles.get(nom);
};
const trouve = (racine, nom) => { let out; racine.traverse(o => { if (!out && o.name.startsWith(nom)) out = o; }); return out; };

// clock : secondes d'animation ; plan : section regardee ; stage : lieu dessine ; voulu : lieu demande ; secousse : 0 a 1 ;
// lens : cadrage lisse ; oeil et cible : camera de l'image en cours ; tall : ecran en hauteur.
const etat = { clock: 0, plan: "accueil", stage: null, voulu: null, secousse: 0, tall: false, aspect: 1, lens: { x: 0, a: 0, r: 10, h: 2, y: 1, z: 0, sx: 0, sy: 0, fov: 38 }, oeil: new THREE.Vector3(), cible: new THREE.Vector3() };
const lens = etat.lens, souris = new THREE.Vector2(0.25, 0.15), rayon = new THREE.Raycaster();
let maillage = null;
const patron = () => maillage ||= Promise.all([import("./gaston.js"), modele("gaston")]).then(([m, g]) => m.patron(g.scene)).catch(e => { maillage = null; throw e; }); // Gaston sert deux fois : au coffre, puis au casino
const kit = { souffle, renderer, scene, camera, calm, leger, tactile, etat, souris, rayon, lumieres: { hemi, key, pop, gyro }, flat, part, paint, modele, patron, trouve, ease, mix, clamp, near, turn, rnd, boom, hum, attends, partage: {}, fige: {}, eveille: () => wake(), vise: () => { rayon.setFromCamera(souris, camera); return rayon; } };

// ---- Les lieux ----

const LIEUX = { route: "./voyage.js", garage: "./vitrine.js", banque: "./banque.js", casino: "./salon.js", atelier: "./atelier.js", rive: "./rive.js", villes: "./villes.js" };
const CARTE = { accueil: "route", josephine: "route", telecharger: "route", garage: "garage", banque: "banque", gaston: "casino", "autre-rive": "rive", gens: "rive", villes: "villes", pas1: "atelier", pas2: "atelier", pas3: "atelier", pas4: "atelier" };
const plateaux = {}, enRoute = new Map(), rates = {};
const TRACK = ["x", "a", "r", "h", "y", "z", "sx", "sy", "fov"], REPOS = { x: 0, a: 0, r: 10, h: 2, y: 1, z: 0, sx: 0, sy: 0, fov: 38 };

// Le code d'un lieu, une seule fois. Un echec se reprend au passage suivant.
function charge(nom) {
  if (!enRoute.has(nom)) enRoute.set(nom, import(LIEUX[nom]).then(m => m.plateau(kit)).then(async p => {
    await souffle();
    if (lost) return null;
    for (const s in p.shots) p.shots[s] = { ...REPOS, ...p.shots[s] };
    p.root.visible = false;
    if (p.look.ciel) p.env = pmrem.fromScene(p.look.ciel(), p.look.cielFlou ?? 0.02).texture;
    scene.add(p.root);
    plateaux[nom] = p;
    wake();
    return p;
  }).catch(e => { console.warn(`Le lieu « ${nom} » n'a pas ouvert.`, e); rates[nom] = (rates[nom] || 0) + 1; setTimeout(() => { enRoute.delete(nom); prets.delete(nom); wake(); }, 3000 * rates[nom]); return null; }));
  return enRoute.get(nom);
}

function enter(nom) {
  const avant = plateaux[etat.stage], p = plateaux[nom], l = p.look;
  if (avant && avant !== p) avant.sort?.();
  etat.stage = nom;
  for (const [n, q] of Object.entries(plateaux)) q.root.visible = n === nom;
  hemi.color.set(l.hemi[0]); hemi.groundColor.set(l.hemi[1]); hemi.intensity = l.hemi[2];
  key.color.set(l.key[0]); key.intensity = l.key[1]; key.position.set(...l.key[2]);
  Object.assign(key.shadow.camera, OMBRE, l.cadreOmbre); key.shadow.camera.updateProjectionMatrix();
  key.castShadow = l.ombre !== false; // faux quand le lieu a sa propre lampe a ombres
  scene.environment = p.env ?? salle;
  scene.environmentIntensity = l.env;
  scene.fog = new THREE.Fog(...l.fog);
  scene.background = new THREE.Color(l.bg);
  renderer.toneMappingExposure = l.expo ?? 1;
  pop.userData.base = l.pop ?? 0;
  if (l.at) pop.position.set(...l.at);
  pop.color.set(l.popColor ?? 0xffb45a);
  key.target.position.z = gyro.intensity = 0;
  gyro.position.set(0, 2.9, -0.9);
  html.classList.remove("vise");
  const net = nets[nom] ?? nets.depart; if (net && net !== sharp) { sharp = net; resize(); }
  p.entre?.(etat);
  if (leger) libere(nom);
  Object.assign(lens, wanted);
}

// Un petit appareil ne garde sur la carte graphique que le lieu montre et ses voisins. Les autres reviennent tout seuls, sans rien retelecharger.
function libere(nom) {
  const ordre = [...new Set(sections.map(s => CARTE[s.dataset.plan]).filter(Boolean))], i = ordre.indexOf(nom), garde = new Set([nom, ordre[i - 1], ordre[i + 1], "route"]), tenus = new Set();
  const images = (racine, f) => racine.traverse(o => { for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture) f(v); });
  for (const [n, p] of Object.entries(plateaux)) if (garde.has(n)) images(p.root, v => tenus.add(v));
  for (const [n, p] of Object.entries(plateaux)) if (!garde.has(n)) { images(p.root, v => { if (!tenus.has(v)) v.dispose(); }); prets.delete(n); }
}
const sections = [...document.querySelectorAll("section[data-plan]")];
let wanted = { ...REPOS };
function frameFor() {
  const p = innerHeight / 2, boxes = sections.map(s => { const b = s.getBoundingClientRect(); return { s, top: b.top, end: b.bottom, mid: (b.top + b.bottom) / 2 }; });
  const now = boxes[Math.max(boxes.findIndex(b => b.top <= p && b.end > p), 0)];
  etat.plan = now.s.dataset.plan;
  etat.voulu = CARTE[etat.plan] ?? null;
  const lieu = plateaux[etat.voulu], own = lieu?.shots[etat.plan];
  if (!own) return;
  wanted = { ...own };
  const other = boxes[boxes.indexOf(now) + (p > now.mid ? 1 : -1)], nom = other?.s.dataset.plan;
  if (nom && CARTE[nom] === etat.voulu) {
    const far = (p - now.mid) / (other.mid - now.mid);
    // look.pose : la camera reste posee sur chaque etape, puis file vers la suivante.
    const t = lieu.look.pose ? ease((far - 0.24) / 0.52) : ease(far);
    for (const k of TRACK) wanted[k] = mix(own[k], lieu.shots[nom][k], t);
  }
}

// ---- Souris, doigt et clavier ----

const COMMANDES = "a,button,input,video,summary,dialog,#haut", ici = () => etat.stage === etat.voulu ? plateaux[etat.stage] : null;
const situe = e => souris.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
const libre = e => !e.target.closest?.(COMMANDES);
let tient = false;
addEventListener("pointermove", e => {
  situe(e);
  html.classList.toggle("vise", !!(libre(e) && ici()?.survol?.(e)));
  if (tient) { ici()?.glisse?.(e); wake(); }
});
addEventListener("pointerdown", e => { situe(e); if (libre(e) && ici()?.prend?.(e)) tient = true; });
for (const fin of ["pointerup", "pointercancel"]) addEventListener(fin, () => { if (tient) ici()?.lache?.(); tient = false; });
addEventListener("click", e => { situe(e); if (libre(e)) ici()?.clic?.(e); });
addEventListener("son", e => son(e.detail));
addEventListener("ville", e => { kit.partage.ville = e.detail; });
addEventListener("voiture", e => { kit.partage.voiture = e.detail; }); // choisie avant meme que le garage soit charge

// ---- Nettete ----

// La nettete baisse toute seule si la machine peine ; l'eclat des lumieres part en premier.
let sharp = 1, slow = 0, lueurs = null;
const nets = {}, plafond = {}, chutes = {}; // la nettete trouvee pour chaque lieu, et celle qu'il n'a pas tenue
let travaux = 0, aise = 0; // preparations en cours ; secondes de fluidite d'affilee
if (innerWidth >= 800 && !tactile) lueurs = eclat(renderer);
function dessine() {
  const p = plateaux[etat.stage];
  if (lueurs) lueurs.dessine(scene, camera, p.look, p.eclat?.() ?? p.look.eclat, sharp < 0.98 ? (1 - sharp) * 0.4 : 0, etat.clock);
  else renderer.render(scene, camera);
}
function allege() {
  if (!lueurs) return false;
  if (lueurs.creux) { lueurs.sansCreux(); return true; }
  lueurs.libere();
  lueurs = null;
  return true;
}
// Un peu moins net, mais toujours fluide. Quand ca va bien, la nettete remonte, sans depasser ce que le lieu n'a pas tenu.
function regle(dt) {
  if (etat.clock < 2 || etat.stage !== etat.voulu) return;
  const change = n => { nets[etat.stage] = sharp = n; slow = 16; aise = 0; resize(); }, limite = travaux ? 34 : 21;
  if (slow > limite) {
    aise = 0;
    if (!travaux) { chutes[etat.stage] = (chutes[etat.stage] || 0) + 1; plafond[etat.stage] = Math.min(plafond[etat.stage] ?? 1, sharp * 0.94); }
    if (sharp > 0.7) change(Math.max(0.66, sharp * 0.9));
    else if (slow > 26 && allege()) slow = 16;
    else if (slow > 30 && sharp > 0.55) change(sharp * 0.8);
    return;
  }
  aise = slow < 17.8 && !travaux ? aise + dt : 0;
  const haut = plafond[etat.stage] ?? 1;
  if (aise > 1.5 && sharp < haut - 0.02 && !(chutes[etat.stage] > 1)) change(Math.min(haut, sharp * (slow < 12 ? 1.3 : 1.14)));
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.5 : 1.75) * sharp);
  renderer.setSize(w, h, false);
  lueurs?.taille();
  camera.aspect = w / h;
}

// ---- Preparation : une image ou une matiere a la fois, la page ne fige jamais ----

const prets = new Map();
let hate = false; // quelqu'un attend deja devant l'iris
async function parMorceaux(racine, decor) {
  const vus = new Set(), taches = [], programmes = [];
  racine.traverse(o => {
    for (const m of [o.material].flat()) {
      if (!m) continue;
      for (const v of Object.values(m)) if (v?.isTexture && v.image && !vus.has(v)) { vus.add(v); taches.push(() => renderer.initTexture(v)); }
      const cle = m.uuid + !!o.isInstancedMesh + !!o.instanceColor + !!o.isSkinnedMesh;
      if (!vus.has(cle)) { vus.add(cle); taches.push(() => programmes.push(renderer.compileAsync(o, camera, decor))); }
    }
  });
  let debut = performance.now();
  for (const t of taches) {
    if (lost) return;
    const neuf = programmes.length; t();
    if (!hate && programmes.length > neuf) { await Promise.race([programmes[neuf], attends(500)]); debut = performance.now(); continue; } // une matiere a la fois : la carte graphique garde du temps pour l'image
    if (performance.now() - debut > (hate ? 12 : 4)) { await attends(hate ? 0 : 30); debut = performance.now(); }
  }
  await Promise.race([Promise.all(programmes), attends(8000)]);
}
// Les matieres se compilent avec les lumieres du lieu, pas avec celles qu'on regarde en ce moment.
function banc(p) {
  const b = new THREE.Scene(), grande = key.clone();
  b.environment = p.env ?? salle; b.fog = new THREE.Fog(...p.look.fog); grande.castShadow = p.look.ombre !== false;
  b.add(hemi.clone(), grande, pop.clone(), gyro.clone());
  p.root.traverse(o => { if (o.isLight) b.add(o.clone()); });
  return b;
}
function prepare(nom) {
  if (prets.has(nom)) return prets.get(nom);
  const suivi = { ok: false };
  prets.set(nom, suivi);
  travaux++;
  suivi.fin = (async () => {
    const p = await charge(nom);
    if (!p) return;
    await Promise.race([Promise.resolve(p.pret?.()).catch(() => {}), attends(6000)]);
    await parMorceaux(p.root, banc(p));
    suivi.ok = true;
  })().catch(() => { suivi.ok = !!plateaux[nom]; }).then(() => { travaux--; aise = 0; wake(); });
  return suivi;
}
const ouvrable = nom => {
  if (nom === "route") return true;
  const p = prepare(nom);
  hate = !p.ok;
  return p.ok;
};
// Quelques images d'essai pendant le chargement : la qualite est choisie avant l'ouverture, pas pendant.
function etalonne() {
  const g = renderer.getContext(), px = new Uint8Array(4), une = () => { dessine(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); };
  const temps = () => { let mieux = 99; une(); une(); for (let k = 0; k < 5; k++) { const t = performance.now(); une(); mieux = Math.min(mieux, performance.now() - t); } return mieux; }; // la meilleure image : les autres comptent encore le chargement
  enter("route");
  camera.position.set(5, 4.6, -10); camera.lookAt(0, 3, 6);
  // D'abord un peu moins de points, au besoin ; l'eclat ne part que si ca ne suffit pas.
  for (let k = 0, t; k < 3 && sharp > 0.62 && (t = temps()) > 16.5; k++) { sharp = Math.max(0.62, sharp * clamp(Math.sqrt(15 / t), 0.6, 0.94)); resize(); }
  for (let k = 0; k < 2 && lueurs && temps() > 20; k++) allege();
  nets.depart = sharp;
  if (sharp < 0.98) nets.banque = nets.garage = Math.max(0.68, sharp * 0.86); // les deux lieux les plus charges
}

// ---- Image par image ----

// Une seule image en attente. Sans focus, une interaction peut mettre à jour
// le cadrage mais ne relance jamais l'animation en continu derrière le jeu.
let frame = 0, last = null, ready = false, lost = false, dark = 1, sway = 0;
const v = new THREE.Vector3();
function wake() {
  if (ready && !lost && !frame && !document.hidden) frame = requestAnimationFrame(tick);
}
function pause() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  last = null;
  slow = 16;
  if (tient) { plateaux[etat.stage]?.lache?.(); tient = false; }
  hum(0);
}
canvas.addEventListener("webglcontextlost", () => { lost = true; pause(); }, { once: true });
document.addEventListener("visibilitychange", () => document.hidden ? pause() : wake());
addEventListener("blur", pause);
addEventListener("pagehide", pause);
addEventListener("resize", () => { if (!lost) { resize(); wake(); } });
for (const name of ["pageshow", "scroll", "focus", "pointerdown", "voiture", "gaston", "chaise", "son", "feu", "habitant", "ville"])
  addEventListener(name, () => wake(), { passive: true });
resize();

// D'un lieu a l'autre, l'image se ferme et s'ouvre en forme de larme.
function iris() {
  veil.style.opacity = dark > 0.002 ? 1 : 0;
  if (dark <= 0.002 || dark > 0.998) { veil.style.clipPath = ""; return; }
  const w = innerWidth, h = innerHeight, x = w * (etat.tall ? 0.5 : 0.5 + lens.sx), y = h * (etat.tall ? 0.34 : 0.56), r = Math.hypot(w, h) * 1.25 * (1 - dark) ** 2.6, p = (a, b) => `${(x + a * r).toFixed(1)} ${(y + b * r).toFixed(1)}`;
  veil.style.clipPath = `path(evenodd, "M0 0H${w}V${h}H0Z M${p(0, -1.9)} C${p(0.24, -1.25)} ${p(1, -0.72)} ${p(1, 0)} A${r} ${r} 0 0 1 ${p(-1, 0)} C${p(-1, -0.72)} ${p(-0.24, -1.25)} ${p(0, -1.9)}Z")`;
}

function tick(ms) {
  frame = 0;
  if (lost || document.hidden) { pause(); return; }
  const active = document.hasFocus(), animated = active && !calm;
  const elapsed = last === null ? 1000 / 60 : Math.max(0, ms - last);
  const dt = Math.min(elapsed / 1000, 0.05);
  if (animated) slow += clamp(elapsed - slow, -0.4, 0.4); // une image en retard ne compte pas, dix de suite oui
  last = ms;
  regle(dt);
  frameFor();
  if (!etat.voulu) { veil.style.opacity = 0; pause(); return; }
  // Un lieu peut demander quelques images meme en mode calme, le temps d'un tir par exemple.
  const occupe = active && etat.stage === etat.voulu && !!plateaux[etat.stage]?.occupe?.();
  if (animated || occupe) etat.clock += dt;
  if (!etat.stage || !animated) {
    if (!plateaux[etat.voulu]) { charge(etat.voulu); dark = 1; iris(); last = null; return; }
    if (etat.stage !== etat.voulu) enter(etat.voulu);
    Object.assign(lens, wanted);
    dark = 0;
  } else if (etat.voulu !== etat.stage) {
    dark = Math.min(1, dark + dt * 5);
    if (dark >= 1) { if (ouvrable(etat.voulu)) enter(etat.voulu); else { iris(); slow = 16; frame = requestAnimationFrame(tick); return; } } // l'iris reste ferme le temps qu'il faut
  } else dark = Math.max(0, dark - dt * 1.9);
  iris();

  const p = plateaux[etat.stage], l = p.look;
  // En partant, la camera reste ou elle est : le cadrage vise deja le lieu suivant.
  if (etat.voulu === etat.stage) for (const k of TRACK) lens[k] = near(lens[k], wanted[k], calm ? 60 : 7, dt);
  sway = near(sway, calm ? 0 : souris.x, 2.5, dt);
  etat.secousse = near(etat.secousse, 0, 7, dt);
  etat.aspect = camera.aspect;
  const tall = etat.tall = camera.aspect < 0.9;
  if (etat.stage !== "banque") hum(0);

  // Le lieu avance. S'il rend un film, c'est lui qui tient la camera et les lumieres.
  const film = p.avance(dt, etat) || null;
  if (film) {
    if (film.hemi !== undefined) hemi.intensity = film.hemi;
    if (film.key) key.position.set(...film.key);
    if (film.keyZ !== undefined) key.target.position.z = film.keyZ;
    if (film.popAt) { pop.position.copy(film.popAt); pop.color.copy(film.popColor); pop.userData.base = film.pop; }
    if (film.gyroAt) gyro.position.copy(film.gyroAt);
    if (film.gyroColor) { gyro.color.copy(film.gyroColor); gyro.intensity = film.gyro; }
  } else key.position.x = l.key[2][0] + lens.x;
  key.target.position.x = lens.x;

  const r = lens.r * (tall ? l.reculHaut ?? 1.55 : clamp(1.7 / camera.aspect, 1, 1.35)) * (p.facteur?.() ?? 1), a = lens.a + sway * 0.05;
  etat.oeil.set(lens.x + Math.sin(a) * r, lens.h * (tall ? 1.2 : 1), Math.cos(a) * r + lens.z * 0.3);
  etat.cible.set(lens.x, lens.y, lens.z);
  p.cadre?.(dt, etat);
  const oeil = film ? film.eye : etat.oeil, tremble = film ? (film.shake || 0) * 0.03 : etat.secousse * 0.07;
  camera.position.copy(oeil).add(v.set(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(tremble));
  if (film) camera.position.x += sway * 0.12;
  camera.lookAt(film ? film.look : etat.cible);
  camera.fov = film ? film.fov : lens.fov;
  const w = innerWidth, h = innerHeight, sx = tall ? 0 : film ? film.sx : lens.sx, sy = tall ? (film ? film.sy : l.syHaut ?? (lens.sy < -0.1 ? -0.16 : -0.19)) : film ? film.sy : lens.sy;
  camera.setViewOffset(w, h, -sx * w, -sy * h, w, h); // met aussi la focale a jour

  pop.userData.flash = near(pop.userData.flash || 0, 0, 13, dt);
  pop.intensity = (pop.userData.base || 0) + pop.userData.flash * 900;
  dessine();
  if (animated || occupe) wake();
  else last = null;
}

// ---- Chargement : la route et Josephine d'abord, le reste a l'approche ----

modele("josephine", k => progres(0.28 + k * 0.52)).catch(() => {});
const route = await charge("route");
if (!route) throw new Error("La route n'a pas ouvert.");
progres(0.28);
await route.pret?.();
progres(0.86);
if (!lost && !html.classList.contains("sans3d")) {
  if (!calm) { veil.style.cssText = "opacity:1;transition:opacity .3s"; await attends(320); veil.style.transition = ""; }
  if (!calm && !document.hidden) etalonne();
  ready = true;
  html.classList.add("pret");
  progres(1, true);
  wake();
}
// A une section et demie, un lieu commence a se preparer.
const guette = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { const nom = CARTE[e.target.dataset.plan]; if (nom && nom !== "route" && !lost) calm ? charge(nom) : prepare(nom); } }, { rootMargin: "150% 0px" });
sections.forEach(s => guette.observe(s));
// Apres l'ouverture, les autres lieux se preparent en silence, dans l'ordre de la page. Pas sur un petit appareil.
if (!calm && !leger) (async () => {
  await route.libre?.();
  for (const nom of ["banque", "garage", "casino", "atelier", "rive", "villes"]) if (!lost) await prepare(nom).fin;
})();

