// Le coffre de la Banque Meridian, mene par le defilement. u va de 0 (la section arrive) a 1 (elle s'en va) :
// on s'approche, la foreuse traverse la porte, on passe par le trou, puis le butin apparait.
import * as THREE from "three";

export function coffre({ part, flat, paint, ease, rnd, calm, billMat, envelopeArt, boom, hum }) {
  const seg = (t, a, b) => ease((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
  const metal = (color, roughness = 0.34, metalness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const smooth = (color, more) => flat(color, { flatShading: false, roughness: 0.6, ...more });
  const [DRILL, THROUGH] = window.banque?.forage || [0.2, 0.48];
  const Y = 2.7, R = 2.3, HOLE = 1.3, LONG = 3.1, FACE = 0.5, ROOM = { x: 5.5, y: 6.4, front: -0.75, back: -12.75 };
  const root = new THREE.Group(), d = new THREE.Object3D();
  const lathe = (r, r2, long, mat, z, sides = 48) => { const m = part(new THREE.CylinderGeometry(r2, r, long, sides), mat, 0, 0, z); m.rotation.x = Math.PI / 2; return m; };
  // list : [x, y, z, rotation y, echelle]
  const many = (geo, mat, list) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, turn = 0, s = 1], i) => { d.position.set(x, y, z); d.rotation.set(0, turn, 0); d.scale.setScalar(s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  };
  const steel = metal(0xaab7b0), dark = metal(0x4a5a53, 0.45), brass = metal(0xd9a93c, 0.3);
  const cash = smooth(0xffffff, { map: paint(128, 64, (g, w, h) => { g.fillStyle = "#86c594"; g.fillRect(0, 0, w, h); g.fillStyle = "#6fae7e"; for (let y = 4; y < h; y += 8) g.fillRect(0, y, w, 3); g.fillStyle = "#fff3d0"; g.fillRect(48, 0, 32, h); }), emissive: 0x10301b });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc64a, metalness: 0.75, roughness: 0.28, emissive: 0x5a3800 });

  // ---- La facade ----

  const wallShape = new THREE.Shape([new THREE.Vector2(-22, 0), new THREE.Vector2(22, 0), new THREE.Vector2(22, 13), new THREE.Vector2(-22, 13)]);
  wallShape.holes.push(new THREE.Path().absarc(0, Y, R, 0, Math.PI * 2, true));
  const wall = part(new THREE.ExtrudeGeometry(wallShape, { depth: 0.7, bevelEnabled: false, curveSegments: 64 }), smooth(0x1c4635, { roughness: 0.8 }), 0, 0, -0.7);
  const slabs = paint(256, 256, (g, w) => { for (const [x, y] of [[0, 0], [1, 1], [1, 0], [0, 1]]) { g.fillStyle = (x + y) % 2 ? "#2b5a45" : "#1b4030"; g.fillRect(x * w / 2, y * w / 2, w / 2, w / 2); } });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  slabs.repeat.set(24, 24);
  const floor = part(new THREE.CircleGeometry(46, 48), new THREE.MeshStandardMaterial({ map: slabs, roughness: 0.38, metalness: 0.15 }));
  floor.rotation.x = -Math.PI / 2;
  root.add(floor, wall, part(new THREE.TorusGeometry(R + 0.1, 0.16, 12, 72), brass, 0, Y, 0.02), part(new THREE.TorusGeometry(R + 0.62, 0.07, 10, 72), dark, 0, Y, 0.02));
  root.add(many(new THREE.SphereGeometry(0.09, 10, 8), brass, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [Math.cos(a) * (R + 0.37), Y + Math.sin(a) * (R + 0.37), 0.04]; })));
  root.add(many(new THREE.BoxGeometry(0.7, 13, 0.5), smooth(0x15382a), [-13, -9.4, -6.4, 6.4, 9.4, 13].map(x => [x, 6.5, 0.1])));
  // Boiserie, filet de laiton et appliques de chaque cote.
  const dado = smooth(0x3a2413, { roughness: 0.45 }), lamp = new THREE.MeshBasicMaterial({ color: 0xffe2a4, toneMapped: false }), halo = new THREE.SpriteMaterial({ map: paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,205,120,.75)"); r.addColorStop(1, "rgba(255,205,120,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (const side of [-1, 1]) {
    root.add(part(new THREE.BoxGeometry(18.8, 1.5, 0.16), dado, side * 12.8, 0.75, 0.08), part(new THREE.BoxGeometry(18.8, 0.09, 0.24), brass, side * 12.8, 1.52, 0.12));
    for (const x of [7.9, 11.2]) {
      const glow = new THREE.Sprite(halo);
      glow.position.set(side * x, 4.3, 0.5);
      glow.scale.setScalar(3.4);
      root.add(part(new THREE.CylinderGeometry(0.2, 0.13, 0.7, 20), lamp, side * x, 4.3, 0.3, false), part(new THREE.BoxGeometry(0.3, 0.16, 0.34), brass, side * x, 3.86, 0.17), glow);
    }
  }
  const name = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.9), new THREE.MeshBasicMaterial({ transparent: true, map: paint(2176, 306, (g, w, h) => { g.font = "700 250px 'Barlow Condensed', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f2cf74"; g.fillText("BANQUE MERIDIAN", w / 2, h / 2 + 10); }) }));
  name.position.set(0, 6.35, 0.1);
  root.add(name);
  const siren = new THREE.MeshStandardMaterial({ color: 0x5a120b, emissive: 0xff2a14, emissiveIntensity: 0, roughness: 0.3 });
  for (const x of [-4.4, 4.4]) { const bulb = part(new THREE.SphereGeometry(0.26, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), siren, x, 5, 0.14, false); bulb.rotation.x = Math.PI / 2; root.add(bulb, lathe(0.34, 0.34, 0.12, dark, 0).translateX(x).translateZ(-5).translateY(0.08)); }

  // ---- La porte : tout ce qui touche au foret disparait, et le bord coupe rougit ----

  const cut = { tip: { value: 9 }, heat: { value: 0 } };
  const carve = s => {
    s.uniforms.uTip = cut.tip;
    s.uniforms.uHeat = cut.heat;
    s.vertexShader = "varying vec3 vCut;\n" + s.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvCut = (modelMatrix * vec4(transformed, 1.)).xyz;");
    s.fragmentShader = "uniform float uTip, uHeat;\nvarying vec3 vCut;\n" + s.fragmentShader
      .replace("#include <clipping_planes_fragment>", "float gap = length(vCut.xy - vec2(0., 2.7)) - 1.3 * clamp((vCut.z - uTip) / 3.1, 0., 1.);\nif (gap < 0.) discard;\n#include <clipping_planes_fragment>")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(3., .62, .05) * uHeat * step(uTip, vCut.z) * pow(1. - clamp(gap / .5, 0., 1.), 3.);");
  };
  const cuttable = m => { const c = m.clone(); c.side = THREE.DoubleSide; c.onBeforeCompile = carve; return c; };
  const plate = cuttable(steel), shade = cuttable(dark), trim = cuttable(brass), door = new THREE.Group();
  door.position.set(0, Y, 0.16);
  door.add(lathe(R - 0.05, R - 0.05, 0.5, plate, 0, 64), lathe(R * 0.86, R * 0.86, 0.12, shade, 0.29, 64), lathe(R * 0.36, R * 0.36, 0.2, plate, 0.4), part(new THREE.TorusGeometry(R * 0.86, 0.05, 10, 72), trim, 0, 0, 0.35), lathe(R * 0.8, R * 0.8, 0.08, shade, -0.27, 64));
  for (let i = 0; i < 10; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = i / 10 * Math.PI * 2;
    arm.add(part(new THREE.CylinderGeometry(0.1, 0.1, 0.95, 14), plate, 0, 1.36, 0.44), part(new THREE.BoxGeometry(0.34, 0.2, 0.2), trim, 0, 1.2, 0.42));
    door.add(arm);
  }
  door.add(part(new THREE.TorusGeometry(0.66, 0.07, 12, 48), trim, 0, 0, 0.66), lathe(0.17, 0.17, 0.24, trim, 0.66));
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Group();
    s.position.z = 0.66;
    s.rotation.z = i / 5 * Math.PI * 2;
    s.add(part(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 10), trim, 0, 0.45, 0), part(new THREE.SphereGeometry(0.11, 14, 10), trim, 0, 0.92, 0));
    door.add(s);
  }
  // La tranche du trou : acier, cuivre et beton.
  const layers = new THREE.MeshStandardMaterial({ side: THREE.BackSide, metalness: 0.5, roughness: 0.45, emissive: 0xff5a12, emissiveIntensity: 0, map: paint(16, 128, (g, w, h) => { ["#b9c4be", "#59665f", "#c77b3a", "#8d8877", "#59665f", "#b9c4be"].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 6, w, h / 6 + 1); }); }) });
  const bore = part(new THREE.CylinderGeometry(HOLE, HOLE, 0.72, 72, 1, true), layers, 0, Y, 0.13, false);
  bore.rotation.x = Math.PI / 2;
  root.add(door, bore);

  // ---- La foreuse : son axe vise le centre de la porte, la pointe du foret est a l'origine ----

  const rig = new THREE.Group(), tool = new THREE.Group(), bit = new THREE.Group();
  {
    const paintwork = smooth(0xd9701c, { roughness: 0.42, metalness: 0.2 }), black = smooth(0x18211d), carbide = metal(0xc9d2cc, 0.25);
    const core = part(new THREE.ConeGeometry(HOLE - 0.13, LONG, 48), metal(0x6b7771, 0.38), 0, 0, LONG / 2);
    core.rotation.x = -Math.PI / 2;
    bit.add(core);
    const flute = (phase, turns = 4.5, steps = 230) => {
      const p = [], at = (t, r, z) => { const a = t * turns * Math.PI * 2 + phase; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
      const ring = i => { const t = i / steps, r = (HOLE - 0.14) * t, w = 0.03 + t * 0.1; return [at(t, r, t * LONG - w), at(t, r + Math.min(0.14, t * 0.5), t * LONG), at(t, r, t * LONG + w)]; };
      for (let i = 1; i < steps; i++) { const a = ring(i), b = ring(i + 1); for (const k of [0, 1]) p.push(...a[k], ...a[k + 1], ...b[k], ...a[k + 1], ...b[k + 1], ...b[k]); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.computeVertexNormals();
      return g;
    };
    const edge = metal(0xe2e8e3, 0.24, 0.9);
    edge.side = THREE.DoubleSide;
    for (const a of [0, Math.PI]) bit.add(part(flute(a), edge));
    bit.add(lathe(0.98, 0.98, 1.35, carbide, LONG + 0.6), many(new THREE.BoxGeometry(0.16, 0.16, 0.9), black, Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * 0.98, Math.sin(i * Math.PI / 4) * 0.98, LONG + 0.65])));
    const hazard = smooth(0xffffff, { map: paint(512, 64, (g, w, h) => { g.fillStyle = "#f2c230"; g.fillRect(0, 0, w, h); g.fillStyle = "#18211d"; for (let x = -64; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.fill(); } }) });
    tool.add(bit, lathe(1.18, 1.18, 0.35, black, 4.6), lathe(1.24, 1.24, 0.42, hazard, 4.95), lathe(1.16, 1.16, 1.9, paintwork, 6.05), lathe(1.16, 0.8, 0.5, black, 7.2), lathe(0.5, 0.5, 0.4, paintwork, 7.6));
    for (let i = 0; i < 12; i++) { const fin = new THREE.Group(); fin.rotation.z = i / 12 * Math.PI * 2; fin.add(part(new THREE.BoxGeometry(0.09, 0.16, 1.5), black, 0, 1.2, 6.05)); tool.add(fin); }
    for (const z of [5.3, 6.8]) tool.add(part(new THREE.BoxGeometry(3.3, 0.24, 0.3), black, 0, -0.95, z));
    const rail = [], leg = [], foot = [];
    for (const x of [-1.55, 1.55]) { rail.push([x, 0, 5.4]); for (const z of [1.9, 5.4, 8.9]) { leg.push([x, -1.33, z]); foot.push([x, -Y + 0.09, z]); } }
    rig.add(tool, many(new THREE.BoxGeometry(0.2, 0.24, 7.6), steel, rail.map(([x, , z]) => [x, -1.2, z])), many(new THREE.BoxGeometry(0.2, 1.45, 0.2), paintwork, leg.map(([x, , z]) => [x, -1.95, z])), many(new THREE.BoxGeometry(0.62, 0.18, 0.62), black, foot));
    for (const z of [1.9, 8.9]) rig.add(part(new THREE.BoxGeometry(3.1, 0.14, 0.14), steel, 0, -2.3, z));
    rig.position.y = Y;
    root.add(rig);
  }

  // Etincelles, fumee et billets.
  const SPARKS = 230, spark = Array.from({ length: SPARKS }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), life: 0 }));
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 1), new THREE.MeshBasicMaterial({ color: 0xffc061, toneMapped: false, fog: false }), SPARKS);
  sparks.frustumCulled = false;
  const dot = paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const smoke = Array.from({ length: 18 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xb7ad97, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { at: i / 18, x: rnd(-1, 1), z: rnd(0.4, 1.6), turn: rnd(-1, 1) }; root.add(s); return s; });
  const BILLS = 130, seeds = Array.from({ length: BILLS }, () => [Math.random(), rnd(-1, 1), rnd(-1, 1), rnd(0.12, 0.24), rnd(1, 4)]);
  const flying = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.3), billMat, BILLS);
  flying.frustumCulled = false;
  root.add(sparks, flying);

  // ---- L'interieur ----

  const inside = new THREE.Group(), bag = new THREE.Group(), fan = new THREE.Group(), letters = [];
  {
    const deep = ROOM.front - ROOM.back, mid = (ROOM.front + ROOM.back) / 2;
    const room = part(new THREE.BoxGeometry(ROOM.x * 2, ROOM.y, deep), new THREE.MeshStandardMaterial({ color: 0x2a5743, roughness: 0.75, side: THREE.BackSide }), 0, ROOM.y / 2 - 0.02, mid, false);
    room.receiveShadow = true;
    const tiles = paint(256, 256, (g, w) => { for (const [x, y] of [[0, 0], [1, 1], [1, 0], [0, 1]]) { g.fillStyle = (x + y) % 2 ? "#e6d6a6" : "#2a5a45"; g.fillRect(x * w / 2, y * w / 2, w / 2, w / 2); } });
    tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
    tiles.repeat.set(5, 5.5);
    const ground = part(new THREE.PlaneGeometry(ROOM.x * 2, deep), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.32, metalness: 0.1 }), 0, 0.012, mid);
    ground.rotation.x = -Math.PI / 2;
    const carpet = part(new THREE.PlaneGeometry(2.4, 5.4), smooth(0x6f160d, { roughness: 0.95 }), 0, 0.022, -3.5);
    carpet.rotation.x = -Math.PI / 2;
    inside.add(room, ground, carpet);

    // Les murs de casiers : quelques tiroirs sont restes ouverts.
    const boxes = [], knobs = [], bars = [], bricks = [];
    for (const side of [-1, 1]) for (let row = 0; row < 9; row++) for (let col = 0; col < 12; col++) {
      const open = Math.random() < 0.09 ? rnd(0.25, 0.55) : 0, x = side * (ROOM.x - 0.22 - open), y = 0.5 + row * 0.66, z = -1.5 - col * 0.95;
      boxes.push([x, y, z]);
      knobs.push([x - side * 0.33, y, z]);
      if (open) bricks.push([x + side * 0.05, y + 0.34, z, 0.2, 0.9]);
    }
    inside.add(many(new THREE.BoxGeometry(0.62, 0.58, 0.87), metal(0x7f918a, 0.42, 0.7), boxes), many(new THREE.BoxGeometry(0.05, 0.09, 0.3), brass, knobs));

    // Les lingots, les palettes de liasses et les tablettes du fond.
    const ingot = new THREE.BoxGeometry(0.46, 0.2, 0.92), pos = ingot.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setXYZ(i, pos.getX(i) * 0.76, pos.getY(i), pos.getZ(i) * 0.88);
    ingot.computeVertexNormals();
    for (const [cx, cz] of [[-3.5, -5.2], [3.5, -8.8]]) for (let l = 0; l < 6; l++) for (let i = 0; i < 6 - l; i++) for (let k = 0; k < 2; k++) bars.push([cx + (i - (5 - l) / 2) * 0.49, 0.34 + l * 0.205, cz + (k - 0.5) * 0.97]);
    for (const [cx, cz] of [[3.6, -5.2], [-3.6, -8.8]]) for (let l = 0; l < 9; l++) for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) if (l < 7 || (i + k) % 3) bricks.push([cx + (i - 1.5) * 0.53, 0.32 + l * 0.17, cz + (k - 2) * 0.29, rnd(-0.05, 0.05)]);
    for (let s = 0; s < 3; s++) {
      inside.add(part(new THREE.BoxGeometry(9.4, 0.12, 1), smooth(0x5b3d17), 0, 1.1 + s * 1.45, -12.15), part(new THREE.BoxGeometry(9.4, 0.05, 0.06), brass, 0, 1.12 + s * 1.45, -11.65));
      for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.02, y = 1.26 + s * 1.45; if ((i + s) % 2) for (let l = 0; l < 3; l++) for (let k = 0; k < 3 - l; k++) bars.push([x + (k - (2 - l) / 2) * 0.32, y + l * 0.135, -12.1, 0, 0.66]); else for (let l = 0; l < 5; l++) bricks.push([x, y - 0.01 + l * 0.17, -12.05, rnd(-0.12, 0.12)]); }
    }
    inside.add(many(ingot, gold, bars), many(new THREE.BoxGeometry(0.5, 0.16, 0.27), cash, bricks), many(new THREE.BoxGeometry(3.1, 0.2, 2.2), smooth(0x7a5426), [[-3.5, 0.13, -5.2], [3.5, 0.13, -8.8], [3.6, 0.13, -5.2], [-3.6, 0.13, -8.8]]));
    inside.add(many(new THREE.BoxGeometry(5, 0.07, 0.34), new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false }), [-3, -6.5, -10].map(z => [0, ROOM.y - 0.08, z])));

    // Le sac, ouvert sur la table.
    const canvas = smooth(0x1b2723, { roughness: 0.85 }), strap = smooth(0xc22c1e);
    inside.add(part(new THREE.BoxGeometry(4.4, 0.14, 2), smooth(0x5b3d17, { roughness: 0.4 }), 0, 1, -7.4), part(new THREE.BoxGeometry(4.46, 0.05, 2.06), brass, 0, 0.94, -7.4), part(new THREE.BoxGeometry(4.1, 0.02, 1.7), smooth(0x124b32, { roughness: 1 }), 0, 1.075, -7.4), many(new THREE.CylinderGeometry(0.09, 0.07, 0.94, 14), brass, [[-2, 0.47, -6.6], [2, 0.47, -6.6], [-2, 0.47, -8.2], [2, 0.47, -8.2]]));
    const body = part(new THREE.CapsuleGeometry(0.56, 1.15, 10, 28), canvas);
    body.rotation.z = Math.PI / 2;
    body.scale.set(0.86, 1, 1);
    const mouth = part(new THREE.CapsuleGeometry(0.3, 0.95, 6, 20), smooth(0x080d0b), 0, 0.3, 0.02, false);
    mouth.rotation.z = Math.PI / 2;
    mouth.scale.set(0.75, 1, 1.05);
    bag.add(body, mouth);
    for (const x of [-0.42, 0.42]) { const s = part(new THREE.TorusGeometry(0.545, 0.05, 8, 40), strap, x, 0, 0); s.rotation.y = Math.PI / 2; s.scale.y = 0.9; bag.add(s); }
    for (const z of [-0.34, 0.34]) { const h = part(new THREE.TorusGeometry(0.42, 0.045, 8, 30, Math.PI), strap, 0, 0.36, z); h.rotation.x = z * 1.5; bag.add(h); }
    bag.add(many(new THREE.BoxGeometry(0.5, 0.16, 0.27), cash, Array.from({ length: 15 }, (_, i) => [((i % 5) - 2) * 0.27, 0.4 + Math.floor(i / 5) * 0.09 + rnd(0, 0.1), rnd(-0.14, 0.14), rnd(-0.9, 0.9), 0.8])));
    bag.position.set(0, 1.55, -7.4);
    bag.scale.setScalar(1.15);
    for (let i = 0; i < 5; i++) {
      const m = part(new THREE.BoxGeometry(0.86, 0.57, 0.035), new THREE.MeshStandardMaterial({ map: envelopeArt(i === 4), roughness: 0.6, color: i === 4 ? 0xffffff : 0xd8cfb8, emissive: i === 4 ? 0x3a0805 : 0 }));
      letters.push(m);
      fan.add(m);
    }
    fan.position.set(0, 2, -7);
    inside.add(bag, fan);
    root.add(inside);
  }

  // ---- Le film ----

  // u, position de l'oeil, point vise, place a l'ecran.
  const keys = [
    [0, -6.5, 3.6, 20, 0, 3.4, 0, 0.17], [0.08, -3, 3.1, 13.4, 0, 3.1, 0, 0.17], [0.14, -1.6, 2.9, 10.4, 0, 2.8, 0, 0.15], [0.21, -5, 3.1, 8.4, 0, 2.6, 1.3, 0.12],
    [0.34, -5.6, 3.6, 6.2, 0, 2.6, 1.2, 0.11], [0.46, -5.6, 2.3, 6, 0, 2.7, 0.9, 0.11], [0.54, -0.5, 2.8, 7.4, 0, 2.7, 0, 0.05], [0.6, 0, 2.7, 2.6, 0, 2.6, -4, 0],
    [0.66, 0, 2.66, -1.5, 0, 2.1, -7, 0.1], [0.74, -0.5, 2.7, -2.5, 0, 1.95, -7.4, 0.19], [0.86, 0.5, 2.6, -2.9, 0, 2.05, -7.4, 0.19], [1, 0.8, 2.9, -2.2, 0, 2, -7.4, 0.19]
  ];
  const slope = keys.map((k, i) => k.map((v, c) => i && i < keys.length - 1 ? (keys[i + 1][c] - keys[i - 1][c]) / (keys[i + 1][0] - keys[i - 1][0]) : 0));
  const path = (u, out) => {
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], t = Math.min(1, Math.max(0, (u - a[0]) / h)), t2 = t * t, t3 = t2 * t;
    for (let c = 1; c < 8; c++) out[c] = (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * slope[i][c] + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * h * slope[i + 1][c];
    return out;
  };
  // Trois etapes, comme dans le jeu : la plaque, le mecanisme, les gonds. Entre deux, la meche recule et refroidit.
  const depth = [1, -0.2, -1.7, -3.45], STEP = (THROUGH - DRILL) / 3;
  function drilling(u) {
    const at = Math.min(2, Math.max(0, Math.floor((u - DRILL) / STEP))), t = (u - DRILL - at * STEP) / STEP;
    const tip = u < DRILL ? depth[0] : mix(depth[at], depth[at + 1], seg(t, 0, 0.8));
    const rest = at < 2 ? Math.sin(Math.min(1, Math.max(0, (t - 0.8) / 0.2)) * Math.PI) * 0.5 : 0;
    return { tip, back: u < DRILL ? 0 : rest, bite: u >= DRILL && u < THROUGH && t < 0.86 ? 1 : 0 };
  }
  const film = { eye: new THREE.Vector3(), look: new THREE.Vector3(), popAt: new THREE.Vector3(), popColor: new THREE.Color(), sx: 0, sy: 0, fov: 38, pop: 0, hemi: 0.5, key: [-5, 9, 10], gyro: 0, gyroColor: new THREE.Color(), shake: 0 };
  const red = new THREE.Color(0xff2a18), blue = new THREE.Color(0x2a66ff), warm = new THREE.Color(0xffc672), hot = new THREE.Color(0xff8a2e), f = [], to = new THREE.Vector3();
  let spin = 0, power = 0, next = 0, last = 0;

  function drive(dt, clock, u, tall, aspect) {
    const { tip, back, bite } = drilling(u), gone = seg(u, THROUGH + 0.012, THROUGH + 0.085), here = seg(u, 0.1, 0.185);
    const opened = seg(u, THROUGH - 0.012, THROUGH + 0.05), within = seg(u, 0.6, 0.67), far = u < DRILL ? (1 - seg(u, 0.17, DRILL)) * 0.9 : 0;
    if (last < THROUGH && u >= THROUGH) boom(0.6, 34, 1.4);
    last = u;

    // La foreuse arrive par la droite, travaille, puis repart.
    power = calm ? 0 : mix(power, bite, 1 - Math.exp(-7 * dt));
    spin += dt * (calm ? 0 : (here > 0.6 && gone < 0.5 ? 3 : 0) + power * 20);
    bit.rotation.z = -spin;
    rig.visible = here > 0.001 && gone < 0.999;
    rig.position.x = (1 - here) * 15 + gone * 15;
    tool.position.z = tip + back + far + gone * 3.4 + (calm ? 0 : Math.sin(clock * 90) * 0.012 * power);
    tool.position.y = calm ? 0 : Math.sin(clock * 73) * 0.012 * power;
    cut.tip.value = u < DRILL ? 9 : tip;
    cut.heat.value = u < DRILL ? 0 : mix(0.45 + power * 0.75, 0.16, seg(u, THROUGH, 0.62));
    layers.emissiveIntensity = mix(1.1, 0.12, seg(u, THROUGH, 0.62));
    bore.visible = tip < -2;
    siren.emissiveIntensity = u > DRILL ? (calm ? 1.5 : 1.6 + Math.sin(clock * 6) * 1.4) : 0;
    hum(power);

    // Le contact entre le foret et la plaque crache des etincelles.
    const contact = HOLE * Math.min(1, Math.max(0.05, (FACE - tip) / LONG));
    if (power > 0.3) for (let i = Math.min(12, Math.round(dt * 380 * power)); i--;) {
      const s = spark[next++ % SPARKS], a = rnd(0, Math.PI * 2), fast = rnd(3, 9);
      s.p.set(Math.cos(a) * contact, Y + Math.sin(a) * contact, FACE + 0.06);
      s.v.set(Math.sin(a) * fast + Math.cos(a) * rnd(1, 4), -Math.cos(a) * fast + Math.sin(a) * rnd(1, 4), rnd(1.5, 7));
      s.life = rnd(0.35, 0.95);
    }
    spark.forEach((s, i) => {
      if (s.life > 0) {
        s.life -= dt;
        s.v.y -= 13 * dt;
        s.p.addScaledVector(s.v, dt);
        if (s.p.y < 0.03 && s.v.y < 0) { s.p.y = 0.03; s.v.y *= -0.35; s.v.x *= 0.6; s.v.z *= 0.6; }
      }
      d.position.copy(s.p);
      d.lookAt(to.copy(s.p).add(s.v));
      const k = Math.min(1, Math.max(0, s.life * 3));
      d.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k * Math.min(0.42, s.v.length() * 0.04)));
      d.updateMatrix();
      sparks.setMatrixAt(i, d.matrix);
    });
    sparks.instanceMatrix.needsUpdate = true;
    const haze = Math.max(power * 0.55, Math.sin(opened * Math.PI) * 0.8);
    for (const s of smoke) {
      const w = s.userData, t = (w.at + clock * 0.32) % 1;
      s.visible = haze > 0.02;
      s.position.set(w.x * (0.6 + t * 1.6), Y + 0.6 + t * 3, 0.7 + w.z * t * 1.6);
      s.scale.setScalar(0.8 + t * 2.6);
      s.material.opacity = Math.sin(t * Math.PI) * 0.24 * haze;
      s.material.rotation = clock * w.turn * 0.3;
    }

    // Les billets sortent par le trou, puis retombent doucement dans la salle.
    const rush = opened * (1 - seg(u, 0.57, 0.63));
    flying.visible = opened > 0.01;
    seeds.forEach(([p, x, y, speed, turn], i) => {
      const v = (p + (calm ? 0 : clock * speed * (i < 80 ? 1 : 0.35))) % 1;
      if (i < 80) { d.position.set(x * (0.5 + v * 3.4), Y + y * (0.5 + v * 1.9) + Math.sin(clock + i) * 0.1, mix(-2, 9, v)); d.scale.setScalar(Math.max(0.0001, rush * Math.sin(v * Math.PI))); }
      else { d.position.set(x * 4.4 + Math.sin(clock * 0.7 + i) * 0.3, 6 - v * 5.9, -7.4 + y * 3.6); d.scale.setScalar(Math.max(0.0001, within * Math.min(1, Math.sin(v * Math.PI) * 3) * 0.8)); }
      d.rotation.set(clock * turn * 0.6 + i, clock * turn * 0.4, i);
      d.updateMatrix();
      flying.setMatrixAt(i, d.matrix);
    });
    flying.instanceMatrix.needsUpdate = true;

    // Quatre enveloppes montent du sac, en eventail. La cinquieme, rouge, vient se placer devant.
    letters.forEach((m, i) => {
      const k = seg(u, 0.715 + i * 0.014, 0.765 + i * 0.016), side = i === 4 ? 0 : i - 1.5, last5 = i === 4 ? 1 : 0;
      m.visible = k > 0.001;
      m.position.set(side * 0.92 * k, mix(-0.3, 1.12 - side * side * 0.14 - last5 * 0.2, k) + (calm ? 0 : Math.sin(clock * 1.3 + i) * 0.035), mix(-0.3, i * 0.02, k) + last5 * 0.7 * k);
      m.rotation.set(-0.08, -side * 0.1 + (1 - k) * 3, (last5 * 0.05 - side * 0.11) * k);
      m.scale.setScalar(Math.max(0.001, k * (1 + last5 * 0.12)));
    });
    fan.scale.setScalar(tall ? 0.6 : 1);
    bag.scale.setScalar(tall ? 1 : 1.15);

    // La camera et la lumiere.
    path(u, f);
    const wide = tall ? 1.62 : Math.min(1.35, Math.max(1, 1.7 / aspect)), k = mix(wide, 1, seg(u, 0.47, 0.6)) - 1;
    film.look.set(f[4], f[5], f[6]);
    film.eye.set(f[1] + (f[1] - f[4]) * k, f[2] + (f[2] - f[5]) * k, f[3] + (f[3] - f[6]) * k);
    film.sx = f[7];
    film.sy = mix(-0.19, -0.2, within);
    film.fov = mix(38, tall ? 66 : 50, seg(u, 0.54, 0.68));
    film.shake = calm ? 0 : power * 0.35 + Math.sin(opened * Math.PI) * 0.9;
    film.hemi = mix(0.5, 0.62, within);
    film.key = within > 0.5 ? [2.4, 10, -2.6] : [-5, 9, 10];
    film.keyZ = within > 0.5 ? -7 : 0;
    wall.castShadow = within <= 0.5;
    door.traverse(o => { o.castShadow = within <= 0.5; });
    if (opened > 0.02) { film.popAt.set(0, 4.2, -4.6); film.popColor.copy(warm); film.pop = mix(opened * 55, 34, within); }
    else { film.popAt.set(0.3, Y, FACE + 1.3); film.popColor.copy(hot); film.pop = power * (22 + Math.random() * 14); }
    // Les gyrophares clignotent lentement, par le trou.
    const police = seg(u, 0.8, 0.86), beat = calm ? 0.5 : Math.sin(clock * 4) * 0.5 + 0.5;
    film.gyro = police * 130 * (calm ? 0.6 : 0.35 + Math.abs(beat - 0.5) * 1.3);
    film.gyroColor.copy(beat > 0.5 ? red : blue);
    return film;
  }
  return { root, drive };
}
