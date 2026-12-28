// Le decor de la route vers Hyland Point, au coucher du soleil. Le char ne bouge pas : c'est le tuile de LOOP metres qui defile.
// Tout ce qui est fixe finit dans quelques maillages ; la foret, l'herbe et les roches sont des instances.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hasard = g => (a = 0, b = 1) => { g = g * 16807 % 2147483647; return a + g / 2147483647 * (b - a); };
export const SOLEIL = V(-0.30, 0.115, 1).normalize();

// Assemble des formes simples en un seul maillage, une couleur par sommet.
export function assembleur() {
  const d = new THREE.Object3D(), c = new THREE.Color();
  let tas = [];
  const pose = (geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { // s : un nombre ou [x, y, z]
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    c.set(hex);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    d.position.set(x, y, z); d.rotation.set(rx, ry, rz); typeof s === "number" ? d.scale.setScalar(s) : d.scale.set(...s); d.updateMatrix();
    g.applyMatrix4(d.matrix);
    tas.push(g);
    return g;
  };
  const coule = () => { const g = mergeGeometries(tas); tas.forEach(t => t.dispose()); tas = []; return g; };
  return { pose, coule };
}
const boite = (w, h, p) => new THREE.BoxGeometry(w, h, p), tube = (b, h, l, n = 8) => new THREE.CylinderGeometry(h, b, l, n);
// Un barreau entre deux points.
const barre = (pose, a, b, r, hex, n = 6) => { const m = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), l = dir.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()), e = new THREE.Euler().setFromQuaternion(q); pose(tube(r, r, l, n), hex, m.x, m.y, m.z, e.x, e.y, e.z); };

export function decorRoute({ road, moving, paint, LOOP, calm }) {
  const R = hasard(90210), copies = [-1, 0, 1, 2, 3], d = new THREE.Object3D(), teinte = new THREE.Color();
  const mat = (plus) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, ...plus });

  // ---- Le ciel : degrade, soleil bas et nuages effiloches ----

  const temps = { value: 0 };
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: temps, sol: { value: SOLEIL } },
    vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform float t; uniform vec3 sol;
      float h2(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
      float nuage(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * bruit(p); p = p * 2.07 + 11.3; a *= .5; } return s; }
      void main(){
        vec3 n = normalize(d); float h = max(n.y, 0.), s = max(dot(n, sol), 0.);
        vec3 c = mix(vec3(1.,.63,.27), vec3(.90,.44,.27), smoothstep(.0,.10,h));
        c = mix(c, vec3(.50,.36,.36), smoothstep(.07,.26,h));
        c = mix(c, vec3(.13,.28,.31), smoothstep(.20,.52,h));
        c = mix(c, vec3(.025,.10,.115), smoothstep(.42,.95,h));
        c += vec3(1.,.42,.14) * pow(s, 22.) * .5 + vec3(1.,.55,.2) * pow(s, 180.) * .55;
        if (n.y > .012) {
          vec2 p = n.xz / (n.y + .09) * vec2(.55, 1.5);
          float k = smoothstep(.50, .78, nuage(p + vec2(t * .006, 0.))) * smoothstep(.015, .10, n.y) * (1. - smoothstep(.42, .75, n.y));
          float bord = smoothstep(.40, .62, nuage(p + vec2(.09, -.16) + vec2(t * .006, 0.)));
          vec3 eclat = mix(vec3(1.,.66,.36), vec3(.62,.30,.27), bord) + vec3(1.,.6,.25) * pow(s, 8.) * .7;
          c = mix(c, eclat, k * .74);
        }
        c = mix(c, vec3(1.6,1.32,.86), smoothstep(.9971, .9977, s));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`
  }));
  ciel.renderOrder = -3;
  road.add(ciel);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: paint(256, 256, g => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,206,130,.85)"); r.addColorStop(0.16, "rgba(255,160,80,.36)"); r.addColorStop(0.5, "rgba(255,120,50,.09)"); r.addColorStop(1, "rgba(255,110,40,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }) }));
  halo.position.copy(SOLEIL).multiplyScalar(540); halo.scale.setScalar(330); halo.renderOrder = -2;
  road.add(halo);

  // ---- Les montagnes : trois rangees, de plus en plus perdues dans la brume ----

  for (const [rayon, bas, haut, brume, fonce, clair, n, graine] of [[520, 46, 118, 0.6, 0x4a4e6b, 0xb98a78, 150, 3], [400, 22, 66, 0.36, 0x2a4a55, 0x7d7f62, 170, 17], [285, 7, 27, 0.14, 0x12382c, 0x3a6b47, 190, 41]]) {
    const r = hasard(graine * 7919), ph = Array.from({ length: 6 }, () => r(0, 6.28));
    const crete = a => { let h = 0; for (let k = 0; k < 6; k++) h += Math.sin(a * [3, 5, 8, 13, 21, 34][k] + ph[k]) * [0.3, 0.26, 0.2, 0.14, 0.1, 0.07][k]; return clamp(0.5 + h * 0.62, 0.04, 1); };
    const rangs = 5, pts = [];
    for (let j = 0; j <= rangs; j++) { pts.push([]); for (let i = 0; i <= n; i++) { const a = (i % n) / n * PI * 2, h = mix(bas, haut, crete(a)), k = j / rangs, g = hasard(((i % n) + 1) * 131 + j * 977 + graine), rr = rayon + (k - 0.5) * haut * 1.1 + g(-1, 1) * haut * 0.14; pts[j].push(V(Math.sin(a) * rr, h * k ** 0.86 + (j && j < rangs ? g(-1, 1) * h * 0.07 : 0) - 3, Math.cos(a) * rr)); } }
    const pos = [], col = [], A = V(), B = V(), C = new THREE.Color(fonce), D2 = new THREE.Color(clair), F = new THREE.Color(), O = new THREE.Color(0xdf9468), S = new THREE.Color(0x6d6478);
    const face = (p, q, s) => {
      pos.push(...p, ...q, ...s);
      const no = A.subVectors(q, p).cross(B.subVectors(s, p)).normalize(); if (no.y < 0) no.negate();
      const m = (p.y + q.y + s.y) / 3, cote = clamp(p.x * SOLEIL.x + p.z * SOLEIL.z, -rayon, rayon) / rayon * 0.5 + 0.5, lum = clamp(no.dot(SOLEIL) * 0.75 + 0.45 + no.y * 0.25, 0, 1);
      F.lerpColors(C, D2, lum).lerp(O.clone().lerp(S, (1 - cote) * 0.55), clamp(brume + (1 - clamp(m / haut, 0, 1)) * 0.3 - 0.12, 0, 0.94));
      for (let k = 0; k < 3; k++) col.push(F.r, F.g, F.b);
    };
    for (let j = 0; j < rangs; j++) for (let i = 0; i < n; i++) { face(pts[j][i], pts[j][i + 1], pts[j + 1][i]); face(pts[j][i + 1], pts[j + 1][i + 1], pts[j + 1][i]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, toneMapped: false }));
    m.renderOrder = -1;
    road.add(m);
  }

  // ---- Hyland Point, au loin, qui s'allume ----

  {
    const { pose, coule } = assembleur(), lum = assembleur(), r = hasard(5150), C = [0x2f3f42, 0x3b4746, 0x46403c, 0x2a3639];
    const ville = (cx, cz, n, sx) => {
      const cap = Math.atan2(-cx, -cz);
      for (let i = 0; i < n; i++) {
        const l = r(6, 13), h = r(11, 26) * (r() < 0.2 ? 1.7 : 1) * (1 - Math.abs(r(-0.4, 0.4))), x = cx + r(-sx, sx), z = cz + r(-14, 14);
        pose(boite(l, h, 8), C[i % 4], x, h / 2 - 1, z, 0, cap); pose(boite(l + 0.6, 0.5, 8.6), 0x222c2e, x, h - 0.9, z, 0, cap);
        if (r() < 0.45) pose(tube(0.8, 0.8, 1.6, 8), 0x4a4038, x + r(-2, 2), h + 0.6, z);
        const fx = Math.sin(cap), fz = Math.cos(cap);
        for (let y = 1.2; y < h - 2; y += 2.1) for (let k = -1; k <= 1; k++) if (r() < 0.55) lum.pose(boite(1.05, 1, 0.1), r() < 0.8 ? 0xffc672 : 0xffe9bd, x + fz * k * l * 0.29 + fx * 4.1, y, z - fx * k * l * 0.29 + fz * 4.1, 0, cap);
      }
    };
    ville(-46, 236, 22, 36); ville(38, 246, 17, 28);
    // Le chateau d'eau.
    pose(tube(4.2, 4.2, 6, 14), 0x6b4a3c, -24, 41, 214); pose(new THREE.ConeGeometry(4.8, 2.6, 14), 0x3f2c26, -24, 45.2, 214);
    for (let k = 0; k < 4; k++) barre(pose, V(-24 + Math.cos(k * PI / 2 + 0.7) * 5, 0, 214 + Math.sin(k * PI / 2 + 0.7) * 5), V(-24 + Math.cos(k * PI / 2 + 0.7) * 3, 38.5, 214 + Math.sin(k * PI / 2 + 0.7) * 3), 0.28, 0x33292a);
    road.add(new THREE.Mesh(coule(), mat()), new THREE.Mesh(lum.coule(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false })));
  }

  // ---- Le sol et la chaussee ----

  const tapis = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  const pre = paint(512, 512, (g, w) => {
    g.fillStyle = "#2c5b38"; g.fillRect(0, 0, w, w);
    // Chaque tache est repetee aux bords pour que la tuile se raccorde.
    const tache = (x, y, l, c) => { for (const a of [-w, 0, w]) for (const b of [-w, 0, w]) { const q = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, l); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + "00"); g.fillStyle = q; g.fillRect(x + a - l, y + b - l, l * 2, l * 2); } };
    for (let i = 0; i < 90; i++) tache(R(0, w), R(0, w), R(24, 96), ["#4d7d3f", "#1c472e", "#64803a", "#2a6a45", "#7a7c3a"][i % 5] + "58");
    for (let i = 0; i < 9000; i++) { g.fillStyle = ["#6d9148", "#183f29", "#3d7747", "#8f9450"][i % 4] + "66"; g.fillRect(R(0, w), R(0, w), 1.4, R(1.5, 4)); }
  });
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1170), new THREE.MeshStandardMaterial({ map: tapis(pre, 1200 / 18, 65), roughness: 1 }));
  sol.rotation.x = -PI / 2; sol.position.y = -0.05; sol.receiveShadow = true;

  const gravier = paint(256, 512, (g, w, h) => {
    g.fillStyle = "#6f5f4a"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { const l = R(1, 3.6); g.fillStyle = ["#8d7c62", "#57493a", "#a39276", "#3f362c", "#776a55"][i % 5]; g.fillRect(R(0, w), R(0, h), l, l * R(0.6, 1.2)); }
  });
  const accot = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 1170), new THREE.MeshStandardMaterial({ map: tapis(gravier, 5, 1170 / 6), roughness: 1 }));
  accot.rotation.x = -PI / 2; accot.position.y = -0.022; accot.receiveShadow = true;

  // Dix metres de large, dix-huit de long : grain, ornieres, fissures, rustines et peinture usee.
  const usure = (g, x, y, l, h, n) => { g.save(); g.globalCompositeOperation = "source-atop"; g.restore(); for (let i = 0; i < n; i++) { g.fillStyle = "#46443f"; g.globalAlpha = R(0.3, 0.95); g.fillRect(x + R(0, l), y + R(0, h), R(1, 4), R(1, 7)); } g.globalAlpha = 1; };
  const bitume = paint(1024, 1843, (g, w, h) => {
    g.fillStyle = "#46443f"; g.fillRect(0, 0, w, h);
    for (const [x, l] of [[0.17, 0.1], [0.35, 0.1], [0.65, 0.1], [0.83, 0.1]]) { const q = g.createLinearGradient((x - l) * w, 0, (x + l) * w, 0); q.addColorStop(0, "#2b2a2700"); q.addColorStop(0.5, "#2b2a278a"); q.addColorStop(1, "#2b2a2700"); g.fillStyle = q; g.fillRect((x - l) * w, 0, l * 2 * w, h); }
    for (let i = 0; i < 26000; i++) { const l = R(1, 2.7); g.fillStyle = ["#5b5851", "#302f2b", "#69655c", "#3a3834", "#7a7569"][i % 5] + "a0"; g.fillRect(R(0, w), R(0, h), l, l); }
    for (const [x, y, l, k] of [[610, 220, 230, 330], [120, 980, 190, 260], [700, 1360, 170, 150]]) { g.fillStyle = "#38363199"; g.beginPath(); g.roundRect(x, y, l, k, 26); g.fill(); g.strokeStyle = "#2a282590"; g.lineWidth = 4; g.stroke(); for (let i = 0; i < 900; i++) { g.fillStyle = "#54514a90"; g.fillRect(x + R(0, l), y + R(0, k), 2, 2); } }
    for (let i = 0; i < 15; i++) { let x = R(40, w - 40), y = R(60, h - 60), a = R(0, 6.28); for (let k = 0; k < 13; k++) { const X = x + Math.cos(a) * R(9, 38), Y = clamp(y + Math.sin(a) * R(9, 38), 4, h - 4); g.strokeStyle = "#1b1a18"; g.lineWidth = R(1.4, 4.2); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (R() < 0.22) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + R(-50, 50), clamp(Y + R(-50, 50), 4, h - 4)); g.stroke(); } x = X; y = Y; a += R(-0.8, 0.8); } }
    for (const x of [46, w - 60]) { g.fillStyle = "#d9d2bd"; g.fillRect(x, 0, 14, h); usure(g, x - 1, 0, 16, h, 900); }
    g.fillStyle = "#e3ab35"; for (let k = 0; k < 3; k++) { const y = k * h / 3 + 90; g.fillRect(w / 2 - 9, y, 18, h / 3 - 270); usure(g, w / 2 - 10, y - 2, 20, h / 3 - 266, 190); g.fillStyle = "#e3ab35"; }
    // Les bords s'effritent dans le gravier.
    g.globalCompositeOperation = "destination-out"; for (let y = 0; y < h; y += 6) for (const s of [0, 1]) { const l = 6 + 9 * Math.sin(y / h * PI * 14) ** 2 + R(0, 9); g.fillRect(s ? w - l : 0, y, l, 7); } g.globalCompositeOperation = "source-over";
  });
  const chaussee = new THREE.Mesh(new THREE.PlaneGeometry(10, 1170), new THREE.MeshStandardMaterial({ map: tapis(bitume, 1, 65), roughness: 0.82, transparent: true }));
  chaussee.rotation.x = -PI / 2; chaussee.receiveShadow = true;
  bitume.anisotropy = 16;
  for (const m of [sol, accot, chaussee]) m.position.z = 45;
  moving.add(sol, accot, chaussee);

  // ---- La foret ----

  // Une tuile de LOOP metres, posee plusieurs fois avec les memes donnees : la carte ignore toute seule celles qu'on ne voit pas.
  const PROCHES = [-1, 0, 1], LOIN = [2, 3];
  const instances = (geo, m, places, { ombre = false, tuiles = copies, recoit = true } = {}) => {
    const n = places.length, base = new THREE.InstancedMesh(geo, m, n);
    places.forEach(({ x, y = 0, z, s = 1, sy = 1, a = 0, t }, i) => { d.position.set(x, y, z); d.rotation.set(0, a, 0); d.scale.set(s, s * sy, s); d.updateMatrix(); base.setMatrixAt(i, d.matrix); if (t !== undefined) base.setColorAt(i, teinte.setHSL(t[0], t[1], t[2])); });
    base.computeBoundingSphere();
    for (const c of tuiles) {
      const im = c === tuiles[0] ? base : new THREE.InstancedMesh(geo, m, 0);
      Object.assign(im, { count: n, instanceMatrix: base.instanceMatrix, instanceColor: base.instanceColor, boundingSphere: base.boundingSphere, castShadow: ombre, receiveShadow: recoit });
      im.position.z = c * LOOP;
      moving.add(im);
    }
  };
  const sapin = (() => {
    const pos = [], col = [], A = new THREE.Color(), tri = (p, q, r, a, b, c) => { pos.push(...p, ...q, ...r); for (const h of [a, b, c]) { A.set(h); col.push(A.r, A.g, A.b); } };
    const n = 8, etages = 6;
    for (let e = 0; e < etages; e++) {
      const k = e / (etages - 1), y = 1.35 + k * 5.5, ray = mix(2.15, 0.62, k ** 0.85), h = mix(2.3, 1.8, k), tete = V(0, y + h, 0), ph = e * 0.9;
      const anneau = Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * PI * 2 + ph, out = i % 2 === 0; return V(Math.cos(a) * ray * (out ? 1 : 0.66), y - (out ? 0.24 : -0.12), Math.sin(a) * ray * (out ? 1 : 0.66)); });
      for (let i = 0; i < n * 2; i++) { const p = anneau[i], q = anneau[(i + 1) % (n * 2)]; tri(tete, q, p, 0x1b5138, i % 2 ? 0x4d9a66 : 0x327550, i % 2 ? 0x327550 : 0x4d9a66); tri(V(0, y + 0.35, 0), p, q, 0x0b2a1d, 0x123c29, 0x123c29); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const { pose, coule } = assembleur(); pose(tube(0.34, 0.17, 2.3, 7), 0x5a3d28, 0, 1.1, 0); pose(tube(0.5, 0.3, 0.3, 7), 0x4a3120, 0, 0.12, 0);
    return mergeGeometries([g, coule()]);
  })();
  // De loin, trois cones suffisent.
  const sapinLoin = (() => { const { pose, coule } = assembleur(); for (const [ray, h, y, c] of [[2, 3.6, 3, 0x2f7350], [1.55, 3.2, 5.1, 0x388058], [1, 2.6, 7.2, 0x429061]]) pose(new THREE.ConeGeometry(ray, h, 6, 1, true), c, 0, y, 0, 0, y); pose(tube(0.3, 0.2, 1.6, 4), 0x5a3d28, 0, 0.7, 0); return coule(); })();
  const feuillu = (() => {
    const { pose, coule } = assembleur();
    pose(tube(0.24, 0.13, 3.4, 7), 0xcabfa8, 0, 1.6, 0); for (let k = 0; k < 5; k++) pose(boite(0.2, 0.09, 0.4), 0x3b352d, 0, 0.6 + k * 0.55, 0, 0, k * 1.9);
    barre(pose, V(0, 2.3, 0), V(0.8, 3.5, 0.3), 0.07, 0xb9ad95); barre(pose, V(0, 2.6, 0), V(-0.7, 3.8, -0.2), 0.06, 0xb9ad95);
    for (const [x, y, z, s, c] of [[0, 4.6, 0, 1.45, 0xc9822e], [0.95, 3.9, 0.35, 1, 0xb56a26], [-0.9, 4.2, -0.3, 1.1, 0xd99a3a], [0.15, 5.6, -0.2, 0.95, 0xe3ab48], [-0.2, 3.9, 0.9, 0.8, 0xa85d22]]) { const g = pose(new THREE.IcosahedronGeometry(s, 1), c, x, y, z), p = g.attributes.position, q = g.attributes.color; for (let i = 0; i < p.count; i++) { const h = clamp((p.getY(i) - y) / s * 0.5 + 0.5, 0, 1); for (const f of ["X", "Y", "Z"]) q["set" + f](i, q["get" + f](i) * mix(0.55, 1.2, h)); } }
    return coule();
  })();
  // Un couloir degage devant chaque affiche, pour qu'on puisse la lire de la route.
  const cache = ({ x, z }) => [[19, 58], [-20, 78]].some(([X, Z]) => { const s = Math.sign(X); if (x * s < 0) return false; for (const k of [0, LOOP, -LOOP]) { const dz = Z + k + 2 - z; if (dz > 0 && dz < 46 && x * s > 5 && x * s < Math.abs(X) + 8 - dz * 0.12 + 1) return true; } return false; });
  const foret = Array.from({ length: 165 }, (_, i) => { const c = i % 2 ? 1 : -1, f = R() ** 1.7; return { x: c * ((c < 0 ? 17.5 : 12) + f * 62), z: R(0, LOOP), s: R(0.72, 1.32) * (1 + f * 0.35), sy: R(0.92, 1.25), a: R(0, 6.28), t: [R(0.0, 0.14), R(0.05, 0.35), R(0.72, 0.95)] }; }).filter(a => !cache(a));
  const ecorce = mat({ roughness: 1 });
  instances(sapin, ecorce, foret, { tuiles: PROCHES }); instances(sapinLoin, ecorce, foret, { tuiles: LOIN });
  const bouleaux = Array.from({ length: 15 }, (_, i) => { const c = i % 3 ? -1 : 1; return { x: c * R(c < 0 ? 14 : 13, 34), z: R(0, LOOP), s: R(0.75, 1.15), a: R(0, 6.28) }; }).filter(a => !cache(a));
  instances(feuillu, ecorce, bouleaux, { tuiles: [-1, 0, 1, 2] });
  // Une ombre douce au pied de chaque arbre.
  const pied = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paint(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(6,28,17,.78)"); q.addColorStop(0.55, "rgba(6,28,17,.42)"); q.addColorStop(1, "rgba(6,28,17,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) });
  instances(new THREE.PlaneGeometry(5.6, 7.4).rotateX(-PI / 2).translate(0.5, 0, -0.9), pied, [...foret, ...bouleaux].map(({ x, z, s }) => ({ x, z, s, y: -0.03 })), { tuiles: PROCHES, recoit: false });

  const roche = (() => { const g = new THREE.IcosahedronGeometry(0.72, 1), p = g.attributes.position, vus = new Map(), col = [], A = new THREE.Color(); for (let i = 0; i < p.count; i++) { const c = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; if (!vus.has(c)) vus.set(c, R(0.76, 1.18)); const k = vus.get(c); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.78, p.getZ(i) * k); } for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; A.set(y > 0.3 ? 0x6f7f55 : y > 0 ? 0x8d877a : 0x6a645a).multiplyScalar(R(0.88, 1.1)); for (let k = 0; k < 3; k++) col.push(A.r, A.g, A.b); } g.deleteAttribute("uv"); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
  instances(roche, mat(), Array.from({ length: 34 }, (_, i) => { const c = i % 2 ? 1 : -1, gros = i < 9; return { x: c * (gros ? R(8.4, 15) : R(6.4, 11)), y: gros ? 0.12 : 0.02, z: R(0, LOOP), s: gros ? R(0.8, 1.7) : R(0.16, 0.42), a: R(0, 6.28) }; }), { tuiles: PROCHES });

  // L'herbe, les fougeres et quelques fleurs, serrees pres de la route.
  const touffe = (n, l, h, bas, haut, ouvert) => { const pos = [], col = [], A = new THREE.Color(bas), B = new THREE.Color(haut); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + R(0, 0.6), r = R(0.02, 0.14), o = R(0.5, 1) * ouvert, H = h * R(0.65, 1), x = Math.cos(a) * r, z = Math.sin(a) * r, px = -Math.sin(a) * l, pz = Math.cos(a) * l; pos.push(x - px, 0, z - pz, x + px, 0, z + pz, x + Math.cos(a) * o, H, z + Math.sin(a) * o); col.push(A.r, A.g, A.b, A.r, A.g, A.b, B.r, B.g, B.b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, () => [0, 1, 0]).flat(), 3)); return g; };
  const verte = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  const semis = (n, a, b, s0, s1) => Array.from({ length: n }, (_, i) => { const c = i % 2 ? 1 : -1; return { x: c * (a + R() ** 1.8 * (b - a)), z: R(0, LOOP), s: R(s0, s1), a: R(0, 6.28) }; });
  instances(touffe(9, 0.035, 0.62, 0x1d4a2c, 0x9db65a, 0.26), verte, semis(1150, 6.1, 24, 0.55, 1.35), { tuiles: PROCHES });
  instances(touffe(8, 0.09, 0.5, 0x143c26, 0x3f8a4c, 0.62), verte, semis(130, 7.4, 26, 0.8, 1.7), { tuiles: PROCHES });
  instances((() => { const { pose, coule } = assembleur(); for (let k = 0; k < 5; k++) { const x = R(-0.4, 0.4), z = R(-0.4, 0.4), h = R(0.3, 0.55); pose(tube(0.012, 0.008, h, 4), 0x44743a, x, h / 2, z); pose(new THREE.OctahedronGeometry(0.075, 0), k % 2 ? 0xf3c84f : 0xf7efe0, x, h, z); } return coule(); })(), mat(), semis(60, 6.8, 17, 0.8, 1.4), { tuiles: PROCHES });

  // ---- Le bord de la route : poteaux, fils, glissiere, panneaux, cloture ----

  {
    const { pose, coule } = assembleur(), BOIS = 0x5b4532, FER = 0x8f9493, X = 9.4;
    const attache = [-0.95, -0.35, 0.95];
    for (let k = 0; k < 3; k++) {
      const z = 9 + k * 30;
      pose(tube(0.17, 0.12, 9.2, 8), BOIS, X, 4.5, z); pose(boite(2.4, 0.16, 0.14), 0x4c3928, X, 8.35, z); pose(boite(1.7, 0.13, 0.12), 0x4c3928, X, 7.55, z);
      barre(pose, V(X - 0.75, 8.3, z), V(X, 7.7, z), 0.03, FER); barre(pose, V(X + 0.75, 8.3, z), V(X, 7.7, z), 0.03, FER);
      for (const a of attache) { pose(tube(0.05, 0.035, 0.17, 8), 0x7fae9a, X + a, 8.52, z); }
      if (k === 1) { pose(tube(0.27, 0.27, 0.86, 14), 0x9aa09c, X - 0.42, 6.7, z); pose(tube(0.29, 0.29, 0.06, 14), 0x737a78, X - 0.42, 7.14, z); pose(boite(0.26, 0.4, 0.13), 0x77807c, X - 0.2, 1.5, z); }
      for (const a of attache) for (let i = 0; i < 9; i++) { const t0 = i / 9, t1 = (i + 1) / 9, y = t => 8.6 - 4 * 0.85 * t * (1 - t); barre(pose, V(X + a, y(t0), z + t0 * 30), V(X + a, y(t1), z + t1 * 30), 0.017, 0x15191a, 3); }
    }
    // La glissiere, dans la courbe du ravin.
    for (let z = 58; z <= 86; z += 4) { pose(boite(0.13, 0.95, 0.16), 0x6a5138, -6.45, 0.42, z); pose(boite(0.05, 0.12, 0.05), 0xe0632e, -6.31, 0.98, z); }
    for (const [y, h, p] of [[0.78, 0.09, 0.1], [0.67, 0.13, 0.05], [0.56, 0.09, 0.1]]) pose(boite(p, h, 30), 0xa9aead, -6.31 + (p - 0.05) / 2, y, 72);
    // La cloture de bois.
    for (let z = 2; z < 50; z += 3) { const p = R(-0.06, 0.06); pose(tube(0.09, 0.075, 1.25, 6), 0x6a5540, -11.6, 0.55, z, p, 0, R(-0.05, 0.05)); for (const y of [0.45, 0.92]) pose(boite(0.05, 0.13, 3.05), 0x7d664b, -11.52, y + R(-0.03, 0.03), z + 1.5, R(-0.02, 0.02)); }
    // Boites aux lettres.
    for (let k = 0; k < 3; k++) { const z = 53 + k * 0.62; pose(boite(0.09, 1.05, 0.09), BOIS, -7.3, 0.5, z); pose(boite(0.52, 0.24, 0.28), [0xb3261a, 0x2f6b50, 0xd8d2c2][k], -7.25, 1.14, z); pose(tube(0.14, 0.14, 0.52, 12), [0xb3261a, 0x2f6b50, 0xd8d2c2][k], -7.25, 1.26, z, 0, 0, PI / 2); pose(boite(0.02, 0.2, 0.05), 0xf0c14a, -7.1, 1.42, z + 0.16); }
    // Pattes des panneaux.
    const pattes = (x, z, h, e = 0) => { for (const s of e ? [-e, e] : [0]) pose(boite(0.09, h, 0.07), FER, x + s, h / 2, z); };
    pattes(7.5, 39, 3.6, 0.75); pattes(-7.4, 28, 2.7);
    // Les grandes affiches : charpente, passerelle et lampes.
    for (const [x, z, a] of [[19, 58, -0.42], [-20, 78, 0.34]]) { const c = Math.cos(a), s = Math.sin(a); for (const e of [-3, 0, 3]) { pose(boite(0.24, 7.4, 0.24), 0x3d3a38, x + e * c, 3.6, z - e * s + 0.22); barre(pose, V(x + e * c, 5.6, z - e * s + 0.3), V(x + e * c + s * 2, 0, z - e * s + 2.2), 0.08, 0x3d3a38); } pose(boite(8.6, 3.95, 0.14), 0x2b2927, x, 5.6, z + 0.06, 0, a); for (const y of [3.56, 7.64]) pose(boite(8.8, 0.13, 0.26), 0x6d6a65, x, y, z, 0, a); pose(boite(8.6, 0.06, 0.7), 0x4a4744, x - s * 0.5, 3.3, z - c * 0.5, 0, a); for (const e of [-2.8, 0, 2.8]) { barre(pose, V(x + e * c - s * 0.1, 7.7, z - e * s), V(x + e * c - s * 1, 8.2, z - e * s - c), 0.03, 0x55524d); pose(new THREE.ConeGeometry(0.2, 0.26, 10), 0x55524d, x + e * c - s, 8.15, z - e * s - c, 0.5, a, 0); } }
    instances(coule(), mat({ roughness: 0.75, metalness: 0.05 }), [{ x: 0, z: 0 }], { ombre: true, tuiles: [-1, 0, 1, 2] });

    // Les faces imprimees.
    const T = "'Barlow Condensed', Impact, sans-serif", BELLE = "Shrikhand, Georgia, serif";
    const vieux = (g, w, h, n = 700) => { for (let i = 0; i < n; i++) { g.fillStyle = R() < 0.5 ? "#00000016" : "#ffffff14"; g.fillRect(R(0, w), R(0, h), R(1, 5), R(1, 16)); } const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#0000"); q.addColorStop(1, "#00000048"); g.fillStyle = q; g.fillRect(0, 0, w, h); };
    const face = (l, h, x, y, z, a, map, lueur = 0) => { const g = new THREE.PlaneGeometry(l, h).rotateY(PI); const m = new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissiveMap: lueur ? map : null, emissive: lueur ? 0xffffff : 0, emissiveIntensity: lueur }); instances(g, m, [{ x, y, z, a }], { tuiles: [-1, 0, 1, 2] }); };
    face(8.4, 3.8, 19, 5.6, 57.94, -0.42, paint(1024, 463, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#5a0e15"); q.addColorStop(1, "#1d3f31"); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.save(); g.translate(w * 0.79, h * 0.52); for (let k = 0; k < 24; k++) { g.fillStyle = k % 2 ? "#e9b949" : "#8c1a16"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 175, k * PI / 12, (k + 1) * PI / 12); g.fill(); } g.fillStyle = "#fff6dc"; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill(); g.fillStyle = "#c22c1e"; g.font = `400 190px ${BELLE}`; g.textAlign = "center"; g.fillText("7", -6, 66); g.restore();
      g.textAlign = "left"; g.fillStyle = "#fff6dc"; g.font = `400 118px ${BELLE}`; g.fillText("Les Sept", 52, 168); g.fillText("Larmes", 52, 288); g.fillStyle = "#f2cf74"; g.font = `700 58px ${T}`; g.fillText("CASINO · OUVERT DÈS 16 H", 56, 392); vieux(g, w, h);
    }), 0.34);
    face(8.4, 3.8, -20, 5.6, 77.94, 0.34, paint(1024, 463, (g, w, h) => {
      g.fillStyle = "#e8c376"; g.fillRect(0, 0, w, h); g.fillStyle = "#7c1a12"; g.fillRect(0, h - 96, w, 96);
      g.fillStyle = "#14231b"; g.font = `400 150px ${BELLE}`; g.textAlign = "left"; g.fillText("Clé d’or", 50, 190); g.font = `700 62px ${T}`; g.fillText("CHEZ SACHA · SEPT VÉHICULES", 54, 296); g.fillStyle = "#fff6dc"; g.font = `700 54px ${T}`; g.fillText("ON LIVRE SUR LE PARVIS", 54, h - 30);
      g.strokeStyle = "#14231b"; g.lineWidth = 24; g.beginPath(); g.arc(820, 130, 56, 0, 7); g.stroke(); g.beginPath(); g.moveTo(820, 186); g.lineTo(820, 336); g.moveTo(820, 330); g.lineTo(880, 330); g.moveTo(820, 282); g.lineTo(866, 282); g.stroke(); vieux(g, w, h);
    }), 0.22);
    face(2.6, 1.15, 7.5, 3, 38.95, 0, paint(512, 226, (g, w, h) => { g.fillStyle = "#16613f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 18); g.stroke(); g.fillStyle = "#fff"; g.font = `700 82px ${T}`; g.textAlign = "left"; g.fillText("Hyland Point", 34, 98); g.fillText("Motel", 34, 188); g.textAlign = "right"; g.fillText("2", w - 34, 98); g.fillText("3", w - 34, 188); vieux(g, w, h, 160); }), 0.14);
    face(0.86, 0.86, -7.4, 2.45, 27.95, PI / 4 * 0, paint(200, 200, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = "#f3f0e6"; g.fillRect(0, 0, w, w); g.strokeStyle = "#1b1b1b"; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, w - 18); g.fillStyle = "#1b1b1b"; g.textAlign = "center"; g.font = `700 42px ${T}`; g.fillText("MAXIMUM", w / 2, 58); g.font = `700 126px ${T}`; g.fillText("50", w / 2, 172); vieux(g, w, w, 60); }));
  }

  // ---- Les traces des chenilles, derriere le char ----

  const trace = paint(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = "#14120fb0"; g.fillRect(3, y + 2, w - 6, 8); g.fillStyle = "#14120f55"; g.fillRect(3, y + 10, w - 6, 6); } });
  trace.wrapT = THREE.RepeatWrapping; trace.repeat.set(1, 9);
  const traces = [];
  for (const x of [-1.42, 1.42]) {
    const g = new THREE.PlaneGeometry(0.62, 34, 1, 12).rotateX(-PI / 2), c = [];
    for (let i = 0; i < g.attributes.position.count; i++) c.push(1, 1, 1, clamp((g.attributes.position.getZ(i) + 17) / 34, 0, 1) ** 1.3 * 0.8);
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: trace, transparent: true, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, 0.012, -3 - 17); m.renderOrder = 1;
    road.add(m); traces.push(m);
  }

  // ---- Les corneilles de Corvo ----

  const aile = new THREE.BufferGeometry(); aile.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.16, 0.62, 0.02, 0.1, 0, 0, -0.16, 0.62, 0.02, 0.1, 1.15, 0, -0.2, 0, 0, -0.16, 0.62, 0.02, 0.1, 1.02, 0, -0.32, 0.5, 0, -0.24], 3)); aile.computeVertexNormals();
  const noir = new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.6, side: THREE.DoubleSide }), N = 7;
  const ailes = new THREE.InstancedMesh(aile, noir, N * 2);
  const corps = new THREE.InstancedMesh((() => { const { pose, coule } = assembleur(); pose(new THREE.OctahedronGeometry(0.13, 1), 0x0b0d10, 0, 0, 0, 0, 0, 0, [0.8, 0.75, 2.5]); pose(new THREE.OctahedronGeometry(0.09, 1), 0x0b0d10, 0, 0.05, 0.36); pose(new THREE.ConeGeometry(0.03, 0.14, 5), 0x2a2a2c, 0, 0.04, 0.49, PI / 2); pose(boite(0.16, 0.015, 0.24), 0x0b0d10, 0, 0, -0.4); return coule(); })(), new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.6 }), N);
  ailes.frustumCulled = corps.frustumCulled = false;
  road.add(ailes, corps);
  const vol = Array.from({ length: N }, () => ({ r: R(9, 20), h: R(11, 17), v: R(0.13, 0.2), p: R(0, 6.28), b: R(6, 8.5), cx: R(-12, -4), cz: R(30, 46) }));
  const M = new THREE.Matrix4(), Mi = new THREE.Matrix4();
  function corneilles(T) {
    vol.forEach((o, i) => {
      const a = o.p + T * o.v, plane = Math.sin(T * 0.7 + o.p * 3) > 0.25 ? 0.12 : 1, b = Math.sin(T * o.b + o.p) * 0.75 * plane + 0.14;
      d.position.set(o.cx + Math.cos(a) * o.r, o.h + Math.sin(T * 0.5 + o.p) * 0.8, o.cz + Math.sin(a) * o.r * 0.7); d.rotation.set(0, -a, -0.32); d.scale.setScalar(1.25); d.updateMatrix();
      corps.setMatrixAt(i, d.matrix); M.copy(d.matrix);
      d.position.set(0.05, 0.03, 0); d.rotation.set(0, 0, b); d.scale.set(1, 1, 1); d.updateMatrix(); ailes.setMatrixAt(i * 2, Mi.multiplyMatrices(M, d.matrix));
      d.position.set(-0.05, 0.03, 0); d.rotation.set(0, 0, -b); d.scale.set(-1, 1, 1); d.updateMatrix(); ailes.setMatrixAt(i * 2 + 1, Mi.multiplyMatrices(M, d.matrix));
    });
    ailes.instanceMatrix.needsUpdate = corps.instanceMatrix.needsUpdate = true;
  }
  corneilles(2);

  return {
    avance(dt, T, parcouru) {
      temps.value = T;
      for (const m of traces) m.material.map.offset.y = -parcouru / 34 * 9 % 1;
      if (!calm) corneilles(T);
    }
  };
}
