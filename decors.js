// La trousse des quatre etapes : matieres, lampes, images peintes, formes aux aretes adoucies et sol poli qui reflete.
// Chaque etape a son fichier (atelier-pas1.js a atelier-pas4.js) et se sert ici. Le decor fixe finit dans un maillage par matiere.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const GAP = 20, FOND = -5.2; // distance entre deux etapes, mur du fond
export const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const OR = 0xe3ab35, LAITON = 0xc08a34, ACIER = 0xaab4ae, GRIS = 0x5c6963, SOMBRE = 0x26322d, NOIR = 0x121816, BOIS = 0xa06a3c, BOIS2 = 0x5d3a20, ROUGE = 0xc22c1e, ROUGE2 = 0x8c1a12, CREME = 0xf0dcae, BLANC = 0xfff6dc, VERT = 0x2f6b4f, VERT2 = 0x1c4635, KRAFT = 0xbd925c, BLEU = 0x2f5d78;
export const TITRE = "'Barlow Condensed', Impact, sans-serif", BELLE = "Shrikhand, Georgia, serif";
export const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
// Un ressort amorti : part de 0, depasse un peu 1, puis se pose.
export const ressort = (t, vite = 9, amorti = 5) => t <= 0 ? 0 : 1 - Math.exp(-amorti * t) * (Math.cos(vite * t) + amorti / vite * Math.sin(vite * t));
const N = 8; // lampes par etape

export function trousse(kit) {
  const { paint, renderer, scene, leger } = kit;
  const d = new THREE.Object3D(), M = new THREE.Matrix4(), teinte = new THREE.Color();
  let graine = 11;
  const alea = (a = 0, b = 1) => a + (b - a) * ((graine = graine * 16807 % 2147483647) / 2147483647); // le decor est le meme a chaque visite

  // ---- Lampes calculees dans la matiere : huit par etape, sans changer le nombre de lumieres de la scene ----

  // k : part des lumieres de la scene, part d'ambiance. Une lampe : [x, y, z, portee, couleur, force, direction, ouverture]. x compte depuis l'etape.
  const lampes = (i, k, l) => {
    while (l.length < N) l.push([0, -99, 0, 1, 0, 0]);
    const u = { k: { value: new THREE.Vector2(...k) }, p: { value: l.map(q => new THREE.Vector4(q[0] + i * GAP, q[1], q[2], q[3])) }, c: { value: l.map(q => new THREE.Color(q[4]).multiplyScalar(q[5])) }, s: { value: l.map(q => q[6] ? new THREE.Vector4(...V(...q[6]).normalize(), q[7] ?? 0.6) : new THREE.Vector4(0, 0, 0, -3)) } };
    return { u, force: (n, f, hex = l[n][4]) => u.c.value[n].set(hex).multiplyScalar(f), place: (n, x, y, z) => u.p.value[n].set(x + i * GAP, y, z, l[n][3]) };
  };
  // sol : le poli du sol, voir plus bas.
  const eclaire = (m, L, sol) => {
    const avant = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      avant?.call(m, s, r);
      Object.assign(s.uniforms, { uLp: L.u.p, uLc: L.u.c, uLs: L.u.s, uLk: L.u.k }, sol);
      s.fragmentShader = `uniform vec4 uLp[${N}], uLs[${N}];\nuniform vec3 uLc[${N}];\nuniform vec2 uLk;\n${sol ? "uniform sampler2D uMiroir, uMasque; uniform vec2 uEcran; uniform vec4 uPoli;\n" : ""}` + s.fragmentShader
        .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
          reflectedLight.directDiffuse *= uLk.x; reflectedLight.directSpecular *= uLk.x;
          for (int i = 0; i < ${N}; i++) {
            vec3 vers = (viewMatrix * vec4(uLp[i].xyz, 1.)).xyz - geometryPosition; float loin = length(vers), reste = max(0., 1. - loin / uLp[i].w);
            if (reste > 0.) { vers /= loin; reste *= reste * smoothstep(uLs[i].w, uLs[i].w + .3, dot(-vers, (viewMatrix * vec4(uLs[i].xyz, 0.)).xyz));
              directLight.direction = vers; directLight.color = uLc[i] * reste; directLight.visible = true; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
          }`)
        .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\nirradiance *= uLk.y; iblIrradiance *= uLk.y; radiance *= uLk.y;")
        // Le sol poli : l'image miroir, un peu floue, plus forte en regardant de biais.
        .replace("#include <opaque_fragment>", (sol ? `{
          float mouille = texture2D(uMasque, vMapUv).r, biais = pow(1. - clamp(dot(normalize(vViewPosition), nonPerturbedNormal), 0., 1.), 3.), flou = uPoli.y * (1.15 - mouille);
          vec2 e = gl_FragCoord.xy / uEcran; e.x = 1. - e.x; e += (normal - nonPerturbedNormal).xy * uPoli.w;
          vec3 r = vec3(0.);
          for (int k = -2; k < 3; k++) { vec3 c = pow(textureLod(uMiroir, e + vec2(0., float(k) * uPoli.z * flou), flou).rgb, vec3(2.2)); r += c / (1.12 - .85 * max(c.r, max(c.g, c.b))) * (k == 0 ? .3 : .175); }
          outgoingLight = mix(outgoingLight, r, clamp((.22 + .78 * biais) * mouille * uPoli.x, 0., 1.));
        }\n` : "") + "#include <opaque_fragment>");
    };
    m.customProgramCacheKey = () => "atelier" + !!sol + (avant && avant !== THREE.Material.prototype.onBeforeCompile ? avant.toString().length : "");
    return m;
  };

  // Un modele venu d'ailleurs : une copie, avec les lampes de l'etape.
  const habille = (racine, L) => { const vus = new Map(); racine.traverse(m => { if (m.isMesh) m.material = [m.material].flat().map(a => { if (!vus.has(a)) { const b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; vus.set(a, eclaire(b, L)); } return vus.get(a); })[0]; }); return racine; };

  // ---- Le miroir : le lieu vu de dessous, a la moitie de la taille ----

  const image = new THREE.WebGLRenderTarget(16, 16, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.SRGBColorSpace, internalFormat: "RGBA8" });
  image.isXRRenderTarget = true; // memes couleurs et memes programmes que l'ecran, comme dans eclat.js
  const dessous = new THREE.PerspectiveCamera(), ecran = { value: new THREE.Vector2(16, 16) }, caches = [], R = new THREE.Matrix4().makeScale(1, -1, 1), G = new THREE.Matrix4().makeScale(-1, 1, 1);
  dessous.matrixWorldAutoUpdate = false;
  let occupe = false;
  function reflet(_, monde, oeil) {
    if (occupe) return;
    occupe = true;
    const part = leger ? 0.34 : 0.42, avant = renderer.getRenderTarget(), ombre = renderer.shadowMap.autoUpdate;
    renderer.getDrawingBufferSize(ecran.value);
    const w = Math.round(ecran.value.x * part), h = Math.round(ecran.value.y * part);
    if (image.width !== w || image.height !== h) image.setSize(w, h);
    // La camera passe sous le sol, tournee pour que les faces restent du bon cote ; l'image sort inversee de gauche a droite.
    dessous.matrixWorld.multiplyMatrices(R, oeil.matrixWorld).multiply(G); dessous.matrixWorldInverse.copy(dessous.matrixWorld).invert();
    dessous.projectionMatrix.copy(oeil.projectionMatrix); dessous.projectionMatrix.elements[8] *= -1; dessous.projectionMatrixInverse.copy(dessous.projectionMatrix).invert();
    const vus = caches.filter(o => o.visible); for (const o of vus) o.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(image); renderer.clear(); renderer.render(monde, dessous);
    renderer.shadowMap.autoUpdate = ombre; renderer.setRenderTarget(avant);
    for (const o of vus) o.visible = true;
    occupe = false;
  }

  // ---- Images peintes ----

  const carreaux = (t, x, y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  const nuage = (g, w, h, tons, n, r0, r1) => { for (let i = 0; i < n; i++) { const r = alea(r0, r1), a = alea() * w, b = alea() * h, t = tons[i % tons.length]; for (const x of new Set([a, a < r ? a + w : a > w - r ? a - w : a])) for (const y of new Set([b, b < r ? b + h : b > h - r ? b - h : b])) { const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, t); c.addColorStop(1, t.slice(0, 7) + "00"); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); } } };
  const fil = carreaux(paint(512, 512, (g, w) => { // le fil du bois
    g.fillStyle = "#efe4d4"; g.fillRect(0, 0, w, w); nuage(g, w, w, ["#b0835a38", "#ffffff3a"], 26, 50, 150);
    for (let i = 0; i < 110; i++) { const y = alea() * w, o = alea(0, 6), a = alea(1, 7); g.strokeStyle = i % 4 ? "#6b452230" : "#3d241130"; g.lineWidth = alea(0.8, 3); for (const p of [0, w, -w]) { g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + p + Math.sin(x / w * TAU + o) * a); g.stroke(); } }
  }), 1);
  const fibre = carreaux(paint(256, 256, (g, w) => { // le carton : fibres courtes
    g.fillStyle = "#f7f1e8"; g.fillRect(0, 0, w, w); nuage(g, w, w, ["#d8c4a030", "#ffffff40"], 14, 30, 80);
    for (let i = 0; i < 900; i++) { g.strokeStyle = i % 2 ? "#8a683c26" : "#ffffff50"; g.lineWidth = 1; const x = alea() * w, y = alea() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + alea(-7, 7), y + alea(-3, 3)); g.stroke(); }
  }), 1);
  const trame = carreaux(paint(128, 128, (g, w) => { g.fillStyle = "#e8e2d6"; g.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = (x + y) / 8 % 2 ? "#ffffff" : "#b9b2a4"; g.fillRect(x + 1, y + 1, 6, 6); } }), 4); // un tissu
  // Un beton cire : nuages larges, quelques joints, aucune tache sale.
  const beton = (fond, tons, joints) => carreaux(paint(1024, 1024, (g, w) => {
    g.fillStyle = fond; g.fillRect(0, 0, w, w); nuage(g, w, w, tons, 70, 60, 260);
    for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? "#ffffff0d" : "#00000014"; g.fillRect(alea() * w, alea() * w, 2, 2); }
    if (joints) { g.strokeStyle = "#0000004a"; g.lineWidth = 4; g.strokeRect(0, 0, w, w); g.strokeStyle = "#ffffff18"; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, w - 8); }
  }), 1);
  const poli = carreaux(paint(512, 512, (g, w) => { g.fillStyle = "#c2c2c2"; g.fillRect(0, 0, w, w); nuage(g, w, w, ["#ffffff48", "#5a5a5a40"], 40, 30, 130); }), 1);
  // Un mur de 8 m sur 9, en rangs : briques ou grands carreaux ; le bas est peint. Rend la couleur et le relief.
  const mur = (bw, bh, tons, joint, bas) => {
    const g0 = graine, dessine = (g, w, h, relief) => {
      graine = g0; g.fillStyle = relief ? "#303030" : joint; g.fillRect(0, 0, w, h);
      for (let j = 0; j * bh < h; j++) for (let i = -1; i * bw < w; i++) {
        const x = i * bw + (j % 2) * bw / 2, y = h - (j + 1) * bh, k = Math.floor(alea(0, 99)), v = alea(-1, 1);
        g.fillStyle = relief ? `hsl(0 0% ${66 + v * 7}%)` : j * bh < bas[0] ? bas[1][k % bas[1].length] : tons[k % tons.length];
        g.beginPath(); g.roundRect(x + 2, y + 2, bw - 4, bh - 4, 3); g.fill();
      }
      if (relief) return;
      nuage(g, w, h, ["#0000001a", "#ffffff0c"], 40, 90, 280);
    };
    return [carreaux(paint(1024, 1152, (g, w, h) => dessine(g, w, h)), 1), carreaux(paint(1024, 1152, (g, w, h) => dessine(g, w, h, true)), 1)];
  };
  const rond0 = (stops, f) => paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of stops) r.addColorStop(t, f(a)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const halo = rond0([[0, 1], [0.15, 0.62], [0.4, 0.2], [0.7, 0.05], [1, 0]], a => `rgba(255,255,255,${a})`), pied = rond0([[0, 0.7], [0.5, 0.55], [0.75, 0.24], [1, 0]], a => `rgba(0,0,0,${a})`);

  // Toutes les affiches et les etiquettes partagent une seule grande planche.
  const FW = 2048, FH = 2560, feuille = document.createElement("canvas"); feuille.width = FW; feuille.height = FH;
  const encre = feuille.getContext("2d"), planche = new THREE.CanvasTexture(feuille);
  planche.colorSpace = THREE.SRGBColorSpace; planche.anisotropy = 8;
  let fx = 0, fy = 0, fh = 0;
  const vignette = (w, h, dessine) => {
    if (fx + w > FW) { fx = 0; fy += fh + 6; fh = 0; }
    if (fy + h > FH) console.warn("La planche d'affiches est pleine.");
    const g = encre, r = [(fx + 1) / FW, 1 - (fy + h - 1) / FH, (fx + w - 1) / FW, 1 - (fy + 1) / FH];
    g.save(); g.translate(fx, fy); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.textAlign = "center"; g.textBaseline = "middle"; dessine(g, w, h); g.restore();
    fx += w + 6; fh = Math.max(fh, h);
    return r;
  };
  const ecrit = (g, t, x, y, s, c, max, police = TITRE) => { g.font = `${police === BELLE ? 400 : 700} ${s}px ${police}`; g.fillStyle = c; g.fillText(t, x, y + s * 0.05, max); };
  const etiquette = (texte, w, h, taille, encreC, fondC, police) => vignette(w, h, g => { if (fondC) { g.fillStyle = fondC; g.fillRect(0, 0, w, h); } ecrit(g, texte, w / 2, h / 2, taille, encreC, w - 20, police); });
  const affiche = (fond, bord, f, w0 = 300, h0 = 400) => vignette(w0, h0, (g, w, h) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); if (bord) { g.strokeStyle = bord; g.lineWidth = 6; g.strokeRect(13, 13, w - 26, h - 26); } f(g, w, h); });
  const larme = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y - s); g.bezierCurveTo(x + s * 0.35, y - s * 0.2, x + s * 0.62, y + s * 0.1, x + s * 0.62, y + s * 0.42); g.arc(x, y + s * 0.42, s * 0.62, 0, PI); g.bezierCurveTo(x - s * 0.62, y + s * 0.1, x - s * 0.35, y - s * 0.2, x, y - s); g.fill(); };
  const coche = (g, x, y, s, c, l = 0.24) => { g.strokeStyle = c; g.lineWidth = s * l; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - s * 0.45, y + s * 0.04); g.lineTo(x - s * 0.1, y + s * 0.38); g.lineTo(x + s * 0.5, y - s * 0.36); g.stroke(); };

  // ---- Formes aux aretes adoucies ----

  const boite = (w, h, p) => new THREE.BoxGeometry(w, h, p), bille = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
  const tube = (bas, haut, h, n = 16) => new THREE.CylinderGeometry(haut, bas, h, n), tore = (r, e, n = 28, a = 8, arc = TAU) => new THREE.TorusGeometry(r, e, a, n, arc);
  const tourne = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  // Un bloc aux aretes arrondies, dont les normales prennent la lumiere.
  const bloc = (w, h, p, r = 0.04, n = 1) => {
    r = Math.min(r, w / 2, h / 2, p / 2);
    const s = n * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, s, s, s), q = g.attributes.position, m = g.attributes.normal, b = [w / 2 - r, h / 2 - r, p / 2 - r], v = V(), t = 0.5 / s;
    for (let i = 0; i < q.count; i++) { const e = [0, 1, 2].map(k => Math.sign(q.getComponent(i, k))); v.set(q.getX(i) - e[0] * t, q.getY(i) - e[1] * t, q.getZ(i) - e[2] * t).normalize(); q.setXYZ(i, e[0] * b[0] + v.x * r, e[1] * b[1] + v.y * r, e[2] * b[2] + v.z * r); m.setXYZ(i, v.x, v.y, v.z); }
    return g;
  };
  // Un galet : une plaque aux coins ronds (rayon c) et aux bords adoucis (rayon r).
  const galet = (w, h, p, c, r = 0.02, n = 6) => {
    c = Math.min(c, w / 2, h / 2); r = Math.min(r, p / 2, c * 0.95);
    const pos = [], nor = [], ix = [], K = (n + 1) * 4, anneau = (retrait, z, nz) => { for (let k = 0; k < 4; k++) for (let i = 0; i <= n; i++) { const a = (k + i / n) * PI / 2, x = Math.cos(a), y = Math.sin(a), l = Math.sqrt(1 - nz * nz); pos.push((k === 0 || k === 3 ? 1 : -1) * (w / 2 - c) + x * (c - retrait), (k < 2 ? 1 : -1) * (h / 2 - c) + y * (c - retrait), z); nor.push(x * l, y * l, nz); } };
    const bords = [[r, p / 2, 1], [r, p / 2, 1], [r * 0.29, p / 2 - r * 0.29, 0.7], [0, p / 2 - r, 0], [0, -p / 2 + r, 0], [r * 0.29, -p / 2 + r * 0.29, -0.7], [r, -p / 2, -1], [r, -p / 2, -1]];
    bords.forEach(b => anneau(...b));
    for (let j = 1; j < 6; j++) for (let i = 0; i < K; i++) { const a = j * K + i, b = j * K + (i + 1) % K; ix.push(a, a + K, b, b, a + K, b + K); }
    for (let i = 1; i < K - 1; i++) { ix.push(0, i, i + 1); const o = 7 * K; ix.push(o, o + i + 1, o + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix);
    return g;
  };
  // Un cylindre au bord adouci, pose sur sa base.
  const rond = (r, h, n = 24, b = 0.03) => { b = Math.min(b, h / 2, r / 2); return tourne([[0, 0], [r - b - 0.002, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b], [r, h - b], [r - b * 0.3, h - b * 0.3], [r - b, h], [r - b - 0.002, h], [0, h]], n); };
  const tige = (pts, r, n = 20, a = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, a);
  const forme = pts => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const relief = (s, ep, b = 0.01) => new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 10 });
  // Une feuille : une lame arquee, pliee sur sa nervure.
  const feuilleGeo = (l, w, arc = 0.5, n = 5) => {
    const g = new THREE.PlaneGeometry(w, l, 2, n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = p.getY(i) / l + 0.5, s = Math.sin(PI * Math.min(1, k * 0.94 + 0.05)) ** 0.8, x = p.getX(i) * s; p.setXYZ(i, x, k * l * Math.cos(arc * k), k * l * Math.sin(arc * k) + Math.abs(x) * 0.35); }
    g.computeVertexNormals(); return g;
  };

  // Une suspension de tole, son fil et son ampoule.
  const suspension = (c, x, y, z, hex, haut = 7.4) => {
    c.mat(tube(0.014, 0.014, haut - y, 6), NOIR, x, (haut + y) / 2, z); c.peint(tourne([[0.6, -0.3], [0.57, -0.2], [0.34, 0], [0.12, 0.12], [0.08, 0.2]], 32), hex, x, y, z);
    c.lueur(tourne([[0.08, 0.06], [0.33, -0.05], [0.55, -0.24]], 32), 0xffe0a8, x, y, z); c.lueur(bille(0.12, 14), 0xfff2d0, x, y - 0.14, z);
  };

  // ---- Assemblage : couleurs aux sommets, un maillage par matiere ----

  const lueurM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), ADD = { blending: THREE.AdditiveBlending, fog: false, toneMapped: false, transparent: true, depthWrite: false };
  const FAMILLES = { mat: [0.82, 0], laque: [0.3, 0.02], metal: [0.32, 0.9], peint: [0.46, 0.12], bois: [0.5, 0, { map: fil }], carton: [0.9, 0, { map: fibre }], tissu: [0.95, 0, { map: trame, side: THREE.DoubleSide }], feuille: [0.55, 0, { side: THREE.DoubleSide }], papier: [0.75, 0, { map: planche, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }] };
  const IMAGE = { bois: 0.4, carton: 0.9, tissu: 0.6 };
  function chantier(L, commun = {}) {
    const mats = { lueur: lueurM }, ici = new THREE.Matrix4();
    let tas = {};
    const matiere = f => mats[f] ||= eclaire(new THREE.MeshStandardMaterial({ roughness: FAMILLES[f][0], metalness: FAMILLES[f][1], vertexColors: true, ...FAMILLES[f][2], ...commun }), L);
    const pose = (f, geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => {
      let g = IMAGE[f] && geo.index ? geo.toNonIndexed() : geo.clone();
      const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3);
      if (!g.index && !IMAGE[f]) g.setIndex([...Array(n).keys()]);
      for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal" && !(f === "papier" && a === "uv")) g.deleteAttribute(a);
      if (IMAGE[f]) { // image a plat sur chaque face, le fil suit la longueur
        g.computeBoundingBox();
        const t = g.boundingBox.getSize(V()).toArray(), long = t.indexOf(Math.max(...t)), nn = g.attributes.normal, uv = new Float32Array(n * 2), o = alea(), o2 = alea(), e = IMAGE[f] * s;
        for (let i = 0; i < n; i += 3) {
          const a = [0, 1, 2].map(k => Math.abs(nn.getComponent(i, k) + nn.getComponent(i + 1, k) + nn.getComponent(i + 2, k))), axes = [0, 1, 2].filter(k => k !== a.indexOf(Math.max(...a)));
          if (axes[1] === long) axes.reverse();
          for (let k = i; k < i + 3; k++) { uv[k * 2] = p.getComponent(k, axes[0]) * e + o; uv[k * 2 + 1] = p.getComponent(k, axes[1]) * e + o2; }
        }
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      }
      teinte.set(hex);
      for (let i = 0; i < n; i++) c.set([teinte.r, teinte.g, teinte.b], i * 3);
      g.setAttribute("color", new THREE.BufferAttribute(c, 3));
      d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.setScalar(s); d.updateMatrix();
      g.applyMatrix4(M.multiplyMatrices(ici, d.matrix));
      (tas[f] ||= []).push(g);
    };
    const o = { L, ici, matiere, pose };
    for (const f of [...Object.keys(FAMILLES), "lueur"]) o[f] = (...a) => pose(f, ...a);
    // Une etiquette de la planche, collee a plat.
    o.colle = (r, w, h, x, y, z, rx = 0, ry = 0, rz = 0, hex = 0xffffff) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, mix(r[0], r[2], u.getX(i)), mix(r[1], r[3], u.getY(i))); pose("papier", g, hex, x, y, z, rx, ry, rz); };
    // Place un petit assemblage : repere(x, y, z, angle, taille, () => ...).
    o.repere = (x, y, z, ry, s, f) => { const avant = ici.clone(); d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.setScalar(s); d.updateMatrix(); ici.multiply(d.matrix); f(); ici.copy(avant); };
    // Fond le tout dans un groupe. ombre : ce groupe projette-t-il une ombre ?
    o.coule = (parent = new THREE.Group(), ombre = true) => { for (const [f, l] of Object.entries(tas)) { const m = new THREE.Mesh(mergeGeometries(l), f === "lueur" ? lueurM : matiere(f)); m.castShadow = ombre && f !== "lueur" && f !== "papier"; m.receiveShadow = f !== "lueur"; if (f === "papier") m.renderOrder = 1; parent.add(m); l.forEach(g => g.dispose()); } tas = {}; return parent; };
    return o;
  }

  // Halos et ombres douces, tous dans un maillage. [x, y, z, largeur, hauteur, couleur, a plat au sol ?]
  const quads = (liste, more) => {
    const g = mergeGeometries(liste.map(([x, y, z, w, h, hex, sol]) => { const q = new THREE.PlaneGeometry(w, h); if (sol) q.rotateX(-PI / 2); q.translate(x, y, z); teinte.set(hex); q.setAttribute("color", new THREE.Float32BufferAttribute(Array(4).fill([teinte.r, teinte.g, teinte.b]).flat(), 3)); return q; }));
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: halo, vertexColors: true, transparent: true, depthWrite: false, ...more }));
  };
  const halos = l => quads(l, ADD), ombres = l => { const m = quads(l.map(([x, z, w, h, y = 0.012]) => [x, y, z, w, h, 0, 1]), { map: pied }); caches.push(m); return m; };
  // Un sol poli. poli : [force, flou, etirement, vagues].
  const sol = (L, w, p, x, z, map, rep, uPoli, plus = {}, uMasque = poli) => {
    const t = map.clone(); t.repeat.set(w / rep, p / rep); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, p), eclaire(new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0, envMapIntensity: 0.4, ...plus }), L, { uMiroir: { value: image.texture }, uEcran: ecran, uMasque: { value: uMasque }, uPoli: { value: new THREE.Vector4(...uPoli) } }));
    m.rotation.x = -PI / 2; m.position.set(x, 0, z); m.receiveShadow = true; caches.push(m);
    return m;
  };
  // Une surface qui coupe la lumiere du soleil sans se voir.
  const cacheSoleil = (w, p, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, p), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.position.set(x, y, z); m.castShadow = true; return m; };

  // La vapeur d'une tasse : trois volutes qui montent et s'effacent.
  const volute = paint(64, 128, (g, w, h) => { for (let y = 0; y < h; y += 2) { const k = y / h, x = w / 2 + Math.sin(k * 7) * 9, r = mix(16, 7, k), c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, `rgba(255,244,220,${0.16 * Math.sin(k * PI)})`); c.addColorStop(1, "rgba(255,244,220,0)"); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); } });
  function vapeur(x, y, z, s = 1) {
    const g = new THREE.Group(), l = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3 * s, 0.7 * s), new THREE.MeshBasicMaterial({ ...ADD, map: volute })); g.add(m); return m; });
    g.position.set(x, y, z);
    g.userData.avance = c => l.forEach((m, i) => { const k = (c * 0.16 + i / 3) % 1; m.position.set(Math.sin(c * 0.7 + i * 2) * 0.03 * s, (0.2 + k * 0.42) * s, i * 0.01); m.scale.set((i % 2 ? -1 : 1) * (0.6 + k * 0.7), 0.7 + k * 0.5, 1); m.material.opacity = Math.sin(k * PI) * 0.9; });
    g.userData.avance(2);
    return g;
  }

  return { kit, leger, alea, lampes, eclaire, habille, reflet, caches, carreaux, nuage, fil, beton, mur, halo, pied, planche, vignette, ecrit, etiquette, affiche, larme, coche, boite, bille, tube, tore, tourne, bloc, galet, rond, tige, forme, relief, feuilleGeo, suspension, chantier, quads, halos, ombres, sol, cacheSoleil, vapeur, ADD, lueurM };
}
