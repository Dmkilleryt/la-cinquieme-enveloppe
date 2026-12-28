// Le guide : solo ou à deux, sommaire, recherche, étapes cochées et vérification du fichier.
{
const $ = id => document.getElementById(id), tous = (s, r = document) => [...r.querySelectorAll(s)];
const racine = document.documentElement, main = $("pages"), menu = $("sommaire"), rouleau = menu.querySelector("nav"), barre = $("barre-menu");
const range = (c, v) => { try { return v === undefined ? localStorage.getItem(c) : localStorage.setItem(c, v); } catch { return null; } };
// Seul ou à deux : le choix vient de l'adresse, sinon du dernier passage.
const ETAT = { solo: "Tu vois les étapes du solo 0.9.1.", ami: "Vous voyez les étapes de la bêta coop 2, à installer sur les deux PC." };
function mode(m, garder) {
racine.classList.remove("m-solo", "m-ami"); racine.classList.add("m-" + m);
tous(".choix a").forEach(a => a.dataset.choix === m ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
$("etat").textContent = ETAT[m];
if (garder) {
range("c5-guide-mode", m);
const u = new URL(location); u.searchParams.set("mode", m); history.replaceState(history.state, "", u);
}
}
const modeActuel = () => racine.classList.contains("m-ami") ? "ami" : "solo";
mode(modeActuel());
document.addEventListener("click", e => {
const a = e.target.closest("[data-choix]");
if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
e.preventDefault(); mode(a.dataset.choix, true);
if (a.hash) aller($(a.hash.slice(1)).querySelector("h2"));
});
// Une ancre peut être dans une fiche fermée ou dans l'autre mode.
function montrer(el) {
const bloc = el.closest("[data-m]");
if (bloc && bloc.dataset.m !== modeActuel()) mode(bloc.dataset.m);
for (let d = el.closest("details"); d; d = d.parentElement.closest("details")) if (!d.matches(".rev") || d === el) d.open = true;
}
function versAncre(behavior = "auto") {
let el = null;
try { el = $(decodeURIComponent(location.hash.slice(1))); } catch {}
if (el && main.contains(el)) { montrer(el); el.scrollIntoView({ behavior }); return el; }
}
addEventListener("hashchange", () => versAncre());
document.addEventListener("click", e => {
const a = e.target.closest('a[href^="#"]');
if (!a) return;
const el = $(a.hash.slice(1));
if (el) { if (main.contains(el)) montrer(el); fermer(false); if (a.hash === location.hash) el.scrollIntoView(); }
});
// Le chapitre au milieu de l'écran allume son onglet.
const liens = new Map(tous("#chapitres a").map(a => [a.hash.slice(1), a]));
const vus = new Set(), chapitres = tous(".ch");
const oeil = new IntersectionObserver(l => {
l.forEach(e => e.isIntersecting ? vus.add(e.target) : vus.delete(e.target));
const ici = chapitres.find(c => vus.has(c));
if (!ici) { if (scrollY < innerHeight * .5) { liens.forEach(a => a.removeAttribute("aria-current")); $("ici").textContent = "Le guide"; } return; }
liens.forEach((a, id) => {
if (id !== ici.id) return a.removeAttribute("aria-current");
if (a.hasAttribute("aria-current")) return;
a.setAttribute("aria-current", "true"); $("ici").textContent = a.textContent.replace(/^(\d+)/, "$1 · ");
if (getComputedStyle(menu).position === "sticky") rouleau.scrollTop = a.offsetTop - rouleau.clientHeight / 2;
});
}, { rootMargin: "-35% 0px -64% 0px" });
chapitres.forEach(c => oeil.observe(c));
// Sommaire plein écran au téléphone.
function fermer(retour = true) {
if (!menu.classList.contains("ouvert")) return;
menu.classList.remove("ouvert"); racine.classList.remove("ouvre"); main.inert = false;
barre.setAttribute("aria-expanded", "false"); $("mot").textContent = "Sommaire";
if (retour) barre.focus();
}
barre.onclick = () => {
if (menu.classList.contains("ouvert")) return fermer();
menu.classList.add("ouvert"); racine.classList.add("ouvre"); main.inert = true;
barre.setAttribute("aria-expanded", "true"); $("mot").textContent = "Fermer"; menu.scrollTop = 0;
};
matchMedia("(min-width:67.5em)").addEventListener("change", () => fermer(false));
// Recherche dans la page, rien ne sort du navigateur. Les révélations restent hors de l'index.
const plat = s => s.normalize("NFC").replace(/[^\x00-\x7f]/g, c => c.normalize("NFD")[0]).replace(/[’'\u00a0\s]/g, " ").toLowerCase();
let index;
function indexer() {
index = [];
const lire = (n, u, chap, m) => {
for (const c of n.childNodes) {
if (c.nodeType === 3) { if (u) u.texte += c.data; continue; }
if (c.nodeType !== 1 || c.matches("script,.pied,.rev>div,svg,[aria-hidden=true],output")) continue;
const mm = c.dataset.m || m;
if (c.matches("h2,h3,h4,summary")) {
const t = c.querySelector("h3") || (c.tagName === "H2" ? c.lastElementChild : c);
u = { el: c, titre: t.innerText?.trim() || t.textContent.trim(), chap, texte: "", lieu: plat(c.querySelector(".ou")?.textContent || ""), m: mm };
if (c.closest(".rev")) u.titre = "Une révélation, dans « " + chap + " »";
index.push(u);
} else if (c.tagName === "DETAILS") lire(c, u, chap, mm);
else { if (u) u.texte += " "; if (/^(DIV|SECTION|OL|UL|LI|DL|FIGURE|TABLE|TBODY|THEAD|TR|TD|TH|DT|DD|P)$/.test(c.tagName)) { const x = lire(c, u, chap, mm); if (x && c.tagName !== "SECTION") u = x; } else if (u) u.texte += c.textContent; }
}
return u;
};
for (const c of chapitres) lire(c, null, liens.get(c.id).lastChild.textContent.trim());
for (const u of index) { u.titre = u.titre.replace(/\s+/g, " "); u.texte = u.texte.replace(/\s+/g, " "); u.texte = u.texte.trim(); u.t = plat(u.titre); u.x = plat(u.texte); }
}
const champ = $("recherche"), liste = $("resultats"), compte = $("compte");
function extrait(u, mots) {
const p = Math.max(0, Math.min(...mots.map(m => { const i = u.x.indexOf(m); return i < 0 ? 1e9 : i; })) - 40), d = p > 1e6 ? 0 : p;
let a = d ? u.x.indexOf(" ", d) + 1 : 0, z = u.x.length > a + 125 ? u.x.lastIndexOf(" ", a + 125) : u.x.length, bout = u.texte.slice(a, z), bx = u.x.slice(a, z), s = document.createElement("span"), i = 0;
if (a) s.append("… ");
while (i < bout.length) {
let j = -1, l = 0;
for (const m of mots) { const k = bx.indexOf(m, i); if (k >= 0 && (j < 0 || k < j)) { j = k; l = m.length; } }
if (j < 0) { s.append(bout.slice(i)); break; }
s.append(bout.slice(i, j)); const k = document.createElement("mark"); k.textContent = bout.slice(j, j + l); s.append(k); i = j + l;
}
if (z < u.x.length) s.append(" …");
return s;
}
function chercher() {
const q = plat(champ.value).trim(), mots = q.split(" ").filter(Boolean);
const actif = q.length > 1 || /^[a-z]$/.test(q);
$("chapitres").hidden = actif; liste.hidden = !actif; liste.replaceChildren();
if (!actif) { compte.textContent = ""; return; }
if (!index) indexer();
const ici = modeActuel();
const r = index.filter(u => (!u.m || u.m === ici) && mots.every(m => u.t.includes(m) || u.x.includes(m) || u.lieu.includes(m)))
.map(u => ({ u, n: mots.reduce((s, m) => s + (u.t.startsWith(m) ? 9 : u.t.includes(" " + m) ? 7 : u.t.includes(m) ? 4 : 0) + (u.lieu.includes(m) ? 10 : 0) + (/^f\d+$/.test(m) && u.chap === "Commandes" ? 6 : 0) + (u.x.includes(" " + m) ? 2 : u.x.includes(m) ? 1 : 0), 0) + (u.x.includes(q) ? 2 : 0) }))
.sort((a, b) => b.n - a.n).slice(0, 14);
compte.textContent = r.length ? r.length + (r.length > 1 ? " passages trouvés" : " passage trouvé") : "Rien trouvé. Essaie un seul mot, par exemple « banque » ou « F6 ».";
for (const { u } of r) {
const li = document.createElement("li"), a = document.createElement("a"), b = document.createElement("b"), c = document.createElement("span");
a.href = "#" + (u.el.closest("[id]:not(h2)")?.id || ""); b.textContent = u.titre; c.textContent = u.chap;
a.append(b); if (u.chap !== u.titre) a.append(c); a.append(extrait(u, mots));
a.onclick = e => { e.preventDefault(); e.stopPropagation(); aller(u.el); };
li.append(a); liste.append(li);
}
}
function aller(el) {
fermer(false); montrer(el);
const id = el.closest("[id]:not(h2)")?.id; if (id) history.pushState(null, "", "#" + id);
el.scrollIntoView(); if (el.tagName !== "SUMMARY") el.tabIndex = -1; el.focus({ preventScroll: true });
el.classList.remove("trouve"); void el.offsetWidth; el.classList.add("trouve");
}
champ.addEventListener("input", chercher);
champ.closest("form").addEventListener("submit", e => { e.preventDefault(); liste.querySelector("a")?.click(); });
menu.addEventListener("keydown", e => {
if (liste.hidden || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
const l = [champ, ...tous("a", liste)], i = l.indexOf(document.activeElement);
if (i < 0) return;
e.preventDefault(); l[(i + (e.key === "ArrowDown" ? 1 : l.length - 1)) % l.length].focus();
});
document.addEventListener("keydown", e => {
if (e.key === "Escape") {
if (menu.contains(document.activeElement) && champ.value) { champ.value = ""; chercher(); champ.focus(); e.preventDefault(); } else fermer();
}
if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest("input,textarea,dialog")) {
e.preventDefault(); if (barre.offsetParent && !menu.classList.contains("ouvert")) barre.click(); champ.focus(); champ.select();
}
});
// Symptômes : filtre sur place.
const filtre = $("symptome");
filtre.closest("label").hidden = false;
filtre.addEventListener("input", () => {
const mots = plat(filtre.value).split(" ").filter(Boolean); let n = 0;
for (const d of tous("#pannes>details")) { const oui = mots.every(m => plat(d.textContent).includes(m)); d.hidden = !oui; n += oui; }
$("aucun").hidden = n > 0;
});
for (const b of tous(".cmd button")) b.onclick = async () => {
const code = b.previousElementSibling;
try { await navigator.clipboard.writeText(code.textContent); b.textContent = "Copié"; }
catch { getSelection()?.selectAllChildren(code); b.textContent = "Texte sélectionné"; }
setTimeout(() => b.textContent = "Copier", 2000);
};
// Le navigateur lit le fichier localement. Aucun formulaire ni envoi au serveur.
function activerControle(input, zone, resultId, coop) {
const localFile = $(input);
if (!(window.crypto?.subtle && window.File && File.prototype.arrayBuffer)) return;
$(zone).hidden = false;
const status = $(resultId), clearResult = () => { status.textContent = ""; delete status.dataset.result; };
localFile.addEventListener("click", clearResult);
localFile.addEventListener("cancel", clearResult);
localFile.addEventListener("change", async () => {
clearResult();
const file = localFile.files[0];
if (!file) return;
const show = (message, result) => {
const name = document.createElement("bdi"); name.textContent = file.name;
status.replaceChildren(name, " · " + message); status.dataset.result = result;
};
const type = file.name.split(".").pop().toLowerCase();
const reference = $(coop ? "empreinte-coop" : type === "zip" ? "zip" : "empreinte");
const expected = reference.querySelector(".cmd code").textContent.trim();
localFile.value = "";
if (file.size === Number($(coop ? "empreinte" : "empreinte-coop").dataset.size) && type === "exe") {
return show(coop ? "La taille correspond au solo. Choisis « Je joue solo » pour vérifier ce fichier." : "La taille correspond à la bêta coop. Choisis « Je joue avec un ami » pour vérifier ce fichier.", "stop");
}
if ((coop ? type !== "exe" : !["exe", "zip"].includes(type)) || file.size !== Number(reference.dataset.size)) {
return show("Ce fichier ne correspond pas à la version proposée. Ne l’ouvre pas. Vérifie le téléchargement.", "stop");
}
localFile.disabled = true;
show("Calcul de l’empreinte sur cet appareil…", "wait");
try {
const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
const actual = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
if (actual === expected) show(reference.dataset.label + " identique au fichier publié. Cette comparaison ne remplace pas l’antivirus.", "ok");
else show("Empreinte différente. N’ouvre pas ce fichier.", "stop");
} catch { show("Comparaison impossible ici. Vérifie manuellement l’empreinte avant d’ouvrir le fichier.", "stop"); }
finally { localFile.disabled = false; }
});
}
activerControle("fichier-local", "controle", "verification", false);
activerControle("fichier-coop", "controle-coop", "verification-coop", true);
const viewer = $("grand");
if (viewer.showModal) {
document.addEventListener("click", e => {
const link = e.target.closest(".ph a");
if (!link || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
e.preventDefault();
const image = viewer.querySelector("img"); image.src = link.href; image.alt = link.querySelector("img").alt;
$("legende").textContent = link.closest("figure").querySelector("figcaption").textContent;
viewer.showModal();
});
viewer.querySelector("button").onclick = () => viewer.close();
viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
}
// Les quatre étapes sont partagées avec la page d'accueil.
const steps = tous(".pas input[type=checkbox]"), reset = $("effacer"), key = i => "ce-091-pas-" + (i + 1);
function refresh() {
const count = steps.filter(c => c.checked).length;
$("compteur").textContent = count + " étape" + (count > 1 ? "s" : "") + " sur " + steps.length;
$("avance").value = count; reset.disabled = !count;
}
function read() { steps.forEach((c, i) => { c.checked = range(key(i)) === "1"; }); refresh(); }
steps.forEach((c, i) => c.addEventListener("change", () => { range(key(i), c.checked ? "1" : "0"); refresh(); }));
reset.onclick = () => { steps.forEach((c, i) => { c.checked = false; range(key(i), "0"); }); refresh(); };
read();
addEventListener("storage", e => { if (!e.key || e.key.startsWith("ce-091")) read(); });
addEventListener("pageshow", read);
// À l'impression, tout s'ouvre, sauf les révélations.
let fermes = [];
addEventListener("beforeprint", () => { tous("img[loading]").forEach(i => i.loading = "eager"); fermes = tous("details:not([open]):not(.rev)"); fermes.forEach(d => d.open = true); });
addEventListener("afterprint", () => { fermes.forEach(d => d.open = false); });
// Un lien direct arrive d'un coup au bon titre, et s'y recale une fois les polices et les images du haut arrivées.
if (location.hash && versAncre("instant")) {
let bouge = false;
for (const n of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(n, () => bouge = true, { once: true, passive: true });
const recale = () => { if (!bouge) versAncre("instant"); };
document.fonts?.ready.then(recale); addEventListener("load", recale);
}
// Le bouton « Haut » arrive après un écran de lecture. Sur un petit écran, seulement quand on remonte, pour ne pas couvrir le texte.
const remonter = $("remonter");
let hauteur = scrollY;
// Il s'efface devant « Suivant », au bas de chaque chapitre.
const bas = new Set(), cede = new IntersectionObserver(l => { for (const e of l) bas[e.isIntersecting ? "add" : "delete"](e.target); if (bas.size) remonter.classList.remove("on"); }, { rootMargin: "-65% 0px 0px 0px" });
tous(".pied").forEach(p => cede.observe(p));
addEventListener("scroll", () => {
if (Math.abs(scrollY - hauteur) < 6) return;
remonter.classList.toggle("on", !bas.size && scrollY > innerHeight * 1.2 && (!barre.offsetParent || scrollY < hauteur));
hauteur = scrollY;
}, { passive: true });
// Un tableau plus large que l'écran défile aussi au clavier, et dit son nom.
const tableaux = new ResizeObserver(l => { for (const { target: t } of l) {
if (t.scrollWidth <= t.clientWidth + 1) { for (const n of ["tabindex", "role", "aria-label"]) t.removeAttribute(n); continue; }
let titre = t; while (titre && !titre.matches("h2,h3,h4,summary")) titre = titre.previousElementSibling || titre.parentElement;
t.tabIndex = 0; t.setAttribute("role", "region"); t.setAttribute("aria-label", "Tableau : " + (titre?.innerText || "").replace(/\s+/g, " ").trim());
} });
tous(".tab").forEach(t => tableaux.observe(t));
}
