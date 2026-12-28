// Le ciel du soir : degrade, nuages eclaires par-dessous, soleil bas, rayons, premieres etoiles, et la baie qui reflete tout ca.
// Les nuages sont peints une seule fois dans deux grandes images, au chargement. Ensuite le ciel ne coute presque rien.
import * as THREE from "three";
import { SOLEIL, EAU, GLSL_CIEL, COURBE, U, PI } from "./route-matiere.js";

const BRUIT = `
  float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
  float masse(vec2 p, int n){ float a = .5, s = 0.; for (int i = 0; i < 7; i++) { if (i >= n) break; s += a * bruit(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }`;
// Direction <-> image : toute la largeur fait le tour, et l'horizon recoit plus de points que le zenith.
const PLAN = `
  vec3 versCiel(vec2 u){ float a = (u.x - .5) * 6.2831853, e = pow(u.y, 1.7) * 1.5707963; return vec3(sin(a) * cos(e), sin(e), cos(a) * cos(e)); }
  vec2 versImage(vec3 d){ return vec2(atan(d.x, d.z) / 6.2831853 + .5, pow(asin(clamp(d.y, 0., 1.)) / 1.5707963, 1. / 1.7)); }`;
const LIRE = `uniform sampler2D fond, nuages; uniform float uT; ${GLSL_CIEL} ${PLAN}
  vec4 nuage(vec3 d){ vec2 u = versImage(d); return texture2D(nuages, vec2(u.x + uT * .00022, u.y)); }
  vec3 leCiel(vec3 d){ vec4 n = nuage(d); return mix(texture2D(fond, versImage(d)).rgb, n.rgb, n.a); }`;

export function ciel({ road, renderer, leger }) {
  // ---- Les deux images peintes au chargement ----

  const cible = () => new THREE.WebGLRenderTarget(leger ? 2048 : 4096, leger ? 512 : 1024, { depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false });
  const fond = cible(), nuages = cible(), plaque = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), oeil = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const peins = (vers, avant, corps) => {
    plaque.material = new THREE.ShaderMaterial({ depthTest: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `varying vec2 u; ${GLSL_CIEL} ${BRUIT} ${PLAN} ${avant} void main(){ vec3 n = versCiel(u); float e = asin(n.y) * 57.29578, s = versSoleil(n), pres = max(dot(n, SOL), 0.); ${corps} }` });
    const image = renderer.getRenderTarget(); renderer.setRenderTarget(vers); renderer.render(plaque, oeil); renderer.setRenderTarget(image);
    plaque.material.dispose();
  };
  peins(fond, "", `
    vec3 a = mix(vec3(1.,.77,.45), vec3(.99,.62,.33), smoothstep(0., 4., e));
    a = mix(a, vec3(.89,.47,.30), smoothstep(3., 9., e)); a = mix(a, vec3(.58,.42,.36), smoothstep(7., 14., e)); a = mix(a, vec3(.27,.36,.36), smoothstep(11., 21., e));
    vec3 b = mix(vec3(.55,.57,.52), vec3(.76,.64,.52), smoothstep(1., 5., e));
    b = mix(b, vec3(.78,.57,.47), smoothstep(4., 9., e)); b = mix(b, vec3(.42,.50,.48), smoothstep(8., 18., e));
    vec3 c = mix(b, a, smoothstep(.22, .93, s));
    c = mix(c, vec3(.14,.29,.30), smoothstep(16., 36., e)); c = mix(c, vec3(.04,.12,.135), smoothstep(32., 78., e));
    c = mix(horizon(n), c, smoothstep(0., 3.5, e));
    // Des voiles tres hauts, tires par le vent.
    vec2 p = mat2(.86, .5, -.5, .86) * (n.xz / (n.y + .14)); p.x *= .42;
    float v = masse(p * 2.3 + masse(p * 1.1, 3) * 1.6, 6), k = smoothstep(.46, .82, v) * smoothstep(5., 13., e) * (1. - smoothstep(40., 70., e));
    c = mix(c, mix(vec3(.56,.52,.47), vec3(1.,.66,.40), smoothstep(.3, 1., s)) * (1. - smoothstep(10., 45., e) * .45), k * .55);
    gl_FragColor = vec4(c + (h2(gl_FragCoord.xy) - .5) / 255., 1.);`);
  // Des bancs longs pres de l'horizon. Le tour du ciel se referme : au raccord, on glisse d'un bruit a son voisin.
  peins(nuages, `
    float banc(float az, float e){ vec2 q = vec2(az * 5., e * .42); return masse(q * vec2(.55, 1.) + vec2(masse(q * .8 + 3.1, 4), masse(q * .8 + 19.7, 4)) * 1.5, 7); }
    float densite(float az, float e){ float t = smoothstep(.86, 1., abs(az) / 3.14159265) * .5, d = banc(az, e); return t > 0. ? mix(d, banc(az - sign(az) * 6.2831853, e), t) : d; }`, `
    // Le dessous du nuage est du cote du soleil : c'est lui qui brille.
    float az = (u.x - .5) * 6.2831853, d0 = densite(az, e), dessous = clamp((d0 - densite(az, e - .62)) * 7. + (d0 - densite(az, e - 1.24)) * 3., 0., 1.);
    float seuil = mix(.50, .58, smoothstep(12., 40., e)), d = smoothstep(seuil, seuil + .17, d0) * smoothstep(2.6, 6.5, e) * (1. - smoothstep(34., 62., e));
    float feu = pow(pres, 5.), tiede = smoothstep(.25, .95, s), mince = 1. - smoothstep(0., .75, d);
    vec3 corps = mix(vec3(.23,.33,.35), vec3(.50,.36,.33), tiede), clair = mix(vec3(.72,.60,.50), vec3(1.,.70,.40), tiede);
    corps = mix(corps, vec3(.80,.47,.30), feu * .7); clair = mix(clair, vec3(1.,.90,.62), feu);
    corps = mix(corps, vec3(.12,.23,.24), smoothstep(14., 34., e) * .75); clair = mix(clair, vec3(.62,.46,.38), smoothstep(16., 36., e) * .8);
    gl_FragColor = vec4(mix(corps, clair, clamp(dessous * .95 + mince * (.30 + .4 * feu), 0., 1.)), d * .94);`);

  // ---- Le dome, le soleil et les etoiles ----

  const uniforms = { fond: { value: fond.texture }, nuages: { value: nuages.texture }, ...U };
  const encre = plus => new THREE.ShaderMaterial({ uniforms, toneMapped: false, fog: false, ...plus });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), encre({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }",
    fragmentShader: `varying vec3 v; ${LIRE} ${BRUIT}
      void main(){
        vec3 d = normalize(v); vec4 n = nuage(d); vec3 c = texture2D(fond, versImage(d)).rgb;
        float r = acos(clamp(dot(d, SOL), -1., 1.)) * 57.29578, e = asin(clamp(d.y, 0., 1.)) * 57.29578;
        // Les etoiles naissent la ou le ciel est deja bleu-vert.
        float nuit = smoothstep(9., 30., e) * (1. - versSoleil(d) * .55);
        if (nuit > 0.) { vec2 g = vec2(atan(d.x, d.z) * 42., e * .8), i = floor(g), o = vec2(h2(i), h2(i + 41.7)); c += vec3(1., .95, .82) * nuit * smoothstep(.84, 1., h2(i + 9.1)) * smoothstep(.055 + .05 * o.y, 0., length(fract(g) - .5 - (o - .5) * .7)) * (.65 + .35 * sin(uT * (1. + o.x * 2.) + o.y * 40.)); }
        c += vec3(1., .52, .18) * exp(-r * .16) * .34 + vec3(1., .66, .30) * exp(-r * .5) * .28;
        c = mix(c, mix(vec3(1., .80, .47), vec3(1., .95, .78), smoothstep(-2.4, 1.6, (d.y - SOL.y) * 57.3)), smoothstep(2.55, 2.38, r));
        c = mix(c, n.rgb + vec3(1., .6, .26) * exp(-r * .32) * .3, n.a * mix(1., .72, exp(-r * .5)));
        gl_FragColor = vec4(c + (h2(gl_FragCoord.xy) - .5) / 200., 1.);
      }`
  }));
  dome.renderOrder = -5; dome.frustumCulled = false;
  road.add(dome);

  // La lune, deja haute du cote de la nuit : on la voit derriere Josephine.
  const lune = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), encre({
    transparent: true, depthWrite: false,
    vertexShader: "varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 u; ${BRUIT} void main(){ vec2 p = u * 2.1; float r = length(p), k = smoothstep(1., .96, r); vec3 c = mix(vec3(.98,.93,.80), vec3(.88,.86,.76), smoothstep(.36, .66, masse(p * 1.5 + 5., 5))); gl_FragColor = vec4(mix(vec3(.95,.88,.70), c, k), max(k * .92, .12 * exp(-(r - 1.) * 2.6) * smoothstep(2.1, 1.2, r))); }`
  }));
  lune.position.set(Math.sin(2.93), 0.205, Math.cos(2.93)).multiplyScalar(620); lune.lookAt(0, 3, 0); lune.renderOrder = -4;
  road.add(lune);

  // Les rayons passent devant les montagnes et derriere les arbres.
  const rayons = new THREE.Mesh(new THREE.PlaneGeometry(520, 330), encre({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 u; void main(){ u = (uv * 2. - 1.) * vec2(1.576, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 u; uniform float uT; ${BRUIT}
      void main(){ float r = length(u), a = atan(u.y, u.x), k = bruit(vec2(a * 5.2 + 40., uT * .05)) * .6 + bruit(vec2(a * 13. + 90., uT * .08 + 4.)) * .4;
        k = smoothstep(.38, .82, k) * smoothstep(.05, .24, r) * smoothstep(1., .18, r) + exp(-r * 5.5) * .42;
        gl_FragColor = vec4(vec3(1., .60, .25) * k * .30 * smoothstep(1., .8, abs(u.y)) * smoothstep(1.57, 1.2, abs(u.x)), 1.); }`
  }));
  rayons.position.copy(SOLEIL).multiplyScalar(340); rayons.lookAt(0, 3, -6); rayons.renderOrder = 4;
  road.add(rayons);

  // ---- L'eau : la baie, et les flaques de la route ----

  const EAU_GLSL = `varying vec3 w; varying float forme; ${LIRE} ${BRUIT}
    vec3 miroir(vec3 d, vec2 p, float houle){ vec2 n = vec2(bruit(p + uT * .45) + bruit(p * 2.3 - uT * .6) * .5, bruit(p + 17.3 + uT * .38) + bruit(p * 2.1 + 5. + uT * .5) * .5) - .75; vec3 q = reflect(d, normalize(vec3(n.x * houle, 1., n.y * houle))); q.y = abs(q.y) + .004; return normalize(q); }`;
  const pose = f => `varying vec3 w; varying float forme; ${f ? `attribute float bord; ${COURBE}` : ""} void main(){ forme = ${f ? "bord" : "1."}; vec4 p = modelMatrix * vec4(position, 1.); ${f ? "p.xyz = courbe(p.xyz);" : ""} w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
  const baie = new THREE.Mesh(new THREE.RingGeometry(46, 470, 40, 1, -0.42, 2.3).rotateX(-PI / 2).rotateY(PI), encre({
    vertexShader: pose(false),
    fragmentShader: `${EAU_GLSL}
      void main(){
        vec3 r = w - cameraPosition; float l = length(r); vec3 d = r / l; float loin = smoothstep(60., 330., l);
        vec3 c = mix(vec3(.10,.20,.21), leCiel(miroir(d, w.xz * vec2(.05, .30), mix(.10, .025, loin))), .80);
        float a = abs(atan(d.x, d.z) - atan(SOL.x, SOL.z)), b = bruit(vec2(w.x * .55, w.z * .9 - uT * .5)) * bruit(vec2(w.x * .21 + uT * .3, w.z * .33));
        c += vec3(1., .74, .38) * exp(-a * a * mix(170., 520., loin)) * (smoothstep(.16, .5, b) * .85 + .32);
        gl_FragColor = vec4(mix(c, horizon(d), smoothstep(250., 470., l) * .75), 1.);
      }` }));
  baie.position.y = EAU; baie.renderOrder = -1;
  road.add(baie);
  // Une flaque : l'attribut « bord » va de 0 (le bord) a 1 (le milieu), le ciel fait le reste.
  const flaque = encre({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: pose(true),
    fragmentShader: `uniform float uD; ${EAU_GLSL}
      void main(){
        vec3 r = w - cameraPosition; float l = length(r); vec3 d = r / l; float f = mix(.30, 1., pow(1. - max(-d.y, 0.), 3.)), k = forme + (bruit(vec2(w.x, w.z + uD) * 1.6) - .5) * .07;
        // Autour de l'eau, l'asphalte mouille est plus sombre. Dans l'eau, le ciel et l'eclat du soleil.
        vec3 q = miroir(d, vec2(w.x, w.z + uD) * 4., .010), c = mix(vec3(.08,.11,.12), leCiel(q) * 1.04, f) + vec3(1., .74, .40) * pow(max(dot(q, SOL), 0.), 26.) * .55; float eau = smoothstep(.16, .42, k);
        gl_FragColor = vec4(mix(vec3(.085,.085,.09), c, eau), mix(smoothstep(.0, .24, k) * .42, .96, eau) * (1. - smoothstep(50., 105., l)));
      }` });

  // ---- La petite scene dont on tire les reflets du char ----

  function reflets() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), encre({
      side: THREE.BackSide, vertexShader: "varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec3 v; ${LIRE}
        void main(){ vec3 d = normalize(v), c = pow(leCiel(vec3(d.x, max(d.y, .002), d.z)), vec3(2.2)) * 1.25; float s = max(dot(d, SOL), 0.), v = versSoleil(d);
          c += vec3(1., .55, .22) * (pow(s, 14.) * .9 + pow(s, 260.) * 14.);
          // Les arbres font une bande sombre a l'horizon, et le sol renvoie un peu de lumiere chaude.
          c = mix(c, vec3(.030,.055,.042), smoothstep(.13, .05, d.y) * (1. - smoothstep(.55, .9, v)) * .8);
          gl_FragColor = vec4(mix(c, mix(vec3(.045,.050,.048), vec3(.15,.095,.055), v), smoothstep(.01, -.06, d.y)), 1.); }`
    })));
    return s;
  }
  return { flaque, reflets };
}
