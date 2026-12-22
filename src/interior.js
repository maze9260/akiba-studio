import * as THREE from 'three';
import { P, T, PLAT_Y, add, box, cyl, sph, cone, plane, torus, group, outline, instanced, canvasTex, lathe, glow, rng, basic } from './core.js';
import { tex } from './textures.js';
import { S, studioRefs } from './studio.js';
import { limb, blob, leafMapleGeo, leafGinkgoGeo } from './plants.js';

const F = PLAT_Y + 0.03; // interior floor y (tatami surface)

// ---------- small canvas art helpers ----------
function artTex(w, h, draw) { return canvasTex(w, h, draw); }

const texSketchMaple = artTex(192, 192, (ctx, w, h) => {
  ctx.fillStyle = '#f4ecd8'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#b84a34'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const th = (i / 40) * Math.PI * 2;
    const r = 62 * (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(2.5 * th)), 1.5));
    const x = w / 2 + Math.sin(th) * r, y = h / 2 - 6 + Math.cos(th) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#a0603c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(w / 2, h / 2 + 56); ctx.lineTo(w / 2 - 4, h / 2 + 86); ctx.stroke();
});
const texSketchTorii = artTex(192, 192, (ctx, w, h) => {
  ctx.fillStyle = '#f4ecd8'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#d8432a';
  ctx.fillRect(38, 44, 116, 12); ctx.fillRect(46, 62, 100, 8);
  ctx.fillRect(54, 56, 11, 104); ctx.fillRect(127, 56, 11, 104);
  ctx.strokeStyle = '#6a5a50'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(20, 162); ctx.lineTo(172, 162); ctx.stroke();
  ctx.strokeStyle = '#9a8a7a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(95, 115); ctx.lineTo(110, 120); ctx.stroke();
});
const texSketchStars = artTex(192, 192, (ctx, w, h) => {
  ctx.fillStyle = '#22305a'; ctx.fillRect(0, 0, w, h);
  const r = rng(71);
  const pts = [];
  for (let i = 0; i < 14; i++) pts.push([20 + r() * (w - 40), 20 + r() * (h - 40)]);
  ctx.strokeStyle = 'rgba(240,220,150,0.5)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < pts.length - 1; i++) { ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke(); }
  ctx.fillStyle = '#ffe9a0';
  pts.forEach(([x, y], i) => { ctx.beginPath(); ctx.arc(x, y, i % 3 === 0 ? 4 : 2.4, 0, 7); ctx.fill(); });
});
const texStarMap = artTex(256, 320, (ctx, w, h) => {
  ctx.fillStyle = '#f2ead4'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#35508a'; ctx.lineWidth = 3; ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(70,100,160,0.35)'; ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(w / 2, h / 2, 20 + i * 24, 0, 7); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(w / 2, 20); ctx.lineTo(w / 2, h - 20); ctx.moveTo(20, h / 2); ctx.lineTo(w - 20, h / 2); ctx.stroke();
  const r = rng(77);
  const pts = [];
  for (let i = 0; i < 22; i++) pts.push([24 + r() * (w - 48), 24 + r() * (h - 48)]);
  ctx.strokeStyle = 'rgba(40,60,120,0.6)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < pts.length - 1; i += 2) { ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke(); }
  ctx.fillStyle = '#2a3f7a';
  pts.forEach(([x, y], i) => { ctx.beginPath(); ctx.arc(x, y, i % 4 === 0 ? 4.2 : 2.6, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#7a3a2a'; ctx.font = 'bold 20px "Yu Mincho", serif'; ctx.fillText('星 図', 24, h - 24);
});
const texMoonChart = artTex(256, 200, (ctx, w, h) => {
  ctx.fillStyle = '#f2ead4'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#3a4a7a'; ctx.lineWidth = 2.5; ctx.strokeRect(8, 8, w - 16, h - 16);
  const phases = [[0.1, 0], [0.3, 0.5], [0.5, 1], [0.72, 0.5], [0.9, 0]];
  phases.forEach(([px, k], i) => {
    const cx = 28 + i * 50, cy = 82, r = 19;
    ctx.fillStyle = '#f0c64a'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e3a66';
    if (k < 1) {
      const start = k === 0 ? Math.PI / 2 : k === 0.5 ? Math.PI / 2 : -Math.PI / 2;
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI / 2, Math.PI * 1.5); ctx.fill();
      if (k === 0.5) { ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.55, r, 0, 0, 7); ctx.fillStyle = '#2e3a66'; ctx.fill(); }
    }
  });
  ctx.fillStyle = '#2e3a66'; ctx.font = 'bold 18px "Yu Mincho", serif'; ctx.fillText('月 相 変 化', 66, 150);
});
const texScroll = artTex(128, 320, (ctx, w, h) => {
  ctx.fillStyle = '#efe6cc'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#dccfa8'; ctx.fillRect(0, 0, w, 14); ctx.fillRect(0, h - 14, w, 14);
  ctx.strokeStyle = '#4a4a44'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  // pine branch ink painting
  ctx.beginPath(); ctx.moveTo(30, 230); ctx.quadraticCurveTo(70, 180, 84, 120); ctx.stroke();
  ctx.lineWidth = 2.5;
  [[84, 120, 60, 86], [84, 120, 108, 82], [70, 160, 44, 132], [66, 186, 102, 150]].forEach(([x0, y0, x1, y1]) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); });
  ctx.fillStyle = '#3f5a44';
  [[60, 80, 14], [104, 76, 13], [42, 126, 12], [98, 146, 13], [78, 104, 12], [52, 104, 10]].forEach(([x, y, rr2]) => { ctx.beginPath(); ctx.ellipse(x, y, rr2, 6, 0.2, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#3a3630'; ctx.font = 'bold 26px "Yu Mincho", "SimSun", serif';
  const txt = '観星';
  ctx.fillText(txt[0], 88, 240); ctx.fillText(txt[1], 88, 274);
  ctx.fillStyle = '#c0392b'; ctx.fillRect(84, 286, 16, 16);
});
const texConstell = artTex(160, 200, (ctx, w, h) => {
  ctx.fillStyle = '#1e2a52'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d9b25a'; ctx.lineWidth = 3; ctx.strokeRect(6, 6, w - 12, h - 12);
  const r = rng(99);
  const pts = [[40, 40], [80, 70], [110, 50], [95, 110], [55, 130], [100, 160], [40, 160]];
  ctx.strokeStyle = 'rgba(250,230,160,0.7)'; ctx.lineWidth = 1.6;
  pts.forEach((p, i) => { if (i) { ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); } });
  ctx.fillStyle = '#ffe9a0';
  pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill(); });
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(r() * w, r() * h, 1.1, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#f0d890'; ctx.font = 'bold 16px "Yu Mincho", serif'; ctx.fillText('星座', 60, 188);
});
const texPaintingCanvas = artTex(256, 320, (ctx, w, h) => {
  // unfinished painting of courtyard & torii
  ctx.fillStyle = '#f1ead8'; ctx.fillRect(0, 0, w, h);
  // sky wash (partial)
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  g.addColorStop(0, '#8fc4ec'); g.addColorStop(1, '#d9ecf4');
  ctx.fillStyle = g; ctx.fillRect(14, 14, w - 28, h * 0.45);
  // moss ground partial
  ctx.fillStyle = '#86a653'; ctx.beginPath(); ctx.ellipse(w * 0.45, h * 0.78, w * 0.42, h * 0.2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#a3bd63'; ctx.beginPath(); ctx.ellipse(w * 0.3, h * 0.72, w * 0.2, h * 0.08, 0, 0, 7); ctx.fill();
  // torii sketch
  ctx.fillStyle = '#d8432a';
  ctx.fillRect(w * 0.54, h * 0.42, w * 0.3, h * 0.035);
  ctx.fillRect(w * 0.58, h * 0.47, w * 0.22, h * 0.02);
  ctx.fillRect(w * 0.6, h * 0.45, w * 0.03, h * 0.26);
  ctx.fillRect(w * 0.75, h * 0.45, w * 0.03, h * 0.26);
  // water pool hint
  ctx.fillStyle = 'rgba(99,198,232,0.7)'; ctx.beginPath(); ctx.ellipse(w * 0.36, h * 0.84, w * 0.17, h * 0.06, 0, 0, 7); ctx.fill();
  // unpainted corner sketch lines
  ctx.strokeStyle = 'rgba(90,80,70,0.5)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(w * 0.58, h * 0.18, w * 0.3, h * 0.28);
  ctx.beginPath(); ctx.moveTo(w * 0.14, h * 0.6); ctx.lineTo(w * 0.86, h * 0.6); ctx.stroke();
});
const texNotes = artTex(256, 192, (ctx, w, h) => {
  ctx.fillStyle = '#f7f1df'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(120,140,170,0.4)'; ctx.lineWidth = 1;
  for (let y = 28; y < h - 16; y += 16) { ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(w - 14, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(50,60,90,0.8)';
  for (let y = 24; y < h - 24; y += 16) {
    const len = 60 + (y * 37 % 110);
    ctx.fillRect(20, y - 3, len, 2.5);
  }
  // little star sketch
  ctx.strokeStyle = '#334'; ctx.lineWidth = 1.6;
  ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rr2 = k % 2 ? 7 : 16; const x = w - 54 + Math.cos(a) * rr2, y = 70 + Math.sin(a) * rr2; if (!k) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); ctx.stroke();
  ctx.fillStyle = 'rgba(216,67,42,0.85)'; ctx.beginPath(); ctx.arc(w - 110, h - 44, 8, 0, 7); ctx.fill();
});
const texApron = artTex(128, 160, (ctx, w, h) => {
  ctx.fillStyle = '#e8ddc8'; ctx.fillRect(0, 0, w, h);
  const cols = ['#d8432a', '#f08a3c', '#4b74d6', '#f2cf4a', '#8d67c8'];
  const r = rng(55);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 4 + r() * 10, 3 + r() * 6, r() * 3, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
});

// ---------------- main ----------------
export function buildInterior(parent) {
  const g = group(parent, 0, 0, 0, 0, 'studio-interior');
  buildTatami(g);
  buildBeams(g);
  buildOrrery(g);
  buildPaintingCorner(g);
  buildTeaCorner(g);
  buildStudyCorner(g);
  buildWashitsu(g);
  buildWallArt(g);
  return g;
}

function buildTatami(g) {
  const x0 = S.x0 + 0.08, x1 = S.x1 - 0.08, z0 = S.z0 + 0.1, z1 = S.z1 - 0.06;
  const n = 3;
  const mx = (x1 - x0) / n, mz = (z1 - z0) / n;
  const tatMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.tatami });
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const cx = x0 + mx * (i + 0.5), cz = z0 + mz * (j + 0.5);
      const p = add(g, new THREE.PlaneGeometry(mx - 0.01, mz - 0.01), tatMat, cx, F, cz, { rx: -Math.PI / 2, cast: false });
      if ((i + j) % 2 === 0) p.rotation.z = Math.PI / 2, p.scale.set(mz / mx, mx / mz, 1);
    }
  }
  // wood edge strip
  box(g, x1 - x0 + 0.1, 0.03, 0.08, P.woodDark, (x0 + x1) / 2, F - 0.01, z1 + 0.02, { ol: false, cast: false });
}

function buildBeams(g) {
  const y = S.top - 0.16;
  const wc = P.woodDark;
  // longitudinal beams (along z)
  [-14.22, -11.35, -9.0, -8.42].forEach((bx) => {
    box(g, 0.16, 0.22, S.z1 - S.z0, wc, bx, y, (S.z0 + S.z1) / 2, { ol: 1.5 });
  });
  // cross beams (along x)
  [-6.9, -4.75, -2.6].forEach((bz) => {
    box(g, S.x1 - S.x0, 0.15, 0.14, P.wood, (S.x0 + S.x1) / 2, y + 0.14, bz, { ol: 1.4 });
  });
}

// ---------------- orrery ----------------
function buildOrrery(g) {
  const cx = S.cx, cz = S.cz;
  const og = group(g, cx, F, cz, 0, 'orrery');
  const brass = P.brass;
  // carved base
  lathe(og, [[0, 0], [0.36, 0], [0.38, 0.1], [0.28, 0.16], [0.22, 0.3], [0.27, 0.42], [0.3, 0.52], [0.24, 0.58], [0, 0.58]], T(P.wood), 0, 0, 0, { ol: 1.7, seg: 16 });
  torus(og, 0.305, 0.022, T(brass), 0, 0.52, 0, { rx: Math.PI / 2, seg: 20, ol: 1.3 });
  torus(og, 0.25, 0.018, T(brass), 0, 0.3, 0, { rx: Math.PI / 2, seg: 20, ol: 1.2 });
  cyl(og, 0.09, 0.12, 0.14, T(brass), 0, 0.64, 0, { seg: 10, ol: 1.3 });

  const arm = group(og, 0, 1.28, 0, 0, 'armillary');
  // rings with tilts and spin speeds
  const ringDefs = [
    { R: 0.74, tilt: [0.35, 0, 0.2], spin: 1 },   // outer
    { R: 0.64, tilt: [1.2, 0.4, 0], spin: 2 },
    { R: 0.56, tilt: [0.3, 0, 1.37], spin: -1 },
    { R: 0.48, tilt: [0.9, 0.2, 0.7], spin: 3 },
  ];
  const rings = [];
  ringDefs.forEach((rd, i) => {
    const pivot = group(arm, 0, 0, 0, 0);
    pivot.rotation.set(rd.tilt[0], rd.tilt[1], rd.tilt[2]);
    const spinG = group(pivot, 0, 0, 0, 0);
    torus(spinG, rd.R, 0.024, T(brass), 0, 0, 0, { seg: 34, rseg: 7, ol: 1.4 });
    // engraved ticks & zodiac marks: small blocks along ring
    const tickN = 16;
    for (let k = 0; k < tickN; k++) {
      const a = k * Math.PI * 2 / tickN;
      box(spinG, 0.045, 0.045, 0.03, T(k % 4 === 0 ? P.brassLight : P.woodDark), Math.cos(a) * rd.R, Math.sin(a) * rd.R, 0, { rz: a + Math.PI / 4, ol: false, cast: false });
    }
    rings.push({ spinG, speed: rd.spin, R: rd.R });
  });
  // central glowing star orb
  const orbMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uCool: { value: new THREE.Color(P.orreryCool) }, uWarm: { value: new THREE.Color(P.orreryWarm) } },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vP;
      void main() {
        vN = normalize(normalMatrix * normal);
        vP = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uFlash; uniform vec3 uCool, uWarm;
      varying vec3 vN; varying vec3 vP;
      void main() {
        vec3 p = normalize(vP);
        float bands = sin(p.y * 9.0 + sin(p.x * 5.0 + uTime * 0.7) * 2.2 + p.z * 4.0 + uTime * 0.35);
        float swirl = sin((p.x + p.z) * 7.0 - uTime * 0.9 + sin(p.y * 6.0 + uTime * 0.5) * 1.8);
        float light = 0.55 + 0.3 * bands + 0.22 * swirl + uFlash * 0.8;
        vec3 col = mix(uCool, uWarm, clamp(0.45 + 0.35 * bands + uFlash * 0.3, 0.0, 1.0));
        col = mix(col, vec3(1.0, 0.98, 0.9), clamp(0.25 + 0.3 * swirl + uFlash * 0.6, 0.0, 1.0) * 0.7);
        col *= (0.75 + light * 0.45);
        // rim
        col += vec3(0.35, 0.55, 0.8) * pow(1.0 - abs(vN.z), 2.0) * 0.5;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 14), orbMat);
  arm.add(orb);
  // glow sprites
  const glowWarm = glow(arm, 0xffe2a6, 1.5, 0, 0, 0, 0.75);
  const glowCool = glow(arm, 0x8fd6ff, 2.6, 0, 0, 0, 0.38);

  // orbiting small stars
  const planets = [];
  const pDefs = [
    { r: 0.36, size: 0.045, color: 0xffd77a, tilt: 0.4, speed: 0.9 },
    { r: 0.46, size: 0.037, color: 0x9fe0ff, tilt: -0.6, speed: 0.55 },
    { r: 0.56, size: 0.05, color: 0xf5a97a, tilt: 0.15, speed: 0.38 },
  ];
  pDefs.forEach((pd) => {
    const piv = group(arm, 0, 0, 0, 0);
    piv.rotation.set(pd.tilt, 0, pd.tilt * 0.6);
    const pl = sph(piv, pd.size, T(pd.color, { emissive: pd.color, emissiveIntensity: 0.9 }), pd.r, 0, 0, { ol: 1.2, seg: 10, cast: false });
    glow(piv, pd.color, pd.size * 5, pd.r, 0, 0, 0.5);
    planets.push({ piv, speed: pd.speed });
  });

  // floating light motes
  const moteTex = canvasTex(32, 32, (ctx, w, h) => {
    const gr = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(0.4, 'rgba(255,230,170,0.7)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
  });
  const rr = rng(606);
  const moteGroups = [];
  for (let gi = 0; gi < 2; gi++) {
    const pos = [];
    for (let i = 0; i < 16; i++) {
      const a = rr() * Math.PI * 2, ph = (rr() - 0.5) * 1.6, rad = 0.3 + rr() * 0.55;
      pos.push(Math.cos(a) * Math.cos(ph) * rad, Math.sin(ph) * rad, Math.sin(a) * Math.cos(ph) * rad);
    }
    const pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const pmat = new THREE.PointsMaterial({ map: moteTex, color: gi ? 0xffe2a0 : 0xa8e0ff, size: 0.085, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const pts = new THREE.Points(pgeo, pmat);
    arm.add(pts);
    moteGroups.push({ pts, dir: gi ? 1 : -1, speed: gi ? 0.22 : 0.3 });
  }

  // flash burst ring particles
  const burst = group(arm, 0, 0, 0, 0);
  const burstItems = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, ph = ((i % 5) - 2) * 0.45;
    burstItems.push({ a, ph });
  }
  const burstGeo = new THREE.SphereGeometry(0.028, 6, 5);
  const burstMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const burstMesh = new THREE.InstancedMesh(burstGeo, burstMat, burstItems.length);
  burstMesh.frustumCulled = false;
  burst.add(burstMesh);
  const burstGlow = glow(arm, 0xfff0c8, 1.2, 0, 0, 0, 0);

  // observation instruments beside the base
  // astrolabe
  const ast = group(g, cx - 0.95, F, cz - 0.85, 0.5);
  lathe(ast, [[0, 0], [0.12, 0], [0.06, 0.1], [0.05, 0.22], [0, 0.22]], T(P.wood), 0, 0, 0, { seg: 10, ol: 1.3 });
  cyl(ast, 0.17, 0.17, 0.022, T(brass), 0, 0.26, 0, { seg: 16, ol: 1.3, rx: 0.5 });
  torus(ast, 0.12, 0.012, T(P.brassLight), 0, 0.27, 0, { rx: Math.PI / 2 + 0.5, seg: 16, ol: 1.0 });
  box(ast, 0.24, 0.016, 0.02, T(P.brassLight), 0, 0.285, 0, { rx: 0.5, rz: 0.6, ol: 1.0 });
  // hourglass
  const hg = group(g, cx - 0.75, F, cz + 0.55, 0.3);
  box(hg, 0.16, 0.02, 0.16, T(P.wood), 0, 0.01, 0, { ol: 1.1 });
  box(hg, 0.16, 0.02, 0.16, T(P.wood), 0, 0.24, 0, { ol: 1.1 });
  cyl(hg, 0.012, 0.012, 0.22, T(P.wood), 0.07, 0.12, 0.07, { seg: 5, ol: 1.0 });
  cyl(hg, 0.012, 0.012, 0.22, T(P.wood), -0.07, 0.12, 0.07, { seg: 5, ol: 1.0 });
  cyl(hg, 0.012, 0.012, 0.22, T(P.wood), 0.07, 0.12, -0.07, { seg: 5, ol: 1.0 });
  cyl(hg, 0.012, 0.012, 0.22, T(P.wood), -0.07, 0.12, -0.07, { seg: 5, ol: 1.0 });
  const glassM = new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.45 });
  cone(hg, 0.055, 0.1, glassM, 0, 0.17, 0, { ol: 1.0, cast: false });
  add(hg, new THREE.ConeGeometry(0.055, 0.1, 10), glassM, 0, 0.07, 0, { rx: Math.PI, ol: 1.0, cast: false });
  cone(hg, 0.035, 0.05, T(0xe8c87a), 0, 0.06, 0, { ol: false, cast: false });
  // sextant
  const sx = group(g, cx + 0.95, F, cz + 0.75, -0.5);
  add(sx, new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12, 1, false, 0, Math.PI * 0.6), T(brass), 0, 0.03, 0, { ol: 1.3, rx: Math.PI / 2, ry: 0.3 });
  box(sx, 0.2, 0.025, 0.03, T(P.brassLight), 0.02, 0.06, 0, { rz: 0.5, ol: 1.0 });
  box(sx, 0.1, 0.05, 0.03, T(P.brass), -0.06, 0.05, 0, { ol: 1.0 });

  studioRefs.orrery = {
    group: og, arm, rings, orb, orbMat, glowWarm, glowCool, planets, moteGroups,
    burstMesh, burstMat, burstItems, burstGlow,
  };
  // cool key light from the orb
  const light = new THREE.PointLight(0x9cdcff, 5.5, 7.5, 1.7);
  light.position.set(cx, F + 1.3, cz);
  g.add(light);
  studioRefs.lights.orrery = light;
}

// ---------------- painting corner (near open doors) ----------------
function buildPaintingCorner(g) {
  const pc = group(g, 0, F, 0, 0, 'painting-corner');
  // easel
  const ex = -9.35, ez = -2.62;
  const easel = group(pc, ex, 0, ez, 0.42);
  const wc = P.woodDark;
  box(easel, 0.05, 1.62, 0.05, wc, -0.3, 0.79, 0, { rx: -0.14, ol: 1.4 });
  box(easel, 0.05, 1.62, 0.05, wc, 0.3, 0.79, 0, { rx: -0.14, ol: 1.4 });
  box(easel, 0.05, 1.62, 0.05, wc, 0, 0.8, -0.26, { rx: 0.3, ol: 1.4 });
  box(easel, 0.72, 0.07, 0.09, P.wood, 0, 0.86, 0.06, { ol: 1.4 });
  box(easel, 0.72, 0.05, 0.06, P.wood, 0, 1.78, 0.02, { rx: -0.14, ol: 1.3 });
  // painting board
  const board = group(easel, 0, 1.36, 0.04, 0);
  board.rotation.x = -0.14;
  box(board, 0.68, 0.84, 0.035, T(0xe9dfc6), 0, 0, 0, { ol: 1.5 });
  add(board, new THREE.PlaneGeometry(0.62, 0.78), new THREE.MeshToonMaterial({ map: texPaintingCanvas }), 0, 0, 0.021, { cast: false });
  // box of paint tubes
  const boxP = group(pc, -8.82, 0, -3.02, 0.2);
  box(boxP, 0.42, 0.2, 0.3, T(0xa87a4e), 0, 0.1, 0, { ol: 1.5 });
  box(boxP, 0.44, 0.03, 0.32, P.wood, 0, 0.215, 0, { ol: 1.3 });
  const tCols = [0xd8432a, 0xf2cf4a, 0x4b74d6, 0x62b26a, 0xf08a3c, 0x8d67c8, 0xffffff];
  const tr = rng(515);
  tCols.forEach((c, i) => {
    const a = tr() * 3;
    const tube = group(boxP, (i % 4 - 1.5) * 0.09, 0.24, (i < 4 ? -0.06 : 0.07), 0);
    tube.rotation.set(0.3, a, 0.2);
    cyl(tube, 0.022, 0.026, 0.12, T(c), 0, 0.03, 0, { seg: 6, ol: 1.0 });
    cyl(tube, 0.012, 0.016, 0.03, T(0xd8d2c4), 0, 0.1, 0, { seg: 6, ol: false });
  });
  // watercolor palette + palette with dabs
  const pal = group(pc, -10.05, 0.015, -2.5, 0.5);
  add(pal, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14), T(0xc9b18a), 0, 0.01, 0, { ol: 1.3, sx: 1.4, sy: 1, sz: 1 });
  tCols.slice(0, 5).forEach((c, i) => {
    const a = i * 1.2;
    add(pal, new THREE.CylinderGeometry(0.03, 0.03, 0.015, 6), T(c), Math.cos(a) * 0.16, 0.025, Math.sin(a) * 0.09, { ol: false, cast: false });
  });
  // rinse jar with cloudy water
  const jar = group(pc, -8.78, 0, -2.3, 0);
  cyl(jar, 0.075, 0.065, 0.2, new THREE.MeshBasicMaterial({ color: 0xcfe9f2, transparent: true, opacity: 0.4 }), 0, 0.1, 0, { seg: 10, ol: 1.3, cast: false });
  cyl(jar, 0.063, 0.058, 0.11, new THREE.MeshBasicMaterial({ color: 0x6f8f9f, transparent: true, opacity: 0.8 }), 0, 0.058, 0, { seg: 10, ol: false, cast: false });
  // brushes in the jar
  [0.1, -0.15, 0.3].forEach((tilt, i) => {
    const b = cyl(jar, 0.007, 0.01, 0.3, T(P.wood), 0.01 * i, 0.22, 0.01 * i, { seg: 5, ol: 1.0, rz: tilt });
    cone(b, 0.016, 0.05, T(i === 1 ? 0xd8432a : 0x5a4a3c), 0, 0.17, 0, { ol: false, cast: false });
  });
  // brush pot
  const pot = group(pc, -10.0, 0, -3.05, 0);
  cyl(pot, 0.075, 0.07, 0.2, T(0x3f5f4f), 0, 0.1, 0, { seg: 10, ol: 1.3 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1;
    const bn = cyl(pot, 0.006, 0.01, 0.34 + (i % 3) * 0.08, T(i % 2 ? P.wood : 0x9a6a44), Math.cos(a) * 0.03, 0.3, Math.sin(a) * 0.03, { seg: 5, ol: false, rz: Math.cos(a) * 0.14, rx: Math.sin(a) * 0.14 });
    cone(bn, 0.014, 0.05, T(0x4a3c34), 0, 0.19, 0, { ol: false, cast: false });
  }
  // pencil + eraser crumbs
  cyl(pc, 0.01, 0.01, 0.2, T(0xe8b84a), -9.6, 0.015, -2.15, { seg: 6, ol: false, rz: Math.PI / 2, ry: 0.6 });
  const crumbs = [];
  const cr = rng(717);
  for (let i = 0; i < 14; i++) crumbs.push({ p: [-9.35 + cr() * 0.24 - 0.12, 0.015, -2.1 + cr() * 0.2 - 0.1], s: 0.012 + cr() * 0.01 });
  instanced(pc, new THREE.SphereGeometry(1, 5, 4), T(0xd9cfc0), crumbs, { ol: false, cast: false });
  // scattered sketches on tatami
  const sketchTexs = [texSketchMaple, texSketchTorii, texSketchStars];
  const sketchPos = [[-10.35, -2.02, 0.3], [-10.0, -2.42, -0.5], [-10.55, -2.85, 0.9], [-9.85, -2.0, 1.2], [-10.9, -2.25, -0.3], [-9.45, -2.05, 0.6]];
  studioRefs.sketchPapers = [];
  sketchPos.forEach(([sx, sz, ry], i) => {
    const p = add(pc, new THREE.PlaneGeometry(0.34, 0.27), new THREE.MeshToonMaterial({ map: sketchTexs[i % 3] }), sx, 0.012, sz, { rx: -Math.PI / 2, ry: 0, cast: false });
    p.rotation.z = ry;
    studioRefs.sketchPapers.push({ m: p, ry });
  });
  // leaning frames + rolled paper tubes near back-left
  const lean = group(pc, -12.0, 0, -2.05, 0.1);
  box(lean, 0.06, 0.62, 0.5, T(0xc9a25c), 0, 0.3, 0, { rz: -0.2, ol: 1.5 });
  box(lean, 0.05, 0.52, 0.42, T(0x8f6a4a), 0.16, 0.25, 0.02, { rz: -0.28, ol: 1.4 });
  box(lean, 0.05, 0.45, 0.36, T(0xdfd2b4), -0.16, 0.22, -0.02, { rz: -0.12, ol: 1.4 });
  // rolled scrolls
  [[-0.5, 0.3, 0.55], [-0.62, 0.36, 0.42], [-0.44, 0.24, 0.38]].forEach(([px, pz, len]) => {
    cyl(pc, 0.045, 0.045, len, T(0xeadfc4), -12.0 + px * 0.3, 0.05, -2.35 + pz * 0.4, { seg: 8, ol: 1.2, rz: Math.PI / 2, ry: 0.3 + px });
  });
}

// ---------------- tea corner (back-left) ----------------
function buildTeaCorner(g) {
  const tc = group(g, 0, F, 0, 0, 'tea-corner');
  const tx = -13.15, tz = -5.35;
  const tableTop = 0.34;
  // low table
  box(tc, 1.1, 0.06, 0.74, T(0x6e4a34), tx, tableTop, tz, { ol: 1.6 });
  box(tc, 1.02, 0.07, 0.66, T(P.wood), tx, tableTop - 0.05, tz, { ol: 1.3 });
  for (const [lx, lz] of [[-0.45, -0.28], [0.45, -0.28], [-0.45, 0.28], [0.45, 0.28]]) {
    box(tc, 0.07, tableTop - 0.04, 0.07, P.woodDark, tx + lx, (tableTop - 0.04) / 2, tz + lz, { ol: 1.3 });
  }
  // cushions (zabuton)
  const cushionMat = (c) => T(c);
  const mkCushion = (x, z, c, ry = 0, s = 1) => {
    const cg = group(tc, x, 0.055, z, ry);
    add(cg, new THREE.SphereGeometry(0.3, 10, 6), cushionMat(c), 0, 0, 0, { sx: 1.22 * s, sy: 0.2 * s, sz: 1.1 * s, ol: 1.5 });
    return cg;
  };
  mkCushion(tx - 0.78, tz, P.clothPurple, 0.1);
  mkCushion(tx + 0.78, tz - 0.05, P.clothBlue, -0.15);
  mkCushion(tx, tz - 0.62, P.clothRed, 0.05, 0.95);
  const catCushion = mkCushion(tx + 0.05, tz + 0.68, 0xe0b46a, 0.12, 1.0);
  studioRefs.catCushion = { x: tx + 0.05, z: tz + 0.68, y: 0.13 };

  // teapot + cups
  const tp = group(tc, tx - 0.12, tableTop + 0.035, tz - 0.05, 0.5);
  sph(tp, 0.085, T(0x5f7f78), 0, 0.075, 0, { sy: 0.8, ol: 1.4 });
  cyl(tp, 0.03, 0.036, 0.03, T(0x5f7f78), 0, 0.145, 0, { seg: 8, ol: 1.1 });
  sph(tp, 0.02, T(0x49635d), 0, 0.17, 0, { ol: false });
  cyl(tp, 0.014, 0.02, 0.1, T(0x5f7f78), 0.11, 0.1, 0, { seg: 7, ol: 1.1, rz: -0.9 });
  torus(tp, 0.055, 0.012, T(0x5f7f78), -0.09, 0.08, 0, { seg: 12, ol: 1.0 });
  // tea cups with steam
  const cupPos = [[-0.38, 0.58, 0.16], [0.42, 0.1, -0.2]];
  cupPos.forEach(([dx, kind, dz], i) => {
    const cp = group(tc, tx + dx, tableTop + 0.035, tz + dz, i);
    cyl(cp, 0.05, 0.038, 0.075, T(i ? 0xd9cfc0 : 0x7a9c94), 0, 0.038, 0, { seg: 10, ol: 1.3 });
    cyl(cp, 0.038, 0.034, 0.012, T(0x9bbf58), 0, 0.068, 0, { seg: 10, ol: false, cast: false });
    studioRefs.steam.push({ x: tx + dx, y: F + tableTop + 0.14, z: tz + dz, kind: 'cup', phase: i * 1.7 });
  });
  // wagashi plate
  const wp = group(tc, tx + 0.32, tableTop + 0.035, tz - 0.22, 0);
  cyl(wp, 0.13, 0.11, 0.015, T(0xf2ead8), 0, 0.01, 0, { seg: 14, ol: 1.2 });
  add(wp, new THREE.SphereGeometry(0.045, 8, 6), T(0xf2a0b4), -0.05, 0.04, 0, { sy: 0.7, ol: 1.1 });
  add(wp, new THREE.SphereGeometry(0.045, 8, 6), T(0x9cc06a), 0.05, 0.04, 0.02, { sy: 0.7, ol: 1.1 });
  // small slice of fruit tart on a plate
  const sliceP = group(tc, tx + 0.05, tableTop + 0.035, tz + 0.24, -0.4);
  cyl(sliceP, 0.115, 0.1, 0.015, T(0xf2ead8), 0, 0.01, 0, { seg: 14, ol: 1.2 });
  add(sliceP, new THREE.CylinderGeometry(0.07, 0.075, 0.035, 10, 1, false, 0, Math.PI * 0.5), T(P.crust), 0, 0.035, 0, { ol: 1.2 });
  add(sliceP, new THREE.CylinderGeometry(0.066, 0.07, 0.03, 10, 1, false, 0, Math.PI * 0.5), T(P.jelly), 0, 0.065, 0, { ol: 1.1, cast: false });
  sph(sliceP, 0.022, T(P.lime), 0.02, 0.085, 0.02, { sy: 0.6, ol: 1.0, cast: false });
  // basket of mikan
  const mk = group(tc, tx - 0.02, tableTop + 0.035, tz - 0.3, 0.2);
  lathe(mk, [[0, 0], [0.1, 0], [0.13, 0.08], [0.135, 0.12], [0, 0.02]], T(P.straw), 0, 0, 0, { ol: 1.3, seg: 12 });
  [[-0.04, 0.08, 0], [0.045, 0.08, 0.02], [0, 0.12, -0.03], [0.01, 0.09, 0.06]].forEach(([ox, oy, oz]) => sph(mk, 0.045, T(P.persimmon), ox, oy, oz, { ol: 1.1, sy: 0.88, seg: 9 }));
  // open book + glasses
  const bk = group(tc, tx + 0.32, tableTop + 0.035, tz + 0.14, -0.3);
  box(bk, 0.26, 0.025, 0.2, T(0xf4eedc), 0, 0.015, 0, { ol: 1.2 });
  box(bk, 0.26, 0.03, 0.012, T(0x8a5a44), 0, 0.018, 0, { ol: 1.0 });
  const gl = group(bk, 0.02, 0.035, -0.02, 0.2);
  torus(gl, 0.035, 0.007, T(0x3a3030), -0.045, 0, 0, { seg: 12, ol: 1.0 });
  torus(gl, 0.035, 0.007, T(0x3a3030), 0.045, 0, 0, { seg: 12, ol: 1.0 });
  box(gl, 0.03, 0.008, 0.008, T(0x3a3030), 0, 0.01, 0, { ol: false });
  // hibachi with iron kettle beside table
  const hib = group(tc, tx + 0.85, 0, tz - 0.78, 0.3);
  lathe(hib, [[0, 0], [0.2, 0], [0.26, 0.16], [0.27, 0.3], [0.23, 0.32], [0, 0.32]], T(0x6f6a70), 0, 0, 0, { ol: 1.5, seg: 14 });
  torus(hib, 0.265, 0.025, T(0xb59a7a), 0, 0.3, 0, { rx: Math.PI / 2, seg: 16, ol: 1.2 });
  cyl(hib, 0.19, 0.19, 0.03, T(0x9a938a), 0, 0.3, 0, { seg: 12, ol: false, cast: false });
  // glowing embers
  add(hib, new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ color: 0xff8a4a }), 0, 0.32, 0, { rx: -Math.PI / 2, cast: false });
  glow(hib, 0xff9a5a, 0.5, 0, 0.36, 0, 0.5);
  // kettle
  const ket = group(hib, 0, 0.325, 0, 0);
  sph(ket, 0.13, T(0x3f3a3e), 0, 0.12, 0, { sy: 0.8, ol: 1.5 });
  cyl(ket, 0.05, 0.06, 0.035, T(0x3f3a3e), 0, 0.225, 0, { seg: 10, ol: 1.2 });
  sph(ket, 0.025, T(0x2f2a2e), 0, 0.255, 0, { ol: 1.0, seg: 8 });
  cyl(ket, 0.018, 0.028, 0.13, T(0x3f3a3e), 0.15, 0.15, 0, { seg: 7, ol: 1.2, rz: -0.95 });
  torus(ket, 0.1, 0.014, T(0x3f3a3e), 0, 0.225, 0, { arc: Math.PI, seg: 14, ol: 1.2 });
  studioRefs.steam.push({ x: tx + 0.85 + 0.2, y: F + 0.62, z: tz - 0.78, kind: 'kettle', phase: 0.4 });
}

// ---------------- study corner (back-right) ----------------
function buildStudyCorner(g) {
  const sc = group(g, 0, F, 0, 0, 'study-corner');
  const dx = -9.55, dz = -6.82;
  const dTop = 0.4;
  // low desk
  box(sc, 1.3, 0.055, 0.58, T(0x7a5238), dx, dTop, dz, { ol: 1.6 });
  for (const [lx, lz] of [[-0.56, -0.22], [0.56, -0.22], [-0.56, 0.22], [0.56, 0.22]]) {
    box(sc, 0.07, dTop - 0.04, 0.07, P.woodDark, dx + lx, (dTop - 0.04) / 2, dz + lz, { ol: 1.3 });
  }
  box(sc, 1.16, 0.16, 0.44, T(P.wood), dx, dTop - 0.1, dz, { ol: 1.3 });
  // stool cushion
  const st = group(sc, dx + 0.12, 0.04, dz + 0.62, 0.2);
  add(st, new THREE.SphereGeometry(0.24, 9, 6), T(P.clothBlue), 0, 0.08, 0, { sx: 1.15, sy: 0.24, sz: 1.05, ol: 1.4 });
  cyl(sc, 0.2, 0.24, 0.06, P.wood, dx + 0.12, 0.03, dz + 0.62, { seg: 10, ol: 1.3 });

  // open observation notebook
  const nb = group(sc, dx - 0.15, dTop + 0.03, dz + 0.02, -0.15);
  box(nb, 0.34, 0.022, 0.25, T(0xf6f0de), 0, 0.012, 0, { ol: 1.2 });
  add(nb, new THREE.PlaneGeometry(0.32, 0.23), new THREE.MeshToonMaterial({ map: texNotes }), 0, 0.026, 0, { rx: -Math.PI / 2, cast: false });
  box(nb, 0.34, 0.026, 0.012, T(0x5a4a6e), 0, 0.012, 0, { ol: 1.0 });
  studioRefs.notebook = { x: dx - 0.15, y: F + dTop + 0.055, z: dz + 0.02, ry: -0.15 };
  // ink bottle + pen
  cyl(sc, 0.035, 0.04, 0.07, T(0x2c3a6e), dx + 0.22, dTop + 0.065, dz - 0.12, { seg: 9, ol: 1.2 });
  cyl(sc, 0.02, 0.026, 0.025, T(0x3a3a44), dx + 0.22, dTop + 0.112, dz - 0.12, { seg: 8, ol: 1.0 });
  cyl(sc, 0.008, 0.012, 0.2, T(0x3a3a44), dx + 0.06, dTop + 0.04, dz + 0.14, { seg: 6, ol: 1.0, rz: Math.PI / 2.2, ry: 0.5 });
  // compass (dividers)
  const cmp = group(sc, dx + 0.3, dTop + 0.035, dz + 0.14, 0.6);
  box(cmp, 0.012, 0.2, 0.012, T(P.brass), -0.03, 0.07, 0, { rz: 0.25, ol: 1.0 });
  box(cmp, 0.012, 0.2, 0.012, T(P.brass), 0.03, 0.07, 0, { rz: -0.25, ol: 1.0 });
  sph(cmp, 0.022, T(P.brass), 0, 0.175, 0, { ol: 1.0, seg: 7 });
  // magnifier
  const mag = group(sc, dx + 0.42, dTop + 0.04, dz - 0.02, 0.8);
  torus(mag, 0.055, 0.012, T(P.brass), 0, 0.054, 0, { rx: Math.PI / 2, seg: 14, ol: 1.1 });
  add(mag, new THREE.CircleGeometry(0.05, 12), new THREE.MeshBasicMaterial({ color: 0xd8f0f8, transparent: true, opacity: 0.4 }), 0, 0.054, 0, { rx: -Math.PI / 2, cast: false });
  cyl(mag, 0.012, 0.014, 0.12, T(P.woodDark), 0.13, 0.054, 0, { rz: Math.PI / 2, seg: 6, ol: 1.1 });
  // desk lamp
  const lamp = group(sc, dx + 0.48, dTop + 0.03, dz - 0.18, -0.5);
  cyl(lamp, 0.07, 0.085, 0.02, T(P.brass), 0, 0.01, 0, { seg: 10, ol: 1.2 });
  limb(lamp, [0, 0.02, 0], [0.02, 0.26, 0.02], 0.014, 0.014, P.brass, { ol: 1.2 });
  limb(lamp, [0.02, 0.26, 0.02], [0.12, 0.34, 0.1], 0.014, 0.014, P.brass, { ol: 1.2 });
  const shade = cone(lamp, 0.085, 0.11, T(0x5a8a6a, { emissive: 0xffd27a, emissiveIntensity: 0.35 }), 0.13, 0.34, 0.11, { seg: 10, ol: 1.3, rz: 0.5 });
  glow(lamp, 0xffe0a0, 0.5, 0.16, 0.3, 0.13, 0.55);

  // bookshelf against right wall
  const bs = group(sc, -8.58, 0, -6.75, 0, 'bookshelf');
  const bw = 1.5, bh = 1.95, bd = 0.32;
  box(bs, bd, bh, bw, T(P.woodDark), 0, bh / 2, 0, { ol: 1.6 });
  box(bs, bd - 0.06, bh - 0.12, bw - 0.1, T(0x4a3226), 0.01, bh / 2, 0, { ol: false, cast: false });
  // shelf boards & books
  const br = rng(909);
  const bookCols = [0xc0392b, 0x2f5a8a, 0x3f7a5a, 0xd9a441, 0x7a5a9a, 0xe8e0cc, 0x8a3a2a, 0x355a6a, 0xb86a4a, 0x4a6a4a];
  const yLevels = [0.28, 0.7, 1.12, 1.54];
  for (const yl of yLevels) {
    box(bs, bd - 0.02, 0.045, bw - 0.06, T(P.wood), 0.02, yl - 0.02, 0, { ol: 1.3 });
    let z = -bw / 2 + 0.1;
    while (z < bw / 2 - 0.12) {
      const th = 0.035 + br() * 0.04, h = 0.24 + br() * 0.12;
      if (br() > 0.82) {
        // rolled scroll
        cyl(bs, 0.035, 0.035, h * 0.8, T(0xe9dfc2), 0.03, yl + h * 0.4, z + 0.04, { seg: 7, ol: 1.1 });
        z += 0.1;
      } else {
        const col = bookCols[Math.floor(br() * bookCols.length)];
        box(bs, 0.2 + br() * 0.04, h, th, T(col), 0.05, yl + h / 2, z + th / 2, { ol: 1.0 });
        z += th + 0.008;
      }
    }
  }
  // a starmap album leaning
  box(bs, 0.03, 0.3, 0.24, T(0x2a3f6a), 0.14, 0.715, 0.48, { rz: 0.24, ol: 1.1 });
  // globe on top
  const glb = group(bs, 0.02, bh + 0.02, 0.25, 0);
  cyl(glb, 0.05, 0.07, 0.025, T(P.woodDark), 0, 0.012, 0, { seg: 10, ol: 1.2 });
  cyl(glb, 0.012, 0.012, 0.08, T(P.brass), 0, 0.06, 0, { seg: 6, ol: 1.1 });
  sph(glb, 0.13, T(0x6b9ec4), 0, 0.2, 0, { ol: 1.5, seg: 14 });
  // continents hint
  blob(glb, 0.05, 0.23, 0.09, 0.06, 0.055, 0.04, P.moss, 0.9);
  blob(glb, -0.07, 0.16, 0.07, 0.05, 0.04, 0.04, P.moss, 0.9);
  torus(glb, 0.145, 0.008, T(P.brass), 0, 0.2, 0, { rx: 1.1, rz: 0.3, seg: 20, ol: 1.1 });

  // planet mobile hanging from beam
  const mob = group(sc, dx + 0.1, S.top - 0.55, dz + 0.55, 0, 'planet-mobile');
  cyl(mob, 0.01, 0.01, 0.36, T(P.rope), 0, 0.18, 0, { seg: 4, ol: false });
  cyl(mob, 0.02, 0.02, 0.82, T(P.wood), 0, 0, 0, { seg: 6, ol: 1.2, rz: Math.PI / 2 });
  const mobArms = [];
  const mobDefs = [
    [-0.36, 0.15, 0.085, 0xe6b84a, true], [-0.16, 0.22, 0.06, 0x7fb0e0, false], [0.05, 0.18, 0.1, 0xe07a4a, false],
    [0.22, 0.26, 0.05, 0x9a8ad0, false], [0.37, 0.14, 0.075, 0x8fc48a, true],
  ];
  mobDefs.forEach(([ax, drop, rad, col, ring]) => {
    const arm = group(mob, ax, 0, 0, 0);
    cyl(arm, 0.006, 0.006, drop, T(P.rope), 0, -drop / 2, 0, { seg: 4, ol: false });
    sph(arm, rad, T(col), 0, -drop - rad, 0, { ol: 1.3, seg: 10 });
    if (ring) torus(arm, rad * 1.55, rad * 0.16, T(0xd9c08a), 0, -drop - rad, 0, { rx: 1.2, seg: 14, ol: 1.0, arc: Math.PI * 1.4 });
    mobArms.push(arm);
  });
  studioRefs.planetsMobile = { group: mob, arms: mobArms };
}

// ---------------- washitsu decor ----------------
function buildWashitsu(g) {
  const wg = group(g, 0, F, 0, 0, 'washitsu');
  // ceiling fan
  const fan = group(wg, S.cx, S.top - 0.42, S.cz, 0, 'fan');
  cyl(fan, 0.014, 0.014, 0.3, T(P.woodDark), 0, 0.15, 0, { seg: 6, ol: 1.1 });
  cyl(fan, 0.09, 0.11, 0.09, T(P.wood), 0, 0, 0, { seg: 10, ol: 1.4 });
  const blades = group(fan, 0, -0.02, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const bl = group(blades, 0, 0, 0, a);
    box(bl, 0.82, 0.022, 0.16, T(0xc99a62), 0.52, 0, 0, { ol: 1.4 });
    box(bl, 0.1, 0.04, 0.07, T(P.woodDark), 0.12, 0, 0, { ol: 1.2 });
  }
  studioRefs.fan = blades;

  // hanging paper lanterns x2
  const mkLantern = (lx, lz, lightY) => {
    const lg = group(wg, lx, S.top - 0.2, lz, 0);
    cyl(lg, 0.01, 0.01, 0.42, T(P.rope), 0, -0.21, 0, { seg: 4, ol: false });
    const body = add(lg, new THREE.SphereGeometry(0.17, 12, 10), T(0xfff0cf, { emissive: 0xffc864, emissiveIntensity: 0.75 }), 0, -0.62, 0, { sy: 1.45, ol: 1.5 });
    cyl(lg, 0.095, 0.11, 0.045, T(P.woodDark), 0, -0.37, 0, { seg: 10, ol: 1.2 });
    cyl(lg, 0.11, 0.095, 0.045, T(P.woodDark), 0, -0.87, 0, { seg: 10, ol: 1.2 });
    for (let k = 0; k < 3; k++) torus(lg, 0.17 * Math.cos((k - 1) * 0.5), 0.008, T(0xd9a25c), 0, -0.62 + (k - 1) * 0.13, 0, { rx: Math.PI / 2, seg: 16, ol: false });
    glow(lg, 0xffd890, 1.15, 0, -0.62, 0, 0.5);
    studioRefs.lanterns.push(lg);
    return lg;
  };
  mkLantern(-12.5, -3.55);
  mkLantern(-10.05, -5.85);

  // andon floor lamp near cut left corner
  const an = group(wg, -13.92, 0, -2.15, 0.15);
  box(an, 0.3, 0.03, 0.3, P.woodDark, 0, 0.015, 0, { ol: 1.3 });
  for (const [ox, oz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) {
    box(an, 0.03, 0.66, 0.03, P.woodDark, ox, 0.36, oz, { ol: 1.2 });
  }
  box(an, 0.3, 0.03, 0.3, P.woodDark, 0, 0.7, 0, { ol: 1.3 });
  add(an, new THREE.BoxGeometry(0.23, 0.56, 0.23), T(0xfff0cf, { emissive: 0xffc864, emissiveIntensity: 0.7 }), 0, 0.36, 0, { ol: false, cast: false });
  for (let k = 0; k < 3; k++) box(an, 0.025, 0.6, 0.025, P.woodDark, -0.115 + k * 0.115, 0.36, 0.115, { ol: false, cast: false });
  glow(an, 0xffd890, 0.95, 0, 0.38, 0, 0.5);

  // sideboard with gold ornaments along back wall left
  const sb = group(wg, -13.32, 0, -7.42, 0);
  const sbW = 1.32, sbH = 0.82, sbD = 0.4;
  box(sb, sbW, sbH - 0.1, sbD, T(0x3f2a22), 0, 0.1 + (sbH - 0.1) / 2, 0, { ol: 1.6 });
  box(sb, sbW + 0.06, 0.05, sbD + 0.06, T(0x2c1c16), 0, sbH + 0.025, 0, { ol: 1.5 });
  for (const lx of [-0.58, 0.58]) box(sb, 0.08, 0.1, 0.34, T(0x2c1c16), lx, 0.05, 0, { ol: 1.2 });
  // drawers with gold trim
  for (const [yy, hh] of [[0.3, 0.24], [0.62, 0.24]]) {
    for (const dx2 of [-0.33, 0.33]) {
      box(sb, 0.56, hh, 0.03, T(0x4a3028), dx2, yy, sbD / 2 + 0.01, { ol: 1.2 });
      box(sb, 0.5, 0.016, 0.012, T(P.gold), dx2, yy + hh / 2 - 0.03, sbD / 2 + 0.03, { ol: false });
      box(sb, 0.5, 0.016, 0.012, T(P.gold), dx2, yy - hh / 2 + 0.03, sbD / 2 + 0.03, { ol: false });
      sph(sb, 0.026, T(P.gold), dx2, yy, sbD / 2 + 0.035, { ol: 1.0, seg: 8 });
    }
  }
  const ty = sbH + 0.05;
  // small table lamp
  const lamp = group(sb, -0.48, ty, 0, 0);
  cyl(lamp, 0.05, 0.07, 0.02, T(P.brass), 0, 0.01, 0, { seg: 10, ol: 1.2 });
  cyl(lamp, 0.014, 0.014, 0.16, T(P.brass), 0, 0.1, 0, { seg: 6, ol: 1.1 });
  add(lamp, new THREE.CylinderGeometry(0.06, 0.11, 0.12, 10, 1, true), T(0xf2d8a8, { emissive: 0xffc864, emissiveIntensity: 0.6, side: THREE.DoubleSide }), 0, 0.24, 0, { ol: 1.2 });
  glow(lamp, 0xffd890, 0.55, 0, 0.24, 0, 0.45);
  // old camera
  const cam = group(sb, -0.18, ty, 0.04, 0.2);
  box(cam, 0.19, 0.12, 0.1, T(0x2f2c30), 0, 0.06, 0, { ol: 1.4 });
  cyl(cam, 0.045, 0.05, 0.07, T(0x3a383c), 0, 0.06, 0.07, { rx: Math.PI / 2, seg: 10, ol: 1.3 });
  torus(cam, 0.046, 0.012, T(P.brass), 0, 0.06, 0.085, { seg: 12, ol: 1.0 });
  box(cam, 0.06, 0.035, 0.05, T(0x3a383c), -0.04, 0.135, 0, { ol: 1.1 });
  sphereFlash(sb, 0.11, ty + 0.075, 0.1);
  // vases
  lathe(sb, [[0, 0], [0.06, 0], [0.09, 0.08], [0.07, 0.2], [0.035, 0.26], [0.045, 0.3], [0, 0.3]], T(0x8fa8c4), 0.16, ty, -0.04, { ol: 1.4, seg: 12 });
  lathe(sb, [[0, 0], [0.05, 0], [0.085, 0.07], [0.08, 0.16], [0.04, 0.22], [0.05, 0.25], [0, 0.25]], T(0x9bb08a), 0.36, ty, 0.02, { ol: 1.3, seg: 12 });
  // old radio
  const rad = group(sb, 0.52, ty, -0.02, -0.15);
  box(rad, 0.28, 0.18, 0.1, T(0x7a5238), 0, 0.09, 0, { ol: 1.5 });
  cyl(rad, 0.036, 0.036, 0.015, T(0xe8dcc0), -0.06, 0.1, 0.052, { rx: Math.PI / 2, seg: 12, ol: 1.1 });
  box(rad, 0.11, 0.1, 0.012, T(0x4a3528), 0.06, 0.09, 0.052, { ol: 1.0 });
  for (let k = 0; k < 4; k++) box(rad, 0.11, 0.008, 0.016, T(0xc9a25c), 0.06, 0.055 + k * 0.022, 0.058, { ol: false });
  cyl(rad, 0.006, 0.006, 0.2, T(0x8a8a90), 0.12, 0.28, -0.02, { rz: -0.4, seg: 5, ol: 1.0 });

  // tokonoma alcove on back wall center
  const alc = group(wg, S.cx, 0, S.z0 + 0.14, 0);
  box(alc, 1.56, 0.16, 0.2, P.woodDark, 0, 2.36, 0.04, { ol: 1.5 });
  box(alc, 0.14, 2.3, 0.2, P.woodDark, -0.76, 1.2, 0.04, { ol: 1.5 });
  box(alc, 0.14, 2.3, 0.2, P.woodDark, 0.76, 1.2, 0.04, { ol: 1.5 });
  add(alc, new THREE.PlaneGeometry(1.3, 2.2), T(0x3a2c26), 0, 1.25, 0.1, { cast: false });
  // hanging scroll
  const scroll = add(alc, new THREE.PlaneGeometry(0.5, 1.28), new THREE.MeshToonMaterial({ map: texScroll }), 0, 1.55, 0.13, { cast: false });
  cyl(alc, 0.02, 0.02, 0.58, T(P.woodDark), 0, 0.93, 0.14, { rz: Math.PI / 2, seg: 7, ol: 1.1 });
  cyl(alc, 0.015, 0.015, 0.56, T(P.woodDark), 0, 2.17, 0.14, { rz: Math.PI / 2, seg: 7, ol: 1.0 });
  // alcove shelf + ikebana
  box(alc, 1.32, 0.07, 0.34, T(P.wood), 0, 0.36, 0.26, { ol: 1.4 });
  const ike = group(alc, -0.32, 0.4, 0.26, 0);
  lathe(ike, [[0, 0], [0.07, 0], [0.1, 0.08], [0.07, 0.2], [0.04, 0.26], [0.06, 0.3], [0, 0.3]], T(0x5a6a7a), 0, 0, 0, { ol: 1.4, seg: 12 });
  limb(ike, [0, 0.28, 0], [0.22, 0.58, 0.05], 0.016, 0.009, P.woodDark, { ol: 1.1 });
  limb(ike, [0.1, 0.42, 0.02], [-0.14, 0.66, -0.03], 0.012, 0.007, P.woodDark, { ol: 1.1 });
  blob(ike, -0.16, 0.67, -0.03, 0.11, 0.075, 0.11, P.mapleRed, 1.2);
  blob(ike, 0.2, 0.55, 0.05, 0.1, 0.07, 0.1, P.mapleOrange, 1.2);
  blob(ike, 0.03, 0.5, 0.02, 0.08, 0.06, 0.08, P.mapleDeep, 1.1);

  // pendulum wall clock on back wall
  const ck = group(wg, -10.38, 1.92, S.z0 + 0.14, 0, 'clock');
  box(ck, 0.3, 0.72, 0.1, T(0x5a3a2c), 0, 0, 0, { ol: 1.5 });
  box(ck, 0.34, 0.06, 0.13, T(0x4a2e22), 0, 0.37, 0, { ol: 1.3 });
  add(ck, new THREE.CircleGeometry(0.105, 18), T(0xf4eddc), 0, 0.2, 0.055, { cast: false });
  torus(ck, 0.108, 0.018, T(P.brass), 0, 0.2, 0.058, { seg: 18, ol: 1.2 });
  box(ck, 0.012, 0.075, 0.008, T(0x2c2420), 0, 0.225, 0.062, { ol: false });
  box(ck, 0.05, 0.012, 0.008, T(0x2c2420), 0.022, 0.2, 0.062, { rx: 0.6, ol: false });
  // pendulum window (dark) + pendulum rod
  box(ck, 0.16, 0.32, 0.02, T(0x2a1c18), 0, -0.13, 0.045, { ol: 1.0 });
  const pend = group(ck, 0, 0.02, 0.06, 0);
  cyl(pend, 0.008, 0.008, 0.3, T(P.brass), 0, -0.15, 0, { seg: 5, ol: false });
  cyl(pend, 0.045, 0.045, 0.015, T(P.brassLight), 0, -0.31, 0, { rx: Math.PI / 2, seg: 12, ol: 1.1 });
  studioRefs.pendulum = pend;

  // potted plants near round window & red maple branch
  const potted = (px, pz, sc2 = 1) => {
    const pg = group(wg, px, 0, pz, 0);
    lathe(pg, [[0, 0], [0.13, 0], [0.17, 0.18], [0.08, 0.32], [0.02, 0.34], [0, 0.34]], T(0xb56b43), 0, 0, 0, { ol: 1.4, seg: 12 });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      add(pg, new THREE.ConeGeometry(0.05 * sc2, 0.42 * sc2, 4), T(i % 2 ? P.moss : P.mossDark), Math.cos(a) * 0.1, 0.5, Math.sin(a) * 0.1, { rz: -Math.cos(a) * 0.55, rx: Math.sin(a) * 0.55, ol: 1.1, cast: false });
    }
  };
  potted(-8.72, -3.35, 1.0);
  potted(-13.95, -3.15, 0.85);
  // red maple branch in ceramic vase near sideboard
  const mb = group(wg, -12.32, 0, -6.62, 0);
  lathe(mb, [[0, 0], [0.065, 0], [0.1, 0.1], [0.075, 0.26], [0.045, 0.34], [0.06, 0.38], [0, 0.38]], T(0x9a6a5a), 0, 0, 0, { ol: 1.4, seg: 12 });
  limb(mb, [0, 0.36, 0], [0.18, 0.82, 0.06], 0.02, 0.01, P.woodDark, { ol: 1.1 });
  limb(mb, [0.1, 0.6, 0.03], [-0.16, 0.95, -0.04], 0.014, 0.008, P.woodDark, { ol: 1.1 });
  [[-0.17, 0.96, -0.04, 0.14], [0.19, 0.84, 0.06, 0.13], [0.02, 0.76, 0.12, 0.11], [-0.06, 0.66, -0.14, 0.1], [0.14, 1.02, -0.02, 0.1]].forEach(([x, y, z, s], i) => {
    blob(mb, x, y, z, s, s * 0.6, s, i % 2 ? P.mapleRed : P.mapleOrange, 1.2);
  });
  // potted fern beside the round window on the floor is above; also a vase on orrery side
}

function sphereFlash(parent, x, y, z) {
  // small neutral helper placeholder (camera flash detail on old camera)
  sph(parent, 0.022, T(0xd8d2c4), x, y, z, { ol: false, seg: 6 });
}

// ---------------- wall art (sketches, posters, apron) ----------------
function buildWallArt(g) {
  const wallArt = group(g, 0, F, 0, 0, 'wall-art');
  const zBack = S.z0 + 0.135; // interior surface of back wall
  // taped sketches on back wall (left of alcove, above sideboard)
  const tapes = [];
  [
    [texSketchMaple, -13.9, 1.9, 0.34, 0.34, 0.05],
    [texSketchTorii, -13.5, 2.0, 0.32, 0.32, -0.06],
    [texSketchStars, -13.1, 1.86, 0.3, 0.3, 0.04],
  ].forEach(([tx, x, y, w, h, rot]) => {
    const p = add(wallArt, new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tx }), x, y, zBack, { cast: false });
    p.rotation.z = rot;
    // tape
    box(wallArt, 0.08, 0.025, 0.008, T(0xf5e9c6), x - w * 0.3, y + h * 0.48, zBack + 0.004, { rz: rot + 0.4, ol: false, cast: false });
    box(wallArt, 0.08, 0.025, 0.008, T(0xf5e9c6), x + w * 0.3, y + h * 0.48, zBack + 0.004, { rz: rot - 0.4, ol: false, cast: false });
  });
  // starmap poster on back wall above study desk
  add(wallArt, new THREE.PlaneGeometry(0.82, 1.02), new THREE.MeshToonMaterial({ map: texStarMap }), -9.45, 1.9, zBack, { cast: false });
  box(wallArt, 0.86, 0.035, 0.02, T(P.woodDark), -9.45, 2.43, zBack + 0.01, { ol: 1.1 });
  // moon chart above sideboard (left of alcove)
  add(wallArt, new THREE.PlaneGeometry(0.74, 0.58), new THREE.MeshToonMaterial({ map: texMoonChart }), -13.3, 2.05, zBack, { cast: false });
  // constellation print on right wall interior (z=-2.75)
  const xWall = S.x1 - 0.13;
  add(wallArt, new THREE.PlaneGeometry(0.5, 0.64), new THREE.MeshToonMaterial({ map: texConstell }), xWall, 1.95, -2.72, { ry: -Math.PI / 2, cast: false });
  // painted apron hanging on hook near right wall / corner
  const ap = add(wallArt, new THREE.PlaneGeometry(0.3, 0.46), new THREE.MeshToonMaterial({ map: texApron, side: THREE.DoubleSide }), S.x1 - 0.16, 1.62, -2.15, { ry: -Math.PI / 2, cast: false });
  box(wallArt, 0.03, 0.03, 0.03, T(P.brass), S.x1 - 0.15, 1.86, -2.15, { ol: 1.0, cast: false });
  // scarf on hook outside (engawa post)
  const scf = add(wallArt, new THREE.PlaneGeometry(0.16, 0.62), T(0x7a4a5a, { side: THREE.DoubleSide }), -6.12, PLAT_Y + 1.5, 0.6, { cast: false });
  scf.rotation.y = 0.2;
}
