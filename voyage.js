// La route vers Hyland Point : Josephine roule, cinq enveloppes flottent, on tire dessus. La cinematique d'ouverture est ici aussi.
// Le decor est dans route.js, le char dans char.js, les enveloppes dans enveloppe.js.
import * as THREE from "three";
import { decorRoute } from "./route.js";
import { fabrique, rat } from "./enveloppe.js";
import { char } from "./char.js";

const D = Math.PI / 180, DUREE = 6.6, VITESSE = 6.5;

export function plateau(kit) {
  const { calm, leger, etat, paint, mix, clamp, ease, near, rnd, boom, partage, lumieres: { pop, gyro } } = kit;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v = V(), dummy = new THREE.Object3D(), teinte = new THREE.Color();
  const road = new THREE.Group(), moving = new THREE.Group();
  const paysage = decorRoute(kit, { road, moving });
  road.add(moving);
  const muzzle = V(), aim = V(0, 3, 40);

  // ---- Les enveloppes ----

  const papeterie = fabrique({ paint });
  const envelopes = [[-6.2, 9.7, 22], [-7.9, 6.9, 18.5], [-10, 10.3, 21.5], [-11.8, 6.9, 18.8], [-14, 9.5, 19.5]].map(([x, y, z], i) => {
    const m = papeterie.enveloppe(i);
    m.position.set(x, y, z);
    Object.assign(m.userData, { home: m.position.clone(), alive: true, phase: i * 1.3, peur: 0, gonfle: 0 });
    m.userData.lueur(1);
    road.add(m);
    return m;
  });
  const mienne = envelopes[4];
  // Dans le sac du coffre, on retrouve les memes cinq enveloppes, sans leur lueur.
  partage.enveloppe = i => {
    const m = envelopes[i], garde = m.userData;
    m.userData = {}; const c = m.clone(); m.userData = garde;
    const mate = x => { const n = x.clone(); if (n.emissiveIntensity) n.emissiveIntensity = 0.12; return n; };
    c.traverse(o => { if (o.isMesh) { o.material = mate(o.material); o.visible = true; } });
    c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(0.3);
    return c;
  };

  // ---- Tout ce qui vole : billets, papier dechire, cire cassee ----

  const billMat = partage.billMat = new THREE.MeshStandardMaterial({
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
  const courbe = (geo, k, f) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * f + 0.6) * k); geo.computeVertexNormals(); return geo; };
  // Un morceau de papier dechire : un contour irregulier, un peu roule.
  const lambeau = (() => { const f = new THREE.Shape(); [[-0.3, -0.17], [-0.08, -0.24], [0.13, -0.17], [0.31, -0.2], [0.26, 0.02], [0.33, 0.16], [0.08, 0.13], [-0.05, 0.25], [-0.2, 0.14], [-0.34, 0.12], [-0.25, -0.03]].forEach(([x, y], i) => f[i ? "lineTo" : "moveTo"](x, y)); return courbe(new THREE.ShapeGeometry(f), 0.07, 5); })();
  // Un tiers du cachet, avec une cassure en dents.
  const eclisse = (() => { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.17, 0.03); f.lineTo(0.22, -0.02); f.lineTo(0.35, 0); for (let k = 1; k < 9; k++) f.lineTo(Math.cos(k * 0.262) * 0.35, Math.sin(k * 0.262) * 0.35); f.lineTo(-0.13, 0.17); f.lineTo(-0.05, 0.13); return new THREE.ExtrudeGeometry(f, { depth: 0.06, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 }); })();
  // Un lot : des objets pareils qui montent, planent, se posent et repartent avec la route.
  function lot(geo, mat, n, { frein, poids, plane = 0, fond = false }) {
    const mesh = new THREE.InstancedMesh(geo, mat, n), tas = Array.from({ length: n }, () => ({ p: V(0, -50), v: V(), r: V(), w: V(), s: 1, life: 0 }));
    let suivant = 0, vivants = 1;
    mesh.frustumCulled = false; mesh.setColorAt(0, teinte.set(0xffffff)); road.add(mesh);
    return {
      actif: () => vivants > 0,
      lance(at, vite, tour, life, s = 1, hex = 0xffffff) { const i = suivant++ % n, b = tas[i]; b.p.copy(at); b.v.copy(vite); b.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); b.w.set(rnd(-tour, tour), rnd(-tour, tour), rnd(-tour, tour)); b.life = life; b.s = s; mesh.setColorAt(i, teinte.set(hex)); mesh.instanceColor.needsUpdate = true; vivants = Math.max(vivants, 1); },
      avance(dt, T, vitesse) {
        if (!vivants) { mesh.visible = false; return; }
        mesh.visible = true; vivants = 0;
        tas.forEach((b, i) => {
          if (b.life > 0) {
            vivants++; b.life -= dt;
            const sol = b.p.x < -4.4 || b.p.x > 9 ? -0.32 : 0.05;
            if (b.p.y > sol) {
              // Le papier freine, glisse d'un cote a l'autre, et l'air de la route l'emporte vers l'arriere.
              b.v.x += (Math.sin(T * 2.7 + i * 1.7) * plane - b.v.x * frein) * dt; b.v.y -= (poids + b.v.y * frein + Math.cos(T * 5.4 + i * 1.7) * plane * 0.5) * dt; b.v.z += (-vitesse - b.v.z) * frein * 0.6 * dt;
              b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt); b.w.multiplyScalar(1 - 0.55 * dt);
              if (b.p.y <= sol) { b.p.y = sol; b.r.set(-Math.PI / 2, 0, b.r.z); }
            } else b.p.z -= vitesse * dt;
            if (b.life <= 0) b.p.y = -50;
          }
          dummy.position.copy(b.p); dummy.rotation.set(b.r.x, b.r.y, b.r.z); dummy.scale.setScalar(b.s * (fond ? clamp(b.life * 2, 0, 1) : clamp(b.life * 4, 0, 1))); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
  }
  const billets = lot(courbe(new THREE.PlaneGeometry(0.62, 0.297, 4, 1), 0.035, 8.4), billMat, leger ? 120 : 240, { frein: 1.15, poids: 2.7, plane: 7 });
  const papiers = lot(lambeau, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), 84, { frein: 1.6, poids: 3.4, plane: 5, fond: true });
  const cires = lot(eclisse, new THREE.MeshStandardMaterial({ color: 0xa3140d, roughness: 0.24, emissive: 0x3a0402 }), 9, { frein: 0.35, poids: 9.5, fond: true });

  // ---- Fumee, lueurs et onde ----

  const softDot = paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const volute = paint(128, 128, g => { for (let i = 0; i < 46; i++) { const a = i * 2.4, l = 34 * Math.sqrt(i / 46), x = 64 + Math.cos(a) * l, y = 64 + Math.sin(a) * l, c = 13 + (i * 7) % 15, k = 200 + (i * 37) % 55, r = g.createRadialGradient(x - 3, y - 4, 0, x, y, c); r.addColorStop(0, `rgba(${k},${k},${k},.36)`); r.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } });
  const anneau = paint(256, 256, g => { const r = g.createRadialGradient(128, 128, 84, 128, 128, 126); r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(0.72, "rgba(255,255,255,.85)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const puffs = Array.from({ length: 40 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData = { life: 0, span: 1, v: V(), size: 1 }; s.visible = false; road.add(s);
    return s;
  });
  let nextPuff = 0;
  function puff(at, speed, span, size, color, glow, onde) {
    const s = puffs[nextPuff++ % puffs.length], m = s.material;
    s.position.copy(at); m.color.set(color); m.rotation = rnd(0, 6.28);
    m.blending = glow ? THREE.AdditiveBlending : THREE.NormalBlending; m.map = onde ? anneau : glow ? softDot : volute;
    Object.assign(s.userData, { life: span, span, size, glow, onde }); s.userData.v.copy(speed);
  }
  function fument(dt) {
    for (const s of puffs) {
      const u = s.userData;
      if (!(s.visible = u.life > 0)) continue;
      u.life -= dt;
      const t = 1 - Math.max(u.life, 0) / u.span;
      s.position.addScaledVector(u.v, dt); s.scale.setScalar(u.size * (u.onde ? 0.15 + Math.sqrt(t) : 0.4 + t * 1.3)); s.material.opacity = (1 - t) * (u.onde ? 0.5 : u.glow ? 0.9 : 0.34);
    }
  }
  const pluie = (at, n) => { for (let i = 0; i < n; i++) billets.lance(v.copy(at).add(dummy.position.set(rnd(-1, 1), rnd(-0.6, 0.6), rnd(-0.2, 0.2))), V(rnd(-7, 7), rnd(0.5, 9.5), rnd(-6, 6)), 7, rnd(4, 7)); };
  const casse = at => { for (let i = 0; i < 3; i++) cires.lance(at, V(Math.cos(i * 2.1 + 0.5) * 2.6, 2.2 + Math.sin(i * 2.1 + 0.5) * 2.2, rnd(-4.5, -2.5)), 9, 1.7, 1, 0xffffff); };

  // ---- Le char et ses obus ----

  const tank = char(kit, { fumee: puff });
  road.add(tank.root);
  const shells = [], obus = new THREE.SphereGeometry(0.12, 10, 8).scale(1, 1, 7), feu = new THREE.MeshBasicMaterial({ color: 0xffdc95 }), attente = [];
  const plusTard = (t, f) => attente.push({ t, f });
  let score = 0, lent = 0; // lent : ce qui reste du ralenti, en secondes
  function fire(target) {
    if (!tank.tire(muzzle)) return;
    kit.eveille();
    etat.secousse = calm ? 0 : 1;
    boom();
    const way = V().subVectors(target ? target.position : aim, muzzle), far = way.length();
    way.normalize();
    pop.position.copy(muzzle); pop.userData.flash = 1;
    for (let i = 0; i < 6; i++) puff(muzzle, V(rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1)).addScaledVector(way, rnd(2, 9)), rnd(0.25, 0.9), rnd(1, 2.6), i < 3 ? 0xffa53a : 0xe9ddc4, i < 3);
    const ball = new THREE.Mesh(obus, feu);
    ball.position.copy(muzzle); ball.lookAt(v.copy(muzzle).add(way)); road.add(ball);
    shells.push({ ball, way, left: Math.min(far, 120), target });
  }
  // L'obus entre : le temps ralentit, l'enveloppe se gonfle, puis elle cede.
  function hit(e) {
    const u = e.userData;
    if (!u.alive) return;
    u.alive = false; u.gonfle = 0.001; lent = calm ? 0 : 0.42;
    document.dispatchEvent(new CustomEvent("enveloppe", { detail: ++score }));
    if (score < envelopes.length) return;
    for (let i = 0; i < 3; i++) plusTard(0.6 + i * 0.3, () => pluie(V(rnd(-9, 3), rnd(7, 10), 19), 45));
    plusTard(7, () => {
      score = 0;
      for (const m of envelopes) { Object.assign(m.userData, { alive: true, gonfle: 0 }); m.userData.ouvre(0); m.userData.lueur(1); m.visible = true; m.scale.setScalar(calm ? 1 : 0.01); }
      document.dispatchEvent(new CustomEvent("enveloppe", { detail: 0 }));
    });
  }
  function eclate(e) {
    const at = e.position.clone(), a = e === mienne;
    e.visible = false;
    pluie(at, leger ? 26 : 44); casse(at);
    for (let i = 0; i < 28; i++) papiers.lance(v.copy(at).add(dummy.position.set(rnd(-1.2, 1.2), rnd(-0.8, 0.8), 0)), V(rnd(-8, 8), rnd(-2, 8), rnd(-9, 5)), 8, rnd(1.8, 3.6), rnd(0.5, 1.9), i % 6 ? (a ? 0xf6e8c6 : 0xbd925c) : a ? 0x7c130b : 0x8f8a78);
    pop.position.copy(at); pop.userData.flash = 0.7;
    puff(at, V(), 0.55, 9, 0xffd9a0, true, true);
    for (let i = 0; i < 8; i++) puff(at, V(rnd(-3, 3), rnd(-2, 3), rnd(-3, 3)), rnd(0.3, 0.9), rnd(2, 5), i < 4 ? 0xffb347 : 0xfff1cf, i < 4);
  }
  addEventListener("feu", () => { const e = etat.plan === "accueil" && envelopes.find(m => m.userData.alive); if (etat.stage === "route") fire(e || undefined); });

  function flotte(dt, clock) {
    const rayon = etat.plan === "accueil" && kit.vise().ray;
    envelopes.forEach((m, i) => {
      const u = m.userData, s = clock * 0.8 + u.phase, rafale = 0.5 + 0.5 * Math.sin(clock * 0.55 - i * 0.5), pose = i === 4 ? mix(0.12, 1, ease((film3 - 2.6) / 2.4)) : 1;
      if (u.gonfle > 0) {
        if (!m.visible) return;
        u.gonfle += dt / 0.15; // l'enveloppe se remplit de lumiere avant de ceder
        const k = Math.min(1, u.gonfle); m.scale.set(1 + 0.16 * k, 1 + 0.1 * k, 1 + 2.2 * k); u.ouvre(k * 0.4); u.lueur(1 + k * 5); u.secousse = k;
        if (u.gonfle >= 1) eclate(m);
        return;
      }
      // Elle sent le canon : elle tremble un peu quand on la vise.
      u.peur = near(u.peur, rayon && !calm && film3 >= DUREE && rayon.distanceToPoint(m.position) < 1.7 ? 1 : 0, 6, dt);
      const f = u.peur * Math.sin(clock * 46 + i) * 0.035;
      if (calm) m.position.copy(u.home); else m.position.set(u.home.x + (Math.sin(s * 0.61) * 0.35 + f) * pose, u.home.y + (Math.sin(s) * 0.36 + rafale * 0.22) * pose, u.home.z + Math.sin(s * 0.43 + 1) * 0.5 * pose);
      m.rotation.set((Math.sin(s * 0.7) * 0.12 - rafale * 0.1) * pose, Math.PI + (Math.sin(s * 0.53) * 0.4 + f) * pose, (Math.sin(s * 0.82 - 0.7) * 0.1 + f) * pose);
      if (i < 4) u.ouvre(0.015 + 0.03 * rafale * (0.5 + 0.5 * Math.sin(clock * 6 + i)));
      m.scale.setScalar(near(m.scale.x, 1, 4, dt));
    });
  }

  // ---- La cinematique d'ouverture ----

  // Le cachet de tout pres, il casse, l'argent jaillit, puis la camera recule par-dessus le char et se pose sur le cadrage d'accueil.
  // film3 est son temps, en secondes. Un clic ou un defilement le fait courir plus vite, sans jamais couper.
  let film3 = calm ? DUREE : 0, presse = 0, allure = 1, jaillit = false, brise = false, travelled = calm ? 46 : 0, premiere = true;
  const rail = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, () => V()), false, "centripetal"), vise = V(), vrai = {}, mis = {};
  for (const n of ["pointerdown", "keydown", "wheel", "touchmove"]) addEventListener(n, () => { if (film3 > 0.3) presse = Math.max(presse, 1); }, { passive: true });

  function avance(dt) {
    const { clock, plan } = etat, speed = calm ? 0 : VITESSE;
    travelled += speed * dt;
    paysage.avance(dt, clock, travelled, speed);
    kit.vise().ray.at(plan === "accueil" ? 45 : 6, aim);
    tank.avance(dt, clock, aim, speed);
    for (let i = attente.length; i--;) if ((attente[i].t -= dt) <= 0) attente.splice(i, 1)[0].f();
    flotte(dt, clock);
    for (let i = shells.length; i--;) {
      const s = shells[i], step = Math.min(120 * dt, s.left);
      s.ball.position.addScaledVector(s.way, step);
      if ((s.left -= step) > 0) continue;
      if (s.target) hit(s.target); else if (plan === "accueil") pluie(s.ball.position, 5);
      road.remove(s.ball); shells.splice(i, 1);
    }
    // Le ralenti ne touche que l'eclatement : la route, elle, continue.
    const doucement = dt * mix(1, 0.13, ease(lent / 0.26)); lent = Math.max(0, lent - dt);
    billets.avance(doucement, clock, speed); papiers.avance(doucement, clock, speed); cires.avance(doucement, clock, speed); fument(doucement);

    if (premiere) { premiere = false; if (scrollY > innerHeight * 0.4) film3 = DUREE; }
    if (scrollY > innerHeight * 0.25) presse = 2;
    if (kit.fige.intro !== undefined) film3 = kit.fige.intro * DUREE;
    else if (film3 < DUREE) { allure = near(allure, [1, 4.5, 7][presse], 5, dt); film3 = Math.min(DUREE, film3 + dt * allure); }
  }

  // Pendant l'ouverture, la camera quitte le cadrage normal (etat.oeil, etat.cible) et le rejoint a la fin.
  function cadre(dt) {
    const { oeil, cible, tall, lens } = etat, u = mienne.userData;
    // Entre deux cadrages, la camera longe le char dans un couloir libre : jamais au-dela du fosse.
    if (oeil.x < -7) oeil.x = -7 - 1.9 * (1 - Math.exp((oeil.x + 7) / 1.9));
    // Sur un ecran etroit, le char se place au milieu : on glisse de cote pendant l'accueil.
    if (tall) { const k = 1.75 * ease(1 - Math.abs(lens.a - 157 * D) / (70 * D)), dx = Math.cos(lens.a) * k, dz = -Math.sin(lens.a) * k; oeil.x += dx; oeil.z += dz; cible.x += dx; cible.z += dz; }
    if (film3 < DUREE) {
      const t = film3, h = mienne.position, p = rail.points, loin = tall ? 1.5 : 1, recul = ease(((t - 1.55) / (DUREE - 1.55)) ** 0.86 || 0), pose = ease((t - 2.6) / (DUREE - 3));
      p[0].set(h.x + 0.5 * loin, h.y - 0.75, h.z - 2.5 * loin); p[1].set(h.x + 1.1 * loin, h.y - 0.1, h.z - 3.6 * loin); p[2].set(-8, 8.4, 11); p[3].set(-3, 6.6, 2.5); p[4].set(1.5, 5.3, -6); p[5].copy(oeil);
      rail.getPoint(t < 1.55 ? 0.16 * ease(t / 2.2) : mix(0.16 * ease(1.55 / 2.2), 1, recul), oeil);
      vise.set(h.x, h.y + mix(-0.24, 0.35, ease((t - 0.8) / 1.2)), h.z);
      cible.lerpVectors(vise, cible, pose);
      // Le coeur lisse la focale et le decalage vers le cadrage voulu ; ici on les ecrase, donc on retrouve d'abord ce qu'il voulait.
      const a = 1 - Math.exp(-7 * Math.max(dt, 0.001)), film = { fov: mix(mix(31, 54, ease((t - 1.5) / 1.6)), 38, pose), sx: 0, sy: 0 };
      for (const k in film) { const voulu = mis[k] === undefined ? lens[k] : mis[k] + (lens[k] - mis[k]) / a; vrai[k] = vrai[k] === undefined ? voulu : mix(vrai[k], voulu, a); lens[k] = mis[k] = mix(film[k], vrai[k], pose); }
      look.syHaut = mix(0, SY_HAUT, pose);
      // Le cachet tremble, casse, et le rabat s'ouvre d'un coup. Il se referme au loin, pendant que la camera se pose.
      u.cire.visible = t < 0.95 || t > 5.2; u.cire.rotation.z = 0.12 + (t > 0.62 && t < 0.95 ? Math.sin(t * 90) * 0.05 * (t - 0.62) * 3 : 0);
      if (!brise && t > 0.95) { brise = true; if (u.alive) { casse(v.set(h.x, h.y - 0.2, h.z - 0.25)); puff(v, V(), 0.4, 2.6, 0xffc27a, true, true); } }
      u.ouvre(ease((t - 0.98) / 0.42) * (1 - ease((t - 4.4) / 0.9)));
      if (!jaillit && t > 1.2) { jaillit = true; if (u.alive) pluie(v.set(h.x, h.y + 0.7, h.z - 0.3), 80); }
      // Une lampe passe sur la cire, de gauche a droite.
      pop.position.set(h.x + mix(2.2, -1.6, t / 1.6), h.y + 0.9, h.z - 2.1); pop.userData.base = 5 * (1 - ease((t - 1.7) / 1.1));
      u.lueur(mix(0.45, 1, ease((t - 1) / 1)));
    } else if (mis.fov !== undefined) { delete mis.fov; pop.userData.base = 0; look.syHaut = SY_HAUT; u.cire.visible = true; if (u.alive) u.ouvre(0); }
  }

  // Une lumiere douce suit la camera : a contre-jour, le char garde ses couleurs.
  function suit({ oeil }) { gyro.position.set(oeil.x * 0.7, 6.5, oeil.z * 1.08); gyro.intensity = etat.plan === "accueil" ? 75 : 34; }

  const SY_HAUT = -0.19;
  const look = {
    hemi: [0xb4d0d0, 0x75694e, 2.1], key: [0xffad60, 5.8, [-7.2, 10.5, 23]], env: 1.1, expo: 1.08, ciel: paysage.reflets, fog: [0xd58c58, 60, 400], bg: 0x2a3a3a, eclat: [0.5, 0.86, 0.3], syHaut: calm ? SY_HAUT : 0,
    cadreOmbre: { left: -24, right: 24, top: 15, bottom: -10, near: -34, far: 70 }, creux: 0.8, creuxRayon: 0.5, creuxLoin: 40
  };
  let char3 = null;
  return {
    root: road, look, avance,
    cadre(dt) { cadre(dt); suit(etat); },
    entre() { gyro.color.set(0xe6e4d2); }, sort() { gyro.color.set(0xff2a18); }, // le coffre reprend sa lampe rouge
    shots: {
      accueil: { a: 157 * D, r: 16.6, h: 4.3, y: 3.2, z: 3.4, sx: 0.19, sy: 0.05 },
      josephine: { a: 324 * D, r: 15, h: 2.3, y: 1.9, z: 0, sx: -0.25, sy: 0.05 },
      telecharger: { a: 358 * D, r: 15.5, h: 1.45, y: 2.3, z: 0, sx: 0, sy: -0.17 }
    },
    pret: () => char3 ||= tank.charge(),
    eclat: () => [film3 < DUREE ? mix(0.3, look.eclat[0], ease((film3 - 2) / 2.4)) : look.eclat[0], look.eclat[1], look.eclat[2]],
    occupe: () => shells.length > 0 || attente.length > 0 || billets.actif() || papiers.actif() || cires.actif() || envelopes.some(m => m.visible && m.userData.gonfle > 0) || tank.occupe(),
    libre: async () => { while (film3 < DUREE && (!etat.voulu || etat.voulu === "route")) await kit.attends(250); },
    clic() {
      const r = kit.vise(), touche = r.intersectObjects(envelopes.filter(m => m.userData.alive))[0];
      if (touche) aim.copy(touche.point); else r.ray.at(etat.plan === "accueil" ? 45 : 8, aim);
      let pli = touche?.object;
      while (pli && !envelopes.includes(pli)) pli = pli.parent;
      fire(pli);
    },
    tank, envelopes
  };
}
