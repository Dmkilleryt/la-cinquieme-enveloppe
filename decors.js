// Deux plateaux de plus : le coffre de la Banque Meridian et l'atelier d'installation.
// Dans l'atelier, chaque etape est une petite scene pilotee par son temps t (en secondes), rejouee en boucle.
import * as THREE from "three";

export const GAP = 20;

export function decors({ part, flat, paint, ease, rnd, calm, billMat, boom }) {
  const seg = (t, a, b) => ease((t - a) / (b - a));
  const mix = (a, b, k) => a + (b - a) * k;
  const metal = (color, roughness = 0.34, metalness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const smooth = (color, more) => flat(color, { flatShading: false, roughness: 0.6, ...more });
  const word = (text, w, h, size, color, bg) => paint(w, h, g => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.font = `700 ${size}px 'Barlow Condensed', Impact, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color;
    g.fillText(text, w / 2, h / 2 + size * 0.04, w - 24);
  });
  const tag = (text, w, h, size, color, z = 0, more) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: word(text, Math.round(w * 340), Math.round(h * 340), size, color), transparent: true, ...more }));
    m.position.z = z;
    return m;
  };

  // ---- Le coffre de la Banque Meridian ----

  const banque = new THREE.Group();
  const vault = { t: 0, want: 0, wait: 0, seen: false };
  const Y = 2.7, R = 2.3, BILLS = 90;
  const flying = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.3), billMat, BILLS);
  const seeds = Array.from({ length: BILLS }, () => [Math.random(), rnd(-1, 1), rnd(-1, 1), rnd(0.12, 0.24), rnd(1, 4)]);
  let door, wheel;
  const rods = [];
  {
    const steel = metal(0xaab7b0), dark = metal(0x4a5a53, 0.45), brass = metal(0xd9a93c, 0.3);
    const floor = part(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x1f4433, roughness: 0.75, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2;
    const shape = new THREE.Shape([new THREE.Vector2(-18, 0), new THREE.Vector2(18, 0), new THREE.Vector2(18, 12), new THREE.Vector2(-18, 12)]);
    const hole = new THREE.Path();
    hole.absarc(0, Y, R, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const wall = part(new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false, curveSegments: 48 }), smooth(0x1c4635, { roughness: 0.8 }), 0, 0, -0.7);
    banque.add(floor, wall, part(new THREE.TorusGeometry(R + 0.1, 0.16, 12, 72), brass, 0, Y, 0.02), part(new THREE.TorusGeometry(R + 0.62, 0.07, 10, 72), dark, 0, Y, 0.02));
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; banque.add(part(new THREE.SphereGeometry(0.09, 10, 8), brass, Math.cos(a) * (R + 0.37), Y + Math.sin(a) * (R + 0.37), 0.04, false)); }
    for (const x of [-9.4, -6.4, 6.4, 9.4]) banque.add(part(new THREE.BoxGeometry(0.7, 12, 0.5), smooth(0x15382a), x, 6, 0.1));
    const name = tag("BANQUE MERIDIAN", 6.4, 0.9, 250, "#f2cf74");
    name.position.set(0, 6.35, 0.1);
    banque.add(name);

    // La salle : lingots et liasses.
    const room = part(new THREE.BoxGeometry(8, 5.6, 6), new THREE.MeshStandardMaterial({ color: 0x8a6424, roughness: 0.8, side: THREE.BackSide, emissive: 0x3a2404 }), 0, 2.75, -3.75, false);
    room.receiveShadow = true;
    banque.add(room, part(new THREE.BoxGeometry(5.6, 1, 1.4), smooth(0x5b3d17), 0, 0.5, -3.2));
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc64a, metalness: 0.75, roughness: 0.28, emissive: 0x6b4300 });
    const cash = smooth(0x86c594, { emissive: 0x15371f });
    for (const x of [-1.7, 1.7]) for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - row; i++) banque.add(part(new THREE.BoxGeometry(0.42, 0.2, 0.7), gold, x + (i - (4 - row) / 2) * 0.46, 1.12 + row * 0.22, -3.1));
    for (let i = 0; i < 24; i++) banque.add(part(new THREE.BoxGeometry(0.46, 0.15, 0.24), cash, (i % 3 - 1) * 0.5, 1.09 + Math.floor(i / 3) * 0.17 - (i % 3 === 1 ? 0 : 0.0), -3.1 + (i % 2) * 0.05));

    // La porte, charniere a droite.
    door = new THREE.Group();
    door.position.set(R + 0.14, Y, 0.16);
    const leaf = new THREE.Group();
    leaf.position.x = -(R + 0.14);
    door.add(leaf);
    const disc = (r, d, mat, z) => { const m = part(new THREE.CylinderGeometry(r, r, d, 64), mat, 0, 0, z); m.rotation.x = Math.PI / 2; return m; };
    leaf.add(disc(R - 0.05, 0.5, steel, 0), disc(R * 0.86, 0.12, dark, 0.29), disc(R * 0.36, 0.2, steel, 0.4), part(new THREE.TorusGeometry(R * 0.86, 0.05, 10, 72), brass, 0, 0, 0.35), disc(R * 0.8, 0.08, dark, -0.27));
    for (let i = 0; i < 10; i++) {
      const arm = new THREE.Group(), rod = part(new THREE.CylinderGeometry(0.1, 0.1, 0.95, 14), steel, 0, 1.36, 0.44);
      arm.rotation.z = i / 10 * Math.PI * 2;
      arm.add(rod, part(new THREE.BoxGeometry(0.34, 0.2, 0.2), brass, 0, 1.2, 0.42));
      rods.push(rod);
      leaf.add(arm);
    }
    wheel = new THREE.Group();
    wheel.position.z = 0.66;
    wheel.add(part(new THREE.TorusGeometry(0.66, 0.07, 12, 48), brass), disc(0.17, 0.24, brass, 0));
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Group();
      s.rotation.z = i / 5 * Math.PI * 2;
      s.add(part(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 10), brass, 0, 0.45, 0), part(new THREE.SphereGeometry(0.11, 14, 10), brass, 0, 0.92, 0));
      wheel.add(s);
    }
    leaf.add(wheel);
    flying.frustumCulled = false;
    banque.add(door, flying);
  }
  const tell = () => document.dispatchEvent(new CustomEvent("coffre", { detail: vault.want }));
  addEventListener("coffre", () => { vault.want = vault.want ? 0 : 1; vault.seen = true; tell(); });
  const d = new THREE.Object3D();
  function driveBanque(dt, clock, active) {
    if (active && !vault.seen && (vault.wait += dt) > 0.7) { vault.seen = true; vault.want = 1; tell(); }
    const before = vault.t;
    vault.t = calm ? vault.want : Math.min(1, Math.max(0, vault.t + (vault.want ? dt / 2.8 : -dt / 1.7)));
    if (before < 0.42 && vault.t >= 0.42) boom(0.35, 40, 0.9);
    if (before > 0.02 && vault.t <= 0.02) boom(0.5, 34, 1.2);
    wheel.rotation.z = -seg(vault.t, 0, 0.4) * 7.5;
    const pull = seg(vault.t, 0.28, 0.42);
    for (const r of rods) r.position.y = 1.36 - pull * 0.34;
    const open = seg(vault.t, 0.42, 1);
    door.rotation.y = open * 1.95;
    seeds.forEach(([p, x, y, speed, turn], i) => {
      const u = (p + (calm ? 0 : clock * speed)) % 1, s = open * Math.sin(u * Math.PI);
      d.position.set(x * (0.7 + u * 4.2), Y + y * (0.6 + u * 1.7) + Math.sin(clock + i) * 0.1, mix(-2.4, 7.5, u));
      d.rotation.set(clock * turn * 0.6 + i, clock * turn * 0.4, i);
      d.scale.setScalar(Math.max(s, 0.0001));
      d.updateMatrix();
      flying.setMatrixAt(i, d.matrix);
    });
    flying.instanceMatrix.needsUpdate = true;
    return 5 + open * 34;
  }

  // ---- L'atelier : quatre etapes en ligne ----

  const atelier = new THREE.Group();
  const posts = Array.from({ length: 4 }, (_, i) => { const g = new THREE.Group(); g.position.x = i * GAP; atelier.add(g); return g; });
  const paths = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.02, 0.16), new THREE.MeshBasicMaterial({ color: 0xf5dfa0 }), 64);
  paths.frustumCulled = false;
  {
    const floor = part(new THREE.PlaneGeometry(260, 160), new THREE.MeshStandardMaterial({ color: 0x1b4030, roughness: 0.55, metalness: 0.1 }), GAP * 1.5, -0.2, 0);
    floor.rotation.x = -Math.PI / 2;
    atelier.add(floor, paths);
    const beam = paint(8, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "rgba(255,226,160,.5)"); l.addColorStop(1, "rgba(255,226,160,0)"); g.fillStyle = l; g.fillRect(0, 0, w, h); });
    posts.forEach((g, i) => {
      const plate = part(new THREE.CylinderGeometry(4.3, 4.5, 0.18, 72), smooth(0x245040), 0, -0.1, 0);
      const ring = part(new THREE.TorusGeometry(4.4, 0.05, 10, 96), new THREE.MeshStandardMaterial({ color: 0xb3261a, emissive: 0x8a1a10, emissiveIntensity: 1.2 }), 0, -0.02, 0, false);
      ring.rotation.x = Math.PI / 2;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 4.6, 11, 40, 1, true), new THREE.MeshBasicMaterial({ map: beam, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false }));
      shaft.position.y = 5.4;
      const number = tag(String(i + 1), 5.4, 6.2, 2300, "#f5dfa0", 0, { opacity: 0.16, depthWrite: false });
      number.position.set(0, 3.6, -6);
      g.add(plate, ring, shaft, number);
    });
  }

  function folder(name, color, dark, size = 96) {
    const g = new THREE.Group(), a = smooth(dark), b = smooth(color), front = new THREE.Group();
    g.add(part(new THREE.BoxGeometry(1.5, 1, 0.06), a, 0, 0.5, -0.1), part(new THREE.BoxGeometry(0.55, 0.16, 0.06), a, -0.44, 1.06, -0.1));
    const text = tag(name, 1.4, 0.5, size, "#14231b", 0.036);
    text.position.y = 0.42;
    front.add(part(new THREE.BoxGeometry(1.5, 0.86, 0.06), b, 0, 0.43, 0), text);
    g.add(front);
    g.userData.front = front;
    return g;
  }
  function file(name, letters, color) {
    const g = new THREE.Group();
    g.add(part(new THREE.BoxGeometry(0.95, 1.15, 0.05), smooth(0xfff9e8), 0, 0.575, 0), part(new THREE.BoxGeometry(0.95, 0.4, 0.055), smooth(color), 0, 0.72, 0));
    const a = tag(letters, 0.8, 0.36, 100, "#ffffff", 0.031), b = tag(name, 0.9, 0.24, 62, "#14231b", 0.031);
    a.position.y = 0.72; b.position.y = 0.3;
    g.add(a, b);
    return g;
  }
  // Une pastille verte dit que l'etape est finie.
  function badge(x, y, z) {
    const g = new THREE.Group(), c = part(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 40), new THREE.MeshStandardMaterial({ color: 0x2f8f4e, emissive: 0x0f4a24, roughness: 0.4 }));
    c.rotation.x = Math.PI / 2;
    const ink = smooth(0xffffff, { emissive: 0x777777 }), s = part(new THREE.BoxGeometry(0.1, 0.24, 0.05), ink, -0.13, -0.05, 0.08), l = part(new THREE.BoxGeometry(0.1, 0.46, 0.05), ink, 0.08, 0.03, 0.08);
    s.rotation.z = 0.78; l.rotation.z = -0.62;
    g.add(c, s, l);
    g.position.set(x, y, z);
    return g;
  }
  const popIn = (g, k) => { g.visible = k > 0.001; g.scale.setScalar(Math.max(0.001, k * (1 + 0.35 * Math.sin(k * Math.PI)))); };

  // 1. La copie des sauvegardes entre au coffre.
  const one = {};
  {
    const g = posts[0], green = smooth(0x2f6b50, { roughness: 0.45, metalness: 0.3 }), brass = metal(0xd9a93c, 0.3), safe = new THREE.Group();
    safe.position.set(1.35, 0, 0);
    const W = 2.7, H = 2.7, D = 1.9, e = 0.2;
    safe.add(part(new THREE.BoxGeometry(W, H, e), green, 0, H / 2 + 0.15, -D / 2), part(new THREE.BoxGeometry(e, H, D), green, -W / 2 + e / 2, H / 2 + 0.15, 0), part(new THREE.BoxGeometry(e, H, D), green, W / 2 - e / 2, H / 2 + 0.15, 0),
      part(new THREE.BoxGeometry(W, e, D), green, 0, H + 0.05, 0), part(new THREE.BoxGeometry(W, e, D), green, 0, 0.25, 0),
      part(new THREE.PlaneGeometry(W - 0.4, H - 0.4), new THREE.MeshStandardMaterial({ color: 0xf5c469, emissive: 0x9a6418, roughness: 0.9 }), 0, H / 2 + 0.15, -D / 2 + 0.11, false));
    for (const x of [-1, 1]) for (const z of [-0.6, 0.6]) safe.add(part(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 14), brass, x, 0.08, z));
    one.door = new THREE.Group();
    one.door.position.set(W / 2, H / 2 + 0.15, D / 2 + 0.09);
    const leaf = new THREE.Group();
    leaf.position.x = -W / 2;
    one.wheel = new THREE.Group();
    one.wheel.position.set(0, -0.05, 0.24);
    one.wheel.add(part(new THREE.TorusGeometry(0.42, 0.06, 10, 40), brass));
    for (let i = 0; i < 3; i++) { const s = part(new THREE.CylinderGeometry(0.035, 0.035, 0.84, 8), brass); s.rotation.z = i * Math.PI / 3; one.wheel.add(s); }
    leaf.add(part(new THREE.BoxGeometry(W, H, 0.2), green), part(new THREE.BoxGeometry(W - 0.4, H - 0.4, 0.05), smooth(0x24563f), 0, 0, 0.11), one.wheel);
    one.door.add(leaf);
    safe.add(one.door);
    one.first = folder("Saves", 0xf5dfa0, 0xcda548, 130);
    one.first.position.set(-2.4, 0.42, 0.3);
    one.first.scale.setScalar(1.15);
    one.copy = folder("Copie", 0xe5523f, 0xa52a1b, 130);
    one.ok = badge(1.35, 3.75, 0.6);
    g.add(safe, one.first, one.copy, one.ok, part(new THREE.CylinderGeometry(0.95, 1.05, 0.4, 32), smooth(0x5b3d17), -2.4, 0.2, 0.25));
  }
  one.run = t => {
    const k = seg(t, 0.7, 2.4), shut = seg(t, 2.7, 3.4);
    one.copy.visible = k > 0 && shut < 1;
    one.copy.position.set(mix(-2.4, 1.35, k), mix(0.42, 0.5, k) + Math.sin(k * Math.PI) * 1.9, mix(0.45, 0, k) + Math.sin(k * Math.PI) * 1.3);
    one.copy.rotation.y = Math.sin(k * Math.PI) * 0.5;
    one.copy.scale.setScalar(1.15);
    one.door.rotation.y = (1 - shut) * 2;
    one.wheel.rotation.z = seg(t, 3.4, 4.5) * 9;
    popIn(one.ok, seg(t, 4.5, 4.9));
  };

  // 2. La cartouche .NET 6 entre dans l'ordinateur.
  const two = { shown: -1 };
  {
    const g = posts[1], shell = smooth(0xe9dcb4, { roughness: 0.5 }), dark = smooth(0x14231b);
    two.canvas = document.createElement("canvas");
    two.canvas.width = 920; two.canvas.height = 600;
    two.map = new THREE.CanvasTexture(two.canvas);
    two.map.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), new THREE.MeshBasicMaterial({ map: two.map }));
    screen.position.set(-1.1, 2.2, 0.16);
    two.tower = new THREE.Group();
    two.tower.position.set(2.1, 0, 0);
    two.led = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x3fe07a, emissiveIntensity: 0 });
    two.fan = new THREE.Group();
    two.fan.position.set(0, 0.85, 1.02);
    for (let i = 0; i < 6; i++) { const b = part(new THREE.BoxGeometry(0.13, 0.36, 0.03), shell, 0, 0.2, 0), s = new THREE.Group(); b.rotation.y = 0.6; s.rotation.z = i * Math.PI / 3; s.add(b); two.fan.add(s); }
    two.tower.add(part(new THREE.BoxGeometry(1.3, 2.5, 2), shell, 0, 1.25, 0), part(new THREE.BoxGeometry(0.92, 0.04, 0.42), dark, 0, 2.51, 0), part(new THREE.CircleGeometry(0.48, 32), dark, 0, 0.85, 1.005, false), part(new THREE.TorusGeometry(0.5, 0.04, 8, 40), metal(0xd9a93c), 0, 0.85, 1.02), two.fan);
    for (let i = 0; i < 3; i++) two.tower.add(part(new THREE.BoxGeometry(0.2, 0.07, 0.04), two.led, -0.35 + i * 0.35, 1.75, 1.01, false));
    two.card = new THREE.Group();
    const label = tag(".NET 6", 0.76, 0.5, 190, "#ffffff", 0.176);
    label.position.y = 0.95;
    two.card.add(part(new THREE.BoxGeometry(0.84, 1.5, 0.34), smooth(0xc22c1e), 0, 0.75, 0), label);
    two.ok = badge(2.1, 4.35, 0.6);
    g.add(part(new THREE.BoxGeometry(3.75, 2.55, 0.28), shell, -1.1, 2.2, 0), screen, part(new THREE.BoxGeometry(0.5, 1, 0.3), shell, -1.1, 0.6, -0.1), part(new THREE.CylinderGeometry(0.95, 1.05, 0.14, 32), shell, -1.1, 0.07, 0), part(new THREE.BoxGeometry(2.7, 0.12, 0.85), shell, -1.1, 0.08, 1.65), two.tower, two.card, two.ok);
    for (let i = 0; i < 30; i++) g.add(part(new THREE.BoxGeometry(0.2, 0.08, 0.18), smooth(i === 13 ? 0xc22c1e : 0xfff9e8), -2.22 + (i % 10) * 0.25, 0.17, 1.4 + Math.floor(i / 10) * 0.25));
  }
  two.draw = p => {
    if (p === two.shown) return;
    two.shown = p;
    const g = two.canvas.getContext("2d");
    g.fillStyle = "#0f2b20"; g.fillRect(0, 0, 920, 600);
    g.fillStyle = "#fff9e8"; g.fillRect(90, 110, 740, 380);
    g.fillStyle = "#14231b"; g.fillRect(90, 110, 740, 70);
    g.font = "600 34px Barlow, Arial"; g.fillStyle = "#fff9e8"; g.textAlign = "left"; g.fillText("Installation de .NET 6", 116, 157);
    g.font = "700 74px 'Barlow Condensed', Impact"; g.fillStyle = "#14231b"; g.fillText(p < 0 ? "Prêt" : p < 100 ? "Installation" : "Terminé", 130, 300);
    g.fillStyle = "#14231b22"; g.fillRect(130, 350, 660, 60);
    g.fillStyle = p < 100 ? "#c22c1e" : "#3fa85f"; g.fillRect(130, 350, 6.6 * Math.max(p, 0), 60);
    two.map.needsUpdate = true;
  };
  two.run = t => {
    const k = seg(t, 0.4, 1.7);
    two.card.position.set(2.1, mix(5.4, 1.75, k), 0);
    two.card.rotation.set(0, (1 - k) * 2.6, 0);
    const knock = t > 1.7 && t < 2.1 ? Math.sin((t - 1.7) * 60) * 0.03 * (2.1 - t) / 0.4 : 0;
    two.tower.position.y = knock;
    two.led.emissiveIntensity = t > 1.8 ? 2 : 0;
    two.fan.rotation.z = -Math.max(0, t - 1.8) * 9;
    two.draw(t < 1.9 ? -1 : Math.round(seg(t, 1.9, 4.4) * 100));
    popIn(two.ok, seg(t, 4.5, 4.9));
  };

  // 3. La caisse tombe en parachute, s'ouvre, et tout file dans le dossier du jeu.
  const three = { items: [], sides: [] };
  {
    const g = posts[2], S = 1.7, wood = flat(0xb98549), rail = flat(0x7d5427);
    three.crate = new THREE.Group();
    three.crate.position.x = -2.1;
    three.crate.add(part(new THREE.BoxGeometry(S, 0.1, S), rail, 0, 0.05, 0));
    for (let i = 0; i < 4; i++) {
      const turn = new THREE.Group(), hinge = new THREE.Group();
      turn.rotation.y = i * Math.PI / 2;
      hinge.position.set(0, 0.06, S / 2);
      hinge.add(part(new THREE.BoxGeometry(S, S, 0.08), wood, 0, S / 2, 0));
      for (const y of [0.12, S - 0.12]) hinge.add(part(new THREE.BoxGeometry(S + 0.04, 0.2, 0.05), rail, 0, y, 0.06));
      const text = tag("LE PACK", 1.4, 0.6, 190, "#7a1a10", 0.045);
      text.position.y = S / 2;
      hinge.add(text);
      turn.add(hinge);
      three.crate.add(turn);
      three.sides.push(hinge);
    }
    three.lid = part(new THREE.BoxGeometry(S + 0.1, 0.12, S + 0.1), rail, 0, S + 0.1, 0);
    three.chute = new THREE.Group();
    const lines = [];
    for (let i = 0; i < 8; i++) {
      three.chute.add(part(new THREE.SphereGeometry(2.1, 4, 7, i * Math.PI / 4, Math.PI / 4, 0, 1.25), flat(i % 2 ? 0xf5dfa0 : 0xc22c1e, { side: THREE.DoubleSide }), 0, S + 2, 0));
      const a = i * Math.PI / 4;
      lines.push(new THREE.Vector3(Math.cos(a) * 1.99, S + 2.66, Math.sin(a) * 1.99), new THREE.Vector3(Math.sign(Math.cos(a + 0.4)) * 0.7, S, Math.sign(Math.sin(a + 0.4)) * 0.7));
    }
    three.chute.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({ color: 0xfff9e8 })));
    three.crate.add(three.lid, three.chute);
    three.dust = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 48), new THREE.MeshBasicMaterial({ color: 0xf5dfa0, transparent: true, depthWrite: false }));
    three.dust.rotation.x = -Math.PI / 2;
    three.dust.position.set(-2.1, 0.03, 0);
    three.big = folder("Schedule I", 0xf5dfa0, 0xcda548, 118);
    three.big.position.set(1.9, 0, -0.3);
    three.exe = file("Schedule I.exe", "JEU", 0x24563f);
    three.exe.position.set(0.44, 0.35, -0.045);
    three.exe.scale.setScalar(0.72);
    three.big.add(three.exe);
    const melon = folder("MelonLoader", 0x9fd38a, 0x5f9e58, 92);
    const fruit = part(new THREE.SphereGeometry(0.34, 24, 18), smooth(0xffffff, { map: paint(256, 64, (c, w, h) => { c.fillStyle = "#4f9a4b"; c.fillRect(0, 0, w, h); c.strokeStyle = "#1f5a2c"; c.lineWidth = 9; for (let i = 0; i < 9; i++) { c.beginPath(); for (let y = 0; y <= h; y += 8) c.lineTo(i * 32 + Math.sin(y * 0.35 + i) * 5, y); c.stroke(); } }) }), 0.3, 1.2, 0);
    fruit.rotation.z = 0.5;
    melon.add(fruit);
    three.items.push(melon, folder("Mods", 0xf0a58e, 0xc22c1e, 130), folder("Plugins", 0xf5dfa0, 0xcda548, 130), folder("UserLibs", 0xf5dfa0, 0xcda548, 130), file("version.dll", "DLL", 0xc22c1e));
    three.ok = badge(3.35, 3.05, 0.5);
    g.add(three.crate, three.dust, three.big, three.ok, ...three.items);
  }
  three.run = t => {
    const S = 1.7, down = seg(t, 0, 2.1), off = seg(t, 2.1, 3.4), lid = seg(t, 2.4, 3.2), open = seg(t, 2.55, 3.2);
    three.crate.position.y = 9 * (1 - down);
    three.crate.rotation.z = Math.sin(t * 2.4) * 0.09 * (1 - seg(t, 1.6, 2.1));
    three.chute.visible = off < 1;
    three.chute.position.set(-off * 3, off * 7, -off * 3);
    three.chute.rotation.z = off * 0.5;
    three.lid.position.set(0, mix(S + 0.1, 0.12, lid) + Math.sin(lid * Math.PI) * 1.5, -lid * 3.4);
    three.lid.rotation.x = -lid * Math.PI;
    for (const h of three.sides) h.rotation.x = open * Math.PI / 2;
    const ring = Math.min(1, Math.max(0, (t - 2) / 0.8));
    three.dust.scale.setScalar(1 + ring * 2.6);
    three.dust.material.opacity = ring > 0 ? (1 - ring) * 0.7 : 0;
    three.items.forEach((m, i) => {
      const k = seg(t, 3.3 + i * 0.55, 4.6 + i * 0.55), up = Math.sin(k * Math.PI);
      m.visible = down > 0.99 && open > 0.05;
      m.position.set(mix(-2.1, 1.9 + (i - 2.4) * 0.36, k), mix(0.12, 0.86, k) + up * 2.5, mix(-0.4 + i * 0.2, -0.42 + i * 0.05, k) + up * 0.9);
      m.rotation.set(0, up * 0.45, 0);
      m.scale.setScalar(mix(0.86, 1.02, k) + up * 0.25);
    });
    const shut = seg(t, 7.1, 7.7);
    three.big.userData.front.rotation.x = 0.62 * (1 - shut) + 0.12;
    three.big.scale.setScalar(2.05 * (1 + 0.06 * Math.sin(seg(t, 7.6, 8.1) * Math.PI)));
    popIn(three.ok, seg(t, 7.7, 8.1));
  };

  // 4. Le motel s'allume et le telephone vibre.
  const four = { panes: [] };
  {
    const g = posts[3], wall = flat(0xd9b98a), trim = flat(0x7a3226), dark = smooth(0x14231b);
    g.add(part(new THREE.BoxGeometry(8.4, 2.5, 1.8), wall, 0.6, 1.25, -2.6), part(new THREE.BoxGeometry(9, 0.22, 3), trim, 0.6, 2.6, -2.2), part(new THREE.BoxGeometry(9, 0.1, 1.2), smooth(0xb9b09a), 0.6, 0.03, -1.2));
    for (let i = 0; i < 4; i++) {
      const x = -2.4 + i * 1.9, pane = new THREE.MeshStandardMaterial({ color: 0x3a4a44, emissive: 0xffc765, emissiveIntensity: 0, roughness: 0.4 });
      const n = tag(String(i + 1), 0.3, 0.3, 90, "#fff9e8", 0);
      n.position.set(x, 1.55, -1.64);
      g.add(part(new THREE.BoxGeometry(0.72, 1.7, 0.08), trim, x, 0.9, -1.69), n, part(new THREE.BoxGeometry(0.72, 0.8, 0.08), pane, x + 0.92, 1.35, -1.69, false), part(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8), trim, x - 0.5, 1.28, -0.78));
      four.panes.push(pane);
    }
    four.neon = new THREE.MeshBasicMaterial({ map: word("MOTEL", 1024, 420, 360, "#fff3c4", "#b3261a"), color: 0x333333 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.1), four.neon);
    board.position.set(-3, 4.15, -0.72);
    g.add(part(new THREE.CylinderGeometry(0.1, 0.12, 4.6, 12), dark, -3, 2.3, -0.9), part(new THREE.BoxGeometry(2.9, 1.3, 0.22), dark, -3, 4.15, -0.85), board);
    const spot = new THREE.MeshBasicMaterial({ color: 0x58e08a, transparent: true, opacity: 0.8, depthWrite: false });
    four.spot = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.12, 56), spot);
    four.spot.rotation.x = -Math.PI / 2;
    four.spot.position.set(-0.9, 0.03, 1.3);
    four.column = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.4, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x58e08a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    four.column.position.set(-0.9, 0.7, 1.3);
    four.phone = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 2.14), new THREE.MeshBasicMaterial({ map: paint(456, 856, (c, w, h) => {
      const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#1d5a3f"); l.addColorStop(1, "#0f2b20"); c.fillStyle = l; c.fillRect(0, 0, w, h);
      c.fillStyle = "#fff9e8"; c.textAlign = "center"; c.font = "700 120px 'Barlow Condensed', Impact"; c.fillText("20:41", w / 2, 210);
      c.beginPath(); c.roundRect(34, 300, w - 68, 190, 26); c.fill();
      c.fillStyle = "#c22c1e"; c.beginPath(); c.arc(96, 395, 34, 0, 7); c.fill();
      c.fillStyle = "#14231b"; c.textAlign = "left"; c.font = "600 42px Barlow, Arial"; c.fillText("Nouveau", 150, 382); c.fillText("message", 150, 432);
    }) }));
    glass.position.z = 0.081;
    four.phone.add(part(new THREE.BoxGeometry(1.3, 2.34, 0.16), dark), glass);
    four.lot = new THREE.Group();
    four.lot.position.z = 0.7;
    g.add(four.spot, four.column, four.phone, four.lot);
  }
  four.run = (t, clock) => {
    const on = t > 1.5 || (t > 0.4 && Math.sin(t * 47) + Math.sin(t * 31) > 0.3);
    four.neon.color.setScalar(on ? 1.35 : 0.2);
    four.panes.forEach((p, i) => { p.emissiveIntensity = seg(t, 1.2 + i * 0.35, 1.4 + i * 0.35) * 1.5; });
    const k = seg(t, 1.6, 3.4);
    four.lot.position.x = mix(11, 2.4, k);
    for (const w of four.wheels || []) w.rotation.x = -four.lot.position.x / 0.3;
    const mark = seg(t, 3.2, 3.8), beat = 1 + Math.sin(clock * 3) * 0.05;
    four.spot.scale.setScalar(Math.max(0.001, mark * beat));
    four.column.scale.set(Math.max(0.001, mark), Math.max(0.001, mark), Math.max(0.001, mark));
    const ring = seg(t, 3.9, 4.4), buzz = t > 4.4 && (t * 0.8) % 1 < 0.45 ? Math.sin(t * 90) * 0.045 : 0;
    popIn(four.phone, ring);
    four.phone.position.set(-0.9 + buzz, 1.75 + Math.sin(clock * 1.6) * 0.06, 1.3);
    four.phone.rotation.set(0, -0.12 + Math.sin(clock * 0.9) * 0.12, buzz * 1.5);
  };
  // La microcar verte vient se stationner des que son modele est la.
  function park(model) {
    const car = model.clone(true);
    car.rotation.y = -Math.PI / 2;
    four.wheels = [];
    car.traverse(o => { if (o.isMesh && o.name.startsWith("Roue")) four.wheels.push(o); });
    four.lot.add(car);
  }

  const steps = [[one, 8], [two, 8], [three, 11.5], [four, 12]];
  steps.forEach(([s]) => { s.t = 0; s.run(0, 0); });
  let now = -1;
  function driveAtelier(dt, clock, index) {
    if (index !== now) { now = index; if (steps[index]) steps[index][0].t = 0; }
    for (let i = 0; i < 64; i++) {
      d.position.set(-14 + (i * 1.7 + (calm ? 0 : clock * 1.6)) % 108.8, -0.17, 5.4);
      d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix();
      paths.setMatrixAt(i, d.matrix);
    }
    paths.instanceMatrix.needsUpdate = true;
    if (!steps[index]) return;
    const [s, span] = steps[index], before = s.t;
    s.t = calm ? span - 0.5 : s.t + dt;
    if (s.t > span) s.t = 0;
    s.t = window.FIGE?.pas ?? s.t; // arret sur image, pour les essais
    if (s === three && before < 2.05 && s.t >= 2.05) boom(0.3, 46, 0.7);
    if (s === one && before < 3.35 && s.t >= 3.35) boom(0.25, 60, 0.5);
    s.run(s.t, clock);
  }

  return { banque, atelier, driveBanque, driveAtelier, park };
}
