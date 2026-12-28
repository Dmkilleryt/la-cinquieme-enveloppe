// La Banque Meridian : le lien entre le defilement de la page et le film du vol (banque-film.js).
import { film } from "./banque-film.js";

export async function plateau(kit) {
  const { calm, etat, near, partage } = kit;
  while (!partage.enveloppe) await kit.attends(60); // les enveloppes sont fabriquees par la route
  const banque = await film(kit);
  let u = 0;
  const gaston = kit.patron().then(p => { banque.invite(p); kit.eveille(); }).catch(e => console.warn("Gaston n'est pas venu.", e));
  return {
    root: banque.root, env: banque.reflets.hall,
    look: { hemi: [0xffefd2, 0x33291c, 0.5], key: [0xffe2b4, 2.1, [-4.5, 10, 9]], env: 0.85, fog: [0x1d150c, 22, 95], pop: 0, at: [0, 3, 1.4], bg: 0x1d150c, eclat: [0.5, 0.82, 0.3], creux: 0.55 },
    shots: { banque: { a: 0, r: 16, h: 3.1, y: 3.1, z: 0, sx: 0.16, sy: 0, fov: 34 } },
    pret: () => gaston,
    entre: () => { u = window.banque.lis(); },
    avance(dt) {
      u = kit.fige.coffre ?? near(u, window.banque.lis(), calm ? 60 : 6, dt);
      window.banque.montre(u);
      return banque.drive(dt, etat.clock, u, etat.tall, etat.aspect);
    },
    banque
  };
}
