// Le decor de la route vers Hyland Point, au coucher du soleil. Le char ne bouge pas : c'est un parcours de 480 metres qui defile et se referme.
// Ici : le sol, la chaussee et l'assemblage. Le ciel, la ville, la flore, les objets et les betes ont chacun leur fichier route-*.js.
import * as THREE from "three";
import { V, PI, mix, clamp, hasard, hauteur, monde, assembleur, MONDE, PAS, AXE, REGLES, U } from "./route-matiere.js";
import { ciel } from "./route-ciel.js";
import { flore } from "./route-flore.js";
import { ville } from "./route-ville.js";
import { bord, POTEAUX } from "./route-bord.js";
import { vie } from "./route-vie.js";

export { assembleur }; // garage.js s'en sert aussi
export { MONDE };

// La carte du sol, vue d'en haut : rouge = ombre au pied des choses, vert = tapis de feuilles mortes, bleu = gravier.
function carteDuSol() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 1920;
  const g = c.getContext("2d"), t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapT = THREE.RepeatWrapping;
  g.fillStyle = "#000"; g.fillRect(0, 0, 512, 1920); g.globalCompositeOperation = "lighter";
  t.tache = (canal, x, z, rx, rz, k) => {
    const a = canal === "r" ? [k * 255, 0, 0] : canal === "g" ? [0, k * 255, 0] : [0, 0, k * 255];
    for (const tour of [-1, 0, 1]) { const y = (z + tour * MONDE) * 4; if (y < -rz * 4 || y > 1920 + rz * 4) continue; g.save(); g.translate((x + 64) * 4, y); g.scale(rx * 4, rz * 4); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgb(${a})`); q.addColorStop(canal === "b" ? 0.7 : 0.25, `rgba(${a},.8)`); q.addColorStop(1, `rgba(${a},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
  };
  return t;
}
// Une image qui se raccorde : tout ce qui touche un bord est repete de l'autre cote.
const raccord = (g, w, h, x, y, r, f) => { for (const a of [0, x < r ? w : x > w - r ? -w : null]) for (const b of [0, y < r ? h : y > h - r ? -h : null]) if (a !== null && b !== null) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };

export function decorRoute(kit, { road, moving }) {
  const { paint, renderer, camera, calm, leger } = kit, R = hasard(90210), carte = carteDuSol();
  if (leger) REGLES.pres = 40;
  moving.position.x = AXE;

  // ---- Les images du sol ----

  const tapis = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const herbe = tapis(paint(1024, 1024, (g, w) => {
    g.fillStyle = "#3d5a30"; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 150; i++) { const x = R(0, w), y = R(0, w), r = R(50, 190), c = ["#56743a", "#2c4a2c", "#76803f", "#38603a", "#8a7f45"][i % 5]; raccord(g, w, w, x, y, r, () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, c + "66"); q.addColorStop(1, c + "00"); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); }); }
    g.lineCap = "round"; for (let i = 0; i < 17000; i++) { const x = R(0, w), y = R(0, w), a = R(0, 6.28), l = R(6, 17); g.strokeStyle = ["#7f9a4d", "#26422a", "#5a7d40", "#a5a35a", "#33552f"][i % 5] + "70"; g.lineWidth = R(1, 2.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }));
  const gravier = tapis(paint(512, 512, (g, w) => {
    g.fillStyle = "#7d7265"; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 5200; i++) { const x = R(0, w), y = R(0, w), r = R(1.2, i % 9 ? 4.2 : 8), k = ["#9c907f", "#645a4f", "#b3a792", "#51493f", "#857866", "#8f9390"][i % 6]; raccord(g, w, w, x, y, 10, () => { g.fillStyle = "#2e282260"; g.beginPath(); g.ellipse(1.2, 1.6, r, r * 0.8, i, 0, 7); g.fill(); g.fillStyle = k; g.beginPath(); g.ellipse(0, 0, r, r * 0.78, i, 0, 7); g.fill(); }); }
  }));

  // ---- Le terrain : une borne de 60 metres, posee neuf fois ----

  const XS = [-150, -112, -88, -72, -60, -50, -42, -35, -29, -24, -20, -16.5, -13.6, -11.4, -9.8, -8.6, -7.5, -6.4, -5.2, -4, 4, 5.2, 6.4, 7.5, 8.6, 9.8, 11.4, 13.6, 16.5, 20, 24, 29, 35, 42, 50, 60, 72, 88, 112, 150], NZ = 15;
  const sol = new THREE.BufferGeometry();
  {
    const p = [], n = [], ix = [], a = V();
    for (let j = 0; j <= NZ; j++) for (const x of XS) { const z = j / NZ * PAS, e = 0.4; p.push(x, Math.abs(x) < 4.1 ? -0.3 : hauteur(x, z), z); a.set(hauteur(x - e, z) - hauteur(x + e, z), e * 2, hauteur(x, z - e) - hauteur(x, z + e)).normalize(); n.push(a.x, a.y, a.z); }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < XS.length - 1; i++) { const q = j * XS.length + i; ix.push(q, q + XS.length, q + 1, q + 1, q + XS.length, q + XS.length + 1); }
    sol.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); sol.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); sol.setIndex(ix);
  }
  const matSol = monde(new THREE.MeshLambertMaterial(), {
    boucle: MONDE, uniforms: { herbe: { value: herbe }, gravier: { value: gravier }, carte: { value: carte } },
    tete: "varying vec2 vS; uniform sampler2D herbe, gravier, carte;", sommet: "vS = vec2(position.x, instanceMatrix[3].z + position.z);",
    frag: "" });
  // La couleur du sol se decide point par point : herbe, tapis de la foret, gravier du bord.
  const avantSol = matSol.onBeforeCompile;
  matSol.onBeforeCompile = s => { avantSol(s); s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `
    vec3 co = texture2D(carte, vec2(vS.x / 128. + .5, vS.y / 480.)).rgb; vec3 h1 = texture2D(herbe, vS / 12.).rgb, h2 = texture2D(herbe, vS.yx / 60. + .3).rgb, gr = texture2D(gravier, vS / 3.).rgb;
    float bruit = h1.g * 2.4 - .25, foret = clamp(max(co.g * 1.3, smoothstep(15., 30., vS.x) * .75) + (h2.g - .12) * .8, 0., 1.);
    vec3 pre = mix(h1, h2 * 1.15, .35) * mix(vec3(1.), vec3(1.55, 1.18, .62), smoothstep(.10, .20, h2.r) * .8);
    pre = mix(pre, h1.ggr * vec3(.92, .52, .30) * 1.5, foret * .62);
    float cote = smoothstep(7.2, 6.1, abs(vS.x) + bruit * .9), dalle = smoothstep(.22, .5, co.b + bruit * .16);
    diffuseColor.rgb = mix(pre, gr * vec3(.92, .88, .84), max(cote, dalle)); diffuseColor.rgb *= 1. - co.r * .62;`); };
  const borne = (geo, m, y = 0) => { const im = new THREE.InstancedMesh(geo, m, MONDE / PAS), M = new THREE.Matrix4(); for (let i = 0; i < MONDE / PAS; i++) im.setMatrixAt(i, M.makeTranslation(0, y, i * PAS)); im.frustumCulled = false; im.receiveShadow = true; moving.add(im); return im; };
  borne(sol, matSol);

  // ---- La chaussee : dix metres de large, vingt de long ----

  const [lw, lh] = leger ? [512, 1024] : [1024, 2048], rug = document.createElement("canvas"); rug.width = lw; rug.height = lh;
  const bitume = tapis(paint(lw, lh, (g, W, H) => {
    const w = 1024, h = 2048, q = rug.getContext("2d"); g.scale(W / w, H / h); q.scale(W / w, H / h);
    g.fillStyle = "#64696f"; g.fillRect(0, 0, w, h); q.fillStyle = "#f4f4f4"; q.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = R(0, w), y = R(0, h), r = R(90, 300), c = i % 2 ? "#4f555c" : "#757a7e"; raccord(g, w, h, x, y, r, () => { const o = g.createRadialGradient(0, 0, 0, 0, 0, r); o.addColorStop(0, c + "50"); o.addColorStop(1, c + "00"); g.fillStyle = o; g.fillRect(-r, -r, r * 2, r * 2); }); }
    // Le granulat, fin et dense.
    for (let i = 0; i < 62000; i++) { const l = R(1, 3.1); g.fillStyle = ["#7f858a", "#474c52", "#8f9498", "#3c4147", "#6d737a", "#9b978e"][i % 6] + "8c"; g.fillRect(R(0, w), R(0, h), l, l); }
    g.globalCompositeOperation = "multiply"; g.fillStyle = "#a3b4ca"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over";
    // Quatre bandes polies par les pneus : plus sombres, et elles brillent davantage.
    for (const x of [0.15, 0.36, 0.64, 0.85]) for (const [c, k] of [[g, "#33383e"], [q, "#747474"]]) { const l = 0.075, o = c.createLinearGradient((x - l) * w, 0, (x + l) * w, 0); o.addColorStop(0, k + "00"); o.addColorStop(0.35, k + "78"); o.addColorStop(0.65, k + "78"); o.addColorStop(1, k + "00"); c.fillStyle = o; c.fillRect((x - l) * w, 0, l * 2 * w, h); }
    // Un peu d'huile au milieu de chaque voie, un joint de travail au centre et un raccord en travers.
    for (const x of [0.255, 0.745]) for (let i = 0; i < 34; i++) { const X = x * w + R(-22, 22), y = R(20, h - 20), r = R(6, 24), o = g.createRadialGradient(X, y, 0, X, y, r); o.addColorStop(0, "#24282c70"); o.addColorStop(1, "#24282c00"); g.fillStyle = o; g.fillRect(X - r, y - r, r * 2, r * 2); }
    g.fillStyle = "#3b4046a0"; g.fillRect(w / 2 + 26, 0, 3, h); g.fillRect(0, 1180, w, 5); g.fillStyle = "#2a2e33"; g.fillRect(0, 1186, w, 2);
    // Deux fissures bouchees au bitume : lisses, longues, discretes.
    const fissure = pts => { for (const [c, k, l] of [[g, "#1b1f23b0", 6], [q, "#a8a8a8", 6]]) { c.strokeStyle = k; c.lineWidth = l; c.lineJoin = c.lineCap = "round"; c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); c.lineTo(...pts[pts.length - 1]); c.stroke(); } };
    fissure([[0, 420], [120, 436], [210, 402], [330, 428], [420, 470], [470, 540]]); fissure([[1024, 1640], [930, 1622], [850, 1660], [760, 1640], [690, 1690]]);
    // La peinture, usee par endroits.
    const use = (x, y, l, H2, k) => { for (let i = 0; i < k * 5; i++) { g.fillStyle = ["#5d646c", "#474d55"][i % 2] + (i % 3 ? "70" : "c0"); g.beginPath(); g.ellipse(x + (R() < 0.6 ? R() ** 2.5 * (i % 2 ? l : -l) + (i % 2 ? 0 : l) : R(0, l)), y + R(0, H2), R(0.4, 1.3), R(0.5, 2.6), R(-0.4, 0.4), 0, 7); g.fill(); } };
    for (const x of [44, w - 58]) { g.fillStyle = "#e6dfcb"; g.fillRect(x, 0, 14, h); use(x - 1, 0, 16, h, 1250); q.fillStyle = "#8c8c8c"; q.fillRect(x, 0, 14, h); }
    for (const y of [180, 1204]) { g.fillStyle = "#e8ac31"; g.fillRect(w / 2 - 9, y, 18, 470); use(w / 2 - 10, y, 20, 470, 300); }
    // Les bords s'effritent dans le gravier.
    g.globalCompositeOperation = "destination-out"; for (let y = 0; y < h; y += 5) for (const s of [0, 1]) { const l = 5 + 8 * Math.sin(y / h * PI * 14) ** 2 + 5 * Math.sin(y / h * PI * 62) ** 2 + R(0, 7); g.fillRect(s ? w - l : 0, y, l, 6); }
  }));
  bitume.anisotropy = 16;
  const rugosite = tapis(new THREE.CanvasTexture(rug));
  const ruban = new THREE.PlaneGeometry(10, PAS, 2, 15).rotateX(-PI / 2).translate(0, 0, PAS / 2); { const u = ruban.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * 3); }
  const chaussee = borne(ruban, monde(new THREE.MeshStandardMaterial({ map: bitume, roughnessMap: rugosite, roughness: 0.95, transparent: true, envMapIntensity: 0.75 }), { boucle: MONDE, frag: "outgoingLight -= totalSpecular * .5;" })); // le soleil rasant ne doit pas bruler la route
  chaussee.renderOrder = 1;

  // ---- Les flaques et les marques, borne par borne ----

  const { flaque, reflets } = ciel({ road, renderer, leger });
  const nappes = Array.from({ length: MONDE / PAS }, () => ({ p: [], b: [] }));
  const flaqueEn = (x, z, rx, rz) => { const n = 26, ph = R(0, 6.28), q = nappes[z / PAS | 0], z0 = (z / PAS | 0) * PAS, r = a => 1 + 0.2 * Math.sin(a * 2 + ph) + 0.13 * Math.sin(a * 3 - ph) + 0.06 * Math.sin(a * 7 + ph), pt = a => [x + Math.cos(a) * rx * r(a), 0.014, z - z0 + Math.sin(a) * rz * r(a)]; for (let i = 0; i < n; i++) { q.p.push(x, 0.014, z - z0, ...pt((i + 1) / n * 2 * PI), ...pt(i / n * 2 * PI)); q.b.push(1, 0, 0); } };
  for (const [x, z, a, b] of [[1.6, 26, 0.9, 2.6], [3.9, 41, 0.5, 1.4], [-3.7, 58, 0.55, 1.9], [1.3, 70, 1.15, 3], [3.6, 77, 0.6, 1.5], [-1.2, 104, 0.7, 2], [3.4, 121, 0.9, 2.8], [1.2, 150, 0.6, 1.8], [-3.6, 168, 0.6, 2.2], [3.2, 193, 1, 2.6], [1.4, 214, 0.7, 2.2], [3.7, 247, 0.6, 2], [-1.3, 262, 0.8, 2.4], [2.4, 291, 1.2, 3.2], [3.8, 318, 0.5, 1.6], [1.2, 338, 0.9, 2.6], [-3.6, 361, 0.6, 1.8], [3, 383, 0.8, 2.6], [1.5, 408, 1, 2.8], [3.6, 436, 0.7, 2.2], [1.2, 463, 0.8, 2.2]]) flaqueEn(x, z, a, b);
  for (const q of nappes) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute("bord", new THREE.Float32BufferAttribute(q.b, 1)); q.m = new THREE.Mesh(g, flaque); q.m.frustumCulled = false; q.m.renderOrder = 2; moving.add(q.m); }

  // Les rustines et les plaques d'egout, dans une seule image.
  const marques = paint(1024, 512, g => {
    const taches = (x, y, l, h, c, n) => { for (let i = 0; i < n; i++) { g.fillStyle = c[i % c.length]; g.fillRect(x + R(0, l), y + R(0, h), 2, 2); } };
    g.fillStyle = "#454a50"; g.beginPath(); g.roundRect(20, 20, 470, 470, 18); g.fill(); g.save(); g.clip(); taches(20, 20, 470, 470, ["#5b6167", "#33383d", "#6a7076"], 9000); g.restore(); g.strokeStyle = "#1f2327"; g.lineWidth = 9; g.beginPath(); g.roundRect(20, 20, 470, 470, 18); g.stroke();
    g.translate(768, 256); g.fillStyle = "#3f444a"; g.beginPath(); g.arc(0, 0, 236, 0, 7); g.fill(); g.fillStyle = "#59544d"; g.beginPath(); g.arc(0, 0, 206, 0, 7); g.fill(); g.strokeStyle = "#24211d"; g.lineWidth = 9; g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 150, 0, 7); g.stroke();
    for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * PI / 6); g.fillStyle = "#7b7469"; g.fillRect(-13, 160, 26, 34); g.fillStyle = "#2b2723"; g.fillRect(-13, 190, 26, 5); g.restore(); }
    g.fillStyle = "#8b8376"; g.font = "700 62px 'Barlow Condensed', Impact, sans-serif"; g.textAlign = "center"; g.fillText("HYLAND", 0, -28); g.fillText("POINT", 0, 34); g.fillRect(-56, 62, 112, 8); g.font = "700 38px 'Barlow Condensed', Impact, sans-serif"; g.fillText("ÉGOUTS", 0, 112);
  });
  const matMarque = monde(new THREE.MeshStandardMaterial({ map: marques, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { boucle: MONDE });
  { // des instances : [x, z, largeur, longueur, plaque ?]
    const l = [[2.7, 14, 1.9, 3.4, 0], [-1.4, 33, 0.78, 0.78, 1], [-3.1, 88, 1.5, 4.6, 0], [2.9, 96, 0.78, 0.78, 1], [1.1, 135, 2.3, 2.1, 0], [-2.8, 176, 1.7, 2.8, 0], [2.8, 205, 0.78, 0.78, 1], [3.1, 232, 1.5, 5.2, 0], [-2.6, 280, 0.78, 0.78, 1], [1.4, 306, 2.1, 2.4, 0], [-3, 330, 1.6, 3.6, 0], [2.6, 366, 0.78, 0.78, 1], [-1.2, 399, 2.2, 3, 0], [2.8, 425, 0.78, 0.78, 1], [-2.7, 448, 0.78, 0.78, 1], [3, 472, 1.6, 3.2, 0]];
    for (const k of [0, 1]) { const q = l.filter(m => m[4] === k), g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).rotateY(PI), u = g.attributes.uv, im = new THREE.InstancedMesh(g, matMarque, q.length), M = new THREE.Matrix4(); for (let i = 0; i < 4; i++) u.setX(i, (u.getX(i) + k) / 2); q.forEach(([x, z, a, b], i) => im.setMatrixAt(i, M.makeScale(a, 1, b).setPosition(x, 0.008, z))); im.frustumCulled = false; im.receiveShadow = true; im.renderOrder = 1; moving.add(im); }
  }

  // ---- Tout ce qui pousse, tout ce qui est pose, tout ce qui vit ----

  const objets = bord({ moving, paint, carte, leger });
  const plantes = flore({ road, renderer, leger, carte });
  const arbres = plantes.plante([...objets.trous, { x: -15.5, z: 184, r: 6 }, { x: 14.6, z: 342, r: 5 }, { x: 14, z: 474, r: 5 }]);
  for (const a of arbres) { const s = a.s * (a.e > 5 ? 1.5 : a.e === 1 ? 1.9 : 2.7); carte.tache("r", a.x + 0.4, a.z - 0.6, s, s * 1.15, a.e > 5 ? 0.55 : 0.8); if (a.e < 6) carte.tache("g", a.x, a.z, s * 1.6, s * 1.6, 0.5); }
  for (const z of POTEAUX) carte.tache("r", 9.7, z - 0.2, 0.9, 1.1, 0.7);
  const cite = ville({ road, paint, affiches: plantes.affiches, leger }), habitants = vie({ road, lueurs: objets.lueurs, leger, calm });

  // ---- Les traces des chenilles, derriere le char ----

  const trace = paint(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 32) { const q = g.createLinearGradient(0, y, 0, y + 22); q.addColorStop(0, "#1a1c1e00"); q.addColorStop(0.3, "#1a1c1ea0"); q.addColorStop(0.7, "#1a1c1ea0"); q.addColorStop(1, "#1a1c1e00"); g.fillStyle = q; g.fillRect(5, y, w - 10, 22); } });
  trace.wrapT = THREE.RepeatWrapping; trace.repeat.set(1, 14);
  for (const x of [-1.42, 1.42]) {
    const g = new THREE.PlaneGeometry(0.6, 26, 1, 12).rotateX(-PI / 2), c = [];
    for (let i = 0; i < g.attributes.position.count; i++) c.push(1, 1, 1, clamp((g.attributes.position.getZ(i) + 13) / 26) ** 1.6 * 0.55);
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: trace, transparent: true, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.position.set(x, 0.016, -3 - 13); m.renderOrder = 3; road.add(m);
  }

  return {
    reflets,
    // T : l'heure du decor, en secondes ; parcouru : metres depuis le depart.
    avance(dt, T, parcouru, vitesse) {
      U.uT.value = T; U.uD.value = parcouru % MONDE; trace.offset.y = -parcouru / 26 * 14 % 1;
      nappes.forEach((q, i) => { const z = ((i * PAS - parcouru + MONDE / 2 + PAS / 2) % MONDE + MONDE) % MONDE - MONDE / 2 - PAS / 2; q.m.position.z = z; q.m.visible = z > -110 && z < 80; });
      objets.avance(camera); plantes.trie(camera); cite.avance(dt, T, renderer.domElement.height); habitants.avance(dt, T, vitesse);
    }
  };
}
