// Le casino de Gaston, raccorde a la page : son humeur s'affiche dans le texte, sa chaise se touche. Tout le jeu est dans casino.js.
import { casino } from "./casino.js";
import { gaston } from "./gaston.js";

export async function plateau(kit) {
  const { part, paint, ease, rnd, calm, boom, etat } = kit;
  const annonce = detail => document.dispatchEvent(new CustomEvent("gaston-etat", { detail }));
  const patron = await kit.patron(); await kit.souffle();
  const lui = gaston(patron, { paint }); await kit.souffle();
  const salon = await casino({ souffle: kit.souffle, part, paint, ease, rnd, calm, boom, lui, annonce, leger: kit.leger, fige: kit.fige });
  const habitues = calm && kit.leger ? Promise.resolve() : salon.invite(kit).then(() => { if (calm) salon.decor.avance(0.05); kit.eveille(); }).catch(() => {}); // sans eux, la salle marche pareil
  return {
    root: salon.root,
    look: { hemi: [0xffd7a6, 0x3a140e, 0.62], key: [0xffe2bd, 1.15, [-1.6, 4.4, 5]], env: 0.45, fog: [0x140a08, 9, 24], bg: 0x140a08, eclat: [0.55, 0.8, 0.28], creux: 0.55, creuxRayon: 0.22, creuxLoin: 16, ton: { contraste: 1.08, couleur: 1.05, ombres: [0.004, 0.002, 0.002], clairs: [0.012, 0.006, -0.008] }, ombre: false }, // la lampe de la table fait les ombres
    shots: { gaston: { a: -0.244, r: 4.1, h: 1.95, y: 1.42, z: 0.1, sx: -0.25, sy: 0.05 } },
    avance: dt => salon.drive(dt, etat.tall, etat.aspect),
    pret: () => habitues,
    survol: () => salon.visee(kit.vise().ray),
    clic: () => { if (salon.visee(kit.vise().ray)) document.dispatchEvent(new CustomEvent("chaise-touchee")); },
    salon
  };
}
