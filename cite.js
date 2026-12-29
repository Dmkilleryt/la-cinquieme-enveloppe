// Les villes de la suite, telles qu'elles sont dans le mod : memes murs, memes couleurs, memes lampes. Ici on les lit, on les eclaire et on pose la mer et le ciel.
import * as THREE from "three";

const LAMPES = 32, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Un fichier compresse : la longueur de l'entete, l'entete, puis les tableaux a la suite.
export async function ouvre(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} : ${r.status}`);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(b).getUint32(0, true);
  let at = 4 + n;
  return { tete: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), prend(Type, combien) { at += -at & (Type.BYTES_PER_ELEMENT - 1); const t = new Type(b, at, combien); at += t.byteLength; return t; } };
}

// Les lampes, partagees par les murs et par l'eau. xyz : la place ; w : allumee ou non, de 0 a 1.
export const feux = () => ({ lampes: { value: Array.from({ length: LAMPES }, () => new THREE.Vector4(0, -999, 0, 0)) }, teinte: { value: new THREE.Color(0xffb45c) }, force: { value: 1 }, onde: { value: 0 }, front: { value: 1e4 }, dalles: { value: 0 } });

export async function cite(nom, feu, { ombre = true } = {}) {
  const { tete, prend } = await ouvre(`modeles/villes/${nom}.ville`), n = tete.points;
  const x = prend(Int16Array, n), y = prend(Int16Array, n), z = prend(Int16Array, n), t = prend(Uint8Array, n), index = prend(Uint32Array, tete.indices);
  const place = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { place[i * 3] = x[i] / 80; place[i * 3 + 1] = y[i] / 80; place[i * 3 + 2] = z[i] / 80; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(place, 3));
  geo.setAttribute("teinte", new THREE.BufferAttribute(t, 1));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  const c = tete.teintes, couleurs = c.map(q => new THREE.Color().setRGB(q[0] / 255, q[1] / 255, q[2] / 255, THREE.SRGBColorSpace)), grains = c.map(q => V(q[3] / 100, q[4] / 100, q[5] / 100));
  const mat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1, metalness: 1 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, feu, { couleurs: { value: couleurs }, grains: { value: grains } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute float teinte; uniform vec3 couleurs[${c.length}]; uniform vec3 grains[${c.length}]; varying vec3 vT, vG, vP;`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nint q = int(teinte + .5); vT = couleurs[q]; vG = grains[q]; vP = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vT, vG, vP; uniform vec4 lampes[${LAMPES}]; uniform vec3 teinteLampe; uniform float force, front, dalles;
    float grain(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }`)
      .replace("#include <color_fragment>", `diffuseColor.rgb = vT;
        vec3 cote = normalize(cross(dFdx(vP), dFdy(vP)));
        // Une fenetre s'allume quand la vague de lumiere l'atteint, avec un petit retard propre a chacune. Avant, c'est du verre noir.
        float ici = smoothstep(0., 9., front - vP.x - fract(sin(dot(floor(vP * .45), vec3(12.9, 78.2, 37.7))) * 43758.5) * 34.);
        if (vG.z > .05) diffuseColor.rgb *= mix(.1, 1., ici);
        // Le sol vit un peu : des plaques plus sombres, et des joints de beton au port.
        if (cote.y > .9) {
          float net = 1. - smoothstep(.02, .3, fwidth(vP.x) + fwidth(vP.z)), taches = grain(vP.xz * .11) * .6 + grain(vP.xz * .43) * .4;
          diffuseColor.rgb *= .8 + taches * .36;
          vec2 j = abs(fract(vP.xz / 4.) - .5) * 4.; diffuseColor.rgb *= 1. - dalles * net * .42 * smoothstep(.06, .0, min(2. - j.x, 2. - j.y));
          diffuseColor.rgb *= 1. - dalles * net * .2 * smoothstep(.62, .8, grain(vP.xz * 1.7 + 9.));
        } else diffuseColor.rgb *= .94 + .1 * grain(vec2(vP.x + vP.z, vP.y) * .5);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(1. - vG.x * .8, .12, 1.);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vG.y * .55;")
      .replace("#include <emissivemap_fragment>", `totalEmissiveRadiance = vT * min(vG.z, 1.6) * 1.15 * ici;
        vec3 chaud = vec3(0.);
        for (int i = 0; i < ${LAMPES}; i++) { vec3 d = lampes[i].xyz - vP; float l = dot(d, d); if (lampes[i].w > 0. && l < 520.) chaud += lampes[i].w * (max(dot(cote, d) / sqrt(l + .01), 0.) * .85 + .15) * pow(1. - l / 520., 2.) / (1. + l * .045); }
        totalEmissiveRadiance += vT * teinteLampe * chaud * force * 2.6;`);
    s.uniforms.teinteLampe = feu.teinte;
  };
  mat.customProgramCacheKey = () => "cite" + c.length;
  const ville = new THREE.Mesh(geo, mat);
  ville.castShadow = ville.receiveShadow = ombre;
  ville.frustumCulled = false;
  return { ville, tete, lampes: tete.lampes };
}

// Les ampoules : un seul paquet de points lumineux, plus un halo.
export function ampoules(kit, feu) {
  const halo = kit.paint(64, 64, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); d.addColorStop(0, "#fff"); d.addColorStop(0.12, "#ffffffc0"); d.addColorStop(0.4, "#ffffff30"); d.addColorStop(1, "#fff0"); g.fillStyle = d; g.fillRect(0, 0, w, w); });
  const geo = new THREE.InstancedBufferGeometry(), rang = new Float32Array(LAMPES).map((_, i) => i);
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute("rang", new THREE.InstancedBufferAttribute(rang, 1)); geo.instanceCount = LAMPES;
  const mat = new THREE.ShaderMaterial({ uniforms: { ...feu, halo: { value: halo } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float rang; uniform vec4 lampes[${LAMPES}]; varying vec2 u; varying float f;
      void main(){ vec4 l = lampes[int(rang + .5)]; u = position.xy * .5 + .5; f = l.w; vec4 q = viewMatrix * vec4(l.xyz, 1.); q.z += .7; q.xy += position.xy * (1.1 + -q.z * .012) * step(.001, l.w); gl_Position = projectionMatrix * q; }`,
    fragmentShader: "uniform sampler2D halo; uniform vec3 teinte; varying vec2 u; varying float f; void main(){ gl_FragColor = vec4(teinte * 1.3, texture2D(halo, u).a * f * .8);\n#include <colorspace_fragment>\n}" });
  const o = new THREE.Mesh(geo, mat);
  o.frustumCulled = false; o.renderOrder = 6;
  return o;
}

// Le ciel, l'eau et leur accord. Chaque ville donne ses couleurs ; tout glisse de l'une a l'autre.
const CIEL = { haut: 0x071a1c, bas: 0x24483f, lueur: 0xd98a3c, soleil: [-0.2, 0.05, -1], eau: 0x0a2429, etoiles: 1, aurore: 0, disque: 0 };
export function ciel(kit, feu) {
  const u = { haut: { value: new THREE.Color() }, bas: { value: new THREE.Color() }, lueur: { value: new THREE.Color() }, eau: { value: new THREE.Color() }, soleil: { value: V(0, 0.05, -1) }, etoiles: { value: 1 }, aurore: { value: 0 }, disque: { value: 0 }, onde: feu.onde };
  const VOUTE = `uniform vec3 haut, bas, lueur, soleil; uniform float etoiles, aurore, onde, disque;
    float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
    vec3 voute(vec3 d){
      float h = max(d.y, 0.), s = max(dot(normalize(d), normalize(soleil)), 0.);
      vec3 c = mix(bas, haut, 1. - exp(-h * 4.2));
      c += lueur * (pow(s, 5.) * .32 * exp(-h * 3.5) + pow(s, 60.) * .5 + smoothstep(.99955, .99972, s) * disque);
      if (aurore > 0.) { float a = atan(d.x, -d.z) * 3.; float v = bruit(vec2(a * 1.6 + onde * .05, onde * .04)) * .5 + bruit(vec2(a * 5., onde * .09)) * .22; float r = smoothstep(.1 + v * .5, .16 + v * .5, h) * exp(-max(h - .16 - v * .5, 0.) * 4.4); c += vec3(.12, .75, .5) * r * aurore * (.45 + .55 * bruit(vec2(a * 22., onde * .3))); }
      return c;
    }`;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(620, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec3 d; ${VOUTE}
    void main(){ vec3 n = normalize(d), c = voute(n);
      if (etoiles > 0. && n.y > .02) { vec2 p = vec2(atan(n.x, n.z) * 130., n.y * 170.), i = floor(p); float h = fract(sin(dot(i, vec2(12.99, 78.23))) * 43758.5); c += etoiles * step(.975, h) * smoothstep(.3, 0., length(fract(p) - .5)) * (h - .97) * 26. * smoothstep(.02, .3, n.y); }
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  dome.frustumCulled = false; dome.renderOrder = -5;
  // L'eau : deux houles qui se croisent. Elle reflete le ciel et chaque lampe allumee.
  const nb = kit.leger ? 12 : LAMPES, mer = new THREE.Mesh(new THREE.PlaneGeometry(1240, 1240).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...u, ...feu, onde: feu.onde }, vertexShader: "varying vec3 p; void main(){ vec4 q = modelMatrix * vec4(position, 1.); p = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }", fragmentShader: `varying vec3 p; uniform vec3 eau, teinte; uniform vec4 lampes[${LAMPES}]; uniform float force; ${VOUTE}
    vec2 pente(vec2 q){ vec2 e = vec2(.09, 0.); vec2 a = q * .42 + vec2(onde * .22, onde * .1), b = q * 1.15 - vec2(onde * .3, -onde * .24); float o = bruit(a) + bruit(b) * .42; return vec2(bruit(a + e.xy) + bruit(b + e.xy) * .42 - o, bruit(a + e.yx) + bruit(b + e.yx) * .42 - o) / e.x; }
    void main(){
      vec3 v = p - cameraPosition; float loin = length(v); v /= loin;
      vec2 g = pente(p.xz) * (.13 / (1. + loin * .012)); vec3 n = normalize(vec3(-g.x, 1., -g.y)), r = reflect(v, n); r.y = abs(r.y);
      float f = .04 + .96 * pow(1. - max(dot(-v, n), 0.), 5.);
      vec3 c = mix(eau, voute(r), clamp(f, 0., .92)), s = vec3(0.);
      for (int i = 0; i < ${nb}; i++) if (lampes[i].w > 0.) { vec3 l = lampes[i].xyz - p; float d = length(l); s += lampes[i].w * teinte * (pow(max(dot(r, l / d), 0.), 420.) * 1.9 + pow(max(dot(r, l / d), 0.), 40.) * .022) * exp(-d * .014); }
      c += s * force * (.35 + f);
      c = mix(c, voute(normalize(vec3(v.x, .015, v.z))), smoothstep(140., 560., loin));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  mer.frustumCulled = false;
  const but = { ...CIEL }, a = new THREE.Color();
  return { dome, mer, u,
    // Vers une nouvelle ambiance : k = 1 tout de suite.
    vers(q, k) { const b = { ...CIEL, ...q }; for (const n of ["haut", "bas", "lueur", "eau"]) u[n].value.lerp(a.set(b[n]), k); u.soleil.value.lerp(V(...b.soleil), k); for (const n of ["etoiles", "aurore", "disque"]) u[n].value += (b[n] - u[n].value) * k; Object.assign(but, b); },
    suit(oeil) { dome.position.set(oeil.x, 0, oeil.z); } };
}
