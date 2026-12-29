// Le tour des six villes, vues du large. Changer de ville : l'une s'enfonce dans l'eau, l'autre en sort avec son propre ciel.
import * as THREE from "three";
import { cite, feux, ampoules, ciel } from "./cite.js";

// a, h, r : d'ou on regarde ; c : ce qu'on regarde. Le reste est le temps qu'il y fait.
const VILLES = {
  autrerive: { a: -0.42, h: 66, r: 186, c: [128, 2, 2], dalles: 1, ciel: { haut: 0x071a1c, bas: 0x24483f, lueur: 0xd98a3c, soleil: [0.9, 0.03, -1] }, soleil: [0xa9cfe0, 1.35, [-90, 90, 70]], air: [0x86b9b0, 0x10201c, 0.7], lampe: 0xffb45c, feu: 1.7, fog: [120, 640] },
  alma: { a: -0.6, h: 58, r: 168, c: [4, 2, -4], ciel: { haut: 0x2d5f7d, bas: 0xf0b47a, lueur: 0xffa04a, soleil: [-0.9, 0.12, -0.8], eau: 0x0e4a55, etoiles: 0, disque: 1.6 }, soleil: [0xffcf94, 3.1, [-90, 60, -40]], air: [0xffe0bc, 0x4a5a48, 1.15], lampe: 0xffb45c, feu: 0.45, fog: [150, 700] },
  nordhavn: { a: -0.55, h: 56, r: 188, c: [2, 3, 0], ciel: { haut: 0x050f22, bas: 0x274a63, lueur: 0x5f9fb8, soleil: [0.6, 0.03, -1], eau: 0x071c2b, aurore: 1 }, soleil: [0xb8d8ff, 1.3, [70, 80, 80]], air: [0x9cc4e4, 0x1c2a38, 0.75], lampe: 0xffb868, feu: 1, fog: [130, 620], neige: 1 },
  marsa: { a: -0.75, h: 60, r: 160, c: [0, 5, 0], ciel: { haut: 0x2f86ab, bas: 0xc9dcd2, lueur: 0xfff0c8, soleil: [-0.7, 0.5, 0.4], eau: 0x0d6470, etoiles: 0 }, soleil: [0xfff1d2, 3.5, [-70, 100, 70]], air: [0xfff2dc, 0x7a6a50, 1.2], lampe: 0xffc070, feu: 0.1, jour: 1, fog: [170, 760] },
  jade: { a: -0.7, h: 50, r: 158, c: [2, 13, 0], ciel: { haut: 0x090d1f, bas: 0x2a3550, lueur: 0xd85a7a, soleil: [0.8, 0.02, -0.7], eau: 0x08141f, etoiles: 0.25 }, soleil: [0x9fb4e8, 0.9, [60, 100, 80]], air: [0x8a9fd0, 0x2a1c30, 0.6], lampe: 0xff9a78, feu: 1.1, dalles: 0.6, fog: [110, 560] },
  argent: { a: -0.6, h: 58, r: 186, c: [0, 8, 0], ciel: { haut: 0x3c7197, bas: 0xbdd0d6, lueur: 0xfff0d8, soleil: [-0.6, 0.3, -0.9], eau: 0x1b4a58, etoiles: 0 }, soleil: [0xfff3e2, 2.7, [-80, 90, 30]], air: [0xe9f2f4, 0x5e6a62, 1.1], lampe: 0xffc98a, feu: 0.12, jour: 1, fog: [150, 680], neige: 0.5 }
};

export async function plateau(kit) {
  const { calm, etat, ease, mix, clamp, lumieres, scene } = kit, root = new THREE.Group(), feu = feux(), fond = ciel(kit, feu), halos = ampoules(kit, feu);
  const look = { hemi: [0xffffff, 0x223322, 1], key: [0xffffff, 2, [-90, 80, 60]], env: 0.2, fog: [0x24483f, 120, 640], bg: 0x0b2023, pop: 0, at: [0, -50, 0], expo: 1,
    cadreOmbre: { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 420 }, eclat: [0.55, 0.78, 0.36], creux: 0, ton: { contraste: 1.08, couleur: 1.1, ombres: [0, 0.004, 0.008], clairs: [0.012, 0.004, -0.008] }, syHaut: -0.2 };
  fond.mer.position.y = -3.4;
  root.add(fond.dome, fond.mer, halos);

  const la = new Map();
  const cherche = nom => { if (!la.has(nom)) la.set(nom, cite(nom, feu).then(v => { v.ville.visible = false; root.add(v.ville); v.lampes.length = Math.min(v.lampes.length, 32); return v; }).catch(e => { la.delete(nom); throw e; })); return la.get(nom); };
  let nom = kit.partage.ville ?? "alma", ici = await cherche(nom), monte = 1, voulue = nom, tour = 0, cadre = { ...VILLES[nom], c: [...VILLES[nom].c] };
  const teinte = new THREE.Color(), flocons = neige(kit); root.add(flocons.objet);

  const pose = k => {
    const q = VILLES[nom], { hemi, key } = lumieres;
    fond.vers(q.ciel, k);
    hemi.color.lerp(teinte.set(q.air[0]), k); hemi.groundColor.lerp(teinte.set(q.air[1]), k); hemi.intensity += (q.air[2] - hemi.intensity) * k;
    key.color.lerp(teinte.set(q.soleil[0]), k); key.intensity += (q.soleil[1] - key.intensity) * k; key.position.lerp(but.set(...q.soleil[2]), k); look.key[2][0] = key.position.x;
    feu.teinte.value.lerp(teinte.set(q.lampe), k); feu.force.value += (q.feu - feu.force.value) * k;
    if (scene.fog) { scene.fog.color.lerp(teinte.set(q.ciel.bas), k); scene.fog.near += (q.fog[0] - scene.fog.near) * k; scene.fog.far += (q.fog[1] - scene.fog.far) * k; }
    feu.dalles.value += ((q.dalles ?? 0) - feu.dalles.value) * k; feu.front.value = q.jour ? -1e4 : 1e4;
    flocons.force(q.neige ?? 0, k);
    for (const n of ["a", "h", "r"]) cadre[n] += (q[n] - cadre[n]) * k;
    q.c.forEach((v, i) => { cadre.c[i] += (v - cadre.c[i]) * k; });
  }, but = new THREE.Vector3();
  const montre = v => { ici.ville.visible = true; ici.ville.position.y = v; ici.lampes.forEach((p, i) => feu.lampes.value[i].set(p[0], p[1] + v, p[2], v < -1 || VILLES[nom].jour ? 0 : 1)); for (let i = ici.lampes.length; i < 32; i++) feu.lampes.value[i].w = 0; };
  const change = () => { const n = voulue; cherche(n).then(v => { if (n !== voulue) return; ici.ville.visible = false; ici = v; nom = n; monte = calm ? 1 : 0; if (calm) pose(1); montre(calm ? 0 : -58); kit.eveille(); }).catch(() => { voulue = nom; }); };
  addEventListener("ville", e => { if (e.detail === voulue) return; voulue = e.detail; if (calm || etat.stage !== "villes") change(); kit.eveille(); });
  montre(0);

  return { root, look, shots: { villes: { x: 0, r: 1, sx: 0.15, sy: 0.02, fov: 36 } },
    entre: () => pose(1),
    // Les autres villes arrivent apres coup, une a la fois. Un petit appareil attend qu'on les demande.
    async pret() { if (!calm && !kit.leger) setTimeout(async () => { for (const n of Object.keys(VILLES)) await cherche(n).catch(() => {}); }, 1500); },
    avance(dt) {
      feu.onde.value = etat.clock;
      if (voulue !== nom && !calm) { monte -= dt * 2.2; if (monte <= 0) { monte = 0; montre(-58); if (!attend) { attend = true; change(); setTimeout(() => { attend = false; }, 400); } } else montre(-58 * ease(1 - monte)); }
      else if (monte < 1) { monte = Math.min(1, monte + dt * 0.95); montre(-58 * (1 - monte) ** 3); }
      pose(calm ? 1 : 1 - Math.exp(-2.6 * dt));
      tour = calm ? 0 : Math.sin(etat.clock * 0.07) * 0.34;
      flocons.avance(dt, etat); fond.suit(etat.oeil);
    },
    cadre() {
      const a = cadre.a + tour + (calm ? 0 : kit.souris.x * 0.06), r = cadre.r * (etat.tall ? 1.5 : clamp(1.75 / etat.aspect, 1, 1.3));
      etat.cible.set(...cadre.c); etat.oeil.set(cadre.c[0] + Math.sin(a) * r, cadre.h * (etat.tall ? 1.35 : 1), cadre.c[2] + Math.cos(a) * r);
      lumieres.key.target.position.set(0, 0, 0);
    }
  };
}
let attend = false;

// La neige de Nordhavn et de Val-Argent : des points qui retombent en boucle autour de la camera.
function neige(kit) {
  const n = kit.leger ? 260 : 700, p = new Float32Array(n * 3).map((_, i) => (Math.random() - 0.5) * (i % 3 === 1 ? 60 : 120)), geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.32, transparent: true, opacity: 0, depthWrite: false, fog: false }), objet = new THREE.Points(geo, mat), vers = new THREE.Vector3();
  objet.frustumCulled = false; objet.visible = false;
  return { objet, force(f, k) { mat.opacity += (f * 0.75 - mat.opacity) * k; objet.visible = mat.opacity > 0.02; },
    avance(dt, etat) {
      if (!objet.visible) return;
      vers.copy(etat.cible).sub(etat.oeil).setLength(58); objet.position.copy(etat.oeil).add(vers);
      for (let i = 0; i < n; i++) { p[i * 3 + 1] -= dt * (3 + i % 5); p[i * 3] += Math.sin(etat.clock * 0.8 + i) * dt * 1.4; if (p[i * 3 + 1] < -30) p[i * 3 + 1] += 60; }
      geo.attributes.position.needsUpdate = true;
    } };
}
