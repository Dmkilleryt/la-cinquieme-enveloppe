// Tout ce qui est peint a la main dans la banque : enseignes, papiers, gravure de la porte, billets, lingots, tapis.
import * as THREE from "three";

const PI = Math.PI, TAU = PI * 2, TITRE = "'Barlow Condensed', Impact, sans-serif", ROND = "Shrikhand, 'Barlow Condensed', serif", TEXTE = "Barlow, sans-serif";
const ENCRE = "#14231b", CREME = "#fff6dc", ROUGE = "#c22c1e", VERT = "#1c4635", OR = "#d9ae62";

// cases : la place de chaque affiche dans la grande planche, decidee par source-banque/forme.mjs.
export function peint(paint, cases, leger) {
  let graine = 7; const alea = (a = 0, b = 1) => a + (b - a) * ((graine = graine * 16807 % 2147483647) / 2147483647);
  const repete = (t, x = 1, y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  const ecris = (g, texte, x, y, taille, max, police = TITRE, gras = 700) => { g.font = `${gras} ${taille}px ${police}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texte, x, y, max); };
  const papier = (g, w, h, fond = CREME) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const r = alea(0.1, 0.4) * w, x = alea() * w, y = alea() * h, c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, "#a27d3f16"); c.addColorStop(1, "#a27d3f00"); g.fillStyle = c; g.fillRect(0, 0, w, h); } };
  const lignes = (g, x, y, w, n, pas, e = 4, c = "#14231b77") => { g.fillStyle = c; for (let i = 0; i < n; i++) g.fillRect(x, y + i * pas, w * (i === n - 1 ? 0.6 : alea(0.86, 1)), e); };
  // Lettres de laiton posees sur la pierre : une ombre douce, une face mate, un filet de lumiere en haut.
  const laiton = (g, texte, x, y, taille, max, police = TITRE) => {
    g.save(); g.shadowColor = "#000000aa"; g.shadowBlur = taille * 0.07; g.shadowOffsetY = taille * 0.05; g.shadowOffsetX = taille * 0.02; g.fillStyle = "#7d5a26"; ecris(g, texte, x, y + taille * 0.02, taille, max, police); g.restore();
    g.fillStyle = "#6b4a1c"; ecris(g, texte, x, y + taille * 0.022, taille, max, police); g.fillStyle = "#f6dca0"; ecris(g, texte, x, y - taille * 0.012, taille, max, police); g.fillStyle = OR; ecris(g, texte, x, y, taille, max, police);
  };
  // Un grand panneau d'email vert, borde de laiton, avec les memes lettres.
  const panneau = (g, w, h, texte, taille) => { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, "#0f3a29"); c.addColorStop(0.5, "#17513a"); c.addColorStop(1, "#0c2e21"); g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = "#e6c47c"; g.lineWidth = h * 0.05; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9); g.strokeStyle = "#8a6124"; g.lineWidth = h * 0.016; g.strokeRect(h * 0.12, h * 0.12, w - h * 0.24, h * 0.76); laiton(g, texte, w / 2, h * 0.54, taille, w * 0.93); };
  const page = (g, w, h, titre) => { papier(g, w, h, "#e9e1c8"); g.fillStyle = ENCRE; ecris(g, titre, w / 2, h * 0.12, w * 0.24, w * 0.88); g.fillRect(w * 0.06, h * 0.2, w * 0.88, 3); };
  const DESSINS = {
    facade: (g, w, h) => panneau(g, w, h, "BANQUE   MERIDIAN", h * 0.8),
    facade2: (g, w, h) => laiton(g, "ÉPARGNE  ·  COFFRES", w / 2, h * 0.53, h * 0.8, w * 0.94),
    enseigne: (g, w, h) => panneau(g, w, h, "SALLE  DU  COFFRE", h * 0.78),
    coffres: (g, w, h) => panneau(g, w, h, "COFFRES  ·  GUICHETS  ·  SILENCE", h * 0.62),
    camion: (g, w, h) => { g.fillStyle = VERT; ecris(g, "MERIDIAN  TRANSPORT BLINDÉ", w / 2, h * 0.54, h * 0.8, w * 0.96); },
    fondateur: (g, w, h) => { g.fillStyle = "#8a6a34"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e2c07a"; g.lineWidth = 4; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = "#24180a"; ecris(g, "NOTRE FONDATEUR", w / 2, h * 0.36, h * 0.27, w * 0.84); ecris(g, "Il ne prêtait qu’aux riches.", w / 2, h * 0.68, h * 0.17, w * 0.84, TEXTE, 600); },
    ...Object.fromEntries([1, 2, 3].map(i => ["guichet" + i, (g, w, h) => laiton(g, "" + i, w / 2, h * 0.54, h, w)])),
    ferme: (g, w, h) => { papier(g, w, h); g.fillStyle = ROUGE; g.fillRect(0, 0, w, h * 0.1); g.fillRect(0, h * 0.9, w, h * 0.1); ecris(g, "FERMÉ", w / 2, h * 0.54, h * 0.8, w * 0.9); },
    bordereau: (g, w, h) => { papier(g, w, h); g.fillStyle = ENCRE; ecris(g, "RETRAIT", w / 2, h * 0.12, h * 0.13, w * 0.9); lignes(g, w * 0.1, h * 0.25, w * 0.8, 5, h * 0.1, 2); g.fillStyle = ENCRE; ecris(g, "Montant :", w * 0.32, h * 0.82, h * 0.075, w * 0.5, TEXTE, 600); g.fillStyle = ROUGE; ecris(g, "TOUT", w * 0.72, h * 0.81, h * 0.13, w * 0.5, ROND, 400); },
    journalG: (g, w, h) => { page(g, w, h, "RIEN À"); lignes(g, w * 0.08, h * 0.26, w * 0.4, 15, h * 0.045); lignes(g, w * 0.53, h * 0.26, w * 0.4, 15, h * 0.045); },
    journalD: (g, w, h) => { page(g, w, h, "SIGNALER"); g.fillStyle = "#8c8468"; g.fillRect(w * 0.08, h * 0.26, w * 0.84, h * 0.32); g.fillStyle = "#4a4636"; g.fillRect(w * 0.2, h * 0.33, w * 0.6, h * 0.25); g.fillStyle = "#d8ceae"; for (let i = 0; i < 4; i++) g.fillRect(w * (0.25 + i * 0.14), h * 0.4, w * 0.07, h * 0.14); lignes(g, w * 0.08, h * 0.64, w * 0.84, 7, h * 0.045); },
    alarme: (g, w, h) => { g.fillStyle = "#0b1a13"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff6a4a"; ecris(g, "ALARME", w / 2, h * 0.34, h * 0.46, w * 0.9); g.fillStyle = "#7fdca0"; ecris(g, "en pause café", w / 2, h * 0.76, h * 0.27, w * 0.9, TEXTE, 600); },
    plaque: (g, w, h) => { g.fillStyle = "#b08a48"; g.fillRect(0, 0, w, h); g.fillStyle = "#2c1d0a"; ecris(g, "ACCÈS RÉSERVÉ", w / 2, h * 0.3, h * 0.24, w * 0.88); g.fillRect(w * 0.12, h * 0.46, w * 0.76, 3); ecris(g, "au personnel,", w / 2, h * 0.62, h * 0.14, w * 0.8, TEXTE, 600); ecris(g, "et encore.", w / 2, h * 0.8, h * 0.14, w * 0.8, TEXTE, 600); },
    perceuses: (g, w, h) => {
      papier(g, w, h, "#f6efdc"); g.fillStyle = ENCRE; g.save(); g.translate(w / 2, h * 0.38); g.scale(w / 340, w / 340); g.fillRect(-62, -34, 92, 48); g.fillRect(-30, 10, 34, 66); g.fillRect(-44, 68, 62, 24); g.fillRect(30, -22, 22, 24); g.beginPath(); g.moveTo(52, -16); g.lineTo(108, -10); g.lineTo(52, -4); g.fill();
      g.strokeStyle = ROUGE; g.lineWidth = 17; g.beginPath(); g.arc(8, 14, 118, 0, 7); g.moveTo(-75, -69); g.lineTo(91, 97); g.stroke(); g.restore(); g.fillStyle = ROUGE; ecris(g, "PERCEUSES", w / 2, h * 0.79, h * 0.13, w * 0.86); ecris(g, "INTERDITES", w / 2, h * 0.91, h * 0.13, w * 0.86);
    },
    credit: (g, w, h) => {
      papier(g, w, h, "#efe3c2"); g.fillStyle = VERT; g.fillRect(0, 0, w, h * 0.3); g.fillStyle = OR; ecris(g, "Meridian", w / 2, h * 0.15, h * 0.13, w * 0.86, ROND, 400); g.fillStyle = ENCRE; ecris(g, "VOTRE ARGENT", w / 2, h * 0.42, h * 0.12, w * 0.86); ecris(g, "DORT BIEN.", w / 2, h * 0.54, h * 0.12, w * 0.86); ecris(g, "Le gardien aussi.", w / 2, h * 0.68, h * 0.062, w * 0.8, TEXTE, 600);
      const y = h * 0.84, r = h * 0.075; g.strokeStyle = "#b08a48"; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, y, r, 0, 7); g.moveTo(w / 2 - r, y); g.lineTo(w / 2 + r, y); g.stroke(); g.beginPath(); g.ellipse(w / 2, y, r * 0.45, r, 0, 0, 7); g.stroke();
    },
    milwaukee: (g, w, h) => { g.fillStyle = "#ffffff"; ecris(g, "Milwaukee", w / 2, h * 0.52, h * 0.74, w * 0.96, "'Arial Black', Arial, sans-serif", "italic 900"); },
    m18: (g, w, h) => { g.fillStyle = "#c4131b"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; ecris(g, "M18", w / 2, h * 0.55, h * 0.9, w); },
    bob: (g, w, h) => { papier(g, w, h); g.fillStyle = ENCRE; ecris(g, "GASTON", w * 0.36, h * 0.54, h * 0.6, w * 0.62); g.strokeStyle = ROUGE; g.lineWidth = h * 0.08; g.lineCap = "round"; g.beginPath(); g.moveTo(w * 0.05, h * 0.62); g.lineTo(w * 0.68, h * 0.46); g.stroke(); g.save(); g.translate(w * 0.84, h * 0.52); g.rotate(-0.14); g.fillStyle = ROUGE; ecris(g, "BOB", 0, 0, h * 0.62, w * 0.28); g.restore(); },
    manuel: (g, w, h) => { g.fillStyle = "#1f5a43"; g.fillRect(0, 0, w, h); g.fillStyle = CREME; ecris(g, "LA PERCEUSE", w / 2, h * 0.28, h * 0.22, w * 0.9); ecris(g, "pour les nuls", w / 2, h * 0.52, h * 0.17, w * 0.9, ROND, 400); g.fillStyle = OR; ecris(g, "Tome 1 : le bon bout", w / 2, h * 0.8, h * 0.11, w * 0.9, TEXTE, 600); },
    propre: (g, w, h) => { g.fillStyle = CREME; ecris(g, "TROU", w / 2, h * 0.27, h * 0.4, w * 0.8); ecris(g, "PROPRE", w / 2, h * 0.72, h * 0.4, w * 0.94); },
    liste: (g, w, h) => {
      papier(g, w, h); g.fillStyle = ENCRE; ecris(g, "À EMPORTER", w / 2, h * 0.11, h * 0.13, w * 0.86); g.fillRect(w * 0.08, h * 0.19, w * 0.84, 3);
      ["l’argent", "l’autre argent", "les enveloppes", "un lingot ou deux", "le canard ?"].forEach((t, i) => { const y = h * (0.29 + i * 0.125); g.font = `600 ${h * 0.07}px ${TEXTE}`; g.textAlign = "left"; g.fillStyle = ENCRE; g.fillText(t, w * 0.24, y); g.strokeStyle = ENCRE; g.lineWidth = 3; g.strokeRect(w * 0.1, y - h * 0.035, h * 0.06, h * 0.06); if (i < 2) { g.strokeStyle = ROUGE; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.1, y); g.lineTo(w * 0.14, y + h * 0.03); g.lineTo(w * 0.21, y - h * 0.05); g.stroke(); } });
    },
    scelle: (g, w, h) => { papier(g, w, h); g.fillStyle = ROUGE; ecris(g, "PIÈCE À", w / 2, h * 0.3, h * 0.42, w * 0.9); ecris(g, "CONVICTION", w / 2, h * 0.72, h * 0.42, w * 0.92); },
    portrait: (g, w, h) => {
      const f = g.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h * 0.45, h * 0.7); f.addColorStop(0, "#6d6238"); f.addColorStop(1, "#1d2417"); g.fillStyle = f; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * 0.43); g.scale(w / 380, w / 380);
      const rond = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
      rond(0, 205, 135, 120, "#26332a"); g.fillStyle = CREME; g.beginPath(); g.moveTo(-26, 92); g.lineTo(26, 92); g.lineTo(0, 150); g.fill(); g.fillStyle = ROUGE; g.beginPath(); g.moveTo(-26, 96); g.lineTo(26, 116); g.lineTo(26, 96); g.lineTo(-26, 116); g.fill();
      rond(0, 20, 66, 80, "#d9a477"); g.fillStyle = "#22271f"; g.fillRect(-52, -128, 104, 78); g.fillRect(-86, -58, 172, 13); rond(-24, 48, 32, 12, "#4a3422", 0.25); rond(24, 48, 32, 12, "#4a3422", -0.25); g.fillStyle = "#1a1510"; for (const s of [-1, 1]) { g.fillRect(s * 26 - 9, 2, 18, 6); g.fillRect(s * 26 - 15, -14, 30, 5); } g.restore();
      g.fillStyle = "#b08a48"; g.fillRect(w * 0.2, h * 0.89, w * 0.6, h * 0.07); g.fillStyle = "#24180a"; ecris(g, "LE FONDATEUR", w / 2, h * 0.928, h * 0.052, w * 0.56);
    },
    perdus: (g, w, h) => { papier(g, w, h, "#e9ddbf"); g.fillStyle = ENCRE; ecris(g, "OBJETS PERDUS", w / 2, h * 0.36, h * 0.46, w * 0.92); ecris(g, "(on ne rend rien)", w / 2, h * 0.77, h * 0.26, w * 0.9, TEXTE, 600); },
    fragile: (g, w, h) => { g.translate(w / 2, h / 2); g.rotate(-0.05); g.strokeStyle = g.fillStyle = "#7d1d12"; g.lineWidth = 6; g.strokeRect(-w * 0.44, -h * 0.36, w * 0.88, h * 0.72); ecris(g, "FRAGILE", 0, 4, h * 0.6, w * 0.8); }
  };
  const k = leger ? 0.5 : 1, affiche = paint(2048 * k, 2048 * k, g => { g.scale(k, k); for (const [n, [x, y, w, h]] of Object.entries(cases)) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); DESSINS[n]?.(g, w, h); g.restore(); } });

  const billet = (g, w, h) => {
    g.save(); g.scale(w / 256, h / 116); g.fillStyle = "#b9d3ac"; g.fillRect(0, 0, 256, 116); g.strokeStyle = "#2c6446"; g.lineWidth = 5; g.strokeRect(8, 8, 240, 100); g.lineWidth = 1.5; g.strokeRect(15, 15, 226, 86); for (let i = 0; i < 24; i++) { g.strokeStyle = "#2c644633"; g.beginPath(); g.ellipse(128, 58, 44 + i * 3, 16 + i * 1.3, 0, 0, 7); g.stroke(); }
    g.fillStyle = "#2c6446"; g.beginPath(); g.ellipse(128, 58, 33, 38, 0, 0, 7); g.fill(); g.fillStyle = "#d3e6c6"; g.beginPath(); [[-20, 25], [21, 25], [21, 15], [4, -25], [-10, -25], [6, 11], [-10, 11], [-10, 6], [-20, 6]].forEach(([a, b]) => g.lineTo(128 + a, 58 - b)); g.fill(); g.fillStyle = "#2c6446"; g.font = "700 32px 'Barlow Condensed', Arial"; g.textAlign = "center"; for (const [a, b] of [[44, 43], [212, 43], [44, 97], [212, 97]]) g.fillText("100", a, b); g.restore();
  };
  const liasse = repete(paint(512, 384, (g, w) => { billet(g, w, 232); g.fillStyle = "#e4dec2"; g.fillRect(0, 232, w, 152); for (let y = 234; y < 384; y += 3) { g.fillStyle = ["#9dba93", "#cdd8b9", "#7fa67e", "#e6e3c8"][Math.floor(alea(0, 4))]; g.fillRect(0, y, w, 2); } g.fillStyle = "#f1e5c0"; g.fillRect(196, 0, 120, 310); g.fillStyle = "#a3261a"; g.fillRect(196, 0, 8, 310); g.fillRect(308, 0, 8, 310); g.save(); g.translate(256, 116); g.rotate(-PI / 2); ecris(g, "10 000", 0, 0, 62, 190); g.restore(); }));
  const lingot = repete(paint(512, 340, (g, w, h) => { g.fillStyle = "#ffcf62"; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = alea() * w, y = alea() * h, r = alea(20, 90), c = g.createRadialGradient(x, y, 0, x, y, r), t = i % 2 ? "#ffe08a" : "#e0a040"; c.addColorStop(0, t + "44"); c.addColorStop(1, t + "00"); g.fillStyle = c; g.fillRect(0, 0, w, h); } g.strokeStyle = g.fillStyle = "#8a6124"; g.lineWidth = 6; g.strokeRect(46, 32, w - 92, 190); ecris(g, "MERIDIAN", w / 2, 84, 74, w); ecris(g, "OR FIN  999,9", w / 2, 144, 50, w); ecris(g, "N° 0417", w / 2, 194, 36, w); }));
  const numero = paint(1024, 504, g => { for (let i = 0; i < 216; i++) { const x = i % 16 * 64, y = Math.floor(i / 16) * 36; g.fillStyle = "#cdb685"; g.fillRect(x, y, 64, 36); g.strokeStyle = "#7d5d28"; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, 60, 32); g.fillStyle = "#1c1408"; ecris(g, String(i + 1).padStart(3, "0"), x + 32, y + 19, 29, 60); } });
  const tapis = repete(paint(512, 512, (g, w, h) => {
    g.fillStyle = "#6a1a13"; g.fillRect(0, 0, w, h); for (const [x, l, c] of [[0, 20, "#4a0f0a"], [26, 9, "#b0894c"], [42, 4, "#b0894c"], [52, 26, "#173f2f"], [84, 4, "#b0894c"]]) { g.fillStyle = c; g.fillRect(x, 0, l, h); g.fillRect(w - x - l, 0, l, h); }
    for (let y = 0; y < 2; y++) { g.save(); g.translate(w / 2, y * 256 + 128); g.strokeStyle = "#8f4a35"; g.lineWidth = 5; for (const r of [96, 78]) { g.beginPath(); g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); g.stroke(); } g.fillStyle = "#b0894c"; g.rotate(PI / 4); g.fillRect(-15, -15, 30, 30); g.fillStyle = "#6a1a13"; g.fillRect(-7, -7, 14, 14); g.restore(); }
    for (let i = 0; i < 16000; i++) { g.fillStyle = i % 2 ? "#00000026" : "#ffc0a01c"; g.fillRect(alea() * w, alea() * h, 2, 3); }
  }));
  const toile = repete(paint(256, 256, (g, w) => { g.fillStyle = "#dfe0cf"; g.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = (x + y) / 4 % 2 ? "#ffffff30" : "#00000024"; g.fillRect(x, y, 4, 3); } for (let i = 0; i < 160; i++) { g.fillStyle = "#4a4d3c2a"; g.fillRect(alea() * w, alea() * w, alea(4, 22), 2); } }));
  // La porte. A gauche : l'anneau et le fond guilloche. A droite : la plaque.
  const grave = paint(leger ? 1024 : 2048, leger ? 512 : 1024, (g, W, H) => {
    g.scale(H / 1024, H / 1024); const c = 512;
    const brosse = (n, r0, r1, a, b) => { for (let i = 0; i < n; i++) { const t = alea(0, TAU); g.strokeStyle = i % 2 ? a : b; g.lineWidth = alea(0.6, 2.2); g.beginPath(); g.arc(c, c, alea(r0, r1), t, t + alea(0.3, 1.8)); g.stroke(); } }, cercle = (r, l, t) => { g.strokeStyle = t; g.lineWidth = l; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); };
    const rayon = (a, r0, r1, l, t) => { g.strokeStyle = t; g.lineWidth = l; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); };
    const tour = (texte, r, taille, a0) => { const mots = [...texte]; g.font = `700 ${taille}px ${TITRE}`; g.textAlign = "center"; g.textBaseline = "middle"; mots.forEach((l, i) => { const a = i / mots.length * TAU + a0; g.save(); g.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); g.rotate(a + PI / 2); g.fillStyle = "#eef5f0"; g.fillText(l, 1.5, 2.5); g.fillStyle = "#1d2822"; g.fillText(l, 0, 0); g.restore(); }); };
    g.save(); g.beginPath(); g.rect(0, 0, 1024, 1024); g.clip(); g.fillStyle = "#9aa39d"; g.fillRect(0, 0, 1024, 1024); brosse(900, 440, 512, "#ffffff2a", "#3c49412a"); g.fillStyle = "#77827b"; g.beginPath(); g.arc(c, c, 436, 0, 7); g.fill(); brosse(900, 10, 432, "#ffffff20", "#1c27212c");
    g.lineWidth = 1.7; for (let i = 0; i < 48; i++) { g.save(); g.translate(c, c); g.rotate(i / 48 * TAU); g.strokeStyle = "#2a362f77"; g.beginPath(); g.ellipse(200, 0, 214, 104, 0, 0, 7); g.stroke(); g.restore(); }
    cercle(436, 8, "#28332c"); cercle(428, 2.5, "#dfe8e2"); cercle(499, 4, "#46534b"); cercle(451, 3, "#46534b"); for (let i = 0; i < 180; i++) rayon(i / 180 * TAU, 422, i % 15 ? 408 : 396, i % 15 ? 2 : 5, "#222d27"); tour("BANQUE MERIDIAN  •  COFFRE PRINCIPAL  •  ", 476, 45, -PI * 0.83); g.restore();
    g.save(); g.translate(1024, 0); g.beginPath(); g.rect(0, 0, 1024, 1024); g.clip(); g.fillStyle = "#8b968f"; g.fillRect(0, 0, 1024, 1024); brosse(1300, 10, 512, "#ffffff26", "#2a332d2c"); cercle(420, 5, "#36423a"); cercle(410, 2, "#dfe8e2"); cercle(250, 4, "#36423a"); tour("MERCI DE NE PAS PERCER  •  MERCI DE NE PAS PERCER  •  ", 336, 78, -PI / 2); for (let i = 0; i < 60; i++) rayon(i / 60 * TAU, 246, i % 5 ? 228 : 210, i % 5 ? 3 : 8, "#28332c"); g.restore();
  });
  // La tranche de la porte : acier, cuivre, beton arme, acier, raye par la meche.
  const tranche = repete(paint(1024, 256, (g, w, h) => {
    [["#a9b3ad", 0.16], ["#55615a", 0.07], ["#b0703c", 0.06], ["#8a8575", 0.42], ["#55615a", 0.07], ["#a9b3ad", 0.22]].reduce((y, [c, l]) => { g.fillStyle = c; g.fillRect(0, y * h, w, l * h + 1); return y + l; }, 0);
    for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? "#15181633" : "#ffffff26"; g.fillRect(alea() * w, alea() * h, alea(30, 260), alea(0.8, 2.6)); } for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? "#5e5a4c88" : "#b8b29c77"; g.beginPath(); g.arc(alea() * w, h * alea(0.31, 0.69), alea(1.5, 6), 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) for (const [t, r, e] of [["#2b1f17", 9, 0], ["#96583a", 6, 1.5]]) { g.fillStyle = t; g.beginPath(); g.arc((i + 0.5) * w / 26 - e, h * (i % 2 ? 0.43 : 0.57) - e, r, 0, 7); g.fill(); }
  }));
  for (const t of [affiche, liasse, lingot, numero, tapis, toile, grave]) t.flipY = false;
  // Un flocon de fumee : des bouffees superposees, jamais un rond parfait.
  const flou = (g, x, y, r, tons) => { const c = g.createRadialGradient(x, y, 0, x, y, r); for (const [t, a] of tons) c.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const bouffee = paint(256, 256, (g, w) => { for (let i = 0; i < 90; i++) { const a = alea(0, TAU), q = Math.sqrt(alea()) * 72; flou(g, w / 2 + Math.cos(a) * q, w / 2 + Math.sin(a) * q, alea(14, 46) * (1 - q / 160), [[0, 0.17], [0.5, 0.07], [1, 0]]); } });
  const halo = paint(128, 128, g => flou(g, 64, 64, 64, [[0, 1], [0.15, 0.62], [0.4, 0.2], [0.7, 0.05], [1, 0]]));
  return { surfaces: { affiche, liasse, lingot, numero, tapis, toile, grave, tranche }, bouffee, halo, billet: paint(256, 116, billet) };
}
