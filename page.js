// La page d'accueil sans la 3D : navigation, étapes, captures, larmes, et les messages échangés avec le décor.
{
const html = document.documentElement, body = document.body;
const calme = () => html.classList.contains("calme"), plat = () => html.classList.contains("sans3d"); // la 3D peut tomber en route
const $ = s => document.querySelector(s), tous = (s, r = document) => [...r.querySelectorAll(s)];
const tell = (n, d) => dispatchEvent(new CustomEvent(n, { detail: d }));
const lit = c => { try { return localStorage.getItem(c); } catch { return null; } };
const garde = (c, v) => { try { localStorage.setItem(c, v); } catch {} };
const clicSimple = e => e.button === 0 && !e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.defaultPrevented;

// ---- Aller à une section ----

const sections = tous("section[id]");
const auMilieu = () => sections.find(s => { const b = s.getBoundingClientRect(); return b.top <= innerHeight / 2 && b.bottom > innerHeight / 2; });
// On arrive au milieu de la section, là où la caméra est posée. Une section plus haute que l'écran s'ouvre par le début.
const vers = id => {
  const s = document.getElementById(id), mot = s.querySelector(".mot"), h = s.offsetHeight, court = mot && !plat() && h < innerHeight * 2.4 && mot.offsetHeight <= innerHeight + 2;
  scrollTo({ top: scrollY + s.getBoundingClientRect().top + (court ? (h - innerHeight) / 2 : 0), behavior: calme() ? "instant" : "smooth" });
};
const titre = s => { const t = s?.querySelector("h1,h2"); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } };
// Un lien ou un bouton : la page défile, l'adresse suit, et le clavier repart du titre de l'arrivée.
const va = id => { if (location.hash !== "#" + id) history.pushState(null, "", "#" + id); vers(id); titre(document.getElementById(id)); };
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || !clicSimple(e) || !document.getElementById(a.hash.slice(1))) return;
  e.preventDefault();
  if (a.dataset.suite) noter(pas.indexOf(a.dataset.suite) - 1, true);
  carnet(false);
  va(a.hash.slice(1));
});
// Précédent et suivant du navigateur : il remet la page à sa place, on y ramène le clavier.
addEventListener("popstate", () => setTimeout(() => { const s = auMilieu(); if (s && !s.contains(document.activeElement)) titre(s); }, 80));
// Au clavier, un bouton n'est jamais caché sous une barre ni dans un lieu qui n'est pas encore ouvert.
document.addEventListener("focusin", ({ target: b }) => {
  if (!b.matches("main :is(a,button)") || !b.matches(":focus-visible")) return;
  requestAnimationFrame(() => {
    if (document.activeElement !== b) return;
    const s = b.closest("section"), r = b.getBoundingClientRect(), bas = innerHeight - (body.dataset.pas ? $("#etapes").offsetHeight + 16 : 0);
    if (s !== auMilieu() && s.id !== "banque") vers(s.id);
    else if (r.top < $("#haut").offsetHeight || r.bottom > bas) b.scrollIntoView({ block: "center", behavior: "instant" });
  });
});
// Un texte plus haut que l'écran (petit téléphone, zoom) défile jusqu'au bout avant de rester posé.
const mesure = new ResizeObserver(l => { for (const e of l) e.target.style.setProperty("--haut", Math.min(0, innerHeight - e.target.offsetHeight) + "px"); });
tous(".mot").forEach(m => mesure.observe(m));
addEventListener("resize", () => tous(".mot").forEach(m => m.style.setProperty("--haut", Math.min(0, innerHeight - m.offsetHeight) + "px")));

// ---- Où on est : la barre du haut, les larmes et les étapes ----

const pas = ["installer", "pas2", "pas3", "pas4"], lieux = ["accueil", "josephine", "banque", "garage", "gaston", "captures", "installer"];
const liens = tous('.liens a[href^="#"]'), larmes = tous("#larmes ol a"), etapes = tous("#etapes a");
const marque = (a, oui) => oui ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
let ici = "", attente = 0;
const vu = new IntersectionObserver(l => {
  for (const e of l) { if (e.isIntersecting) ici = e.target.id; else if (ici === e.target.id) ici = ""; }
  const n = pas.indexOf(ici), lieu = n < 0 ? ici : "installer";
  body.dataset.ici = ici;
  if (n < 0) delete body.dataset.pas; else body.dataset.pas = n + 1;
  liens.forEach(a => marque(a, a.hash === "#" + lieu));
  etapes.forEach((a, i) => marque(a, i === n));
  larmes.forEach((a, i) => marque(a, lieux[i] === lieu));
  clearTimeout(attente);
  if (lieux.includes(lieu)) attente = setTimeout(visite, 1200, lieux.indexOf(lieu)); // passer en courant ne compte pas
}, { rootMargin: "-50% 0px -50% 0px" });
sections.forEach(s => vu.observe(s));

// ---- Les sept larmes, gardées dans ce navigateur ----

const LARMES = "c5-larmes", vues = new Set((lit(LARMES) || "").split("").map(Number).filter(n => n < 7));
const compte = () => {
  larmes.forEach((a, i) => {
    a.classList.toggle("vue-larme", vues.has(i));
    const deja = a.querySelector(".sr");
    if (vues.has(i) && !deja) { const s = document.createElement("span"); s.className = "sr"; s.textContent = ", visité"; a.append(s); } else if (!vues.has(i)) deja?.remove();
  });
  $("#carnet>span").textContent = vues.size + "/7";
  $("#pli").hidden = vues.size < 7;
};
const visite = i => {
  if (vues.has(i)) return;
  vues.add(i); garde(LARMES, [...vues].join("")); compte();
  if (vues.size === 7) annonce("Sept larmes sur sept. Quelqu’un t’a laissé une enveloppe.");
};
compte();
$("#pli").onclick = () => { carnet(false); $("#lettre").showModal(); };
$("#vider").onclick = () => { vues.clear(); garde(LARMES, ""); compte(); $("#lettre").close(); ($("#carnet").offsetParent ? $("#carnet") : larmes[0]).focus(); };
// Le menu des petits écrans. Un vieux navigateur sans popover garde un simple panneau.
const menu = $("#larmes"), bulle = "popover" in HTMLElement.prototype;
const carnet = ouvre => { if (bulle) { if (!ouvre && menu.matches(":popover-open")) menu.hidePopover(); } else menu.classList.toggle("ouvert", ouvre); };
if (!bulle) { $("#carnet").onclick = () => carnet(!menu.classList.contains("ouvert")); document.addEventListener("keydown", e => { if (e.key === "Escape") carnet(false); }); }

// ---- Télécharger ----

let minuterie = 0;
const annonce = t => { const m = $("#message"); m.textContent = t; m.classList.add("on"); clearTimeout(minuterie); minuterie = setTimeout(() => m.classList.remove("on"), 7000); };
const surPC = /Windows/.test(navigator.userAgent), AILLEURS = "C’est un fichier pour Windows. Ouvre cette page sur ton PC de jeu.";
for (const b of tous("[data-coop]")) b.addEventListener("click", e => { if (!clicSimple(e)) return; tell("feu"); annonce(surPC ? "Le téléchargement part. Installez la même bêta et gardez une copie de vos parties." : AILLEURS); });
for (const b of tous("[data-mod]")) b.addEventListener("click", e => {
  if (!clicSimple(e)) return;
  tell("feu");
  annonce(surPC ? "Le téléchargement part. Ouvre ensuite le fichier et suis les quatre étapes." : AILLEURS);
  if (surPC && !b.closest(".pas")) setTimeout(va, 1600, "installer");
});
if (!surPC && navigator.share) { $("#partager").hidden = false; $("#partager").onclick = () => navigator.share({ title: "La cinquième enveloppe", url: location.origin + location.pathname }).catch(() => {}); }
// Le bouton du haut s'efface quand les vrais boutons sont à l'écran.
const boutons = new Set(), guet = new IntersectionObserver(l => {
  for (const e of l) e.isIntersecting ? boutons.add(e.target) : boutons.delete(e.target);
  html.classList.toggle("fichier-vu", boutons.size > 0);
}, { threshold: 0.9 });
tous(".fichiers .btn").forEach(p => guet.observe(p));

// ---- Les quatre étapes, partagées avec le guide ----

const cle = i => "ce-091-pas-" + (i + 1);
const coche = (i, fait) => {
  const a = etapes[i];
  a.classList.toggle("fait", fait);
  a.setAttribute("aria-label", a.getAttribute("aria-label").replace(/ · terminée$/, "") + (fait ? " · terminée" : ""));
  a.querySelector("b").textContent = fait ? "✓" : String(i + 1);
  if (i === 3) { $("#terminer").setAttribute("aria-pressed", String(fait)); $("#terminer").textContent = fait ? "✓ CaseOh rejoint" : "J’ai rejoint CaseOh"; }
};
// Le guide peut changer les étapes dans un autre onglet, même après un retour arrière.
const actualiserReprise = () => {
  const n = etapes.findIndex(a => !a.classList.contains("fait")), r = $("#reprise");
  r.hidden = n <= 0;
  if (n > 0) {
    r.querySelector("span").textContent = n + 1;
    r.querySelector("a").hash = pas[n];
  }
};
const noter = (i, fait) => {
  coche(i, fait);
  garde(cle(i), fait ? "1" : "0");
  actualiserReprise();
};
const lireEtapes = () => {
  etapes.forEach((_, i) => coche(i, lit(cle(i)) === "1"));
  actualiserReprise();
};
lireEtapes();
addEventListener("storage", e => { if (!e.key || e.key.startsWith("ce-091")) lireEtapes(); });
addEventListener("pageshow", lireEtapes);
$("#terminer").onclick = () => noter(3, !etapes[3].classList.contains("fait"));

// ---- Le chargement : le vrai avancement vient du décor ----

const sceau = $("#sceau");
const range = () => html.classList.remove("charge");
sceau.classList.add("attend"); // sans nouvelles du décor, le sceau respire
document.addEventListener("chargement", ({ detail: { part, fini } }) => {
  sceau.classList.remove("attend");
  sceau.style.setProperty("--part", part);
  sceau.setAttribute("aria-valuenow", Math.round(part * 100));
  if (!fini) return;
  sceau.classList.add("fini");
  setTimeout(range, calme() ? 0 : 420);
});
new MutationObserver((_, o) => { if (html.classList.contains("pret") || plat()) { o.disconnect(); setTimeout(range, plat() ? 0 : 900); } }).observe(html, { attributeFilter: ["class"] });

// ---- Animations, son, tir ----

if (calme()) { $("#figer").dataset.anime = "1"; $("#figer").textContent = "Activer les animations"; }
for (const b of tous("[data-anime]")) b.onclick = () => {
  const n = b.dataset.anime;
  try { localStorage.setItem("c5-anime", n); history.replaceState(null, "", location.pathname + location.hash); location.reload(); } catch { location.search = "?anime=" + n; }
};
$("#son").onclick = e => { const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", on); tell("son", on); };
const invite = matchMedia("(pointer: coarse)").matches ? "Touche une enveloppe pour tirer" : "Clique sur une enveloppe pour tirer";
$("#compte").textContent = invite;
document.addEventListener("enveloppe", e => { $("#compte").textContent = e.detail === 0 ? invite : e.detail === 5 ? "La cinquième enveloppe est à toi" : `${e.detail} sur 5`; [...$("#touches").children].forEach((p, i) => p.classList.toggle("eu", i < e.detail)); });

// ---- Le garage ----

const autos = [["Porsche 911 GT3 RS", "GT3 RS", "Débloquée à la mission 13. Sacha la livre sur le parvis.", 1650000], ["Mercedes-AMG", "AMG", "Longue, basse et pas discrète. Débloquée à la mission 13.", 1180000], ["Microcar verte", "Microcar", "Petite, verte et facile à stationner. Débloquée à la mission 12.", 37500], ["Tondeuse autoportée", "Tondeuse", "Elle ne coupe pas le gazon. Elle fait la route quand même.", 12500]];
const argent = n => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0") + "\u00a0$";
let prix = autos[0][3], defile = 0;
// Le prix roule jusqu'au nouveau montant.
const affiche = fin => {
  cancelAnimationFrame(defile);
  if (calme()) { $("#cprix").textContent = argent(prix = fin); return; }
  const de = prix, t0 = performance.now(), tour = t => {
    const k = Math.min(1, Math.max(0, (t - t0) / 550)), a = 1 - (1 - k) ** 4;
    prix = k < 1 ? Math.round((de + (fin - de) * a) / 100) * 100 : fin;
    $("#cprix").textContent = argent(prix);
    if (k < 1) defile = requestAnimationFrame(tour);
  };
  defile = requestAnimationFrame(tour);
};
autos.forEach(([nom, court, texte, cout], i) => {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = court; b.setAttribute("aria-pressed", !i);
  b.onclick = () => {
    if (b.getAttribute("aria-pressed") === "true") return;
    $("#cnom").textContent = nom; $("#ctexte").textContent = texte; affiche(cout);
    $("#cdit").textContent = `${nom}, ${argent(cout)}`;
    [...$("#choix").children].forEach(x => x.setAttribute("aria-pressed", x === b));
    tell("voiture", i);
  };
  $("#choix").append(b);
});

// ---- L'Autre-Rive : les gens du quai et le tour des villes. Les phrases et les prix viennent du mod. ----

const gens = [["Basile", "Monte. Je compte mes passagers, c’est une vieille habitude.", "Il conduit le traversier. Quand tu sonnes la cloche, il vient te chercher."], ["Lucienne", "Je ferme pas. Quelqu’un arrive toujours en retard.", "Elle tient la cantine du port. La soupe est prête à six heures."], ["Volt", "J’ai branché six lampes sur un fil fait pour deux. Ça va tenir, je l’ai flatté.", "Électricienne. Les lumières qui reviennent, c’est elle."], ["Dédé", "Un camion, ça parle. Celui-là, y se plaint. C’est le différentiel.", "Il construit les machines de tes bâtiments, avec leurs défauts."], ["Ninon", "Fermé. Pour toi, c’est entrouvert.", "Elle vend ta marchandise au marché et garde tous les reçus."]];
const villes = [["autrerive", "L’Autre-Rive", "Port en ruine qui se rallume. Les Dormants y traînent encore.", 27160000], ["alma", "Puerto Alma", "Côte chaude, plantations et maisons de couleur. Les Marées rouges tiennent la place.", 45000000], ["nordhavn", "Nordhavn", "De la neige, des nuits longues et des serres éclairées. C’est chez Les Boréaux.", 90000000], ["marsa", "El Marsa", "Ville blanche en escaliers, avec ses marchés et ses toits. Les Passeurs la connaissent mieux que toi.", 180000000], ["jade", "Port-Jade", "Des tours, des néons et des ruelles sur plusieurs étages. Le Syndicat Zéro surveille.", 350000000], ["argent", "Val-Argent", "Des montagnes, des banques et des villas trop calmes. Les Actionnaires y dorment bien.", 650000000]];
const choix = (boite, noms, premier, montre) => {
  noms.forEach((nom, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = nom; b.setAttribute("aria-pressed", i === premier);
    b.onclick = () => { [...boite.children].forEach(x => x.setAttribute("aria-pressed", x === b)); montre(i); };
    boite.append(b);
  });
};
choix($("#habitants"), gens.map(g => g[0]), 0, i => {
  const [nom, phrase, role] = gens[i];
  $("#hnom").textContent = nom; $("#hmot").textContent = `«\u202f${phrase}\u202f»`; $("#hrole").textContent = role; $("#hdit").textContent = `${nom}. ${phrase}`;
  tell("habitant", i);
});
addEventListener("habitant-touche", e => $("#habitants").children[e.detail]?.click());
choix($("#tour"), villes.map(v => v[1]), 1, i => {
  const [code, nom, texte, cout] = villes[i];
  $("#vnom").textContent = nom; $("#vtexte").textContent = texte; $("#vprix").textContent = argent(cout); $("#vdit").textContent = `${nom}, ${argent(cout)}`;
  if (plat()) $("#villes").style.setProperty("--fond", `url(img/ville-${code}.jpg)`);
  tell("ville", code);
});

// ---- Gaston ----

const mots = ["T’es dans ma lumière.", "Trois mains d’affilée. Cinquante mille la main. Les égalités comptent pas.", "Une égratignure, pis tu repars à pied.", "Prends soin d’elle. Elle tire un peu à gauche. Comme ma femme.", "Je perds pas. Je surveille. C’est plus cher."];
// casino.js dit s'il est là. Tant qu'il n'a rien dit (sans 3D, par exemple), Gaston répond comme d'habitude.
const absent = ["Sa chaise répond pas. Gaston est pas là.", "Y a personne. Les machines jasent toutes seules.", "Il est pas là. Attends un peu, il finit toujours par revenir perdre."];
const bob = ["Moi, c’est pas Gaston. C’est écrit dans mon dos.", "Gaston ? Connais pas. Bel homme, par exemple.", "C’est du linge sale. Touche pas.", "Quel coffre ?"];
const chaiseVide = ["La chaise a bougé. Il va le savoir.", "Elle craque. Lui aussi, il va craquer.", "Trois fois. Là, t’as fait exprès."];
const chaisePrise = ["Hé. C’est MA chaise.", "Touche encore, pour voir.", "Tu veux t’asseoir ? Gagne-la.", "J’ai percé un coffre pour m’asseoir ici."], chaiseBob = ["Hé. C’est la chaise à… à Gaston. Un ami.", "Touche pas. Gaston aimerait pas ça, qu’on m’a dit.", "J’ai une drill, tu sais."];
let mot = 0, vain = 0, gaston = null, essais = 0, colere = 0;
const dit = t => { $("#replique").textContent = `«\u202f${t}\u202f»`; };
document.addEventListener("gaston-etat", e => {
  const avant = gaston;
  gaston = e.detail;
  $("#presence").textContent = gaston.texte;
  $("#presence").classList.toggle("la", gaston.la);
  if (avant && !avant.la && gaston.la) { essais = 0; dit(gaston.chaise ? "J’AI DIT : touche pas à ma chaise." : gaston.masque ? "Bonsoir. Moi, c’est Bob. Je viens pour la plomberie." : "Tasse-toi. T’es dans ma lumière."); }
  if (!gaston.la && (!avant || avant.la)) dit("Touche pas à ma chaise. Je reviens.");
});
$("#parler").onclick = () => {
  if (gaston && !gaston.la) { $("#replique").textContent = absent[vain++ % absent.length]; return; }
  const l = gaston?.masque ? bob : mots;
  dit(l[mot++ % l.length]);
  tell("gaston");
};
// Sa chaise : le bouton, ou un clic dessus dans le décor.
const touche = () => {
  if (gaston && !gaston.la) $("#replique").textContent = chaiseVide[essais++ % chaiseVide.length];
  else { const l = gaston?.masque ? chaiseBob : chaisePrise; dit(l[colere++ % l.length]); }
  tell("chaise");
};
$("#toucher").onclick = touche;
document.addEventListener("chaise-touchee", touche);

// ---- Le coffre suit le défilement : u va de 0 à 1 pendant que la section passe. banque.js lit la même valeur ----

const salle = $("#banque"), actes = tous(".acte", salle), lignes = tous(".butin div", salle), traits = tous("#jauge i"), forage = [0.2, 0.48];
const etages = [["La plaque", "Ça, c’est Gaston. Il jure que non."], ["Le mécanisme", "La mèche fume. Change-la, puis repars."], ["Les gonds", "Reste proche de la perceuse. La police arrive."]];
let vuActe = 0, vuEtage = 0, vuLignes = 0;
window.banque = {
  forage,
  lis: () => { if (calme()) return 0.87; const b = salle.getBoundingClientRect(); return Math.min(1, Math.max(0, (innerHeight / 2 - b.top) / b.height)); },
  montre(u) {
    if (calme()) return;
    const acte = u < 0.17 ? 0 : u < 0.52 ? 1 : u < 0.655 ? 1.5 : 2, part = Math.min(1, Math.max(0, (u - forage[0]) / (forage[1] - forage[0]))), etage = Math.min(2, Math.floor(part * 3)), n = lignes.filter((_, i) => u >= 0.69 + i * 0.045).length;
    if (acte !== vuActe) { vuActe = acte; actes.forEach((a, i) => { a.classList.toggle("on", i === acte); a.classList.toggle("passe", i < acte); }); if (acte !== 1) perce(false); }
    if (acte === 1) traits.forEach((t, i) => t.style.setProperty("--p", Math.min(1, Math.max(0, part * 3 - i)).toFixed(3)));
    if (etage !== vuEtage) { vuEtage = etage; $("#etape").textContent = etages[etage][0]; $("#alerte").textContent = etages[etage][1]; $("#jauge").setAttribute("aria-label", `Étape ${etage + 1} sur 3`); }
    if (n !== vuLignes) { vuLignes = n; lignes.forEach((l, i) => l.classList.toggle("on", i < n)); }
  }
};
// Sans le décor 3D, le texte suit quand même.
addEventListener("scroll", () => { if (!html.classList.contains("pret")) window.banque.montre(window.banque.lis()); }, { passive: true });

// Percer : tant qu'on tient le bouton, le décor perce et fait avancer la page. S'il ne répond pas, la page avance seule.
const percer = $("#percer"), outil = $("#outil");
let tenu = false, repond = false, chauffe = false, film = 0;
const perce = oui => {
  if (oui === tenu) return;
  tenu = oui; percer.classList.toggle("tenu", oui); tell("perce", oui);
  cancelAnimationFrame(film);
  if (!oui || repond) return;
  let avant = performance.now(); const debut = avant;
  film = requestAnimationFrame(function avance(t) {
    if (repond || !tenu) return;
    if (t - debut > 400) scrollBy({ top: Math.min(50, t - avant) * salle.offsetHeight / 30000, behavior: "instant" });
    avant = t; film = requestAnimationFrame(avance);
  });
};
percer.addEventListener("pointerdown", e => { if (e.button) return; percer.setPointerCapture(e.pointerId); perce(true); });
for (const n of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) percer.addEventListener(n, () => perce(false));
percer.addEventListener("contextmenu", e => e.preventDefault());
percer.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) perce(true); } });
percer.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); perce(false); } });
addEventListener("blur", () => perce(false));
document.addEventListener("visibilitychange", () => { if (document.hidden) perce(false); });
document.addEventListener("forage", ({ detail: d }) => {
  repond = true;
  outil.style.setProperty("--chaud", d.chaleur);
  outil.classList.toggle("fait", !!d.fait);
  if (d.surchauffe === chauffe) return;
  chauffe = d.surchauffe; outil.classList.toggle("brule", chauffe);
  $("#alerte").textContent = chauffe ? "Ça sent le toast. Lâche un peu, Gaston souffle dessus." : etages[vuEtage][1];
  if (chauffe && !$("#surchauffe").textContent) $("#surchauffe").textContent = "La mèche surchauffe. Relâche le bouton un moment.";
});
$("#descendre").onclick = () => {
  scrollTo({ top: salle.offsetTop + salle.offsetHeight * 0.215 - innerHeight / 2, behavior: "smooth" });
  setTimeout(() => { if (vuActe === 1) percer.focus({ preventScroll: true }); }, 1100);
};

// ---- Les captures ----

const grande = $("#grande"), agrandir = $("#agrandir"), photo = agrandir.querySelector("img"), vignettes = tous("#vignettes a"), loupe = $("#visionneuse"), toile = loupe.querySelector("img");
let ouverte = 0;
const charge = n => { const i = new Image(); i.src = vignettes[(n + vignettes.length) % vignettes.length].href; return i; };
const expose = n => {
  ouverte = (n + vignettes.length) % vignettes.length;
  const v = vignettes[ouverte], nom = v.firstElementChild.alt, rang = `Pièce ${ouverte + 1} sur ${vignettes.length}`, i = charge(ouverte);
  vignettes.forEach(a => marque(a, a === v));
  grande.classList.add("change"); toile.style.opacity = 0;
  i.onload = i.onerror = () => {
    if (vignettes[ouverte] !== v) return;
    photo.src = toile.src = agrandir.href = v.href; photo.alt = toile.alt = nom;
    $("#legende").textContent = $("#v-legende").textContent = nom; $("#numero").textContent = $("#v-numero").textContent = rang;
    grande.classList.remove("change"); toile.style.opacity = "";
    charge(ouverte + 1); charge(ouverte - 1); // les voisines sont prêtes
  };
};
vignettes.forEach((a, i) => a.addEventListener("click", e => { if (clicSimple(e)) { e.preventDefault(); expose(i); } }));
tous("[data-pas]", $("main")).concat(tous("[data-pas]", loupe)).forEach(b => b.addEventListener("click", () => expose(ouverte + Number(b.dataset.pas))));
agrandir.addEventListener("click", e => { if (!clicSimple(e) || !loupe.showModal) return; e.preventDefault(); if (!toile.src) expose(ouverte); loupe.showModal(); });
for (const z of [$("#captures"), loupe]) z.addEventListener("keydown", e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && !e.altKey) { e.preventDefault(); expose(ouverte + d); } });
// Glisser au doigt ou à la souris : l'image suit, puis laisse la place à sa voisine.
for (const [zone, image] of [[agrandir, photo], [loupe.querySelector(".toile"), toile]]) {
  let x0 = null, dx = 0;
  const fin = () => { if (x0 === null) return; x0 = null; image.style.translate = image.style.transition = ""; if (Math.abs(dx) > 45) expose(ouverte - Math.sign(dx)); };
  zone.addEventListener("pointerdown", e => { if (e.isPrimary && !e.button) { x0 = e.clientX; dx = 0; } });
  zone.addEventListener("pointermove", e => { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 8) { zone.setPointerCapture(e.pointerId); image.style.transition = "none"; image.style.translate = dx * 0.6 + "px"; } });
  zone.addEventListener("pointerup", fin);
  zone.addEventListener("pointercancel", () => { dx = 0; fin(); });
  zone.addEventListener("click", e => { if (Math.abs(dx) > 8) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
for (const b of tous("[data-ferme]")) b.onclick = () => b.closest("dialog").close();
$("#lettre").addEventListener("click", e => { if (e.target === e.currentTarget) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } });
}
