// Les cinq enveloppes du sac, comme dans le mod : quatre en kraft avec un matricule de police, la derniere en beau papier, a ton nom,
// cachetee avec la marque de Frankie (un rat qui tient une cle). Tout est dessine ici : papier, ficelle, cire et doublure.
import * as THREE from "three";

export const L = 2.9, H = 1.95; // largeur et hauteur, au repos
const VEE = -0.16, RABAT = 1.24, BORD = 0.022, PI = Math.PI;
const MATRICULES = ["1142", "0387", "2210", "0916"];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Un hasard qui se repete : les memes plis a chaque visite.
const hasard = g => (a = 0, b = 1) => { g = g * 16807 % 2147483647; return a + g / 2147483647 * (b - a); };

// Le ventre de l'enveloppe : plate aux bords, gonflee au milieu par les billets.
const ventre = (x, y) => 0.19 * Math.max(0, 1 - (2 * x / L) ** 2) ** 0.75 * Math.max(0, 1 - (2 * y / H) ** 2) ** 0.75;
const bas = x => mix(VEE, H / 2, Math.min(1, Math.abs(2 * x / L)));                       // bord en V de la poche
const pointe = x => RABAT * (1 - Math.min(1, Math.sqrt((2 * x / L) ** 2 + 0.0036)) ) + 0.02; // longueur du rabat a cet endroit

function grille(nu, nv, f) {
  const p = [], t = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, u, v] = f(i / nu, j / nv); p.push(x, y, z); t.push(u ?? x / L + 0.5, v ?? y / H + 0.5); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; ix.push(a, b, c, b, c + 1, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

// La marque de Frankie. x et y vont de -1 a 1 autour du centre.
export function rat(g, cx, cy, s, plein, vide) {
  const X = x => cx + x * s, Y = y => cy - y * s;
  g.save();
  g.lineCap = g.lineJoin = "round"; g.fillStyle = g.strokeStyle = plein;
  // Le corps, la tete et le museau.
  g.beginPath(); g.moveTo(X(-0.5), Y(-0.42));
  g.bezierCurveTo(X(-0.86), Y(-0.1), X(-0.56), Y(0.46), X(-0.08), Y(0.3));
  g.bezierCurveTo(X(0.02), Y(0.5), X(0.3), Y(0.52), X(0.42), Y(0.34));
  g.bezierCurveTo(X(0.56), Y(0.28), X(0.68), Y(0.2), X(0.74), Y(0.1));
  g.bezierCurveTo(X(0.62), Y(0.02), X(0.44), Y(0.02), X(0.32), Y(0.02));
  g.bezierCurveTo(X(0.34), Y(-0.16), X(0.2), Y(-0.36), X(0.12), Y(-0.42)); g.closePath(); g.fill();
  g.beginPath(); g.arc(X(0.1), Y(0.5), s * 0.17, 0, 7); g.fill();                                            // l'oreille
  g.lineWidth = s * 0.075; g.beginPath(); g.moveTo(X(-0.55), Y(-0.36)); g.bezierCurveTo(X(-0.98), Y(-0.5), X(-1), Y(0.2), X(-0.8), Y(0.42)); g.bezierCurveTo(X(-0.72), Y(0.54), X(-0.6), Y(0.5), X(-0.62), Y(0.4)); g.stroke(); // la queue
  g.lineWidth = s * 0.1; g.beginPath(); g.moveTo(X(0.24), Y(-0.08)); g.lineTo(X(0.46), Y(-0.18)); g.stroke();  // la patte
  // La cle.
  g.lineWidth = s * 0.075; g.beginPath(); g.arc(X(0.55), Y(-0.22), s * 0.13, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(X(0.55), Y(-0.35)); g.lineTo(X(0.55), Y(-0.82)); g.moveTo(X(0.55), Y(-0.66)); g.lineTo(X(0.7), Y(-0.66)); g.moveTo(X(0.55), Y(-0.8)); g.lineTo(X(0.73), Y(-0.8)); g.stroke();
  if (vide) { g.fillStyle = vide; g.beginPath(); g.arc(X(0.44), Y(0.22), s * 0.045, 0, 7); g.fill(); g.beginPath(); g.arc(X(0.11), Y(0.5), s * 0.08, 0, 7); g.fill(); }
  g.restore();
}

export function fabrique({ paint }) {
  const R = hasard(5309);
  // Le grain commun : fibres, picots et plis. Pose sur toutes les feuilles, et sert aussi de relief.
  const grain = document.createElement("canvas");
  grain.width = 1024; grain.height = 688;
  {
    const g = grain.getContext("2d");
    g.fillStyle = "#808080"; g.fillRect(0, 0, 1024, 688);
    for (let i = 0; i < 15000; i++) { g.fillStyle = R() < 0.5 ? "#ffffff16" : "#00000018"; g.fillRect(R(0, 1024), R(0, 688), R(1, 2.6), R(1, 2.6)); }
    for (let i = 0; i < 2600; i++) { const x = R(0, 1024), y = R(0, 688), a = R(0, PI), l = R(5, 22); g.strokeStyle = R() < 0.55 ? "#ffffff24" : "#0000001f"; g.lineWidth = R(0.5, 1.3); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + R(-3, 3), y + Math.sin(a) * l * 0.5 + R(-3, 3), x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 15; i++) { let x = R(0, 1024), y = R(0, 688), a = R(0, 6.3); for (let k = 0; k < 7; k++) { const X = x + Math.cos(a) * R(16, 54), Y = y + Math.sin(a) * R(16, 54); g.lineWidth = R(1, 2.4); g.strokeStyle = "#00000022"; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); g.strokeStyle = "#ffffff2e"; g.beginPath(); g.moveTo(x + 1.5, y + 2); g.lineTo(X + 1.5, Y + 2); g.stroke(); x = X; y = Y; a += R(-0.7, 0.7); } }
  }
  const relief = new THREE.CanvasTexture(grain);
  relief.anisotropy = 4;

  const X = (x, w) => (x / L + 0.5) * w, Y = (y, h) => (0.5 - y / H) * h;
  const feuille = (teinte, ombre, dessin) => paint(1024, 688, (g, w, h) => {
    g.fillStyle = teinte; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "soft-light"; g.globalAlpha = 0.9; g.drawImage(grain, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    for (let i = 0; i < 5; i++) { const x = R(0, w), y = R(0, h), r = R(70, 240), d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, ombre + "2b"); d.addColorStop(0.8, ombre + "14"); d.addColorStop(1, ombre + "00"); g.fillStyle = d; g.fillRect(0, 0, w, h); }
    // Les bords sont manipules : plus sombres, un peu uses.
    for (const [x0, y0, x1, y1] of [[0, 0, 46, 0], [w, 0, w - 46, 0], [0, 0, 0, 46], [0, h, 0, h - 46]]) { const d = g.createLinearGradient(x0, y0, x1, y1); d.addColorStop(0, ombre + "70"); d.addColorStop(0.18, ombre + "2e"); d.addColorStop(1, ombre + "00"); g.fillStyle = d; g.fillRect(0, 0, w, h); }
    dessin?.(g, w, h);
  });
  // Un bord de papier coupe : l'ombre dessous, puis la tranche claire.
  const tranche = (g, pts, w, h, ombre, clair) => {
    const chemin = () => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](X(x, w), Y(y, h))); };
    g.save(); g.lineJoin = "round";
    for (const [l, a] of [[34, "12"], [22, "1c"], [12, "2e"], [6, "48"]]) { g.lineWidth = l; g.strokeStyle = ombre + a; chemin(); g.stroke(); }
    g.lineWidth = 2.6; g.strokeStyle = clair; chemin(); g.stroke(); g.restore();
  };
  // Une encre de tampon : inegale, avec des manques.
  const tampon = (g, texte, x, y, taille, couleur, angle = 0, aligne = "center", cadre = false) => {
    const c = document.createElement("canvas"); c.width = 900; c.height = 240;
    const t = c.getContext("2d");
    t.font = `700 ${taille}px 'Barlow Condensed', Impact, sans-serif`; t.textAlign = "center"; t.textBaseline = "middle"; t.letterSpacing = "5px"; t.fillStyle = t.strokeStyle = couleur; t.fillText(texte, 450, 124);
    const l = t.measureText(texte).width;
    if (cadre) { t.lineWidth = 7; t.strokeRect(450 - l / 2 - 24, 124 - taille * 0.62, l + 48, taille * 1.14); }
    t.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 1500; i++) { t.globalAlpha = R(0.15, 0.75); t.beginPath(); t.arc(R(0, 900), R(0, 240), R(0.6, 2.7), 0, 7); t.fill(); }
    g.save(); g.translate(x + (aligne === "left" ? l / 2 : aligne === "right" ? -l / 2 : 0), y); g.rotate(angle); g.globalAlpha = 0.86; g.globalCompositeOperation = "multiply"; g.drawImage(c, -450, -124); g.restore();
  };

  const papier = (map, plus) => new THREE.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 1.6, roughness: 0.86, ...plus });
  const VPLI = [[-L / 2, H / 2], [0, VEE], [L / 2, H / 2]], REP = 0.52;
  const geoPoche = grille(20, 9, (u, v) => { const x = (u - 0.5) * L, y = mix(-H / 2, bas(x), v); return [x, y, ventre(x, y) + BORD]; });
  const geoDos = grille(12, 8, (u, v) => { const x = (0.5 - u) * L, y = (v - 0.5) * H; return [x, y, -ventre(x, y) * 0.5 - BORD, u, v]; });
  // La tranche : l'epaisseur du papier plie, tout le tour. Le soleil couchant s'y accroche.
  const geoTranche = grille(4, 2, (u, v) => { const k = Math.round(u * 4) % 4, e = v === 0.5 ? 0.014 : 0; return [(k === 0 || k === 3 ? -1 : 1) * (L / 2 + e), (k < 2 ? -1 : 1) * (H / 2 + e), (0.5 - v) * 2 * BORD]; });
  const geoFond = grille(2, 2, (u, v) => { const x = (u - 0.5) * L * 0.992, y = (v - 0.5) * H * 0.992; return [x, y, -0.006, u, v]; });
  // Le rabat est decrit depuis son pli, en haut : y = 0 au pli, negatif vers la pointe.
  const geoRabat = grille(20, 8, (u, v) => { const x = (u - 0.5) * L, y = -v * pointe(x); return [x, y, ventre(x, H / 2 + y) + 0.03, u, 1 + y / H]; });
  { const ix = geoRabat.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; geoRabat.computeVertexNormals(); }
  const bordRabat = Array.from({ length: 41 }, (_, i) => { const x = (i / 40 - 0.5) * L; return [x, H / 2 - pointe(x)]; });

  // ---- Les fournitures ----

  const carton = new THREE.MeshStandardMaterial({ color: 0x9c1f14, roughness: 0.75 }), oeillet = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, metalness: 0.85 }), ficelle = new THREE.MeshStandardMaterial({ color: 0xe9d9b0, roughness: 0.9 });
  // La cire est vernie : une couche claire par-dessus le rouge.
  const cire = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.13, envMapIntensity: 1.3, emissive: 0x3a0402 });
  const disque = new THREE.CylinderGeometry(0.135, 0.14, 0.022, 18).rotateX(PI / 2), rivet = new THREE.SphereGeometry(0.036, 9, 5, 0, 7, 0, PI / 2).rotateX(PI / 2).scale(1, 1, 0.7);
  let geoCire = null;
  const RAYON = 0.33, CREUX = 0.74;
  // Le sceau : la geometrie fait le bourrelet, une image fine fait le rat et l'anneau.
  function cachet() {
    if (geoCire) return geoCire;
    const N = 512, sceau = (fond, trait) => (g, w) => { g.fillStyle = fond; g.fillRect(0, 0, w, w); const t = trait; g.strokeStyle = t; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, w / 2, w * 0.292, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w / 2, w * 0.265, 0, 7); g.stroke(); rat(g, w / 2 + 4, w / 2 + 6, w * 0.205, t, fond); };
    const c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d"); g.filter = "blur(2.2px)"; sceau("#000", "#fff")(g, N);
    cire.bumpMap = new THREE.CanvasTexture(c); cire.bumpScale = 9;
    cire.map = paint(N, N, (g, w) => { g.filter = "blur(.6px)"; sceau("#a3140d", "#e0412c")(g, w); });
    const bord = a => 1 + 0.07 * Math.sin(a * 3 + 1) + 0.055 * Math.sin(a * 5 + 2.4) + 0.03 * Math.sin(a * 9);
    geoCire = grille(52, 13, (u, v) => { // dix rangs pour le bourrelet, trois pour le fond plat
      const a = u * PI * 2, k = v < 0.77 ? mix(1, CREUX * 0.9, v / 0.77) : CREUX * 0.9 * (1 - v) / 0.23, r = k <= CREUX ? k * RAYON : mix(CREUX * RAYON, RAYON * 1.16 * bord(a), (k - CREUX) / (1 - CREUX));
      const x = Math.cos(a) * r, y = Math.sin(a) * r, q = (k - CREUX) / (1 - CREUX);
      const z = k <= CREUX ? 0.04 + 0.022 * clamp((k / CREUX - 0.93) / 0.07, 0, 1) : 0.092 * Math.sqrt(Math.max(0, 1 - (q * 1.7 - 0.7) ** 2)) * (q < 0.42 ? 0.67 + 0.33 * Math.min(1, q / 0.3) : 1);
      return [x, y, z, x / RAYON * 0.4 + 0.5, y / RAYON * 0.4 + 0.5];
    });
    return geoCire;
  }


  // ---- Une enveloppe ----

  // i : 0 a 3 pour les matricules, 4 pour la tienne. ouvre(k) leve le rabat, de 0 a 1.
  function enveloppe(i) {
    const mienne = i === 4, root = new THREE.Group(), rabat = new THREE.Group();
    const teinte = mienne ? "#f6e8c6" : ["#bd925c", "#b58a55", "#c49a64", "#b18453"][i], ombre = mienne ? "#8a6630" : "#4e3012", clair = mienne ? "#fffaf0" : "#e2c08c", encre = mienne ? "#5b1510" : "#1d1512";
    const devant = feuille(teinte, ombre, (g, w, h) => {
      // Les pattes de cote passent sous celle du bas.
      tranche(g, [[-L / 2, -H / 2], [-L / 2 + 1.5, VEE - 0.3]], w, h, ombre, clair + "b0"); tranche(g, [[L / 2, -H / 2], [L / 2 - 1.5, VEE - 0.3]], w, h, ombre, clair + "b0");
      tranche(g, VPLI, w, h, ombre, clair);
      // L'ombre du rabat ferme, floue vers le bas.
      g.save(); g.filter = "blur(11px)"; g.fillStyle = ombre + "85"; g.beginPath(); g.moveTo(0, 0); bordRabat.forEach(([x, y]) => g.lineTo(X(x, w), Y(y - 0.035, h))); g.lineTo(w, 0); g.fill(); g.restore();
      if (mienne) { tampon(g, "05", X(1.25, w), Y(-0.79, h), 62, encre, 0, "right"); rat(g, X(-1.18, w), Y(-0.72, h), 46, encre + "d0", teinte); }
      else { tampon(g, "MATRICULE " + MATRICULES[i], w / 2 + R(-10, 10), Y(-0.755, h), 74, encre, R(-0.03, 0.03), "center", true); tampon(g, "4 000 $", X(-1.28, w), Y(-0.86, h), 38, encre, 0, "left"); tampon(g, "0" + (i + 1), X(1.28, w), Y(-0.86, h), 40, encre, 0, "right"); }
    });
    const dessus = feuille(teinte, ombre, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, 40); d.addColorStop(0, clair + "aa"); d.addColorStop(1, clair + "00"); g.fillStyle = d; g.fillRect(0, 0, w, 40); g.save(); g.lineWidth = 7; g.strokeStyle = clair; g.beginPath(); bordRabat.forEach(([x, y], k) => g[k ? "lineTo" : "moveTo"](X(x, w), Y(y, h))); g.stroke(); g.lineWidth = 20; g.globalAlpha = 0.16; g.strokeStyle = ombre; g.translate(0, -15); g.stroke(); g.restore(); });
    const verso = feuille(teinte, ombre, (g, w, h) => {
      if (mienne) { g.font = "400 150px Shrikhand, Georgia, serif"; g.textAlign = "center"; g.fillStyle = encre; g.globalAlpha = 0.88; g.fillText("À toi", w / 2, h / 2 + 50); g.globalAlpha = 1; }
      else tampon(g, "PAYÉ À LA SEMAINE", w / 2, h / 2, 74, "#8e1a10", -0.09, "center", true);
    });
    // La doublure : rouge et or chez toi, hachures de securite pour les autres.
    const doublure = paint(256, 256, (g, w) => {
      g.fillStyle = mienne ? "#7c130b" : "#8f8a78"; g.fillRect(0, 0, w, w);
      if (mienne) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) rat(g, x * 64 + (y % 2 ? 50 : 18), y * 64 + 32, 19, "#d9a441", null);
      else { g.strokeStyle = "#5f5b4e"; g.lineWidth = 5; for (let k = -256; k < 512; k += 17) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); } }
    });
    doublure.wrapS = doublure.wrapT = THREE.RepeatWrapping; doublure.repeat.set(3, 2);
    const mat = papier(devant), dedans = new THREE.MeshStandardMaterial({ map: doublure, roughness: 0.7, side: THREE.DoubleSide });
    const pose = (geo, m, x = 0, y = 0, z = 0, chez = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); chez.add(o); return o; };
    const bordMat = new THREE.MeshStandardMaterial({ color: clair, roughness: 0.8, side: THREE.DoubleSide, emissive: mienne ? 0xffd9a0 : 0xffa95c });
    pose(geoPoche, mat); pose(geoDos, papier(verso)); pose(geoFond, dedans); pose(geoTranche, bordMat);
    rabat.position.y = H / 2;
    root.add(rabat);
    const dessusMat = papier(dessus);
    pose(geoRabat, dessusMat, 0, 0, 0, rabat);
    pose(geoRabat, new THREE.MeshStandardMaterial({ map: doublure, roughness: 0.7, side: THREE.BackSide }), 0, 0, -0.004, rabat);
    const zPointe = ventre(0, H / 2 - RABAT) + 0.03;
    if (mienne) (root.userData.cire = pose(cachet(), cire, 0, 0.1 - RABAT + REP * 0.12, zPointe - 0.012, rabat)).rotation.z = 0.12;
    else {
      const y0 = -RABAT + 0.3, y1 = H / 2 - RABAT - 0.16;
      pose(disque, carton, 0, y0, zPointe + 0.02, rabat); pose(rivet, oeillet, 0, y0, zPointe + 0.034, rabat);
      pose(disque, carton, 0, y1, ventre(0, y1) + 0.024); pose(rivet, oeillet, 0, y1, ventre(0, y1) + 0.038);
      // La ficelle fait le huit entre les deux rondelles, et le bout pend.
      const a = H / 2 + y0, r = 0.095, z = zPointe + 0.044, pts = [];
      for (let k = 0; k <= 56; k++) { const s = k / 56 * PI * 4, c = Math.cos(s / 1); pts.push(V(Math.sin(s) * r * (0.75 + 0.35 * Math.abs(c)), mix(y1, a, 0.5 + 0.5 * Math.cos(s / 2)) + Math.cos(s) * r * 0.5, z + 0.006 * Math.sin(s * 1.5))); }
      pts.push(V(0.12, y1 - 0.03, z), V(0.24, y1 - 0.06, z + 0.012), V(0.37, y1 - 0.02, z - 0.008), V(0.5, y1 - 0.09, z - 0.02));
      root.userData.ficelle = pose(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 84, 0.0095, 4), ficelle);
    }
    // Ce qui depasse quand elle s'ouvre : la feuille 05 du registre et des billets.
    if (mienne) {
      const page = paint(512, 400, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d1512"; g.font = "700 60px 'Barlow Condensed', Impact"; g.fillText("REGISTRE", 34, 74); g.textAlign = "right"; g.fillText("05", w - 34, 74); g.strokeStyle = "#1d151255"; g.lineWidth = 3; for (let y = 112; y < h; y += 34) { g.beginPath(); g.moveTo(34, y); g.lineTo(w - 34, y); g.stroke(); } });
      root.userData.page = pose(new THREE.PlaneGeometry(2.45, 1.55), new THREE.MeshStandardMaterial({ map: page, roughness: 0.9, side: THREE.DoubleSide }), 0, -0.12, 0.004);
    }
    root.userData.rabat = rabat;
    root.userData.ouvre = k => { rabat.rotation.x = -k * 3.32; if (root.userData.page) root.userData.page.position.y = -0.12 + clamp((k - 0.55) / 0.45, 0, 1) * 0.72; };
    // Un peu de lumiere passe a travers le papier quand le soleil est derriere.
    mat.emissiveMap = devant; mat.emissive.set(mienne ? 0xc4ab78 : 0xb07c40); dessusMat.emissiveMap = dessus; dessusMat.emissive.copy(mat.emissive);
    root.userData.lueur = k => { mat.emissiveIntensity = dessusMat.emissiveIntensity = k; bordMat.emissiveIntensity = k * 0.9; };
    return root;
  }
  return { enveloppe };
}
