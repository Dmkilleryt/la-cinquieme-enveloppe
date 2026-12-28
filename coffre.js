// Le coffre de la Banque Meridian, mene par le defilement. u va de 0 (la section arrive) a 1 (elle s'en va) :
// on s'approche, la foreuse traverse la porte, on passe par le trou, puis le butin apparait.
// Le decor fixe finit dans quelques maillages (couleurs aux sommets) ; les images sont peintes ici, rien n'est telecharge.
import*as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function coffre({ part,flat,paint,ease,rnd,calm,billMat,envelopeArt,boom,hum }) {
  const PI = Math.PI,V = (x = 0,y = 0,z = 0) => new THREE.Vector3(x,y,z);
  const clamp = (v,a,b) => Math.min(b,Math.max(a,v)),mix = (a,b,k) => a + (b - a)*k,seg = (t,a,b) => ease((t - a)/(b - a));
  const [DRILL,THROUGH] = window.banque?.forage || [0.2,0.48];
  const Y = 2.7,R = 2.3,HOLE = 1.3,LONG = 3.1,FACE = 0.5,ROOM = { x: 5.5,y: 6.4,front: -0.75,back: -12.75 };
  const root = new THREE.Group(),hall = new THREE.Group(),inside = new THREE.Group(),d = new THREE.Object3D(),M = new THREE.Matrix4(),teinte = new THREE.Color();
  root.add(hall,inside);
  let graine = 7;
  const alea = (a = 0,b = 1) => a + (b - a)*((graine = graine*16807 % 2147483647)/2147483647); // le decor est le meme a chaque visite

  // ---- Lumieres peintes dans la matiere : six lampes par lieu, sans changer le nombre de lumieres de la scene ----

  // l : [x, y, z, portee, couleur, force]. k.x dose les lumieres de la scene, k.y l'ambiance.
  const lampes = (k,l) => ({ k: { value: new THREE.Vector2(...k) },p: { value: l.map(q => new THREE.Vector4(...q.slice(0,4))) },c: { value: l.map(q => new THREE.Color(q[4]).multiplyScalar(q[5])) },l });
  const force = (L,i,f,hex = L.l[i][4]) => L.c.value[i].set(hex).multiplyScalar(f);
  const rue = lampes([0.42,0.62],[[-5.4,6.9,4.6,13,0xffc27a,7],[5.4,6.9,4.6,13,0xffc27a,7],[0,6.4,3.6,9,0xffe3b0,9],[3.75,5.2,1,9,0xff2410,0],[-1.6,4.4,3,6,0xd9ecff,0],[0,Y,1.3,12,0xffb648,0]]);
  const salle = lampes([0.5,0.55],[[0,5.9,-2.8,9,0xffd9a0,5.5],[0,5.7,-7,8.5,0xffd9a0,9],[-3.5,4.6,-11,7,0xffb14a,7],[3.5,4.6,-11,7,0xffb14a,7],[1.78,1.5,-6.9,3.2,0xffdf9a,4],[-3.2,3.4,-3.6,5,0xffc46a,4]]);
  // La meche : tout ce qui touche au cone disparait, et le bord coupe rougit.
  const cut = { tip: { value: 9 },heat: { value: 0 } };
  const eclaire = (m,L,perce = false) => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms,{ uLp: L.p,uLc: L.c,uLk: L.k });
      s.fragmentShader = "uniform vec4 uLp[6];\nuniform vec3 uLc[6];\nuniform vec2 uLk;\n" + s.fragmentShader
        .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
          reflectedLight.directDiffuse *= uLk.x; reflectedLight.directSpecular *= uLk.x;
          for (int i = 0; i < 6; i++) {
            vec3 vers = (viewMatrix * vec4(uLp[i].xyz, 1.)).xyz - geometryPosition; float loin = length(vers), reste = max(0., 1. - loin / uLp[i].w);
            if (reste > 0.) { directLight.direction = vers / loin; directLight.color = uLc[i] * reste * reste; directLight.visible = true; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
          }`)
        .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\nirradiance *= uLk.y; iblIrradiance *= uLk.y; radiance *= uLk.y;");
      if (!perce) return;
      s.uniforms.uTip = cut.tip; s.uniforms.uHeat = cut.heat;
      s.vertexShader = "varying vec3 vCut;\n" + s.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvCut = (modelMatrix * vec4(transformed, 1.)).xyz;");
      s.fragmentShader = "uniform float uTip, uHeat;\nvarying vec3 vCut;\n" + s.fragmentShader
        .replace("#include <clipping_planes_fragment>", `float tourne = atan(vCut.y - 2.7, vCut.x), dent = sin(tourne * 17.) * .018 + sin(tourne * 41. + 1.3) * .012;
          float gap = length(vCut.xy - vec2(0., 2.7)) - (1.3 + dent) * clamp((vCut.z - uTip) / 3.1, 0., 1.);\nif (gap < 0.) discard;\n#include <clipping_planes_fragment>`)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat braise = uHeat * step(uTip, vCut.z) * pow(1. - clamp(gap / .55, 0., 1.), 3.);\ntotalEmissiveRadiance += vec3(3.2, .7, .07) * braise + vec3(.7, 1.1, .7) * braise * braise * .3;");
    };
    m.customProgramCacheKey = () => "coffre" + perce;
    return m;
  };

  // ---- Images peintes ----

  const TITRE = "'Barlow Condensed', Impact, sans-serif",TAU = PI*2;
  const carreaux = (t,x,y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x,y); return t; };
  // Un nuage de taches molles, puis des veines qui serpentent.
  const nuage = (g,x,y,w,h,tons,n,r0,r1) => { for (let i = 0; i < n; i++) { const r = alea(r0,r1),a = x + alea()*w,b = y + alea()*h,c = g.createRadialGradient(a,b,0,a,b,r),t = tons[i % tons.length]; c.addColorStop(0,t); c.addColorStop(1,t.slice(0,7) + "00"); g.fillStyle = c; g.fillRect(a - r,b - r,r*2,r*2); } };
  const veine = (g,x,y,w,h,couleur,n,gros) => {
    for (let i = 0; i < n; i++) {
      let a = x + alea()*w,b = y + alea()*h,cap = alea(0.5,1.1) + (i % 3 ? 0 : 1.4);
      const l = alea(0.4,1)*gros;
      for (let k = 0; k < 26; k++) { g.beginPath(); g.moveTo(a,b); cap += alea(-0.42,0.42); a += Math.cos(cap)*w/26; b += Math.sin(cap)*h/26; g.lineTo(a,b); g.strokeStyle = couleur; g.globalAlpha = Math.sin(k/25*PI)*alea(0.25,0.8); g.lineWidth = l*alea(0.5,1.6); g.stroke(); }
    }
    g.globalAlpha = 1;
  };
  const dalles = (w,n,tons) => paint(w,w,g => {
    const c = w/n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const [fond,taches,trait] = tons[(i + j) % tons.length],x = i*c,y = j*c;
      g.save(); g.beginPath(); g.rect(x,y,c,c); g.clip(); g.fillStyle = fond; g.fillRect(x,y,c,c);
      nuage(g,x,y,c,c,taches,14,c*0.15,c*0.55); veine(g,x,y,c,c,trait,5,c/120); veine(g,x,y,c,c,trait,7,c/300);
      g.fillStyle = "#ffffff16"; g.fillRect(x,y,c,3); g.fillRect(x,y,3,c); g.fillStyle = "#00000055"; g.fillRect(x,y + c - 3,c,3); g.fillRect(x + c - 3,y,3,c); g.restore();
    }
  });
  const usure = carreaux(paint(512,512,(g,w) => {
    g.fillStyle = "#f4efe6"; g.fillRect(0,0,w,w); nuage(g,0,0,w,w,["#8a7a6455", "#5b514544", "#ffffff66"],60,20,110);
    for (let i = 0; i < 120; i++) { const x = alea()*w,y = alea()*w,l = alea(8,70),a = alea(-0.5,0.5); g.strokeStyle = i % 3 ? "#4a423866" : "#ffffffaa"; g.lineWidth = alea(0.6,2); g.beginPath(); g.moveTo(x,y); g.lineTo(x + Math.cos(a)*l,y + Math.sin(a)*l); g.stroke(); }
    for (let i = 0; i < 46; i++) { const x = alea()*w,y = alea()*w,r = alea(2,11); for (const [c,k] of [["#fffaf0",1.35],["#3b3733",1]]) { g.fillStyle = c; g.beginPath(); for (let a = 0; a < 9; a++) g.lineTo(x + Math.cos(a*0.7)*r*k*(0.7 + ((a*37 + i*13) % 10)/14),y + Math.sin(a*0.7)*r*k*(0.7 + ((a*53 + i*7) % 10)/14)); g.fill(); } }
  }),1);
  const fil = carreaux(paint(512,512,(g,w) => { // le fil du bois, dans le sens de u
    g.fillStyle = "#f3e6d4"; g.fillRect(0,0,w,w); nuage(g,0,0,w,w,["#b0835a44", "#ffffff44"],30,40,140);
    for (let i = 0; i < 150; i++) { let y = alea()*w; g.strokeStyle = i % 4 ? "#6b452266" : "#3d241144"; g.lineWidth = alea(0.6,2.6); g.beginPath(); g.moveTo(0,y); const o = alea(0,6),a = alea(1,6); for (let x = 0; x <= w; x += 32) g.lineTo(x,y + Math.sin(x/w*TAU + o)*a); g.stroke(); }
  }),1);
  const halo = paint(128,128,g => { const r = g.createRadialGradient(64,64,0,64,64,64); for (const [t,a] of [[0,1],[0.15,0.62],[0.4,0.2],[0.7,0.05],[1,0]]) r.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0,0,128,128); });
  const lettres = (g,texte,x,y,taille,max) => { // laiton en relief
    g.font = `700 ${taille}px ${TITRE}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#04120c99"; for (let i = 9; i > 0; i--) g.fillText(texte,x + i*0.9,y + i*1.2,max);
    g.fillStyle = "#6d430e"; for (let i = 5; i > 0; i--) g.fillText(texte,x + i*0.6,y + i*0.8,max);
    const c = g.createLinearGradient(0,y - taille*0.4,0,y + taille*0.4); [[0, "#fff3c0"],[0.42, "#f0c155"],[0.5, "#c58a26"],[0.56, "#f7d77e"],[1, "#a8701a"]].forEach(([t,k]) => c.addColorStop(t,k));
    g.fillStyle = c; g.fillText(texte,x,y,max);
  };
  const billet = (g,x,y,w,h) => {
    const s = w/256;
    g.save(); g.translate(x,y); g.scale(s,h/116); g.fillStyle = "#a8d2a4"; g.fillRect(0,0,256,116); g.strokeStyle = "#245f3c"; g.lineWidth = 7; g.strokeRect(9,9,238,98); g.lineWidth = 2; g.strokeRect(18,18,220,80);
    g.fillStyle = "#245f3c"; g.beginPath(); g.ellipse(128,58,36,40,0,0,7); g.fill(); g.fillStyle = "#cfe8c6"; g.beginPath(); [[-20,25],[21,25],[21,15],[4,-25],[-10,-25],[6,11],[-10,11],[-10,6],[-20,6]].forEach(([a,b]) => g.lineTo(128 + a,58 - b)); g.fill();
    g.fillStyle = "#245f3c"; g.font = "700 34px 'Barlow Condensed', Arial"; g.textAlign = "center"; for (const [a,b] of [[46,44],[210,44],[46,96],[210,96]]) g.fillText("100",a,b); g.restore();
  };

  // ---- Assemblage ----

  const std = (L,roughness,metalness,more,perce) => eclaire(new THREE.MeshStandardMaterial({ roughness,metalness,...more }),L,perce);
  const lueur = new THREE.MeshBasicMaterial({ vertexColors: true,toneMapped: false });
  const familles = (L,perce) => { const m = (r,k,more) => std(L,r,k,{ vertexColors: true,...(perce && { side: THREE.DoubleSide }),...more },perce); return { mat: m(0.86,0),laque: m(0.3,0.06),metal: m(0.3,0.88),use: m(0.5,0.3,{ map: usure }),bois: m(0.42,0,{ map: fil }),lueur }; };
  const dehors = familles(rue),porteM = familles(rue,true),dedans = familles(salle);
  let tas = {},ici = new THREE.Matrix4();
  const pose = (fam,geo,hex,x = 0,y = 0,z = 0,rx = 0,ry = 0,rz = 0,s = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(),p = g.attributes.position,n = p.count,c = new Float32Array(n*3);
    for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a);
    if (fam === "use" || fam === "bois") { // image a plat sur chaque face, le fil suit la longueur
      g.computeBoundingBox();
      const t = g.boundingBox.getSize(V()).toArray(),long = t.indexOf(Math.max(...t)),nn = g.attributes.normal,uv = new Float32Array(n*2),o = alea(),o2 = alea();
      for (let i = 0; i < n; i += 3) {
        const a = [0,1,2].map(k => Math.abs(nn.getComponent(i,k) + nn.getComponent(i + 1,k) + nn.getComponent(i + 2,k))),axes = [0,1,2].filter(k => k !== a.indexOf(Math.max(...a)));
        if (axes[1] === long) axes.reverse();
        for (let k = i; k < i + 3; k++) { uv[k*2] = p.getComponent(k,axes[0])*0.45 + o; uv[k*2 + 1] = p.getComponent(k,axes[1])*0.45 + o2; }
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
  const coule = (parent,mats,ombre = true) => { for (const [f,l] of Object.entries(tas)) { parent.add(part(mergeGeometries(l),mats[f],0,0,0,ombre && f !== "lueur")); l.forEach(g => g.dispose()); } tas = {}; };
  const boite = (w,h,p) => new THREE.BoxGeometry(w,h,p),tube = (bas,haut,h,n = 20) => new THREE.CylinderGeometry(haut,bas,h,n),bille = (r,n = 14) => new THREE.SphereGeometry(r,n,Math.round(n*0.7));
  const barre = (r,r2,l,n = 28) => new THREE.CylinderGeometry(r2,r,l,n).rotateX(PI/2); // couchee sur z
  const tore = (r,e,n = 48,a = 10,arc = TAU) => new THREE.TorusGeometry(r,e,a,n,arc);
  const forme = pts => new THREE.Shape(pts.map(([x,y]) => new THREE.Vector2(x,y)));
  const relief = (s,ep,b = 0.01,n = 1) => new THREE.ExtrudeGeometry(s,{ depth: ep,bevelEnabled: b > 0,bevelSize: b,bevelThickness: b,bevelSegments: n,curveSegments: 40 });
  const bloc = (w,h,p,r = 0.03) => relief(forme([[-w/2 + r,-h/2 + r],[w/2 - r,-h/2 + r],[w/2 - r,h/2 - r],[-w/2 + r,h/2 - r]]),Math.max(0.001,p - r*2),r,2).translate(0,0,r - p/2); // aretes rondes, centre
  const tourne = (pts,n = 28) => new THREE.LatheGeometry(pts.map(([x,y]) => new THREE.Vector2(x,y)),n);
  const rond = (pts,n = 72) => tourne(pts,n).rotateX(PI/2); // profil [rayon, z], du dehors vers le dedans
  const moulure = (fam,hex,a,b,pts) => pose(fam,new THREE.ExtrudeGeometry(forme(pts),{ depth: b - a,bevelEnabled: false }).rotateY(-PI/2),hex,b); // profil [z, y], etire en x
  const cadre = (fam,hex,x0,y0,x1,y1,z,l = 0.03,p = 0.03) => { for (const y of [y0,y1]) pose(fam,boite(x1 - x0 + l,l,p),hex,(x0 + x1)/2,y,z); for (const x of [x0,x1]) pose(fam,boite(l,y1 - y0 - l,p),hex,x,(y0 + y1)/2,z); };
  const vis = (x,y,z,r = 0.05,hex = OR) => { pose("metal",barre(r*1.45,r*1.35,r*0.3,16),hex,x,y,z); pose("metal",barre(r,r*0.9,r*0.9,6),hex,x,y,z + r*0.55); };
  const cable = (pts,r,n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))),n,r,8);
  const engrenage = (r,dents,ep,trou) => { const s = new THREE.Shape(),h = r*0.16; for (let i = 0; i < dents; i++) for (const [k,q] of [[0,r - h],[0.22,r - h],[0.34,r],[0.66,r],[0.78,r - h]]) { const a = (i + k)/dents*TAU; s[i || k ? "lineTo" : "moveTo"](Math.cos(a)*q,Math.sin(a)*q); } if (trou) for (let i = 0; i < 5; i++) s.holes.push(new THREE.Path().absarc(Math.cos(i*TAU/5)*r*0.52,Math.sin(i*TAU/5)*r*0.52,r*0.2,0,TAU,true)); return new THREE.ExtrudeGeometry(s,{ depth: ep,bevelEnabled: true,bevelSize: 0.008,bevelThickness: 0.008,bevelSegments: 1,curveSegments: 10 }); };
  // liste : [x, y, z, rotation y, echelle, rotation x, rotation z]
  const many = (geo,mat,liste,ombre = true) => {
    const m = new THREE.InstancedMesh(geo,mat,liste.length);
    liste.forEach(([x,y,z,ry = 0,s = 1,rx = 0,rz = 0],i) => { d.position.set(x,y,z); d.rotation.set(rx,ry,rz); d.scale.setScalar(s); d.updateMatrix(); m.setMatrixAt(i,d.matrix); });
    m.castShadow = m.receiveShadow = ombre; m.frustumCulled = false;
    return m;
  };
  const image = (w,h,map,x,y,z,more) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({ map,transparent: true,...more })); m.position.set(x,y,z); return m; };
  // Halos et ombres de contact : des quads reunis en un seul maillage. q : [x, y, z, largeur, hauteur, couleur, couche au sol ?]
  const quads = (liste,more) => {
    const g = mergeGeometries(liste.map(([x,y,z,w,h,hex,sol]) => { const q = new THREE.PlaneGeometry(w,h); if (sol) q.rotateX(-PI/2); q.translate(x,y,z); teinte.set(hex); q.setAttribute("color",new THREE.Float32BufferAttribute(Array(4).fill([teinte.r,teinte.g,teinte.b]).flat(),3)); return q; }));
    return new THREE.Mesh(g,new THREE.MeshBasicMaterial({ map: halo,vertexColors: true,transparent: true,depthWrite: false,...more }));
  };
  const pied = paint(128,128,g => { const r = g.createRadialGradient(64,64,0,64,64,64); for (const [t,a] of [[0,0.62],[0.5,0.54],[0.72,0.28],[0.88,0.08],[1,0]]) r.addColorStop(t, `rgba(0,0,0,${a})`); g.fillStyle = r; g.fillRect(0,0,128,128); }); // ombre de contact
  const ADD = { blending: THREE.AdditiveBlending,fog: false,toneMapped: false };

  const OR = 0xd9a441,OR2 = 0xa87426,ACIER = 0xb4c0ba,ACIER2 = 0x59675f,SOMBRE = 0x27332d,NOIR = 0x121815,MARBRE = 0x123527,BOIS = 0x6e3c1d,BOIS2 = 0x43230f,ROUGE = 0xb3261a,CREME = 0xf5dfa0;

  // ---- Le hall ----

  const camerasV = [];
  {
    const vert = [["#1d4a38",["#2f6b5077", "#0d2c2077", "#3f7f6144"], "#a9cbb0"],["#1a4433",["#28604777", "#0a271c88", "#3a785b44"], "#a9cbb0"]];
    const mur = dalles(1024,2,vert);
    carreaux(mur,1/6.4);
    const s = forme([[-22,0],[22,0],[22,10.6],[-22,10.6]]);
    s.holes.push(new THREE.Path().absarc(0,Y,R,0,TAU,true));
    const fond = part(new THREE.ExtrudeGeometry(s,{ depth: 0.7,bevelEnabled: false,curveSegments: 64 }),std(rue,0.34,0.05,{ map: mur }),0,0,-0.7);
    const sol = part(new THREE.PlaneGeometry(76,40),std(rue,0.24,0.1,{ map: carreaux(dalles(1024,4,[["#c9b98f",["#e8dcb588", "#9c8a6066", "#fff4d044"], "#7d6a42"],["#1b4635",["#2c664d88", "#0c2b2077"], "#9cc0a4"]]),76/7.2,40/7.2) }),0,0,19.3);
    sol.rotation.x = -PI/2;
    const tapis = part(new THREE.PlaneGeometry(3.6,18),std(rue,0.95,0,{ map: carreaux(paint(256,512,(g,w,h) => {
      g.fillStyle = "#6f150e"; g.fillRect(0,0,w,h); g.fillStyle = "#c9973f"; for (const x of [14,w - 22]) g.fillRect(x,0,8,h); g.fillStyle = "#4b0c08"; for (const x of [28,w - 40]) g.fillRect(x,0,12,h);
      for (let y = 0; y < 4; y++) { g.save(); g.translate(w/2,y*128 + 64); g.rotate(PI/4); g.strokeStyle = "#a8472f"; g.lineWidth = 5; g.strokeRect(-26,-26,52,52); g.fillStyle = "#c9973f"; g.fillRect(-7,-7,14,14); g.restore(); }
      for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? "#00000018" : "#ffb09a14"; g.fillRect(alea()*w,alea()*h,2,2); }
    }),1,5) }),0,0.012,10);
    tapis.rotation.x = -PI/2;
    fond.renderOrder = sol.renderOrder = 2; // les grandes surfaces en dernier : ce qui est cache n'est pas calcule
    hall.add(fond,sol,tapis);

    // Le portail : fond sombre, pilastres canneles, fronton et corniche a denticules.
    const p = forme([[-3.4,0],[3.4,0],[3.4,6.1],[-3.4,6.1]]);
    p.holes.push(new THREE.Path().absarc(0,Y,2.6,0,TAU,true));
    pose("laque",relief(p,0.06,0.02),0x0e2c21,0,0,0);
    for (const x of [-1,1]) for (const y of [0.52,5.3]) { pose("metal",tore(0.3,0.03,32),OR,x*2.86,y,0.1); pose("metal",rond([[0.2,0],[0.16,0.05],[0.06,0.07],[0.001,0.12]],8),OR,x*2.86,y,0.09); }
    cadre("metal",OR,-3.26,0.16,3.26,5.94,0.09,0.035,0.03);
    for (const x of [-1,1]) {
      const c = x*3.8;
      pose("laque",bloc(1.02,0.5,0.56),0x0b241a,c,0.25,0.22); pose("metal",bloc(1.06,0.07,0.6,0.015),OR,c,0.53,0.22);
      pose("laque",bloc(0.8,5.2,0.42,0.04),MARBRE,c,3.1,0.17);
      for (const i of [-1.5,-0.5,0.5,1.5]) pose("mat",bloc(0.075,4.5,0.03,0.01),0x081b13,c + i*0.165,3,0.382);
      pose("metal",bloc(0.9,0.09,0.5,0.02),OR,c,5.46,0.18); pose("metal",bloc(0.86,0.3,0.46,0.05),OR2,c,5.7,0.18); pose("metal",bloc(1.04,0.12,0.6,0.02),OR,c,5.92,0.18);
      for (const i of [-1,1]) pose("metal",rond([[0.13,0],[0.12,0.06],[0.05,0.08],[0.001,0.12]],20),OR,c + i*0.24,5.7,0.4);
    }
    moulure("laque",0x0f2f23,-4.5,4.5,[[0,5.98],[0.56,5.98],[0.56,6.12],[0.44,6.2],[0.44,7.16],[0,7.16]]);
    moulure("metal",OR,-4.66,4.66,[[0,7.16],[0.5,7.16],[0.62,7.26],[0.7,7.3],[0.7,7.42],[0,7.42]]);
    pose("metal",boite(8.9,0.035,0.03),OR,0,6.24,0.45);
    for (let i = 0; i < 30; i++) pose("laque",boite(0.16,0.12,0.12),0x1d4a38,(i - 14.5)*0.3,7.09,0.5);
    hall.add(image(6.9,0.86,paint(2208,276,(g,w,h) => lettres(g, "BANQUE  MERIDIAN",w/2,h/2,236,w - 40)),0,6.66,0.46));
    // Au-dessus, le globe de la maison : un cercle et ses meridiens.
    pose("metal",tore(0.72,0.055,56),OR,0,8.36,0.14); pose("laque",barre(0.7,0.7,0.06,48),0x0d2b20,0,8.36,0.05);
    for (const k of [0.36,0.72]) { const e = tore(0.68,0.022,44,6); e.scale(k,1,1); pose("metal",e,OR,0,8.36,0.13); }
    pose("metal",boite(0.03,1.4,0.03),OR,0,8.36,0.13); for (const [y,l] of [[0,1.4],[0.34,1.2],[-0.34,1.2]]) pose("metal",boite(l,0.03,0.03),OR,0,8.36 + y,0.13);
    for (const s of [-1,1]) { pose("metal",relief(forme([[0,0],[2.7,0],[2.4,0.16],[0.7,0.3],[0,0.62]]),0.06,0.02),OR2,s > 0 ? 0.8 : -0.8,7.5,0.05,0,s > 0 ? 0 : PI); }

    // Boiseries, travees, corniche du plafond.
    for (const s of [-1,1]) {
      const a = s > 0 ? 4.34 : -20,b = s > 0 ? 20 : -4.34;
      moulure("bois",BOIS2,a,b,[[0,0],[0.2,0],[0.2,0.2],[0.13,0.26],[0,0.26]]); pose("bois",boite(b - a,1.3,0.09),BOIS,(a + b)/2,0.86,0.05); moulure("bois",BOIS2,a,b,[[0,1.46],[0.13,1.46],[0.22,1.56],[0.22,1.62],[0,1.62]]); pose("metal",boite(b - a,0.035,0.03),OR,(a + b)/2,1.42,0.115);
      for (let i = 0; i < 12; i++) { const x = s*(5.05 + i*1.22); if (Math.abs(x) > 17) continue; pose("bois",bloc(0.92,0.86,0.05,0.02),0x83502b,x,0.82,0.11); cadre("bois",BOIS2,x - 0.5,0.35,x + 0.5,1.29,0.11,0.05,0.05); }
      for (const x of [7.05,10.5,14]) {
        pose("bois",bloc(0.62,7.4,0.26,0.03),BOIS,s*x,5.3,0.13); for (const i of [-1,0,1]) pose("bois",boite(0.06,6.6,0.02),BOIS2,s*x + i*0.15,5.4,0.265);
        pose("metal",bloc(0.72,0.1,0.34,0.02),OR,s*x,1.72,0.15); pose("metal",bloc(0.76,0.16,0.36,0.03),OR,s*x,9,0.15);
      }
      // Appliques : bras de laiton, deux tulipes de verre.
      for (const x of [8.78,12.25]) { pose("metal",rond([[0.2,0],[0.18,0.06],[0.08,0.1],[0.001,0.12]],24),OR,s*x,4.05,0); for (const i of [-1,1]) { pose("metal",cable([[0,0,0.08],[i*0.12,-0.12,0.26],[i*0.27,0,0.3],[i*0.27,0.12,0.3]],0.022,16),OR,s*x,4.05,0); pose("lueur",tourne([[0.001,0],[0.07,0.02],[0.1,0.14],[0.13,0.32],[0.115,0.32]],18),0xffdfa2,s*x + i*0.27,4.17,0.3); pose("metal",tube(0.05,0.085,0.05),OR,s*x + i*0.27,4.17,0.3); } }
      cadre("metal",OR2,s*8.78 - 1.1,2.1,s*8.78 + 1.1,8.2,0.02,0.05,0.05); cadre("metal",OR2,s*12.25 - 1.1,2.1,s*12.25 + 1.1,8.2,0.02,0.05,0.05);
    }
    moulure("bois",BOIS2,-20,20,[[0,9.3],[0.2,9.3],[0.3,9.5],[0.3,9.62],[0.62,9.9],[0.62,10.1],[0,10.1]]); pose("metal",boite(40,0.05,0.04),OR,0,9.56,0.32);
    pose("mat",boite(44,0.2,14),0x0b1f17,0,10.2,7); for (let i = -5; i < 6; i++) pose("bois",bloc(0.4,0.42,14,0.05),BOIS2,i*3.4,9.95,7); for (const z of [3.2,7.4]) pose("bois",boite(40,0.34,0.36),BOIS2,0,9.97,z);
    coule(hall,dehors,false);

    // Les objets : lustres, potelets, plante, alarme, cameras.
    for (const x of [-5.4,5.4]) {
      pose("metal",tube(0.018,0.018,2.6,8),OR2,x,8.9,4.6); pose("metal",tourne([[0.05,-0.1],[0.3,0],[0.34,0.08],[0.1,0.2],[0.04,0.34]]),OR,x,7.36,4.6); pose("lueur",bille(0.42,26),0xffe6b0,x,7.02,4.6); pose("metal",tore(0.43,0.026,40,8),OR,x,7.02,4.6,PI/2); pose("metal",bille(0.07),OR,x,6.56,4.6);
    }
    [-4.5,-6.3,-8.1].forEach((x,i) => {
      pose("metal",tourne([[0.24,0],[0.24,0.04],[0.12,0.08],[0.036,0.12],[0.032,0.98],[0.06,1],[0.06,1.05],[0.03,1.08]]),OR,x,0,1.7); pose("metal",bille(0.07),OR,x,1.13,1.7);
      if (i < 2) pose("mat",cable([[x,0.96,1.7],[x - 0.5,0.62,1.7],[x - 0.9,0.52,1.7],[x - 1.3,0.62,1.7],[x - 1.8,0.96,1.7]],0.042),0x7d1710);
    });
    for (const x of [-9.9,6.0]) {
      pose("metal",tourne([[0.3,0],[0.42,0.2],[0.46,0.55],[0.5,0.6],[0.44,0.62],[0.42,0.5]]),OR2,x,0,0.95); pose("mat",tube(0.42,0.42,0.04),0x2a1a10,x,0.54,0.95);
      for (let i = 0; i < 13; i++) { const a = i*2.4,l = alea(0.75,1.25),f = relief(forme([[0,0],[0.1,0.35],[0.12,0.7],[0.06,1.1],[0,1.35],[-0.06,1.1],[-0.12,0.7],[-0.1,0.35]]),0.012,0.004),q = f.attributes.position; for (let k = 0; k < q.count; k++) { const h = q.getY(k); q.setZ(k,q.getZ(k) + h*h*0.42); } f.computeVertexNormals(); f.rotateX(alea(0.05,0.3)).rotateY(a); pose("laque",f,i % 2 ? 0x2c7a4a : 0x1f5f3c,x,0.55,0.95,0,0,0,l); }
    }
    // Le panneau d'alarme et sa gaine jusqu'au gyrophare.
    { const x = 5.36,y = 2.85; pose("use",bloc(0.96,1.36,0.16,0.03),0xc9c2ac,x,y,0.1); pose("mat",boite(0.7,0.34,0.02),0x06120c,x,y + 0.4,0.185); for (let i = 0; i < 12; i++) pose("mat",bloc(0.13,0.095,0.03,0.01),i === 9 ? 0x9e2117 : i === 11 ? 0x2f7f4c : 0x37423b,x - 0.2 + (i % 3)*0.2 - 0.06,y + 0.06 - Math.floor(i/3)*0.135,0.19); pose("metal",barre(0.05,0.05,0.04),ACIER,x + 0.34,y - 0.1,0.19); for (const [a,b] of [[-0.42,-0.62],[0.42,-0.62],[-0.42,0.62],[0.42,0.62]]) vis(x + a,y + b,0.18,0.022,ACIER2);
      pose("metal",cable([[x,y + 0.68,0.08],[x,4.2,0.08],[x,5,0.08],[x - 0.3,5.22,0.09],[x - 1,5.22,0.2]],0.032),ACIER2); for (const h of [3.8,4.6]) pose("metal",boite(0.15,0.05,0.05),ACIER2,x,h,0.07);
      pose("metal",bloc(0.98,0.66,0.05,0.02),OR,-5.36,3.3,0.04); for (const [a,b] of [[-0.42,-0.26],[0.42,-0.26],[-0.42,0.26],[0.42,0.26]]) vis(-5.36 + a,3.3 + b,0.07,0.02,OR2); }
    for (const x of [-3.8,3.8]) { pose("metal",barre(0.3,0.27,0.1,24),ACIER2,x,5.2,0.42); for (let i = 0; i < 4; i++) pose("metal",tore(0.215,0.012,14,6,PI),ACIER,x,5.2,0.48,PI/2,0,i*PI/4); }
    // Le gros cadre, ses boulons et ses gonds.
    pose("metal",rond([[2.78,0],[2.78,0.2],[2.73,0.27],[2.57,0.29],[2.52,0.36],[2.44,0.4],[2.35,0.38],[2.28,0.3],[2.28,-0.2]],96),OR,0,Y,0.06);
    for (let i = 0; i < 24; i++) { const a = (i + 0.5)/24*TAU; vis(Math.cos(a)*2.65,Y + Math.sin(a)*2.65,0.36,0.058,i % 2 ? ACIER : OR); }
    for (const y of [1.35,4.05]) { pose("metal",tube(0.2,0.2,0.86,28),ACIER,2.95,y,0.36); for (const k of [-0.47,0.47]) pose("metal",tube(0.24,0.24,0.1,28),OR,2.95,y + k,0.36); for (const k of [-0.16,0.16]) pose("metal",tore(0.202,0.014,30,6),ACIER2,2.95,y + k,0.36,PI/2); pose("metal",bloc(0.95,0.4,0.14,0.03),ACIER2,2.5,y,0.42,0,0.1,y > 3 ? 0.35 : -0.35); for (const k of [-0.25,0.1]) vis(2.5 + k,y + (y > 3 ? 1 : -1)*k*0.35,0.5,0.05,ACIER); }
    coule(hall,dehors);
    const ecran = image(0.66,0.3,paint(330,150,(g,w,h) => { g.fillStyle = "#04140c"; g.fillRect(0,0,w,h); g.font = `700 62px ${TITRE}`; g.textAlign = "center"; g.fillStyle = "#ff5a3c"; g.fillText("ALARME",w/2,66); g.fillStyle = "#6fe39a"; g.font = `700 38px ${TITRE}`; g.fillText("ZONE COFFRE",w/2,118); }),5.36,3.25,0.2,{ toneMapped: false });
    const plaque = image(0.9,0.58,paint(720,464,(g,w,h) => { g.textAlign = "center"; g.fillStyle = "#3a2208"; g.font = `700 118px ${TITRE}`; g.fillText("BANQUE MERIDIAN",w/2,150,w - 60); g.fillRect(90,190,w - 180,6); g.font = `700 92px ${TITRE}`; g.fillText("SALLE DU COFFRE",w/2,300,w - 90); g.font = "600 52px Barlow, sans-serif"; g.fillText("Personnel autorisé",w/2,392); }),-5.36,3.3,0.072);
    // Deux cameras qui surveillent la foreuse.
    for (const x of [-5.36,5.36]) {
      const c = new THREE.Group(); c.position.set(x,5.9,0.5);
      pose("use",bloc(0.26,0.24,0.6,0.03),0xd8d2bf); pose("use",bloc(0.32,0.03,0.74,0.01),0xd8d2bf,0,0.15,0.05); pose("mat",barre(0.1,0.11,0.16),NOIR,0,0,0.36); pose("metal",barre(0.075,0.075,0.02),0x1b2f4a,0,0,0.44); pose("lueur",bille(0.018,8),0xff3a22,0.09,0.08,0.31);
      coule(c,dehors); c.rotation.order = "YXZ"; camerasV.push(c); hall.add(c);
      pose("metal",tube(0.035,0.035,0.2,12),ACIER2,x,6.08,0.48); pose("metal",boite(0.07,0.07,0.48),ACIER2,x,6.18,0.25); pose("metal",bloc(0.26,0.26,0.05,0.01),ACIER2,x,6.18,0.03);
    }
    coule(hall,dehors);
    hall.add(ecran,plaque,quads([[0,0.02,0.55,7.4,1.5,0,1],...[-1,1].map(s => [s*12,0.02,0.35,17,1.4,0,1]),[-9.9,0.02,0.95,1.6,1.6,0,1],[6,0.02,0.95,1.6,1.6,0,1]],{ map: pied }));
    hall.add(quads([...[-1,1].flatMap(s => [8.78,12.25].map(x => [s*x,4.4,0.36,3.6,4.2,0xa8702c])),...[-5.4,5.4].map(x => [x,7.02,4.7,3.4,3.4,0xb8823a])],ADD));
  }
  const siren = new THREE.MeshStandardMaterial({ color: 0x5a120b,emissive: 0xff2a14,emissiveIntensity: 0,roughness: 0.25 });
  hall.add(many(new THREE.SphereGeometry(0.21,24,12,0,TAU,0,PI/2).rotateX(PI/2),siren,[[-3.8,5.2,0.46],[3.8,5.2,0.46]],false));
  const rouges = quads([[-3.8,5.2,0.8,3,3,0xff2a14],[3.8,5.2,0.8,3,3,0xff2a14]],ADD);
  hall.add(rouges);

  // ---- La porte ----

  const door = new THREE.Group(),volant = new THREE.Group(),couronne = new THREE.Group(),pignons = [];
  door.position.set(0,Y,0.16);
  {
    const grave = paint(1024,1024,(g,w) => {
      const c = w/2;
      g.fillStyle = "#aab5af"; g.fillRect(0,0,w,w);
      for (let i = 0; i < 700; i++) { const a = alea(0,TAU); g.strokeStyle = i % 2 ? "#ffffff30" : "#3c494130"; g.lineWidth = alea(0.5,2); g.beginPath(); g.arc(c,c,alea(20,c),a,a + alea(0.3,1.6)); g.stroke(); }
      const cercle = (r,l,k) => { g.strokeStyle = k; g.lineWidth = l; g.beginPath(); g.arc(c,c,r*c,0,7); g.stroke(); };
      g.fillStyle = "#6f7f76"; g.beginPath(); g.arc(c,c,c*0.83,0,7); g.fill();
      for (let i = 0; i < 500; i++) { const a = alea(0,TAU); g.strokeStyle = i % 2 ? "#ffffff22" : "#1c272133"; g.lineWidth = 1.2; g.beginPath(); g.arc(c,c,alea(20,c*0.82),a,a + alea(0.3,1.6)); g.stroke(); }
      // Guilloche : une rosace gravee.
      g.lineWidth = 1.6; for (let i = 0; i < 40; i++) { g.save(); g.translate(c,c); g.rotate(i/40*TAU); g.strokeStyle = "#28342d88"; g.beginPath(); g.ellipse(c*0.36,0,c*0.4,c*0.2,0,0,7); g.stroke(); g.restore(); }
      cercle(0.83,9, "#26312a"); cercle(0.815,3, "#dfe8e2"); cercle(0.975,5, "#46534b"); cercle(0.955,2, "#e6eee9");
      for (let i = 0; i < 180; i++) { const a = i/180*TAU,k = i % 15 ? 0.79 : 0.765; g.strokeStyle = "#1f2a24"; g.lineWidth = i % 15 ? 2 : 5; g.beginPath(); g.moveTo(c + Math.cos(a)*c*0.808,c + Math.sin(a)*c*0.808); g.lineTo(c + Math.cos(a)*c*k,c + Math.sin(a)*c*k); g.stroke(); }
      g.font = `700 66px ${TITRE}`; g.textAlign = "center"; g.textBaseline = "middle";
      const mots = [..."BANQUE MERIDIAN  •  COFFRE PRINCIPAL  •  "];
      mots.forEach((l,i) => { const a = i/mots.length*TAU - PI*0.83; g.save(); g.translate(c + Math.cos(a)*c*0.896,c + Math.sin(a)*c*0.896); g.rotate(a + PI/2); g.fillStyle = "#f4faf6"; g.fillText(l,1.5,4); g.fillStyle = "#1a251f"; g.fillText(l,0,2); g.restore(); });
    });
    const metalG = std(rue,0.33,0.8,{ map: grave,bumpMap: grave,bumpScale: 1.6,side: THREE.DoubleSide },true);
    // Le fond grave, puis l'anneau qui avance : meme image, deux profondeurs.
    door.add(part(new THREE.CircleGeometry(R - 0.03,96),metalG,0,0,0.14));
    { const g = new THREE.RingGeometry(1.92,R - 0.05,96,1); const u = g.attributes.uv,q = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i,q.getX(i)/(R - 0.05)/2 + 0.5,q.getY(i)/(R - 0.05)/2 + 0.5); door.add(part(g,metalG,0,0,0.3)); }
    pose("metal",rond([[R - 0.04,-0.3],[R - 0.04,0.27],[R - 0.07,0.3]],96),ACIER); pose("metal",rond([[1.94,0.3],[1.9,0.33],[1.86,0.3],[1.85,0.14]],96),OR);
    pose("mat",new THREE.CircleGeometry(R - 0.05,64),SOMBRE,0,0,-0.28);
    for (let i = 0; i < 10; i++) {
      ici.makeRotationZ(i/10*TAU);
      pose("metal",tube(0.105,0.105,0.8,20),ACIER,0,1.49,0.3); pose("metal",tube(0.075,0.075,0.16,16),ACIER2,0,1.04,0.3); for (const y of [1.14,1.84]) pose("metal",tube(0.135,0.135,0.07,20),OR,0,y,0.3); pose("metal",tore(0.107,0.012,20,6),ACIER2,0,1.52,0.3,PI/2);
      pose("metal",bloc(0.42,0.24,0.2,0.025),ACIER2,0,1.36,0.25); pose("metal",bloc(0.3,0.14,0.09,0.02),OR,0,1.36,0.38); for (const x of [-0.17,0.17]) vis(x,1.36,0.355,0.026,ACIER);
      ici.makeRotationZ((i + 0.5)/10*TAU); vis(0,1.68,0.15,0.045,ACIER2);
    }
    ici.identity();
    pose("metal",rond([[0.42,0.14],[0.42,0.28],[0.38,0.32],[0.2,0.34],[0.2,0.6],[0.001,0.6]],40),ACIER2); for (let i = 0; i < 8; i++) vis(Math.cos(i*PI/4)*0.31,Math.sin(i*PI/4)*0.31,0.34,0.026,OR);
    coule(door,porteM);
    // Le mecanisme : une couronne et trois pignons, puis le volant.
    pose("metal",engrenage(0.7,30,0.07,true),OR2,0,0,0.2); coule(couronne,porteM);
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(),a = PI/2 + PI/10 + i*TAU/3; g.position.set(Math.cos(a)*0.87,Math.sin(a)*0.87,0.19); pose("metal",engrenage(0.21,9,0.1),ACIER,0,0,0); vis(0,0,0.12,0.05,OR); coule(g,porteM); pignons.push(g); door.add(g); }
    pose("metal",tore(0.56,0.05,56,12),OR,0,0,0.62); pose("metal",rond([[0.2,0.52],[0.2,0.66],[0.15,0.72],[0.06,0.74],[0.001,0.78]],32),OR);
    for (let i = 0; i < 5; i++) { ici.makeRotationZ(i/5*TAU); pose("metal",tube(0.036,0.03,0.76,12),OR,0,0.4,0.62); pose("laque",tourne([[0.03,0],[0.055,0.05],[0.05,0.16],[0.062,0.24],[0.04,0.29],[0.001,0.3]],16),ROUGE,0,0.7,0.62); }
    ici.identity(); coule(volant,porteM);
    door.add(couronne,volant);
    hall.add(door);
  }
  // La tranche du trou : acier, cuivre, beton arme, acier. Ridee par la meche, rougie, noircie.
  const COUPE = ["#b9c4be", "#59665f", "#c77b3a", "#8d8877", "#7a7567", "#8d8877", "#4e5a53", "#b9c4be"];
  const tranche = feu => paint(1024,128,(g,w,h) => {
    COUPE.forEach((c,i) => { g.fillStyle = feu ? ["#ff7a22", "#e2470e", "#ffb347", "#8a1f04", "#6b1503", "#8a1f04", "#e2470e", "#ff9a3a"][i] : c; g.fillRect(0,i*h/8,w,h/8 + 1); });
    for (let i = 0; i < 260; i++) { const x = alea()*w,y = alea()*h; g.fillStyle = feu ? (i % 3 ? "#00000066" : "#ffd98a77") : (i % 2 ? "#1a1a1744" : "#ffffff33"); g.fillRect(x,y,alea(6,60),alea(1,4)); }
    if (!feu) for (let i = 0; i < 22; i++) { g.fillStyle = "#2b1a12"; g.beginPath(); g.arc((i + 0.5)*w/22,h*(i % 2 ? 0.5 : 0.62),6,0,7); g.fill(); g.fillStyle = "#a0603a"; g.beginPath(); g.arc((i + 0.5)*w/22 - 1,h*(i % 2 ? 0.5 : 0.62) - 1,4,0,7); g.fill(); }
  });
  const layers = std(rue,0.5,0.35,{ side: THREE.BackSide,emissive: 0xffffff,emissiveIntensity: 0,map: tranche(false),emissiveMap: tranche(true) });
  const bore = new THREE.Group(),griffes = new THREE.MeshStandardMaterial({ color: 0x2b2622,metalness: 0.7,roughness: 0.45,side: THREE.DoubleSide,emissive: 0xff5a14,emissiveIntensity: 0 });
  {
    const g = new THREE.CylinderGeometry(HOLE + 0.03,HOLE + 0.03,1.06,120,22,true).rotateX(PI/2),q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i),y = q.getY(i),z = q.getZ(i),a = Math.atan2(y,x),k = 1 + Math.sin(z*34 + a*2)*0.012 + Math.sin(a*17 + z*5)*0.012 + Math.sin(a*41 + 1.3)*0.008; q.setXY(i,x*k,y*k); }
    g.computeVertexNormals();
    bore.add(part(g,layers,0,Y,-0.2,false));
    // La tole dechiree : des griffes repliees autour du bord.
    const p = [];
    for (let i = 0; i < 30; i++) { const a = (i + alea(-0.3,0.3))/30*TAU,l = alea(0.07,0.13),out = alea(0.08,0.24),z = alea(0.08,0.26),P = (b,r,h) => [Math.cos(b)*r,Y + Math.sin(b)*r,0.3 + h],A = P(a - l,HOLE + 0.02,0),B = P(a + l,HOLE + 0.02,0),C = P(a + alea(-0.04,0.04),HOLE + out,z),D = P(a,HOLE + 0.05 + out*0.3,z*0.75); p.push(...A,...B,...D,...A,...D,...C,...B,...C,...D); }
    const t = new THREE.BufferGeometry(); t.setAttribute("position",new THREE.Float32BufferAttribute(p,3)); t.computeVertexNormals();
    bore.add(part(t,griffes));
    hall.add(bore);
  }
  // Gravats et copeaux : ils s'accumulent pendant que la meche avance.
  const tombe = (n,r) => Array.from({ length: n },() => { const a = alea(-PI,PI),k = Math.sqrt(alea())*r; return [Math.cos(a)*k*1.25,0.03 + Math.max(0,0.16 - k*0.07),1.35 + Math.sin(a)*k*0.62,alea(0,6),alea(0.35,1.25),alea(0,3),alea(0,3)]; });
  const gravats = many(new THREE.DodecahedronGeometry(0.075),std(rue,0.9,0,{ flatShading: true }),tombe(90,1.7)),copeaux = many(new THREE.TorusGeometry(0.06,0.013,3,8,4.4),std(rue,0.28,0.9,{ color: 0xc4cfc8 }),tombe(130,2.1),false);
  for (let i = 0; i < 90; i++) gravats.setColorAt(i,teinte.set([0x8d8877,0x6d695d,0xa5672f,0x59665f][i % 4]));
  hall.add(gravats,copeaux);

  // ---- La foreuse : son axe vise le centre de la porte, la pointe du foret est a l'origine ----

  const rig = new THREE.Group(),tool = new THREE.Group(),bit = new THREE.Group();
  {
    const ORANGE = 0xd9701c,core = new THREE.ConeGeometry(HOLE - 0.13,LONG,48).rotateX(-PI/2);
    pose("metal",core,0x65716b,0,0,LONG/2);
    const flute = phase => {
      const p = [],ix = [],steps = 260,at = (t,r,z) => { const a = t*4.5*TAU + phase; p.push(Math.cos(a)*r,Math.sin(a)*r,z); };
      for (let i = 0; i <= steps; i++) { const t = Math.max(0.004,i/steps),r = (HOLE - 0.15)*t,w = 0.03 + t*0.12,h = Math.min(0.15,t*0.5); at(t,r,t*LONG - w); at(t,r + h,t*LONG - w*0.2); at(t,r + h,t*LONG + w*0.2); at(t,r,t*LONG + w); if (i) for (let k = 0; k < 3; k++) { const a = (i - 1)*4 + k,b = i*4 + k; ix.push(a,a + 1,b,a + 1,b + 1,b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(p,3)); g.setIndex(ix); g.computeVertexNormals();
      return g;
    };
    bit.add(part(mergeGeometries([flute(0),flute(PI)]),std(rue,0.22,0.92,{ color: 0xdde5e0,side: THREE.DoubleSide })));
    // Des plaquettes de carbure sur les deux helices.
    for (const ph of [0,PI]) for (let i = 6; i < 40; i++) { const t = i/40,a = t*4.5*TAU + ph,r = (HOLE - 0.15)*t + Math.min(0.15,t*0.5); pose("metal",boite(0.05,0.1*(0.5 + t),0.07),i % 3 ? OR2 : 0x3a3128,Math.cos(a)*r,Math.sin(a)*r,t*LONG - 0.02,0,0,a); }
    pose("metal",rond([[0.9,3.05],[1.03,3.12],[1.03,3.5],[0.93,3.56],[0.93,4.0],[1.03,4.06],[1.03,4.4],[0.9,4.45]],48),0x8f9a94);
    pose("metal",barre(0.99,0.99,1.3,48),0x7c8882,0,0,3.74); for (const z of [3.2,4.22]) pose("metal",tore(1.0,0.05,48,8),0xb9c4be,0,0,z);
    for (let i = 0; i < 6; i++) { ici.makeRotationZ(i*PI/3); pose("metal",bloc(0.34,0.16,0.66,0.03),0x3b4640,0,1.01,3.72); pose("metal",tube(0.05,0.05,0.05,6),ACIER,0,1.11,3.56); pose("metal",tube(0.05,0.05,0.05,6),ACIER,0,1.11,3.88); }
    ici.identity(); coule(bit,dehors);

    const ruban = carreaux(paint(512,64,(g,w,h) => { g.fillStyle = "#f2c230"; g.fillRect(0,0,w,h); g.fillStyle = "#18211d"; for (let x = -64; x < w; x += 64) { g.beginPath(); g.moveTo(x,h); g.lineTo(x + 32,h); g.lineTo(x + 64,0); g.lineTo(x + 32,0); g.fill(); } nuage(g,0,0,w,h,["#4a3a1a77", "#1a140c66"],26,8,40); for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? "#6b655a" : "#2a251d"; g.fillRect(alea()*w,alea()*h,alea(2,16),alea(1,4)); } }),1);
    tool.add(bit,part(barre(1.26,1.26,0.44,64),std(rue,0.5,0.2,{ map: ruban }),0,0,4.98));
    pose("mat",rond([[1.1,4.4],[1.26,4.42],[1.26,4.74],[1.1,4.8]],48),NOIR); pose("use",barre(1.2,1.2,0.36,48),0x39433e,0,0,4.6); pose("use",barre(1.17,1.17,1.9,56),ORANGE,0,0,6.1); pose("use",rond([[1.17,7.05],[1.12,7.2],[0.86,7.46],[0.5,7.5],[0.5,7.78],[0.001,7.8]],48),0x39433e);
    for (const z of [5.24,7.02]) { pose("metal",tore(1.19,0.045,56,8),0x8f9a94,0,0,z); for (let i = 0; i < 14; i++) { const a = i/14*TAU; pose("metal",barre(0.045,0.045,0.1,6),ACIER,Math.cos(a)*1.2,Math.sin(a)*1.2,z); } }
    for (let i = 0; i < 16; i++) { const a = i/16*TAU; if (Math.sin(a) > 0.72 || Math.sin(a) < -0.72 || Math.cos(a) < -0.9) continue; ici.makeRotationZ(a - PI/2); pose("mat",bloc(0.1,0.16,1.4,0.02),0x1d2622,0,1.2,6.12); }
    ici.identity();
    // Dessus : poignee, phare de travail. Flanc gauche : boitier, manometre, plaque.
    pose("metal",cable([[0,1.1,5.5],[0,1.52,5.55],[0,1.6,6.1],[0,1.52,6.65],[0,1.1,6.7]],0.05),0x8f9a94); pose("mat",barre(0.075,0.075,0.6,16),NOIR,0,1.59,6.1);
    pose("metal",boite(0.08,0.36,0.08),ACIER2,-0.34,1.32,4.62); pose("use",barre(0.13,0.22,0.34,24),ORANGE,-0.34,1.58,4.6); pose("lueur",barre(0.19,0.19,0.02,24),0xfff4d8,-0.34,1.58,4.425);
    ici.makeRotationZ(PI/2 + 0.16); pose("use",bloc(0.62,0.22,0.9,0.04),0x4a554f,0,1.24,6.1); pose("metal",tube(0.17,0.17,0.08,28),OR,0.12,1.38,5.86); pose("lueur",tube(0.14,0.14,0.085,28),0xf3ead2,0.12,1.38,5.86); pose("mat",boite(0.012,0.02,0.12),ROUGE,0.14,1.425,5.89,0,0.7); for (const [z,h] of [[6.12,0x9e2117],[6.3,0x2f7f4c]]) pose("laque",tube(0.055,0.05,0.08,18),h,0.12,1.38,z); pose("metal",tube(0.02,0.02,0.22,10),ACIER,-0.14,1.42,6.22,0.5); pose("laque",bille(0.045),ROUGE,-0.14,1.52,6.28);
    ici.identity();
    // Durites et cables : ils pendent, puis filent au sol.
    pose("mat",cable([[-0.85,0.7,4.7],[-1.35,0.95,5.1],[-1.5,0.3,5.7],[-1.36,-0.5,6.5],[-0.7,-0.6,7.5]],0.055),NOIR); pose("mat",cable([[-0.95,0.35,4.7],[-1.5,0.35,5.2],[-1.6,-0.35,5.9],[-1.3,-0.95,6.9],[-0.4,-1.4,7.8]],0.045),0x7a1a10);
    pose("mat",cable([[0,0.1,7.7],[-0.1,0.1,8.3],[-0.2,-1.4,8.9],[0.6,-2.55,9.2],[4,-2.6,8.6],[12,-2.6,9.4]],0.085,60),NOIR); pose("mat",cable([[0.2,-0.1,7.7],[0.3,-0.3,8.2],[0.5,-1.7,8.5],[1.4,-2.58,8.7],[5,-2.62,9.2],[12,-2.62,8.8]],0.06,60),0xc98a1e); for (const [x,y,z] of [[-0.85,0.7,4.66],[-0.95,0.35,4.66],[0,0.1,7.8]]) pose("metal",barre(0.09,0.09,0.14,6),OR,x,y,z);
    // Le chariot roule sur les rails.
    for (const z of [5.3,6.9]) { pose("use",bloc(3.44,0.22,0.34,0.03),0x2f3934,0,-0.98,z); for (const x of [-1,1]) { pose("metal",tube(0.15,0.15,0.1,20),ACIER,x*1.73,-1.04,z,0,0,PI/2); pose("metal",bloc(0.16,0.42,0.4,0.02),OR2,x*1.42,-0.8,z); vis(x*1.42,-0.72,z + 0.2,0.04,ACIER); } pose("use",rond([[1.24,-0.12],[1.24,0.12],[1.1,0.12]],40),0x2f3934,0,0,z); }
    coule(tool,dehors);
    for (const x of [-1.55,1.55]) {
      pose("metal",boite(0.24,0.05,7.8),ACIER,x,-1.11,5.4); pose("metal",boite(0.07,0.2,7.8),ACIER2,x,-1.22,5.4); pose("metal",boite(0.24,0.05,7.8),ACIER,x,-1.34,5.4);
      for (let i = 0; i < 60; i++) pose("metal",boite(0.05,0.05,0.06),0x8f9a94,x*0.88,-1.09,1.7 + i*0.125);
      for (const z of [1.75,5.4,8.9]) { pose("use",bloc(0.2,1.12,0.2,0.02),ORANGE,x,-1.92,z); pose("metal",tube(0.055,0.055,0.34,14),ACIER,x,-2.5,z); for (let i = 0; i < 4; i++) pose("metal",tore(0.057,0.01,14,5),ACIER2,x,-2.4 - i*0.05,z,PI/2); pose("use",bloc(0.62,0.07,0.62,0.015),0x2f3934,x,-Y + 0.05,z); for (const a of [-0.22,0.22]) for (const b of [-0.22,0.22]) pose("metal",tube(0.04,0.04,0.05,6),ACIER,x + a,-Y + 0.11,z + b); pose("metal",boite(0.3,0.12,0.26),0x2f3934,x,-1.42,z); }
      pose("use",bloc(0.1,0.1,3.8,0.02),ORANGE,x,-1.92,3.6,0.2); pose("use",bloc(0.1,0.1,3.7,0.02),ORANGE,x,-1.92,7.15,-0.2);
    }
    for (const z of [1.75,5.4,8.9]) pose("use",bloc(3,0.12,0.12,0.02),0x2f3934,0,-2.2,z);
    // Par terre : une caisse a outils et une meche usee.
    pose("use",bloc(0.9,0.42,0.46,0.03),ROUGE,-2.75,-Y + 0.21,2.5,0,0.5); pose("use",bloc(0.94,0.1,0.5,0.03),0x7d1710,-2.75,-Y + 0.46,2.5,0,0.5); pose("metal",tore(0.16,0.022,20,8,PI),ACIER,-2.75,-Y + 0.5,2.5,0,0.5);
    pose("metal",new THREE.ConeGeometry(0.2,0.9,20),0x4a4038,-2.4,-Y + 0.2,3.5,PI/2,0,0.7); pose("metal",tube(0.15,0.15,0.4,20),ACIER2,-2.0,-Y + 0.2,3.98,PI/2,0,0.7);
    coule(rig,dehors);
    rig.add(tool,quads([[0,-Y + 0.025,5.4,5,10,0,1],[-2.75,-Y + 0.026,2.5,1.5,1.2,0,1]],{ map: pied }));
    rig.position.y = Y;
    hall.add(rig);
  }

  // ---- Etincelles, fumee, eclat, poussiere et billets ----

  const SPARKS = 230,spark = Array.from({ length: SPARKS },() => ({ p: V(0,-9,0),v: V(),life: 0,k: 1 }));
  const sparks = new THREE.InstancedMesh(boite(0.014,0.014,1),new THREE.MeshBasicMaterial({ ...ADD,transparent: true,depthWrite: false }),SPARKS);
  sparks.frustumCulled = false;
  const chaud = new THREE.Color(0xfff2cc),tiede = new THREE.Color(0xff9a2e),froid = new THREE.Color(0x9a2406);
  spark.forEach((_,i) => sparks.setColorAt(i,chaud));
  const sprite = (color,more) => new THREE.Sprite(new THREE.SpriteMaterial({ map: halo,color,transparent: true,depthWrite: false,opacity: 0,...more }));
  const smoke = Array.from({ length: 14 },(_,i) => { const s = sprite(0xb7ad97); s.userData = { at: i/14,x: rnd(-1,1),z: rnd(0.4,1.6),turn: rnd(-1,1) }; hall.add(s); return s; });
  const braise = sprite(0xff9a3a,ADD),eclat = sprite(0xffe2a0,{ ...ADD,depthTest: false });
  braise.position.set(0,Y,FACE + 0.4); eclat.position.set(0,Y,0.9); eclat.renderOrder = 5;
  // La lumiere qui sort du trou : un cone raye, fondu au bout.
  const rayons = new THREE.Mesh(new THREE.CylinderGeometry(3.1,HOLE*0.98,6,64,1,true).rotateX(PI/2),new THREE.MeshBasicMaterial({ ...ADD,transparent: true,depthWrite: false,side: THREE.BackSide,opacity: 0,map: paint(512,128,(g,w,h) => {
    for (let i = 0; i < 150; i++) { const x = alea()*w,l = alea(2,26),c = g.createLinearGradient(0,0,0,h),a = alea(0.03,0.2); c.addColorStop(0, "rgba(255,214,130,0)"); c.addColorStop(1, `rgba(255,214,130,${a})`); g.fillStyle = c; g.fillRect(x,0,l,h); }
  }) }));
  rayons.position.set(0,Y,3.2);
  const GRAINS = 170,grain = Array.from({ length: GRAINS },() => [Math.random(),Math.random(),Math.random(),rnd(0,6)]);
  const poussiere = new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(new Float32Array(GRAINS*3),3)),new THREE.PointsMaterial({ map: halo,size: 0.075,color: 0xffe2ae,transparent: true,opacity: 0.6,depthWrite: false,...ADD }));
  poussiere.frustumCulled = false;
  const papier = billMat.clone(); // les memes billets que ceux de Gaston
  papier.map = paint(256,116,(g,w,h) => billet(g,0,0,w,h)); papier.roughness = 0.8; papier.side = THREE.DoubleSide;
  const plie = new THREE.PlaneGeometry(0.62,0.28,6,1);
  { const p = plie.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i,0.03*Math.cos(p.getX(i)*7.6) + 0.014*Math.sin(p.getX(i)*13)); plie.computeVertexNormals(); }
  const BILLS = 120,seeds = Array.from({ length: BILLS },() => [Math.random(),rnd(-1,1),rnd(-1,1),rnd(0.12,0.24),rnd(1,4)]);
  const flying = new THREE.InstancedMesh(plie,papier,BILLS);
  flying.frustumCulled = false;
  hall.add(sparks,braise,eclat,rayons);
  root.add(flying,poussiere);

  // ---- L'interieur ----

  const bag = new THREE.Group(),fan = new THREE.Group(),letters = [];
  {
    const deep = ROOM.front - ROOM.back,mid = (ROOM.front + ROOM.back)/2,X = ROOM.x,B = ROOM.back;
    const room = part(boite(X*2,ROOM.y,deep),std(salle,0.8,0,{ color: 0x1d4635,side: THREE.BackSide }),0,ROOM.y/2 - 0.02,mid,false);
    room.receiveShadow = true;
    const ground = part(new THREE.PlaneGeometry(X*2,deep),std(salle,0.22,0.1,{ map: carreaux(dalles(1024,4,[["#dccb9c",["#f3e7c088", "#ac986a66"], "#8d784a"],["#1d4d3a",["#2f6d5288", "#0d302377"], "#a4c8ac"]]),X*2/4.4,deep/4.4) }),0,0.012,mid);
    ground.rotation.x = -PI/2;
    const carpet = part(new THREE.PlaneGeometry(6.2,3.8),std(salle,0.95,0,{ map: paint(620,380,(g,w,h) => { g.fillStyle = "#641109"; g.fillRect(0,0,w,h); for (const [m,l,c] of [[14,10, "#c9973f"],[34,4, "#c9973f"],[60,22, "#123d2c"],[84,3, "#c9973f"]]) { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(m,m,w - m*2,h - m*2); } for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? "#0000001c" : "#ffb09a16"; g.fillRect(alea()*w,alea()*h,2,2); } }) }),0,0.022,-7);
    carpet.rotation.x = -PI/2;
    room.renderOrder = ground.renderOrder = 3; carpet.renderOrder = 2;
    inside.add(room,ground,carpet);

    // Les murs de coffrets : une porte modele, repetee, et un numero grave pour chacune.
    const bricks = [],bars = [],portes = [],tiroirs = [],numeros = [],ROW = 9,COL = 12;
    for (const side of [-1,1]) for (let row = 0; row < ROW; row++) for (let col = 0; col < COL; col++) {
      const n = (side > 0 ? 108 : 0) + col*ROW + (ROW - row),open = [17,41,60,76,131,150,171,196].includes(n) ? alea(0.3,0.55) : 0,x = side*(X - 0.5 - open),y = 0.5 + row*0.62,z = -1.5 - col*0.95;
      portes.push([x,y,z,-side*PI/2]);
      const q = new THREE.PlaneGeometry(0.27,0.13).rotateY(-side*PI/2).translate(x - side*0.062,y + 0.13,z),u = q.attributes.uv,k = n - 1;
      for (let i = 0; i < 4; i++) u.setXY(i,(k % 16 + u.getX(i))/16,1 - (Math.floor(k/16) + 1 - u.getY(i))/14);
      numeros.push(q);
      if (open) { tiroirs.push([x + side*0.42,y - 0.02,z,0]); for (let i = 0; i < 3; i++) (n % 2 ? bars : bricks).push([x + side*(0.12 + i*0.05),y + 0.16 + (i % 2)*0.1,z + (i - 1)*0.24,PI/2*(n % 2) + alea(-0.2,0.2),0.6]); }
    }
    pose("metal",relief(forme([[-0.4,-0.25],[0.4,-0.25],[0.4,0.25],[-0.4,0.25]]),0.03,0.025,1),0x93a29a); cadre("metal",0x6b7a72,-0.36,-0.21,0.36,0.21,0.06,0.02,0.014); for (const y of [-0.15,0.15]) pose("metal",boite(0.05,0.12,0.05),0x6b7a72,-0.42,y,0.035);
    const facade = mergeGeometries(tas.metal); tas = {};
    pose("metal",tore(0.075,0.017,7,4,PI),0xffffff,-0.05,-0.05,0.075,0.35,0,PI); for (const x of [0.17,0.27]) { pose("metal",new THREE.CircleGeometry(0.04,8),0xffffff,x,-0.06,0.07); pose("metal",new THREE.PlaneGeometry(0.012,0.036),0x2a1a08,x,-0.06,0.072); }
    const ferrure = mergeGeometries(tas.metal); tas = {};
    const acier = std(salle,0.36,0.8,{ vertexColors: true }),laiton = std(salle,0.3,0.85,{ vertexColors: true,color: OR });
    const murs = many(facade,acier,portes,false); murs.receiveShadow = true; portes.forEach((_,i) => murs.setColorAt(i,teinte.setScalar(alea(0.78,1.08))));
    inside.add(murs,many(ferrure,laiton,portes,false),many(boite(0.84,0.4,0.74),std(salle,0.5,0.7,{ color: 0x55645c }),tiroirs));
    inside.add(new THREE.Mesh(mergeGeometries(numeros),std(salle,0.45,0.2,{ map: paint(1024,504,(g,w,h) => { g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i < 216; i++) { const x = i % 16*64,y = Math.floor(i/16)*36; g.fillStyle = "#e9d9a8"; g.fillRect(x,y,64,36); g.strokeStyle = "#8a6420"; g.lineWidth = 3; g.strokeRect(x + 2,y + 2,60,32); g.fillStyle = "#1c1408"; g.font = `700 29px ${TITRE}`; g.fillText(String(i + 1).padStart(3, "0"),x + 32,y + 20); } }) })));
    for (const s of [-1,1]) {
      const x = s*(X - 0.42);
      pose("mat",boite(0.1,5.8,11.6),0x0e1a15,x,3,-6.72); pose("metal",bloc(0.26,0.2,11.7,0.03),ACIER2,x - s*0.08,0.1,-6.72); pose("metal",bloc(0.34,0.16,11.7,0.03),OR,x - s*0.08,5.9,-6.72);
      for (let i = 0; i <= 4; i++) { pose("metal",bloc(0.16,5.6,0.08,0.02),OR2,x - s*0.1,3,-1.02 - i*2.85); }
      pose("lueur",boite(0.05,0.03,11.4),0xffd391,x - s*0.26,5.8,-6.72);
    }

    // Le fond : deux travees de tablettes eclairees, une niche au milieu.
    const etage = [1.15,2.55,3.95];
    pose("bois",boite(X*2,0.7,0.3),BOIS2,0,0.35,B + 0.15); moulure("metal",OR,-X,X,[[B,0.7],[B + 0.34,0.7],[B + 0.38,0.76],[B,0.8]]); pose("bois",boite(X*2,0.5,0.9),BOIS2,0,5.75,B + 0.45); pose("metal",boite(X*2,0.06,0.06),OR,0,5.5,B + 0.9);
    for (const x of [-4.86,-1.72,1.72,4.86]) { pose("bois",bloc(0.3,4.9,0.92,0.03),BOIS,x,3.1,B + 0.46); pose("metal",bloc(0.36,0.12,0.98,0.02),OR,x,0.84,B + 0.46); pose("metal",bloc(0.36,0.12,0.98,0.02),OR,x,5.42,B + 0.46); pose("metal",boite(0.05,4.3,0.02),OR2,x,3.1,B + 0.93); }
    for (const s of [-1,1]) for (const y of etage) {
      pose("bois",bloc(2.86,0.1,0.86,0.02),BOIS,s*3.29,y,B + 0.45); pose("metal",boite(2.86,0.05,0.03),OR,s*3.29,y,B + 0.89); pose("lueur",boite(2.7,0.025,0.05),0xffc877,s*3.29,y + 1.27,B + 0.12);
      for (let i = 0; i < 4; i++) { const x = s*3.29 + (i - 1.5)*0.68; if ((i + etage.indexOf(y) + (s > 0)) % 2) for (let l = 0; l < 4; l++) for (let k = 0; k < 4 - l; k++) bars.push([x + (k - (3 - l)/2)*0.17,y + 0.105 + l*0.095,B + 0.45,0,0.44]); else for (let l = 0; l < 6; l++) for (const k of [-0.13,0.13]) bricks.push([x + alea(-0.02,0.02),y + 0.11 + l*0.115,B + 0.42 + k,alea(-0.08,0.08),0.8]); }
    }
    pose("mat",boite(3.2,4.6,0.04),0x0f3324,0,3.1,B + 0.06); cadre("metal",OR,-1.42,0.98,1.42,5.3,B + 0.1,0.05,0.05);
    pose("metal",tore(1.02,0.06,64),OR,0,3.5,B + 0.14); for (const k of [0.34,0.7]) { const e = tore(0.98,0.03,48,6); e.scale(k,1,1); pose("metal",e,OR,0,3.5,B + 0.13); } pose("metal",boite(0.04,2,0.04),OR,0,3.5,B + 0.13); for (const [y,l] of [[0,2],[0.48,1.74],[-0.48,1.74]]) pose("metal",boite(l,0.04,0.04),OR,0,3.5 + y,B + 0.13);
    // Plafond a caissons, conduite et oeil de surveillance.
    for (const z of [-1.6,-4.6,-8.8,-11.4]) pose("bois",bloc(X*2,0.34,0.36,0.04),BOIS2,0,ROOM.y - 0.16,z); for (const x of [-3,3]) pose("bois",bloc(0.36,0.34,deep,0.04),BOIS2,x,ROOM.y - 0.17,mid);
    for (const z of [-3.1,-6.7,-10.1]) { pose("metal",bloc(3.4,0.08,0.7,0.02),OR,0,ROOM.y - 0.13,z); pose("lueur",boite(3.2,0.03,0.52),0xffefc8,0,ROOM.y - 0.175,z); }
    pose("mat",new THREE.SphereGeometry(0.2,20,10,0,TAU,PI/2,PI/2),0x0a0f0d,1.6,ROOM.y - 0.34,-8.8); pose("lueur",bille(0.022,8),0xff3a22,1.6,ROOM.y - 0.5,-8.66);
    coule(inside,dedans,false);

    // Les chariots charges d'or et de liasses.
    for (const [cx,cz,or] of [[-3.5,-5.2,1],[3.5,-8.8,1],[3.6,-5.2,0],[-3.6,-8.8,0]]) {
      pose("bois",bloc(3,0.1,2.2,0.02),0x8a5a30,cx,0.27,cz); for (const s of [-1,1]) { pose("metal",bloc(3.06,0.1,0.08,0.02),ACIER2,cx,0.25,cz + s*1.1); pose("metal",bloc(0.08,0.1,2.24,0.02),ACIER2,cx + s*1.5,0.25,cz); for (const t of [-1,1]) { pose("mat",tube(0.1,0.1,0.07,18),NOIR,cx + s*1.25,0.11,cz + t*0.86,0,0,PI/2); vis(cx + s*1.25,0.25,cz + t*1.13,0.03,OR); } }
      if (or) for (let l = 0; l < 6; l++) for (let i = 0; i < 6 - l; i++) for (let k = 0; k < 2; k++) bars.push([cx + (i - (5 - l)/2)*0.47,0.42 + l*0.202,cz + (k - 0.5)*0.97 + alea(-0.015,0.015),alea(-0.02,0.02)]);
      else for (let l = 0; l < 8; l++) for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) if (l < 5 || (i*7 + k*3) % 5 > l - 5) bricks.push([cx + (i - 2)*0.53 + alea(-0.01,0.01),0.4 + l*0.146,cz + (k - 2.5)*0.3,alea(-0.04,0.04)]);
    }
    for (const [x,z,r] of [[-1.7,-4.4,0.5],[2,-5.9,-0.4],[-2,-6.6,1.1],[1.75,-4.7,2]]) bricks.push([x,0.1,z,r]);

    // La table : bois, feutre, laiton. Dessus, une lampe de banquier, la liste et des cles.
    const TZ = -7.4;
    pose("bois",bloc(4.5,0.16,2.1,0.04),BOIS,0,0.99,TZ); pose("bois",bloc(4.2,0.2,1.8,0.03),BOIS2,0,0.82,TZ); pose("mat",boite(4.14,0.012,1.74),0x155238,0,1.075,TZ);
    for (const x of [-2.09,2.09]) pose("metal",boite(0.025,0.014,1.78),OR,x,1.076,TZ); for (const z of [-0.88,0.88]) pose("metal",boite(4.2,0.014,0.025),OR,0,1.076,TZ + z);
    for (const x of [-1,1]) for (const z of [-1,1]) { pose("bois",tourne([[0.07,0],[0.09,0.06],[0.06,0.12],[0.1,0.3],[0.12,0.5],[0.07,0.6],[0.11,0.66],[0.11,0.74]],18),BOIS,x*1.95,0,TZ + z*0.78); pose("metal",tube(0.075,0.075,0.05,18),OR,x*1.95,0.03,TZ + z*0.78); pose("metal",bloc(0.2,0.18,0.2,0.02),OR,x*2.17,0.99,TZ + z*0.97); }
    { const x = 1.78,z = TZ + 0.3,y = 1.08; pose("metal",tourne([[0.2,0],[0.2,0.03],[0.14,0.06],[0.035,0.09],[0.026,0.5],[0.05,0.53],[0.03,0.56]]),OR,x,y,z); for (const [r,hex,k] of [[0.18,0x1c8a56,1],[0.172,0xfff0c8,-1]]) { const g = new THREE.CylinderGeometry(r,r,0.6,20,1,true,0,PI).rotateZ(PI/2); if (k < 0) g.index.array.reverse(); pose(k < 0 ? "lueur" : "laque",g,hex,x,y + 0.53,z,0.3); } for (const s of [-1,1]) pose("metal",tube(0.183,0.183,0.025,20),OR,x + s*0.3,y + 0.53,z,0,0,PI/2); }
    for (const [x,z,r,n] of [[-1.72,0.3,0.3,3],[-1.66,-0.32,-0.2,2],[1.72,-0.5,0.1,2]]) for (let l = 0; l < n; l++) bricks.push([x + alea(-0.03,0.03),1.16 + l*0.146,TZ + z,r + alea(-0.1,0.1),0.95]);
    pose("metal",tore(0.055,0.01,24,6),OR,1.02,1.09,TZ + 0.72,PI/2); for (const a of [0.3,0.8,1.4]) { ici.makeTranslation(1.02,1.09,TZ + 0.72).multiply(M.clone().makeRotationY(a)); pose("metal",boite(0.018,0.012,0.2),OR2,0,0,0.15); pose("metal",boite(0.05,0.012,0.03),OR2,0.02,0,0.22); } ici.identity();
    coule(inside,dedans);
    const liste = image(0.44,0.6,paint(330,450,(g,w,h) => { g.fillStyle = "#fff6dc"; g.fillRect(0,0,w,h); g.fillStyle = "#14231b"; g.font = `700 44px ${TITRE}`; g.textAlign = "center"; g.fillText("BANQUE MERIDIAN",w/2,60,w - 40); g.fillRect(28,80,w - 56,4); g.fillStyle = "#14231b88"; for (let i = 0; i < 8; i++) { g.fillRect(34,112 + i*34,90 + (i*47) % 70,9); g.fillRect(230,112 + i*34,60,9); } g.strokeStyle = "#b3261a"; g.lineWidth = 7; g.save(); g.translate(w/2,372); g.rotate(-0.16); g.strokeRect(-92,-34,184,62); g.fillStyle = "#b3261a"; g.font = `700 46px ${TITRE}`; g.fillText("CONFIDENTIEL",0,14,168); g.restore(); }),-0.95,1.085,TZ + 0.62);
    liste.rotation.set(-PI/2,0,0.24);
    inside.add(liste);

    // Lingots estampilles et liasses a bandeau : une image pour chaque, repartie sur les faces.
    const ingot = new THREE.BoxGeometry(0.46,0.2,0.92,1,3,1);
    { const p = ingot.attributes.position,u = ingot.attributes.uv,n = [0.95,1,0.82,0.77],ys = [-0.1,-0.075,0.078,0.1]; for (let i = 0; i < p.count; i++) { const k = Math.round((p.getY(i) + 0.1)/0.2*3),dessus = i >= 16 && i < 20; p.setXYZ(i,p.getX(i)*n[k],ys[k],p.getZ(i)*(1 - (1 - n[k])*0.5)); if (dessus) { const a = u.getX(i),b = u.getY(i); u.setXY(i,1 - b,0.25 + a*0.75); } else u.setXY(i,0.5,0.08); } ingot.computeVertexNormals(); }
    const estampe = paint(512,340,(g,w,h) => { g.fillStyle = "#ffffff"; g.fillRect(0,0,w,h); g.strokeStyle = "#a5742a"; g.lineWidth = 7; g.strokeRect(46,32,w - 92,190); g.fillStyle = "#a5742a"; g.textAlign = "center"; g.font = `700 74px ${TITRE}`; g.fillText("MERIDIAN",w/2,104); g.font = `700 52px ${TITRE}`; g.fillText("OR FIN  999,9",w/2,160); g.font = `700 38px ${TITRE}`; g.fillText("N° 0417",w/2,206); });
    const or = std(salle,0.28,0.72,{ color: 0xffd467,map: estampe,emissive: 0x4a3400 });
    const lingots = many(ingot,or,bars); bars.forEach((_,i) => lingots.setColorAt(i,teinte.setHSL(0.11,0.25,alea(0.84,1))));
    const cash = std(salle,0.8,0,{ map: paint(512,384,(g,w) => {
      billet(g,0,0,w,232); g.fillStyle = "#e9e2c4"; g.fillRect(0,232,w,152); for (let y = 234; y < 384; y += 3) { g.fillStyle = ["#8fb98c", "#c9d8b4", "#6f9f73", "#e6e3c4"][Math.floor(alea(0,4))]; g.fillRect(0,y,w,2); }
      g.fillStyle = "#f4e6bd"; g.fillRect(196,0,120,310); g.fillStyle = "#b3261a"; g.fillRect(196,0,9,310); g.fillRect(307,0,9,310); g.font = `700 44px ${TITRE}`; g.textAlign = "center"; g.fillText("10 000",256,130,90);
    }),emissive: 0x0d2414 });
    const liasse = new THREE.BoxGeometry(0.5,0.14,0.27);
    { const u = liasse.attributes.uv,zone = f => f < 2 ? [0,0.2,0.02,0.18] : f < 4 ? [0,1,0.396,1] : [0,1,0.2,0.39]; for (let i = 0; i < 24; i++) { const [a,b,c,e] = zone(i >> 2); u.setXY(i,mix(a,b,u.getX(i)),mix(c,e,u.getY(i))); } }
    inside.add(lingots,many(liasse,cash,bricks));
    inside.add(quads([[0,0.03,TZ,5.6,3.2,0,1],...[[-3.5,-5.2],[3.5,-8.8],[3.6,-5.2],[-3.6,-8.8]].map(([x,z]) => [x,0.03,z,4,3.2,0,1]),[-4.7,0.03,mid,1.7,13,0,1],[4.7,0.03,mid,1.7,13,0,1]],{ map: pied }));
    inside.add(quads([...[-1,1].flatMap(s => etage.map(y => [s*3.29,y + 1.05,B + 0.2,3.4,1.5,0x9a5e1c])),[0,3.5,B + 0.2,3.6,3.6,0x8a5a1e],[1.78,1.5,TZ + 0.45,1.3,1.1,0x6a4c1a]],ADD));
    // Le faisceau au-dessus de la table.
    const voile = image(6.4,5.2,paint(128,128,(g,w,h) => { for (let y = 0; y < h; y++) { const k = y/h,l = mix(0.2,0.5,k)*w,c = g.createLinearGradient(w/2 - l,0,w/2 + l,0),f = 0.26*(1 - k) ** 1.4; for (const [t,a] of [[0,0],[0.25,0.35],[0.5,1],[0.75,0.35],[1,0]]) c.addColorStop(t, `rgba(255,214,140,${(a * f).toFixed(3)})`); g.fillStyle = c; g.fillRect(0,y,w,1); } }),0,3.6,TZ - 0.9,{ ...ADD,depthWrite: false });
    inside.add(voile);

    // ---- Le sac : une peau de toile cousue, ouverte sur le dessus ----

    const L = 1.18,ouvre = u => Math.abs(u) < 0.66 ? 0.5*Math.sqrt(1 - (u/0.66) ** 2) + 0.03 : 0.03;
    // u : le long du sac (-1 a 1), a : angle depuis le haut, e : epaisseur ajoutee.
    const peau = (u,a,e = 0) => {
      const bout = 1 - 0.13*Math.abs(u) ** 7,s = Math.sin(a),c = Math.cos(a),r = (Math.abs(s) ** 2.7 + Math.abs(c) ** 2.7) ** (-1/2.7),haut = Math.max(0,c),pli = Math.sin(u*21 + a*2.2)*0.009 + Math.sin(u*9.3 - a*3.1)*0.012;
      return [u*L,c*r*(0.5*bout + e + pli)*(c < 0 ? 0.88 : 1) - haut*0.07*(1 - u*u) + Math.abs(s)*0.015*Math.sin(u*13),s*r*(0.56*bout + e + pli)];
    };
    const nappe = (f,nu,nv,ku,kv) => { const p = [],t = [],ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i/nu,j/nv)); t.push(i/nu*ku,j/nv*kv); if (i && j) { const a = (i - 1)*(nv + 1) + j - 1,b = a + nv + 1; ix.push(a,a + 1,b,b,a + 1,b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(p,3)); g.setAttribute("uv",new THREE.Float32BufferAttribute(t,2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const toileArt = paint(128,128,(g,w) => { g.fillStyle = "#5b6d5a"; g.fillRect(0,0,w,w); for (let y = 0; y < w; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = (x + y)/8 % 2 ? "#64785f77" : "#50625177"; g.fillRect(x,y,8,7); if (alea() < 0.09) { g.fillStyle = "#36453a88"; g.fillRect(x,y,14,3); } } });
    carreaux(toileArt,1);
    const toile = std(salle,0.95,0,{ map: toileArt,side: THREE.DoubleSide }),sangleM = std(salle,0.8,0,{ side: THREE.DoubleSide,map: carreaux(paint(64,64,(g,w,h) => { g.fillStyle = "#b3261a"; g.fillRect(0,0,w,h); g.fillStyle = "#8f1c12"; for (let x = 0; x < w; x += 8) g.fillRect(x,0,3,h); g.fillStyle = "#f5dfa0"; for (const y of [7,h - 11]) for (let x = 2; x < w; x += 16) g.fillRect(x,y,10,4); }),1) });
    const angle = (u,v) => mix(ouvre(u),TAU - ouvre(u),v),bords = [-1,1].map(s => nappe((k,v) => { const u = s,p = peau(u,v*TAU,0),q = 1 - k; return [p[0] + s*0.07*(1 - q*q),p[1]*q,p[2]*q]; },6,48,1,6));
    bag.add(part(mergeGeometries([nappe((k,v) => { const u = k*2 - 1,p = peau(u,angle(u,v)),r = Math.min(v,1 - v); if (r < 0.04 && Math.abs(u) < 0.66) p[1] += (1 - r/0.04)*0.03; return p; },48,48,9,13),...bords]),toile));
    // La poche de devant, cousue sur la toile.
    bag.add(part(nappe((k,v) => { const u = mix(-0.34,0.34,k),a = mix(PI*0.34,PI*0.66,v),e = 0.055*Math.min(1,Math.min(k,1 - k)*9)*Math.min(1,Math.min(v,1 - v)*7); return peau(u,a,e); },20,16,3,2.4),toile));
    const ruban = (u,a0,a1,l) => nappe((k,v) => { const a = mix(a0,a1,k); return peau(u + (v - 0.5)*l,a,0.016); },60,3,14,1);
    const anse = (z,h) => { const c = new THREE.CatmullRomCurve3([[-0.5,0.33,z*0.9],[-0.46,0.5,z],[-0.3,h,z*1.05],[0,h + 0.05,z*1.05],[0.3,h,z*1.05],[0.46,0.5,z],[0.5,0.33,z*0.9]].map(p => V(...p))),g = new THREE.TubeGeometry(c,44,0.036,8),u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i,u.getX(i)*11); pose("laque",new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0.38,0.44,0.5,0.56,0.62].map(k => c.getPoint(k))),16,0.055,10),0x2c1a10); return g; };
    const U = 0.42;
    bag.add(part(mergeGeometries([ruban(-U,0.52,TAU - 0.52,0.11),ruban(U,0.52,TAU - 0.52,0.11),anse(0.36,0.86),anse(-0.36,0.7)]),sangleM));
    // Fermeture eclair, passepoils, boucles et surpiqures.
    for (let i = 0; i <= 84; i++) { const u = mix(-0.9,0.9,i/84),w = ouvre(u); for (const a of [w,-w]) { const [x,y,z] = peau(u,a,0.012); pose("metal",boite(0.016,0.016,0.034),i % 2 ? OR : OR2,x,y + (Math.abs(u) < 0.66 ? 0.03 : 0),z); } }
    { const [x,y,z] = peau(0.7,0,0.03); pose("metal",bloc(0.09,0.03,0.07,0.01),OR,x,y,z); pose("metal",bloc(0.03,0.012,0.13,0.004),OR,x + 0.02,y + 0.005,z + 0.1,0.25); }
    for (const s of [-1,1]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 40 },(_,i) => V(...peau(s,i/40*TAU,0.012))),true); pose("mat",new THREE.TubeGeometry(c,80,0.02,6,true),0x1c2a22); pose("mat",tore(0.11,0.02,20,6,PI),0x7d1710,s*(L + 0.06),0.1,0,0,PI/2); }
    for (const u of [-U,U]) for (const s of [-1,1]) { const [x,y,z] = peau(u,s*0.98,0.03); pose("metal",tore(0.055,0.012,20,6),OR,x,y,z,s*0.9); }
    for (let i = 0; i < 26; i++) for (const a of [PI*0.34,PI*0.66]) { const [x,y,z] = peau(mix(-0.33,0.33,i/25),a,0.012); pose("mat",boite(0.016,0.006,0.008),CREME,x,y,z); }
    for (let i = 0; i < 12; i++) { const [x,y,z] = peau(mix(-0.22,0.22,i/11),PI*0.43,0.06); pose("metal",boite(0.02,0.022,0.012),OR2,x,y,z); }
    pose("mat",bloc(0.26,0.13,0.03,0.01),0x4a2a14,...peau(0,PI*0.56,0.066)); pose("mat",boite(1.5,0.02,0.62),0x070b09,0,0.1,0);
    coule(bag,dedans);
    bag.add(many(liasse,cash,Array.from({ length: 24 },(_,i) => { const x = ((i % 6) - 2.5)*0.225,h = 1 - (x/0.8) ** 2; return [x,0.17 + Math.floor(i/6)*0.075*h + alea(0,0.05),alea(-0.13,0.13),alea(-1,1),0.82,alea(-0.35,0.35),alea(-0.4,0.4)]; })));
    bag.position.set(0,1.55,TZ);

    // Chaque enveloppe a son groupe : enveloppeCoffre est la cinquieme, la rouge. On peut changer ce qu'il contient (0,86 sur 0,57).
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      g.name = i === 4 ? "enveloppeCoffre" : "enveloppePolice" + (i + 1);
      g.add(part(boite(0.86,0.57,0.035),new THREE.MeshStandardMaterial({ map: envelopeArt(i === 4),roughness: 0.6,color: i === 4 ? 0xffffff : 0xd8cfb8,emissive: i === 4 ? 0x3a0805 : 0 })));
      letters.push(g);
      fan.add(g);
    }
    fan.position.set(0,2,-7);
    inside.add(bag,fan);
  }

  // ---- Le film ----

  // u, position de l'oeil, point vise, place a l'ecran.
  const keys = [
    [0,-7.4,1.7,17.5,0,4.1,0,0.17],[0.07,-4,2.1,13,0,3.5,0,0.17],[0.135,-1.9,2.5,9,0,2.75,0,0.16],[0.205,-4.9,3,8.4,0,2.6,1.3,0.13],
    [0.32,-5.3,3.8,6.1,0,2.6,1.2,0.11],[0.42,-4.9,1.6,5.7,0,2.75,0.9,0.11],[0.475,-5.6,2.2,6.4,0,2.75,0.7,0.1],[0.505,-3.6,2.6,8.4,0,2.7,0.2,0.07],[0.55,-0.4,2.75,6.6,0,2.7,-1,0.03],[0.6,0,2.7,1.9,0,2.5,-5,0],
    [0.655,-0.9,1.95,-1.7,0.1,2.2,-7.2,0.08],[0.74,-1.3,2.4,-2.7,0,1.95,-7.4,0.19],[0.86,0.5,2.6,-3,0,2.05,-7.4,0.19],[1,1.6,3.05,-2.5,0,2,-7.4,0.19]
  ];
  const slope = keys.map((k,i) => k.map((v,c) => i && i < keys.length - 1 ? (keys[i + 1][c] - keys[i - 1][c])/(keys[i + 1][0] - keys[i - 1][0]) : 0));
  const path = (u,out) => {
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const a = keys[i],b = keys[i + 1],h = b[0] - a[0],t = Math.min(1,Math.max(0,(u - a[0])/h)),t2 = t*t,t3 = t2*t;
    for (let c = 1; c < 8; c++) out[c] = (2*t3 - 3*t2 + 1)*a[c] + (t3 - 2*t2 + t)*h*slope[i][c] + (3*t2 - 2*t3)*b[c] + (t3 - t2)*h*slope[i + 1][c];
    return out;
  };
  // Trois etapes, comme dans le jeu : la plaque, le mecanisme, les gonds. Entre deux, la meche recule et refroidit.
  const depth = [1,-0.2,-1.7,-3.45],STEP = (THROUGH - DRILL)/3;
  function drilling(u) {
    const at = Math.min(2,Math.max(0,Math.floor((u - DRILL)/STEP))),t = (u - DRILL - at*STEP)/STEP;
    const tip = u < DRILL ? depth[0] : mix(depth[at],depth[at + 1],seg(t,0,0.8));
    const rest = at < 2 ? Math.sin(Math.min(1,Math.max(0,(t - 0.8)/0.2))*Math.PI)*0.5 : 0;
    return { tip,back: u < DRILL ? 0 : rest,bite: u >= DRILL && u < THROUGH && t < 0.86 ? 1 : 0,at };
  }
  const film = { eye: V(),look: V(),popAt: V(),popColor: new THREE.Color(),sx: 0,sy: 0,fov: 38,pop: 0,hemi: 0.5,key: [-5,9,10],gyro: 0,gyroColor: new THREE.Color(),shake: 0 };
  const red = new THREE.Color(0xff2a18),blue = new THREE.Color(0x2a66ff),warm = new THREE.Color(0xffc672),hot = new THREE.Color(0xff8a2e),f = [],to = V(),vise = V(),oeil = V(),but = V(),choc = { v: 0,p: 0 };
  let spin = 0,power = 0,next = 0,last = 0,tours = 0,flash = 0,cale = false,vues = 0,ombres = null;
  const portent = [];
  inside.traverse(m => { if (m.castShadow) portent.push(m); });

  function drive(dt,clock,u,tall,aspect) {
    const { tip,back,bite,at } = drilling(u),gone = seg(u,THROUGH + 0.012,THROUGH + 0.085),here = seg(u,0.1,0.185);
    const opened = seg(u,THROUGH - 0.012,THROUGH + 0.05),within = seg(u,0.6,0.67),far = u < DRILL ? (1 - seg(u,0.17,DRILL))*0.9 : 0,saut = Math.abs(u - last) > 0.1;
    if (last < THROUGH && u >= THROUGH) { boom(0.6,34,1.4); if (!calm && !saut) { flash = 1; choc.v = 5; } }
    last = u;
    // On ne dessine que le cote du mur ou l'on se trouve. Les premieres images montrent tout : les textures sont pretes d'avance.
    inside.visible = u > 0.43 || vues < 4; hall.visible = u < 0.67 || vues < 4; vues++;
    if (ombres !== within > 0.5) { ombres = within > 0.5; for (const m of portent) m.castShadow = ombres; }

    // La foreuse arrive par la droite, travaille, puis repart.
    power = calm ? 0 : mix(power,bite,1 - Math.exp(-7*dt));
    spin += dt*(calm ? 0 : (here > 0.6 && gone < 0.5 ? 3 : 0) + power*20);
    bit.rotation.z = -spin;
    rig.visible = here > 0.001 && gone < 0.999;
    rig.position.x = (1 - here)*15 + gone*15;
    tool.position.z = tip + back + far + gone*3.4 + (calm ? 0 : Math.sin(clock*90)*0.012*power);
    tool.position.y = calm ? 0 : Math.sin(clock*73)*0.012*power;
    tool.rotation.z = calm ? 0 : (Math.sin(clock*61)*0.004 + Math.sin(clock*7)*0.006)*power;
    cut.tip.value = u < DRILL ? 9 : tip;
    cut.heat.value = u < DRILL ? 0 : mix(0.4 + power*0.8,0.14,seg(u,THROUGH,0.62));
    layers.emissiveIntensity = mix(1.5,0.22,seg(u,THROUGH,0.64));
    griffes.emissiveIntensity = mix(0.8,0.06,seg(u,THROUGH,0.57));
    bore.visible = tip < -2.55;
    // Le mecanisme lutte pendant la deuxieme etape, puis lache.
    tours += dt*(calm ? 0 : power*(at === 1 ? 2.6 : 0.25));
    couronne.rotation.z = tours + Math.sin(clock*47)*0.02*power; volant.rotation.z = -tours*0.7 + Math.sin(clock*53)*0.03*power;
    pignons.forEach((g,i) => { g.rotation.z = -tours*3.33 + i*0.2; });
    const avance = seg(u,DRILL,THROUGH);
    gravats.count = Math.round(90*avance); copeaux.count = Math.round(130*Math.min(1,avance*1.6));
    const alarme = u > DRILL ? (calm ? 1.5 : 1.6 + Math.sin(clock*6)*1.4) : 0,cote = Math.sin(clock*3) > 0 ? 1 : -1;
    siren.emissiveIntensity = alarme;
    rouges.visible = alarme > 0; rouges.material.opacity = alarme*0.18;
    rue.p.value[3].x = cote*3.8; force(rue,3,alarme*2.4);
    force(rue,4,here*(1 - gone)*5); rue.p.value[4].x = rig.position.x - 1.4;
    force(rue,5,opened*(calm ? 3 : 3 + flash*12));
    for (const c of camerasV) { const cible = Math.atan2(rig.visible ? rig.position.x - c.position.x : Math.sin(clock*0.4 + c.position.x)*3 - c.position.x,4); c.rotation.y += (cible - c.rotation.y)*(calm ? 1 : 1 - Math.exp(-2*dt)); c.rotation.x = 0.42; }
    hum(power);

    // Le contact entre le foret et la plaque crache des etincelles, du blanc au rouge.
    const contact = HOLE*Math.min(1,Math.max(0.05,(FACE - tip)/LONG));
    if (power > 0.3) for (let i = Math.min(12,Math.round(dt*380*power)); i--;) {
      const s = spark[next++ % SPARKS],a = rnd(0,TAU),fast = rnd(3,9);
      s.p.set(Math.cos(a)*contact,Y + Math.sin(a)*contact,FACE + 0.06);
      s.v.set(Math.sin(a)*fast + Math.cos(a)*rnd(1,4),-Math.cos(a)*fast + Math.sin(a)*rnd(1,4),rnd(1.5,7));
      s.life = rnd(0.35,0.95);
    }
    let vivantes = 0;
    spark.forEach((s,i) => {
      if (s.life > 0) {
        vivantes++;
        s.life -= dt;
        s.v.y -= 13*dt;
        s.p.addScaledVector(s.v,dt);
        if (s.p.y < 0.03 && s.v.y < 0) { s.p.y = 0.03; s.v.y *= -0.35; s.v.x *= 0.6; s.v.z *= 0.6; }
      }
      d.position.copy(s.p);
      d.lookAt(to.copy(s.p).add(s.v));
      const k = Math.min(1,Math.max(0,s.life*3));
      d.scale.set(Math.max(0.001,k),Math.max(0.001,k),Math.max(0.001,k*Math.min(0.5,s.v.length()*0.05)));
      d.updateMatrix();
      sparks.setMatrixAt(i,d.matrix);
      teinte.copy(froid).lerp(s.life > 0.35 ? chaud : tiede,clamp(s.life*2,0,1)); sparks.setColorAt(i,teinte);
    });
    sparks.visible = vivantes > 0 || vues < 4;
    sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true;
    braise.visible = power > 0.02; braise.scale.setScalar(contact*2 + 1.6 + (calm ? 0 : Math.random()*0.5)); braise.material.opacity = power*0.75;
    const haze = Math.max(power*0.55,Math.sin(opened*PI)*0.8);
    for (const s of smoke) {
      const w = s.userData,t = (w.at + clock*0.32) % 1;
      s.visible = haze > 0.02;
      s.position.set(w.x*(0.6 + t*1.6),Y + 0.6 + t*3,0.7 + w.z*t*1.6);
      s.scale.setScalar(0.8 + t*2.4);
      s.material.opacity = Math.sin(t*PI)*0.26*haze;
      s.material.rotation = clock*w.turn*0.3;
    }
    // L'ouverture : un coup de lumiere, puis des rayons qui sortent du trou.
    flash = calm ? 0 : flash*Math.exp(-3.2*dt);
    const sort = opened*(1 - seg(u,0.555,0.6));
    eclat.visible = flash > 0.01 || sort > 0.01; eclat.scale.setScalar(4.5 + flash*9); eclat.material.opacity = Math.min(1,flash*0.95 + sort*0.3);
    rayons.visible = sort > 0.01; rayons.material.opacity = sort*(0.5 + flash); rayons.rotation.z = calm ? 0 : clock*0.05;

    // Les billets sortent par le trou, puis retombent doucement dans la salle.
    const rush = opened*(1 - seg(u,0.57,0.63));
    flying.visible = opened > 0.01;
    if (flying.visible) seeds.forEach(([p,x,y,speed,turn],i) => {
      const v = (p + (calm ? 0 : clock*speed*(i < 74 ? 1 : 0.35))) % 1;
      if (i < 74) { d.position.set(x*(0.5 + v*3.4),Y + y*(0.5 + v*1.9) + Math.sin(clock + i)*0.1,mix(-2,9,v)); d.scale.setScalar(Math.max(0.0001,rush*Math.sin(v*PI))); }
      else { d.position.set(x*4.4 + Math.sin(clock*0.7 + i)*0.3,6 - v*5.9,-7.8 + y*3.4); d.scale.setScalar(Math.max(0.0001,within*Math.min(1,Math.sin(v*PI)*3)*0.62)); }
      d.rotation.set(clock*turn*0.6 + i,clock*turn*0.4,i);
      d.updateMatrix();
      flying.setMatrixAt(i,d.matrix);
    });
    flying.instanceMatrix.needsUpdate = true;
    // La poussiere flotte dans la lumiere, dehors puis dedans.
    const q = poussiere.geometry.attributes.position,la = u > 0.57;
    grain.forEach(([a,b,c,o],i) => { const t = calm ? 0 : clock; q.setXYZ(i,(a - 0.5)*(la ? 9 : 15) + Math.sin(t*0.21 + o)*0.4,((b + t*0.008*(1 + a)) % 1)*(la ? 5.8 : 7.5) + 0.2,(la ? -10.5 + c*8.6 : 0.6 + c*10) + Math.cos(t*0.17 + o)*0.4); });
    q.needsUpdate = true;

    // Quatre enveloppes montent du sac, en eventail. La cinquieme, rouge, vient se placer devant.
    letters.forEach((m,i) => {
      const k = seg(u,0.715 + i*0.014,0.765 + i*0.016),side = i === 4 ? 0 : i - 1.5,last5 = i === 4 ? 1 : 0;
      m.visible = k > 0.001;
      m.position.set(side*0.92*k,mix(-0.3,1.12 - side*side*0.14 - last5*0.2,k) + (calm ? 0 : Math.sin(clock*1.3 + i)*0.035),mix(-0.3,i*0.02,k) + last5*0.7*k);
      m.rotation.set(-0.08,-side*0.1 + (1 - k)*3,(last5*0.05 - side*0.11)*k);
      m.scale.setScalar(Math.max(0.001,k*(1 + last5*0.12)));
    });
    fan.scale.setScalar(tall ? 0.6 : 1);
    bag.scale.setScalar(tall ? 1 : 1.15);

    // La camera et la lumiere. L'oeil suit le film avec un peu de retard ; un saut dans la page la recale d'un coup.
    path(u,f);
    const wide = tall ? 1.62 : Math.min(1.35,Math.max(1,1.7/aspect)),k = mix(wide,1,seg(u,0.47,0.6)) - 1;
    but.set(f[4],f[5],f[6]); to.set(f[1] + (f[1] - f[4])*k,f[2] + (f[2] - f[5])*k,f[3] + (f[3] - f[6])*k);
    if (calm || saut || !cale) { oeil.copy(to); vise.copy(but); cale = true; } else { oeil.lerp(to,1 - Math.exp(-5.5*dt)); vise.lerp(but,1 - Math.exp(-8*dt)); }
    film.look.copy(vise); film.eye.copy(oeil);
    if (!calm) {
      // Souffle lent, vibration de la foreuse, recul a l'ouverture.
      choc.v += (-choc.p*70 - choc.v*9)*dt; choc.p += choc.v*dt;
      film.eye.x += Math.sin(clock*0.41)*0.07 + Math.sin(clock*37)*0.007*power; film.eye.y += Math.sin(clock*0.53 + 1)*0.05 + Math.sin(clock*43 + 2)*0.009*power; film.eye.z += choc.p*1.1;
      film.look.y += Math.sin(clock*31)*0.006*power + choc.p*0.12;
    }
    film.sx = f[7];
    film.sy = mix(-0.19,-0.2,within);
    film.fov = mix(38,tall ? 66 : 50,seg(u,0.54,0.68)) + (calm ? 0 : flash*4);
    film.shake = calm ? 0 : power*0.22 + flash*1.1;
    film.hemi = mix(0.5,0.62,within);
    film.key = within > 0.5 ? [2.4,10,-2.6] : [-5,9,10];
    film.keyZ = within > 0.5 ? -7 : 0;
    if (opened > 0.02) { film.popAt.set(0,4.2,-4.6); film.popColor.copy(warm); film.pop = mix(opened*40,6,within); }
    else { film.popAt.set(0.3,Y,FACE + 1.3); film.popColor.copy(hot); film.pop = power*(24 + Math.random()*16); }
    // Les gyrophares clignotent lentement, par le trou.
    const police = seg(u,0.8,0.86),beat = calm ? 0.5 : Math.sin(clock*4)*0.5 + 0.5;
    film.gyro = police*42*(calm ? 0.6 : 0.35 + Math.abs(beat - 0.5)*1.3);
    film.gyroColor.copy(beat > 0.5 ? red : blue);
    return film;
  }
  return { root,drive };
}
