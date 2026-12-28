// Le garage Cle d'or : les matieres des voitures, les reflets du studio, la fumee et les faisceaux.
import * as THREE from "three";

const BLANC = 0xfff1cf;

// Ce que la peinture reflete : un plafond de boites lumineuses, le neon et le couchant de la porte.
// Le ciel ne tourne pas avec la voiture : quand le plateau tourne, les reflets glissent sur la tole.
export function studio() {
  const s = new THREE.Scene(), pose = (w, h, x, y, z, couleur, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(couleur).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0.6, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16).rotateX(Math.PI), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec3 p; void main(){ float h = normalize(p).y; vec3 sol = vec3(.030, .040, .034), mur = vec3(.050, .115, .085), haut = vec3(.018, .030, .026); gl_FragColor = vec4(h < 0. ? mix(mur, sol, smoothstep(0., .25, -h)) : mix(mur, haut, smoothstep(.05, .6, h)), 1.); }" })));
  pose(3.2, 13, 0, 9, 0, BLANC, 7); // la grande boite, au-dessus
  pose(1.1, 12, -7, 6.4, 1, BLANC, 6.5); pose(1.1, 12, 7, 6.4, 1, BLANC, 6.5); // deux longues, sur les cotes
  pose(12, 1, 0, 4.6, 11, 0xffe2b0, 4.5); // celle de devant, dans le dos du visiteur
  pose(6, 1.6, 1.2, 4.4, -9, 0xffb63c, 5); // le neon
  pose(5, 2.6, -11, 2.6, -5, 0xff8a4a, 2.6); // le couchant
  pose(2, 5, 12, 2.6, 4, 0x7fd0c0, 0.9); // un rien de soir vert par la droite
  return s;
}

// Les matieres d'une voiture, a partir de son modele. Rend ce qui s'allume.
export function habille(modele, leger) {
  const vues = new Map(), o = { phares: null, feux: null, corps: [] };
  const neuve = m => {
    if (vues.has(m)) return vues.get(m);
    let n;
    if (m.name === "Carrosserie") { n = m.clone(); n.envMapIntensity = 1; if (n.isMeshPhysicalMaterial) n.clearcoatRoughness = 0.03; }
    else if (m.name === "Vitres") n = new THREE.MeshStandardMaterial({ color: 0x0b1512, roughness: 0.03, metalness: 0.35, envMapIntensity: 1.5 });
    else if (m.name.startsWith("Verre")) { const rouge = m.name === "VerreFeux"; n = new THREE.MeshStandardMaterial({ color: rouge ? 0x5c0806 : 0x9fb4b0, roughness: 0.04, metalness: rouge ? 0.1 : 0.4, transparent: true, depthWrite: false, opacity: rouge ? 0.72 : 0.2, envMapIntensity: rouge ? 1.6 : 3 }); }
    else if (m.name !== "Phares" && m.name !== "Feux") n = m.clone(); // ancien modele : sa matiere d'origine
    else { const avant = m.name === "Phares"; n = new THREE.MeshStandardMaterial({ color: avant ? 0x8d8f88 : 0x3a0604, roughness: 0.35, emissive: avant ? 0xfff0d0 : 0xff1a0c, emissiveIntensity: 0 }); o[avant ? "phares" : "feux"] = n; }
    n.name = m.name; vues.set(m, n); o.corps.push(n);
    return n;
  };
  modele.traverse(x => { if (x.isMesh) { x.material = neuve(x.material); if (x.material.transparent) { x.castShadow = false; x.renderOrder = 3; } if (leger) x.receiveShadow = false; } });
  return o;
}

// Une lueur ronde et douce, pour les halos et les flaques.
export const lueur = paint => paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.2, "rgba(255,255,255,.55)"); r.addColorStop(0.5, "rgba(255,255,255,.16)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

// Un cone de lumiere dans la poussiere : doux sur les bords, il s'efface en s'eloignant.
export function faisceau(couleur, force) {
  return new THREE.ShaderMaterial({
    uniforms: { teinte: { value: new THREE.Color(couleur) }, force: { value: force } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 n, o; varying float l; void main(){ l = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; o = -p.xyz; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 teinte; uniform float force; varying vec3 n, o; varying float l; void main(){ float b = abs(dot(normalize(n), normalize(o))); gl_FragColor = vec4(teinte * force * b * b * l * l * (3. - 2. * l), 1.); }"
  });
}

// La fumee des pneus et des pots : des bouffees reutilisees, jamais creees en route.
export function fumee(kit, N) {
  const lieu = new Float32Array(N * 3), forme = new Float32Array(N * 3), vie = Array.from({ length: N }, () => ({ t: 1, d: 1, v: new THREE.Vector3(), g: 1, f: 0 })), geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(lieu, 3)); geo.setAttribute("forme", new THREE.BufferAttribute(forme, 3)); // taille, opacite, tour
  const nuage = kit.paint(128, 128, g => { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = i ? 8 + i % 5 * 6 : 0, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 16 + i * 7 % 14, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(255,255,255,.22)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } });
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: nuage }, haut: { value: 600 }, teinte: { value: new THREE.Color(0xcfc4a8) } }, transparent: true, depthWrite: false,
    vertexShader: "attribute vec3 forme; uniform float haut; varying vec2 f; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); f = forme.yz; gl_Position = projectionMatrix * p; gl_PointSize = min(forme.x * haut * projectionMatrix[1][1] * .5 / -p.z, 900.); }",
    fragmentShader: "uniform sampler2D t; uniform vec3 teinte; varying vec2 f; void main(){ vec2 q = gl_PointCoord - .5; float c = cos(f.y), s = sin(f.y); q = mat2(c, s, -s, c) * q + .5; float a = texture2D(t, q).a * f.x; if (a < .004) discard; gl_FragColor = vec4(teinte * (.62 + .5 * (1. - gl_PointCoord.y)), a); }"
  });
  const nuee = new THREE.Points(geo, mat);
  nuee.frustumCulled = false; nuee.renderOrder = 6; nuee.visible = false;
  let suivant = 0;
  return {
    objet: nuee,
    // x, y, z : ou ; vx, vz : poussee ; g : grosseur finale ; f : force ; d : duree
    lance(x, y, z, vx, vz, g = 1, f = 0.4, d = 1.6) { const k = suivant++ % N, q = vie[k]; lieu.set([x, y, z], k * 3); q.v.set(vx, 0.35 + Math.random() * 0.3, vz); q.t = 0; q.d = d * (0.8 + Math.random() * 0.4); q.g = g * (0.8 + Math.random() * 0.5); q.f = f; forme[k * 3 + 2] = Math.random() * 6; nuee.visible = true; },
    avance(dt) {
      if (!nuee.visible) return;
      let actives = 0;
      for (let k = 0; k < N; k++) {
        const q = vie[k]; if (q.t >= 1) { forme[k * 3 + 1] = 0; continue; }
        q.t += dt / q.d; actives++;
        const frein = Math.exp(-2.2 * dt), t = Math.min(q.t, 1); q.v.x *= frein; q.v.z *= frein;
        lieu[k * 3] += q.v.x * dt; lieu[k * 3 + 1] += q.v.y * dt; lieu[k * 3 + 2] += q.v.z * dt;
        forme[k * 3] = q.g * (0.3 + 0.7 * Math.sqrt(t)); forme[k * 3 + 1] = q.f * Math.min(1, t * 9) * (1 - t) ** 1.5; forme[k * 3 + 2] += dt * 0.35;
      }
      mat.uniforms.haut.value = kit.renderer.domElement.height;
      geo.attributes.position.needsUpdate = geo.attributes.forme.needsUpdate = true;
      nuee.visible = actives > 0;
    }
  };
}
