// Ce qui vole dans la banque : morceaux de porte, copeaux, etincelles, fumee, poussiere et billets.
// Les gros morceaux et les billets ont une trajectoire connue d'avance : en remontant la page, on la rejoue a l'envers.
import * as THREE from "three";

const PI = Math.PI, TAU = PI * 2, G = 9.8, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const FINITION = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";

// La moitie de la hauteur d'une boite tournee. demi : ses demi-dimensions.
const hauteur = ({ x, y, z, w }, d) => Math.abs(2 * (x * y + z * w)) * d.x + Math.abs(1 - 2 * (x * x + z * z)) * d.y + Math.abs(2 * (y * z - x * w)) * d.z;

// Une chute complete : l'envol, quelques rebonds, un dernier glissement, puis le repos bien a plat.
export function chute(depart, vitesse, demi, { pose = new THREE.Quaternion(), repos, tours = 1, rebond = 0.28 }) {
  const bas = hauteur(repos, demi), arcs = [], p = depart.clone(), v = vitesse.clone(), ecart = pose.clone().multiply(repos.clone().invert()), axe = V(ecart.x, ecart.y, ecart.z), angle = 2 * Math.acos(clamp(ecart.w, -1, 1)) + tours * TAU; let t = 0, poids = 0;
  if (axe.lengthSq() < 1e-6) axe.set(1, 0, 0); axe.normalize();
  for (let i = 0; i < 4 && (!i || v.y > 0.4); i++) {
    const d = (v.y + Math.sqrt(v.y * v.y + 2 * G * Math.max(0, p.y - bas))) / G, k = d * 0.55 ** i; arcs.push({ t, d, p: p.clone(), v: v.clone(), a: poids, k }); t += d; poids += k;
    p.addScaledVector(v, d); p.y = bas; v.set(v.x * 0.5, (G * d - v.y) * rebond, v.z * 0.5);
  }
  arcs.push({ t, d: 0.4, p, v: v.setY(0).multiplyScalar(0.6), a: poids, k: 0, fin: true });
  return {
    duree: t + 0.4, choc: arcs[0].d, fin: p.clone().addScaledVector(v, 0.2),
    lis(t, place, tourne) {
      let i = arcs.length - 1; while (i && t < arcs[i].t) i--;
      const a = arcs[i], e = clamp(t - a.t, 0, a.d); place.copy(a.p).addScaledVector(a.v, a.fin ? e - e * e / (2 * a.d) : e); if (!a.fin) place.y -= G * e * e / 2;
      tourne.setFromAxisAngle(axe, angle * (1 - (a.a + a.k * e / a.d) / poids)).multiply(repos); place.y = Math.max(place.y, hauteur(tourne, demi));
    }
  };
}

// Chaque morceau a son horloge : elle part quand le film passe son seuil, et se rembobine si on remonte.
export class Morceaux {
  constructor() { this.liste = []; this.d = new THREE.Object3D(); }
  // cible : un objet, ou [maillage repete, numero]. cache : invisible avant de partir. sonne : appele au premier choc.
  ajoute(cible, trajet, seuil, { retard = 0, taille = 1, cache = false, sonne = null } = {}) { this.liste.push({ cible, trajet, seuil, retard, taille, cache, sonne, t: -retard, vu: null }); }
  avance(u, dt, net) {
    const sales = new Set();
    for (const m of this.liste) {
      const va = u >= m.seuil, fin = m.trajet.duree, avant = m.t; m.t = net ? (va ? fin : -m.retard) : clamp(m.t + (va ? dt : -dt * 2.4), -m.retard, fin);
      if (m.t === m.vu) continue; m.vu = m.t;
      const { d } = this; m.trajet.lis(Math.max(0, m.t), d.position, d.quaternion); d.scale.setScalar(m.cache && m.t <= 0 ? 0 : m.taille);
      if (!net && va && m.sonne && avant < m.trajet.choc && m.t >= m.trajet.choc) m.sonne(d.position);
      if (Array.isArray(m.cible)) { d.updateMatrix(); m.cible[0].setMatrixAt(m.cible[1], d.matrix); sales.add(m.cible[0]); }
      else { m.cible.position.copy(d.position); m.cible.quaternion.copy(d.quaternion); }
    }
    for (const s of sales) s.instanceMatrix.needsUpdate = true;
  }
}

// Le volant tombe debout, roule un peu, hesite, puis se couche en tremblant.
export function volantQuiRoule(depart, R) {
  const t1 = Math.sqrt(2 * (depart.y - R) / G), S = 3.4, t2 = t1 + 1.9, duree = t2 + 1.5, cap = -2.35, sens = V(Math.sin(cap), 0, Math.cos(cap) + 1.15).normalize(), sol = V(depart.x - 1.7, R, depart.z + 1.35), q = new THREE.Quaternion(), axe = V(0, 0, 1), couche = new THREE.Quaternion(), haut = V(0, 1, 0), debout = Math.atan2(-sens.z, sens.x);
  return {
    duree, choc: t1,
    lis(t, place, tourne) {
      const roule = clamp((t - t1) / (t2 - t1), 0, 1), s = S * (roule * 2 - roule * roule) * 0.62, tombe = clamp((t - t2 + 0.35) / 1.2, 0, 1), penche = tombe < 0.45 ? (tombe / 0.45) ** 2 : 1 - 0.1 * Math.abs(Math.sin((tombe - 0.45) * 34)) * (1 - tombe) * 1.8;
      const k = Math.min(1, t / t1), saut = t > t1 ? Math.abs(Math.sin(clamp((t - t1) / 0.7, 0, 1) * PI * 2)) * 0.13 * (1 - clamp((t - t1) / 0.7, 0, 1)) : 0;
      place.set(depart.x + (sol.x - depart.x) * k, k < 1 ? depart.y - G * t * t / 2 : R, depart.z + (sol.z - depart.z) * k).addScaledVector(sens, s);
      const a = penche * (PI / 2 - 0.09), vire = roule * 0.5;
      tourne.setFromAxisAngle(haut, (debout + vire) * k); couche.setFromAxisAngle(V(1, 0, 0), a); tourne.multiply(couche); tourne.multiply(q.setFromAxisAngle(axe, -(t < t1 ? t * 4 : t1 * 4 + s / R)));
      place.y = Math.max(place.y * Math.cos(a) + 0.07 * Math.sin(a), 0.07) + saut;
    }
  };
}

export function effets({ root, calm, leger, rnd, bouffee, halo, billet, tuyau }) {
  const groupe = new THREE.Group(); root.add(groupe);
  const ajoute = (geo, m, ordre = 0) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = ordre; groupe.add(o); return o; };
  const lumineux = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

  // ---- Les etincelles : un trait fin qui tombe, rebondit et refroidit du blanc au rouge ----
  const N = leger ? 90 : 190, grains = Array.from({ length: N }, () => ({ p: V(0, -9, 0), v: V(), t: 0, k: 1, sol: false })), aP = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), aV = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), aT = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  const gE = new THREE.InstancedBufferGeometry(); gE.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 0.35, -1, 0, 0.35, 1, 0, 1, -1, 0, 1, 1, 0], 3)); gE.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]); gE.instanceCount = N;
  for (const [n, a] of [["aP", aP], ["aV", aV], ["aT", aT]]) { a.setUsage(THREE.DynamicDrawUsage); gE.setAttribute(n, a); }
  const etincelles = ajoute(gE, new THREE.ShaderMaterial({ ...lumineux, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aP, aV; attribute vec2 aT; varying float vT, vS, vW;
      void main() { vT = aT.x; vS = position.x; vW = position.y; vec4 a = viewMatrix * vec4(aP, 1.), b = viewMatrix * vec4(aP - aV * (.012 + .022 * aT.x), 1.); vec3 d = b.xyz - a.xyz, c = normalize(cross(d + vec3(1e-5), a.xyz));
      float l = max(.0065 * aT.y, -a.z * .00085) * step(.001, aT.x); gl_Position = projectionMatrix * vec4(mix(a.xyz, b.xyz, position.x) + c * position.y * l * (1. - position.x * .85), 1.); }`,
    fragmentShader: `varying float vT, vS, vW; void main() { vec3 c = mix(vec3(.9, .07, .01), vec3(1., .38, .06), smoothstep(.1, .45, vT)); c = mix(c, vec3(1., .86, .55), smoothstep(.5, .95, vT)); float a = (1. - vS) * (1. - vW * vW * .6) * smoothstep(0., .16, vT); gl_FragColor = vec4(c * (1.2 + vT * 3.4) * a, a);${FINITION}}` }), 6);
  let suivant = 0, reste = 0;
  function crache(dt, force, y, z, rayon, jet) { // jet : largeur de la gerbe
    reste += dt * 230 * force * (0.55 + 0.75 * Math.sin(jet * 5.3) ** 2);
    for (; reste >= 1; reste--) {
      const s = grains[suivant++ % N], gerbe = Math.random() < 0.72, a = gerbe ? -PI / 2 + rnd(-0.75, 0.5) : rnd(0, TAU), f = gerbe ? rnd(3.6, 8.2) : rnd(1.6, 4.6);
      s.p.set(Math.cos(a) * rayon, y + Math.sin(a) * rayon, z); s.v.set(Math.sin(a) * f + Math.cos(a) * rnd(0.2, 1.6), -Math.cos(a) * f + Math.sin(a) * rnd(0.2, 1.6) + rnd(0.2, 1.7), rnd(1, 5.2)); s.t = rnd(0.75, 1); s.k = rnd(0.6, 1.5); s.sol = false;
    }
  }
  function vole(dt, net) {
    let vives = 0;
    grains.forEach((s, i) => {
      if (net) s.t = 0;
      if (s.t > 0) {
        vives++; s.t -= dt * (s.sol ? 0.95 : 0.72) / s.k; s.v.y -= G * dt; s.v.multiplyScalar(1 - 0.7 * dt); s.p.addScaledVector(s.v, dt);
        if (s.p.y < 0.012 && s.v.y < 0) { s.p.y = 0.012; s.v.y *= -rnd(0.2, 0.5); s.v.x = s.v.x * 0.62 + rnd(-0.5, 0.5); s.v.z = s.v.z * 0.62 + rnd(-0.5, 0.5); s.sol = true; if (s.v.y < 0.25) s.v.multiplyScalar(0.4); }
      }
      s.p.toArray(aP.array, i * 3); s.v.toArray(aV.array, i * 3); aT.array[i * 2] = Math.max(0, s.t); aT.array[i * 2 + 1] = s.k;
    });
    etincelles.visible = vives > 0; if (vives) aP.needsUpdate = aV.needsUpdate = aT.needsUpdate = true;
  }

  // ---- La fumee et la poussiere soulevee ----
  const F = leger ? 16 : 34, nuages = Array.from({ length: F }, () => ({ p: V(), v: V(), t: 1, vie: 1, d: 0, r: 0, w: 0, g: 1, chaud: 0 })), fP = new THREE.InstancedBufferAttribute(new Float32Array(F * 4), 4), fT = new THREE.InstancedBufferAttribute(new Float32Array(F * 3), 3), gF = new THREE.InstancedBufferGeometry();
  gF.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); gF.setIndex([0, 1, 2, 2, 1, 3]); gF.instanceCount = F; for (const [n, a] of [["aP", fP], ["aT", fT]]) { a.setUsage(THREE.DynamicDrawUsage); gF.setAttribute(n, a); }
  const teinteFumee = { value: new THREE.Color(0.32, 0.29, 0.24) };
  const fumees = ajoute(gF, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uImage: { value: bouffee }, uTeinte: teinteFumee },
    vertexShader: "attribute vec4 aP; attribute vec3 aT; varying vec2 vU; varying vec3 vT; void main() { vU = position.xy * .5 + .5; vT = aT; float c = cos(aT.x), s = sin(aT.x); vec4 p = viewMatrix * vec4(aP.xyz, 1.); vT.y *= smoothstep(.6, 2.6, -p.z); p.xy += mat2(c, s, -s, c) * position.xy * aP.w; gl_Position = projectionMatrix * p; }",
    fragmentShader: `uniform sampler2D uImage; uniform vec3 uTeinte; varying vec2 vU; varying vec3 vT; void main() { float a = texture2D(uImage, vU).a * vT.y; if (a < .003) discard; gl_FragColor = vec4(mix(uTeinte, vec3(1.1, .5, .16), vT.z), a);${FINITION}}` }), 7);
  let tour = 0; fumees.bouffee = bouffee;
  const fume = (x, y, z, { vx = 0, vy = 0.7, vz = 0.3, taille = 0.5, vie = 2.6, dose = 0.3, chaud = 0, epars = 0.3 } = {}) => { const n = nuages[tour++ % F]; n.p.set(x + rnd(-epars, epars), y + rnd(-epars, epars) * 0.5, z + rnd(-epars, epars)); n.v.set(vx + rnd(-0.2, 0.2), vy * rnd(0.7, 1.3), vz + rnd(-0.2, 0.2)); Object.assign(n, { t: 0, vie: vie * rnd(0.75, 1.25), d: dose, r: rnd(0, TAU), w: rnd(-0.35, 0.35), g: taille, chaud }); };
  function flotte(dt, net) {
    let vus = 0;
    nuages.forEach((n, i) => {
      if (net) n.t = n.vie; n.t += dt; const k = Math.min(1, n.t / n.vie); if (k < 1) { vus++; n.v.multiplyScalar(1 - 0.75 * dt); n.p.addScaledVector(n.v, dt); n.r += n.w * dt; }
      fP.array.set([n.p.x, n.p.y, n.p.z, n.g * (0.55 + 1.9 * Math.sqrt(k))], i * 4); fT.array.set([n.r, k < 1 ? n.d * Math.min(1, k * 7) * (1 - k) ** 1.5 : 0, n.chaud * (1 - k) ** 6], i * 3);
    });
    fumees.visible = vus > 0; if (vus) fP.needsUpdate = fT.needsUpdate = true;
  }
  // Un nuage au ras du sol, quand quelque chose de lourd tombe.
  const souleve = (x, z, force) => { for (let i = 0; i < Math.round(3 + force * 7); i++) { const a = rnd(0, TAU); fume(x + Math.cos(a) * 0.4 * force, 0.16, z + Math.sin(a) * 0.4 * force, { vx: Math.cos(a) * 1.7 * force, vy: 0.22, vz: Math.sin(a) * 1.7 * force, taille: 0.3 + force * 0.5, vie: 2.2, dose: 0.12 + force * 0.12, epars: 0.12 }); } };

  // ---- La poussiere dans la lumiere : elle suit la camera, sans jamais sauter ----
  const Q = leger ? 70 : 150, gP = new THREE.BufferGeometry(); gP.setAttribute("position", new THREE.BufferAttribute(Float32Array.from({ length: Q * 3 }, Math.random), 3));
  const air = { uTemps: { value: 0 }, uDose: { value: 0.5 }, uTaille: { value: 900 }, uTeinte: { value: new THREE.Color(1, 0.8, 0.5) } };
  const poussiere = new THREE.Points(gP, new THREE.ShaderMaterial({ ...lumineux, uniforms: air,
    vertexShader: "uniform float uTemps, uTaille; varying float vA; void main() { vec3 b = vec3(9., 5., 9.), q = position * b + vec3(sin(uTemps * .11 + position.z * 40.) * .5, uTemps * (.02 + position.x * .05), cos(uTemps * .09 + position.x * 40.) * .5), p = cameraPosition + mod(q - cameraPosition, b) - b * .5; vec4 v = viewMatrix * vec4(p, 1.); float d = -v.z; vA = smoothstep(.7, 1.8, d) * (1. - smoothstep(3.4, 4.5, length(p - cameraPosition))) * (.45 + .55 * sin(uTemps * (.3 + position.y) + position.x * 90.)); gl_Position = projectionMatrix * v; gl_PointSize = uTaille * (.006 + .01 * position.y) / max(.6, d); }",
    fragmentShader: `uniform float uDose; uniform vec3 uTeinte; varying float vA; void main() { float r = length(gl_PointCoord - .5) * 2., a = pow(max(0., 1. - r), 1.7) * vA * uDose; gl_FragColor = vec4(uTeinte * a, a);${FINITION}}` })); poussiere.frustumCulled = false; groupe.add(poussiere);

  // ---- L'ouverture : la lumiere de la salle qui sort par le trou ----
  const jour = { uDose: { value: 0 }, uTemps: air.uTemps }, rayons = ajoute(new THREE.CylinderGeometry(2.5, 1.18, 5.4, 72, 12, true).translate(0, 2.7, 0).rotateX(PI / 2), new THREE.ShaderMaterial({ ...lumineux, side: THREE.DoubleSide, uniforms: jour,
    vertexShader: "varying vec3 vN, vP; varying float vZ, vA; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vP = p.xyz; vZ = position.z / 5.4; vA = atan(position.y, position.x); gl_Position = projectionMatrix * p; }",
    fragmentShader: `uniform float uDose, uTemps; varying vec3 vN, vP; varying float vZ, vA; void main() { float f = pow(abs(dot(normalize(vN), normalize(vP))), 1.6), r = .55 + .25 * sin(vA * 7. + uTemps * .13) + .2 * sin(vA * 17. - uTemps * .21), a = f * r * pow(1. - vZ, 2.2) * smoothstep(0., .04, vZ) * uDose; gl_FragColor = vec4(vec3(1., .72, .36) * a, a);${FINITION}}` }), 5);
  const lueur = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xffa04a, opacity: 0, ...lumineux })); lueur.renderOrder = 5; groupe.add(lueur);

  // ---- Le liquide de refroidissement : un filet laiteux, du bec a la meche ----
  const filet = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tuyau), 24, 0.019, 7), new THREE.MeshStandardMaterial({ color: 0xbfe4dc, roughness: 0.08, transparent: true, opacity: 0.55, depthWrite: false })); filet.visible = false;

  // ---- Les billets : ils jaillissent du coffre, planent, puis se posent ----
  const plie = new THREE.PlaneGeometry(0.62, 0.28, 6, 1); { const p = plie.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.cos(p.getX(i) * 7.6) + 0.014 * Math.sin(p.getX(i) * 13)); plie.computeVertexNormals(); }
  const B1 = leger ? 34 : 68, B2 = leger ? 10 : 20, d = new THREE.Object3D(), billets = new THREE.InstancedMesh(plie, new THREE.MeshStandardMaterial({ map: billet, roughness: 0.82, side: THREE.DoubleSide }), B1 + B2); billets.frustumCulled = false; billets.castShadow = true; groupe.add(billets);
  const vols = Array.from({ length: B1 }, () => {
    const v = V(rnd(-3.4, 3.4), rnd(-1.2, 2.6), rnd(4.5, 12.5)), p = V(rnd(-0.55, 0.55), 2.65 + rnd(-0.5, 0.5), -1.3), o = { v, p, tau: rnd(0.5, 0.95), chute: rnd(0.75, 1.15), attend: rnd(0, 1) ** 1.6 * 1.5, w: rnd(2.6, 4.4), f: rnd(0, TAU), cap: rnd(0, TAU), vire: rnd(-1.4, 1.4), fin: 9 };
    for (let t = 0.2; t < 9; t += 0.05) if (p.y + v.y * o.tau * (1 - Math.exp(-t / o.tau)) - o.chute * (t - o.tau * (1 - Math.exp(-t / o.tau))) < 0.03) { o.fin = t; break; }
    return o;
  });
  const pluie = Array.from({ length: B2 }, (_, i) => ({ x: rnd(-4.4, 4.4), z: -7.4 + rnd(-3.6, 4.6), tour: rnd(11, 19), f: rnd(0, 20), w: rnd(1.6, 2.8), cap: rnd(0, TAU) }));
  let tBillets = 0, vuBillets = -1;
  function jaillit(u, seuil, dt, net, temps, salle) {
    tBillets = net ? (u >= seuil ? 12 : 0) : clamp(tBillets + (u >= seuil ? dt : -dt * 2.6), 0, 12);
    if (tBillets !== vuBillets) vols.forEach((o, i) => {
      const t = Math.min(o.fin, tBillets - o.attend), e = o.tau * (1 - Math.exp(-Math.max(0, t) / o.tau)), pose = clamp((t - o.fin + 0.4) / 0.4, 0, 1), s = Math.min(1, t * 0.6);
      d.position.set(o.p.x + o.v.x * e + Math.sin(t * o.w * 0.5 + o.f) * 0.3 * s, Math.max(0.03, o.p.y + o.v.y * e - o.chute * (t - e)), o.p.z + o.v.z * e + Math.cos(t * o.w * 0.4 + o.f) * 0.25 * s);
      d.rotation.set(-PI / 2 + (Math.sin(t * o.w + o.f) * 1.1 + 0.5) * (1 - pose), 0, o.cap + t * o.vire); d.rotation.y = Math.cos(t * o.w * 0.8 + o.f) * 0.8 * (1 - pose); d.scale.setScalar(t > 0 ? Math.min(1, t * 6) : 0); d.updateMatrix(); billets.setMatrixAt(i, d.matrix);
    });
    vuBillets = tBillets;
    pluie.forEach((o, i) => { // dans la salle, quelques-uns retombent encore
      const t = (temps + o.f) % o.tour, y = Math.max(0.05, 5.6 - t * 0.62), pose = y > 0.05 ? 1 : 0; d.position.set(o.x + Math.sin(t * o.w * 0.5) * 0.35, y, o.z + Math.cos(t * o.w * 0.4) * 0.3); if (!pose) d.position.set(o.x + Math.sin(8.95 * o.w * 0.5) * 0.35, y, o.z + Math.cos(8.95 * o.w * 0.4) * 0.3);
      d.rotation.set(-PI / 2 + Math.sin(t * o.w) * 0.9 * pose, Math.cos(t * o.w * 0.8) * 0.6 * pose, o.cap + Math.min(t, 8.95) * 0.5); d.scale.setScalar(salle && !calm ? 0.62 * clamp(Math.min(t * 3, (o.tour - t) * 2), 0, 1) : 0); d.updateMatrix(); billets.setMatrixAt(B1 + i, d.matrix);
    });
    billets.visible = tBillets > 0; billets.instanceMatrix.needsUpdate = true;
  }
  return { crache, vole, fume, flotte, souleve, jaillit, air, jour, rayons, lueur, filet, teinteFumee };
}
