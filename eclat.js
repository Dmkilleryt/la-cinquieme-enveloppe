// La finition de l'image : ombres de contact, lumieres qui debordent, etalonnage du lieu, bords assombris, grain tres fin.
// Le lieu est dessine dans une image a part, avec sa profondeur. Tout le reste se calcule a partir de ces deux-la.
import * as THREE from "three";

const SOMMET = "varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
const TON = { contraste: 1, couleur: 1, ombres: [0, 0, 0], clairs: [0, 0, 0] };

export function eclat(renderer) {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const ecran = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  ecran.frustumCulled = false;
  scene.add(ecran);
  const encre = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: SOMMET, fragmentShader: "varying vec2 u;" + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const deux = () => ({ value: new THREE.Vector2() });

  // Ombres de contact, a la moitie de la taille : on regarde autour de chaque point si quelque chose le couvre.
  const contact = encre({ z: { value: null }, pas: deux(), inv: { value: new THREE.Matrix4() }, proj: { value: 1 }, plans: deux(), rayon: { value: 0.4 }, loin: { value: 40 } }, `
    uniform highp sampler2D z; uniform vec2 pas, plans; uniform mat4 inv; uniform float proj, rayon, loin;
    vec3 lieu(vec2 p){ vec4 q = inv * vec4(vec3(p, texture2D(z, p).r) * 2. - 1., 1.); return q.xyz / q.w; }
    void main(){
      vec3 c = lieu(u); float d = -c.z;
      if (d > loin) { gl_FragColor = vec4(1., 1., 0., 1.); return; }
      // La face du point : on garde de chaque cote la difference la plus petite, pour ne pas deborder d'un objet a l'autre.
      vec3 g = c - lieu(u - vec2(pas.x, 0.)), h = lieu(u + vec2(pas.x, 0.)) - c, b = c - lieu(u - vec2(0., pas.y)), k = lieu(u + vec2(0., pas.y)) - c;
      vec3 n = normalize(cross(abs(g.z) < abs(h.z) ? g : h, abs(b.z) < abs(k.z) ? b : k));
      float taille = clamp(rayon * proj / d, 3. * pas.y, .16), bruit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0.;
      for (int i = 0; i < 11; i++) {
        float r = (float(i) + .5 + bruit * .5) / 11.5, a = (float(i) + bruit) * 2.39996;
        vec2 o = vec2(cos(a) * pas.x / pas.y, sin(a)) * r * taille;
        vec3 v = lieu(u + o) - c; float vv = dot(v, v), f = max(0., 1. - vv / (rayon * rayon));
        s += max(0., dot(v, n) - .012 * d * .1 - .004) / (sqrt(vv) + .02) * f * f;
      }
      gl_FragColor = vec4(mix(clamp(1. - s * 2.6 / 11., 0., 1.), 1., smoothstep(loin * .5, loin, d)), fract(d * 4.), d / loin, 1.);
    }`);
  // Le grain des ombres de contact disparait sans traverser les bords.
  const lisse = encre({ t: { value: null }, pas: deux() }, `uniform sampler2D t; uniform vec2 pas;
    void main(){ vec4 c = texture2D(t, u); float s = c.r, p = 1.;
      for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texture2D(t, u + (vec2(float(x), float(y)) + .5) * pas); float f = max(0., 1. - abs(q.b - c.b) * 90.); s += q.r * f; p += f; }
      gl_FragColor = vec4(s / p, 0., c.b, 1.); }`);
  const trie = encre({ t: { value: null }, pas: deux(), seuil: { value: 0.8 } }, `uniform sampler2D t; uniform vec2 pas; uniform float seuil;
    vec3 vif(vec2 p){ vec3 c = texture2D(t, p).rgb; float l = max(c.r, max(c.g, c.b)), m = min(c.r, min(c.g, c.b)); return c * smoothstep(seuil, 1., l * .72 + (l - m) * .16 + m * .12); }
    void main(){ gl_FragColor = vec4((vif(u + pas) + vif(u - pas) + vif(u + vec2(pas.x, -pas.y)) + vif(u + vec2(-pas.x, pas.y))) * .25, 1.); }`);
  const floute = encre({ t: { value: null }, pas: deux() }, `uniform sampler2D t; uniform vec2 pas;
    void main(){ vec3 c = texture2D(t, u).rgb * .227; c += (texture2D(t, u + pas * 1.385).rgb + texture2D(t, u - pas * 1.385).rgb) * .316; c += (texture2D(t, u + pas * 3.231).rgb + texture2D(t, u - pas * 3.231).rgb) * .0705; gl_FragColor = vec4(c, 1.); }`);
  const pose = encre({ t: { value: null }, o: { value: null }, a: { value: null }, b: { value: null }, pas: deux(), force: { value: 1 }, bord: { value: 0.3 }, creux: { value: 0 }, net: { value: 0 }, contraste: { value: 1 }, couleur: { value: 1 }, ombres: { value: new THREE.Vector3() }, clairs: { value: new THREE.Vector3() }, temps: { value: 0 } }, `
    uniform sampler2D t, o, a, b; uniform vec2 pas; uniform float force, bord, creux, net, contraste, couleur, temps; uniform vec3 ombres, clairs;
    void main(){
      vec3 c = texture2D(t, u).rgb;
      if (net > 0.) c = max(c + (c * 4. - texture2D(t, u + vec2(pas.x, 0.)).rgb - texture2D(t, u - vec2(pas.x, 0.)).rgb - texture2D(t, u + vec2(0., pas.y)).rgb - texture2D(t, u - vec2(0., pas.y)).rgb) * net, 0.);
      float l = dot(c, vec3(.3, .59, .11));
      // L'ombre de contact garde un peu de la couleur de l'objet, et n'eteint pas ce qui brille.
      if (creux > 0.) { float k = 1. - (1. - texture2D(o, u).r) * creux * (1. - smoothstep(.72, .98, l)); c *= mix(vec3(k), pow(vec3(k), 1.25 - c * .5), .6); }
      vec3 e = (texture2D(a, u).rgb * .55 + texture2D(b, u).rgb * .75) * force;
      c = c + e * (1. - c * .35);
      l = dot(c, vec3(.3, .59, .11));
      c = mix(vec3(l), c, couleur);
      c = mix(c, c * c * (3. - 2. * c), contraste - 1.);
      c += ombres * (1. - l) * (1. - l) + clairs * l * l;
      vec2 q = u - .5;
      c *= 1. - bord * smoothstep(.12, .62, dot(q, q) * 1.25);
      // Un grain plus fin qu'une nuance : les degrades sombres ne font plus d'escaliers.
      c += (fract(sin(dot(gl_FragCoord.xy + temps, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .012;
      gl_FragColor = vec4(c, 1.);
    }`);

  let image = null, creux = [], moyen = [], grand = [], avecCreux = true;
  const cible = (w, h) => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { depthBuffer: false, generateMipmaps: false }));
  const libere = () => { image?.depthTexture?.dispose(); image?.dispose(); [...creux, ...moyen, ...grand].forEach(c => c.dispose()); image = null; creux = []; moyen = []; grand = []; };
  const passe = (matiere, vers) => { ecran.material = matiere; renderer.setRenderTarget(vers); renderer.render(scene, camera); };
  const flou = (de, paire) => { const { width: w, height: h } = paire[0]; floute.uniforms.t.value = de; floute.uniforms.pas.value.set(1 / w, 0); passe(floute, paire[1]); floute.uniforms.t.value = paire[1].texture; floute.uniforms.pas.value.set(0, 1 / h); passe(floute, paire[0]); };
  const taille = () => {
    libere();
    const { width: w, height: h } = renderer.domElement;
    image = new THREE.WebGLRenderTarget(w, h, { samples: 4, generateMipmaps: false, colorSpace: THREE.SRGBColorSpace, internalFormat: "RGBA8" });
    // three.js traite alors cette image comme l'ecran : memes couleurs, memes matieres deja preparees.
    image.isXRRenderTarget = true;
    if (avecCreux) { image.depthTexture = new THREE.DepthTexture(w, h); creux = cible(w >> 1, h >> 1); }
    moyen = cible(w >> 2, h >> 2); grand = cible(w >> 4, h >> 4);
    trie.uniforms.pas.value.set(1 / w, 1 / h); pose.uniforms.pas.value.set(1 / w, 1 / h);
  };
  return {
    libere, taille,
    get creux() { return avecCreux; },
    // Les ombres de contact sont ce qui coute le plus : elles partent en premier si la machine peine.
    sansCreux() { avecCreux = false; taille(); },
    dessine(lieu, oeil, look, [force, seuil, bord], net = 0, temps = 0) {
      if (!image) taille();
      renderer.setRenderTarget(image);
      renderer.render(lieu, oeil);
      const p = pose.uniforms, ton = look.ton ? { ...TON, ...look.ton } : TON, fort = avecCreux ? look.creux ?? 0.85 : 0;
      if (fort > 0) {
        const c = contact.uniforms;
        c.z.value = image.depthTexture; c.pas.value.set(1 / image.width, 1 / image.height); c.inv.value.copy(oeil.projectionMatrixInverse); c.proj.value = oeil.projectionMatrix.elements[5] * 0.5;
        c.rayon.value = look.creuxRayon ?? 0.45; c.loin.value = look.creuxLoin ?? 45;
        passe(contact, creux[0]);
        lisse.uniforms.t.value = creux[0].texture; lisse.uniforms.pas.value.set(1 / creux[0].width, 1 / creux[0].height);
        passe(lisse, creux[1]);
        p.o.value = creux[1].texture;
      }
      trie.uniforms.t.value = image.texture; trie.uniforms.seuil.value = seuil;
      passe(trie, moyen[0]);
      flou(moyen[0].texture, moyen);
      flou(moyen[0].texture, grand);
      flou(grand[0].texture, grand);
      p.t.value = image.texture; p.a.value = moyen[0].texture; p.b.value = grand[0].texture;
      p.force.value = force; p.bord.value = bord; p.creux.value = fort; p.net.value = net; p.temps.value = temps % 7 * 13;
      p.contraste.value = ton.contraste; p.couleur.value = ton.couleur; p.ombres.value.fromArray(ton.ombres); p.clairs.value.fromArray(ton.clairs);
      passe(pose, null);
    }
  };
}
