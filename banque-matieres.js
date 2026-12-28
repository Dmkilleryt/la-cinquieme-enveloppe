// Le decor de la banque : un seul fichier compact, eclaire d'avance dans Blender (dossier source-banque), et les matieres qui savent le lire.
// Chaque point porte sa teinte, sa rugosite, la lumiere recue et ses creux. Les reflets viennent d'une photo ronde de chaque salle.
import * as THREE from "three";

const OU = "modeles/", FORT = 4, FORT_REFLET = 8; // la plus forte lumiere ecrite dans les images

// ---- Le fichier ----
async function lisFichier() {
  let b = await (await fetch(OU + "banque.dat")).arrayBuffer();
  if (new Uint8Array(b, 0, 2)[0] === 0x1f) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const long = new Uint32Array(b, 0, 1)[0], tete = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, long))), base = 4 + long;
  // Chaque colonne est ecrite en ecarts : on les additionne. pas : place prise par point, pour rester aligne sur 4 octets.
  const lis = (T, ou, n, c, pas = c) => { const s = new T(b, base + ou, n * c), out = new T(n * pas); for (let k = 0; k < c; k++) for (let i = 0, v = 0; i < n; i++) out[i * pas + k] = v = (v + s[k * n + i]) % 4294967296; return out; };
  const geo = q => {
    const g = new THREE.BufferGeometry(), at = (nom, a, c, norme) => g.setAttribute(nom, new THREE.BufferAttribute(a, c, norme)), P = lis(Uint16Array, q.P, q.n, 3), U = lis(Uint16Array, q.U, q.n, 2);
    at("position", Float32Array.from(P, (v, i) => q.m[i % 3] + v * q.k), 3); at("uv", Float32Array.from(U, (v, i) => q.um[i % 2] + v * q.uk), 2);
    at("normal", lis(Int8Array, q.N, q.n, 3, 4), 4, true); at("teinte", lis(Uint8Array, q.C, q.n, 4), 4, true);
    if ("G" in q) at("cuit", lis(Uint8Array, q.G, q.n, 4), 4, true); if ("L" in q) at("uvl", lis(Uint16Array, q.L, q.n, 2), 2, true);
    const I = lis(Uint32Array, q.I, q.t, 1); g.setIndex(new THREE.BufferAttribute(q.n < 65536 ? Uint16Array.from(I) : I, 1)); g.computeBoundingSphere();
    return g;
  };
  return { ...tete, geo };
}

// ---- Les matieres ----
const SOMMET_TETE = `
attribute vec4 teinte, cuit; varying vec4 vTeinte, vCuit; varying vec3 vMonde, vLocal, vFace, vNord; varying vec2 vIci;
#ifdef PLANCHE
attribute vec2 uvl; varying vec2 vUvl;
#endif
#ifdef PERCE
attribute vec3 repos; varying vec3 vCoupe; uniform float uPointe;
#endif
`;
const SOMMET = `
vTeinte = teinte; vCuit = cuit; vIci = uv; vLocal = position; vFace = normal; vec4 ici = vec4(transformed, 1.); vec3 nord = normal;
#ifdef USE_INSTANCING
ici = instanceMatrix * ici; nord = mat3(instanceMatrix) * nord;
#endif
#ifdef PLANCHE
vUvl = uvl;
#endif
#ifdef PERCE
vCoupe = ici.xyz + repos;
#endif
vMonde = (modelMatrix * ici).xyz; vNord = mat3(modelMatrix) * nord;`;
const TETE = `
varying vec4 vTeinte, vCuit; varying vec3 vMonde, vLocal, vFace, vNord; varying vec2 vIci;
uniform sampler2D uUsure, uImage, uLum, uAutre; uniform vec3 uForce, uMin, uMax, uCentre; uniform float uChaud, uTemps;
#ifdef PLANCHE
varying vec2 vUvl;
#endif
#ifdef PERCE
varying vec3 vCoupe; uniform float uPointe;
#endif
vec3 usure(float k) { vec3 a = abs(vFace); return texture2D(uUsure, (a.x > a.y && a.x > a.z ? vLocal.zy : a.y > a.z ? vLocal.xz : vLocal.xy) * k).rgb; }
`;
// Le reflet part du point regarde, pas du centre de la salle : on cherche ou le rayon touche les murs.
const BOITE = `
vec3 boite(vec3 d) { vec3 a = (uMax - vMonde) / d, b = (uMin - vMonde) / d, m = max(a, b); return vMonde + d * max(0.05, min(min(m.x, m.y), m.z)) - uCentre; }
`;
const TON = `
vec3 ton = vTeinte.rgb * vTeinte.rgb, use = usure(.55), im = vec3(.5); float rug = vTeinte.a, met = 0., feu = 0., creux = 1.;
#ifndef PLANCHE
creux = vCuit.a;
#endif
#ifdef IMAGE
{ vec4 t = texture2D(uImage, vIci); im = t.rgb; ton *= im; diffuseColor.a *= t.a; rug += (use.r - .5) * .16; }
#endif
#ifdef UNI
met = step(.5, rug); rug = (rug - met * .502) / .49; rug += (use.r - .5) * mix(.14, .34, met) + (use.b - .5) * .16 * met; ton *= 1. + (use.g - .5) * mix(.16, .3, met);
#endif
#ifdef METAL
met = METAL; rug += (use.b - .5) * .12;
#endif
#ifdef RUE
{ vec2 q = vMonde.xz; float grain = texture2D(uUsure, q * .8).g, gros = texture2D(uUsure, q * .045).r + texture2D(uUsure, q * .19).r * .35, dalle = step(.3, ton.r);
  vec2 j = abs(fract(q / 1.5) - .5); float joint = smoothstep(.482, .494, max(j.x, j.y)) * dalle, flaque = smoothstep(.74, .8, gros) * (1. - joint) * mix(1., .55, dalle);
  ton *= (.7 + grain * .6) * (1. - joint * .55) * mix(1., .4, flaque); rug = mix(.72 - (grain - .5) * .3, .05, flaque); }
#endif
// Le laiton se ternit dans les creux, le reste s'y salit un peu.
ton *= mix(mix(vec3(.62, .58, .52), vec3(.42, .36, .27), met), vec3(1.), smoothstep(.12, .8, creux));
#ifdef PERCE
feu = uChaud * pow(1. - clamp(bord / .5, 0., 1.), 3.); ton *= mix(1., .35, pow(1. - clamp(bord / .22, 0., 1.), 2.));
#endif
diffuseColor.rgb = ton;`;
// La coupe suit le cone de la meche, avec un bord dechiquete.
const COUPE = `
#ifdef PERCE
float tourne = atan(vCoupe.y, vCoupe.x), dent = sin(tourne * 17.) * .018 + sin(tourne * 41. + 1.3) * .012, bord = length(vCoupe.xy) - (1.3 + dent) * clamp((vCoupe.z - uPointe) / 2.8, 0., 1.);
if (bord < 0.) discard;
#endif`;
const BOSSE = `
#ifdef BOSSE
{ float h = dot(im, vec3(.34)); vec2 dh = vec2(dFdx(h), dFdy(h)) * float(BOSSE); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2)); }
#endif`;
const FEU = `
#ifdef PERCE
totalEmissiveRadiance += vec3(3.4, .62, .05) * feu + vec3(.8, .8, .4) * feu * feu * .5;
if (!gl_FrontFacing) { totalEmissiveRadiance += vec3(1.6, .3, .03) * uChaud * .35; }
#endif
#ifdef BRAISE
{ float n = texture2D(uUsure, vIci * 3. + vLocal.xy * .9).r; totalEmissiveRadiance += vec3(5., 1.1, .12) * uChaud * uChaud * smoothstep(.25, .8, n + uChaud * .35) ; }
#endif`;
// Une surface fixe : sa lumiere est deja connue. On ajoute les deux lampes qui bougent, l'ombre des objets mobiles et les reflets.
const CUITE = `
vec3 geometryPosition = - vViewPosition, geometryNormal = normal, geometryViewDir = normalize(vViewPosition), geometryClearcoatNormal = vec3(0.);
IncidentLight directLight; PointLight pointLight;
#pragma unroll_loop_start
for (int i = 0; i < NUM_POINT_LIGHTS; i ++) { pointLight = pointLights[i]; getPointLightInfo(pointLight, geometryPosition, directLight); RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
#pragma unroll_loop_end
float ombre = 1.;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
{ DirectionalLightShadow s = directionalLightShadows[0]; if (receiveShadow) ombre = getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]); }
#endif
#ifdef PLANCHE
vec3 recu = texture2D(uLum, vUvl).rgb; creux = clamp(.45 + dot(recu, vec3(.7)), 0., 1.);
#else
vec3 recu = vCuit.rgb;
#endif
recu = recu * recu * ${FORT.toFixed(1)} * uForce * mix(vec3(.42, .45, .5), vec3(1.), ombre);
vec3 versNous = reflect(-geometryViewDir, geometryNormal); versNous = inverseTransformDirection(normalize(mix(versNous, geometryNormal, material.roughness * material.roughness)), viewMatrix);
vec3 reflet = textureCubeUV(envMap, normalize(boite(versNous)), material.roughness).rgb * uForce * envMapIntensity;
// Un coin sombre ne renvoie pas la lumiere d'une lampe qu'il ne voit pas.
reflet *= mix(1., clamp(creux * creux + dot(recu, vec3(.5)) * creux, 0., 1.), .75) * mix(.7, 1., ombre);
RE_IndirectSpecular(reflet, recu * PI, vec3(0.), geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);`;
const MOBILE = `#include <lights_fragment_maps>
irradiance *= creux; iblIrradiance *= creux * uForce; radiance *= mix(creux, 1., .15) * uForce;`;
const VITRE = `
{ vec3 vue = normalize(vMonde - cameraPosition), nn = normalize(vNord), rf = reflect(vue, nn); float f = .05 + .95 * pow(1. - abs(dot(vue, nn)), 5.), or = max(ton.r, ton.b);
#ifdef DEHORS
  outgoingLight = ton * (textureCubeUV(uAutre, normalize(boite(vue)), .1).rgb * 2.4 + .22) + textureCubeUV(envMap, rf, .05).rgb * f * 1.2;
#else
  outgoingLight = textureCubeUV(uAutre, vue, .12).rgb * 1.5 + textureCubeUV(envMap, normalize(boite(rf)), .05).rgb * f;
#endif
}
#include <opaque_fragment>`;

export async function ouvre({ renderer, leger, images }) {
  const net = leger ? 4 : 8, lecteur = new THREE.TextureLoader(), vide = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); vide.needsUpdate = true;
  const image = async (nom, couleur, repete = true) => { const t = await lecteur.loadAsync(`${OU}banque-${nom}.webp`); if (couleur) t.colorSpace = THREE.SRGBColorSpace; if (repete) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = net; } return t; };
  const pmrem = new THREE.PMREMGenerator(renderer);
  // Les photos rondes : 8 bits, serrees par une racine carree. On les remet a plat, puis three.js en tire des reflets nets ou flous.
  const table = new Uint16Array(256); for (let i = 0; i < 256; i++) table[i] = THREE.DataUtils.toHalfFloat((i / 255) ** 2 * FORT_REFLET);
  const panorama = async nom => {
    const b = await createImageBitmap(await (await fetch(`${OU}banque-reflet-${nom}.webp`)).blob(), { colorSpaceConversion: "none" }), { width: w, height: h } = b, c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0); const s = g.getImageData(0, 0, w, h).data, out = new Uint16Array(w * h * 4), un = THREE.DataUtils.toHalfFloat(1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, z = ((h - 1 - y) * w + x) * 4; out[z] = table[s[a]]; out[z + 1] = table[s[a + 1]]; out[z + 2] = table[s[a + 2]]; out[z + 3] = un; }
    const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    const env = pmrem.fromEquirectangular(t).texture; t.dispose(); b.close(); return env;
  };
  const [fichier, usure, marbre, creme, pierre, bois, ciel, lDehors, lHall, lSalle, rDehors, rHall, rClients, rSalle] = await Promise.all([lisFichier(), image("usure"), ...["marbre", "creme", "pierre", "bois"].map(n => image(n, true)), image("ciel", true, false), ...["dehors", "hall", "salle"].map(n => image("lumiere-" + n, false, false)), ...["dehors", "hall", "clients", "salle"].map(panorama)]);
  pmrem.dispose();
  const reflets = { dehors: rDehors, hall: rHall, clients: rClients, salle: rSalle }, lumieres = { dehors: lDehors, hall: lHall, clients: lHall, salle: lSalle };
  Object.assign(images, { marbre, creme, pierre, bois });

  // Ce que le film regle a chaque image. force : la lumiere de chaque lieu.
  const f = { force: { dehors: { value: new THREE.Color(1, 1, 1) }, hall: { value: new THREE.Color(1, 1, 1) }, clients: null, salle: { value: new THREE.Color(1, 1, 1) } }, pointe: { value: 9 }, chaud: { value: 0 }, temps: { value: 0 } };
  f.force.clients = f.force.hall;
  const FAM = { // famille : [reglages, options de three.js]
    uni: [{ UNI: 1 }], marbre: [{ IMAGE: 1 }], creme: [{ IMAGE: 1 }], pierre: [{ IMAGE: 1, BOSSE: "0.05" }], bois: [{ IMAGE: 1, BOSSE: "0.012" }], asphalte: [{ RUE: 1 }], tapis: [{ IMAGE: 1, BOSSE: "0.006" }], liasse: [{ IMAGE: 1, BOSSE: "0.006" }], toile: [{ IMAGE: 1, BOSSE: "0.012" }],
    lingot: [{ IMAGE: 1, METAL: ".55", BOSSE: "0.004" }], numero: [{ IMAGE: 1, METAL: ".7" }], grave: [{ IMAGE: 1, METAL: ".92", BOSSE: "0.01" }], affiche: [{ IMAGE: 1 }, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }], tranche: [{ IMAGE: 1, METAL: ".7", PERCE: 1, TRANCHE: 1, BRAISE: 1, BOSSE: "0.02" }, { side: THREE.DoubleSide }], braise: [{ METAL: ".8", BRAISE: 1 }], vitre: [{ VITRE: 1 }], verre: [{}, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }]
  };
  const faites = new Map();
  // genre : cuite (lumiere par point), planche (lumiere en image) ou mobile (lumieres de la scene). perce : la meche y fait son trou.
  function matiere(fam, genre, zone, perce = false) {
    const cle = [fam, genre, zone, perce].join(); if (faites.has(cle)) return faites.get(cle);
    if (fam === "lueur") { const m = new THREE.MeshBasicMaterial({ fog: zone !== "dehors" }); m.onBeforeCompile = s => { s.uniforms.uForce = f.force[zone] ?? f.force.hall; s.vertexShader = "attribute vec4 teinte; varying vec4 vTeinte;\n" + s.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvTeinte = teinte;"); s.fragmentShader = "varying vec4 vTeinte; uniform vec3 uForce;\n" + s.fragmentShader.replace("#include <map_fragment>", "diffuseColor.rgb = vTeinte.rgb * vTeinte.rgb * 1.9 * mix(vec3(1.), uForce, .5);"); }; m.customProgramCacheKey = () => "banque-lueur"; faites.set(cle, m); return m; }
    const [def, plus] = FAM[fam] ?? FAM.uni, D = { ...def }, m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...plus }), lieu = zone ?? "hall", boite = fichier.sondes[fam === "vitre" && zone === "dehors" ? "clients" : lieu];
    if (genre !== "mobile") D.CUITE = 1; if (genre === "planche") D.PLANCHE = 1; if (perce) { D.PERCE = 1; m.side = THREE.DoubleSide; } if (fam === "vitre" && zone === "dehors") D.DEHORS = 1;
    m.envMap = reflets[lieu]; m.defines = { ...m.defines, ...D };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uUsure: { value: usure }, uImage: { value: images[fam] ?? vide }, uLum: { value: genre === "planche" ? lumieres[lieu] : vide }, uAutre: { value: fam === "vitre" ? (zone === "dehors" ? rClients : rDehors) : vide }, uForce: f.force[lieu], uMin: { value: new THREE.Vector3(...boite.min) }, uMax: { value: new THREE.Vector3(...boite.max) }, uCentre: { value: new THREE.Vector3(...boite.p) }, uPointe: f.pointe, uChaud: f.chaud, uTemps: f.temps });
      s.vertexShader = SOMMET_TETE + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>${D.TRANCHE ? "\nfloat zt = mix(-.62, .02, position.z + .62), kr = clamp((zt - uPointe) / 2.8, 0., 1.); transformed = vec3(position.xy * kr, zt);" : ""}`).replace("#include <fog_vertex>", "#include <fog_vertex>" + SOMMET + (D.TRANCHE ? "\nvCoupe = vec3(9.);" : ""));
      let x = s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>" + COUPE).replace("#include <map_fragment>", TON).replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(rug, .04, 1.);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = met;").replace("#include <normal_fragment_maps>", BOSSE).replace("#include <emissivemap_fragment>", FEU);
      if (D.CUITE) x = x.replace("#include <lights_fragment_begin>", CUITE).replace("#include <lights_fragment_maps>", "").replace("#include <lights_fragment_end>", ""); else x = x.replace("#include <lights_fragment_maps>", MOBILE);
      if (D.VITRE) x = x.replace("#include <opaque_fragment>", VITRE);
      s.fragmentShader = TETE + x.replace("void main() {", BOITE + "void main() {");
    };
    m.customProgramCacheKey = () => "banque" + JSON.stringify(D);
    faites.set(cle, m); return m;
  }
  return { fichier, matiere, reflets, ciel, usure, f };
}
