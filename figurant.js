// Les figurants : CaseOh au motel, Frankie et Sacha au casino. Meme corps que Gaston, avec un petit metteur en scene a chacun.
import * as THREE from "three";
import { patron, corps } from "./perso-corps.js";

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, doux = k => k * k * k * (10 + k * (6 * k - 15));
const patrons = new Map();

// Rend { root, lui, place, va, anime, joue, regarde, geste, avance }. Le corps vit dans root : on peut poser, tourner et grandir root sans rien casser.
export async function figurant(kit, nom, { habille } = {}) {
  if (!patrons.has(nom)) patrons.set(nom, kit.modele(nom).then(g => patron(g.scene)).catch(e => { patrons.delete(nom); throw e; }));
  const lui = corps(await patrons.get(nom), { habille }), { ca, pieds, G, D, buste, regard, oeil, etat } = lui, root = new THREE.Group();
  root.add(lui.corps);
  let T = 0, fils = [], repos = null;
  const place = (x, z, cap) => { Object.assign(ca, { x, z, cap, hx: 0, hz: 0, hy: lui.DEBOUT, y: lui.DEBOUT }); for (const f of pieds) Object.assign(f, { x: x + Math.cos(cap) * f.s * 0.105, z: z - Math.sin(cap) * f.s * 0.105, cap: cap + f.s * 0.16, haut: 0, bas: 0 }); };
  const joue = g => { const f = { g, a: T, fini: false }; fils.push(f); return f; };
  function* anime(duree, f) { const t0 = T; while (T < t0 + duree) { f((T - t0) / duree); yield; } f(1); }
  function* va(m, x, y, z, duree = 0.5, arc = 0.04, rou = m.rou) {
    if (m.vw > 0.01) m.p.copy(m.poing);
    m.w = m.vw = 0;
    const n = ++m.n, a = m.p.clone(), b = new THREE.Vector3(x, y, z), r0 = m.rou;
    yield* anime(duree, k => { if (n !== m.n) return; const e = doux(k); m.p.lerpVectors(a, b, e); m.p.y += Math.sin(PI * e) * arc; m.rou = mix(r0, rou, e); });
  }
  const lache = m => { m.n++; m.w = 1; lui.main(m.nom, "repos"); };
  // Un point du monde, ramene chez lui.
  const regarde = p => { root.updateWorldMatrix(true, false); root.worldToLocal(regard.copy(p)); oeil.copy(regard); };
  // Un point devant lui : dehors, haut, avant.
  const devant = (m, dehors, haut, avant) => { const c = Math.cos(ca.cap), s = Math.sin(ca.cap), x = m.s * dehors; return [ca.x + c * x + s * avant, haut, ca.z - s * x + c * avant]; };
  const h = lui.O[2].y; // la hauteur du cou : les gestes s'ajustent a chacun
  const GESTES = {
    *salut() {
      lui.expression("fier"); lui.main("D", "ouverte"); etat.parle = 1.6;
      yield* va(D, ...devant(D, 0.4, h + 0.2, 0.2), 0.5, 0.05, 2.9);
      for (let i = 0; i < 6; i++) yield* va(D, ...devant(D, i % 2 ? 0.34 : 0.47, h + 0.21, 0.2), 0.17, 0, 2.9);
      lui.main("D", "pouce"); yield* va(D, ...devant(D, 0.3, h - 0.1, 0.34), 0.35, 0.02, 0.6); yield 0.9;
      lache(D); yield 1.2; lui.expression("neutre");
    },
    *hausse() { lui.main("GD", "ouverte"); G.ep = D.ep = 0.045; for (const m of [G, D]) joue(va(m, ...devant(m, 0.4, h - 0.34, 0.24), 0.36, 0.04, 2.5)); yield 1.1; G.ep = D.ep = 0; lache(G); lache(D); },
    *rit() { lui.expression("fier"); etat.parle = 1.4; for (let i = 0; i < 6; i++) { buste.p = i % 2 ? 0.12 : -0.02; yield 0.13; } buste.p = 0.05; yield 0.7; lui.expression("neutre"); }
  };
  const f = {
    root, lui, place, va, anime, joue, regarde, devant, lache, h,
    geste: nom => GESTES[nom] && joue(GESTES[nom]()),
    calme: () => { fils = []; },
    avance(dt, net) {
      T += dt;
      for (const q of [...fils]) while (T >= q.a && !q.fini) { const r = q.g.next(); if (r.done) q.fini = true; else if (r.value > 0) q.a += r.value; else { q.a = T; break; } }
      fils = fils.filter(q => !q.fini);
      etat.parle = Math.max(0, etat.parle - dt);
      lui.squelette(dt, net);
    }
  };
  place(0, 0, 0); regard.set(0, h + 0.1, 3); oeil.copy(regard);
  for (let k = 0; k < 4; k++) lui.squelette(0.05, true);
  return f;
}
export { clamp };
