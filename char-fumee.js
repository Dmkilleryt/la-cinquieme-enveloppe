// La poussiere, l'echappement et les volutes de Josephine : un seul maillage de petits carres tournes vers la camera, un seul appel de dessin.
import * as THREE from "three";

export function nuee({ paint, rnd }, nombre) {
  // Une volute : des boules douces entassees, plus claires en haut.
  const volute = paint(128, 128, g => {
    for (let i = 0; i < 60; i++) {
      const a = i * 2.4, l = 36 * Math.sqrt(i / 60), x = 64 + Math.cos(a) * l, y = 64 + Math.sin(a) * l, r = rnd(12, 26), q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, "rgba(255,255,255,.26)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    }
  });
  const geo = new THREE.InstancedBufferGeometry(), serie = (nom, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(nombre * k), k).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(nom, a); return a; };
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const lieu = serie("lieu", 3), etat = serie("etat", 3), teinte = serie("teinte", 3); // etat : taille, angle, opacite
  const maille = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: volute } },
    vertexShader: `attribute vec3 lieu, etat, teinte; varying vec2 u, p; varying vec4 c; varying float haut;
      void main(){ p = position.xy; float a = cos(etat.y), b = sin(etat.y); u = vec2(a * p.x - b * p.y, b * p.x + a * p.y) * .5 + .5; c = vec4(teinte, etat.z);
        haut = lieu.y + p.y * etat.x; vec4 q = modelViewMatrix * vec4(lieu, 1.); q.xy += p * etat.x; gl_Position = projectionMatrix * q; }`,
    // Le soleil prend le dessus de chaque boule ; le bas s'efface au ras de la route, sans coupure.
    fragmentShader: `uniform sampler2D t; varying vec2 u, p; varying vec4 c; varying float haut;
      void main(){ float a = texture2D(t, u).a; gl_FragColor = vec4(c.rgb * mix(.62, 1.25, smoothstep(-.7, .8, p.y + (a - .5) * .7)), a * c.a * smoothstep(-.02, .34, haut) * smoothstep(1., .72, length(p)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  maille.frustumCulled = false;
  maille.renderOrder = 2;
  const grains = Array.from({ length: nombre }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color(), vie: 0, duree: 1, de: 1, a: 1, force: 0, angle: 0, tourne: 0, monte: 0 }));
  let suivant = 0;
  return {
    maille,
    // Une bouffee : sa place, sa vitesse sur la route, sa duree, sa taille du debut a la fin, sa couleur, son opacite, sa montee.
    souffle(p, vx, vy, vz, duree, de, a, couleur, force, monte = 0.3) {
      const g = grains[suivant++ % nombre];
      g.p.copy(p); g.v.set(vx, vy, vz); g.c.set(couleur); Object.assign(g, { vie: duree, duree, de, a, force, monte, angle: rnd(0, 6.28), tourne: rnd(-0.7, 0.7) });
    },
    // La route defile sous le char : tout ce qui flotte recule avec elle.
    avance(dt, vitesse) {
      let n = 0;
      for (const g of grains) {
        if (g.vie <= 0) continue;
        g.vie -= dt;
        const t = 1 - Math.max(0, g.vie) / g.duree, f = Math.exp(-2.2 * dt);
        g.v.x *= f; g.v.z *= f; g.v.y += (g.monte - g.v.y) * (1 - f);
        g.p.addScaledVector(g.v, dt); g.p.z -= vitesse * dt; g.angle += g.tourne * dt;
        lieu.setXYZ(n, g.p.x, g.p.y, g.p.z); teinte.setXYZ(n, g.c.r, g.c.g, g.c.b);
        etat.setXYZ(n++, g.de + (g.a - g.de) * (1 - (1 - t) * (1 - t)), g.angle, g.force * Math.min(1, t * 9) * (1 - t) * (1 - t * 0.4));
      }
      geo.instanceCount = n;
      maille.visible = n > 0;
      lieu.needsUpdate = etat.needsUpdate = teinte.needsUpdate = true;
    }
  };
}
