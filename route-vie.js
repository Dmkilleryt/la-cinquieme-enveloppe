// Ce qui vit au bord de la route : lampes qui s'allument au passage, lucioles, feuilles soulevees par le char,
// chevreuils qui levent la tete, raton pris sur le fait, et les corneilles de Corvo.
import * as THREE from "three";
import { V, PI, mix, clamp, hasard, hauteur, monde, peint, assembleur, bille, boite, tube, cone, bloc, barre, devant, MONDE, AXE, U, COURBE } from "./route-matiere.js";
import { POTEAUX, LAMPE } from "./route-bord.js";

export function vie({ road, lueurs, leger, calm }) {
  const R = hasard(2718), d = new THREE.Object3D(), fixe = new THREE.Group(); fixe.position.x = AXE; road.add(fixe);

  // ---- Toutes les lueurs : un seul dessin ----

  // sorte : 0 un halo, 1 une flaque de lumiere au sol, 2 le cone sous la lampe, 3 une luciole, 4 le gyrophare.
  const L = [];
  for (const q of lueurs) L.push({ ...q, sorte: 0, tour: MONDE });
  for (const z of POTEAUX) { L.push({ x: LAMPE[0], y: LAMPE[1], z, t: 1.9, c: 0xffd49a, sorte: 0, lampe: 1, tour: MONDE }, { x: LAMPE[0] - 1.2, y: 0.05, z, t: 7.5, c: 0xffa54e, sorte: 1, lampe: 1, tour: MONDE }, { x: LAMPE[0], y: LAMPE[1], z, t: 7.2, c: 0xffc27a, sorte: 2, lampe: 1, tour: MONDE }); }
  for (const s of [-1, 1]) L.push({ x: -18.2 + s * 0.29, y: hauteur(-18.2, 300) + 1.68, z: 300.2, t: 3.4, c: s < 0 ? 0x4a7dff : 0xff3a24, sorte: 4, tour: MONDE });
  for (let i = 0; i < (leger ? 26 : 70); i++) { const x = i % 5 ? R(8.5, 21) : -R(8.5, 20), z = R(0, 120); L.push({ x, y: hauteur(x, z) + R(0.25, 1.3), z, t: R(0.16, 0.3), c: 0xe9f07a, sorte: 3, tour: 120 }); }
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), c = new THREE.Color();
  const attr = (n, k, f) => geo.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(f)), k));
  attr("ou", 4, q => [q.x, q.y, q.z, q.t]); attr("teinte", 3, q => { const k = c.set(q.c).getRGB({}, THREE.SRGBColorSpace); return [k.r, k.g, k.b]; }); attr("quoi", 4, q => [q.sorte, q.lampe ?? 0, q.tour, R(0, 6.28)]);
  geo.instanceCount = L.length;
  const halos = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute vec4 ou, quoi; attribute vec3 teinte; uniform float uT, uD; varying vec2 u; varying vec3 vC; varying float vS; ${COURBE}
      void main(){
        float s = quoi.x, tour = quoi.z, ph = quoi.w, zo = mod(ou.z - uD + tour * .5, tour) - tour * .5, k = 1.; vec3 o = vec3(ou.xy, zo);
        // Une lampe s'eveille quand le char arrive : deux hoquets, puis elle tient.
        if (quoi.y > .5) { float a = smoothstep(17., 13., zo); k = a * (a < 1. ? step(.4, fract(zo * .9 + ph)) * .8 : 1.) * smoothstep(-205., -150., zo); }
        if (s > 2.5 && s < 3.5) { float t = uT * .5 + ph; o += vec3(sin(t * 1.3 + ph * 3.) * .9, sin(t * 2.1) * .35, cos(t * .9 + ph) * .9); k = pow(max(sin(uT * (.7 + fract(ph) * .5) + ph * 5.), 0.), 3.) * (1. - smoothstep(42., 57., abs(zo))); }
        if (s > 3.5) k = smoothstep(15., 9., zo) * smoothstep(-13., -7., zo) * step(0., sin(uT * 11. + teinte.b * 3.14));
        if (s < .5 && quoi.y < .5) k = .82 + .18 * sin(uT * 1.7 + ph * 9.);
        vec3 p = (modelMatrix * vec4(o, 1.)).xyz; float l = length(p - cameraPosition);
        if (s > .5 && s < 1.5) p += vec3(position.x * ou.w, 0., position.y * ou.w * 1.25);
        p = courbe(p);
        if (s > 1.5 && s < 2.5) { vec2 v = normalize(cameraPosition.xz - p.xz); p += vec3(v.y, 0., -v.x) * position.x * ou.w * .72 + vec3(0., (position.y - .5) * ou.w, 0.); }
        vec4 q = viewMatrix * vec4(p, 1.);
        if (s < .5 || s > 2.5) q.xy += position.xy * ou.w;
        float b = l / 150.; vC = teinte * k * exp(-b * b); vS = s; u = uv * 2. - 1.;
        gl_Position = projectionMatrix * q; if (k < .004) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `varying vec2 u; varying vec3 vC; varying float vS;
      void main(){ float r = length(u), a;
        if (vS > 1.5 && vS < 2.5) { float y = (1. - u.y) * .5, l = mix(.06, 1., y); a = smoothstep(l, l * .15, abs(u.x)) * (1. - y) * (1. - y) * .22; }
        else if (vS > .5 && vS < 1.5) a = pow(max(1. - r, 0.), 1.7) * .34;
        else a = pow(max(1. - r, 0.), 2.6) * .55 + smoothstep(.16, .06, r) * .9;
        gl_FragColor = vec4(vC * a, 1.); }`
  }));
  halos.frustumCulled = false; halos.renderOrder = 6;
  fixe.add(halos);

  // ---- Les feuilles : couchees sur la route, le char les souleve ----

  const forme = new THREE.BufferGeometry();
  forme.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.5, 0.3, 0.09, 0, 0, 0.02, 0.12, 0, 0, -0.5, 0, 0.02, 0.12, -0.3, 0.09, 0, 0.3, 0.09, 0, 0, 0.05, 0.55, 0, 0.02, 0.12, -0.3, 0.09, 0, 0, 0.02, 0.12, 0, 0.05, 0.55], 3)); forme.computeVertexNormals();
  const NF = leger ? 34 : 86, feuilles = new THREE.InstancedMesh(forme, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), NF);
  const lot = Array.from({ length: NF }, (_, i) => ({ p: V(R(-3.2, 7.6), 0.03, R(-62, 72)), v: V(), r: V(0, R(0, 6.28), 0), w: V(), s: R(0.16, 0.3), sol: true }));
  lot.forEach((_, i) => feuilles.setColorAt(i, c.set([0xc65a22, 0xd98a2b, 0xa8401c, 0xe0ac3e, 0x8f5a2a][i % 5])));
  feuilles.frustumCulled = false; feuilles.receiveShadow = true; road.add(feuilles);
  const alea = (a, b) => a + Math.random() * (b - a);
  function souffle(dt, vitesse, T) {
    lot.forEach((f, i) => {
      const { p, v, r, w } = f;
      if (f.sol) {
        p.z -= vitesse * dt;
        // La lame du char pousse l'air : ce qui est devant s'ecarte, ce qui est dessous ressort en tourbillon.
        if (vitesse && Math.abs(p.x) < 2.7 && p.z < 4.9 && p.z > -4.6) { f.sol = false; v.set((Math.sign(p.x) || 1) * alea(1, 3.4), alea(1.6, 4.2), alea(-4, 0.5)); w.set(alea(-9, 9), alea(-5, 5), alea(-9, 9)); }
      } else {
        const sillage = p.z < -3.6 && p.z > -11 && Math.abs(p.x) < 3.4 ? 1 : 0;
        v.x += (Math.sin(T * 3.1 + i) * 2.6 - v.x * 1.5 - sillage * p.x * 1.6) * dt; v.y += (sillage * 5.5 - 2.9 - v.y * 1.25) * dt; v.z += (-vitesse * mix(0.9, 0.35, sillage) - v.z) * 1.6 * dt;
        p.addScaledVector(v, dt); r.addScaledVector(w, dt); w.multiplyScalar(1 - 0.5 * dt);
        if (p.y < 0.03) { p.y = 0.03; f.sol = true; r.x = r.z = 0; }
      }
      if (p.z < -64) { p.set(alea(-3.2, 7.6), 0.03, 74); f.sol = true; r.set(0, alea(0, 6), 0); }
      d.position.copy(p); d.rotation.set(r.x, r.y, r.z); d.scale.setScalar(f.s * clamp((68 - Math.abs(p.z)) / 14)); d.updateMatrix(); feuilles.setMatrixAt(i, d.matrix);
    });
    feuilles.instanceMatrix.needsUpdate = true;
  }

  // ---- Les betes ----

  const poil = monde(peint({}), { fil: 0.35 });
  function bete(x, z, a, corps, tete, cou, s = 1) {
    const g = new THREE.Group(), t = new THREE.Mesh(tete, poil), b = new THREE.Mesh(corps, poil);
    t.position.copy(cou); g.add(b, t); g.scale.setScalar(s); g.rotation.y = a; for (const m of [t, b]) { m.castShadow = true; m.frustumCulled = false; }
    fixe.add(g);
    return { g, t, x, y: hauteur(x, z), z, a, yaw: 0, pitch: 1 };
  }
  const ROUX = 0x80593c, SOMBRE = 0x5c4030, PALE = 0xeadfc8;
  const chevreuil = (() => {
    const { pose, coule } = assembleur();
    pose(bille(0.3, 14), ROUX, 0, 1.02, 0.02, 0.05, 0, 0, [0.86, 0.95, 1.9]); pose(bille(0.27, 12), ROUX, 0, 1.06, 0.42, 0, 0, 0, [0.9, 1.1, 1]); pose(bille(0.28, 12), 0x8f5b36, 0, 1.08, -0.42, 0, 0, 0, [0.92, 1.05, 1]); pose(bille(0.24, 12), PALE, 0, 0.9, 0, 0, 0, 0, [0.8, 0.7, 1.9]);
    for (const [x, z, e] of [[-0.13, 0.46, 0.03], [0.13, 0.42, -0.04], [-0.14, -0.46, 0.06], [0.14, -0.5, 0.02]]) { const ar = z < 0; barre(pose, V(x, 0.98, z), V(x, 0.5, z + e + (ar ? -0.1 : 0)), ar ? 0.085 : 0.066, ROUX, 7); pose(bille(ar ? 0.1 : 0.075, 8), ROUX, x, 0.9, z, 0, 0, 0, [0.8, 1.7, 1]); barre(pose, V(x, 0.52, z + e + (ar ? -0.1 : 0)), V(x, 0.05, z + e), 0.03, SOMBRE, 6); pose(cone(0.045, 0.1, 6), 0x2a1c14, x, 0.05, z + e + 0.01); }
    barre(pose, V(0, 1.14, 0.52), V(0, 1.5, 0.78), 0.125, ROUX, 9); pose(bille(0.14, 9), ROUX, 0, 1.2, 0.58, 0.6, 0, 0, [0.95, 1.3, 1]); pose(bille(0.07, 8), PALE, 0, 1.12, -0.72, 0.5, 0, 0, [0.9, 2, 0.6]); pose(bille(0.06, 8), 0x8f5b36, 0, 1.15, -0.74, 0.5, 0, 0, [0.9, 1.9, 0.6]);
    const corps = coule();
    pose(bille(0.115, 11), ROUX, 0, 0.05, 0.05, 0, 0, 0, [0.88, 0.95, 1.25]); pose(bille(0.078, 10), 0x8f5b36, 0, 0.01, 0.2, 0.12, 0, 0, [0.8, 0.8, 1.7]); pose(bille(0.05, 8), PALE, 0, -0.035, 0.2, 0, 0, 0, [0.9, 0.6, 1.8]); pose(bille(0.032, 7), 0x17110d, 0, 0.02, 0.325);
    for (const s of [-1, 1]) { pose(bille(0.022, 7), 0x0d0a08, s * 0.092, 0.075, 0.11); pose(bille(0.008, 5), 0xffffff, s * 0.108, 0.086, 0.122); pose(bille(0.075, 8), ROUX, s * 0.16, 0.16, -0.03, 0, 0, -s * 0.95, [0.42, 1.25, 0.3]); pose(bille(0.055, 7), 0xe0b9a0, s * 0.165, 0.158, -0.016, 0, 0, -s * 0.95, [0.36, 1.2, 0.2]); barre(pose, V(s * 0.05, 0.14, 0), V(s * 0.12, 0.36, -0.06), 0.013, 0xd9c4a0, 5); barre(pose, V(s * 0.12, 0.36, -0.06), V(s * 0.1, 0.5, 0.05), 0.01, 0xd9c4a0, 5); barre(pose, V(s * 0.1, 0.29, -0.04), V(s * 0.17, 0.42, 0.04), 0.009, 0xd9c4a0, 5); }
    return [corps, coule(), V(0, 1.52, 0.8)];
  })();
  const raton = (() => {
    const { pose, coule } = assembleur(), GRIS = 0x7d766c, NOIR = 0x26221f;
    pose(bille(0.17, 13), GRIS, 0, 0.2, 0, 0, 0, 0, [1, 1.25, 0.95]); pose(bille(0.13, 11), 0xb5aa98, 0, 0.18, 0.07, 0, 0, 0, [0.9, 1.15, 0.8]); for (const s of [-1, 1]) { pose(bille(0.06, 8), NOIR, s * 0.1, 0.03, 0.1, 0, 0, 0, [0.8, 0.55, 1.5]); barre(pose, V(s * 0.14, 0.32, 0.04), V(s * 0.07, 0.25, 0.2), 0.034, NOIR, 7); }
    for (let k = 0; k < 6; k++) pose(bille(0.072 - k * 0.006, 9), k % 2 ? NOIR : GRIS, 0.1 + k * 0.055, 0.07 + k * k * 0.006, -0.13 - k * 0.03);
    pose(bloc(0.27, 0.17, 0.014, 0.004), 0xf6e8c6, 0, 0.29, 0.225, -0.25); pose(bille(0.022, 7), 0xa3140d, 0, 0.295, 0.236, 0, 0, 0, [1, 1, 0.5]);
    const corps = coule();
    pose(bille(0.125, 13), GRIS, 0, 0.06, 0.01, 0, 0, 0, [1.12, 0.92, 0.95]); pose(bille(0.1, 11), PALE, 0, 0.035, 0.06, 0, 0, 0, [1.12, 0.62, 0.85]); pose(bille(0.092, 11), NOIR, 0, 0.066, 0.058, 0, 0, 0, [1.2, 0.42, 0.86]); pose(bille(0.05, 9), PALE, 0, 0.03, 0.125, 0, 0, 0, [0.85, 0.75, 1.1]); pose(bille(0.02, 7), 0x0d0a08, 0, 0.045, 0.178);
    for (const s of [-1, 1]) { pose(bille(0.017, 7), 0xffe9b0, s * 0.05, 0.074, 0.128); pose(bille(0.009, 6), 0x0d0a08, s * 0.05, 0.074, 0.143); pose(bille(0.045, 8), GRIS, s * 0.1, 0.155, 0, 0, 0, 0, [1, 1, 0.5]); pose(bille(0.028, 7), 0x3a332d, s * 0.1, 0.155, 0.014, 0, 0, 0, [1, 1, 0.5]); }
    return [corps, coule(), V(0, 0.4, 0.02)];
  })();
  const betes = [bete(-15.5, 184, 0.9, ...chevreuil), bete(-18.4, 187.5, 2.2, ...chevreuil, 0.86), bete(14.6, 342, -1.1, ...chevreuil), bete(14, 474, -1.9, ...chevreuil), bete(-7.1, 73.6, 1.35, ...raton, 1.25)];
  function regarde(dt, T) {
    betes.forEach((b, i) => {
      const z = devant(b.z); b.g.visible = Math.abs(z) < 130; if (!b.g.visible) return;
      b.g.position.set(b.x, b.y - 0.03, z);
      // De loin il broute. Quand le char approche, il leve la tete et la tourne pour le suivre.
      const pres = Math.abs(z) < 46, vers = Math.atan2(-AXE - b.x, 1 - z) - b.a, cap = Math.atan2(Math.sin(vers), Math.cos(vers)), k = 1 - Math.exp(-(pres ? 3.4 : 1.1) * dt), cerf = i < 4;
      b.yaw += ((pres ? clamp(cap, -1.45, 1.45) : Math.sin(T * 0.35 + i) * 0.5) - b.yaw) * k; b.pitch += ((pres ? -0.02 : cerf ? 0.65 : 0.4) - b.pitch) * k;
      b.t.rotation.set(b.pitch + Math.sin(T * 1.3 + i * 2) * 0.03, b.yaw, 0, "YXZ");
    });
  }

  // ---- Les corneilles de Corvo ----

  const aile = new THREE.BufferGeometry(); aile.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.16, 0.62, 0.02, 0.1, 0, 0, -0.16, 0.62, 0.02, 0.1, 1.15, 0, -0.2, 0, 0, -0.16, 0.62, 0.02, 0.1, 1.02, 0, -0.32, 0.5, 0, -0.24, 1.15, 0, -0.2, 1.22, 0, -0.36, 1.02, 0, -0.32], 3)); aile.computeVertexNormals();
  const noir = new THREE.MeshLambertMaterial({ color: 0x0f1316, side: THREE.DoubleSide }), N = 7;
  const ailes = new THREE.InstancedMesh(aile, noir, N * 2);
  const corps = new THREE.InstancedMesh((() => { const { pose, coule } = assembleur(); pose(bille(0.13, 8), 0xffffff, 0, 0, 0, 0, 0, 0, [0.8, 0.75, 2.5]); pose(bille(0.09, 8), 0xffffff, 0, 0.05, 0.36); pose(cone(0.03, 0.14, 5), 0xffffff, 0, 0.04, 0.49, PI / 2); pose(boite(0.18, 0.015, 0.3), 0xffffff, 0, 0, -0.42); return coule(); })(), noir, N);
  ailes.frustumCulled = corps.frustumCulled = false;
  road.add(ailes, corps);
  const vol = Array.from({ length: N }, () => ({ r: R(9, 20), h: R(11, 17), v: R(0.13, 0.2), p: R(0, 6.28), b: R(6, 8.5), cx: R(-14, -5), cz: R(30, 46) })), M = new THREE.Matrix4(), Mi = new THREE.Matrix4();
  function corneilles(T) {
    vol.forEach((o, i) => {
      const a = o.p + T * o.v, plane = Math.sin(T * 0.7 + o.p * 3) > 0.25 ? 0.12 : 1, b = Math.sin(T * o.b + o.p) * 0.75 * plane + 0.14;
      d.position.set(o.cx + Math.cos(a) * o.r, o.h + Math.sin(T * 0.5 + o.p) * 0.8, o.cz + Math.sin(a) * o.r * 0.7); d.rotation.set(0, -a, -0.32); d.scale.setScalar(1.1); d.updateMatrix();
      corps.setMatrixAt(i, d.matrix); M.copy(d.matrix);
      d.position.set(0.05, 0.03, 0); d.rotation.set(0, 0, b); d.scale.set(1, 1, 1); d.updateMatrix(); ailes.setMatrixAt(i * 2, Mi.multiplyMatrices(M, d.matrix));
      d.position.set(-0.05, 0.03, 0); d.rotation.set(0, 0, -b); d.scale.set(-1, 1, 1); d.updateMatrix(); ailes.setMatrixAt(i * 2 + 1, Mi.multiplyMatrices(M, d.matrix));
    });
    ailes.instanceMatrix.needsUpdate = corps.instanceMatrix.needsUpdate = true;
  }

  return { avance(dt, T, vitesse) { souffle(dt, vitesse, T); regarde(calm ? 1 : dt, T); corneilles(calm ? 2 : T); } };
}
