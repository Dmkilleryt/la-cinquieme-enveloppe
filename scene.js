// Decor 3D du site. Cinq plateaux partagent la meme scene : la route (route.js) et ses enveloppes (enveloppe.js), le garage, la banque dans coffre.js, l'atelier dans decors.js, le casino de Gaston dans casino.js (charge a l'approche).
// La section visible choisit le plateau et le cadrage ; on ne dessine rien quand une section opaque couvre tout.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { eclat } from "./eclat.js";
import { decors, GAP } from "./decors.js";
import { coffre } from "./coffre.js";
import { decorRoute } from "./route.js";
import { chenilles } from "./chenilles.js";
import { decorGarage } from "./garage.js";
import { fabrique, rat } from "./enveloppe.js";
import { patron, gaston } from "./gaston.js";

// Les lettres peintes dans le decor ont besoin de la police du site.
await Promise.race([Promise.allSettled([document.fonts.load("700 60px 'Barlow Condensed'"), document.fonts.load("600 30px Barlow"), document.fonts.load("400 60px Shrikhand")]), new Promise(r => setTimeout(r, 1500))]);

const calm = document.documentElement.classList.contains("calme"); // choisi dans index.html
const $ = s => document.querySelector(s);
const canvas = $("#scene"), veil = $("#voile");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const near = (a, b, speed, dt) => mix(a, b, 1 - Math.exp(-speed * dt));
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const rnd = (a, b) => a + Math.random() * (b - a);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default" });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 900);
const hemi = new THREE.HemisphereLight(0xffffff, 0x223322, 1);
const key = new THREE.DirectionalLight(0xffffff, 3);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.03;
Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 70 });
const pop = new THREE.PointLight(0xffb45a, 0, 40, 1.6);
// Toujours presente, meme eteinte : changer le nombre de lumieres ferait saccader.
const gyro = new THREE.PointLight(0xff2a18, 0, 30, 1.4);
gyro.position.set(0, 2.9, -0.9);
scene.add(hemi, key, key.target, pop, gyro);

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

// ---- Plateau 1 : la route ----

const road = new THREE.Group();
const LOOP = 90;
const moving = new THREE.Group();
const paysage = decorRoute({ road, moving, paint, LOOP, calm });
road.add(moving);

// Le char : la tourelle suit la souris, un clic tire.
const tank = { root: new THREE.Group(), yaw: 0, pitch: 0, kick: 0, ready: 0 };
road.add(tank.root);
const muzzle = new THREE.Vector3(), aim = new THREE.Vector3(0, 3, 40);

// Garde pour la banque : la version a plat des enveloppes.
const envelopeArt = red => paint(256, 170, (g, w, h) => {
  g.fillStyle = red ? "#f6e8c6" : "#bd925c"; g.fillRect(0, 0, w, h);
  g.strokeStyle = red ? "#c9ad69" : "#7d5a2e"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  g.beginPath(); g.moveTo(4, 4); g.lineTo(w / 2, h * 0.6); g.lineTo(w - 4, 4); g.stroke();
  g.fillStyle = "#a3140d"; g.beginPath(); g.arc(w / 2, h * 0.56, red ? 21 : 10, 0, 7); g.fill();
  if (red) rat(g, w / 2, h * 0.565, 15, "#e0483a", null);
});
const papeterie = fabrique({ paint });
const envelopes = [[-2.6, 7.4, 22], [-4.7, 5.1, 18], [-7, 7.8, 21.5], [-8.9, 5.1, 18.5], [-12.2, 8.8, 22]].map(([x, y, z], i) => {
  const m = papeterie.enveloppe(i);
  m.position.set(x, y, z);
  Object.assign(m.userData, { home: m.position.clone(), alive: true, phase: i * 1.3 });
  m.userData.lueur(i === 4 ? 0.95 : 0.8);
  road.add(m);
  return m;
});

const BILLS = 260;
const billMat = new THREE.MeshStandardMaterial({
  side: THREE.DoubleSide, roughness: 0.8, map: paint(384, 184, (g, w, h) => {
    g.fillStyle = "#b9d3b0"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2c5c40"; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 1.5; g.strokeRect(18, 18, w - 36, h - 36);
    // Le guilloche : des rosaces fines, comme sur un vrai billet.
    g.globalAlpha = 0.42; g.lineWidth = 1; for (const [x, r] of [[78, 52], [w - 78, 52], [w / 2, 66]]) for (let k = 0; k < 18; k++) { g.beginPath(); g.ellipse(x, h / 2, r, r * 0.42, k * Math.PI / 18, 0, 7); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = "#d9e8cf"; g.beginPath(); g.ellipse(w / 2, h / 2, 46, 56, 0, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); rat(g, w / 2, h / 2 + 2, 36, "#2c5c40", "#d9e8cf");
    g.fillStyle = "#1f4a33"; g.font = "700 46px 'Barlow Condensed', Impact, sans-serif"; g.textAlign = "center"; for (const [x, y] of [[56, 58], [w - 56, 58], [56, h - 24], [w - 56, h - 24]]) g.fillText("100", x, y);
  })
});
// Un billet jamais tout a fait plat.
const billGeo = new THREE.PlaneGeometry(0.62, 0.297, 6, 1);
{ const p = billGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 8.4 + 0.6) * 0.035); billGeo.computeVertexNormals(); }
const bills = new THREE.InstancedMesh(billGeo, billMat, BILLS);
bills.frustumCulled = false;
const bill = Array.from({ length: BILLS }, () => ({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), life: 0 }));
let nextBill = 0;
road.add(bills);

const softDot = paint(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const volute = paint(128, 128, g => { for (let i = 0; i < 46; i++) { const a = i * 2.4, l = 34 * Math.sqrt(i / 46), x = 64 + Math.cos(a) * l, y = 64 + Math.sin(a) * l, c = 13 + (i * 7) % 15, k = 200 + (i * 37) % 55, r = g.createRadialGradient(x - 3, y - 4, 0, x, y, c); r.addColorStop(0, `rgba(${k},${k},${k},.36)`); r.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } });
const puffs = Array.from({ length: 46 }, () => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, transparent: true, depthWrite: false, opacity: 0 }));
  s.userData = { life: 0, span: 1, v: new THREE.Vector3(), size: 1 };
  road.add(s);
  return s;
});
let nextPuff = 0;
function puff(at, v, span, size, color, glow) {
  const s = puffs[nextPuff++ % puffs.length];
  s.position.copy(at);
  s.material.color.set(color);
  s.material.blending = glow ? THREE.AdditiveBlending : THREE.NormalBlending;
  s.material.map = glow ? softDot : volute;
  s.material.rotation = rnd(0, 6.28);
  Object.assign(s.userData, { life: span, span, size, glow });
  s.userData.v.copy(v);
}
const shells = [], v = new THREE.Vector3();
let shake = 0, score = 0;

function burst(at, many) {
  for (let i = 0; i < many; i++) {
    const b = bill[nextBill++ % BILLS];
    b.p.copy(at);
    b.v.set(rnd(-9, 9), rnd(1, 11), rnd(-11, 5));
    b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9));
    b.life = rnd(2.4, 4.5);
  }
  for (let i = 0; i < 7; i++) puff(at, new THREE.Vector3(rnd(-3, 3), rnd(-2, 3), rnd(-3, 3)), rnd(0.4, 0.9), rnd(2, 5), i < 4 ? 0xffb347 : 0xfff1cf, i < 4);
}

let audio = null, loud = false;
function boom(power = 0.5, hz = 52, long = 1.1) {
  if (!loud) return;
  audio ||= new AudioContext();
  const n = Math.floor(audio.sampleRate * long), buffer = audio.createBuffer(1, n, audio.sampleRate), d = buffer.getChannelData(0);
  let low = 0;
  for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * 0.09; d[i] = (low * 3 + Math.sin(i / audio.sampleRate * 6.28 * hz) * 0.6) * Math.exp(-i / n * 6); }
  const source = audio.createBufferSource(), gain = audio.createGain();
  gain.gain.value = power;
  source.buffer = buffer;
  source.connect(gain).connect(audio.destination);
  source.start();
}

// Le moteur de la foreuse, seulement quand le son est allume.
let motor = null, level = 0;
function hum(wish) {
  const next = loud && document.hasFocus() && !document.hidden ? Math.round(wish * 20) / 20 : 0;
  if (next === level || (!motor && !next)) return;
  level = next;
  if (!motor) {
    audio ||= new AudioContext();
    const low = audio.createBiquadFilter();
    low.frequency.value = 850;
    motor = audio.createGain();
    motor.gain.value = 0;
    for (const hz of [74, 111.5, 223]) { const o = audio.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz; o.connect(low); o.start(); }
    low.connect(motor).connect(audio.destination);
  }
  motor.gain.setTargetAtTime(level * 0.08, audio.currentTime, 0.08);
}

function fire(target) {
  if (!tank.gun || clock < tank.ready) return;
  tank.ready = clock + 0.55;
  wake();
  tank.kick = 1;
  shake = calm ? 0 : 1;
  boom();
  tank.mouth.getWorldPosition(muzzle);
  const goal = target ? target.position.clone() : aim.clone(), way = goal.clone().sub(muzzle);
  const far = way.length();
  way.normalize();
  pop.position.copy(muzzle);
  pop.userData.flash = 1;
  for (let i = 0; i < 6; i++) puff(muzzle, way.clone().multiplyScalar(rnd(2, 9)).add(new THREE.Vector3(rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1))), rnd(0.25, 0.9), rnd(1, 2.6), i < 3 ? 0xffa53a : 0xe9ddc4, i < 3);
  const ball = part(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), 0, 0, 0, false);
  ball.position.copy(muzzle);
  road.add(ball);
  shells.push({ ball, way, left: Math.min(far, 120), target });
}

// Les morceaux de papier de l'enveloppe eclatee.
const BOUTS = 90, bouts = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 4), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), BOUTS);
const bout = Array.from({ length: BOUTS }, () => ({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 0, life: 0 }));
let nextBout = 0;
bouts.frustumCulled = false;
{ const c = new THREE.Color(0xffffff); bout.forEach((b, i) => bouts.setColorAt(i, c)); }
road.add(bouts);
function confettis(at, mienne) {
  const c = new THREE.Color();
  for (let i = 0; i < 30; i++) {
    const k = nextBout++ % BOUTS, b = bout[k];
    b.p.copy(at).add(v.set(rnd(-1.2, 1.2), rnd(-0.8, 0.8), 0)); b.v.set(rnd(-8, 8), rnd(-1, 9), rnd(-9, 4)); b.w.set(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)); b.s = rnd(0.5, 1.5); b.life = rnd(1.6, 3.2);
    bouts.setColorAt(k, c.set(i % 7 === 0 ? 0x9c1f14 : mienne ? 0xf6e8c6 : 0xbd925c));
  }
  bouts.instanceColor.needsUpdate = true;
}

function hit(envelope) {
  if (!envelope.userData.alive) return;
  envelope.userData.alive = envelope.visible = false;
  burst(envelope.position, 46);
  confettis(envelope.position, envelopes.indexOf(envelope) === 4);
  score++;
  document.dispatchEvent(new CustomEvent("enveloppe", { detail: score }));
  if (score === envelopes.length) {
    for (let i = 0; i < 3; i++) setTimeout(() => burst(new THREE.Vector3(rnd(-6, 5), rnd(6, 9), 20), 50), i * 260);
    setTimeout(() => { score = 0; envelopes.forEach(e => { e.userData.alive = e.visible = true; e.scale.setScalar(calm ? 1 : 0.01); }); wake(); document.dispatchEvent(new CustomEvent("enveloppe", { detail: 0 })); }, 7000);
  }
}

// ---- Plateau 2 : le garage Cle d'or ----

const garage = new THREE.Group();
const cars = [
  { file: "porsche", long: 4.6 }, { file: "amg", long: 4.75 }, { file: "micro", long: 2.7 }, { file: "tondeuse", long: 2.4 }
].map(c => ({ ...c, root: new THREE.Group(), wheels: [], state: "out", x: 17, yaw: -Math.PI / 2, v: 0 }));
let car = 0, drag = null, spin = 0.35;
const atelierSacha = decorGarage({ paint, calm });
garage.add(atelierSacha.root);
cars.forEach(c => { c.root.visible = false; garage.add(c.root); });
function show(i) {
  if (calm || !document.hasFocus()) {
    cars[car].root.visible = false;
    cars[car].state = "out";
    spin = 0;
  } else if (cars[car].state !== "out") cars[car].state = "leaving";
  car = i;
  const c = cars[i];
  c.state = "coming"; c.x = calm || !document.hasFocus() ? 0 : 17; c.yaw = -Math.PI / 2; c.root.visible = true;
}
addEventListener("voiture", e => show(e.detail));

// ---- Plateau 3 : Gaston au casino ----

// Le module et le modele de Gaston arrivent seulement quand on approche de sa section.
const casino = new THREE.Group();
let salon = null;

const plus = decors({ part, flat, paint, ease, calm, boom });
const bank = coffre({ part, flat, paint, ease, rnd, calm, billMat, envelopeArt, boom, hum });
// Dans le sac du coffre, on retrouve les memes cinq enveloppes que sur la route.
envelopes.forEach((m, i) => {
  const g = bank.root.getObjectByName(i === 4 ? "enveloppeCoffre" : "enveloppePolice" + (i + 1)), garde = m.userData;
  if (!g) return;
  m.userData = {}; const c = m.clone(); m.userData = garde;
  const mate = x => { const n = x.clone(); if (n.emissiveIntensity) n.emissiveIntensity = 0.12; return n; };
  c.traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(mate) : mate(o.material); o.castShadow = false; } });
  c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(0.3); g.clear(); g.add(c);
});

// ---- Cadrages ----
// x : position du sujet, a : angle autour, r : distance, h : hauteur, y : hauteur visee, sx/sy : place a l'ecran.

const D = Math.PI / 180;
const stages = { route: road, garage, casino, banque: bank.root, atelier: plus.atelier };
const shots = {
  accueil: { stage: "route", a: 158 * D, r: 13.6, h: 4.4, y: 3.1, z: 3.2, sx: 0.16, sy: 0.03 },
  josephine: { stage: "route", a: 322 * D, r: 14.8, h: 2.5, y: 1.8, z: 0, sx: -0.26, sy: 0.02 },
  garage: { stage: "garage", a: 8 * D, r: 8.6, h: 2.3, y: 0.85, z: 0, sx: 0.19, sy: 0.05 },
  gaston: { stage: "casino", a: -14 * D, r: 4.1, h: 1.95, y: 1.42, z: 0.1, sx: -0.25, sy: 0.05 },
  telecharger: { stage: "route", a: 364 * D, r: 17.5, h: 2.1, y: 1.75, z: 0, sx: 0, sy: -0.27 },
  banque: { stage: "banque", a: -15 * D, r: 16, h: 3.1, y: 3.1, z: 0, sx: 0.17, sy: -0.02 },
  pas1: { stage: "atelier", a: -9 * D, r: 12.8, h: 3.3, y: 1.75, z: 0, sx: 0.22, sy: 0.03 },
  pas2: { stage: "atelier", x: GAP, a: 11 * D, r: 12.2, h: 3.1, y: 1.95, z: 0, sx: -0.22, sy: 0.03 },
  pas3: { stage: "atelier", x: GAP * 2, a: -6 * D, r: 13.4, h: 3.5, y: 1.95, z: 0, sx: 0.2, sy: 0.03 },
  pas4: { stage: "atelier", x: GAP * 3, a: 9 * D, r: 16.4, h: 3, y: 2.2, z: 0, sx: -0.27, sy: 0.03 }
};
const TRACK = ["x", "a", "r", "h", "y", "z", "sx", "sy"];
for (const s of Object.values(shots)) s.x ||= 0;
Object.values(stages).forEach(g => { g.visible = false; scene.add(g); });
let stage = null, wantedStage = null, dark = 1;
const lens = { x: 0, a: 0, r: 10, h: 2, y: 1, z: 0, sx: 0, sy: 0 };
const looks = {
  route: { hemi: [0xffd9ae, 0x35543c, 1.25], key: [0xffb164, 4.6, [-10, 13, 20]], env: 0.42, fog: [0xd58c58, 50, 330], pop: 0, bg: 0x123 },
  garage: { hemi: [0xfff1d6, 0x16362a, 0.7], key: [0xfff0d2, 3.4, [5, 13, 8]], env: 0.75, fog: [0x10291f, 14, 42], pop: 26, at: [-5, 5, 4], bg: 0x10291f },
  casino: { hemi: [0xffd7a6, 0x3a140e, 0.62], key: [0xffe2bd, 1.15, [-1.6, 4.4, 5]], env: 0.4, fog: [0x140a08, 9, 24], pop: 0, bg: 0x140a08 },
  banque: { hemi: [0xfff0cf, 0x16362a, 0.5], key: [0xffe6bd, 2.4, [-5, 9, 10]], env: 0.5, fog: [0x0d2219, 17, 46], pop: 6, at: [0, 3, -1.4], bg: 0x0d2219 },
  atelier: { hemi: [0xfff1d6, 0x1c4635, 0.5], key: [0xffe3b0, 2.3, [-5, 13, 9]], env: 0.32, fog: [0x0e261c, 20, 52], pop: 16, at: [3, 6, 5], bg: 0x0e261c }
};
function enter(name) {
  stage = name;
  for (const [n, g] of Object.entries(stages)) g.visible = n === name;
  const l = looks[name];
  hemi.color.set(l.hemi[0]); hemi.groundColor.set(l.hemi[1]); hemi.intensity = l.hemi[2];
  key.color.set(l.key[0]); key.intensity = l.key[1]; key.position.set(...l.key[2]);
  scene.environmentIntensity = l.env;
  scene.fog = new THREE.Fog(...l.fog);
  scene.background = new THREE.Color(l.bg);
  pop.userData.base = l.pop;
  if (l.at) pop.position.set(...l.at);
  pop.color.set(0xffb45a);
  key.target.position.z = gyro.intensity = 0;
  key.castShadow = name !== "casino"; // au casino, c'est la lampe de la table qui fait les ombres
  gyro.position.set(0, 2.9, -0.9);
  if (name === "banque") heist = window.banque.lis();
  const net = nets[name] ?? nets.depart; if (net && net !== sharp) { sharp = net; resize(); }
  if (name === "garage" && cars[car].state === "out") show(car);
  Object.assign(lens, wanted);
}

const sections = [...document.querySelectorAll("section[data-plan]")];
let wanted = { ...shots.accueil }, plan = "accueil";
function frameFor() {
  const p = innerHeight / 2, boxes = sections.map(s => { const b = s.getBoundingClientRect(); return { s, top: b.top, end: b.bottom, mid: (b.top + b.bottom) / 2 }; });
  const i = boxes.findIndex(b => b.top <= p && b.end > p);
  const now = boxes[Math.max(i, 0)], own = shots[now.s.dataset.plan];
  plan = now.s.dataset.plan;
  if (!own) { wantedStage = null; return; }
  wantedStage = own.stage;
  wanted = { ...own };
  const other = boxes[boxes.indexOf(now) + (p > now.mid ? 1 : -1)], shot = other && shots[other.s.dataset.plan];
  if (shot?.stage === own.stage) {
    const far = (p - now.mid) / (other.mid - now.mid);
    // Dans l'atelier la camera reste posee sur chaque etape, puis file vers la suivante.
    const t = own.stage === "atelier" ? ease((far - 0.24) / 0.52) : ease(far);
    for (const k of TRACK) wanted[k] = mix(own[k], shot[k], t);
  }
}

// ---- Souris et clavier ----

const mouse = new THREE.Vector2(0.25, 0.15), ray = new THREE.Raycaster();
addEventListener("pointermove", e => {
  mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  viseChaise(e);
  if (drag !== null) { spin = (e.clientX - drag) * 0.012; cars[car].yaw += spin; drag = e.clientX; wake(); }
});
addEventListener("pointerdown", e => { if (stage === "garage" && plan === "garage" && !e.target.closest("a,button")) drag = e.clientX; });
for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => drag = null);
// Au casino, la chaise de Gaston se touche. index.html choisit ce qu'il en dit.
function viseChaise(e) {
  const oui = stage === "casino" && wantedStage === "casino" && !!salon && !e.target.closest?.("a,button,#haut") && (ray.setFromCamera(mouse, camera), salon.visee(ray.ray));
  document.documentElement.classList.toggle("vise", oui);
  return oui;
}
addEventListener("click", e => { mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (viseChaise(e)) document.dispatchEvent(new CustomEvent("chaise-touchee")); });
addEventListener("click", e => {
  if (stage !== "route" || wantedStage !== "route" || e.target.closest("a,button,input,video,summary")) return;
  mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  ray.setFromCamera(mouse, camera);
  const target = ray.intersectObjects(envelopes.filter(m => m.userData.alive))[0];
  aim.copy(target ? target.point : ray.ray.at(plan === "accueil" ? 45 : 8, new THREE.Vector3()));
  let pli = target?.object;
  while (pli && !envelopes.includes(pli)) pli = pli.parent;
  fire(pli);
});
addEventListener("feu", () => { const e = plan === "accueil" && envelopes.find(m => m.userData.alive); fire(e || undefined); });
addEventListener("son", e => { loud = e.detail; });

// ---- Image par image ----

// La cinematique d'ouverture : le cachet de cire en gros plan, l'enveloppe s'ouvre, puis la camera recule par-dessus le char.
// film3 est son temps, en secondes. Un clic ou un defilement la termine tout de suite.
const DUREE = 6.6;
let film3 = calm ? DUREE : 0, presse = false, jaillit = false;
const rail = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, () => new THREE.Vector3()), false, "centripetal"), vise = new THREE.Vector3(), cible = new THREE.Vector3();
for (const n of ["pointerdown", "keydown", "wheel", "touchmove"]) addEventListener(n, () => { if (film3 > 0.4) presse = true; }, { passive: true });
let clock = 0, travelled = 0, sway = 0, dust = 0, heist = 0;
const dummy = new THREE.Object3D(), eye = new THREE.Vector3();

function driveRoad(dt) {
  const speed = calm ? 0 : 6.5;
  travelled = (travelled + speed * dt) % LOOP;
  moving.position.z = -travelled;
  paysage.avance(dt, clock, travelled);
  if (tank.turret) {
    ray.setFromCamera(mouse, camera);
    if (plan === "accueil") ray.ray.at(45, aim); else ray.ray.at(6, aim);
    tank.turret.getWorldPosition(v);
    const yaw = Math.atan2(aim.x - v.x, aim.z - v.z), up = Math.atan2(aim.y - 2.1, Math.hypot(aim.x - v.x, aim.z - v.z));
    tank.yaw += turn(tank.yaw, yaw) * (1 - Math.exp(-5 * dt));
    tank.pitch = near(tank.pitch, clamp(up, -0.12, 0.5), 6, dt);
    tank.turret.rotation.y = tank.yaw;
    tank.gun.rotation.x = -tank.pitch;
    tank.kick = near(tank.kick, 0, 6, dt);
    tank.gun.position.copy(tank.rest).add(v.set(0, tank.pitch, 1).normalize().multiplyScalar(-tank.kick * 0.5));
    if (!calm) {
      tank.root.position.y = Math.sin(clock * 21) * 0.008 + Math.sin(clock * 2.1) * 0.015;
      tank.root.rotation.x = Math.sin(clock * 1.7) * 0.006 - tank.kick * 0.03 * Math.cos(tank.yaw);
      tank.root.rotation.z = Math.sin(clock * 1.3) * 0.005 + tank.kick * 0.03 * Math.sin(tank.yaw);
      if ((dust += dt) > 0.11) { dust = 0; puff(v.set(Math.random() < 0.5 ? -1.4 : 1.4, 0.25, -3.9), new THREE.Vector3(rnd(-0.6, 0.6), rnd(0.4, 1), -4), 1.5, 1.5, 0xc9a87c); }
    }
  }
  tank.chenilles?.avance(dt, speed);
  for (const m of envelopes) {
    const u = m.userData, s = clock * 1.05 + u.phase, pose = m === envelopes[4] ? mix(0.18, 1, ease((film3 - 2.6) / 2.4)) : 1;
    m.position.set(u.home.x, u.home.y + (calm ? 0 : Math.sin(s) * 0.4 * pose), u.home.z);
    m.rotation.set(Math.sin(s * 0.7) * 0.13 * pose, Math.PI + Math.sin(s * 0.6) * 0.42 * pose, Math.sin(s * 0.9) * 0.1 * pose);
    m.scale.setScalar(near(m.scale.x, 1, 4, dt));
  }
  for (let i = shells.length; i--;) {
    const s = shells[i], step = Math.min(120 * dt, s.left);
    s.ball.position.addScaledVector(s.way, step);
    s.left -= step;
    if (s.left <= 0) {
      if (s.target) hit(s.target); else if (plan === "accueil") burst(s.ball.position, 5);
      road.remove(s.ball); s.ball.geometry.dispose(); s.ball.material.dispose();
      shells.splice(i, 1);
    }
  }
  bill.forEach((b, i) => {
    if (b.life > 0) {
      b.life -= dt;
      b.v.multiplyScalar(1 - 1.3 * dt); b.v.y -= 5 * dt;
      b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt);
      if (b.p.y < 0.05) { b.p.y = 0.05; b.v.set(0, 0, -speed); b.w.set(0, 0, 0); b.r.set(-Math.PI / 2, 0, b.r.z); }
      if (b.life <= 0) b.p.y = -50;
    }
    dummy.position.copy(b.p); dummy.rotation.set(b.r.x, b.r.y, b.r.z); dummy.scale.setScalar(1); dummy.updateMatrix();
    bills.setMatrixAt(i, dummy.matrix);
  });
  bills.instanceMatrix.needsUpdate = true;
  bout.forEach((b, i) => {
    if (b.life > 0) { b.life -= dt; b.v.multiplyScalar(1 - 1.9 * dt); b.v.y -= 6 * dt; b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt); if (b.p.y < 0.04) { b.p.y = 0.04; b.v.set(0, 0, -speed); b.w.set(0, 0, 0); b.r.set(-Math.PI / 2, 0, b.r.z); } if (b.life <= 0) b.p.y = -50; }
    dummy.position.copy(b.p); dummy.rotation.set(b.r.x, b.r.y, b.r.z); dummy.scale.setScalar(b.s * Math.min(1, Math.max(0, b.life * 2))); dummy.updateMatrix(); bouts.setMatrixAt(i, dummy.matrix);
  });
  bouts.instanceMatrix.needsUpdate = true;
  for (const s of puffs) {
    const u = s.userData;
    if (u.life <= 0) { s.visible = false; continue; }
    s.visible = true;
    u.life -= dt;
    const t = 1 - Math.max(u.life, 0) / u.span;
    s.position.addScaledVector(u.v, dt);
    s.scale.setScalar(u.size * (0.4 + t * 1.3));
    s.material.opacity = (1 - t) * (u.glow ? 0.9 : 0.34);
  }
}

function driveGarage(dt) {
  atelierSacha.anime(clock, cars[car].yaw);
  cars.forEach((c, i) => {
    if (c.state === "out") return;
    const before = c.x;
    if (c.state === "coming") {
      c.x = near(c.x, 0, 3.4, dt);
      if (c.x < 0.02) { c.x = 0; c.state = "here"; spin = calm ? 0 : 0.006; }
    } else if (c.state === "leaving") {
      c.v += 38 * dt;
      c.yaw += turn(c.yaw, -Math.PI / 2) * (1 - Math.exp(-9 * dt));
      c.x -= c.v * dt;
      if (c.x < -19) { c.state = "out"; c.v = 0; c.root.visible = false; }
    } else if (drag === null && !calm) {
      spin = near(spin, calm ? 0 : 0.35 * dt, 2.5, dt);
      c.yaw += spin;
    }
    c.root.position.x = c.x;
    c.root.rotation.y = c.yaw;
    for (const w of c.wheels) w.rotation.x += Math.abs(c.x - before) / 0.34;
  });
}

// La nettete baisse toute seule si la machine peine ; l'eclat des lumieres part en premier.
let sharp = 1, slow = 0, lueurs = null;
const nets = {}; // la nettete trouvee pour chaque plateau
// Pour chaque plateau : la force de l'eclat, a partir de quelle clarte, et l'ombre des bords.
const ECLAT = { route: [0.5, 0.86, 0.3], garage: [0.75, 0.74, 0.4], casino: [0.5, 0.8, 0.25], banque: [0.6, 0.78, 0.35], atelier: [0.6, 0.78, 0.35] };
if (!calm && innerWidth >= 800 && !matchMedia("(pointer: coarse)").matches) lueurs = eclat(renderer);
function dessine() {
  renderer.render(scene, camera);
  const [force, seuil, bord] = ECLAT[stage];
  lueurs?.applique(stage === "route" && film3 < DUREE ? mix(0.22, force, ease((film3 - 3.2) / 2.4)) : force, seuil, bord);
}
function allege() {
  if (!lueurs) return false;
  lueurs.libere();
  lueurs = null;
  return true;
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.5 : 1.75) * sharp);
  renderer.setSize(w, h, false);
  lueurs?.taille();
  camera.aspect = w / h;
}
// Chaque plateau se prepare par petits morceaux, une image ou une matiere a la fois : la page ne fige jamais.
const prets = new Map(), attends = ms => new Promise(r => setTimeout(r, ms));
let hate = false; // quelqu'un attend deja devant l'iris
async function parMorceaux(racine, decor = scene) {
  const vus = new Set(), taches = [], programmes = [];
  racine.traverse(o => {
    for (const m of [o.material].flat()) {
      if (!m) continue;
      for (const v of Object.values(m)) if (v?.isTexture && v.image && !vus.has(v)) { vus.add(v); taches.push(() => renderer.initTexture(v)); }
      const cle = m.uuid + !!o.isInstancedMesh + !!o.instanceColor;
      if (!vus.has(cle)) { vus.add(cle); taches.push(() => programmes.push(renderer.compileAsync(o, camera, decor))); }
    }
  });
  let debut = performance.now();
  for (const t of taches) {
    if (lost) return;
    t();
    if (performance.now() - debut > (hate ? 12 : 4)) { await attends(hate ? 0 : 30); debut = performance.now(); }
  }
  await Promise.race([Promise.all(programmes), attends(8000)]);
}
function prepare(nom) {
  if (prets.has(nom)) return prets.get(nom);
  const suivi = { ok: false };
  prets.set(nom, suivi);
  suivi.fin = (async () => {
    await Promise.race([nom === "banque" ? invite() : Promise.allSettled(later), attends(5000)]);
    await parMorceaux(stages[nom]);
  })().catch(() => {}).then(() => { suivi.ok = true; });
  return suivi;
}
const ouvrable = nom => {
  if (calm || nom === "route" || nom === "casino") return true;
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
  if (lueurs && temps() > 20) allege();
  nets.depart = sharp;
  if (sharp < 0.98) nets.banque = nets.garage = Math.max(0.68, sharp * 0.86); // les deux plateaux les plus charges
}
// Une seule image en attente. Sans focus, une interaction peut mettre à jour
// le cadrage mais ne relance jamais l'animation en continu derrière le jeu.
let frame = 0, last = null, ready = false, lost = false;
function wake() {
  if (ready && !lost && !frame && !document.hidden) frame = requestAnimationFrame(tick);
}
function pause() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  last = null;
  slow = 16;
  drag = null;
  hum(0);
}
canvas.addEventListener("webglcontextlost", () => { lost = true; pause(); }, { once: true });
document.addEventListener("visibilitychange", () => document.hidden ? pause() : wake());
addEventListener("blur", pause);
addEventListener("pagehide", pause);
addEventListener("resize", () => { if (!lost) { resize(); wake(); } });
for (const name of ["pageshow", "scroll", "focus", "pointerdown", "voiture", "gaston", "chaise", "son"])
  addEventListener(name, wake, { passive: true });
resize();

function tick(ms) {
  frame = 0;
  if (lost || document.hidden) { pause(); return; }
  const active = document.hasFocus();
  const animated = active && !calm;
  const elapsed = last === null ? 1000 / 60 : Math.max(0, ms - last);
  const dt = Math.min(elapsed / 1000, 0.05);
  if (animated) slow = mix(slow, Math.min(elapsed, 70), 0.04);
  last = ms;
  if (slow > 21 && sharp > 0.7 && clock > 2) { nets[stage] = sharp = Math.max(0.66, sharp * 0.92); slow = 16; resize(); } // un peu moins net, mais toujours fluide
  else if (slow > 26 && clock > 2 && allege()) slow = 16;
  else if (slow > 30 && sharp > 0.55 && clock > 2) { nets[stage] = sharp *= 0.8; slow = 16; resize(); }
  frameFor();
  if (!wantedStage) { veil.style.opacity = 0; pause(); return; }
  const shot = active && stage === "route" && (shells.length || (tank.ready > 0 && clock < tank.ready + 1.2));
  if (animated || shot) clock += dt;
  if (!stage || !animated) {
    if (stage !== wantedStage) enter(wantedStage);
    Object.assign(lens, wanted);
    dark = stage === "casino" && !salon ? 1 : 0;
  }
  else if (wantedStage !== stage) {
    dark = calm ? 1 : Math.min(1, dark + dt * 5);
    if (dark >= 1) { if (ouvrable(wantedStage)) enter(wantedStage); else { slow = 16; frame = requestAnimationFrame(tick); return; } } // l'iris reste ferme le temps qu'il faut
  } else if (stage === "casino" ? salon : tank.turret) dark = Math.max(0, dark - dt * 3);
  // Passage d'un plateau a l'autre : un iris qui se ferme, comme au cinema.
  const hole = (1 - dark) * 78;
  veil.style.opacity = dark > 0.002 ? 1 : 0;
  veil.style.background = dark > 0.998 ? "#091c15" : `radial-gradient(circle at ${50 + lens.sx * 100}% 45%, #091c1500 ${hole}vmax, #091c15 ${hole + 0.4}vmax)`;
  if (!stage) return;

  for (const k of Object.keys(lens)) lens[k] = near(lens[k], wanted[k], calm ? 60 : 7, dt);
  sway = near(sway, calm ? 0 : mouse.x, 2.5, dt);
  shake = near(shake, 0, 7, dt);
  const tall = camera.aspect < 0.9;
  let film = null;
  if (stage !== "banque") hum(0);
  if (stage === "route") driveRoad(dt); else if (stage === "garage") driveGarage(dt);
  else if (stage === "casino") {
    film = salon?.drive(dt, tall, camera.aspect);
    if (film) {
      pop.position.copy(film.popAt); pop.color.copy(film.popColor); pop.userData.base = film.pop;
      gyro.position.copy(film.gyroAt); gyro.color.copy(film.gyroColor); gyro.intensity = film.gyro;
    }
  }
  else if (stage === "banque") {
    heist = near(heist, window.banque.lis(), calm ? 60 : 6, dt);
    window.banque.montre(heist);
    film = bank.drive(dt, clock, heist, tall, camera.aspect);
    hemi.intensity = film.hemi;
    key.position.set(...film.key);
    key.target.position.z = film.keyZ;
    pop.position.copy(film.popAt); pop.color.copy(film.popColor); pop.userData.base = film.pop;
    gyro.intensity = film.gyro; gyro.color.copy(film.gyroColor);
  }
  else {
    plus.driveAtelier(dt, clock, ["pas1", "pas2", "pas3", "pas4"].indexOf(plan));
    pop.position.x = lens.x + 3;
  }
  if (!film) key.position.x = looks[stage].key[2][0] + lens.x;
  key.target.position.x = lens.x;

  let r = lens.r * (tall ? ({ garage: 2, atelier: 1.72 }[stage] || 1.55) : clamp(1.7 / camera.aspect, 1, 1.35));
  if (stage === "garage") r *= mix(0.62, 1, clamp((cars[car].long - 2.4) / 2.3, 0, 1));
  if (stage !== "route" || scrollY > innerHeight * 0.4) film3 = DUREE;
  else if (film3 < DUREE) film3 = Math.min(DUREE, film3 + dt * (presse ? 4.5 : 1));
  const a = lens.a + sway * 0.05;
  eye.set(lens.x + Math.sin(a) * r, lens.h * (tall ? 1.2 : 1), Math.cos(a) * r + lens.z * 0.3);
  cible.set(lens.x, lens.y, lens.z);
  const plan5 = film3 < DUREE;
  if (plan5) {
    const e = envelopes[4], p = rail.points, h = e.position, loin = tall ? 1.75 : 1;
    p[0].set(h.x + 0.62 * loin, h.y - 0.05, h.z - 1.7 * loin); p[1].set(h.x + 1.5 * loin, h.y + 0.5, h.z - 6 * loin);
    p[2].set(-6.4, 8.6, 8); p[3].set(-1.2, 8.5, -2); p[4].set(3.4, 6.2, -9.6); p[5].copy(eye);
    // Le cachet de tout pres, un pas en arriere pour voir le rabat s'ouvrir, puis un long recul qui se pose.
    const k = film3 < 2.9 ? 0.2 * ease((film3 - 0.5) / 1.7) : 0.2 + 0.8 * ease((film3 - 2.9) / (DUREE - 2.9));
    rail.getPoint(k, eye);
    vise.set(h.x, h.y + mix(-0.14, 0.42, ease((film3 - 0.5) / 1.7)), h.z);
    cible.lerpVectors(vise, cible, ease((film3 - 3) / (DUREE - 3.2)));
    e.userData.ouvre(ease((film3 - 1.75) / 0.75) * (1 - ease((film3 - 4.7) / 1.1)));
    if (!jaillit && film3 > 2.15) { jaillit = true; if (e.userData.alive) burst(v.set(h.x, h.y + 0.7, h.z - 0.4).clone(), 70); }
    pop.position.set(h.x + 0.9, h.y + 1.1, h.z - 2.3); pop.userData.base = 1.1 * (1 - ease((film3 - 2.8) / 1.2));
    e.userData.lueur(mix(0.3, 0.95, ease((film3 - 4.4) / 1.6)));
  } else if (stage === "route" && pop.userData.base) { pop.userData.base = 0; envelopes[4].userData.ouvre(0); }
  camera.position.copy(eye).add(v.set(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(shake * 0.07));
  camera.lookAt(cible);
  if (film) {
    camera.position.copy(film.eye).add(v.set(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(film.shake * 0.03));
    camera.position.x += sway * 0.12;
    camera.lookAt(film.look);
  }
  camera.fov = film ? film.fov : 38;
  const w = innerWidth, h = innerHeight, sx = tall ? 0 : film ? film.sx : lens.sx, sy = tall ? (film ? film.sy : stage === "casino" || stage === "atelier" ? -0.25 : lens.sy < -0.1 ? -0.16 : -0.19) : lens.sy;
  camera.setViewOffset(w, h, -sx * w, -sy * h, w, h); // met aussi la focale a jour

  pop.userData.flash = near(pop.userData.flash || 0, 0, 13, dt);
  pop.intensity = (pop.userData.base || 0) + pop.userData.flash * 900;
  dessine();
  if (animated || shot) wake();
  else last = null;
}

// ---- Chargement : le char d'abord, le reste ensuite ----

const loader = new GLTFLoader();
const load = name => loader.loadAsync(`modeles/${name}.glb`).then(g => {
  g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.material.map) o.material.map.anisotropy = 8; } });
  return g;
});
const find = (root, name) => { let out; root.traverse(o => { if (!out && o.name.startsWith(name)) out = o; }); return out; };

// Sous la tourelle, le modele est ferme par un eventail de triangles sans texture. On le met a part, bien plat, et on le peint en camouflage.
function repeint(coque) {
  const g = coque.geometry, p = g.attributes.position, ix = g.index.array, cle = i => `${Math.round(p.getX(i) * 400)},${Math.round(p.getY(i) * 400)},${Math.round(p.getZ(i) * 400)}`, nb = new Map();
  for (const i of ix) nb.set(cle(i), (nb.get(cle(i)) || 0) + 1);
  const centre = [...nb].reduce((a, b) => b[1] > a[1] ? b : a);
  if (centre[1] < 24) return;
  const garde = [], pos = [], uv = [], haut = [];
  for (let k = 0; k < ix.length; k += 3) {
    const t = [ix[k], ix[k + 1], ix[k + 2]];
    if (!t.some(i => cle(i) === centre[0])) { garde.push(...t); continue; }
    for (const i of t) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); uv.push(p.getX(i) / 4 + 0.5, p.getZ(i) / 4 + 0.5); haut.push(0, 1, 0); }
  }
  g.setIndex(garde);
  const pont = new THREE.BufferGeometry();
  pont.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); pont.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); pont.setAttribute("normal", new THREE.Float32BufferAttribute(haut, 3));
  const camo = paint(512, 512, (c, w) => {
    c.fillStyle = "#4b5039"; c.fillRect(0, 0, w, w);
    for (let k = 0; k < 16; k++) { c.fillStyle = ["#57442f", "#24251f", "#3a4430"][k % 3]; c.beginPath(); const x = rnd(0, w), y = rnd(0, w), r = rnd(34, 84); for (let a = 0; a < 12; a++) c.lineTo(x + Math.cos(a / 12 * 6.283) * r * rnd(0.65, 1.3), y + Math.sin(a / 12 * 6.283) * r * rnd(0.5, 1)); c.fill(); }
    // Les grilles du moteur, a l'arriere.
    for (const x of [150, 268]) { c.fillStyle = "#15160f"; c.fillRect(x, 44, 98, 92); for (let y = 50; y < 132; y += 11) { c.fillStyle = "#5a5f46"; c.fillRect(x + 5, y, 88, 5); } c.strokeStyle = "#2a2c20"; c.lineWidth = 5; c.strokeRect(x, 44, 98, 92); }
    for (let k = 0; k < 2600; k++) { c.fillStyle = k % 2 ? "#00000022" : "#c9bd9a18"; c.fillRect(rnd(0, w), rnd(0, w), rnd(1, 4), rnd(1, 3)); }
  });
  camo.wrapS = camo.wrapT = THREE.RepeatWrapping; camo.flipY = false;
  const m = new THREE.Mesh(pont, new THREE.MeshStandardMaterial({ map: camo, roughness: 0.85, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  coque.add(m);
}
// Des lambeaux du chassis etaient restes colles sous la tourelle et depassaient quand elle tourne. Un anneau sombre les remplace.
function nettoie(tourelle) {
  const g = tourelle.geometry, p = g.attributes.position, ix = g.index.array, garde = [];
  for (let k = 0; k < ix.length; k += 3) {
    const t = [ix[k], ix[k + 1], ix[k + 2]], haut = Math.max(...t.map(i => p.getY(i))), z = (p.getZ(t[0]) + p.getZ(t[1]) + p.getZ(t[2])) / 3, x = Math.abs(p.getX(t[0]) + p.getX(t[1]) + p.getX(t[2])) / 3;
    const bouchon = t.some(i => Math.abs(p.getY(i) - 0.03) < 0.02 && Math.hypot(p.getX(i) - 0.1, p.getZ(i) - 0.53) < 0.03);
    if (!bouchon && !(haut < 0.31 && (z < -0.9 || x > 1.42))) garde.push(...t);
  }
  g.setIndex(garde);
  tourelle.add(part(new THREE.CylinderGeometry(1.24, 1.3, 0.5, 40), flat(0x23251c, { flatShading: false }), 0.05, 0.12, -0.1));
}
const j = await load("josephine");
tank.root.add(j.scene);
j.scene.traverse(o => { if (o.isMesh && o.name.startsWith("Ch") && o.geometry.index) tank.coque = o; });
if (tank.coque) repeint(tank.coque);
if (tank.coque) tank.chenilles = chenilles({ tank, coque: tank.coque, paint, rnd, calm });
tank.turret = find(j.scene, "Tourelle");
tank.gun = find(j.scene, "Canon");
if (tank.turret) { let t; tank.turret.traverse(o => { if (!t && o.isMesh && o.name.startsWith("Tour")) t = o; }); if (t?.geometry.index) nettoie(t); }
tank.rest = tank.gun.position.clone();
tank.mouth = find(j.scene, "Bouche_Canon") || tank.gun;
if (!lost && !document.documentElement.classList.contains("sans3d")) {
  if (!calm) { veil.style.cssText = "opacity:1;transition:opacity .3s"; await new Promise(r => setTimeout(r, 320)); veil.style.transition = ""; }
  if (!calm && !document.hidden) etalonne();
  ready = true;
  document.documentElement.classList.add("pret");
  wake();
}

const later = cars.map(c => load(c.file).then(g => {
  c.root.add(g.scene);
  g.scene.traverse(o => { if (o.isMesh && o.name.startsWith("Roue")) c.wheels.push(o); });
  if (c.file === "micro") plus.park(g.scene);
}));
// Gaston sert deux fois : au coffre, puis au casino.
const vieux = load("gaston").then(g => g.scene);
let taille = null, invitation = null;
const gabarit = () => vieux.then(m => taille ||= patron(m));
const invite = () => invitation ||= gabarit().then(p => { if (!lost) { bank.invite(p); wake(); } }).catch(e => console.warn("Gaston n'est pas venu.", e));
if (calm) invite();
// Le casino : son code, a une section et demie de distance. Un echec se reprend au passage suivant.
let enRoute = false;
const annonce = detail => document.dispatchEvent(new CustomEvent("gaston-etat", { detail }));
async function ouvreCasino() {
  if (salon || enRoute || lost) return;
  enRoute = true;
  try {
    const [module, p] = await Promise.all([import("./casino.js"), gabarit(), Promise.race([document.fonts.load("400 60px Shrikhand").catch(() => {}), new Promise(r => setTimeout(r, 1500))])]);
    if (lost) return;
    const neuf = module.casino({ part, paint, ease, rnd, calm, boom, lui: gaston(p, { paint }), annonce });
    // On prepare les matieres et les images avant d'ouvrir l'iris, avec les lumieres du casino : la lampe de la table fait les ombres, pas la grande.
    if (!lost && !calm && scene.fog) {
      const banc = new THREE.Scene(), grande = key.clone();
      banc.environment = scene.environment; banc.fog = scene.fog; grande.castShadow = false;
      banc.add(hemi.clone(), grande, pop.clone(), gyro.clone());
      neuf.root.traverse(o => { if (o.isLight) banc.add(o.clone()); });
      hate = wantedStage === "casino";
      await parMorceaux(neuf.root, banc);
    }
    casino.add(neuf.root);
    salon = neuf;
    wake();
  } catch (e) { console.warn("Le casino n'a pas ouvert.", e); }
  enRoute = false;
}
new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) ouvreCasino(); }, { rootMargin: "150% 0px" }).observe($("#gaston"));
// Apres l'ouverture, les autres plateaux se preparent en silence, dans l'ordre de la page.
Promise.allSettled(later).then(wake);
if (!calm) (async () => {
  while (film3 < DUREE && !lost) await attends(250);
  for (const nom of ["banque", "garage", "atelier"]) if (!lost) await prepare(nom).fin;
})();
