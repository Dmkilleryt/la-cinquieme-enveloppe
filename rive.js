// L'Autre-Rive : la traversee de nuit avec Basile, la ville qui se rallume pendant qu'on defile, puis les gens du quai.
import * as THREE from "three";
import { cite, feux, ampoules, ciel } from "./cite.js";
import { habitant } from "./habitants.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const PONTON = -76.6; // ou le traversier s'arrete
// Qui attend ou, et comment il se tient. Le premier du choix est Basile, au bout du quai.
const GENS = [
  { nom: "basile", calme: "repos", droite: "hanches" }, { nom: "lucienne", calme: "hanches" }, { nom: "volt", calme: "repos", droite: "hanches" }, { nom: "dede", calme: "repos" }, { nom: "ninon", calme: "jointes" }
];
// En rang au bord du quai, dos a la ville. VUE : ou regarde la camera ; RANG : le long de la rangee.
const VUE = [0.9, 0.436], RANG = [-0.436, 0.9];
GENS.forEach((g, i) => { const d = (i - 2) * 1.95, p = [0.25, -0.2, 0.15, 0.3, -0.1][i]; g.x = -47 + RANG[0] * d + VUE[0] * p; g.z = 1 + RANG[1] * d + VUE[1] * p; g.y = Math.atan2(-VUE[0], -VUE[1]) + (2 - i) * 0.07; });

// La corde de lampes de Volt, tendue derriere eux : six ampoules sur un fil fait pour deux.
function guirlande(kit) {
  const root = new THREE.Group(), { flat, part } = kit, noir = flat(0x1a2220), bois = flat(0x5b4330), verre = new THREE.MeshBasicMaterial({ color: 0xffd48a }), points = [], bouts = [-8.4, -0.97, 6.9].map(d => V(-47 + RANG[0] * d + VUE[0] * 3.4, 3.5, 1 + RANG[1] * d + VUE[1] * 3.4));
  for (const b of bouts) root.add(part(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8), bois, b.x, 1.8, b.z), part(new THREE.CylinderGeometry(0.34, 0.4, 0.22, 10), noir, b.x, 0.11, b.z));
  for (const [a, b] of [[bouts[0], bouts[1]], [bouts[1], bouts[2]]]) {
    const c = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).setY(2.35), b);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.014, 5), noir));
    for (const t of [0.2, 0.5, 0.8]) { const p = c.getPoint(t); p.y -= 0.12; points.push(p); root.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8), noir, p.x, p.y + 0.09, p.z, false), part(new THREE.SphereGeometry(0.075, 12, 10), verre, p.x, p.y, p.z, false)); }
  }
  return { root, points };
}

function traversier(kit) {
  const root = new THREE.Group(), { flat, part } = kit, m = { coque: flat(0x173a45), rouille: flat(0x7a2f22), pont: flat(0x6d6a5e), blanc: flat(0xe6dcc0), bois: flat(0x7b5534), noir: flat(0x1c2422), jaune: flat(0xd9a02e), vitre: flat(0xffd98a, { emissive: 0xffb75a, emissiveIntensity: 1.4 }) };
  const b = (mat, x, y, z, w, h, d) => { const o = part(new THREE.BoxGeometry(w, h, d), mat, x, y, z); root.add(o); return o; };
  // Les mesures du mod : 16 m sur 8, le pont a hauteur du quai, une coque qui descend sous l'eau.
  b(m.coque, 0, -1.1, 0, 16, 2, 8); b(m.rouille, 0, -3, 0, 15.4, 1.9, 7.7); b(m.noir, 0, -0.12, 0, 16.3, 0.24, 8.3); b(m.pont, 0, -0.02, 0, 15.8, 0.06, 7.7);
  for (const z of [-3.92, 3.92]) { b(m.blanc, 0, 0.5, z, 16, 0.9, 0.15); b(m.bois, 0, 1.03, z, 16, 0.12, 0.28); }
  for (const x of [-7.9, 7.9]) b(m.jaune, x, 0.5, 0, 0.12, 0.9, 7.6);
  for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) for (const z of [-4.12, 4.12]) { const p = part(new THREE.TorusGeometry(0.42, 0.17, 8, 16), m.noir, x, -0.75, z); root.add(p); }
  // La timonerie, son toit et ses vitres chaudes.
  b(m.blanc, 0.4, 0.5, -2.7, 3.2, 1, 2.2); b(m.vitre, 0.4, 1.5, -2.7, 3.02, 0.9, 2.02);
  for (const x of [-1.15, 1.95]) for (const z of [-3.75, -1.65]) b(m.bois, x, 1.5, z, 0.14, 1, 0.14);
  b(m.coque, 0.4, 2.1, -2.7, 3.7, 0.18, 2.7); b(m.rouille, 1.2, 2.9, -3.1, 0.5, 1.5, 0.5); b(m.noir, 1.2, 3.65, -3.1, 0.6, 0.14, 0.6);
  b(m.bois, -4, 0.45, 2.9, 3, 0.12, 0.6); b(m.noir, -5.2, 0.2, 2.9, 0.12, 0.4, 0.5); b(m.noir, -2.8, 0.2, 2.9, 0.12, 0.4, 0.5);
  const fanal = part(new THREE.SphereGeometry(0.13, 12, 8), m.vitre, -0.9, 2.6, -2.7); root.add(fanal, part(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), m.noir, -0.9, 2.35, -2.7));
  return root;
}

export async function plateau(kit) {
  const { calm, etat, ease, mix, clamp, lumieres } = kit, root = new THREE.Group(), feu = feux();
  const look = { hemi: [0x86b9b0, 0x10201c, 0.5], key: [0xa9cfe0, 1.15, [-90, 80, 60]], env: 0.16, fog: [0x1a3a35, 90, 520], bg: 0x0b2023, pop: 0, at: [0, -50, 0], expo: 1.06,
    cadreOmbre: { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 260 }, eclat: [0.7, 0.72, 0.42], ton: { contraste: 1.08, couleur: 1.08, ombres: [-0.004, 0.008, 0.012], clairs: [0.02, 0.008, -0.012] }, syHaut: -0.2 };
  // r sert ici de repere : 0 sur le bateau, 1 avec les gens du quai.
  const shots = { "autre-rive": { x: -60, r: 0, sx: 0.12, sy: 0.02, fov: 40 }, gens: { x: -47, r: 1, sx: 0.17, sy: 0.02, fov: 34 } };
  const [rive] = await Promise.all([cite("autrerive", feu)]);
  await kit.souffle();
  const fond = ciel(kit, feu), halos = ampoules(kit, feu), bateau = traversier(kit), corde = guirlande(kit);
  fond.vers({ soleil: [1, 0.03, -0.12], bas: 0x1f443d, lueur: 0xe0903c }, 1); feu.dalles.value = 1; feu.force.value = 1.7; fond.mer.position.y = -3.4;
  root.add(fond.dome, fond.mer, rive.ville, halos, bateau, corde.root);
  const L = feu.lampes.value; rive.lampes.slice(0, 27).forEach((p, i) => L[i].set(...p, 0));
  const FANAL = 31; // le bateau porte sa propre lampe ; la corde en prend trois
  [0, 2, 5].forEach((q, i) => L[28 + i].set(corde.points[q].x, corde.points[q].y, corde.points[q].z, 0.55));

  const gens = [];
  let choisi = 0, vu = 0;
  const arrivee = Promise.all(GENS.map(async (g, i) => { const h = await habitant(kit, g.nom, g); h.root.position.set(g.x, 0, g.z); h.root.rotation.y = g.y; h.pose(0); root.add(h.root); gens[i] = h; kit.eveille(); })).catch(e => console.warn("Un habitant n'est pas arrivé.", e));
  addEventListener("habitant", e => { choisi = e.detail; gens[choisi]?.parle(); kit.eveille(); });

  const sections = { rive: document.getElementById("autre-rive") };
  // 0 quand la section remplit l'ecran, 1 juste avant qu'elle parte.
  const passe = s => { const b = s.getBoundingClientRect(); return clamp(((innerHeight / 2 - b.top) / b.height - 0.16) / 0.62, 0, 1); };
  let u = calm ? 0.66 : passe(sections.rive), oeil = V(), cible = V(), pres = GENS[0].x, presZ = GENS[0].z;
  const a = V(), b = V();

  return { root, look, shots, pret: () => arrivee,
    avance(dt) {
      const clock = etat.clock; feu.onde.value = clock;
      u += ((calm ? 0.66 : passe(sections.rive)) - u) * (calm ? 1 : 1 - Math.exp(-5 * dt));
      // Le traversier arrive, ralentit et accoste. Derriere lui, la ville se rallume du quai jusqu'a la Haute-Ville.
      const k = ease(clamp(u / 0.52, 0, 1)), houle = calm ? 0 : 1 - k * 0.7;
      bateau.position.set(mix(-172, PONTON, k), Math.sin(clock * 1.1) * 0.12 * houle, 0);
      bateau.rotation.set(Math.sin(clock * 0.9) * 0.016 * houle, 0, Math.sin(clock * 0.7 + 1) * 0.012 * houle);
      feu.front.value = mix(-70, 470, ease(clamp((u - 0.06) / 0.5, 0, 1)));
      rive.lampes.forEach((p, i) => { if (i >= 27) return; const but = clamp((feu.front.value - p[0]) / 14, 0, 1), vacille = but < 1 && but > 0 && Math.sin(clock * 47 + i * 3) < -0.1 ? 0.25 : 1; L[i].w = but * vacille; });
      L[FANAL].set(bateau.position.x - 0.9, 2.7 + bateau.position.y, -2.4, 0.85);
      fond.suit(etat.oeil);
      gens.forEach((h, i) => { if (!h) return; h.pose(calm ? 0 : dt); h.regarde(etat.stage === "rive" && etat.lens.r > 0.4 && i === choisi ? etat.oeil : a.set(-90, 1.4, -26 + i * 6), calm ? 1 : dt); });
      vu = etat.lens.r;
      // Une lampe douce devant la personne choisie, pour lire son visage.
      lumieres.pop.position.set(pres - VUE[0] * 2.4 + RANG[0] * 1.5, 2.7, presZ - VUE[1] * 2.4 + RANG[1] * 1.5); lumieres.pop.userData.base = 15 * ease(vu);
    },
    cadre(dt) {
      const haut = etat.tall, r = ease(vu), k = ease(clamp(u / 0.42, 0, 1)), grue = ease(clamp((u - 0.3) / 0.45, 0, 1)), g = GENS[choisi], vite = calm ? 1 : 1 - Math.exp(-4 * dt);
      pres += (g.x - pres) * vite; presZ += (g.z - presZ) * vite;
      // Au ras de l'eau derriere le bateau, puis la camera monte : on voit les rues se rallumer jusqu'en haut.
      oeil.set(mix(-206, -116, k) + grue * 92, mix(2.2, 3.2, k) + grue * 27, mix(-9, -20, k) + grue * 2); cible.set(mix(-110, -20, k) + grue * 112, mix(5.5, 6, k) - grue * 9, mix(4.5, 7, k) + grue * 4);
      if (haut) oeil.x -= 16 * (1 - grue), oeil.y += 3;
      const d = haut ? 5.6 : 4.4;
      a.set(pres - d * VUE[0], 1.66, presZ - d * VUE[1]); b.set(pres, haut ? 1.12 : 1.28, presZ);
      etat.oeil.lerpVectors(oeil, a, r); etat.cible.lerpVectors(cible, b, r);
      etat.oeil.x += (etat.stage === "rive" ? kit.souris.x : 0) * (calm ? 0 : mix(1.4, 0.18, r));
      lumieres.key.target.position.set(etat.lens.x, 0, 0);
    },
    // On peut aussi cliquer sur quelqu'un.
    survol: () => vu > 0.6 && !!touche(),
    clic() { const i = vu > 0.6 ? touche() : 0; if (i) dispatchEvent(new CustomEvent("habitant-touche", { detail: i - 1 })); }
  };
  function touche() { const ray = kit.vise().ray; let mieux = 0, loin = 99; gens.forEach((h, i) => { a.copy(h.root.position).setY(1); const d = ray.distanceToPoint(a), l = a.distanceTo(ray.origin); if (d < 0.6 && l < loin) { mieux = i + 1; loin = l; } }); return mieux; }
}
