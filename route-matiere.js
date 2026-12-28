// Les outils communs de la route : formes, hasard, relief, et surtout la matiere du monde.
// Toute chose posee dans le paysage passe par monde(mat) : la route tourne et descend au loin, le vent plie les herbes,
// et la brume prend la couleur du ciel derriere elle. Le char, lui, reste au centre, sur un bout de route bien droit.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), doux = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const hasard = g => (a = 0, b = 1) => { g = g * 16807 % 2147483647; return a + g / 2147483647 * (b - a); };
export const SOLEIL = V(-0.30, 0.098, 1).normalize();

// MONDE : longueur du parcours avant qu'il recommence. PAS : une borne. AXE : le milieu de la chaussee, pour que le char tienne sa droite.
export const MONDE = 480, PAS = 60, AXE = 2.3, EAU = -5.2;
// PRES : jusqu'ou un arbre est complet ; plus loin, une image le remplace.
export const REGLES = { pres: 52 };
export const U = { uT: { value: 0 }, uD: { value: 0 } };
// Ou se trouve une chose du parcours, vue du char : entre -240 et 240.
export const devant = z => ((z - U.uD.value + MONDE / 2) % MONDE + MONDE) % MONDE - MONDE / 2;

// Assemble des formes simples en un seul maillage, une couleur par sommet.
// Avec « blanc » (un point blanc de l'image), chaque forme peut aussi porter un morceau d'image : cadre = [u0, v0, u1, v1].
export function assembleur(blanc) {
  const d = new THREE.Object3D(), c = new THREE.Color();
  let tas = [];
  const pose = (geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, cadre) => { // s : un nombre ou [x, y, z]
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && !(blanc && k === "uv")) g.deleteAttribute(k);
    if (blanc) { const q = g.attributes.uv; for (let i = 0; i < n; i++) cadre ? q.setXY(i, mix(cadre[0], cadre[2], q.getX(i)), mix(cadre[1], cadre[3], q.getY(i))) : q.setXY(i, ...blanc); }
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
export const boite = (w, h, p) => new THREE.BoxGeometry(w, h, p), tube = (b, h, l, n = 8) => new THREE.CylinderGeometry(h, b, l, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), bille = (r, n = 8) => new THREE.SphereGeometry(r, n, Math.max(4, n * 0.7 | 0));
// Une boite aux aretes coupees : elle accroche la lumiere comme un vrai meuble.
export const bloc = (w, h, p, b = 0.03) => {
  const f = new THREE.Shape(), x = w / 2, y = h / 2;
  f.moveTo(b - x, -y); f.lineTo(x - b, -y); f.lineTo(x, b - y); f.lineTo(x, y - b); f.lineTo(x - b, y); f.lineTo(b - x, y); f.lineTo(-x, y - b); f.lineTo(-x, b - y); f.closePath();
  return new THREE.ExtrudeGeometry(f, { depth: p - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1 }).translate(0, 0, b - p / 2);
};
// Un barreau entre deux points.
export const barre = (pose, a, b, r, hex, n = 6) => { const m = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), l = dir.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize())); return pose(new THREE.CylinderGeometry(r, r, l, n, 1, true), hex, m.x, m.y, m.z, e.x, e.y, e.z); };

// Le relief : un fosse de chaque cote, un talus boise a gauche (x positif), une prairie qui descend vers la baie a droite.
export function hauteur(x, z) {
  const a = Math.abs(x), t = z / PAS * PI * 2, onde = Math.sin(t + x * 0.06) * 0.5 + Math.sin(t * 2 + 1.7 - x * 0.09) * 0.3 + Math.sin(t * 3 + x * 0.16) * 0.2;
  const fosse = -0.05 - 0.5 * doux(6.4, 8.8, a) + 0.42 * doux(9.2, 12.5, a);
  return x > 0
    ? fosse + doux(12, 62, a) * 5.5 + doux(60, 150, a) * 9 + onde * doux(9, 26, a) * 0.95
    : fosse - doux(24, 84, a) * 7.2 + onde * doux(9, 24, a) * 0.42 - doux(84, 150, a) * 4;
}

const f3 = v => `vec3(${v.toArray().map(k => k.toFixed(5)).join()})`, f1 = v => v.toFixed(2);
// Les couleurs du soir, deja en valeurs d'ecran : le ciel et la brume parlent la meme langue.
export const GLSL_CIEL = `
  const vec3 SOL = ${f3(SOLEIL)};
  float versSoleil(vec3 d){ return dot(normalize(d.xz + 1e-5), normalize(SOL.xz)) * .5 + .5; }
  vec3 horizon(vec3 d){
    float s = versSoleil(d);
    vec3 c = mix(vec3(.52,.55,.51), vec3(.80,.60,.45), smoothstep(.08, .70, s));
    return mix(c, vec3(1.,.735,.42), smoothstep(.70, 1., s));
  }`;
export const COURBE = `
  vec3 courbe(vec3 p){
    float a = clamp((p.z - 26.) / 230., 0., 1.), b = clamp((-p.z - 30.) / 210., 0., 1.);
    a = .5 - .5 * cos(a * 3.14159); b = .5 - .5 * cos(b * 3.14159);
    return p + vec3(b * 30. - a * 36., b * 9. - a * 4.2, 0.);
  }`;
export const courbe = p => { const a = 0.5 - 0.5 * Math.cos(clamp((p.z - 26) / 230) * PI), b = 0.5 - 0.5 * Math.cos(clamp((-p.z - 30) / 210) * PI); p.x += b * 30 - a * 36; p.y += b * 9 - a * 4.2; return p; };

// vent : force du vent ; boucle : longueur sur laquelle les instances tournent en rond (0 : la borne se deplace elle-meme) ;
// fil : lumiere qui traverse la feuille a contre-jour ; voile : brume fixe pour ce qui est tres loin ; affiche : panneau qui regarde ce point ;
// fondu : 1 l'arbre complet s'efface au loin, -1 son image le remplace ; plat : pour la passe des ombres ; carte : rien ne pousse la ou elle marque du gravier ; frag, sommet, tete : du code en plus.
export function monde(m, { vent = 0, boucle = 0, fil = 0, voile = -1, affiche = "", fondu = 0, plat = false, feuille = false, carte = null, sommet = "", frag = "", tete = "", uniforms = {} } = {}) {
  const demi = f1(boucle / 2), tour = boucle ? `float zo = mod(pied.z - uD + ${demi}, ${f1(boucle)}) - ${demi}; mp.z += zo - pied.z; pied.z = zo;` : "float zo = pied.z;";
  m.fog = false;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms, carte && { carte: { value: carte } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      uniform float uT, uD; varying vec3 vM; varying float vF; ${carte ? "uniform sampler2D carte;" : ""} ${tete}
      ${COURBE}`)
      .replace("#include <project_vertex>", `
      vec4 mp = vec4(transformed, 1.);
      vF = 0.;
      #ifdef USE_INSTANCING
        vec3 pied = instanceMatrix[3].xyz;
        mp = instanceMatrix * mp;
        ${tour}
        ${boucle && boucle < MONDE ? `mp.xyz = mix(pied, mp.xyz, 1. - smoothstep(${f1(boucle * 0.36)}, ${f1(boucle * 0.48)}, abs(zo)));` : ""}
        ${carte ? "mp.xyz = mix(mp.xyz, pied, smoothstep(.25, .55, texture2D(carte, vec2(pied.x / 128. + .5, (zo + uD) / 480.)).b));" : ""}
        ${fondu ? `vF = max(smoothstep(${f1(REGLES.pres - 9)}, ${f1(REGLES.pres)}, abs(zo)), ${fondu < 0 ? "1. - instanceMatrix[2][2]" : "0."});` : ""}
        ${affiche ? `vec3 pw = (modelMatrix * vec4(pied, 1.)).xyz; vec2 dv = normalize(${affiche}); vec3 dr = vec3(dv.y, 0., -dv.x);
        mp = vec4(pw + dr * position.x * instanceMatrix[0][0] + vec3(0., position.y * instanceMatrix[1][1], 0.), 1.);
        ${plat ? "" : "vNormal = normalize((viewMatrix * vec4(dr * position.x * 2.4 + vec3(dv.x * .7, .25 + position.y * .5, dv.y * .7), 0.)).xyz);"}` : "mp = modelMatrix * mp;"}
      #else
        mp = modelMatrix * mp;
      #endif
      ${vent ? `{ float hh = max(position.y, 0.) * ${vent.toFixed(3)}, g = .55 + .45 * sin(uT * .55 + mp.x * .05 - (mp.z + uD) * .045);
        mp.x += hh * (sin(uT * 1.9 + mp.x * .45 + (mp.z + uD) * .3) * .55 + .45) * g; mp.z -= hh * (.5 + .5 * sin(uT * 2.7 + mp.x * .8)) * g;
        vec2 ch = vec2(mp.x, max(abs(mp.z) - 3.6, 0.)); mp.x += sign(ch.x) * hh * 1.4 * exp(-dot(ch, ch) * .03); }` : ""}
      vec3 droit = mp.xyz;
      ${sommet}
      ${plat ? "" : "mp.xyz = courbe(mp.xyz);"}
      vM = mp.xyz;
      vec4 mvPosition = viewMatrix * mp;
      gl_Position = projectionMatrix * mvPosition;`)
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(droit, 1.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform float uT, uD; varying vec3 vM; varying float vF; ${tete}
      ${GLSL_CIEL}`)
      .replace("#include <map_fragment>", `${fondu ? `{ float gr = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (${fondu > 0 ? "gr < vF" : "gr >= vF"}) discard; }` : ""}
      #include <map_fragment>`)
      .replace("#include <opaque_fragment>", `${frag}
      ${fil ? `{ float c = max(dot(normalize(vM - cameraPosition), normalize(vec3(SOL.x, .16, SOL.z))), 0.); outgoingLight += diffuseColor.rgb * vec3(1.3, .85, .34) * ${f1(fil)} * c * c * c; }` : ""}
      #include <opaque_fragment>`)
      .replace("#include <fog_fragment>", `{
        vec3 r = vM - cameraPosition; float l = length(r); vec3 d = r / l;
        ${voile >= 0 ? `float k = ${f1(voile)} + ${f1(1 - voile)} * .75 * smoothstep(12., -5., vM.y);` : `float q = l / 150., k = 1. - exp(-q * q); k += (1. - k) * (1. - exp(-l / 80.)) * smoothstep(3., -4., vM.y) * .42;`}
        gl_FragColor.rgb = mix(gl_FragColor.rgb, horizon(d), clamp(k, 0., 1.));
      }`);
    // Une feuille vue de dos garde la lumiere de sa masse : sans ca, le feuillage scintille.
    if (feuille) s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
  };
  m.customProgramCacheKey = () => ["monde", vent, boucle, fil, voile, affiche, fondu, plat, feuille, !!carte, sommet, frag, tete].join("|");
  return m;
}
export const peint = plus => new THREE.MeshLambertMaterial({ vertexColors: true, ...plus });
