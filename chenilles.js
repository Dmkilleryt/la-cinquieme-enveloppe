// Les chenilles de Josephine. Dans le modele, elles sont soudees au chassis : on les retire, avec les galets, et on les refait en vrais maillons.
// Tout est calcule dans le repere du char. Les galets restent poses sur la route pendant que la caisse bouge ; la poulie et le barbotin suivent la caisse.
import * as THREE from "three";

const PI = Math.PI, DENTS = 9;
const X0 = 1.46;           // milieu d'une chenille
const PAS = 34 / 144;      // le meme pas que les traces laissees sur la route
const E = 0.0575;          // demi-epaisseur d'un maillon
const JEU = 0.003;         // un rien au-dessus de la route, pour ne pas scintiller
const RG = 0.33, GALETS = [2.49, 1.538, 0.741, -0.049, -0.807, -1.584, -2.346];
const POULIE = { z: 3.42, y: 0.915, r: 0.3925 }, BARBOTIN = { z: -3.25, y: 0.94, r: PAS * DENTS / (2 * PI) };
const COIN = 0.425;        // arrondi de la chenille sous le premier et le dernier galet
const FLECHE = 0.1;        // le brin du haut pend un peu
const VERIN = 0.04;        // de l'articulation a chaque axe

// ---- Le modele : retirer l'ancien train de roulement ----

// Les petits bouts qui ne tiennent plus a rien disparaissent.
function miettes(tri, p) {
  const chef = new Map(), cle = i => `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`, noms = tri.map(cle), nb = new Map();
  const tete = c => { let t = c; while (chef.get(t) !== t) t = chef.get(t); while (chef.get(c) !== t) { const s = chef.get(c); chef.set(c, t); c = s; } return t; };
  for (const c of noms) if (!chef.has(c)) chef.set(c, c);
  for (let k = 0; k < tri.length; k += 3) { chef.set(tete(noms[k]), tete(noms[k + 2])); chef.set(tete(noms[k + 1]), tete(noms[k + 2])); }
  for (let k = 0; k < tri.length; k += 3) { const t = tete(noms[k]); nb.set(t, (nb.get(t) || 0) + 1); }
  let n = 0;
  for (let k = 0; k < tri.length; k += 3) if (nb.get(tete(noms[k])) > 60) for (let q = 0; q < 3; q++) tri[n++] = tri[k + q];
  tri.length = n;
}

function retire(coque) {
  const g = coque.geometry, p = g.attributes.position, ix = g.index.array, garde = [];
  const pres = (z, y, c) => Math.hypot(z - c.z, y - c.y);
  const pente = (z, y, a, b) => { const u = Math.min(1, Math.max(0, ((z - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2))); return Math.hypot(z - a[0] - u * (b[0] - a[0]), y - a[1] - u * (b[1] - a[1])); };
  const ancien = (x, y, z) => {
    if ((x > 1.05 && y < 0.685 && z < -2.8) || (x > 1.11 && y < 0.76 && z < -3.05)) return true;
    if (x < 1.137 || x > 1.793) return false;
    if (y < 0.21) return true;
    if (GALETS.some(c => x > 1.262 && Math.hypot(z - c, y - 0.442) < 0.355)) return true;
    if (pres(z, y, BARBOTIN) < 0.43 || (pres(z, y, POULIE) < 0.452 && (x > 1.25 || pres(z, y, POULIE) > 0.29))) return true;
    if (y < 0.9 && (pente(z, y, [2.62, 0.08], [3.68, 0.6]) < 0.16 || pente(z, y, [-2.5, 0.08], [-3.5, 0.66]) < 0.16)) return true;
    return y > 1.03 && y < 1.375 && z > -3.1 && z < 3.2;
  };
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k], b = ix[k + 1], c = ix[k + 2], m = f => (p[f](a) + p[f](b) + p[f](c)) / 3;
    if (!ancien((Math.abs(p.getX(a)) + Math.abs(p.getX(b)) + Math.abs(p.getX(c))) / 3, m("getY"), m("getZ"))) garde.push(a, b, c);
  }
  miettes(garde, p);
  g.setIndex(garde);
  // La couleur des sommets assombrit le logement : bras de suspension, joue de la caisse et dos de la jupe.
  const clair = [];
  for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), y = p.getY(i), c = x > 1.1 && x < 1.806 && y < 1.4 && Math.abs(p.getZ(i)) < 3.75 ? Math.min(0.42, Math.max(0.08, 1.25 - 1.25 * y)) : 1; clair.push(c, c, c); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(clair, 3));
  coque.material = coque.material.clone();
  coque.material.vertexColors = true;
  // Une doublure noire ferme ce que la coupe a ouvert : le plafond, la joue, l'interieur de la jupe et le creux d'un amortisseur.
  const pos = [], face = (...pts) => { for (let k = 2; k < pts.length; k++) pos.push(...pts[0], ...pts[k - 1], ...pts[k]); };
  for (const s of [-1, 1]) {
    const a = 1.122 * s, b = 1.812 * s, c = 1.2 * s;
    face([a, 1.402, -3.68], [b, 1.402, -3.68], [b, 1.402, 3.3], [a, 1.402, 3.3]);
    face([a, 1.402, -3.68], [a, 0.97, -3.68], [a, 0.705, -3.5], [a, 0.705, 3.5], [a, 1.0, 3.72], [a, 1.402, 3.5]);
    face([b, 1.402, -3.68], [b, 1.23, -3.68], [b, 1.23, -3.0], [b, 1.402, -3.0]);
    face([b, 1.402, -3.0], [b, 1.0, -2.9], [b, 1.0, 3.2], [b, 1.402, 3.2]);
    face([c, 0.52, 2.62], [c, 0.52, 2.78], [c, 0.68, 2.78], [c, 0.68, 2.62]);
  }
  const fond = new THREE.BufferGeometry();
  fond.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  coque.add(new THREE.Mesh(fond, new THREE.MeshBasicMaterial({ color: 0x0b0b09, side: THREE.DoubleSide })));
}

// ---- Une seule image pour toutes les pieces ----

const COTE = 1024;
const ZONES = { roue: [0, 0, 512, 512], barbotin: [512, 0, 512, 512], patin: [0, 512, 256, 256], acier: [256, 512, 256, 256], poli: [512, 512, 256, 256], bande: [768, 512, 256, 256], pneu: [0, 768, 128, 256] };

function peinture(paint, rnd) {
  return paint(COTE, COTE, c => {
    const dans = (zone, f) => { const [x, y, w, h] = ZONES[zone]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(w, h); c.restore(); };
    const grain = (w, h, n, teintes, a, b) => { for (let k = 0; k < n; k++) { c.fillStyle = teintes[k % teintes.length]; c.fillRect(rnd(0, w), rnd(0, h), rnd(a, b), rnd(a, b)); } };
    const raies = (w, h, n, teinte, long) => { c.strokeStyle = teinte; for (let k = 0; k < n; k++) { const x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6.28), l = rnd(long * 0.3, long); c.lineWidth = rnd(0.6, 2); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } };
    const bord = (w, h, teinte, l, n) => { c.fillStyle = teinte; for (let k = 0; k < n; k++) { const t = rnd(0, w), e = rnd(1, l); c.fillRect(t, 0, rnd(4, 26), e); c.fillRect(t, h - e, rnd(4, 26), e); c.fillRect(0, t, e, rnd(4, 26)); c.fillRect(w - e, t, e, rnd(4, 26)); } };
    const tache = (x, y, r, teinte) => { const b = Array.from({ length: 9 }, (_, i) => { const q = i / 9 * 6.283, l = r * rnd(0.7, 1.25); return [x + Math.cos(q) * l, y + Math.sin(q) * l]; }), mi = i => [(b[i % 9][0] + b[(i + 1) % 9][0]) / 2, (b[i % 9][1] + b[(i + 1) % 9][1]) / 2]; c.fillStyle = teinte; c.beginPath(); c.moveTo(...mi(8)); for (let i = 0; i < 9; i++) c.quadraticCurveTo(...b[i], ...mi(i)); c.fill(); };
    const souffle = (x, y, r, rvb, force) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rvb},${force})`); g.addColorStop(1, `rgba(${rvb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const nuages = (w, h, n, teintes, a, b, force) => { for (let k = 0; k < n; k++) souffle(rnd(0, w), rnd(0, h), rnd(a, b), teintes[k % teintes.length], force); };
    const TERRE = "126,114,92", NOIR = "14,13,11", ROUILLE = "96,70,48";
    // Le patin : caoutchouc noir au milieu, use et poussiereux sur les bords.
    dans("patin", (w, h) => {
      c.fillStyle = "#4b453b"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#292724"; c.fillRect(13, 13, w - 26, h - 26);
      nuages(w, h, 22, [TERRE, NOIR, "82,78,70"], 20, 70, 0.22);
      for (let k = 0; k < 26; k++) { const q = rnd(0, w), e = rnd(0, 22), i = k % 4; souffle(i < 2 ? q : i === 2 ? e : w - e, i === 0 ? e : i === 1 ? h - e : q, rnd(12, 34), TERRE, 0.42); }
      grain(w, h, 900, ["#1a191755", "#6f614c44", "#8d7a5c33", "#3a373255"], 1, 5);
      raies(w, h, 40, "#8d7f6633", 60); bord(w, h, "#8f836c88", 7, 40);
    });
    dans("acier", (w, h) => {
      c.fillStyle = "#413e38"; c.fillRect(0, 0, w, h);
      nuages(w, h, 26, [ROUILLE, NOIR, TERRE], 18, 64, 0.28);
      grain(w, h, 1000, ["#1f1c1855", "#8a785a33", "#70502f33"], 1, 5); raies(w, h, 30, "#a3957a38", 46); bord(w, h, "#93846a99", 6, 40);
    });
    dans("poli", (w, h) => {
      c.fillStyle = "#565249"; c.fillRect(0, 0, w, h);
      nuages(w, h, 26, [NOIR, TERRE, ROUILLE, "126,122,110"], 18, 70, 0.32);
      grain(w, h, 900, ["#221f1a55", "#a3967c33", "#7a583633"], 1, 5); raies(w, h, 50, "#b9ad9244", 60); bord(w, h, "#b3a68aaa", 8, 50);
    });
    // Le dessous des galets : deux voies polies par les roues.
    dans("bande", (w, h) => {
      c.fillStyle = "#38342d"; c.fillRect(0, 0, w, h);
      const v = c.createLinearGradient(0, 0, w, 0); v.addColorStop(0, "#00000000"); v.addColorStop(0.3, "#7c725f77"); v.addColorStop(0.7, "#7c725f77"); v.addColorStop(1, "#00000000"); c.fillStyle = v; c.fillRect(0, 0, w, h);
      nuages(w, h, 16, [NOIR, TERRE], 16, 60, 0.35);
      grain(w, h, 900, ["#1d1b1855", "#90805f44", "#5f564744"], 1, 5); bord(w, h, "#7d6e5577", 8, 36);
    });
    dans("pneu", (w, h) => { c.fillStyle = "#282725"; c.fillRect(0, 0, w, h); nuages(w, h, 34, [TERRE, NOIR, "70,67,62"], 10, 44, 0.24); grain(w, h, 700, ["#17161566", "#70665544", "#3b393555"], 1, 3); raies(w, h, 30, "#8a807033", 22); });
    // La face du galet : pneu, jante usee, toile camouflee, moyeu gras. Les taches ne sont pas en rond : on voit la roue tourner.
    dans("roue", w => {
      const m = w / 2, R = m / 0.335, rond = (r, teinte) => { c.fillStyle = teinte; c.beginPath(); c.arc(m, m, r * R, 0, 7); c.fill(); };
      const polaire = (a, r) => [m + Math.cos(a) * r * R, m + Math.sin(a) * r * R], arcs = (n, r0, r1, teintes, l, e) => { for (let k = 0; k < n; k++) { const a = rnd(0, 6.28); c.strokeStyle = teintes[k % teintes.length]; c.lineWidth = rnd(1, e); c.beginPath(); c.arc(m, m, rnd(r0, r1) * R, a, a + rnd(l * 0.2, l)); c.stroke(); } };
      c.fillStyle = "#252422"; c.fillRect(0, 0, w, w); nuages(w, w, 40, [TERRE, NOIR], 16, 60, 0.26); grain(w, w, 2200, ["#17161566", "#71644e38", "#8d7b5c2a"], 1, 5);
      rond(0.287, "#525741");
      c.save(); c.beginPath(); c.arc(m, m, 0.287 * R, 0, 7); c.clip();
      tache(...polaire(3.7, 0.24), 0.19 * R, "#5e4c37"); tache(...polaire(0.7, 0.28), 0.18 * R, "#2b2c23"); tache(...polaire(5.4, 0.27), 0.1 * R, "#5d6546");
      for (let k = 0; k < 90; k++) { const a = rnd(0, 6.28), r = rnd(0.12, 0.25), [x, y] = polaire(a, r), [X, Y] = polaire(a + rnd(-0.03, 0.03), r + rnd(0.02, 0.06)); c.strokeStyle = k % 3 ? "#15140f20" : "#a08a6420"; c.lineWidth = rnd(2, 10); c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); }
      const creux = c.createRadialGradient(m, m, 0.1 * R, m, m, 0.28 * R); creux.addColorStop(0, "#0d0d0aa0"); creux.addColorStop(0.28, "#0d0d0a30"); creux.addColorStop(0.6, "#0d0d0a0c"); creux.addColorStop(0.86, "#0d0d0a77"); creux.addColorStop(1, "#0d0d0a00"); c.fillStyle = creux; c.fillRect(0, 0, w, w);
      // De la boue sechee, surtout d'un cote.
      for (let k = 0; k < 46; k++) souffle(...polaire(rnd(0.2, 2.3), rnd(0.13, 0.27)), rnd(8, 40), TERRE, 0.3);
      for (let k = 0; k < 14; k++) souffle(...polaire(rnd(0, 6.28), rnd(0.15, 0.27)), rnd(8, 26), TERRE, 0.25);
      c.restore();
      c.lineCap = "round"; arcs(150, 0.267, 0.284, ["#7a745fbb", "#8a836a88", "#4b483aaa", "#625d4bbb"], 0.9, 0.012 * R); arcs(20, 0.27, 0.284, ["#aaa18455"], 0.4, 4);
      rond(0.112, "#35342a"); for (let k = 0; k < 40; k++) souffle(...polaire(rnd(0, 6.28), rnd(0.05, 0.14)), rnd(6, 20), k % 2 ? NOIR : "104,94,70", 0.5);
      rond(0.066, "#514d3f"); for (let k = 0; k < 18; k++) souffle(...polaire(rnd(0, 6.28), rnd(0, 0.066)), rnd(5, 18), k % 2 ? NOIR : TERRE, 0.45); arcs(30, 0.05, 0.066, ["#9a917855", "#2a282055"], 2, 4);
      grain(w, w, 500, ["#a8906630", "#12110d38"], 1, 5);
    });
    // Le barbotin : acier gras, terre collee, dents polies.
    dans("barbotin", w => {
      const m = w / 2, R = m / 0.38, ici = (a, r) => [m + Math.cos(a) * r * R, m + Math.sin(a) * r * R];
      c.fillStyle = "#463e32"; c.fillRect(0, 0, w, w); nuages(w, w, 90, [TERRE, NOIR, ROUILLE], 14, 60, 0.3); grain(w, w, 2400, ["#221e1955", "#8a765533", "#6e4f3033"], 1, 5);
      for (let k = 0; k < 60; k++) souffle(...ici(rnd(3.2, 5.6), rnd(0.1, 0.3)), rnd(8, 40), "150,124,82", 0.34);
      for (let k = 0; k < 200; k++) { const a = rnd(0, 6.28); c.strokeStyle = k % 2 ? "#b7ab8f66" : "#8d816866"; c.lineWidth = rnd(1, 4); c.beginPath(); c.arc(m, m, rnd(0.32, 0.375) * R, a, a + rnd(0.03, 0.12)); c.stroke(); }
      const g = c.createRadialGradient(m, m, 0.09 * R, m, m, 0.21 * R); g.addColorStop(0, "#0c0b0988"); g.addColorStop(0.35, "#0c0b0944"); g.addColorStop(0.85, "#0c0b0955"); g.addColorStop(1, "#0c0b0900"); c.fillStyle = g; c.beginPath(); c.arc(m, m, 0.21 * R, 0, 7); c.fill();
      for (let k = 0; k < DENTS; k++) souffle(...ici((k + 0.5) * 2 * PI / DENTS, 0.232), 0.05 * R, NOIR, 0.8);
      c.fillStyle = "#4d4638"; c.beginPath(); c.arc(m, m, 0.06 * R, 0, 7); c.fill(); for (let k = 0; k < 16; k++) souffle(...ici(rnd(0, 6.28), rnd(0, 0.07)), rnd(5, 16), k % 2 ? TERRE : NOIR, 0.4);
    });  });
}

// ---- Les pieces ----

// Assemble des formes simples en une seule geometrie. L'image est projetee sur chaque face, selon son orientation.
function etabli() {
  const pos = [], nor = [], uv = [], vus = new Map(), ix = [];
  return {
    // rayon : la zone est vue de face, comme un disque de ce rayon.
    pose(geo, zone, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, rayon = 0 } = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo, [zx, zy, zw, zh] = ZONES[zone];
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
      g.computeBoundingBox();
      const p = g.attributes.position, n = g.attributes.normal, { min, max } = g.boundingBox, d = max.clone().sub(min), a = new THREE.Vector3(), b = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const k = i - i % 3; b.set(0, 0, 0);
        for (let q = 0; q < 3; q++) b.add(a.fromBufferAttribute(n, k + q));
        a.fromBufferAttribute(p, i);
        let u, v;
        if (rayon) { u = a.z / rayon / 2 + 0.5; v = a.y / rayon / 2 + 0.5; }
        else { const f = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)], X = (a.x - min.x) / (d.x || 1), Y = (a.y - min.y) / (d.y || 1), Z = (a.z - min.z) / (d.z || 1); if (f[0] >= f[1] && f[0] >= f[2]) { u = Z; v = Y; } else if (f[1] >= f[2]) { u = X; v = Z; } else { u = X; v = Y; } }
        u = (zx + 3 + Math.min(1, Math.max(0, u)) * (zw - 6)) / COTE; v = 1 - (zy + zh - 3 - Math.min(1, Math.max(0, v)) * (zh - 6)) / COTE;
        const s = [a.x, a.y, a.z, n.getX(i), n.getY(i), n.getZ(i), u, v], cle = s.map(q => Math.round(q * 2e4)).join();
        if (!vus.has(cle)) { vus.set(cle, pos.length / 3); pos.push(s[0], s[1], s[2]); nor.push(s[3], s[4], s[5]); uv.push(u, v); }
        ix.push(vus.get(cle));
      }
    },
    coule() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      return g;
    }
  };
}
const facettes = pts => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); return g; };
const carre = (o, a, b, c, d) => o.push(...a, ...b, ...c, ...a, ...c, ...d);
// Un bloc pose sur y0, aux aretes du dessus cassees de c. Pas de fond : il est toujours cache.
function bloc(x0, x1, z0, z1, y0, y1, c) {
  const o = [], sens = y1 > y0, n = (y, q) => [[x0 + q, y, z0 + q], [x1 - q, y, z0 + q], [x1 - q, y, z1 - q], [x0 + q, y, z1 - q]], etages = c ? [n(y0, 0), n(sens ? y1 - c : y1 + c, 0), n(y1, c)] : [n(y0, 0), n(y1, 0)];
  for (let e = 1; e < etages.length; e++) for (let i = 0; i < 4; i++) { const a = etages[e - 1], b = etages[e], j = (i + 1) % 4; if (sens) carre(o, a[i], b[i], b[j], a[j]); else carre(o, a[j], b[j], b[i], a[i]); }
  const h = etages.pop();
  if (sens) carre(o, h[3], h[2], h[1], h[0]); else carre(o, ...h);
  return facettes(o);
}
// Un profil [rayon, x] tourne autour de l'axe x : lisse en rond, arete vive entre deux troncons.
function tour(profil, n) {
  const pos = [], nor = [];
  for (let k = 1; k < profil.length; k++) {
    const [r0, x0] = profil[k - 1], [r1, x1] = profil[k], l = Math.hypot(r1 - r0, x1 - x0), nr = (x0 - x1) / l, nx = (r1 - r0) / l;
    const s = (r, x, a) => { pos.push(x, Math.cos(a) * r, Math.sin(a) * r); nor.push(nx, Math.cos(a) * nr, Math.sin(a) * nr); };
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI;
      if (r1 > 0) { s(r0, x0, a); s(r1, x1, a); s(r1, x1, b); }
      if (r0 > 0) { s(r0, x0, a); s(r1, x1, b); s(r0, x0, b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
// Une biellette : deux ronds relies, vue de cote, epaisse de x0 a x1.
function biellette(x0, x1, demi, r, joues = [x0, x1]) {
  const o = [], rond = [];
  for (const [z, a0] of [[demi, -PI / 2], [-demi, PI / 2]]) for (let i = 0; i <= 4; i++) { const a = a0 + i / 4 * PI; rond.push([z + Math.cos(a) * r, Math.sin(a) * r]); }
  rond.forEach((a, i) => { const b = rond[(i + 1) % rond.length]; carre(o, [x0, b[1], b[0]], [x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]]); });
  for (const x of joues) for (let i = 1; i < rond.length - 1; i++) { const [a, b, c] = x === x1 ? [rond[0], rond[i + 1], rond[i]] : [rond[0], rond[i], rond[i + 1]]; o.push(x, a[1], a[0], x, b[1], b[0], x, c[1], c[0]); }
  return facettes(o);
}

// Reperes d'un maillon : x en travers, y vers la route, z dans le sens de la marche.
function maillon() {
  const a = etabli();
  for (const s of [-1, 1]) {
    const x = (p, q) => s > 0 ? [p, q] : [-q, -p];
    a.pose(bloc(...x(0.032, 0.25), -0.08, 0.08, -0.034, 0.034, 0), "acier");
    for (const z of [-1, 1]) a.pose(new THREE.CylinderGeometry(0.033, 0.033, 0.236, 8, 1, true), "acier", { rz: PI / 2, x: s * 0.14, z: z * (PAS / 2 - VERIN) });
    a.pose(bloc(...x(0.04, 0.24), -0.1, 0.1, 0.02, E, 0.013), "patin");
    a.pose(bloc(...x(0.038, 0.242), -0.098, 0.098, -0.02, -E, 0.01), "bande");
  }
  return a.coule();
}
// A chaque articulation : les deux biellettes, leur coin de serrage, et la dent de guidage qui passe entre les pneus.
function attache() {
  const a = etabli(), dent = [];
  for (const s of [-1, 1]) {
    a.pose(biellette(s > 0 ? 0.258 : -0.318, s > 0 ? 0.318 : -0.258, VERIN, 0.037, [s * 0.318]), "poli");
    a.pose(bloc(s * 0.288 - 0.02, s * 0.288 + 0.02, -0.026, 0.026, 0.03, 0.052, 0.008), "acier");
  }
  a.pose(biellette(-0.026, 0.026, VERIN, 0.037, []), "acier");
  const b = [[-0.022, -0.03, -0.062], [0.022, -0.03, -0.062], [0.022, -0.03, 0.062], [-0.022, -0.03, 0.062]], h = [[-0.009, -0.142, -0.026], [0.009, -0.142, -0.026], [0.009, -0.142, 0.026], [-0.009, -0.142, 0.026]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; carre(dent, b[j], h[j], h[i], b[i]); }
  carre(dent, ...h);
  a.pose(facettes(dent), "poli");
  return a.coule();
}
function galet() {
  const a = etabli(), n = 24, face = { rayon: 0.335 }, vis = (r, h) => tour([[0, h], [r, h], [r, 0]], 6);
  // Du moyeu vers le dehors, par-dessus le pneu, puis retour vers la caisse : deux pneus, et un vide entre eux pour les dents.
  a.pose(tour([[0, 0.166], [0.052, 0.162], [0.066, 0.146], [0.07, 0.114], [0.108, 0.112], [0.118, 0.104], [0.122, 0.07], [0.14, 0.064], [0.205, 0.078], [0.244, 0.118], [0.256, 0.204], [0.264, 0.214], [0.283, 0.214], [0.286, 0.208], [0.322, 0.206]], n), "roue", face);
  a.pose(tour([[0.322, 0.206], [RG, 0.196], [RG, 0.046], [0.322, 0.036]], n), "pneu");
  a.pose(tour([[0.322, 0.036], [0.19, 0.036], [0.19, -0.036], [0.322, -0.036]], n), "roue", face);
  a.pose(tour([[0.322, -0.036], [RG, -0.046], [RG, -0.174], [0.322, -0.184]], n), "pneu");
  a.pose(tour([[0.322, -0.184], [0.262, -0.186], [0.25, -0.12], [0.15, -0.066], [0.08, -0.08], [0.075, -0.245], [0, -0.245]], n), "roue", face);
  for (let k = 0; k < 10; k++) { const q = k / 10 * 2 * PI; a.pose(vis(0.0105, 0.018), "poli", { x: 0.112, y: Math.cos(q) * 0.09, z: Math.sin(q) * 0.09 }); }
  a.pose(vis(0.011, 0.014), "poli", { x: 0.162, y: 0.03 }); // le graisseur, decale : on le voit tourner
  return a.coule();
}
function barbotin() {
  const a = etabli(), face = { rayon: 0.38 }, contour = new THREE.Shape(), q = 2 * PI / DENTS;
  for (let k = 0; k < DENTS; k++) for (const [r, d] of [[0.286, -0.26], [0.3, -0.165], [0.338, -0.1], [0.368, -0.045], [0.368, 0.045], [0.338, 0.1], [0.3, 0.165], [0.286, 0.26]]) { const t = k * q + d; k || d !== -0.26 ? contour.lineTo(Math.cos(t) * r, Math.sin(t) * r) : contour.moveTo(Math.cos(t) * r, Math.sin(t) * r); }
  for (let k = 0; k < DENTS; k++) { const t = (k + 0.5) * q, trou = new THREE.Path(); trou.absarc(Math.cos(t) * 0.232, Math.sin(t) * 0.232, 0.026, 0, 2 * PI, true); contour.holes.push(trou); }
  // Une dent pointe vers +z : c'est de la que part l'angle.
  for (const x of [0.271, -0.311]) { const g = new THREE.ExtrudeGeometry(contour, { depth: 0.04, bevelEnabled: false, curveSegments: 5 }); a.pose(g, "barbotin", { ...face, ry: -PI / 2, x: x + 0.04 }); }
  a.pose(tour([[0.25, 0.27], [0.25, 0.05], [0.18, 0.05], [0.18, -0.05], [0.25, -0.05], [0.25, -0.27]], 18), "acier");
  a.pose(tour([[0, 0.326], [0.058, 0.322], [0.062, 0.304], [0.105, 0.302], [0.12, 0.29], [0.13, 0.252], [0.188, 0.27], [0.2, 0.312]], 24), "barbotin", face);
  for (let k = 0; k < DENTS; k++) { const t = k * q; a.pose(new THREE.CylinderGeometry(0.011, 0.012, 0.022, 6, 1), "poli", { rz: -PI / 2, x: 0.31, y: Math.sin(t) * 0.084, z: Math.cos(t) * 0.084 }); }
  return a.coule();
}

export function chenilles({ tank, coque, paint, rnd, calm }) {
  retire(coque);
  const matiere = new THREE.MeshStandardMaterial({ map: peinture(paint, rnd), roughness: 0.8, metalness: 0.14 });
  // L'ombre qui reste sous la jupe et contre la caisse : elle ne tourne pas avec les roues.
  matiere.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vChar;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvChar = (instanceMatrix * vec4(transformed, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vChar;").replace("#include <color_fragment>", `#include <color_fragment>
      float dehors = vChar.z > 0. ? smoothstep(3.35, 3.8, vChar.z) : smoothstep(2.85, 3.15, -vChar.z);
      diffuseColor.rgb *= (1. - .72 * smoothstep(.5, .95, vChar.y) * (1. - dehors)) * mix(.5, 1., smoothstep(1.14, 1.5, abs(vChar.x)));`);
  };

  // ---- Le chemin de la chenille ----

  // Dans le plan (z, y) : la route vers l'arriere, le barbotin, le retour vers l'avant, la poulie, et on recommence au milieu du bas.
  const cz = [], cy = [], cl = [];
  let long = 0, entree = 0, angle = 0, route = 0;
  const point = (z, y) => { const n = cz.length; if (n) long += Math.hypot(z - cz[n - 1], y - cy[n - 1]); cz.push(z); cy.push(y); cl.push(long); };
  // La droite qui touche deux ronds par le dehors : l'angle du point de contact.
  const tangente = (a, b) => { const dz = b.z - a.z, dy = b.y - a.y, D = Math.hypot(dz, dy), k = (a.r - b.r) / D, m = Math.sqrt(1 - k * k); return Math.atan2(k * dy / D + m * dz / D, k * dz / D - m * dy / D); };
  function boucle(sol) {
    cz.length = cy.length = cl.length = long = 0;
    const bas = z => ({ z, y: sol(z) + JEU + E + COIN, r: COIN }), ronds = [bas(GALETS[6] - 0.055), BARBOTIN, POULIE, bas(GALETS[0] + 0.055)];
    const t = ronds.map((c, i) => tangente(c, ronds[(i + 1) % 4])), bord = (c, a) => [c.z + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r];
    const d = bord(ronds[3], t[3]), f = bord(ronds[0], t[3]), mz = (d[0] + f[0]) / 2, my = (d[1] + f[1]) / 2;
    point(mz, my);
    ronds.forEach((c, i) => {
      const a = t[(i + 3) % 4];
      let b = t[i];
      while (b > a) b -= 2 * PI;
      const n = Math.ceil((a - b) / 0.15);
      for (let k = 0; k <= n; k++) {
        point(...bord(c, a + (b - a) * k / n));
        if (!k && i === 1) { entree = long; angle = a; }
      }
      if (i === 3) return;
      const p = bord(c, b), q = bord(ronds[i + 1], b), m = i === 1 ? 14 : 5, creux = i === 1 ? FLECHE : 0.007 * Math.sin(route * (4.7 + i));
      for (let k = 1; k < m; k++) { const u = k / m; point(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - creux * 4 * u * (1 - u)); }
    });
    point(mz, my);
  }
  boucle(() => 0);
  const N = Math.round(long / PAS), REEL = long / N;

  // ---- Les pieces en serie ----

  const serie = (geo, n) => { const m = new THREE.InstancedMesh(geo, matiere, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tank.root.add(m); return m; };
  const patins = serie(maillon(), N * 2), liens = serie(attache(), N * 2), roues = serie(galet(), 16), dents = serie(barbotin(), 2);
  dents.castShadow = false; // la chenille l'entoure deja
  // Aucun maillon n'a tout a fait la meme usure : l'oeil peut en suivre un, et la chenille ne semble jamais reculer.
  const c = new THREE.Color();
  for (let i = 0; i < N * 2; i++) {
    const g = i % 11 === 4 ? 1.75 : i % 7 === 2 ? 0.5 : rnd(0.72, 1.25); // ici un maillon croute de poussiere, la un maillon neuf
    patins.setColorAt(i, c.setRGB(g * 1.01, g, g * rnd(0.9, 0.99))); liens.setColorAt(i, c.multiplyScalar(rnd(0.9, 1.1)));
  }
  const depart = Array.from({ length: 16 }, () => rnd(0, 6.28));

  const range = (m, i, x, y, z, a, b, cc, d) => { const t = m.instanceMatrix.array, o = i * 16; t[o] = 1; t[o + 5] = a; t[o + 6] = b; t[o + 9] = cc; t[o + 10] = d; t[o + 12] = x; t[o + 13] = y; t[o + 14] = z; t[o + 15] = 1; };
  // Une roue du cote gauche est la meme, retournee : elle tourne alors a l'envers dans son repere.
  const roule = (m, i, cote, y, z, a, e = 1) => { if (cote < 0) a = -a; const co = Math.cos(a) * e, si = Math.sin(a) * e; range(m, i, X0 * cote, y, z, co, cote * si, -si, cote * co); m.instanceMatrix.array[i * 16] = cote; };
  const pz = new Float64Array(N), py = new Float64Array(N);

  function place() {
    const r = tank.root, u = route / REEL, saut = Math.floor(u), f = u - saut;
    [1, -1].forEach((cote, j) => {
      // La hauteur de la route vue du char, qui tangue et roule.
      const sol = z => z * r.rotation.x - r.position.y - X0 * cote * r.rotation.z;
      boucle(sol);
      const pas = long / N;
      for (let q = 0, k = 1; q < N; q++) {
        const s = (q + f) * pas;
        while (cl[k] < s && k < cl.length - 1) k++;
        const w = (s - cl[k - 1]) / (cl[k] - cl[k - 1] || 1);
        pz[q] = cz[k - 1] + (cz[k] - cz[k - 1]) * w; py[q] = cy[k - 1] + (cy[k] - cy[k - 1]) * w;
      }
      for (let q = 0; q < N; q++) {
        const a = (q + 1) % N, b = (q + N - 1) % N, i = j * N + ((q - saut) % N + N) % N;
        let dz = pz[a] - pz[q], dy = py[a] - py[q], l = Math.hypot(dz, dy);
        range(patins, i, X0 * cote, (py[a] + py[q]) / 2, (pz[a] + pz[q]) / 2, dz / l, -dy / l, dy / l, dz / l);
        dz = pz[a] - pz[b]; dy = py[a] - py[b]; l = Math.hypot(dz, dy);
        range(liens, i, X0 * cote, py[q], pz[q], dz / l, -dy / l, dy / l, dz / l);
      }
      GALETS.forEach((z, k) => roule(roues, j * 8 + k, cote, sol(z) + JEU + 2 * E + RG, z, depart[j * 8 + k] + route / RG));
      roule(roues, j * 8 + 7, cote, POULIE.y, POULIE.z, depart[j * 8 + 7] + route / POULIE.r, 0.96);
      // Les dents tombent entre les biellettes, a mi-maillon.
      roule(dents, j, cote, BARBOTIN.y, BARBOTIN.z, (u - entree / pas - 0.5) * 2 * PI / DENTS - angle + (cote < 0 ? PI : 0));
    });
    for (const m of [patins, liens, roues, dents]) m.instanceMatrix.needsUpdate = true;
  }
  place();
  return { avance(dt, vitesse) { if (calm) return; route += vitesse * dt; place(); } };
}
