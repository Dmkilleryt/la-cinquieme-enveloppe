// L'atelier clandestin : quatre etapes cote a cote, chacune avec son coin, sa lumiere et sa petite scene rejouee en boucle.
// Chaque scene est pilotee par son temps t (en secondes). Le decor fixe finit dans quelques maillages ; toutes les images sont peintes ici.
import*as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const GAP = 20;

export function decors({ part,flat,paint,ease,calm,boom }) {
  const PI = Math.PI,TAU = PI*2,V = (x = 0,y = 0,z = 0) => new THREE.Vector3(x,y,z);
  const seg = (t,a,b) => ease((t - a)/(b - a)),mix = (a,b,k) => a + (b - a)*k,clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  const d = new THREE.Object3D(),M = new THREE.Matrix4(),teinte = new THREE.Color();
  let graine = 11;
  const alea = (a = 0,b = 1) => a + (b - a)*((graine = graine*16807 % 2147483647)/2147483647); // le decor est le meme a chaque visite

  const atelier = new THREE.Group();
  const posts = Array.from({ length: 4 },(_,i) => { const g = new THREE.Group(); g.position.x = i*GAP; atelier.add(g); return g; });

  // ---- Lumieres calculees dans la matiere : six lampes par coin, sans changer le nombre de lumieres de la scene ----

  // k : part des lumieres de la scene, part d'ambiance. l : [x, y, z, portee, couleur, force], x compte depuis le coin.
  const lampes = (i,k,l) => ({ k: { value: new THREE.Vector2(...k) },p: { value: l.map(q => new THREE.Vector4(q[0] + i*GAP,q[1],q[2],q[3])) },c: { value: l.map(q => new THREE.Color(q[4]).multiplyScalar(q[5])) },l });
  const force = (i,n,f,hex = L[i].l[n][4]) => L[i].c.value[n].set(hex).multiplyScalar(f);
  const L = [
    lampes(0,[0.3,0.5],[[0.9,4.9,1.8,9.5,0xffc27a,11],[-3.1,4.4,-3,5.5,0xffb060,6],[5,4.9,-2.9,6,0xffb060,5],[1.35,1.8,0.5,3.6,0xffc765,6],[-10,4.4,-2.6,8,0x3f8a66,2.4],[-2.4,2.4,1.7,4.5,0xc8f6ff,0]]),
    lampes(1,[0.2,0.55],[[-0.6,6,-1,11,0x9fe8e0,5.5],[-3.6,5.2,-4,6,0xff4a36,6],[-1.1,2.7,2.3,5,0x9df0c4,4],[2.1,2.4,1.8,3.4,0x58ff9a,0],[0.7,3.4,-3.2,6,0xffb869,4.5],[8,4,-3,8,0x3a6fa8,3]]),
    lampes(2,[0.32,0.55],[[-2.1,5.6,1.8,8,0xffcf8a,8],[2.4,5.6,1.8,8.5,0xffcf8a,9],[1.8,0.7,-4.4,6,0x6fa8ff,6],[5.6,4.9,-4.3,7,0xff9a1e,3],[-9,4.4,-2.6,8,0x3f8a66,2.2],[1.9,1.6,2.6,4,0xfff0c8,0]]),
    lampes(3,[0.13,0.75],[[-2.6,4.1,0.6,8.5,0xff3a22,0],[0.8,1.7,-0.3,6.5,0xffc26a,0],[-0.9,0.7,1.9,4,0x58ff9a,0],[9,0.8,0.7,5,0xfff2cc,0],[8.6,5.2,-1.2,9,0xffbf74,6],[-14,12,14,48,0x7fa6d8,1.5]])
  ];
  const eclaire = (m,i) => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms,{ uLp: L[i].p,uLc: L[i].c,uLk: L[i].k });
      s.fragmentShader = "uniform vec4 uLp[6];\nuniform vec3 uLc[6];\nuniform vec2 uLk;\n" + s.fragmentShader
        .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
          reflectedLight.directDiffuse *= uLk.x; reflectedLight.directSpecular *= uLk.x;
          for (int i = 0; i < 6; i++) {
            vec3 vers = (viewMatrix * vec4(uLp[i].xyz, 1.)).xyz - geometryPosition; float loin = length(vers), reste = max(0., 1. - loin / uLp[i].w);
            if (reste > 0.) { directLight.direction = vers / loin; directLight.color = uLc[i] * reste * reste; directLight.visible = true; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
          }`)
        .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\nirradiance *= uLk.y; iblIrradiance *= uLk.y; radiance *= uLk.y;");
    };
    m.customProgramCacheKey = () => "atelier";
    return m;
  };

  // ---- Images peintes ----

  const TITRE = "'Barlow Condensed', Impact, sans-serif";
  const carreaux = (t,x,y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x,y); return t; };
  const nuage = (g,w,h,tons,n,r0,r1) => { for (let i = 0; i < n; i++) { const r = alea(r0,r1),a = alea()*w,b = alea()*h,t = tons[i % tons.length]; for (const x of new Set([a,a < r ? a + w : a > w - r ? a - w : a])) for (const y of new Set([b,b < r ? b + h : b > h - r ? b - h : b])) { const c = g.createRadialGradient(x,y,0,x,y,r); c.addColorStop(0,t); c.addColorStop(1,t.slice(0,7) + "00"); g.fillStyle = c; g.fillRect(x - r,y - r,r*2,r*2); } } };
  const usure = carreaux(paint(512,512,(g,w) => {
    g.fillStyle = "#f6f2ea"; g.fillRect(0,0,w,w); nuage(g,w,w,["#8a7a6420", "#5b514518", "#ffffff55"],60,20,110);
    for (let i = 0; i < 90; i++) { const x = alea()*w,y = alea()*w,l = alea(8,60),a = alea(-0.5,0.5); g.strokeStyle = i % 3 ? "#4a423855" : "#ffffffaa"; g.lineWidth = alea(0.6,2); g.beginPath(); g.moveTo(x,y); g.lineTo(x + Math.cos(a)*l,y + Math.sin(a)*l); g.stroke(); }
    for (let i = 0; i < 20; i++) { g.fillStyle = "#5a4a3a88"; g.beginPath(); const x = alea()*w,y = alea()*w,r = alea(2,7); for (let a = 0; a < 7; a++) g.lineTo(x + Math.cos(a*0.9)*r*alea(0.6,1.2),y + Math.sin(a*0.9)*r*alea(0.6,1.2)); g.fill(); }
  }),1);
  const fil = carreaux(paint(512,512,(g,w) => {
    g.fillStyle = "#f3e6d4"; g.fillRect(0,0,w,w); nuage(g,w,w,["#b0835a44", "#ffffff44"],30,40,140);
    for (let i = 0; i < 130; i++) { const y = alea()*w,o = alea(0,6),a = alea(1,6); g.strokeStyle = i % 4 ? "#6b452255" : "#3d241144"; g.lineWidth = alea(0.6,2.6); g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x,y + Math.sin(x/w*TAU + o)*a); g.stroke(); }
  }),1);
  const planches = paint(1024,1024,(g,w) => { // plancher use : 8 lames, clous, fentes, taches
    const h = w/8;
    for (let j = 0; j < 8; j++) for (let k = 0,x = -alea(0,300); x < w; k++) {
      const l = alea(380,640),v = alea(0.8,1.14),y = j*h;
      g.save(); g.beginPath(); g.rect(x,y,l,h); g.clip(); g.fillStyle = `rgb(${Math.round(112 * v)},${Math.round(74 * v)},${Math.round(45 * v)})`; g.fillRect(x,y,l,h);
      for (let i = 0; i < 22; i++) { g.strokeStyle = i % 3 ? "#2a160b44" : "#c08a5a33"; g.lineWidth = alea(0.8,3); g.beginPath(); const b = y + alea()*h,a = alea(1,6),o = alea(0,6); for (let t = 0; t <= l; t += 40) g.lineTo(x + t,b + Math.sin(t*0.01 + o)*a); g.stroke(); }
      g.fillStyle = "#1a0e07cc"; g.fillRect(x,y,l,4); g.fillRect(x,y,4,h); g.fillStyle = "#e0b07a22"; g.fillRect(x,y + 5,l,2); for (const n of [18,l - 18]) for (const q of [0.28,0.72]) { g.fillStyle = "#1b120c"; g.beginPath(); g.arc(x + n,y + q*h,4,0,7); g.fill(); }
      g.restore(); x += l;
    }
    nuage(g,w,w,["#120a0526", "#120a0518", "#d8b08a1c"],30,60,240);
    for (let i = 0; i < 70; i++) { g.strokeStyle = i % 2 ? "#d9ae7f44" : "#1c0f0744"; g.lineWidth = alea(1,3); const x = alea()*w,y = alea()*w; g.beginPath(); g.moveTo(x,y); g.lineTo(x + alea(-120,120),y + alea(-40,40)); g.stroke(); }
  });
  // Un mur de 8 m sur 9 : rangs de briques ou de blocs, et une bande peinte qui s'ecaille en bas.
  const mur = (bw,bh,fond,tons,joint,bande,trait) => paint(1024,1152,(g,w,h) => {
    g.fillStyle = joint; g.fillRect(0,0,w,h);
    for (let j = 0; j*bh < h; j++) for (let i = -1; i*bw < w; i++) { const x = i*bw + (j % 2)*bw/2,y = h - (j + 1)*bh,peint = j*bh < bande[0] && alea() > 0.05; g.fillStyle = peint ? bande[1] : tons[Math.floor(alea(0,tons.length))]; g.fillRect(x + 1.5,y + 1.5,bw - 3,bh - 3); g.fillStyle = "#ffffff12"; g.fillRect(x + 1.5,y + 1.5,bw - 3,2); g.fillStyle = "#0000002e"; g.fillRect(x + 1.5,y + bh - 4,bw - 3,2.5); }
    if (trait) { g.fillStyle = trait; g.fillRect(0,h - bande[0] - 14,w,14); }
    nuage(g,w,h,["#0000001e", "#00000016", "#ffffff10"],60,60,260);
    const c = g.createLinearGradient(0,0,0,h); c.addColorStop(0, "#000000aa"); c.addColorStop(0.45, "#00000000"); c.addColorStop(0.92, "#00000000"); c.addColorStop(1, "#00000088"); g.fillStyle = c; g.fillRect(0,0,w,h);
    for (let i = 0; i < 9; i++) { const x = alea()*w,y = alea(0.1,0.5)*h,k = g.createLinearGradient(0,y,0,y + 260); k.addColorStop(0, "#00000050"); k.addColorStop(1, "#00000000"); g.fillStyle = k; g.fillRect(x,y,alea(3,16),260); }
  });
  const beton = (fond,taches) => paint(1024,1024,(g,w) => {
    g.fillStyle = fond; g.fillRect(0,0,w,w); nuage(g,w,w,taches,90,30,200);
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? "#ffffff10" : "#00000018"; g.fillRect(alea()*w,alea()*w,2,2); }
    for (let i = 0; i < 9; i++) { let x = alea()*w,y = alea()*w,a = alea(0,6); g.strokeStyle = "#0000005c"; g.lineWidth = 2; g.beginPath(); g.moveTo(x,y); for (let k = 0; k < 14; k++) { a += alea(-0.6,0.6); x += Math.cos(a)*20; y += Math.sin(a)*20; g.lineTo(x,y); } g.stroke(); }
  });
  const halo = paint(128,128,g => { const r = g.createRadialGradient(64,64,0,64,64,64); for (const [t,a] of [[0,1],[0.15,0.62],[0.4,0.2],[0.7,0.05],[1,0]]) r.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0,0,128,128); });
  const pied = paint(128,128,g => { const r = g.createRadialGradient(64,64,0,64,64,64); for (const [t,a] of [[0,0.66],[0.5,0.56],[0.72,0.28],[0.88,0.08],[1,0]]) r.addColorStop(t, `rgba(0,0,0,${a})`); g.fillStyle = r; g.fillRect(0,0,128,128); });

  // Toutes les affiches et les etiquettes partagent une seule grande planche.
  const feuille = document.createElement("canvas"); feuille.width = 2048; feuille.height = 1400;
  const encre = feuille.getContext("2d"),planche = new THREE.CanvasTexture(feuille);
  planche.colorSpace = THREE.SRGBColorSpace; planche.anisotropy = 8;
  let fx = 0,fy = 0,fh = 0;
  const vignette = (w,h,dessine) => {
    if (fx + w > 2048) { fx = 0; fy += fh + 6; fh = 0; }
    const g = encre,r = [fx/2048,1 - (fy + h)/1400,(fx + w)/2048,1 - fy/1400];
    g.save(); g.translate(fx,fy); g.beginPath(); g.rect(0,0,w,h); g.clip(); g.textAlign = "center"; g.textBaseline = "middle"; dessine(g,w,h); g.restore();
    fx += w + 6; fh = Math.max(fh,h);
    return r;
  };
  const etiquette = (texte,w,h,taille,encreC,fondC) => vignette(w,h,g => { if (fondC) { g.fillStyle = fondC; g.fillRect(0,0,w,h); } g.font = `700 ${taille}px ${TITRE}`; g.fillStyle = encreC; g.fillText(texte,w/2,h/2 + taille*0.05,w - 16); });
  const affiche = (fond,bord,f) => vignette(256,344,(g,w,h) => { g.fillStyle = fond; g.fillRect(0,0,w,h); if (bord) { g.strokeStyle = bord; g.lineWidth = 6; g.strokeRect(12,12,w - 24,h - 24); } f(g,w,h); g.fillStyle = "#3a2a1a22"; g.fillRect(0,h*0.5,w,2); g.fillRect(w*0.5,0,2,h); for (let i = 0; i < 5; i++) { g.fillStyle = "#4a381c1c"; g.beginPath(); g.arc(alea()*w,alea()*h,alea(10,46),0,7); g.fill(); } });
  const titre = (g,t,x,y,s,c,max = 216) => { g.font = `700 ${s}px ${TITRE}`; g.fillStyle = c; g.fillText(t,x,y,max); };
  const larme = (g,x,y,s) => { g.beginPath(); g.moveTo(x,y - s); g.bezierCurveTo(x + s*0.35,y - s*0.2,x + s*0.62,y + s*0.1,x + s*0.62,y + s*0.42); g.arc(x,y + s*0.42,s*0.62,0,PI); g.bezierCurveTo(x - s*0.62,y + s*0.1,x - s*0.35,y - s*0.2,x,y - s); g.fill(); };
  const A = {
    plan: vignette(480,344,(g,w,h) => {
      g.fillStyle = "#1c4a78"; g.fillRect(0,0,w,h); g.strokeStyle = "#ffffff20"; g.lineWidth = 1; for (let i = 0; i < 30; i++) { g.strokeRect(i*24,-2,24,h + 4); g.strokeRect(-2,i*24,w + 4,24); }
      g.strokeStyle = "#e6f1ff"; g.lineWidth = 5; g.strokeRect(40,70,230,220); g.strokeRect(270,110,160,140); g.lineWidth = 3; g.strokeRect(56,86,90,60); g.strokeRect(56,226,120,48); for (let i = 0; i < 5; i++) g.strokeRect(166,90 + i*30,60,18); g.lineWidth = 6; g.beginPath(); g.arc(270,180,30,0,7); g.stroke();
      titre(g, "BANQUE MERIDIAN",w/2,38,40, "#e6f1ff",400); g.strokeStyle = "#ff5a44"; g.lineWidth = 7; g.beginPath(); g.arc(270,180,50,0,7); g.moveTo(90,330); g.lineTo(120,200); g.lineTo(212,182); g.stroke(); titre(g, "ICI",350,180,54, "#ff7a62");
    }),
    casino: affiche("#4a1440", "#d9a441",(g,w) => { titre(g, "LES SEPT",w/2,62,58, "#f5dfa0"); titre(g, "LARMES",w/2,116,66, "#f5dfa0"); g.fillStyle = "#6fc4ff"; for (let i = 0; i < 7; i++) { const a = PI + (i + 0.5)/7*PI; larme(g,w/2 + Math.cos(a)*78,262 + Math.sin(a)*92,19); } titre(g, "CASINO",w/2,296,46, "#fff6dc"); }),
    char: affiche("#e8d3a0",null,(g,w) => { g.fillStyle = "#c22c1e"; g.fillRect(0,0,w,92); titre(g, "JOSÉPHINE",w/2,50,62, "#fff6dc"); g.fillStyle = "#3d4a2c"; g.fillRect(44,212,168,30); g.fillRect(78,172,94,42); g.fillRect(160,184,84,11); g.fillStyle = "#23281a"; g.beginPath(); g.roundRect(34,238,188,34,17); g.fill(); g.fillStyle = "#6b7250"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(54 + i*30,255,11,0,7); g.fill(); } titre(g, "5 000 000 $",w/2,310,48, "#14231b"); }),
    melon: affiche("#f4e6c0", "#2f6b3f",(g,w) => { titre(g, "MELON FRAIS",w/2,56,46, "#2f6b3f"); g.fillStyle = "#2f7a3f"; g.beginPath(); g.arc(w/2,150,92,0,PI); g.fill(); g.fillStyle = "#e9f3cf"; g.beginPath(); g.arc(w/2,150,80,0,PI); g.fill(); g.fillStyle = "#e0402e"; g.beginPath(); g.arc(w/2,150,72,0,PI); g.fill(); g.fillStyle = "#1c120c"; for (const [x,y] of [[90,168],[128,176],[166,168],[108,196],[148,196]]) { g.beginPath(); g.ellipse(x,y,5,8,0,0,7); g.fill(); } titre(g, "LIVRÉ LA NUIT",w/2,294,40, "#c22c1e"); }),
    silence: affiche("#f2c230", "#14231b",(g,w) => { g.fillStyle = "#14231b"; g.beginPath(); g.moveTo(w/2,44); g.lineTo(208,176); g.lineTo(48,176); g.fill(); titre(g, "!",w/2,132,108, "#f2c230"); titre(g, "ON TRAVAILLE",w/2,226,50, "#14231b"); titre(g, "Ferme la porte",w/2,282,40, "#14231b"); }),
    garage: affiche("#0f3527", "#f2cf74",(g,w) => { titre(g, "CLÉ D’OR",w/2,70,68, "#f2cf74"); g.strokeStyle = "#f2cf74"; g.lineWidth = 15; g.beginPath(); g.arc(w/2,160,32,0,7); g.moveTo(w/2,192); g.lineTo(w/2,280); g.moveTo(w/2,262); g.lineTo(w/2 + 34,262); g.moveTo(w/2,234); g.lineTo(w/2 + 26,234); g.stroke(); }),
    photo: [["#35584a", "#d9b98a"],["#5a3a2a", "#c9c2ac"],["#22384a", "#e8a05a"]].map(([a,b]) => vignette(120,140,(g,w,h) => { g.fillStyle = "#fbf5e6"; g.fillRect(0,0,w,h); g.fillStyle = a; g.fillRect(9,9,w - 18,96); g.fillStyle = b; g.fillRect(28,46,62,59); g.fillStyle = "#00000055"; g.fillRect(48,66,22,39); g.fillStyle = "#1c2f4a"; g.fillRect(24,118,70,5); })),
    chiffres: ["1", "2", "3", "4"].map(t => vignette(300,420,(g,w,h) => { titre(g,t,w/2,h/2 + 20,480, "#f5dfa0",290); g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${alea(0.2, 0.9)})`; g.beginPath(); g.arc(alea()*w,alea()*h,alea(1,6),0,7); g.fill(); } })),
    trous: vignette(420,260,(g,w,h) => { g.fillStyle = "#b98d58"; g.fillRect(0,0,w,h); g.fillStyle = "#5a3d20"; for (let y = 13; y < h; y += 20) for (let x = 13; x < w; x += 20) { g.beginPath(); g.arc(x,y,2.6,0,7); g.fill(); } }),
    copie: etiquette("COPIEUR",200,44,36, "#14231b"),pack: etiquette("LE PACK",420,180,150, "#7a1a10"),fragile: etiquette("FRAGILE",220,70,56, "#fff6dc", "#c22c1e"),
    net: etiquette(".NET 6",320,210,122, "#14231b", "#fff6dc"),tonnes: etiquette("2 T",160,90,84, "#14231b"),libre: etiquette("CHAMBRES LIBRES",420,84,62, "#6dffa6", "#07150f")
  };
  const NOMS = { Saves: 118,Copie: 118, "Schedule I": 112,MelonLoader: 86,Mods: 118,Plugins: 118,UserLibs: 112, "version.dll": 78, "Schedule I.exe": 70,DLL: 110,JEU: 110 };
  for (const [n,s] of Object.entries(NOMS)) A[n] = etiquette(n,400,124,s,n === "DLL" || n === "JEU" ? "#ffffff" : "#14231b");

  // ---- Assemblage : couleurs aux sommets, un maillage par matiere ----

  const lueurM = new THREE.MeshBasicMaterial({ vertexColors: true,toneMapped: false });
  const std = (i,roughness,metalness,more) => eclaire(new THREE.MeshStandardMaterial({ roughness,metalness,...more }),i);
  const coin = posts.map((_,i) => { const m = (r,k,more) => std(i,r,k,{ vertexColors: true,...more }); return { mat: m(0.86,0),laque: m(0.34,0.05),metal: m(0.32,0.85),use: m(0.55,0.22,{ map: usure }),bois: m(0.55,0,{ map: fil }),papier: m(0.8,0,{ map: planche,transparent: true,depthWrite: false,polygonOffset: true,polygonOffsetFactor: -2,polygonOffsetUnits: -2 }),lueur: lueurM }; });
  let tas = {},ici = new THREE.Matrix4();
  const pose = (fam,geo,hex,x = 0,y = 0,z = 0,rx = 0,ry = 0,rz = 0,s = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(),p = g.attributes.position,n = p.count,c = new Float32Array(n*3);
    if (fam !== "papier") for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a);
    if (fam === "use" || fam === "bois") { // image a plat sur chaque face, le fil suit la longueur
      g.computeBoundingBox();
      const t = g.boundingBox.getSize(V()).toArray(),long = t.indexOf(Math.max(...t)),nn = g.attributes.normal,uv = new Float32Array(n*2),o = alea(),o2 = alea();
      for (let i = 0; i < n; i += 3) {
        const a = [0,1,2].map(k => Math.abs(nn.getComponent(i,k) + nn.getComponent(i + 1,k) + nn.getComponent(i + 2,k))),axes = [0,1,2].filter(k => k !== a.indexOf(Math.max(...a)));
        if (axes[1] === long) axes.reverse();
        for (let k = i; k < i + 3; k++) { uv[k*2] = p.getComponent(k,axes[0])*0.4 + o; uv[k*2 + 1] = p.getComponent(k,axes[1])*0.4 + o2; }
      }
      g.setAttribute("uv",new THREE.BufferAttribute(uv,2));
    }
    teinte.set(hex);
    for (let i = 0; i < n; i++) c.set([teinte.r,teinte.g,teinte.b],i*3);
    g.setAttribute("color",new THREE.BufferAttribute(c,3));
    d.position.set(x,y,z); d.rotation.set(rx,ry,rz); d.scale.setScalar(s); d.updateMatrix();
    g.applyMatrix4(M.multiplyMatrices(ici,d.matrix));
    (tas[fam] ||= []).push(g);
  };
  const [mat,laque,metal,use,bois,lueur] = ["mat", "laque", "metal", "use", "bois", "lueur"].map(f => (...a) => pose(f,...a));
  const colle = (r,w,h,x,y,z,rx = 0,ry = 0,rz = 0,hex = 0xffffff) => { const g = new THREE.PlaneGeometry(w,h),u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i,mix(r[0],r[2],u.getX(i)),mix(r[1],r[3],u.getY(i))); pose("papier",g,hex,x,y,z,rx,ry,rz); };
  const coule = (parent,i,ombre = true) => { for (const [f,l] of Object.entries(tas)) { parent.add(part(mergeGeometries(l),coin[i][f],0,0,0,ombre && f !== "lueur" && f !== "papier")); l.forEach(g => g.dispose()); } tas = {}; return parent; };
  const boite = (w,h,p) => new THREE.BoxGeometry(w,h,p),tube = (bas,haut,h,n = 18) => new THREE.CylinderGeometry(haut,bas,h,n),bille = (r,n = 14) => new THREE.SphereGeometry(r,n,Math.round(n*0.7));
  const barre = (r,r2,l,n = 22) => new THREE.CylinderGeometry(r2,r,l,n).rotateX(PI/2),tore = (r,e,n = 32,a = 8,arc = TAU) => new THREE.TorusGeometry(r,e,a,n,arc);
  const forme = pts => new THREE.Shape(pts.map(([x,y]) => new THREE.Vector2(x,y)));
  const relief = (s,ep,b = 0.01,n = 1) => new THREE.ExtrudeGeometry(s,{ depth: ep,bevelEnabled: b > 0,bevelSize: b,bevelThickness: b,bevelSegments: n,curveSegments: 10 });
  const bloc = (w,h,p,r = 0.03,n = 2) => relief(forme([[-w/2 + r,-h/2 + r],[w/2 - r,-h/2 + r],[w/2 - r,h/2 - r],[-w/2 + r,h/2 - r]]),Math.max(0.001,p - r*2),r,n).translate(0,0,r - p/2);
  const coussin = (w,h,p,c,r = 0.02) => { const s = new THREE.Shape(),x = w/2 - r,y = h/2 - r; s.moveTo(-x + c,-y); s.lineTo(x - c,-y); s.quadraticCurveTo(x,-y,x,-y + c); s.lineTo(x,y - c); s.quadraticCurveTo(x,y,x - c,y); s.lineTo(-x + c,y); s.quadraticCurveTo(-x,y,-x,y - c); s.lineTo(-x,-y + c); s.quadraticCurveTo(-x,-y,-x + c,-y); return relief(s,Math.max(0.001,p - r*2),r,2).translate(0,0,r - p/2); };
  const tourne = (pts,n = 24) => new THREE.LatheGeometry(pts.map(([x,y]) => new THREE.Vector2(x,y)),n);
  const cadre = (f,hex,x0,y0,x1,y1,z,l = 0.03,p = 0.03) => { for (const y of [y0,y1]) f(boite(x1 - x0 + l,l,p),hex,(x0 + x1)/2,y,z); for (const x of [x0,x1]) f(boite(l,y1 - y0 - l,p),hex,x,(y0 + y1)/2,z); };
  const vis = (x,y,z,r = 0.04,hex = OR) => { metal(barre(r*1.35,r*1.3,r*0.3,10),hex,x,y,z); metal(barre(r,r*0.9,r*0.9,6),hex,x,y,z + r*0.5); };
  const cable = (pts,r,hex,f = mat,n = 28) => f(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))),n,r,6),hex);
  const ADD = { blending: THREE.AdditiveBlending,fog: false,toneMapped: false,transparent: true,depthWrite: false };
  const quads = (liste,more) => {
    const g = mergeGeometries(liste.map(([x,y,z,w,h,hex,sol]) => { const q = new THREE.PlaneGeometry(w,h); if (sol) q.rotateX(-PI/2); q.translate(x,y,z); teinte.set(hex); q.setAttribute("color",new THREE.Float32BufferAttribute(Array(4).fill([teinte.r,teinte.g,teinte.b]).flat(),3)); return q; }));
    return new THREE.Mesh(g,new THREE.MeshBasicMaterial({ map: halo,vertexColors: true,transparent: true,depthWrite: false,...more }));
  };
  const penombre = (i,x,y,z,w,h) => posts[i].add(quads([[x,y,z,w,h,0]],{ map: pied,fog: false })); // le cote ou se lit le texte reste dans l'ombre
  const ombres = (i,l) => posts[i].add(quads(l.map(([x,z,w,h]) => [x,0.012,z,w,h,0,1]),{ map: pied }));

  const OR = 0xd9a441,OR2 = 0xa87426,ACIER = 0xb4c0ba,ACIER2 = 0x59675f,SOMBRE = 0x27332d,NOIR = 0x141a17,BOIS = 0x8a5a34,BOIS2 = 0x55341b,ROUGE = 0xb3261a,CREME = 0xe9dcb4,JAUNE = 0xe8b52c,VERT = 0x2f6b50,CARTON = 0xb98b58;

  // Objets communs.
  const carton = (x,y,z,w,h,p,ry = 0,hex = CARTON) => { ici.makeRotationY(ry).setPosition(x,y,z); mat(bloc(w,h,p,0.02,1),hex,0,h/2,0); mat(boite(0.12,h + 0.006,p + 0.008),0xd9b988,0,h/2,0); mat(boite(w*0.3,h*0.2,0.01),0xf0e4c8,-w*0.24,h*0.62,p/2 + 0.004); ici.identity(); };
  const baril = (x,z,hex,y = 0) => { use(tube(0.46,0.46,1.36,26),hex,x,y + 0.7,z); for (const h of [0.03,0.48,0.92,1.37]) use(tore(0.462,0.03,26,6),hex,x,y + h,z,PI/2); mat(tube(0.42,0.42,0.02),0x101512,x,y + 1.385,z); metal(tube(0.06,0.06,0.05,10),ACIER2,x + 0.22,y + 1.41,z); };
  const caisse = (x,y,z,s,ry = 0) => { ici.makeRotationY(ry).setPosition(x,y,z); for (let i = 0; i < 5; i++) bois(boite(s*0.96,s*0.185,s*0.96),i % 2 ? BOIS : 0x7b4f2d,0,s*(0.1 + i*0.2),0); for (const a of [-1,1]) for (const b of [-1,1]) bois(boite(s*0.11,s,s*0.11),BOIS2,a*s*0.46,s/2,b*s*0.46); for (const h of [0.055,0.945]) for (const a of [-1,1]) bois(boite(s,s*0.11,0.05),BOIS2,0,s*h,a*s*0.49); ici.identity(); };
  const suspension = (i,x,y,z,hex) => { // abat-jour d'usine, au bout de son fil
    const g = new THREE.Group(); g.position.set(x,y + 4,z);
    mat(tube(0.018,0.018,4,6),NOIR,0,-2,0); metal(tube(0.1,0.07,0.2),ACIER2,0,-4,0); laque(tourne([[0.6,-0.42],[0.58,-0.36],[0.4,-0.16],[0.14,-0.04],[0.1,0.02]]),hex,0,-4,0); lueur(tourne([[0.1,-0.06],[0.38,-0.19],[0.56,-0.39]]),0xffe9bd,0,-4,0); lueur(bille(0.13),0xfff6dd,0,-4.32,0); metal(tore(0.6,0.02,36,6),OR,0,-4.42,0,PI/2);
    coule(g,i,false); const f = new THREE.Mesh(new THREE.PlaneGeometry(5.4,4.4),voileM); f.position.y = -6.5; g.add(f); posts[i].add(g); return g;
  };
  const voileM = new THREE.MeshBasicMaterial({ ...ADD,map: paint(128,128,(g,w,h) => { for (let y = 0; y < h; y++) { const k = y/h,l = mix(0.11,0.5,k)*w,c = g.createLinearGradient(w/2 - l,0,w/2 + l,0),f = 0.3*(1 - k) ** 1.5; for (const [t,a] of [[0,0],[0.25,0.35],[0.5,1],[0.75,0.35],[1,0]]) c.addColorStop(t, `rgba(255,214,140,${(a * f).toFixed(3)})`); g.fillStyle = c; g.fillRect(0,y,w,1); } }) });

  // ---- La coque : planchers, murs, poutres, tuyaux ----

  const FOND = -5.2;
  {
    const plan = (i,w,h,x,y,z,map,rough,sol) => { const m = part(new THREE.PlaneGeometry(w,h),std(i,rough,0.04,{ map }),x,y,z); if (sol) m.rotation.x = -PI/2; m.castShadow = false; m.renderOrder = 2; posts[i].add(m); return m; };
    const brique = mur(64,25.6,0,["#7a3f2a", "#874a32", "#6d3623", "#93563b", "#5f2f1f"], "#3a2a22",[320, "#245040"], "#cdb67c");
    const crepi = mur(256,128,0,["#24484a", "#264c4d", "#214446"], "#183536",[300, "#16302f"], "#c98a4a"),blocs = mur(128,64,0,["#6f7a70", "#78837a", "#687369"], "#4a544c",[256, "#c99a2a"], "#14231b");
    const mural = (i,x0,x1,t) => { const m = t.clone(); carreaux(m,(x1 - x0)/8,1); m.needsUpdate = true; plan(i,x1 - x0,9,(x0 + x1)/2,4.5,FOND,m,0.85); };
    mural(0,-30,10,brique); mural(1,-10,10,crepi); mural(2,-10,10,blocs);
    const bois1 = t => { const m = planches.clone(); carreaux(m,t/5,6.8); m.needsUpdate = true; return m; };
    plan(0,40,34,-10,0,11.8,bois1(40),0.5,true); plan(1,20,34,0,0,11.8,bois1(20),0.5,true);
    plan(2,20,34,0,0,11.8,carreaux(beton("#5d655c",["#7a837a55", "#3a423a66", "#8a7a5a2a"]),2.5,4.25),0.42,true);
    plan(3,60,60,20,-0.012,2,carreaux(beton("#2b3338",["#3a444a66", "#1b212677", "#454f5533"]),9,9),0.32,true);
    for (const [i,x] of [[0,10],[1,10],[2,10]]) { // poteaux d'acier entre les coins
      const mince = i < 2;
      use(boite(mince ? 0.3 : 0.7,9,mince ? 3 : 7),i === 2 ? 0x7a3f2a : 0x3a4a42,x,4.5,mince ? FOND + 1.5 : FOND + 3.5);
      for (const s of [-1,1]) use(bloc(0.5,9,0.08,0.01),0x4a5a50,x,4.5,(mince ? -1.95 : 2) + s*0.2); use(boite(0.1,9,0.36),0x4a5a50,x,4.5,mince ? -1.95 : 2);
      for (let k = 0; k < 6; k++) laque(boite(0.52,0.14,0.5),k % 2 ? NOIR : JAUNE,x,0.1 + k*0.2 - 0.03,mince ? -1.95 : 2);
      coule(posts[i],i);
    }
    for (const i of [0,1,2]) {
      const a = i ? -10 : -30,l = 10 - a,c = (a + 10)/2;
      for (const [y,r,h,z] of [[6.7,0.11,ACIER2,0.3],[7.05,0.07,OR2,0.26],[7.35,0.05,ROUGE,0.22]]) { use(tube(r,r,l,12),h,c,y,FOND + z,0,0,PI/2); for (let x = a + 2; x < 10; x += 4) use(tube(r*1.5,r*1.5,0.16,12),h,x + y % 1,y,FOND + z,0,0,PI/2); }
      for (let x = a + 5; x < 10; x += 5) { bois(boite(0.34,0.5,14),BOIS2,x,8.1,1.6); } bois(boite(l,0.34,0.4),BOIS2,c,7.9,-1.4); bois(boite(l,0.26,0.12),BOIS2,c,0.13,FOND + 0.06);
      coule(posts[i],i,false);
    }
  }

  // ---- Pieces des petites scenes ----

  const COINS = 0.09;
  function folder(i,name,color,dark,ouvre) {
    const g = new THREE.Group(),front = new THREE.Group();
    mat(coussin(1.5,1.02,0.05,COINS),dark,0,0.51,-0.12); mat(coussin(0.6,0.26,0.05,0.07),dark,-0.41,1.06,-0.12); mat(boite(0.44,0.1,0.012),0xfff6dc,-0.41,1.1,-0.09);
    for (const [x,y,z,r,h] of [[0.04,0.52,-0.085,0.02,0xfffaf0],[-0.03,0.5,-0.06,-0.025,0xf0e8d4],[0.02,0.48,-0.035,0.012,0xfffaf0]]) mat(boite(1.34,0.96,0.012),h,x,y,z,0,0,r);
    mat(boite(1.46,0.05,0.14),dark,0,0.025,-0.05);
    if (ouvre) coule(g,i);
    mat(coussin(1.5,0.86,0.05,COINS),color,0,0.43,0.005); mat(boite(1.24,0.4,0.014),0xfff6dc,0,0.42,0.034); mat(boite(1.24,0.03,0.018),ROUGE,0,0.6,0.034); metal(boite(0.3,0.05,0.02),OR,0.44,0.8,0.035);
    colle(A[name],1.2,0.37,0,0.4,0.045);
    coule(ouvre ? front : g,i);
    g.add(front); g.userData.front = front;
    return g;
  }
  function file(i,name,lettres,color) {
    const g = new THREE.Group();
    mat(relief(forme([[-0.47,0],[0.47,0],[0.47,0.9],[0.24,1.14],[-0.47,1.14]]),0.04,0.006),0xfff9e8,0,0,-0.02); mat(relief(forme([[0.24,1.14],[0.24,0.9],[0.47,0.9]]),0.02,0.004),0xd8ccae,0,0,0.02); laque(boite(0.95,0.38,0.06),color,0,0.66,0); for (const y of [0.98,0.9]) mat(boite(0.5,0.03,0.055),0xc9bfa4,-0.14,y,0);
    colle(A[lettres],0.9,0.28,0,0.66,0.034); colle(A[name],0.88,0.27,0,0.28,0.03);
    return coule(g,i);
  }
  function badge(i,x,y,z) { // une pastille verte dit que l'etape est finie
    const g = new THREE.Group();
    metal(barre(0.52,0.52,0.1,40),OR); laque(barre(0.46,0.46,0.14,40),0x2f9a54); lueur(relief(forme([[-0.27,0.02],[-0.17,0.12],[-0.06,0.01],[0.18,0.27],[0.28,0.17],[-0.06,-0.19]]),0.03,0.008),0xffffff,0,-0.03,0.07);
    g.position.set(x,y,z);
    return coule(g,i,false);
  }
  const popIn = (g,k) => { g.visible = k > 0.001; g.scale.setScalar(Math.max(0.001,k*(1 + 0.35*Math.sin(k*PI)))); };

  // ---- 1. La copie des sauvegardes entre au coffre ----

  const one = {};
  {
    const g = posts[0];
    // Au fond : l'etabli, le panneau d'outils, le tableau du plan.
    colle(A.chiffres[0],1.75,2.45,0.1,4.55,FOND + 0.02,0,0,0,0xc8c8c8);
    bois(bloc(4.7,0.16,1.5,0.03),BOIS,-3.2,1.5,-4.3); for (const x of [-5.35,-1.05]) for (const z of [-4.9,-3.7]) bois(boite(0.18,1.44,0.18),BOIS2,x,0.72,z); bois(boite(4.5,0.1,1.2),BOIS2,-3.2,0.42,-4.3); bois(boite(4.4,0.24,0.08),BOIS2,-3.2,1.3,-3.62);
    mat(bloc(4.2,2.4,0.08,0.02),0xb98d58,-3.2,3.5,FOND + 0.08); colle(A.trous,4.1,2.3,-3.2,3.5,FOND + 0.125); cadre(bois,BOIS2,-5.32,2.28,-1.08,4.72,FOND + 0.12,0.12,0.12);
    { const Z = FOND + 0.17,P = (x,y) => [x,y,Z];
      bois(boite(0.08,0.9,0.06),BOIS,...P(-4.95,3.5)); metal(bloc(0.46,0.16,0.14,0.02),ACIER2,...P(-4.95,4),0,0,0.05);
      metal(relief(forme([[0,0],[1.2,0.1],[1.2,0.2],[0,0.42]]),0.015,0.004),ACIER,...P(-4.5,3.92)); laque(bloc(0.34,0.44,0.07,0.04),ROUGE,...P(-4.42,4.12));
      [0.62,0.52,0.42,0.34].forEach((l,k) => { const x = -2.85 + k*0.24; metal(boite(0.07,l,0.03),ACIER,...P(x,4.28 - l/2)); metal(tore(0.065,0.025,14,6,4.6),ACIER,...P(x,4.34),0,0,1.1 + PI/2); metal(tore(0.05,0.02,14,6),ACIER,...P(x,4.24 - l)); });
      [ROUGE,JAUNE,0x2f6fa8,VERT,ROUGE].forEach((h,k) => { const x = -4.5 + k*0.2; laque(tube(0.045,0.04,0.26,10),h,...P(x,3.3)); metal(tube(0.014,0.014,0.34,6),ACIER,...P(x,3.02)); });
      laque(tore(0.2,0.05,26,8),0x2a2f2c,...P(-3.1,3.02)); laque(tore(0.16,0.07,26,8),JAUNE,...P(-2.55,3.02)); for (const s of [-1,1]) { laque(boite(0.055,0.5,0.05),ROUGE,...P(-1.95 + s*0.08,2.86),0,0,s*0.18); metal(boite(0.06,0.22,0.05),ACIER2,...P(-1.95 - s*0.02,3.2),0,0,s*-0.12); } bois(boite(1,0.12,0.06),OR,...P(-1.75,3.55)); lueur(boite(0.16,0.05,0.07),0xa8f060,...P(-1.75,3.55)); }
    use(bloc(0.86,0.36,0.42,0.03),ROUGE,-4.7,1.78,-4.4,0,0.2); metal(tore(0.14,0.02,16,6,PI),ACIER,-4.7,1.96,-4.4,0,0.2); use(bloc(0.3,0.24,0.5,0.03),0x37665a,-1.4,1.7,-3.9); metal(boite(0.34,0.26,0.06),ACIER2,-1.4,1.74,-3.6); metal(tube(0.02,0.02,0.5,8),ACIER,-1.4,1.62,-3.45,0,0,PI/2); for (const [x,h] of [[-3.9,0xd8c48a],[-3.65,0xc9d8cf],[-3.42,0xd8a48a]]) { laque(tube(0.1,0.1,0.24,14),h,x,1.7,-4.6); metal(tube(0.105,0.105,0.05,14),ACIER2,x,1.84,-4.6); } carton(-3.4,0.47,-4.3,0.8,0.6,0.7,0.1); carton(-2.4,0.47,-4.3,0.7,0.5,0.7,-0.15,0xa87a48); baril(-6.5,-4.2,0x2f5d78);
    mat(bloc(3.3,2.3,0.08,0.02),0xc79a62,5.1,3.7,FOND + 0.08); cadre(bois,BOIS2,3.44,2.54,6.76,4.86,FOND + 0.12,0.13,0.12);
    colle(A.plan,1.7,1.22,4.55,3.95,FOND + 0.14,0,0,0.02); A.photo.forEach((r,k) => colle(r,0.46,0.54,5.85 + (k % 2)*0.46,4.36 - k*0.52,FOND + 0.15,0,0,[0.1,-0.08,0.06][k])); colle(A.garage,0.6,0.8,4.05,3,FOND + 0.145,0,0,-0.04);
    for (const [a,b] of [[[4.6,4.05],[5.85,4.5]],[[4.6,4.05],[6.3,3.98]],[[5.85,4.5],[6.3,3.98]],[[4.6,4.05],[5.85,3.46]]]) mat(boite(Math.hypot(b[0] - a[0],b[1] - a[1]),0.016,0.012),0xe0301e,(a[0] + b[0])/2,(a[1] + b[1])/2,FOND + 0.19,0,0,Math.atan2(b[1] - a[1],b[0] - a[0])); for (const [x,y] of [[4.6,4.05],[5.85,4.5],[6.3,3.98],[5.85,3.46]]) laque(bille(0.035,8),ROUGE,x,y,FOND + 0.2);
    // A droite : un classeur et des boites. A gauche, dans l'ombre : un rayonnage et des barils.
    for (const [x,h] of [[4.1,0x4a6a5a],[5.12,0x3f5c4e]]) { use(bloc(0.96,1.9,0.9,0.03),h,x,0.95,-4.5); for (let k = 0; k < 3; k++) { use(bloc(0.84,0.54,0.05,0.02),h,x,0.36 + k*0.6,-4.03); metal(boite(0.3,0.04,0.05),OR,x,0.46 + k*0.6,-3.98); mat(boite(0.26,0.11,0.03),0xfff6dc,x,0.3 + k*0.6,-3.995); } } carton(4.2,1.9,-4.5,0.8,0.5,0.7,0.12); carton(5.2,1.9,-4.5,0.6,0.36,0.6,-0.2,0xa87a48); carton(6.5,0,-4,1,0.8,0.9,0.2); carton(6.6,0.8,-4,0.8,0.6,0.8,-0.1,0xa87a48); carton(5.7,0,-2.9,0.8,0.6,0.7,0.5);
    for (const x of [-11.4,-7.6]) for (const z of [-4.9,-4]) metal(boite(0.09,4.2,0.09),ACIER2,x,2.1,z); for (const y of [0.3,1.5,2.7,3.9]) use(boite(3.9,0.07,1.05),0x4a5a52,-9.5,y,-4.45); for (let k = 0; k < 9; k++) { const y = [0.34,1.54,2.74][Math.floor(k/3)],x = -10.8 + (k % 3)*1.25; if (k % 4 === 1) for (const o of [-0.25,0.25]) laque(tube(0.2,0.2,0.5,16),[0x8a3a2a,0x3a6a8a][o > 0 ? 1 : 0],x + o,y + 0.25,-4.4); else if (k % 2) use(bloc(0.95,0.5,0.8,0.04),[VERT,0x2f5d78,0x8a5a24][k % 3],x,y + 0.26,-4.4); else carton(x,y,-4.4,0.9,0.62,0.8,alea(-0.1,0.1)); } baril(-12.6,-4,0x7a3a22); baril(-13.7,-4.3,0x2f5d48); caisse(-13.2,0,-2.6,1.1,0.3);
    // Le copieur.
    use(coussin(1.96,1.22,1.34,0.08),CREME,-2.4,0.69,0.2); use(boite(1.86,0.12,1.26),0x3f4a44,-2.4,0.07,0.2); for (const y of [0.4,0.78]) { use(bloc(1.76,0.31,0.06,0.02),0xd8c99c,-2.4,y,0.88); mat(boite(0.44,0.06,0.03),0x6a6250,-2.4,y + 0.05,0.92); } use(coussin(2.04,0.16,1.42,0.06),0xf4ead0,-2.4,1.36,0.2); lueur(boite(1.36,0.012,0.96),0x8fd6cf,-2.6,1.445,0.16);
    use(bloc(0.42,0.07,0.8,0.02),0x3f4a44,-1.62,1.47,0.36,0.05); lueur(boite(0.28,0.02,0.2),0x8df0b0,-1.62,1.512,0.18); for (let k = 0; k < 6; k++) laque(boite(0.07,0.04,0.07),k === 5 ? 0x3fa85f : 0xf4ead0,-1.72 + (k % 3)*0.1,1.51,0.44 + Math.floor(k/3)*0.12); ici.makeRotationX(-0.2).setPosition(-2.55,1.45,-0.44); use(coussin(1.6,1.2,0.1,0.07),CREME,0,0.6,-0.06); mat(boite(1.44,1.04,0.02),0xf8f3e4,0,0.6,0); ici.identity(); mat(boite(0.9,0.02,0.4),0xfffaf0,-3.55,1.02,0.3,0,0,-0.16); use(boite(0.6,0.05,0.9),0xd8c99c,-3.6,0.97,0.3,0,0,-0.16); cable([[-3.3,0.3,-0.4],[-3.9,0.04,-0.7],[-4.4,0.04,-2.6],[-4.9,0.5,-5]],0.035,NOIR); colle(A.copie,0.6,0.13,-2.95,1.16,0.89);
    // Le coffre, sur sa palette.
    const X = 1.35,W = 2.7,H = 2.7,D = 1.9,e = 0.2,Y = 0.3;
    for (const z of [-0.8,0,0.8]) bois(boite(3,0.12,0.3),BOIS2,X,0.07,z); for (let k = 0; k < 7; k++) bois(boite(0.36,0.08,2.2),BOIS,X - 1.32 + k*0.44,0.17,0);
    use(bloc(W,H,e,0.04),VERT,X,H/2 + Y,-D/2); for (const s of [-1,1]) { use(bloc(e,H,D,0.04),VERT,X + s*(W/2 - e/2),H/2 + Y,0); use(bloc(W,e,D,0.04),VERT,X,H/2 + Y + s*(H/2 - e/2),0); for (const t of [-1,1]) { metal(bloc(0.3,0.3,0.05,0.015),0xf0bf5c,X + s*1.21,H/2 + Y + t*1.21,D/2 + 0.01); vis(X + s*1.21,H/2 + Y + t*1.21,D/2 + 0.035,0.04,ACIER); } }
    for (let k = 0; k < 16; k++) { const x = X - 0.86 + (k % 4)*0.573,y = H/2 + Y - 0.86 + (k >> 2)*0.573; mat(bloc(0.565,0.565,0.1,0.045),0x7e2a20,x,y,-D/2 + 0.13); if (k % 4 < 3 && k < 12) metal(bille(0.035,8),OR,x + 0.286,y + 0.286,-D/2 + 0.17); } metal(boite(W - 0.42,0.05,D - 0.4),ACIER2,X,1.95,-0.1); lueur(boite(W - 0.7,0.03,0.06),0xffe2a0,X,2.68,0.5); for (const x of [-0.75,-0.2,0.62]) for (let k = 0; k < (x > 0 ? 3 : 4); k++) { mat(bloc(0.44,0.13,0.3,0.01,1),0x9cc79a,X + x + alea(-0.02,0.02),2.05 + k*0.135,-0.2,0,alea(-0.1,0.1)); mat(boite(0.1,0.136,0.31),0xf5dfa0,X + x,2.05 + k*0.135,-0.2); } for (const x of [0.5,0.78,0.64]) metal(bloc(0.24,0.12,0.42,0.03),0xffc64a,X + x,x === 0.64 ? 0.68 : 0.56,-0.3);
    for (const y of [0.85,2.45]) metal(tube(0.1,0.1,0.5,18),OR,X + W/2 + 0.03,y,D/2 + 0.04);
    coule(g,0);
    one.door = new THREE.Group(); one.door.position.set(X + W/2,H/2 + Y,D/2 + 0.09); one.wheel = new THREE.Group();
    ici.makeTranslation(-W/2,0,0); use(bloc(W,H,0.2,0.05),VERT); use(bloc(W - 0.44,H - 0.44,0.06,0.03),0x3a7a5e,0,0,0.11); cadre(metal,OR,-1.02,-1.02,1.02,1.02,0.15,0.03,0.02); for (const s of [-1,1]) for (const t of [-1,1]) vis(s*1.18,t*1.18,0.11,0.05); metal(barre(0.24,0.22,0.1,30),ACIER,0.62,0.5,0.17); metal(barre(0.12,0.1,0.1,20),SOMBRE,0.62,0.5,0.25); for (let k = 0; k < 12; k++) mat(boite(0.012,0.05,0.01),NOIR,0.62 + Math.sin(k*PI/6)*0.19,0.5 + Math.cos(k*PI/6)*0.19,0.225,0,0,-k*PI/6); metal(bloc(1,0.3,0.03,0.01),OR,-0.42,0.72,0.16); colle(etiquette("SAUVEGARDES",400,100,80, "#14231b", "#e8c46a"),0.94,0.235,-0.42,0.72,0.182);
    use(bloc(W - 0.5,H - 0.5,0.08,0.02),0x8f9a94,0,0,-0.12); metal(boite(0.12,1.9,0.08),ACIER2,-0.72,0,-0.18); metal(boite(1.3,0.12,0.08),ACIER2,-0.1,0,-0.18);
    for (const y of [-0.7,0,0.7]) metal(tube(0.07,0.07,0.34,16),ACIER,-W/2 + 0.2,y,-0.12,0,0,PI/2); ici.identity(); coule(one.door,0);
    metal(tore(0.42,0.055,36,10),OR); for (let k = 0; k < 3; k++) metal(tube(0.035,0.035,0.84,10),OR,0,0,0,0,0,k*PI/3); metal(barre(0.13,0.11,0.16),OR); for (let k = 0; k < 6; k++) laque(bille(0.065,10),ROUGE,Math.sin(k*PI/3)*0.44,Math.cos(k*PI/3)*0.44,0.02); one.wheel.position.set(-W/2,-0.3,0.3); coule(one.wheel,0); one.door.add(one.wheel); g.add(one.door);
    one.first = folder(0, "Saves",0xf0d48c,0xc79a45); one.first.position.set(-2.55,1.47,-0.12); one.first.rotation.x = -0.16; one.first.scale.setScalar(1.12);
    one.copy = folder(0, "Copie",0xe5523f,0xa52a1b); one.ok = badge(0,X,3.75,0.6);
    one.raie = new THREE.Mesh(new THREE.PlaneGeometry(0.5,1.7),new THREE.MeshBasicMaterial({ ...ADD,map: halo,color: 0xbff6ff })); one.raie.position.set(-2.55,2.05,0.12);
    one.lampe = suspension(0,1.5,5.3,1,0x1d5a41);
    g.add(one.first,one.copy,one.ok,one.raie);
    penombre(0,-9.4,2.9,-3,11,9);
    ombres(0,[[-2.4,0.2,3.2,2.5],[X,0,4.4,3.4],[-3.2,-4.3,6,2.4],[4.8,-4.4,4,2],[-9.5,-4.4,5.4,2],[-13.2,-3.4,3.6,3]]);
    g.add(quads([[-3.2,4.3,FOND + 0.3,5,3.4,0x5a3512],[5.1,4.4,FOND + 0.3,4.4,3,0x4a2c10]],ADD));
  }
  one.run = t => {
    const k = seg(t,0.7,2.4),shut = seg(t,2.7,3.4),passe = clamp(t/0.8,0,1),f = Math.sin(passe*PI);
    one.raie.material.opacity = f*0.9; one.raie.position.x = mix(-3.35,-1.75,passe); force(0,5,f*9);
    one.copy.visible = k > 0 && shut < 1;
    one.copy.position.set(mix(-2.55,1.3,k),mix(1.47,0.52,k) + Math.sin(k*PI)*1.5,mix(-0.05,0.15,k) + Math.sin(k*PI)*1.4);
    one.copy.rotation.set(-0.16*(1 - k),Math.sin(k*PI)*0.5,0);
    one.copy.scale.setScalar(1.12);
    one.door.rotation.y = (1 - shut)*1.72;
    force(0,3,4*(1 - shut));
    one.wheel.rotation.z = seg(t,3.4,4.5)*9;
    popIn(one.ok,seg(t,4.5,4.9));
  };

  // ---- 2. La cartouche .NET 6 entre dans l'ordinateur ----

  const two = { shown: null };
  {
    const g = posts[1],BEIGE = 0xe4d6ae,BEIGE2 = 0xc7b88e,T = 0.95;
    colle(A.chiffres[1],1.6,2.24,3.5,5.35,FOND + 0.02,0,0,0,0xa0b0a8);
    // Le bureau.
    bois(bloc(6.6,0.14,2.8,0.04),BOIS,0,T - 0.07,0.35); metal(boite(6.62,0.03,0.03),OR2,0,T - 0.07,1.76); use(bloc(1.5,0.8,2.2,0.03),0x3f5c5a,2.3,0.41,0.3); for (const y of [0.2,0.44,0.68]) { use(bloc(1.36,0.2,0.05,0.015),0x4d6e6b,2.3,y,1.42); metal(boite(0.36,0.035,0.05),OR,2.3,y,1.47); } for (const z of [-0.7,1.4]) { bois(boite(0.16,0.86,0.16),BOIS2,-3,0.43,z); } bois(boite(0.1,0.12,2),BOIS2,-3,0.3,0.35); bois(boite(4.4,0.5,0.06),BOIS2,-0.9,0.62,-0.85);
    use(bloc(0.5,0.62,0.5,0.03),0x4a5a52,-2.2,0.31,0.7); mat(boite(0.9,0.1,0.34),NOIR,-0.7,0.06,0.7,0,0.2); for (let k = 0; k < 4; k++) lueur(boite(0.05,0.02,0.05),0xff5a3c,-1 + k*0.2,0.12,0.77 - k*0.04); for (const [x,z,h] of [[-0.9,0.7,NOIR],[-0.6,0.62,0x7a1a10],[-0.4,0.6,0x2f5d78]]) cable([[x,0.1,z],[x + 0.1,0.4,z + 0.25],[x - 0.2,0.3,0.2],[x,0.9,-0.75]],0.03,h);
    // L'ecran cathodique.
    ici.makeTranslation(-1.1,T,-0.1); use(tourne([[0.72,0],[0.72,0.07],[0.6,0.14],[0.34,0.18],[0.3,0.34]],28),BEIGE2,0,0,0); use(coussin(3.16,2.44,0.5,0.14,0.05),BEIGE,0,1.52,0); { const b = boite(2.8,2.1,1.2,1,1,1),p = b.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setXYZ(i,p.getX(i)*0.62,p.getY(i)*0.66,p.getZ(i)); b.computeVertexNormals(); use(b,BEIGE2,0,1.52,-0.8); } mat(coussin(2.84,1.92,0.06,0.12),0x1a211d,0,1.64,0.24); for (let k = 0; k < 4; k++) laque(barre(0.045,0.04,0.05,12),k ? BEIGE2 : ROUGE,0.9 + k*0.15,0.44,0.27); lueur(bille(0.025,8),0x6dffa6,-1.3,0.44,0.27); mat(boite(0.4,0.05,0.01),BEIGE2,-0.9,0.44,0.26); mat(boite(0.3,0.3,0.012),0xf5dfa0,-1.38,2.48,0.256,0,0,0.06); ici.identity();
    two.canvas = document.createElement("canvas"); two.canvas.width = 920; two.canvas.height = 600;
    two.map = new THREE.CanvasTexture(two.canvas); two.map.colorSpace = THREE.SRGBColorSpace; two.map.anisotropy = 4;
    const ecran = new THREE.PlaneGeometry(2.62,1.71,12,8),ep = ecran.attributes.position; for (let i = 0; i < ep.count; i++) ep.setZ(i,0.07*(1 - (ep.getX(i)/1.31) ** 2)*(1 - (ep.getY(i)/0.855) ** 2));
    const screen = new THREE.Mesh(ecran,new THREE.MeshBasicMaterial({ map: two.map,toneMapped: false })); screen.position.set(-1.1,T + 1.64,0.18);
    // Clavier, souris, tasse, disquettes, papiers.
    use(coussin(2.5,0.1,0.92,0.04),BEIGE,-1.2,T + 0.07,1.2,0.05); for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) if (r < 4 || c < 3 || c > 9) laque(bloc(0.135,0.07,0.13,0.012,1),r === 2 && c === 13 ? ROUGE : c === 0 || c === 13 ? BEIGE2 : 0xfaf3df,-2.29 + c*0.168,T + 0.15 - r*0.008,0.86 + r*0.165); laque(bloc(0.92,0.07,0.13,0.012,1),0xfaf3df,-1.28,T + 0.118,1.52);
    mat(coussin(0.9,0.02,0.8,0.01,0.005),0x14342a,0.62,T + 0.012,1.2); laque(bille(0.17,18).scale(0.8,0.5,1.15),BEIGE,0.62,T + 0.07,1.2); cable([[0.62,T + 0.06,1],[0.7,T + 0.04,0.6],[1.1,T + 0.04,0.2]],0.016,BEIGE2); laque(tube(0.15,0.17,0.34,20),ROUGE,-3,T + 0.17,0.9); laque(tore(0.1,0.025,16,6,PI),ROUGE,-3.16,T + 0.18,0.9,0,0,PI/2); mat(tube(0.14,0.14,0.01),0x2a160b,-3,T + 0.335,0.9); [ROUGE,0x2f5d78,0x14231b].forEach((h,k) => { laque(boite(0.34,0.03,0.34),h,3 - k*0.02,T + 0.02 + k*0.034,1.3,0,k*0.3); mat(boite(0.2,0.005,0.14),0xfff6dc,3 - k*0.02,T + 0.038 + k*0.034,1.36,0,k*0.3); }); mat(boite(0.5,0.012,0.66),0xfff6dc,-3,T + 0.01,0.15,0,0.3);
    // Au mur : etagere, affiches, tubes ; un serveur a gauche, une fenetre a droite.
    bois(bloc(4.4,0.1,0.8,0.02),BOIS,2.6,3.75,FOND + 0.42); for (const x of [0.8,4.4]) metal(boite(0.06,0.5,0.6),ACIER2,x,3.5,FOND + 0.32); use(bloc(1,0.62,0.42,0.04),0x8a4a2a,1.1,4.12,FOND + 0.42); lueur(boite(0.5,0.1,0.02),0xffc765,1.24,4.24,FOND + 0.64); mat(barre(0.16,0.16,0.03),NOIR,0.82,4.08,FOND + 0.64); metal(tube(0.01,0.01,0.8,5),ACIER,0.7,4.8,FOND + 0.4,0,0,0.3); [0x7a1a10,0x2f5d78,0xc9973f,0x2f6b50,0x4a1440,0xe9dcb4,0x7a1a10].forEach((h,k) => mat(boite(0.12,0.6 + (k % 3)*0.08,0.44),h,1.95 + k*0.145,4.1 + (k % 3)*0.04,FOND + 0.42,0,0,k === 6 ? -0.18 : 0)); carton(3.6,3.8,FOND + 0.42,0.7,0.5,0.5); carton(4.3,3.8,FOND + 0.42,0.5,0.4,0.5,0.2,0xa87a48);
    colle(A.silence,0.95,1.28,0.6,2.75,FOND + 0.03,0,0,0.03); colle(A.casino,1.05,1.41,3.3,2.5,FOND + 0.03,0,0,-0.03); colle(A.melon,0.95,1.28,-6.6,3.4,FOND + 0.03,0,0,0.04); colle(A.char,0.95,1.28,4.6,2.4,FOND + 0.03,0,0,0.02);
    use(bloc(1.7,4.4,1.3,0.04),0x1c2624,-5,2.2,-4.3); for (let k = 0; k < 9; k++) { use(bloc(1.46,0.36,0.06,0.015),k % 3 === 1 ? 0x33433f : 0x283532,-5,0.4 + k*0.45,-3.63); for (let j = 0; j < 5; j++) mat(boite(0.12,0.03,0.02),0x0a0f0d,-5.5 + j*0.15,0.4 + k*0.45,-3.59); metal(boite(0.04,0.26,0.06),ACIER2,-4.34,0.4 + k*0.45,-3.59); }
    for (const [x,h] of [[-5.3,NOIR],[-5,0x7a1a10],[-4.7,0x2f5d78]]) cable([[x,4.4,-4.3],[x + 0.1,5.6,-4.5],[x + 1.6,6.3,-4.7],[x + 5,6.4,-4.8]],0.045,h);
    cadre(bois,BOIS2,6.6,2.2,9.2,5,FOND + 0.08,0.18,0.16); mat(new THREE.PlaneGeometry(2.6,2.8),0x35608a,7.9,3.6,FOND + 0.03); for (let k = 0; k < 13; k++) mat(boite(2.5,0.13,0.03),0x51686a,7.9,2.38 + k*0.2,FOND + 0.13,0.6); use(bloc(1.9,1.1,1,0.03),0x33484a,8,0.55,-4.5); carton(7.6,1.1,-4.5,0.8,0.6,0.7,0.2); baril(5.6,-4.3,0x3a5a52);
    metal(bloc(4.6,0.12,0.36,0.03),0xd8d2bf,-0.6,6.32,-1.2); for (const x of [-2.4,1.2]) metal(tube(0.012,0.012,1.7,5),ACIER2,x,7.2,-1.2);
    coule(g,1);
    two.tube = new THREE.Mesh(tube(0.06,0.06,4.3,12).rotateZ(PI/2),new THREE.MeshBasicMaterial({ color: 0xe4fffa,toneMapped: false })); two.tube.position.set(-0.6,6.2,-1.2);
    // Neon : un sept et sa larme.
    two.neon = new THREE.Mesh(new THREE.PlaneGeometry(2.3,2.3),new THREE.MeshBasicMaterial({ ...ADD,map: paint(512,512,g => { g.lineJoin = g.lineCap = "round"; for (const [b,l,c,k] of [[46,13, "#ff3a22", "#3aa8ff"],[18,9, "#ff6a4a", "#7cc8ff"],[0,4, "#ffe6da", "#eaf8ff"]]) { g.shadowBlur = b; g.lineWidth = l; g.shadowColor = "#ff2a14"; g.strokeStyle = c; g.beginPath(); g.moveTo(110,130); g.lineTo(300,130); g.lineTo(190,390); g.stroke(); g.shadowColor = "#2a8cff"; g.strokeStyle = k; g.beginPath(); g.moveTo(355,210); g.bezierCurveTo(390,275,412,300,412,335); g.arc(355,335,57,0,PI); g.bezierCurveTo(298,300,320,275,355,210); g.stroke(); } }) })); two.neon.position.set(-2.7,4.75,FOND + 0.14);
    // La tour.
    two.tower = new THREE.Group(); two.tower.position.set(2.1,T,0); two.fan = new THREE.Group();
    use(coussin(1.3,2.2,1.9,0.07,0.03),BEIGE,0,1.12,0); mat(boite(1.2,0.05,1.8),NOIR,0,0.02,0); mat(boite(0.96,0.04,0.46),0x0a0f0d,0,2.215,0); cadre(metal,OR,-0.5,-0.25,0.5,0.25,0,0.04,0.04); { const l = tas.metal.slice(-4); for (const q of l) q.rotateX(-PI/2).translate(0,2.23,0); }
    for (const y of [1.98,1.72]) { use(bloc(1.06,0.2,0.04,0.015),BEIGE2,0,y,0.95); mat(boite(0.8,0.02,0.03),NOIR,-0.06,y,0.965); laque(boite(0.08,0.04,0.04),ROUGE,0.44,y - 0.05,0.97); } mat(barre(0.5,0.5,0.05,36),0x0d1411,0,0.72,0.95); metal(tore(0.5,0.04,40,8),OR,0,0.72,0.98); for (let k = 0; k < 4; k++) metal(boite(0.98,0.018,0.018),ACIER2,0,0.72,1.03,0,0,k*PI/4); laque(barre(0.08,0.07,0.05,18),0x3fa85f,0.42,1.38,0.96); for (let k = 0; k < 4; k++) mat(boite(0.03,0.9,1.1),BEIGE2,-0.655,1.1,0,0,0,0); for (let k = 0; k < 8; k++) mat(boite(0.02,0.05,1),0x8a7d5c,-0.665,0.75 + k*0.1,0); coule(two.tower,1);
    for (let k = 0; k < 7; k++) { ici.makeRotationZ(k*TAU/7); laque(boite(0.15,0.34,0.02),0xf5dfa0,0.03,0.24,0,0,0.6); } ici.identity(); laque(barre(0.12,0.1,0.06,18),ROUGE); coule(two.fan,1,false); two.fan.position.set(0,0.72,0.98);
    two.led = new THREE.MeshStandardMaterial({ color: 0x1d2a22,emissive: 0x3fe07a,emissiveIntensity: 0 }); two.tower.add(two.fan,part(mergeGeometries([-0.38,-0.24,-0.1].map(x => boite(0.09,0.06,0.03).translate(x,1.38,0.96))),two.led,0,0,0,false));
    // La cartouche.
    two.card = new THREE.Group(); laque(coussin(0.9,1.4,0.3,0.06,0.025),ROUGE,0,0.8,0); for (let k = 0; k < 5; k++) laque(boite(0.7,0.035,0.34),0x7d1710,0,1.3 + k*0.05 - 0.02,0); mat(coussin(0.76,0.56,0.02,0.05,0.006),0xfff6dc,0,0.92,0.155); for (let k = 0; k < 8; k++) metal(boite(0.06,0.16,0.2),OR,-0.31 + k*0.088,0.06,0); colle(A.net,0.72,0.47,0,0.92,0.172); coule(two.card,1);
    two.ok = badge(1,2.1,4.75,0.6);
    two.points = Array.from({ length: 27 },(_,k) => [-4.72 + (k % 3)*0.12,0.4 + Math.floor(k/3)*0.45,-3.585]); two.voyants = new THREE.InstancedMesh(boite(0.05,0.05,0.02),new THREE.MeshBasicMaterial({ toneMapped: false }),27); two.points.forEach((p,k) => { two.voyants.setMatrixAt(k,M.makeTranslation(...p)); two.voyants.setColorAt(k,teinte.set(0x3fe07a)); });
    g.add(screen,two.tube,two.neon,two.tower,two.card,two.ok,two.voyants);
    penombre(1,8.6,3,-3.1,8.6,8.4);
    ombres(1,[[0,0.4,8,3.8],[-5,-4.1,2.8,2.4],[8,-4.4,3.4,2]]);
    g.add(quads([[-1.1,T + 1.6,0.6,5.4,4.2,0x12382a],[-2.7,4.75,FOND + 0.1,5.6,5,0x5a1408],[-0.6,6.2,-1.1,6.4,1.5,0x3a6a62]],ADD));
  }
  two.draw = p => {
    if (p === two.shown) return;
    two.shown = p;
    const g = two.canvas.getContext("2d"),fini = p >= 100;
    g.fillStyle = "#0c2a24"; g.fillRect(0,0,920,600); g.fillStyle = "#12382f"; for (let y = 0; y < 600; y += 60) for (let x = (y/60 % 2)*60; x < 920; x += 120) g.fillRect(x,y,60,60);
    g.fillStyle = "#00000066"; g.fillRect(92,96,760,430); g.fillStyle = "#fff6dc"; g.fillRect(76,80,760,430); g.fillStyle = "#c22c1e"; g.fillRect(76,80,760,74); g.fillStyle = "#fff6dc"; for (const x of [740,786]) g.fillRect(x,102,30,30);
    g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = "600 40px Barlow, Arial"; g.fillText("Installation de .NET 6",104,131);
    g.font = `700 104px ${TITRE}`; g.fillStyle = "#14231b"; g.fillText(p < 0 ? "Prêt" : fini ? "Terminé" : "Installation",118,292); g.textAlign = "right"; if (p >= 0) g.fillText(p + " %",794,292);
    g.fillStyle = "#14231b26"; g.fillRect(118,340,676,72); g.fillStyle = fini ? "#2f9a54" : "#c22c1e"; for (let i = 0; i < 20; i++) if (p >= (i + 1)*5) g.fillRect(124 + i*33.4,346,28,60);
    g.fillStyle = "#14231b55"; g.fillRect(118,444,420,14); g.fillRect(118,470,300,14); g.fillStyle = "#00000022"; for (let y = 0; y < 600; y += 6) g.fillRect(0,y,920,2);
    two.map.needsUpdate = true;
  };
  two.run = t => {
    const k = seg(t,0.4,1.7);
    two.card.position.set(2.1,mix(5.6,2.42,k),0);
    two.card.rotation.set(0,(1 - k)*2.6,Math.sin(t*3)*0.05*(1 - k));
    const knock = t > 1.7 && t < 2.1 ? Math.sin((t - 1.7)*60)*0.03*(2.1 - t)/0.4 : 0,va = t > 1.8 ? 1 : 0;
    two.tower.position.y = 0.95 + Math.abs(knock); two.tower.rotation.z = knock*0.4;
    two.led.emissiveIntensity = va*2; force(1,3,va*1.1);
    two.fan.rotation.z = -Math.max(0,t - 1.8)*9;
    const p = t < 1.9 ? -1 : Math.round(seg(t,1.9,4.4)*100); two.draw(p); force(1,2,4,p >= 100 ? 0x8dffb0 : 0xffd9b8);
    popIn(two.ok,seg(t,4.5,4.9));
  };

  // ---- 3. La caisse descend au palan, s'ouvre, et tout file dans le dossier du jeu ----

  const three = { items: [],sides: [] },S = 1.7;
  {
    const g = posts[2];
    // La porte du quai, entrouverte sur la nuit.
    for (let k = 0; k < 20; k++) use(relief(forme([[0,0],[0.09,0.06],[0.09,0.19],[0,0.25]]),6.3,0,0).rotateY(-PI/2),k % 2 ? 0x57766a : 0x4f6d61,4.95,0.95 + k*0.25,FOND + 0.12); use(bloc(6.4,0.2,0.16,0.03),ACIER2,1.8,0.92,FOND + 0.2); for (const x of [-1.45,5.05]) { use(boite(0.28,6.1,0.34),0x3a4a42,x,3.05,FOND + 0.18); for (let k = 0; k < 9; k++) laque(boite(0.3,0.16,0.36),k % 2 ? NOIR : JAUNE,x,0.12 + k*0.32,FOND + 0.18); } use(bloc(7,0.8,0.8,0.08),0x3a4a42,1.8,6.1,FOND + 0.4); lueur(new THREE.PlaneGeometry(6.2,0.9),0x5f93d8,1.8,0.42,FOND + 0.05);
    colle(A.chiffres[2],2.2,3.08,1.55,4.25,FOND + 0.24,0,0,0,0xb8b8b0); colle(A.fragile,0.62,0.2,-6.9,0.36,-3.74,0,0.1,0.03);
    // Le palan sur sa poutre jaune.
    use(boite(11,0.1,0.5),JAUNE,0,6.62,0); use(boite(11,0.42,0.1),JAUNE,0,6.86,0); use(boite(11,0.1,0.5),JAUNE,0,7.1,0); colle(A.tonnes,0.6,0.34,1.4,6.86,0.06); use(bloc(1,0.6,0.7,0.06),ROUGE,-2.1,6.2,0); for (const s of [-1,1]) metal(barre(0.16,0.16,0.08,18),ACIER,-2.1 + s*0.3,6.7,0.3); cable([[-1.7,6.1,-0.2],[-0.8,5.2,-0.8],[-0.7,3.4,-1],[-0.7,2.7,-1]],0.035,NOIR); use(bloc(0.24,0.5,0.2,0.04),JAUNE,-0.7,2.5,-1); for (const [y,h] of [[2.62,0x3fa85f],[2.42,ROUGE]]) laque(barre(0.055,0.05,0.05,14),h,-0.7,y,-0.89);
    // Autour : caisses, barils, diable, gyrophare, panneau.
    caisse(5.6,0,-3.4,1.3,0.2); caisse(5.5,1.3,-3.4,1,-0.15); caisse(6.9,0,-3.8,1.1,-0.1); carton(4.3,0,-3.9,0.9,0.7,0.8,0.3); baril(-3.4,-4.2,0x2f5d78); baril(-4.5,-4.3,0x8a3a22); baril(-3.9,-3.3,0x2f6b50); laque(barre(0.2,0.2,0.12),ACIER2,5.6,5.2,FOND + 0.3);
    caisse(-8.8,0,-3.8,1.6,0.1); caisse(-10.4,0,-4,1.4,-0.2); caisse(-9.2,1.6,-3.9,1.2,0.3); carton(-6.9,0,-4.2,1,0.8,0.9,0.1); carton(-7,0.8,-4.2,0.8,0.6,0.8,-0.2,0xa87a48); for (const x of [-5.7,-5.2]) metal(tube(0.035,0.035,2.3,8),ROUGE,x,1.3,-4.6,-0.18); for (const y of [0.6,1.2,1.9]) metal(boite(0.5,0.05,0.05),ROUGE,-5.45,y,-4.48 - (y - 1.3)*0.18); metal(boite(0.6,0.04,0.5),ACIER2,-5.45,0.16,-4.05); for (const x of [-5.85,-5.05]) mat(barre(0.2,0.2,0.12,18).rotateY(PI/2),NOIR,x,0.2,-4.35);
    colle(A.garage,0.95,1.28,-3.2,3.2,FOND + 0.03,0,0,0.03); colle(A.silence,0.95,1.28,-5.1,3.35,FOND + 0.03,0,0,-0.03); use(bloc(0.8,1.1,0.24,0.03),0x6a756c,-2.15,3,FOND + 0.14); metal(boite(0.08,0.36,0.14),ROUGE,-2.15,3.1,FOND + 0.32,0.5);
    // Le marquage au sol : la zone de depot et l'allee.
    for (const [a,b,c,e] of [[-2.1,-1.55,3.2,0.16],[-2.1,1.55,3.2,0.16]]) mat(boite(c,0.008,e),JAUNE,a,0.008,b); for (const x of [-3.62,-0.58]) mat(boite(0.16,0.008,3.1),JAUNE,x,0.008,0); mat(boite(19.6,0.008,0.14),JAUNE,0,0.007,4.4); for (let k = 0; k < 7; k++) mat(boite(0.12,0.009,0.9),0xc99a2a,-3.2 + k*0.4,0.008,1.95,0,0.6);
    // Le chariot du grand dossier.
    use(bloc(3.7,0.16,1.5,0.03),0x3a5a78,1.9,0.34,-0.35); for (const x of [0.35,3.45]) for (const z of [-0.85,0.15]) { mat(barre(0.13,0.13,0.1,16).rotateY(PI/2),NOIR,x,0.13,z); metal(boite(0.16,0.12,0.12),ACIER2,x,0.24,z); } metal(tube(0.04,0.04,1.5,10),ACIER,3.75,1.05,-0.95); metal(tube(0.04,0.04,1.5,10),ACIER,3.75,1.05,0.25); metal(barre(0.04,0.04,1.24,10),ACIER,3.75,1.8,-0.35);
    coule(g,2);
    three.crate = new THREE.Group(); three.crate.position.x = -2.1;
    bois(bloc(S,0.1,S,0.02),BOIS2,0,0.05,0); for (const x of [-0.6,0,0.6]) bois(boite(0.2,0.1,S),BOIS2,x,0,0); coule(three.crate,2);
    for (let i = 0; i < 4; i++) {
      const turn = new THREE.Group(),hinge = new THREE.Group();
      turn.rotation.y = i*PI/2;
      hinge.position.set(0,0.06,S/2);
      for (let k = 0; k < 6; k++) bois(boite(S - 0.02,S/6 - 0.012,0.06),[0xb98549,0xad7a42,0xc48f52][(k + i) % 3],0,S/6*(k + 0.5),0);
      for (const y of [0.12,S - 0.12]) { bois(boite(S + 0.04,0.2,0.06),0x8a5a30,0,y,0.05); for (const x of [-0.7,0.7]) vis(x,y,0.08,0.026,ACIER2); } for (const x of [-S/2 + 0.1,S/2 - 0.1]) bois(boite(0.2,S - 0.44,0.06),0x8a5a30,x,S/2,0.05);
      colle(A.pack,1.2,0.51,0,S/2 + 0.04,0.034);
      coule(hinge,2); turn.add(hinge); three.crate.add(turn); three.sides.push(hinge);
    }
    three.lid = new THREE.Group(); for (let k = 0; k < 5; k++) bois(boite(S + 0.1,0.07,(S + 0.1)/5 - 0.012),k % 2 ? 0xad7a42 : 0xb98549,0,0,-S/2 + 0.13 + k*0.36); for (const x of [-0.7,0.7]) bois(boite(0.2,0.06,S + 0.1),0x8a5a30,x,0.06,0); coule(three.lid,2);
    // Elingues, crochet et chaine : ils remontent quand la caisse est posee.
    three.palan = new THREE.Group(); const C = V(0,S + 1.5,0);
    for (const x of [-1,1]) for (const z of [-1,1]) { const a = V(x*0.8,S + 0.16,z*0.8),l = a.distanceTo(C); d.position.copy(a).lerp(C,0.5); d.lookAt(C); mat(barre(0.03,0.03,l,6),0xc9b98a,d.position.x,d.position.y,d.position.z,d.rotation.x,d.rotation.y,d.rotation.z); } metal(tore(0.17,0.05,20,8,4.4),OR,0,S + 1.62,0,0,0,2.2); use(bloc(0.34,0.36,0.26,0.05),JAUNE,0,S + 1.95,0); for (let k = 0; k < 46; k++) metal(tore(0.075,0.022,8,4).scale(0.7,1.15,1),ACIER,0,S + 2.2 + k*0.13,0,0,k % 2*PI/2); coule(three.palan,2);
    three.crate.add(three.lid,three.palan);
    three.dust = new THREE.Mesh(new THREE.RingGeometry(0.6,1,48),new THREE.MeshBasicMaterial({ color: 0xf5dfa0,transparent: true,depthWrite: false })); three.dust.rotation.x = -PI/2; three.dust.position.set(-2.1,0.03,0);
    three.big = folder(2, "Schedule I",0xf0d48c,0xc79a45,true); three.big.position.set(1.9,0.42,-0.35);
    const exe = file(2, "Schedule I.exe", "JEU",0x24563f); exe.position.set(0.46,0.5,-0.012); exe.scale.setScalar(0.78); three.big.add(exe);
    const melon = folder(2, "MelonLoader",0x9fd38a,0x5f9e58),fruit = part(bille(0.34,24),std(2,0.4,0,{ map: paint(256,64,(c,w,h) => { c.fillStyle = "#4f9a4b"; c.fillRect(0,0,w,h); c.strokeStyle = "#1f5a2c"; c.lineWidth = 9; for (let i = 0; i < 9; i++) { c.beginPath(); for (let y = 0; y <= h; y += 8) c.lineTo(i*32 + Math.sin(y*0.35 + i)*5,y); c.stroke(); } }) }),0.3,1.28,-0.03);
    fruit.rotation.z = 0.5; melon.add(fruit);
    three.items.push(melon,folder(2, "Mods",0xf0a58e,0xc22c1e),folder(2, "Plugins",0xf0d48c,0xc79a45),folder(2, "UserLibs",0xa8cfe0,0x4f86a0),file(2, "version.dll", "DLL",0xc22c1e));
    three.ok = badge(2,2.95,3.72,0.4); three.lampe = suspension(2,2.3,5.5,1.4,ROUGE); three.phare = new THREE.Mesh(new THREE.SphereGeometry(0.17,18,10,0,TAU,0,PI/2).rotateX(PI/2),new THREE.MeshBasicMaterial({ color: 0xffa52a,toneMapped: false })); three.phare.position.set(5.6,5.2,FOND + 0.36);
    g.add(three.crate,three.dust,three.big,three.ok,three.phare,...three.items);
    penombre(2,-9.4,3,-2.4,9.4,8);
    ombres(2,[[-2.1,0,3.2,3],[1.9,-0.3,5,2.6],[6,-3.6,4,2.6],[-3.9,-4,3.2,2.6],[-9.6,-3.9,5.4,3],[1.8,-4.9,7,0.9]]);
    g.add(quads([[1.8,0.4,FOND + 0.4,8.6,2.6,0x24466e],[1.8,0.02,FOND + 1.6,7.4,3.4,0x1e3c60,1],[5.6,5.2,FOND + 0.5,3,3,0x6a3a06]],ADD));
  }
  three.run = t => {
    const down = seg(t,0,2.1),off = seg(t,2.1,3.4),lid = seg(t,2.4,3.2),open = seg(t,2.55,3.2);
    three.crate.position.y = 0.05 + 7*(1 - down);
    three.crate.rotation.z = Math.sin(t*2.4)*0.05*(1 - seg(t,1.6,2.1)); three.crate.rotation.y = (1 - down)*0.5;
    three.palan.visible = off < 1;
    three.palan.position.y = off*off*6;
    three.lid.position.set(0,mix(S + 0.1,0.12,lid) + Math.sin(lid*PI)*1.5,-lid*3.1);
    three.lid.rotation.x = -lid*PI;
    for (const h of three.sides) h.rotation.x = open*PI/2;
    const ring = Math.min(1,Math.max(0,(t - 2)/0.8));
    three.dust.scale.setScalar(1 + ring*2.6);
    three.dust.material.opacity = ring > 0 ? (1 - ring)*0.7 : 0;
    three.items.forEach((m,i) => {
      const k = seg(t,3.3 + i*0.55,4.6 + i*0.55),up = Math.sin(k*PI);
      m.visible = down > 0.99 && open > 0.05;
      m.position.set(mix(-2.1,1.86 + (i - 2.1)*0.3,k),mix(0.16,1.24,k) + up*2.3,mix(-0.4 + i*0.2,-0.34 + i*0.035,k) + up*1);
      m.rotation.set(0,up*0.45,0);
      m.scale.setScalar(mix(0.86,1.02,k) + up*0.25);
    });
    const shut = seg(t,7.1,7.7),bond = Math.sin(seg(t,7.6,8.1)*PI);
    three.big.userData.front.rotation.x = 0.55*(1 - shut) + 0.2;
    three.big.scale.setScalar(2.05*(1 + 0.06*bond)); force(2,5,seg(t,3.6,4.4)*3 + bond*5);
    popIn(three.ok,seg(t,7.7,8.1));
  };

  // ---- 4. Dehors, la nuit : le motel s'allume et le telephone vibre ----

  const four = { panes: [] };
  {
    const g = posts[3],CREPI = 0xc9a878,BRUN = 0x7a3226,Z = -1.75;
    // Le ciel, la lune, les collines et la ville au loin.
    const ciel = new THREE.Mesh(new THREE.PlaneGeometry(130,46),new THREE.MeshBasicMaterial({ fog: false,map: paint(2048,724,(c,w,h) => {
      const l = c.createLinearGradient(0,0,0,h*0.86); for (const [t,k] of [[0, "#050f17"],[0.45, "#0b2530"],[0.78, "#1c4648"],[0.93, "#4a5a48"],[1, "#8a6a3c"]]) l.addColorStop(t,k); c.fillStyle = l; c.fillRect(0,0,w,h);
      for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,246,220,${alea(0.15, 0.85)})`; const r = alea(0.6,1.9); c.beginPath(); c.arc(alea()*w,alea(0.3,0.66)*h,r*0.5,0,7); c.fill(); }
      c.translate(745,402); const m = c.createRadialGradient(0,0,20,0,0,190); m.addColorStop(0, "#fff6dc55"); m.addColorStop(1, "#fff6dc00"); c.fillStyle = m; c.fillRect(-200,-200,400,400); c.fillStyle = "#fdf0cc"; c.beginPath(); c.arc(0,0,21,0,7); c.fill(); c.translate(-745,-402); c.fillStyle = "#e2d2a6"; for (const [x,y,r] of [[737,396,4],[752,409,6],[751,392,3]]) { c.beginPath(); c.arc(x,y,r,0,7); c.fill(); }
      for (const [y,a,k,f] of [[0.76,46, "#143534",0.004],[0.82,30, "#0e2826",0.0075]]) { c.fillStyle = k; c.beginPath(); c.moveTo(0,h); for (let x = 0; x <= w; x += 8) c.lineTo(x,h*y - Math.abs(Math.sin(x*f + y*9))*a - Math.sin(x*f*2.7)*a*0.3); c.lineTo(w,h); c.fill(); }
      for (let i = 0; i < 46; i++) { const x = 900 + i*25 + alea(0,8),b = alea(16,70); c.fillStyle = "#0a1f1e"; c.fillRect(x,h*0.83 - b,21,b + 60); for (let y = 6; y < b; y += 9) for (const o of [4,12]) if (alea() < 0.3) { c.fillStyle = "#e8b05a99"; c.fillRect(x + o,h*0.83 - b + y,4,4); } }
      c.fillStyle = "#081a18"; c.fillRect(0,h*0.84,w,h);
    }) })); ciel.position.set(28,15.6,-27); ciel.renderOrder = 3; g.add(ciel);
    // Le batiment.
    use(boite(9,3,2),CREPI,0.6,1.5,Z - 1); use(boite(9.06,0.62,2.04),0x7d5a44,0.6,0.31,Z - 1); use(bloc(9.8,0.24,3.5,0.04),BRUN,0.6,3.06,Z - 0.3); use(bloc(9.84,0.42,0.16,0.03),0x8f3d2c,0.6,3.12,Z + 1.42); use(boite(9.1,0.4,0.14),CREPI,0.6,3.36,Z - 0.06); mat(boite(9.6,0.03,0.08),0xf5dfa0,0.6,2.92,Z + 1.4); use(bloc(9.8,0.14,2,0.03),0xa39a84,0.6,0.05,Z + 0.9); use(bloc(1.1,0.5,0.8,0.04),ACIER2,3.2,3.8,Z - 1); use(bloc(0.7,0.36,0.6,0.04),ACIER2,-0.2,3.7,Z - 1.1); metal(tube(0.02,0.02,1.5,5),ACIER2,4.2,4.2,Z - 1); for (const y of [4.3,4.6,4.85]) metal(boite(0.7,0.025,0.025),ACIER2,4.2,y,Z - 1);
    for (const x of [-4,-1.95,0.15,2.25,5.2]) { use(boite(0.11,2.9,0.11),BRUN,x,1.5,Z + 1.3); for (const s of [-1,1]) use(boite(0.07,0.42,0.07),BRUN,x + s*0.16,2.78,Z + 1.3,0,0,s*0.8); }
    for (let i = 0; i < 4; i++) {
      const x = -3.25 + i*2.1;
      cadre(use,0xe9dcb4,x - 0.46,0.2,x + 0.46,2.12,Z + 0.02,0.1,0.1); use(bloc(0.82,1.86,0.07,0.02),i === 1 ? 0x2f6b50 : 0x96402e,x,1.13,Z + 0.03); for (const y of [0.66,1.42]) use(bloc(0.56,0.6,0.04,0.02),i === 1 ? 0x24563f : 0x7d3224,x,y,Z + 0.07); metal(bille(0.05,10),OR,x + 0.3,1.08,Z + 0.12); mat(bloc(0.26,0.26,0.02,0.01),0x14231b,x,1.9,Z + 0.09);
      cadre(use,0xe9dcb4,x + 0.6,0.98,x + 1.52,1.98,Z + 0.02,0.09,0.12); use(bloc(1.1,0.08,0.24,0.02),0xe9dcb4,x + 1.06,0.9,Z + 0.1); use(bloc(0.72,0.36,0.28,0.03),0xb8b4a2,x + 1.06,0.6,Z + 0.1); for (let k = 0; k < 4; k++) mat(boite(0.6,0.02,0.02),0x5a5a50,x + 1.06,0.5 + k*0.07,Z + 0.25); metal(boite(0.12,0.2,0.12),ACIER2,x + 0.02,2.42,Z + 0.06); lueur(bille(0.075,10),0xffdf9f,x + 0.02,2.32,Z + 0.12);
      colle(etiquette(String(i + 1),64,64,60, "#fff6dc"),0.24,0.24,x,1.9,Z + 0.105);
      const pane = new THREE.MeshStandardMaterial({ color: 0x2a3a3c,emissive: 0xffffff,emissiveMap: four.rideau ||= paint(128,128,(c,w) => { c.fillStyle = "#ffcf7a"; c.fillRect(0,0,w,w); for (const s of [0,1]) for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? "#c9702c" : "#b05a20"; c.fillRect(s ? w - 8 - k*7 : k*7,0,8,w); } c.fillStyle = "#7a4a20"; c.fillRect(0,0,w,10); c.fillStyle = "#4a2c14aa"; c.fillRect(56,84,18,44); c.beginPath(); c.arc(65,74,12,0,7); c.fill(); }),emissiveIntensity: 0,roughness: 0.2 });
      g.add(part(new THREE.PlaneGeometry(0.84,0.92),pane,x + 1.06,1.48,Z + 0.04,false)); four.panes.push(pane);
    }
    const branches = (r,l) => { const c = new THREE.ConeGeometry(r,l,14),p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0 && Math.hypot(p.getX(i),p.getZ(i)) > r/2) { const o = Math.round(Math.atan2(p.getX(i),p.getZ(i))/TAU*14) & 1; p.setXYZ(i,p.getX(i)*(o ? 1.08 : 0.8),p.getY(i) + (o ? -0.16 : 0.12),p.getZ(i)*(o ? 1.08 : 0.8)); } c.computeVertexNormals(); return c; };
    // Distributrice, glaciere, banc, poubelle, buissons et sapins.
    use(bloc(0.9,1.9,0.7,0.05),0x24508a,4.55,1.07,Z + 0.4); lueur(boite(0.62,1.1,0.02),0xbfe4ff,4.47,1.3,Z + 0.76); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) laque(tube(0.05,0.05,0.19,10),[ROUGE,0x3fa85f,JAUNE,0xe9dcb4][(r + k) % 4],4.26 + k*0.14,0.9 + r*0.26,Z + 0.8); mat(boite(0.5,0.16,0.03),NOIR,4.47,0.5,Z + 0.76); bois(boite(1.2,0.07,0.4),BOIS,1.55,0.5,Z + 0.5); for (const x of [1.05,2.05]) metal(boite(0.06,0.4,0.36),ACIER2,x,0.28,Z + 0.5); use(tube(0.2,0.23,0.6,16),0x3a4a42,-4.05,0.42,Z + 0.7);
    for (let i = 0; i < 9; i++) { const x = [-5,5.9,6.5,-5.6,7.2,12,13,17,21][i],r = alea(0.35,0.6); mat(new THREE.IcosahedronGeometry(r,1).scale(1.25,0.85,1),i % 2 ? 0x1d4a34 : 0x25583c,x,r*0.6,Z + alea(-1.6,-0.2)); }
    for (let i = 0; i < 17; i++) { const x = -9 + i*2.6 + alea(-0.8,0.8),z = -9 - alea(0,7),s = alea(0.9,1.7),h = i % 2 ? 0x12352c : 0x173f33; mat(tube(0.2,0.15,1.4,6),0x2a1c12,x,0.7*s,z,0,0,0,s); for (const [r,l,y] of [[1.75,2,1.9],[1.45,1.9,2.9],[1.15,1.8,3.9],[0.78,1.7,4.9]]) mat(branches(r,l),h,x,y*s,z,0,i + y,0,s); }
    // La cour : lignes, bordures, plaque d'egout, lampadaire, poteau electrique, cloture.
    for (let i = 0; i < 6; i++) mat(boite(0.12,0.012,3.3),0xd8cfae,1.05 + i*2.7,0.004,0.9); mat(boite(40,0.012,0.16),JAUNE,12,0.004,5.6); mat(boite(40,0.012,0.16),JAUNE,12,0.004,5.95); use(bloc(30,0.16,0.34,0.05),0x8f8a78,20.6,0.06,Z + 1.95); metal(tube(0.4,0.4,0.02,24),0x3a423e,-2.9,0.004,3); colle(A.chiffres[3],1.25,1.75,2.4,0.013,3.4,-PI/2,0,0,0xc0b890);
    metal(tube(0.12,0.07,5.6,12),ACIER2,8.6,2.8,-1.6); cable([[8.6,5.5,-1.6],[8.6,6,-1.5],[8.6,6.1,-1],[8.6,5.95,-0.5]],0.06,ACIER2,metal); use(bloc(0.4,0.16,0.8,0.04),ACIER2,8.6,5.9,-0.4); lueur(boite(0.3,0.03,0.6),0xffe0a0,8.6,5.81,-0.4); for (const x of [-7.6,14,27]) { bois(tube(0.14,0.1,7.6,8),BOIS2,x,3.8,-5.6); bois(boite(1.8,0.13,0.13),BOIS2,x,6.9,-5.6); } for (const z of [-0.75,0.75]) for (const [a,b] of [[-7.6,14],[14,27]]) cable([[a,7,-5.6 + z*0.2],[(a + b)/2,5.9,-5.6 + z*0.2],[b,7,-5.6 + z*0.2]],0.018,0x0a1210); for (let i = 0; i < 22; i++) bois(boite(0.12,1.1,0.08),0x4a4436,6 + i*1.1,0.55,-4.4); for (const y of [0.35,0.85]) bois(boite(24,0.1,0.05),0x4a4436,17.6,y,-4.35);
    // La grande enseigne.
    for (const x of [-3.75,-2.35]) use(boite(0.16,5,0.16),SOMBRE,x,2.5,-0.95); use(coussin(2.9,1.34,0.3,0.16,0.04),0x1c2a24,-3.05,4.2,-0.9); cadre(metal,OR,-4.4,3.6,-1.7,4.8,-0.73,0.05,0.04); use(relief(forme([[0,0],[1.5,0.5],[1.5,0.2],[2.9,0.2],[2.9,-0.2],[1.5,-0.2],[1.5,-0.5]]).clone(),0.2,0.03),JAUNE,-1.4,5.42,-1,0,PI,0.16); for (const x of [0.65,1.95]) metal(boite(0.06,0.6,0.06),ACIER2,x,3.6,Z - 0.4); use(coussin(2.1,0.46,0.2,0.08,0.03),0x1c2a24,1.3,3.98,Z - 0.3); coule(g,3);
    const libre = new THREE.Mesh(new THREE.PlaneGeometry(1.9,0.38),new THREE.MeshBasicMaterial({ map: planche,toneMapped: false })),lu = libre.geometry.attributes.uv; for (let i = 0; i < 4; i++) lu.setXY(i,mix(A.libre[0],A.libre[2],lu.getX(i)),mix(A.libre[1],A.libre[3],lu.getY(i))); libre.position.set(1.3,3.98,Z - 0.18); g.add(libre);
    four.neon = new THREE.MeshBasicMaterial({ toneMapped: false,transparent: true,color: 0x333333,map: paint(1024,440,(c,w,h) => { c.font = `700 380px ${TITRE}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; for (const [b,k,l] of [[40, "#ff3a22",16],[14, "#ff6a4a",11],[0, "#ffe9dc",5]]) { c.shadowColor = "#ff2a14"; c.shadowBlur = b; c.strokeStyle = k; c.lineWidth = l; c.strokeText("MOTEL",w/2,h/2 + 14,w - 70); } }) });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.12),four.neon); board.position.set(-3.05,4.2,-0.71);
    four.ampoules = new THREE.InstancedMesh(bille(0.045,8),new THREE.MeshBasicMaterial({ toneMapped: false }),26); { const pts = []; for (let i = 0; i < 13; i++) for (const s of [-1,1]) { const k = i/12,u = k < 0.5 ? k*2*1.42 + 0.06 : 1.56 + (k - 0.5)*2*1.26,v = k < 0.5 ? s*u*0.29 : s*0.13; pts.push([-1.4 - u*Math.cos(0.16) - v*Math.sin(0.16)*0,5.42 + u*Math.sin(0.16) + v,-0.74]); } pts.forEach((p,i) => { four.ampoules.setMatrixAt(i,M.makeTranslation(...p)); four.ampoules.setColorAt(i,teinte.set(0xffd27a)); }); }
    four.halos = quads([[-3.05,4.2,-0.6,6,3.6,0x7a160a],[-3.05,0.02,1.4,5.4,5,0x5a1008,1]],ADD); four.lueurs = quads([[0.6,1.5,Z + 0.6,11,3,0x5a3208],[0.6,0.12,Z + 2,11,3,0x4a2806,1]],ADD);
    g.add(board,four.ampoules,four.halos,four.lueurs,quads([[8.6,5.7,-0.3,2.6,2.6,0x9a6a2a],[8.6,0.02,0.4,8,6,0x4a3212,1],[4.47,1.3,Z + 0.9,2.2,2.6,0x16395a]],ADD));
    // Le point de rendez-vous et le telephone.
    const spot = new THREE.MeshBasicMaterial({ color: 0x58e08a,transparent: true,opacity: 0.85,depthWrite: false,toneMapped: false });
    four.spot = new THREE.Mesh(mergeGeometries([new THREE.RingGeometry(0.98,1.12,56),...[0,1,2,3].map(i => new THREE.RingGeometry(1.22,1.32,14,1,i*PI/2 + 0.3,PI/2 - 0.6))]),spot); four.spot.rotation.x = -PI/2; four.spot.position.set(-0.9,0.03,1.5);
    four.column = new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,1.8,48,1,true),new THREE.MeshBasicMaterial({ ...ADD,color: 0x2f7d4c,side: THREE.DoubleSide,map: paint(8,64,(c,w,h) => { const l = c.createLinearGradient(0,0,0,h); l.addColorStop(0, "#00000000"); l.addColorStop(1, "#ffffff70"); c.fillStyle = l; c.fillRect(0,0,w,h); }) })); four.column.position.set(-0.9,0.9,1.5);
    four.phone = new THREE.Group(); laque(coussin(1.3,2.4,0.17,0.17,0.035),0x14211b); metal(coussin(1.34,2.44,0.09,0.18,0.02),ACIER2); for (const [y,h] of [[0.5,0.2],[0.2,0.34]]) metal(boite(0.04,h,0.07),ACIER,0.68,y,0); coule(four.phone,3);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.18,2.24),new THREE.MeshBasicMaterial({ transparent: true,toneMapped: false,map: paint(472,896,(c,w,h) => {
      c.beginPath(); c.roundRect(0,0,w,h,52); c.clip(); const l = c.createLinearGradient(0,0,0,h); l.addColorStop(0, "#236b4b"); l.addColorStop(1, "#0c241b"); c.fillStyle = l; c.fillRect(0,0,w,h); c.fillStyle = "#ffffff0e"; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w*0.8,h*0.72,60 + i*60,0,7); c.fill(); }
      c.fillStyle = "#08130e"; c.beginPath(); c.roundRect(w/2 - 66,16,132,30,15); c.fill(); c.fillStyle = "#fff9e8"; c.textAlign = "center"; c.font = `700 148px ${TITRE}`; c.fillText("20:41",w/2,220);
      c.beginPath(); c.roundRect(26,300,w - 52,214,30); c.fill(); c.fillStyle = "#c22c1e"; c.beginPath(); c.roundRect(50,326,84,84,20); c.fill(); c.fillStyle = "#fff9e8"; c.beginPath(); c.roundRect(68,346,48,34,8); c.fill(); c.beginPath(); c.moveTo(80,378); c.lineTo(80,394); c.lineTo(98,378); c.fill();
      c.fillStyle = "#14231b"; c.textAlign = "left"; c.font = `700 62px ${TITRE}`; c.fillText("CaseOh",154,386); c.font = "600 42px Barlow, Arial"; c.fillText("Nouveau message",54,472,w - 108); c.fillStyle = "#fff9e866"; c.beginPath(); c.roundRect(w/2 - 80,h - 40,160,10,5); c.fill();
    }) })); glass.position.z = 0.09; four.phone.add(glass);
    four.lot = new THREE.Group(); four.lot.position.z = 0.9; four.phares = quads([[-2.9,0.03,0,4.4,2.4,0x6a5a34,1],[-1.42,0.55,0.42,0.9,0.9,0xffe9b8],[-1.42,0.55,-0.42,0.9,0.9,0xffe9b8]],ADD); four.lot.add(four.phares,quads([[0,0.02,0,3.6,2.2,0,1]],{ map: pied }));
    g.add(four.spot,four.column,four.phone,four.lot);
    ombres(3,[[0.6,Z + 1.9,11,1.2]]);
  }
  four.run = (t,clock) => {
    const on = t > 1.5 || (t > 0.4 && Math.sin(t*47) + Math.sin(t*31) > 0.3) ? 1 : 0;
    four.neon.color.setScalar(on ? 1.1 : 0.22); four.halos.material.opacity = on; force(3,0,on*9);
    let lit = 0; four.panes.forEach((p,i) => { const k = seg(t,1.2 + i*0.35,1.4 + i*0.35); lit += k/4; p.emissiveIntensity = k*1.15; });
    four.lueurs.material.opacity = lit; force(3,1,lit*6);
    const k = seg(t,1.6,3.4);
    four.lot.position.x = mix(13,2.4,k); L[3].p.value[3].x = 3*GAP + four.lot.position.x - 2.4; four.phares.material.opacity = 1 - seg(t,5,5.6); force(3,3,(1 - seg(t,5,5.6))*5);
    for (const w of four.wheels || []) w.rotation.x = -four.lot.position.x/0.3;
    const mark = seg(t,3.2,3.8),beat = 1 + Math.sin(clock*3)*0.05;
    four.spot.scale.setScalar(Math.max(0.001,mark*beat)); four.spot.rotation.z = calm ? 0 : clock*0.5; force(3,2,mark*3.5);
    four.column.scale.setScalar(Math.max(0.001,mark));
    const ring = seg(t,3.9,4.4),buzz = t > 4.4 && (t*0.8) % 1 < 0.45 ? Math.sin(t*90)*0.045 : 0;
    popIn(four.phone,ring*1.12);
    four.phone.position.set(-0.9 + buzz,1.85 + Math.sin(clock*1.6)*0.06,1.5);
    four.phone.rotation.set(0,-0.02 + Math.sin(clock*0.9)*0.12,buzz*1.5);
  };
  // La microcar verte vient se stationner des que son modele est la.
  function park(model) {
    const car = model.clone(true);
    car.rotation.y = -PI/2;
    four.wheels = [];
    car.traverse(o => { if (o.isMesh && o.name.startsWith("Roue")) four.wheels.push(o); });
    four.lot.add(car);
  }

  // De la poussiere dans la lumiere, autour de l'etape regardee.
  const GRAINS = 120,grain = Array.from({ length: GRAINS },() => [alea(-5,5),alea(0.4,6),alea(-3.5,5),alea(0,6)]);
  const poussiere = new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(new Float32Array(GRAINS*3),3)),new THREE.PointsMaterial({ ...ADD,map: halo,size: 0.08,color: 0xffe2ae,opacity: 0.55 }));
  poussiere.frustumCulled = false;
  atelier.add(poussiere);

  // Ce qui vit tout seul : lampes, neons, voyants, ampoules.
  function ambiance(clock) {
    const c = calm ? 2 : clock;
    one.lampe.rotation.z = Math.sin(c*0.9)*0.02; three.lampe.rotation.z = Math.sin(c*0.8 + 1)*0.022;
    const tremble = Math.sin(c*41) + Math.sin(c*17.3) > 1.88 ? 0.35 : 1; two.tube.material.color.setScalar(tremble); force(1,0,5.5*tremble);
    const n = Math.sin(c*33 + 2) + Math.sin(c*13.1) > 1.9 ? 0.4 : 1; two.neon.material.color.setScalar(n); force(1,1,6*n);
    if (!calm || !two.pose) { two.pose = true; for (let k = 0; k < 27; k++) two.voyants.setColorAt(k,teinte.set([0x3fe07a,0xffb347,0x4fb8ff][k % 3]).multiplyScalar(Math.sin(c*(1.3 + k % 5) + k*2.4) > -0.2 ? 1 : 0.12)); two.voyants.instanceColor.needsUpdate = true; for (let i = 0; i < 26; i++) four.ampoules.setColorAt(i,teinte.set(0xffd27a).multiplyScalar((12 - (i >> 1) + Math.floor(c*9)) % 4 < 2 ? 1 : 0.25)); four.ampoules.instanceColor.needsUpdate = true; }
    const tour = 0.35 + 0.65*Math.max(0,Math.sin(c*4)); three.phare.material.color.set(0xffa52a).multiplyScalar(tour); force(2,3,5*tour);
    const q = poussiere.geometry.attributes.position,x0 = Math.max(0,now)*GAP;
    grain.forEach(([x,y,z,o],i) => q.setXYZ(i,x0 + x + Math.sin(c*0.21 + o)*0.5,0.3 + (y + c*0.05) % 5.8,z + Math.cos(c*0.17 + o)*0.4)); q.needsUpdate = true;
  }

  const steps = [[one,8],[two,8],[three,11.5],[four,12]];
  let now = -1;
  steps.forEach(([s]) => { s.t = 0; s.run(0,0); });
  function driveAtelier(dt,clock,index) {
    if (index !== now) { now = index; if (steps[index]) steps[index][0].t = 0; }
    ambiance(clock);
    if (!steps[index]) return;
    const [s,span] = steps[index],before = s.t;
    s.t = calm ? span - 0.5 : s.t + dt;
    if (s.t > span) s.t = 0;
    s.t = window.FIGE?.pas ?? s.t; // arret sur image, pour les essais
    if (s === three && before < 2.05 && s.t >= 2.05) boom(0.3,46,0.7);
    if (s === one && before < 3.35 && s.t >= 3.35) boom(0.25,60,0.5);
    s.run(s.t,clock);
  }

  return { atelier,driveAtelier,park };
}
