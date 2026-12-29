// Les gens de L'Autre-Rive : les modeles du mod, quinze os. On vise les os par directions ; ils respirent, regardent et parlent avec les mains.
import * as THREE from "three";
import { ouvre } from "./cite.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const BRAS = [[3, 4, 5, 1], [9, 10, 11, -1]]; // epaule, coude, main, cote

// Chaque attitude : ou va le haut du bras, puis l'avant-bras. x vers le dehors du corps, z vers l'avant.
const ATTITUDES = {
  repos: [[0.2, -1, 0.02], [0.1, -1, 0.22]],
  hanches: [[0.72, -0.8, -0.2], [-0.72, -0.62, 0.34]],
  jointes: [[0.22, -1, 0.16], [-0.62, -0.42, 0.72]],
  parle: [[0.3, -0.95, 0.22], [0.42, 0.22, 0.9]],
  salue: [[0.72, -0.35, 0.28], [0.34, 1, 0.24]]
};

export async function habitant(kit, nom, { calme: attitude = "repos", droite = attitude } = {}) {
  const [f, map] = await Promise.all([ouvre(`modeles/gens/${nom}.perso`), new THREE.TextureLoader().loadAsync(`modeles/gens/${nom}.webp`)]), { tete, prend } = f, n = tete.points;
  const p = prend(Int16Array, n * 3), index = prend(Uint16Array, tete.indices), uv = prend(Uint16Array, n * 2), nor = prend(Int8Array, n * 3), os2 = prend(Uint8Array, n * 2), poids = prend(Uint8Array, n);
  const place = new Float32Array(n * 3), skin = new Uint8Array(n * 4), w = new Float32Array(n * 4);
  for (let i = 0; i < n * 3; i++) place[i] = p[i] / 16000;
  for (let i = 0; i < n; i++) { skin[i * 4] = os2[i * 2]; skin[i * 4 + 1] = os2[i * 2 + 1]; w[i * 4 + 1] = poids[i] / 255; w[i * 4] = 1 - w[i * 4 + 1]; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(place, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(nor), 3, true)); geo.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(uv), 2, true));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(skin, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(w, 4)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const corps = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.82 })), ou = tete.os.map(o => V(o[1], o[2], o[3])), os = tete.os.map(() => new THREE.Bone());
  tete.os.forEach(([parent], i) => { os[i].position.copy(ou[i]); if (parent < 0) corps.add(os[i]); else { os[i].position.sub(ou[parent]); os[parent].add(os[i]); } });
  corps.updateMatrixWorld(true); corps.bind(new THREE.Skeleton(os));
  corps.castShadow = corps.receiveShadow = true; corps.frustumCulled = false;
  const root = new THREE.Group(); root.add(corps);

  // Les bras vont vers une direction, peu importe la pose de depart du modele.
  const but = V(), q = Q(), qh = Q(), qb = Q(), repos = BRAS.map(([a, b, c]) => [ou[b].clone().sub(ou[a]).normalize(), ou[c].clone().sub(ou[b]).normalize()]);
  const va = BRAS.map(() => [V(0, -1, 0), V(0, -1, 0)]), phase = nom.length * 1.7;
  let geste = 9, regard = 0, haut = 0, clock = phase * 3, neuf = true;
  const pose = (dt) => {
    clock += dt; geste += dt;
    const souffle = Math.sin(clock * 1.7), lent = Math.sin(clock * 0.43 + phase), k = neuf ? 1 : 1 - Math.exp(-7 * dt), parle = geste < 2.6;
    os[1].rotation.set(0.012 + souffle * 0.012, lent * 0.05, Math.sin(clock * 0.6 + phase) * 0.014);
    os[0].rotation.y = -lent * 0.02;
    os[2].rotation.set(haut + souffle * 0.006 + (parle ? Math.sin(clock * 6) * 0.035 : 0), regard - lent * 0.05, Math.sin(clock * 0.5) * 0.02);
    BRAS.forEach(([a, b, c, cote], i) => {
      const nomPose = i && parle ? (geste < 1.4 ? "salue" : "parle") : i ? droite : attitude;
      for (const j of [0, 1]) { const d = ATTITUDES[nomPose][j]; but.set(d[0] * cote, d[1] + (parle && i && j ? Math.sin(clock * 7) * 0.12 : souffle * 0.012), d[2]).normalize(); va[i][j].lerp(but, k).normalize(); }
      qb.copy(os[1].quaternion).premultiply(os[0].quaternion);
      q.setFromUnitVectors(repos[i][0], va[i][0]); os[a].quaternion.copy(q);
      qh.setFromUnitVectors(repos[i][1], va[i][1]); os[b].quaternion.copy(q).invert().multiply(qh);
    });
    neuf = false;
  };
  return { root, corps, os, pose, parle: () => { geste = 0; }, regarde(vers, dt) {
    // La tete suit, sans jamais se devisser.
    const a = Math.atan2(vers.x - root.position.x, vers.z - root.position.z) - root.rotation.y, t = Math.atan2(Math.sin(a), Math.cos(a)), k = 1 - Math.exp(-3 * dt);
    regard += (Math.max(-0.75, Math.min(0.75, t)) * (Math.abs(t) < 1.9 ? 0.85 : 0) - regard) * k;
    haut += (Math.max(-0.3, Math.min(0.3, -(vers.y - root.position.y - 1.6) / Math.max(1.5, Math.hypot(vers.x - root.position.x, vers.z - root.position.z)))) * 0.6 - haut) * k;
  } };
}
