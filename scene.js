// Decor 3D du site. Cinq plateaux partagent la meme scene : la route, le garage et le casino ici, la banque dans coffre.js, l'atelier dans decors.js.
// La section visible choisit le plateau et le cadrage ; on ne dessine rien quand une section opaque couvre tout.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { decors, GAP } from "./decors.js";
import { coffre } from "./coffre.js";

// Les lettres peintes dans le decor ont besoin de la police du site.
await Promise.race([Promise.allSettled([document.fonts.load("700 60px 'Barlow Condensed'"), document.fonts.load("600 30px Barlow")]), new Promise(r => setTimeout(r, 1500))]);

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
{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d;
      void main(){
        vec3 n = normalize(d); float h = max(n.y, 0.);
        vec3 c = mix(vec3(.98,.66,.30), vec3(.86,.46,.30), smoothstep(.0,.13,h));
        c = mix(c, vec3(.16,.36,.34), smoothstep(.08,.42,h));
        c = mix(c, vec3(.03,.13,.11), smoothstep(.35,.95,h));
        float s = dot(n, normalize(vec3(-.30,.115,1.)));
        c += vec3(1.,.42,.14) * pow(max(s,0.), 26.) * .55;
        c = mix(c, vec3(1.,.90,.62), smoothstep(.9972,.9978,s));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`
  }));
  road.add(sky);
  const ground = part(new THREE.PlaneGeometry(1200, 1200), flat(0x23523a), 0, -0.03, 0);
  ground.rotation.x = -Math.PI / 2;
  const lane = part(new THREE.PlaneGeometry(10, 1200), flat(0x43433d, { roughness: 1 }), 0, 0, 0);
  lane.rotation.x = -Math.PI / 2;
  road.add(ground, lane, moving);

  const tint = (geo, hex) => {
    const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return geo;
  };
  const cone = (r, h, y, hex) => tint(new THREE.ConeGeometry(r, h, 7).toNonIndexed().rotateY(y).translate(0, y, 0), hex);
  const tree = mergeGeometries([
    tint(new THREE.CylinderGeometry(0.22, 0.3, 1.6, 6).toNonIndexed().translate(0, 0.8, 0), 0x5b4028),
    cone(2.1, 3, 2.7, 0x1d5a3c), cone(1.7, 2.7, 4.3, 0x23694a), cone(1.2, 2.4, 5.8, 0x2c7a55), cone(0.7, 1.8, 7.1, 0x378a62)
  ]);
  const spots = Array.from({ length: 64 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return [side * ((side < 0 ? 18 : 11.5) + Math.pow(Math.random(), 1.6) * 44), Math.random() * LOOP, rnd(0.75, 1.55), rnd(0, 6)];
  });
  const copies = [-1, 0, 1, 2, 3];
  const forest = new THREE.InstancedMesh(tree, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), spots.length * copies.length);
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.02, 3), flat(0xf5dfa0), 15 * copies.length);
  const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.7), flat(0x7b7a6d), 16 * copies.length);
  const o = new THREE.Object3D();
  copies.forEach((c, k) => {
    spots.forEach(([x, z, s, a], i) => { o.position.set(x, 0, z + c * LOOP); o.scale.setScalar(s); o.rotation.set(0, a, 0); o.updateMatrix(); forest.setMatrixAt(k * spots.length + i, o.matrix); });
    for (let i = 0; i < 15; i++) { o.position.set(0, 0.012, i * 6 + c * LOOP); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrix(); dash.setMatrixAt(k * 15 + i, o.matrix); }
    for (let i = 0; i < 16; i++) { const [x, z, s, a] = spots[i]; o.position.set(Math.sign(x) * (6.2 + s), 0.05, (z * 1.7) % LOOP + c * LOOP); o.scale.set(s, s * 0.7, s); o.rotation.set(a, a, 0); o.updateMatrix(); rock.setMatrixAt(k * 16 + i, o.matrix); }
  });
  forest.castShadow = rock.castShadow = true;
  forest.frustumCulled = dash.frustumCulled = rock.frustumCulled = false;
  moving.add(forest, dash, rock);
  for (let i = 0; i < 13; i++) {
    const h = rnd(24, 62), hill = part(new THREE.ConeGeometry(h * 1.7, h, 6), flat(i % 2 ? 0x1c4a3d : 0x245748), (i - 6) * 46 + rnd(-10, 10), h / 2 - 5, 300 + rnd(-20, 50), false);
    hill.rotation.y = rnd(0, 6);
    road.add(hill);
  }
}

// Le char : la tourelle suit la souris, un clic tire.
const tank = { root: new THREE.Group(), yaw: 0, pitch: 0, kick: 0, ready: 0 };
road.add(tank.root);
const muzzle = new THREE.Vector3(), aim = new THREE.Vector3(0, 3, 40);

const envelopeArt = red => paint(256, 170, (g, w, h) => {
  g.fillStyle = red ? "#b3261a" : "#fff3d0"; g.fillRect(0, 0, w, h);
  g.strokeStyle = red ? "#6f120a" : "#c9ad69"; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6);
  g.beginPath(); g.moveTo(4, 4); g.lineTo(w / 2, h * 0.58); g.lineTo(w - 4, 4); g.stroke();
  g.fillStyle = red ? "#f5dfa0" : "#b3261a"; g.beginPath(); g.arc(w / 2, h * 0.56, 19, 0, 7); g.fill();
});
const envelopes = [[-1.6, 8.2, 31], [-4.6, 5.9, 26], [-7.6, 8.6, 30], [-10.4, 6.2, 27], [-13.4, 7.9, 31]].map(([x, y, z], i) => {
  const m = part(new THREE.BoxGeometry(2.9, 1.95, 0.14), new THREE.MeshStandardMaterial({ map: envelopeArt(i === 4), roughness: 0.6, emissive: i === 4 ? 0x5a0f08 : 0x4a3a18 }), x, y, z);
  m.userData = { home: m.position.clone(), alive: true, phase: i * 1.3 };
  road.add(m);
  return m;
});

const BILLS = 260;
const billMat = new THREE.MeshStandardMaterial({
  side: THREE.DoubleSide, roughness: 0.8, map: paint(128, 62, (g, w, h) => { g.fillStyle = "#8fc79a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1f5a38"; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = "#1f5a38"; g.font = "700 40px Arial"; g.textAlign = "center"; g.fillText("$", w / 2, 45); })
});
const bills = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.3), billMat, BILLS);
bills.frustumCulled = false;
const bill = Array.from({ length: BILLS }, () => ({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), life: 0 }));
let nextBill = 0;
road.add(bills);

const softDot = paint(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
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
  Object.assign(s.userData, { life: span, span, size, glow });
  s.userData.v.copy(v);
}
const shells = [];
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

function hit(envelope) {
  if (!envelope.userData.alive) return;
  envelope.userData.alive = envelope.visible = false;
  burst(envelope.position, 46);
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
{
  const floor = part(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x24382e, roughness: 0.34, metalness: 0.2 }), 0, -0.16, 0);
  floor.rotation.x = -Math.PI / 2;
  const plate = part(new THREE.CylinderGeometry(3.15, 3.3, 0.16, 64), flat(0xf5dfa0, { flatShading: false, roughness: 0.55 }), 0, -0.081, 0);
  const rim = part(new THREE.TorusGeometry(3.22, 0.05, 10, 80), new THREE.MeshStandardMaterial({ color: 0xb3261a, emissive: 0x8a1a10, emissiveIntensity: 1.2 }), 0, -0.02, 0, false);
  rim.rotation.x = -Math.PI / 2;
  const wall = part(new THREE.PlaneGeometry(60, 13), flat(0x16362a), 0, 6, -8);
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ transparent: true, map: paint(1024, 256, (g, w, h) => { g.font = "700 210px 'Barlow Condensed', Impact, sans-serif"; g.textAlign = "center"; g.fillStyle = "#f2cf74"; g.fillText("CLÉ D’OR", w / 2, 205); }) }));
  letters.position.set(0.7, 2.95, -7.4);
  garage.add(floor, plate, rim, wall, letters);
  for (let i = 0; i < 9; i++) garage.add(part(new THREE.BoxGeometry(0.4, 13, 0.5), flat(0x0f2b20), (i - 4) * 6.4, 6, -7.8));
  for (let i = 0; i < 3; i++) garage.add(part(new THREE.BoxGeometry(9, 0.08, 0.35), new THREE.MeshBasicMaterial({ color: 0xfff2cf }), (i - 1) * 11, 8.4, -5, false));
  cars.forEach(c => { c.root.visible = false; garage.add(c.root); });
}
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

const casino = new THREE.Group();
const gaston = { root: new THREE.Group(), clips: {} };
const gems = [], cards = [];
{
  const floor = part(new THREE.CircleGeometry(30, 40), new THREE.MeshStandardMaterial({ color: 0x4a1410, roughness: 0.8 }), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  casino.add(floor, gaston.root);
  for (let i = 0; i < 52; i++) {
    const fold = part(new THREE.CylinderGeometry(0.42, 0.5, 9, 10), flat(i % 2 ? 0x7d1a12 : 0x65130d, { flatShading: false }), (i - 25.5) * 0.74, 4.4, -4.6 - Math.cos((i - 25.5) * 0.12) * 1.1);
    casino.add(fold);
  }
  const felt = new THREE.Shape();
  felt.absarc(0, 0, 1.5, 0, Math.PI, false);
  const top = part(new THREE.ExtrudeGeometry(felt, { depth: 0.07, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 40 }), flat(0x1c6b45, { flatShading: false }), 0, 0.86, 0.42);
  top.rotation.x = Math.PI / 2;
  const leg = part(new THREE.CylinderGeometry(0.16, 0.42, 0.8, 16), flat(0x3a2113, { flatShading: false }), 0, 0.4, 0.95);
  casino.add(top, leg);
  const gemGeo = mergeGeometries([new THREE.ConeGeometry(0.15, 0.2, 8, 1, true).rotateX(Math.PI).translate(0, -0.1, 0).toNonIndexed(), new THREE.CylinderGeometry(0.09, 0.15, 0.07, 8).translate(0, 0.035, 0).toNonIndexed()]);
  const gemMat = new THREE.MeshPhysicalMaterial({ color: 0x3aa6ff, emissive: 0x0a4fae, emissiveIntensity: 0.75, roughness: 0.04, metalness: 0.1, clearcoat: 1, flatShading: true });
  for (let i = 0; i < 7; i++) { const g = part(gemGeo, gemMat, 0, 0, 0, false); gems.push(g); casino.add(g); }
  const back = paint(128, 180, (g, w, h) => { g.fillStyle = "#fff9e8"; g.fillRect(0, 0, w, h); g.fillStyle = "#b3261a"; g.fillRect(9, 9, w - 18, h - 18); g.strokeStyle = "#f5dfa0"; g.lineWidth = 3; for (let i = -9; i < 18; i++) { g.beginPath(); g.moveTo(i * 16, 9); g.lineTo(i * 16 + 160, h - 9); g.stroke(); } });
  const faces = ["A♠", "9♥", "K♣", "7♦", "9♠", "J♥", "3♣", "5♦", "9♣", "Q♠"];
  faces.forEach((f, i) => {
    const front = paint(128, 180, (g, w, h) => { g.fillStyle = "#fff9e8"; g.fillRect(0, 0, w, h); g.fillStyle = /[♥♦]/.test(f) ? "#b3261a" : "#14231b"; g.font = "700 70px Arial"; g.textAlign = "center"; g.fillText(f[0], w / 2, 82); g.fillText(f[1], w / 2, 152); });
    const card = new THREE.Group(), geo = new THREE.PlaneGeometry(0.27, 0.38);
    const a = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: front, roughness: 0.6 })), b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: back, roughness: 0.6 }));
    b.rotation.y = Math.PI;
    card.add(a, b);
    cards.push(card);
    casino.add(card);
  });
}
function play(name, once) {
  const next = gaston.clips[name];
  if (!next || next === gaston.now) return;
  next.reset().setLoop(once ? THREE.LoopRepeat : THREE.LoopRepeat, once ? 2 : Infinity).fadeIn(0.25).play();
  gaston.now?.fadeOut(0.25);
  gaston.now = next;
}
addEventListener("gaston", () => play("Parler", true));

const plus = decors({ part, flat, paint, ease, calm, boom });
const bank = coffre({ part, flat, paint, ease, rnd, calm, billMat, envelopeArt, boom, hum });

// ---- Cadrages ----
// x : position du sujet, a : angle autour, r : distance, h : hauteur, y : hauteur visee, sx/sy : place a l'ecran.

const D = Math.PI / 180;
const stages = { route: road, garage, casino, banque: bank.root, atelier: plus.atelier };
const shots = {
  accueil: { stage: "route", a: 158 * D, r: 13.6, h: 4.4, y: 3.1, z: 3.2, sx: 0.16, sy: 0.03 },
  josephine: { stage: "route", a: 322 * D, r: 14.8, h: 2.5, y: 1.8, z: 0, sx: -0.26, sy: 0.02 },
  garage: { stage: "garage", a: 8 * D, r: 8.6, h: 2.3, y: 0.85, z: 0, sx: 0.19, sy: 0.05 },
  gaston: { stage: "casino", a: -14 * D, r: 4.1, h: 1.95, y: 1.42, z: 0.1, sx: -0.25, sy: 0.05 },
  telecharger: { stage: "route", a: 360 * D, r: 21, h: 1.9, y: 1.9, z: 0, sx: 0, sy: -0.31 },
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
  route: { hemi: [0xffdcae, 0x1f4a35, 1.15], key: [0xffb56b, 4.2, [-10, 13, 20]], env: 0.45, fog: [0xd98a55, 55, 260], pop: 0, bg: 0x123 },
  garage: { hemi: [0xfff1d6, 0x16362a, 0.7], key: [0xfff0d2, 3.4, [5, 13, 8]], env: 0.75, fog: [0x10291f, 14, 42], pop: 26, at: [-5, 5, 4], bg: 0x10291f },
  casino: { hemi: [0xffcf9a, 0x3a0f0b, 0.55], key: [0xffdfb0, 3.2, [2.5, 8, 5]], env: 0.4, fog: [0x2a0b08, 8, 24], pop: 9, at: [0, 3.1, 1.2], bg: 0x2a0b08 },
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
  if (name === "banque") heist = window.banque.lis();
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
  if (drag !== null) { spin = (e.clientX - drag) * 0.012; cars[car].yaw += spin; drag = e.clientX; wake(); }
});
addEventListener("pointerdown", e => { if (stage === "garage" && plan === "garage" && !e.target.closest("a,button")) drag = e.clientX; });
for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => drag = null);
addEventListener("click", e => {
  if (stage !== "route" || wantedStage !== "route" || e.target.closest("a,button,input,video,summary")) return;
  mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  ray.setFromCamera(mouse, camera);
  const target = ray.intersectObjects(envelopes.filter(m => m.userData.alive))[0];
  aim.copy(target ? target.point : ray.ray.at(plan === "accueil" ? 45 : 8, new THREE.Vector3()));
  fire(target?.object);
});
addEventListener("feu", () => { const e = plan === "accueil" && envelopes.find(m => m.userData.alive); fire(e || undefined); });
addEventListener("son", e => { loud = e.detail; });

// ---- Image par image ----

let intro = calm ? 1 : 0;
let clock = 0, travelled = 0, sway = 0, dust = 0, heist = 0;
const v = new THREE.Vector3(), dummy = new THREE.Object3D(), eye = new THREE.Vector3();

function driveRoad(dt) {
  const speed = calm ? 0 : 6.5;
  travelled = (travelled + speed * dt) % LOOP;
  moving.position.z = -travelled;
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
  for (const m of envelopes) {
    const u = m.userData, s = clock * 1.2 + u.phase;
    m.position.set(u.home.x, u.home.y + (calm ? 0 : Math.sin(s) * 0.45), u.home.z);
    m.rotation.set(Math.sin(s * 0.7) * 0.12, Math.PI + Math.sin(s * 0.6) * 0.4, Math.sin(s * 0.9) * 0.1);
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

function driveCasino(dt) {
  gaston.mixer?.update(calm ? 0 : dt);
  if (gaston.now === gaston.clips.Parler && gaston.now && gaston.now.time > 0 && !gaston.now.isRunning()) play("Blackjack");
  gems.forEach((g, i) => {
    const a = clock * 0.35 + i / 7 * Math.PI * 2;
    g.position.set(Math.cos(a) * 1.05, 2.25 + Math.sin(clock * 1.1 + i) * 0.07, 0.35 + Math.sin(a) * 0.6);
    g.rotation.set(0.2, clock * 1.4 + i, 0.15);
  });
  cards.forEach((c, i) => {
    const a = clock * 0.22 + i / cards.length * Math.PI * 2;
    c.position.set(Math.cos(a) * 1.55, 1.5 + Math.sin(a * 2 + i) * 0.4, -1 + Math.sin(a) * 0.55);
    c.rotation.set(Math.sin(clock * 0.8 + i) * 0.4, clock * 0.9 + i * 1.7, Math.sin(clock * 0.6 + i) * 0.4);
  });
}

// La nettete baisse toute seule si la machine peine.
let sharp = 1, slow = 0;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.5 : 1.75) * sharp);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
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
for (const name of ["pageshow", "scroll", "focus", "pointerdown", "voiture", "gaston", "son"])
  addEventListener(name, wake, { passive: true });
resize();

function tick(ms) {
  frame = 0;
  if (lost || document.hidden) { pause(); return; }
  const active = document.hasFocus();
  const animated = active && !calm;
  const elapsed = last === null ? 1000 / 60 : Math.max(0, ms - last);
  const dt = Math.min(elapsed / 1000, 0.05);
  if (animated) slow = mix(slow, elapsed, 0.04);
  last = ms;
  if (slow > 30 && sharp > 0.55 && clock > 2) { sharp *= 0.8; slow = 16; resize(); }
  frameFor();
  if (!wantedStage) { veil.style.opacity = 0; pause(); return; }
  const shot = active && stage === "route" && (shells.length || (tank.ready > 0 && clock < tank.ready + 1.2));
  if (animated || shot) clock += dt;
  if (!stage || !animated) {
    if (stage !== wantedStage) enter(wantedStage);
    Object.assign(lens, wanted);
    dark = 0;
  }
  else if (wantedStage !== stage) {
    dark = calm ? 1 : Math.min(1, dark + dt * 5);
    if (dark >= 1) enter(wantedStage);
  } else if (tank.turret) dark = Math.max(0, dark - dt * 3);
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
  if (stage === "route") driveRoad(dt); else if (stage === "garage") driveGarage(dt); else if (stage === "casino") driveCasino(dt);
  else if (stage === "banque") {
    heist = window.FIGE?.coffre ?? near(heist, window.banque.lis(), calm ? 60 : 6, dt);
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
  // Plongee d'ouverture : la camera descend du ciel jusqu'au char.
  intro = stage === "route" && scrollY < innerHeight * 0.4 ? window.FIGE?.intro ?? Math.min(1, intro + dt / 3.6) : 1;
  const dive = 1 - ease(intro);
  const a = lens.a + sway * 0.05 + dive * 1.5;
  r *= 1 + dive * 1.7;
  eye.set(lens.x + Math.sin(a) * r, lens.h * (tall ? 1.2 : 1) + dive * 15, Math.cos(a) * r + lens.z * 0.3);
  camera.position.copy(eye).add(v.set(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(shake * 0.07));
  camera.lookAt(lens.x, lens.y, lens.z);
  if (film) {
    camera.position.copy(film.eye).add(v.set(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(film.shake * 0.03));
    camera.position.x += sway * 0.12;
    camera.lookAt(film.look);
  }
  camera.fov = film ? film.fov : 38;
  const w = innerWidth, h = innerHeight, sx = tall ? 0 : film ? film.sx : lens.sx * (1 - dive), sy = tall ? (film ? film.sy : stage === "casino" || stage === "atelier" ? -0.25 : lens.sy < -0.1 ? -0.16 : -0.19) : lens.sy;
  camera.setViewOffset(w, h, -sx * w, -sy * h, w, h); // met aussi la focale a jour

  pop.userData.flash = near(pop.userData.flash || 0, 0, 13, dt);
  pop.intensity = (pop.userData.base || 0) + pop.userData.flash * 900;
  renderer.render(scene, camera);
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

const j = await load("josephine");
tank.root.add(j.scene);
tank.turret = find(j.scene, "Tourelle");
tank.gun = find(j.scene, "Canon");
tank.rest = tank.gun.position.clone();
tank.mouth = find(j.scene, "Bouche_Canon") || tank.gun;
if (!lost && !document.documentElement.classList.contains("sans3d")) {
  ready = true;
  document.documentElement.classList.add("pret");
  wake();
}

const later = cars.map(c => load(c.file).then(g => {
  c.root.add(g.scene);
  g.scene.traverse(o => { if (o.isMesh && o.name.startsWith("Roue")) c.wheels.push(o); });
  if (c.file === "micro") plus.park(g.scene);
}));
later.push(load("gaston").then(g => {
  gaston.root.add(g.scene);
  gaston.mixer = new THREE.AnimationMixer(g.scene);
  for (const c of g.animations) gaston.clips[c.name] = gaston.mixer.clipAction(c);
  play("Blackjack");
}));
// Tout est prepare d'avance pour que l'entree dans un plateau ne saccade pas.
Promise.allSettled(later).then(() => {
  wake();
  if (!lost && ready && !document.hidden && document.hasFocus() && !calm && wantedStage)
    return renderer.compileAsync(scene, camera);
}).catch(() => {});
