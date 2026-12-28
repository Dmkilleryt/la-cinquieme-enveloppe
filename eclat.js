// La derniere touche a l'image : les lumieres debordent un peu et les bords s'assombrissent, comme au cinema.
// L'image finie est copiee, reduite au quart, floutee, puis ajoutee par-dessus. Bien moins lourd qu'une chaine HDR.
import * as THREE from "three";

export function eclat(renderer) {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const ecran = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  ecran.frustumCulled = false;
  scene.add(ecran);
  const sommet = "varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
  const encre = (uniforms, fragmentShader, plus) => new THREE.ShaderMaterial({ uniforms, vertexShader: sommet, fragmentShader: "varying vec2 u;" + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...plus });
  const trie = encre({ t: { value: null }, pas: { value: new THREE.Vector2() }, seuil: { value: 0.8 } }, `uniform sampler2D t; uniform vec2 pas; uniform float seuil;
    vec3 vif(vec2 p){ vec3 c = texture2D(t, p).rgb; float l = max(c.r, max(c.g, c.b)), m = min(c.r, min(c.g, c.b)); return c * smoothstep(seuil, 1., l * .72 + (l - m) * .16 + m * .12); }
    void main(){ gl_FragColor = vec4((vif(u + pas) + vif(u - pas) + vif(u + vec2(pas.x, -pas.y)) + vif(u + vec2(-pas.x, pas.y))) * .25, 1.); }`);
  const floute = encre({ t: { value: null }, pas: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 pas;
    void main(){ vec3 c = texture2D(t, u).rgb * .227; c += (texture2D(t, u + pas * 1.385).rgb + texture2D(t, u - pas * 1.385).rgb) * .316; c += (texture2D(t, u + pas * 3.231).rgb + texture2D(t, u - pas * 3.231).rgb) * .0705; gl_FragColor = vec4(c, 1.); }`);
  // Couleur = ce qu'on ajoute ; alpha = ce qu'on garde de l'image dessous.
  const pose = encre({ a: { value: null }, b: { value: null }, force: { value: 1 }, bord: { value: 0.3 } }, `uniform sampler2D a, b; uniform float force, bord;
    void main(){ vec2 q = u - .5; float v = 1. - bord * smoothstep(.12, .62, dot(q, q) * 1.25); gl_FragColor = vec4((texture2D(a, u).rgb * .55 + texture2D(b, u).rgb * .75) * force * v, v); }`,
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor });
  let source = null, moyen = [], grand = [];
  const cible = (w, h) => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { depthBuffer: false, generateMipmaps: false }));
  const libere = () => { source?.dispose(); [...moyen, ...grand].forEach(c => c.dispose()); source = null; moyen = []; grand = []; };
  const passe = (matiere, vers) => { ecran.material = matiere; renderer.setRenderTarget(vers); renderer.render(scene, camera); };
  const flou = (de, paire) => { const { width: w, height: h } = paire[0]; floute.uniforms.t.value = de; floute.uniforms.pas.value.set(1 / w, 0); passe(floute, paire[1]); floute.uniforms.t.value = paire[1].texture; floute.uniforms.pas.value.set(0, 1 / h); passe(floute, paire[0]); };
  return {
    libere,
    taille() {
      libere();
      const { width: w, height: h } = renderer.domElement;
      source = new THREE.FramebufferTexture(w, h);
      source.minFilter = source.magFilter = THREE.LinearFilter;
      moyen = cible(w >> 2, h >> 2); grand = cible(w >> 4, h >> 4);
      trie.uniforms.pas.value.set(1 / w, 1 / h);
    },
    applique(force, seuil, bord) {
      renderer.copyFramebufferToTexture(source);
      const vide = renderer.autoClear;
      renderer.autoClear = false;
      trie.uniforms.t.value = source; trie.uniforms.seuil.value = seuil;
      passe(trie, moyen[0]);
      flou(moyen[0].texture, moyen);
      flou(moyen[0].texture, grand);
      flou(grand[0].texture, grand);
      pose.uniforms.a.value = moyen[0].texture; pose.uniforms.b.value = grand[0].texture; pose.uniforms.force.value = force; pose.uniforms.bord.value = bord;
      passe(pose, null);
      renderer.autoClear = vide;
    }
  };
}
