import * as THREE from 'three';
import { P, T, PLATEAU_Y, add, box, cyl, sph, cone, plane, torus, group, outline, instanced, canvasTex, glow, basic, rng, hex, rr } from './core.js';
import { tex } from './textures.js';
import { ginkgo, cedar, leafGinkgoGeo, mossMound, bush, spiderLilyCluster } from './plants.js';

export const SHRINE = {
  sandoX: 10,
  toriiZ: 12.7,
  stairsBottomZ: -1.25,
  stairsTopZ: -5.0,
  steps: 10,
  stepRun: 0.375,
  stepRise: 0.32,
  honden: [10, PLATEAU_Y, -11.1],
  chozuya: [2.7, PLATEAU_Y, -6.6],
  waterfallX: 3.05,
  ginkgo: [-3.6, PLATEAU_Y, -6.4],
  inari: [13.45, PLATEAU_Y, -13.55],
  komainu: [[8.45, PLATEAU_Y, -8.55], [11.55, PLATEAU_Y, -8.55]],
  ema: [13.65, PLATEAU_Y, -9.35],
  omikuji: [6.25, PLATEAU_Y, -9.65],
  barrels: [6.15, PLATEAU_Y, -7.65],
};

export const shrineRefs = {
  sway: { paperLanterns: [], toriiShide: [], hondenShide: [], bell: null, emaBoards: [], inariFlags: [] },
  glows: { stoneLantern: [] },
  water: { stream: null, spill: null, waterfall: null, ripple: null, basinWater: null },
  heart: null,
};

// ---------------- shared helpers ----------------
export function stoneLantern(parent, x, y, z, sc = 0.8, opts = {}) {
  const g = group(parent, x, y, z, opts.ry || 0);
  g.scale.setScalar(sc);
  const st = T(P.stone), stL = T(P.stoneLight), stD = T(P.stoneDark);
  cyl(g, 0.4, 0.46, 0.16, st, 0, 0.08, 0, { seg: 8, ol: 1.5 });
  cyl(g, 0.28, 0.32, 0.14, stL, 0, 0.23, 0, { seg: 8, ol: 1.4 });
  cyl(g, 0.12, 0.15, 1.02, st, 0, 0.81, 0, { seg: 8, ol: 1.5 });
  torus(g, 0.14, 0.035, stL, 0, 1.12, 0, { rx: Math.PI / 2, seg: 10, rseg: 5, ol: 1.1 });
  cyl(g, 0.32, 0.2, 0.14, stL, 0, 1.39, 0, { seg: 8, ol: 1.5 });
  // light box: stone frame + glowing openings
  box(g, 0.44, 0.4, 0.44, st, 0, 1.66, 0, { ol: 1.5 });
  const glowMat = opts.glowMat || basic(opts.glow || P.paperWarm);
  box(g, 0.36, 0.26, 0.46, glowMat, 0, 1.66, 0, { ol: false, cast: false });
  box(g, 0.46, 0.26, 0.36, glowMat, 0, 1.66, 0, { ol: false, cast: false });
  // roof (pyramid) + finial
  add(g, new THREE.ConeGeometry(0.52, 0.36, 4), stD, 0, 2.02, 0, { ry: Math.PI / 4, ol: 1.6 });
  sph(g, 0.075, stL, 0, 2.24, 0, { seg: 8, ol: 1.3 });
  if (opts.lit !== false) {
    const gl = glow(g, 0xffd9a0, 1.15, 0, 1.66, 0, opts.glowOp || 0.38);
    shrineRefs.glows.stoneLantern.push(gl);
  }
  return g;
}

export function curvedRoofGeo(len, depth, rise, thick = 0.12, upturn = 0.26, seg = 9) {
  const hd = depth / 2;
  const curveY = (z) => rise * Math.pow(1 - Math.abs(z) / hd, 1.55);
  const shape = new THREE.Shape();
  shape.moveTo(hd, 0);
  for (let i = 1; i <= seg; i++) { const z = hd * (1 - i / seg); shape.lineTo(z, curveY(z)); }
  for (let i = 1; i <= seg; i++) { const z = -hd * (i / seg); shape.lineTo(z, curveY(z)); }
  shape.lineTo(-hd, -thick);
  for (let i = 1; i <= seg; i++) { const z = -hd * (1 - i / seg); shape.lineTo(z, curveY(z) - thick); }
  for (let i = 1; i <= seg; i++) { const z = hd * (i / seg); shape.lineTo(z, curveY(z) - thick); }
  shape.lineTo(hd, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, steps: 1 });
  geo.rotateY(Math.PI / 2);
  geo.translate(-len / 2, 0, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const kx = Math.pow(Math.abs(x) / (len / 2), 2.4);
    const kz = Math.pow(Math.min(1, Math.abs(z) / hd), 2.2);
    pos.setY(i, y + upturn * kx * kz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

let _tileRoofMat = null;
export function tileRoofMat() {
  if (!_tileRoofMat) {
    const t = tex.tile.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.72, 0.72);
    t.needsUpdate = true;
    _tileRoofMat = T(0xffffff, { map: t });
  }
  return _tileRoofMat;
}

function shidePaper(parent, x, y, z, w = 0.15, h = 0.4, ry = 0) {
  const g = group(parent, x, y, z, ry);
  box(g, w, h * 0.42, 0.018, P.white, 0, -h * 0.2, 0, { rz: 0.05, ol: 1.0, cast: false });
  box(g, w, h * 0.4, 0.018, P.white, w * 0.36, -h * 0.58, 0.012, { rz: -0.12, ol: 1.0, cast: false });
  box(g, w, h * 0.34, 0.018, P.white, w * 0.14, -h * 0.93, 0.024, { rz: 0.08, ol: 1.0, cast: false });
  return g;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function pavingTex(rows, seed = 7) {
  return canvasTex(512, 1024, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = '#8a8273'; ctx.fillRect(0, 0, w, h);
    const rh = h / rows;
    const shades = ['#d8d0be', '#cac1ad', '#e0d8c6', '#c0b7a2', '#d2c9b5', '#c5bca8'];
    for (let row = 0; row < rows; row++) {
      let x = -r() * 100;
      const y = row * rh;
      while (x < w) {
        const bw = (h / rows) * (0.95 + r() * 1.15);
        const x0 = Math.max(0, x + 2.5), x1 = Math.min(w, x + bw - 2.5);
        if (x1 - x0 > 8) {
          ctx.fillStyle = shades[Math.floor(r() * shades.length)];
          roundRect(ctx, x0, y + 2.5, x1 - x0, rh - 5, 5); ctx.fill();
          ctx.fillStyle = 'rgba(255,252,240,0.28)'; ctx.fillRect(x0 + 5, y + 4, x1 - x0 - 10, 2.5);
          ctx.fillStyle = 'rgba(40,34,26,0.2)'; ctx.fillRect(x0 + 5, y + rh - 7, x1 - x0 - 10, 2.5);
        }
        x += bw;
      }
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(120,150,80,0.4)' : 'rgba(95,130,65,0.36)';
      ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 4 + r() * 11, 2 + r() * 5, r() * 3, 0, 7); ctx.fill();
    }
  }, { repeat: [1, 1] });
}

// ---------------- build ----------------
export function buildShrine(scene) {
  const g = group(scene, 0, 0, 0, 0, 'shrine');
  buildSando(g);
  buildStairs(g);
  buildStairLanterns(g);
  buildChozuya(g);
  buildHonden(g);
  buildKomainu(g);
  buildEmaRack(g);
  buildOmikuji(g);
  buildSakeBarrels(g);
  buildInari(g);
  buildGinkgoSite(g);
  buildBackdrop(g);
  return g;
}

// ---------------- sando, torii, name pillar, paper lanterns ----------------
function buildSando(g) {
  const X = SHRINE.sandoX;
  // gravel shoulder + paving
  const gravMat = T(0xffffff, { map: tex.gravel });
  plane(g, 3.9, 15.9, gravMat, X, 0.012, 6.55, { rx: -Math.PI / 2 });
  const pavMat = new THREE.MeshToonMaterial({ map: pavingTex(20, 7), gradientMap: T(P.stone).gradientMap });
  plane(g, 2.7, 15.6, pavMat, X, 0.022, 6.5, { rx: -Math.PI / 2 });
  // kerb stones
  const kerb = [];
  const rk = rng(117);
  for (let i = 0; i < 26; i++) {
    for (const s of [-1, 1]) {
      kerb.push({ p: [X + s * 1.4 + (rk() - 0.5) * 0.04, 0.055, 14.1 - i * 0.6], r: [0, (rk() - 0.5) * 0.2, 0], s: [0.16, 0.1, 0.5 + rk() * 0.06] });
    }
  }
  instanced(g, new THREE.BoxGeometry(1, 1, 1), P.stone, kerb, { ol: 1.2, cast: false });

  // --- torii ---
  const T0 = group(g, X, 0, SHRINE.toriiZ, 0, 'torii');
  const V = P.vermilion, VF = P.vermilionFaded, VD = P.vermilionDeep, BLK = 0x2b2529;
  for (const s of [-1, 1]) {
    // black foot + collar
    cyl(T0, 0.31, 0.36, 0.82, BLK, s * 1.58, 0.41, 0, { seg: 14, ol: 1.7 });
    torus(T0, 0.3, 0.045, BLK, s * 1.58, 0.84, 0, { rx: Math.PI / 2, seg: 14, rseg: 6, ol: 1.3 });
    // faded lower band, vermilion shaft
    cyl(T0, 0.25, 0.275, 0.7, VF, s * 1.58 - s * 0.012, 1.2, 0, { seg: 14, ol: 1.7 });
    const sh = cyl(T0, 0.235, 0.255, 4.1, V, s * 1.58 - s * 0.05, 3.65, 0, { seg: 14, ol: 1.7 });
    sh.rotation.z = s * 0.024;
    // wedge blocks on nuki
    box(T0, 0.14, 0.2, 0.3, VD, s * 1.86, 4.5, 0, { ol: 1.3 });
  }
  // nuki (tie beam)
  box(T0, 4.55, 0.3, 0.24, V, 0, 4.52, 0, { ol: 1.7 });
  // gakuzuka + plaque
  box(T0, 0.42, 0.72, 0.2, V, 0, 5.03, 0, { ol: 1.5 });
  const plaqueTex = canvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#2c2420'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 10; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#f0cf7d';
    ctx.font = 'bold 58px "Yu Mincho", "MS Mincho", "SimSun", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ['星', '守', '神', '社'].forEach((ch, i) => ctx.fillText(ch, w / 2, 52 + i * 72));
  });
  const plaque = box(T0, 0.62, 0.8, 0.08, P.woodDark, 0, 5.08, 0.2, { ol: 1.5 });
  plane(T0, 0.56, 0.74, T(0xffffff, { map: plaqueTex }), 0, 5.08, 0.245);
  // shimaki + kasagi (curved top lintel)
  box(T0, 5.1, 0.2, 0.36, V, 0, 5.62, 0, { ol: 1.7 });
  box(T0, 4.75, 0.24, 0.5, VD, 0, 5.9, 0, { ol: 1.7 });
  box(T0, 4.8, 0.09, 0.54, BLK, 0, 6.05, 0, { ol: 1.5 });
  for (const s of [-1, 1]) {
    const e1 = box(T0, 1.15, 0.24, 0.5, VD, s * 2.82, 5.98, 0, { rz: s * 0.16, ol: 1.7 });
    box(T0, 1.15, 0.09, 0.54, BLK, s * 2.86, 6.14, 0, { rz: s * 0.16, ol: 1.5 });
  }
  // shimenawa rope + shide
  const ropePts = [
    new THREE.Vector3(-1.42, 4.18, 0.18), new THREE.Vector3(-0.72, 3.88, 0.28),
    new THREE.Vector3(0, 3.76, 0.32), new THREE.Vector3(0.72, 3.88, 0.28), new THREE.Vector3(1.42, 4.18, 0.18),
  ];
  add(T0, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 20, 0.078, 7, false), P.straw, 0, 0, 0, { ol: 1.4 });
  for (let i = 0; i < 4; i++) {
    const x = -0.9 + i * 0.6;
    const y = 3.8 + Math.abs(x) * 0.22;
    const s = shidePaper(T0, x, y - 0.03, 0.3, 0.13, 0.36);
    shrineRefs.sway.toriiShide.push(s);
  }

  // --- stone name pillar ---
  const NP = group(g, X + 2.45, 0, SHRINE.toriiZ - 0.35, -0.15);
  box(NP, 0.72, 0.2, 0.72, P.stone, 0, 0.1, 0, { ol: 1.5 });
  box(NP, 0.5, 0.16, 0.5, P.stoneLight, 0, 0.28, 0, { ol: 1.4 });
  const pillarTex = canvasTex(128, 512, (ctx, w, h) => {
    ctx.fillStyle = '#bcb6a8'; ctx.fillRect(0, 0, w, h);
    const r = rng(71);
    for (let i = 0; i < 90; i++) { ctx.fillStyle = r() > 0.5 ? 'rgba(255,250,238,0.25)' : 'rgba(90,86,78,0.2)'; ctx.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 4); }
    ctx.fillStyle = '#2e2622';
    ctx.font = 'bold 74px "Yu Mincho", "MS Mincho", "SimSun", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ['星', '守', '神', '社'].forEach((ch, i) => ctx.fillText(ch, w / 2, 74 + i * 104));
  });
  const pMat = T(0xffffff, { map: pillarTex });
  const pillar = box(NP, 0.46, 2.15, 0.46, P.stoneLight, 0, 1.38, 0, { ol: 1.6 });
  plane(NP, 0.42, 1.95, pMat, 0, 1.4, 0.235);
  plane(NP, 0.42, 1.95, pMat, -0.235, 1.4, 0, { ry: -Math.PI / 2 });

  // --- paper lantern string across the sando ---
  const PL = group(g, X, 0, 8.4);
  for (const s of [-1, 1]) {
    cyl(PL, 0.055, 0.075, 3.1, P.woodDark, s * 1.95, 1.55, 0, { seg: 8, ol: 1.4 });
    box(PL, 0.3, 0.06, 0.1, P.woodDark, s * 1.95, 3.0, 0, { ol: 1.2 });
  }
  const lr = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.85, 3.05, 0), new THREE.Vector3(-0.9, 2.86, 0), new THREE.Vector3(0, 2.8, 0),
    new THREE.Vector3(0.9, 2.86, 0), new THREE.Vector3(1.85, 3.05, 0),
  ]);
  add(PL, new THREE.TubeGeometry(lr, 16, 0.02, 5, false), P.ink, 0, 0, 0, { ol: false, cast: false });
  const redMat = basic(0xf06a45), warmMat = basic(0xfff0c6);
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const x = -1.5 + 3.0 * k;
    const y = 2.83 + 0.24 * Math.pow(Math.abs(k - 0.5) * 2, 2) * 0.9;
    const lp = group(PL, x, y, 0, 0);
    cyl(lp, 0.01, 0.01, 0.14, P.ink, 0, -0.07, 0, { seg: 4, ol: false, cast: false });
    cyl(lp, 0.075, 0.075, 0.04, P.ink, 0, -0.15, 0, { seg: 8, ol: 1.0 });
    add(lp, new THREE.SphereGeometry(0.14, 10, 7), i % 2 === 0 ? redMat : warmMat, 0, -0.32, 0, { sy: 1.35, ol: 1.2 });
    torus(lp, 0.138, 0.008, P.ink, 0, -0.32, 0, { rx: Math.PI / 2, seg: 12, rseg: 4, ol: false, cast: false });
    cyl(lp, 0.075, 0.075, 0.04, P.ink, 0, -0.5, 0, { seg: 8, ol: 1.0 });
    if (i % 2 === 0) { const gl = glow(lp, 0xff9a66, 0.85, 0, -0.32, 0, 0.28); gl.userData.isLanternGlow = true; }
    shrineRefs.sway.paperLanterns.push(lp);
  }
  shrineRefs.heart = { paperLantern: PL };
}

// ---------------- stairs ----------------
function buildStairs(g) {
  const X = SHRINE.sandoX;
  const N = SHRINE.steps, run = SHRINE.stepRun, rise = SHRINE.stepRise;
  const z0 = SHRINE.stairsBottomZ;
  const steps = group(g, 0, 0, 0, 0, 'stairs');
  const st = T(P.stoneLight), std = T(P.stone), stn = T(P.stoneDark);
  for (let i = 0; i < N; i++) {
    const topY = (i + 1) * rise;
    const zc = z0 - i * run - 0.22;
    box(steps, 2.5, topY, 0.42, st, X, topY / 2, zc, { ol: 1.6, recv: true });
    // worn centre dip plate (slightly darker, sunk look) + nosing
    box(steps, 1.55, 0.03, 0.26, std, X, topY + 0.008, zc - 0.02, { ol: false, cast: false });
    box(steps, 2.5, 0.05, 0.07, stn, X, topY - 0.022, zc + 0.18, { ol: false, cast: false });
    // side cheek walls (stepped stone parapet)
    for (const s of [-1, 1]) {
      box(steps, 0.34, topY + 0.16, 0.44, std, X + s * 1.42, (topY + 0.16) / 2, zc, { ol: 1.6 });
      // moss tufts on cheek tops
      if (i > 0 && i % 3 === 0) {
        for (const s of [-1, 1]) {
          add(steps, new THREE.SphereGeometry(1, 7, 5), P.moss, X + s * (1.42 + (i % 2 ? 0.06 : -0.05)), topY + 0.19, zc, { sx: 0.15, sy: 0.05, sz: 0.19, ol: false, cast: false });
        }
      }
    }
  }
  // low stone plinths flanking bottom of stairs (lantern pedestals)
  for (const s of [-1, 1]) {
    box(steps, 0.62, 1.45, 0.62, std, X + s * 2.02, 0.725, -3.05, { ol: 1.6 });
    box(steps, 0.72, 0.12, 0.72, st, X + s * 2.02, 1.45, -3.05, { ol: 1.4 });
  }
}

function buildStairLanterns(g) {
  const X = SHRINE.sandoX;
  // bottom pair in the courtyard
  for (const s of [-1, 1]) stoneLantern(g, X + s * 2.05, 0, -0.62, 0.82, { ry: s * 0.2 });
  // middle pair on stone plinths beside the stairs
  for (const s of [-1, 1]) stoneLantern(g, X + s * 2.02, 1.51, -3.05, 0.8, { ry: s * 0.15 });
  // top pair on the plateau
  for (const s of [-1, 1]) stoneLantern(g, X + s * 2.05, PLATEAU_Y, -5.85, 0.84, { ry: s * 0.2 });
}

// ---------------- chozuya (purification pavilion) ----------------
function buildChozuya(g) {
  const [cx, cy, cz] = SHRINE.chozuya;
  const C = group(g, cx, cy, cz, 0, 'chozuya');
  const st = T(P.stone), stL = T(P.stoneLight), wd = T(P.woodDark);
  // floor slab
  box(C, 2.7, 0.1, 2.2, stL, 0, 0.05, 0, { ol: 1.6 });
  // 4 posts + beams
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(C, 0.14, 2.15, 0.14, wd, sx * 0.98, 1.17, sz * 0.72, { ol: 1.5 });
  }
  box(C, 2.25, 0.16, 0.17, wd, 0, 2.24, 0.72, { ol: 1.5 });
  box(C, 2.25, 0.16, 0.17, wd, 0, 2.24, -0.72, { ol: 1.5 });
  box(C, 0.17, 0.16, 1.62, wd, 0.98, 2.24, 0, { ol: 1.5 });
  box(C, 0.17, 0.16, 1.62, wd, -0.98, 2.24, 0, { ol: 1.5 });
  // roof
  add(C, curvedRoofGeo(3.0, 2.5, 0.86, 0.11, 0.26), tileRoofMat(), 0, 2.34, 0, { ol: 1.7 });
  box(C, 2.7, 0.18, 0.26, P.tileDark, 0, 2.34 + 0.86 + 0.06, 0, { ol: 1.5 });
  for (const s of [-1, 1]) box(C, 0.2, 0.3, 0.4, P.tileDark, s * 1.36, 2.34 + 0.86 + 0.1, 0, { ol: 1.3 });
  // basin
  box(C, 1.56, 0.14, 1.06, st, 0, 0.17, 0, { ol: 1.5 });
  box(C, 1.32, 0.12, 0.84, st, 0, 0.4, 0, { ol: 1.4 });
  box(C, 1.32, 0.5, 0.12, stL, 0, 0.69, 0.36, { ol: 1.5 });
  box(C, 1.32, 0.5, 0.12, stL, 0, 0.69, -0.36, { ol: 1.5 });
  box(C, 0.12, 0.5, 0.84, stL, 0.6, 0.69, 0, { ol: 1.5 });
  box(C, 0.12, 0.5, 0.84, stL, -0.6, 0.69, 0, { ol: 1.5 });
  // rim cap stones
  box(C, 1.42, 0.07, 0.16, stL, 0, 0.97, 0.35, { ol: 1.3 });
  box(C, 1.42, 0.07, 0.16, stL, 0, 0.97, -0.35, { ol: 1.3 });
  box(C, 0.16, 0.07, 0.86, stL, 0.58, 0.97, 0, { ol: 1.3 });
  box(C, 0.16, 0.07, 0.86, stL, -0.58, 0.97, 0, { ol: 1.3 });
  // water surface
  const water = plane(C, 1.04, 0.58, basic(0x8fe0f0), 0, 0.95, 0, { rx: -Math.PI / 2, ol: false });
  water.material = new THREE.MeshBasicMaterial({ color: 0x8fe0f0, transparent: true, opacity: 0.92 });
  shrineRefs.water.basinWater = water;
  // floating flowers and maple leaves on the basin
  const rf = rng(233);
  const cols = [P.crystalPink, P.flowerYellow, P.white, P.flowerOrange, P.crystalPink, P.white];
  for (let i = 0; i < 9; i++) {
    const fx = (rf() - 0.5) * 0.86, fz = (rf() - 0.5) * 0.42;
    add(C, new THREE.SphereGeometry(0.06, 7, 5), cols[i % cols.length], fx, 0.975, fz, { sy: 0.4, sx: 1.1, ol: 0.9, cast: false });
    add(C, new THREE.SphereGeometry(0.05, 6, 4), P.mint, fx + 0.07, 0.965, fz + 0.03, { sy: 0.3, ol: false, cast: false });
  }
  for (let i = 0; i < 5; i++) {
    const fx = (rf() - 0.5) * 0.8, fz = (rf() - 0.5) * 0.4;
    add(C, new THREE.CircleGeometry(0.07, 5), i % 2 ? P.mapleOrange : P.mapleRed, fx, 0.98 + i * 0.001, fz, { rx: -Math.PI / 2, rz: rf() * 3, ol: false, cast: false });
  }
  // bamboo spout
  cyl(C, 0.055, 0.055, 1.15, P.bambooLight, -0.26, 1.42, -0.42, { rx: Math.PI / 2, seg: 10, ol: 1.4 });
  torus(C, 0.058, 0.016, P.bambooDark, -0.26, 1.42, 0.02, { seg: 10, rseg: 5, ol: false });
  torus(C, 0.058, 0.016, P.bambooDark, -0.26, 1.42, -0.55, { seg: 10, rseg: 5, ol: false });
  cyl(C, 0.05, 0.06, 1.0, P.bamboo, -0.26, 0.92, -0.9, { seg: 8, ol: 1.4 });
  // pouring water stream
  const stream = cyl(C, 0.026, 0.034, 0.48, basic(0xd6f2fa), -0.26, 1.15, 0.06, { seg: 8, ol: false, cast: false });
  stream.material = new THREE.MeshBasicMaterial({ color: 0xd6f2fa, transparent: true, opacity: 0.8 });
  shrineRefs.water.stream = stream;
  // ladles resting across front rim
  for (let i = 0; i < 4; i++) {
    const lx = -0.42 + i * 0.28;
    cyl(C, 0.016, 0.016, 0.66, P.woodLight, lx, 1.03, 0.36, { rz: Math.PI / 2, seg: 6, ol: 1.0 });
    cyl(C, 0.058, 0.05, 0.09, P.woodLight, lx + 0.28, 1.03, 0.39, { seg: 8, ol: 1.1 });
  }
  // spill notch: water over front lip, channel across slab, then waterfall off plateau edge
  const spill = box(C, 0.16, 0.32, 0.025, basic(0xbfeaf5), 0.34, 0.82, 0.47, { ol: false, cast: false });
  spill.material = new THREE.MeshBasicMaterial({ color: 0xbfeaf5, transparent: true, opacity: 0.82 });
  box(C, 0.3, 0.1, 1.12, st, 0.34, 0.14, 0.98, { ol: 1.4, cast: false });
  const chan = plane(C, 0.2, 1.1, basic(0xa9e4f5), 0.34, 0.195, 0.98, { rx: -Math.PI / 2, ol: false });
  chan.material = new THREE.MeshBasicMaterial({ color: 0xa9e4f5, transparent: true, opacity: 0.85 });
  shrineRefs.water.spill = spill;
  shrineRefs.water.spillChan = chan;

  // waterfall from plateau edge down the stone wall (world coords)
  const wx = cx + 0.34;
  const WF = group(g, wx, 0, -5.0, 0, 'waterfall');
  box(WF, 0.38, 0.12, 0.34, P.stoneDark, 0, PLATEAU_Y - 0.02, 0.02, { ol: 1.4 });
  const fallMat = new THREE.MeshBasicMaterial({ color: 0xb5e8f6, transparent: true, opacity: 0.78 });
  const fall = box(WF, 0.26, PLATEAU_Y - 0.05, 0.05, fallMat, 0, PLATEAU_Y / 2 - 0.02, 0.1, { ol: false, cast: false, recv: false });
  shrineRefs.water.waterfall = fall;
  // white streaks in the fall
  for (let i = 0; i < 4; i++) {
    box(WF, 0.035, PLATEAU_Y * 0.7, 0.02, basic(0xf2fdff), (i - 1.5) * 0.06, PLATEAU_Y * 0.5, 0.135, { ol: false, cast: false, recv: false });
  }
  // splash foam at the foot + a few blobs
  add(WF, new THREE.SphereGeometry(1, 8, 6), basic(0xeafaff), 0, 0.14, 0.22, { sx: 0.24, sy: 0.15, sz: 0.24, ol: 1.0, cast: false });
  add(WF, new THREE.SphereGeometry(1, 7, 5), basic(0xf4fdff), -0.17, 0.1, 0.3, { sx: 0.13, sy: 0.11, sz: 0.13, ol: 0.9, cast: false });
  add(WF, new THREE.SphereGeometry(1, 7, 5), basic(0xf4fdff), 0.18, 0.09, 0.27, { sx: 0.12, sy: 0.1, sz: 0.12, ol: 0.9, cast: false });
  const rip = torus(WF, 0.32, 0.022, basic(0xf2fdff), 0, 0.035, 0.75, { rx: Math.PI / 2, seg: 20, rseg: 4, ol: false, cast: false });
  rip.material = new THREE.MeshBasicMaterial({ color: 0xf2fdff, transparent: true, opacity: 0.7 });
  shrineRefs.water.ripple = rip;
}

// ---------------- honden (main hall) ----------------
function buildHonden(g) {
  const [hx, hy, hz] = SHRINE.honden;
  const H = group(g, hx, hy, hz, 0, 'honden');
  const V = T(P.vermilion), VD = T(P.vermilionDeep), W = T(P.woodDark), PL = T(P.plaster), ST = T(P.stoneLight), STD = T(P.stone);
  const WL = 2.3;       // wall height above plinth
  const base = 0.5;     // plinth top
  // plinth + steps
  box(H, 4.7, 0.5, 3.7, STD, 0, 0.25, 0, { ol: 1.7 });
  box(H, 4.3, 0.08, 3.3, ST, 0, 0.52, 0, { ol: 1.3 });
  box(H, 2.7, 0.17, 0.4, ST, 0, 0.085, 2.02, { ol: 1.5 });
  box(H, 2.7, 0.34, 0.36, ST, 0, 0.17, 1.68, { ol: 1.5 });
  // posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) box(H, 0.17, WL, 0.17, V, sx * 1.7, base + WL / 2, sz * 1.25, { ol: 1.6 });
  }
  for (const sx of [-1, 1]) {
    box(H, 0.15, WL, 0.15, V, sx * 0.6, base + WL / 2, 1.25, { ol: 1.5 });
    box(H, 0.15, WL, 0.15, V, sx * 0.6, base + WL / 2, -1.25, { ol: 1.5 });
  }
  // sill + head beams (front)
  box(H, 3.62, 0.14, 0.18, VD, 0, base + 0.09, 1.25, { ol: 1.5 });
  box(H, 3.62, 0.16, 0.18, V, 0, base + WL - 0.09, 1.25, { ol: 1.5 });
  box(H, 3.62, 0.14, 0.18, VD, 0, base + 0.09, -1.25, { ol: 1.5 });
  box(H, 3.62, 0.16, 0.18, V, 0, base + WL - 0.09, -1.25, { ol: 1.5 });
  // walls: back + sides + lower wainscot
  box(H, 3.3, WL - 0.3, 0.09, PL, 0, base + WL / 2, -1.2, { ol: false });
  box(H, 3.3, 0.55, 0.07, VD, 0, base + 0.3, -1.14, { ol: 1.2 });
  for (const s of [-1, 1]) {
    box(H, 0.09, WL - 0.3, 2.4, PL, s * 1.7, base + WL / 2, 0, { ol: false });
    box(H, 0.07, 0.55, 2.4, VD, s * 1.64, base + 0.3, 0, { ol: 1.2 });
  }
  // interior floor + altar
  box(H, 3.3, 0.1, 2.35, P.wood, 0, base + 0.06, 0, { ol: false });
  box(H, 2.0, 0.46, 0.56, W, 0, base + 0.33, -0.88, { ol: 1.4 });
  box(H, 1.5, 0.22, 0.4, VD, 0, base + 0.67, -0.9, { ol: 1.3 });
  // sacred mirror
  cyl(H, 0.25, 0.25, 0.04, basic(0xffe08a), 0, 1.42, -0.92, { rx: Math.PI / 2, seg: 20, ol: false });
  torus(H, 0.26, 0.03, P.gold, 0, 1.42, -0.91, { seg: 20, rseg: 6, ol: 1.2 });
  // gohei (white wands)
  for (const s of [-1, 1]) {
    cyl(H, 0.02, 0.022, 0.72, P.woodLight, s * 0.56, base + 0.86 + 0.36, -0.74, { seg: 6, ol: 1.0 });
    shidePaper(H, s * 0.56, base + 0.86 + 0.62, -0.72, 0.13, 0.34, s * 0.3);
    box(H, 0.1, 0.3, 0.018, P.white, s * 0.56 + 0.09, base + 0.86 + 0.44, -0.72, { rz: -0.25, ol: false, cast: false });
  }
  // offerings: sake bottles, oranges, rice bowl
  for (const s of [-1, 1]) {
    cyl(H, 0.055, 0.07, 0.28, P.white, -0.35 + s * 0.14, base + 0.92, -0.76, { seg: 8, ol: 1.1 });
    cyl(H, 0.03, 0.03, 0.08, P.clothBlue, -0.35 + s * 0.14, base + 1.09, -0.76, { seg: 8, ol: 1.0 });
  }
  sph(H, 0.075, P.persimmon, 0.42, base + 0.83, -0.74, { seg: 8, ol: 1.1 });
  sph(H, 0.075, P.persimmon, 0.58, base + 0.83, -0.74, { seg: 8, ol: 1.1 });
  cyl(H, 0.09, 0.06, 0.08, P.white, 0.9, base + 0.83, -0.74, { seg: 10, ol: 1.1 });
  // soft warm interior glow
  glow(H, 0xffe2b0, 1.5, 0, 1.35, -0.5, 0.32);

  // closed lattice bays (left / right)
  const paperMat = T(0xffffff, { map: tex.paper });
  for (const s of [-1, 1]) {
    const bx = s * 1.15;
    box(H, 1.0, 2.02, 0.06, W, bx, base + 1.1, 1.22, { ol: 1.4 });
    box(H, 0.86, 1.86, 0.03, paperMat, bx, base + 1.1, 1.255, { ol: false, cast: false });
    for (let k = 0; k < 5; k++) box(H, 0.035, 1.86, 0.035, W, bx - 0.36 + k * 0.18, base + 1.1, 1.275, { ol: false, cast: false });
    for (let k = 0; k < 3; k++) box(H, 0.92, 0.035, 0.035, W, bx, base + 0.55 + k * 0.55, 1.275, { ol: false, cast: false });
  }
  // centre bay: half-open leaves
  const leafG = (hx2, dir) => {
    const grp = group(H, hx2, base + 1.1, 1.25, dir * -1.02 * -1);
    grp.rotation.y = dir * -1.02;
    const off = dir * 0.27;
    box(grp, 0.54, 1.98, 0.05, W, off, 0, 0, { ol: 1.4 });
    box(grp, 0.44, 1.86, 0.03, paperMat, off, 0, 0.012, { ol: false, cast: false });
    for (let k = 0; k < 3; k++) box(grp, 0.03, 1.86, 0.03, W, off - 0.14 + k * 0.14, 0, 0.035, { ol: false, cast: false });
    for (let k = 0; k < 3; k++) box(grp, 0.46, 0.03, 0.03, W, off, -0.6 + k * 0.6, 0.035, { ol: false, cast: false });
  };
  leafG(-0.6, -1); leafG(0.6, 1);

  // roof
  const roofY = base + WL + 0.02; // 2.82
  const rise = 1.32;
  add(H, curvedRoofGeo(5.5, 4.7, rise, 0.13, 0.36, 10), tileRoofMat(), 0, roofY, 0, { ol: 1.8 });
  // ridge + katsuogi + chigi
  box(H, 5.0, 0.26, 0.38, P.tileDark, 0, roofY + rise + 0.08, 0, { ol: 1.6 });
  for (let k = -2; k <= 2; k++) {
    const kx = k * 0.95;
    cyl(H, 0.1, 0.1, 0.86, P.woodDark, kx, roofY + rise + 0.3, 0, { rx: Math.PI / 2, seg: 10, ol: 1.4 });
    cyl(H, 0.065, 0.065, 0.05, P.gold, kx, roofY + rise + 0.3, 0.45, { rx: Math.PI / 2, seg: 8, ol: 1.1 });
    cyl(H, 0.065, 0.065, 0.05, P.gold, kx, roofY + rise + 0.3, -0.45, { rx: Math.PI / 2, seg: 8, ol: 1.1 });
  }
  for (const s of [-1, 1]) {
    const px = s * 2.42;
    box(H, 0.08, 1.55, 0.16, W, px, roofY + rise + 0.42, 0.24, { rx: 0.5, ol: 1.5 });
    box(H, 0.08, 1.55, 0.16, W, px, roofY + rise + 0.42, -0.24, { rx: -0.5, ol: 1.5 });
    // gable plaster triangles
    const shp = new THREE.Shape();
    shp.moveTo(-1.2, 0); shp.lineTo(1.2, 0); shp.lineTo(0, 1.08); shp.closePath();
    const gg = new THREE.ShapeGeometry(shp);
    gg.rotateY(s * Math.PI / 2);
    add(H, gg, T(P.plaster, { side: THREE.DoubleSide }), s * 1.62, roofY, 0, { ol: false, cast: false });
    // small gable ornament
    box(H, 0.05, 0.5, 0.06, P.gold, s * 1.68, roofY + 0.5, 0, { ol: 1.0 });
  }
  // front shimenawa + shide + bell + bell rope
  const ropePts = [
    new THREE.Vector3(-1.48, 2.56, 1.44), new THREE.Vector3(-0.78, 2.16, 1.52),
    new THREE.Vector3(0, 2.02, 1.55), new THREE.Vector3(0.78, 2.16, 1.52), new THREE.Vector3(1.48, 2.56, 1.44),
  ];
  add(H, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 20, 0.105, 8, false), P.straw, 0, 0, 0, { ol: 1.5 });
  for (const x of [-1.0, -0.5, 0.5, 1.0]) {
    const y = 2.24 + Math.abs(x) * 0.3;
    const s = shidePaper(H, x, y - 0.06, 1.62, 0.15, 0.42);
    shrineRefs.sway.hondenShide.push(s);
  }
  // straw tassels
  for (const x of [-1.25, -0.25, 0.25, 1.25]) {
    const y = 2.3 + Math.abs(x) * 0.24;
    cone(H, 0.05, 0.26, P.straw, x, y - 0.2, 1.56, { seg: 6, ol: 1.1 });
  }
  // bell
  box(H, 0.05, 0.14, 0.05, P.straw, 0, 1.9, 1.56, { ol: 1.0 });
  sph(H, 0.19, P.gold, 0, 1.7, 1.58, { seg: 14, ol: 1.5 });
  torus(H, 0.185, 0.022, P.brass, 0, 1.68, 1.58, { rx: Math.PI / 2, seg: 16, rseg: 5, ol: false });
  box(H, 0.02, 0.06, 0.03, P.ink, 0, 1.56, 1.74, { ol: false });
  // bell rope (sways)
  const bellGrp = group(H, 0, 1.53, 1.6, 0, 'bellRope');
  cyl(bellGrp, 0.04, 0.04, 0.82, P.clothRed, 0, -0.41, 0, { seg: 8, ol: 1.3 });
  for (const [yy, col] of [[-0.14, P.clothPurple], [-0.38, P.clothYellow], [-0.62, P.white]]) {
    cyl(bellGrp, 0.043, 0.043, 0.1, col, 0, yy, 0, { seg: 8, ol: 1.1 });
  }
  add(bellGrp, new THREE.SphereGeometry(0.05, 8, 6), P.clothRed, 0, -0.84, 0, { sy: 1.3, ol: 1.1 });
  shrineRefs.sway.bell = bellGrp;
  // saisen box
  box(H, 1.18, 0.5, 0.52, W, 0, base + 0.25, 1.52, { ol: 1.6 });
  for (let k = 0; k < 6; k++) box(H, 1.04, 0.05, 0.05, P.woodLight, 0, base + 0.52, 1.3 + k * 0.085, { ol: 1.0 });
  box(H, 1.22, 0.06, 0.56, P.woodMid, 0, base + 0.5, 1.52, { ol: 1.3 });
  for (let k = 0; k < 5; k++) box(H, 0.05, 0.06, 0.5, P.woodLight, -0.44 + k * 0.22, base + 0.52, 1.52, { ol: 1.0 });
}

// ---------------- komainu ----------------
function komainu(x, y, z, ry) {
  const g = group(sharedG, x, y, z, ry);
  g.scale.setScalar(0.86);
  const st = T(P.stone), stL = T(P.stoneLight), stD = T(P.stoneDark);
  box(g, 0.74, 0.72, 0.74, st, 0, 0.36, 0, { ol: 1.6 });
  box(g, 0.84, 0.1, 0.84, stL, 0, 0.77, 0, { ol: 1.4 });
  // haunches + chest
  add(g, new THREE.SphereGeometry(1, 10, 8), stL, 0, 1.08, -0.08, { sx: 0.34, sy: 0.4, sz: 0.4, ol: 1.6 });
  add(g, new THREE.SphereGeometry(1, 10, 8), stL, 0, 1.32, 0.14, { sx: 0.3, sy: 0.42, sz: 0.28, ol: 1.6 });
  // front legs + paws
  for (const s of [-1, 1]) {
    cyl(g, 0.085, 0.095, 0.55, stL, s * 0.17, 1.06, 0.3, { seg: 8, ol: 1.4 });
    sph(g, 0.1, stL, s * 0.17, 0.83, 0.4, { seg: 8, ol: 1.3 });
  }
  // mane + head
  add(g, new THREE.SphereGeometry(1, 10, 8), st, 0, 1.68, 0.04, { sx: 0.31, sy: 0.31, sz: 0.28, ol: 1.6 });
  sph(g, 0.265, stL, 0, 1.75, 0.18, { seg: 10, ol: 1.6 });
  add(g, new THREE.SphereGeometry(1, 8, 6), stL, 0, 1.67, 0.42, { sx: 0.14, sy: 0.11, sz: 0.12, ol: 1.4 });
  // ears
  for (const s of [-1, 1]) cone(g, 0.075, 0.17, stL, s * 0.18, 1.98, 0.12, { seg: 6, rz: -s * 0.25, ol: 1.3 });
  // eyes
  for (const s of [-1, 1]) sph(g, 0.035, P.ink, s * 0.1, 1.79, 0.41, { seg: 6, ol: false });
  // tail
  add(g, new THREE.SphereGeometry(1, 8, 6), st, 0, 1.3, -0.38, { sx: 0.22, sy: 0.32, sz: 0.2, ol: 1.4 });
  // red bib collar (small)
  torus(g, 0.2, 0.03, P.clothRed, 0, 1.52, 0.2, { rx: 1.1, seg: 12, rseg: 5, ol: 1.0 });
  return g;
}
let sharedG = null;
function buildKomainu(g) {
  sharedG = g;
  komainu(8.45, PLATEAU_Y, -8.55, 0.16);
  komainu(11.55, PLATEAU_Y, -8.55, -0.16);
  sharedG = null;
}

// ---------------- ema rack ----------------
function buildEmaRack(g) {
  const [x, y, z] = SHRINE.ema;
  const E = group(g, x, y, z, -0.42, 'emaRack');
  const W = T(P.woodDark), WL = T(P.woodLight);
  for (const s of [-1, 1]) box(E, 0.13, 2.2, 0.13, W, s * 1.12, 1.1, 0, { ol: 1.5 });
  // small gable roof
  for (const s of [-1, 1]) box(E, 2.8, 0.06, 0.62, P.tile, 0, 2.24 + 0.1, s * 0.26, { rx: s * 0.48, ol: 1.4 });
  box(E, 2.86, 0.1, 0.14, P.tileDark, 0, 2.44, 0, { ol: 1.3 });
  for (let k = 0; k < 3; k++) box(E, 2.34, 0.06, 0.07, WL, 0, 1.18 + k * 0.3, 0.04, { ol: 1.1 });
  // ema boards (pentagon)
  const shp = new THREE.Shape();
  shp.moveTo(-0.16, -0.12); shp.lineTo(0.16, -0.12); shp.lineTo(0.16, 0.06); shp.lineTo(0, 0.18); shp.lineTo(-0.16, 0.06); shp.closePath();
  const emaGeo = new THREE.ExtrudeGeometry(shp, { depth: 0.024, bevelEnabled: false });
  emaGeo.translate(0, 0, -0.012);
  {
    const uvA = emaGeo.attributes.uv, pa = emaGeo.attributes.position;
    for (let i = 0; i < uvA.count; i++) uvA.setXY(i, (pa.getX(i) + 0.16) / 0.32, (pa.getY(i) + 0.12) / 0.30);
    uvA.needsUpdate = true;
    emaGeo.scale(0.86, 0.86, 1);
  }
  const emaTex = canvasTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#e8c48e'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,80,40,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(2, 2, w - 4, h - 4);
    // little star + torii doodle
    ctx.fillStyle = '#d8432a';
    ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2; const r = k % 2 ? 6 : 14; ctx.lineTo(20 + Math.cos(a) * r, 24 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(36, 22); ctx.lineTo(56, 22); ctx.moveTo(40, 30); ctx.lineTo(52, 30); ctx.moveTo(42, 22); ctx.lineTo(42, 40); ctx.moveTo(50, 22); ctx.lineTo(50, 40); ctx.stroke();
    ctx.fillStyle = 'rgba(60,40,30,0.6)';
    for (let k = 0; k < 3; k++) ctx.fillRect(10, 42 + k * 5, 44, 2.5);
  });
  const emaMat = T(0xffffff, { map: emaTex });
  const emaMat2 = T(0xe3bd85);
  const r = rng(311);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 6; k++) {
      const bx = -0.95 + k * 0.38 + (r() - 0.5) * 0.05;
      const by = 1.03 + row * 0.3 - 0.11;
      const b = add(E, emaGeo, (row + k) % 3 === 0 ? emaMat2 : emaMat, bx, by, 0.1 + (k % 2) * 0.03, { rx: (r() - 0.5) * 0.15, ry: (r() - 0.5) * 0.2, rz: (r() - 0.5) * 0.12, ol: 1.2, cast: false });
      box(b, 0.018, 0.1, 0.018, P.ink, 0, 0.17, 0, { ol: false, cast: false });
      shrineRefs.sway.emaBoards.push(b);
    }
  }
}

// ---------------- omikuji line ----------------
function buildOmikuji(g) {
  const [x, y, z] = SHRINE.omikuji;
  const O = group(g, x, y, z, 0.38, 'omikuji');
  const W = T(P.woodDark);
  for (const s of [-1, 1]) box(O, 0.1, 1.95, 0.1, W, s * 1.18, 0.975, 0, { ol: 1.5 });
  box(O, 2.42, 0.09, 0.12, W, 0, 1.93, 0, { ol: 1.4 });
  const items = [];
  const r = rng(419);
  for (let k = 0; k < 5; k++) {
    const sy = 1.2 + k * 0.16;
    cyl(O, 0.012, 0.012, 2.2, P.straw, 0, sy, 0, { rz: Math.PI / 2, seg: 5, ol: false, cast: false });
    const n = 7 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const px = -1.0 + (i + r() * 0.6) * (2.0 / n);
      items.push({ p: [px, sy - 0.1 - r() * 0.04, 0], r: [0, (r() - 0.5) * 0.5, (r() - 0.5) * 0.25], s: [1, 1, 1] });
    }
  }
  instanced(O, new THREE.BoxGeometry(0.055, 0.17, 0.016), P.white, items, { ol: 1.0, cast: false });
  // knot hints (tiny straw ticks)
}

// ---------------- sake barrels ----------------
function buildSakeBarrels(g) {
  const [x, y, z] = SHRINE.barrels;
  const B = group(g, x, y, z, 0.3, 'sakeBarrels');
  box(B, 2.3, 0.26, 1.0, P.woodDark, 0, 0.13, 0, { ol: 1.6 });
  const cols = [P.clothRed, P.clothBlue, P.clothYellow, P.vermilion, P.clothPurple, P.clothBlue];
  const rows = [[-0.8, 0, 0.8], [-0.4, 0.4], [0]];
  let idx = 0;
  rows.forEach((xs, ri) => {
    xs.forEach((bx) => {
      const by = 0.26 + 0.4 + ri * 0.7;
      cyl(B, 0.4, 0.4, 0.62, 0xeadfc6, bx, by, 0, { rx: Math.PI / 2, seg: 16, ol: 1.6 });
      for (const dz of [-0.24, 0.24]) torus(B, 0.402, 0.03, P.straw, bx, by, dz, { seg: 16, rseg: 5, ol: 1.0 });
      // round label
      cyl(B, 0.315, 0.315, 0.03, cols[idx % cols.length], bx, by, 0.325, { rx: Math.PI / 2, seg: 16, ol: 1.2 });
      cyl(B, 0.2, 0.2, 0.03, P.white, bx, by, 0.34, { rx: Math.PI / 2, seg: 14, ol: 1.0 });
      ctxMark(B, bx, by, 0.36, idx);
      idx++;
    });
  });
}
function ctxMark(B, bx, by, bz, idx) {
  // tiny dark 'kanji-like' bars on the label
  box(B, 0.16, 0.035, 0.015, P.ink, bx, by + 0.05, bz, { ol: false, cast: false });
  box(B, 0.035, 0.17, 0.015, P.ink, bx, by - 0.01, bz, { ol: false, cast: false });
  box(B, 0.12, 0.03, 0.015, P.ink, bx + (idx % 2 ? 0.02 : -0.02), by - 0.06, bz, { ol: false, cast: false });
}

// ---------------- inari shrine ----------------
function miniTorii(parent, x, y, z, ry, sc = 1) {
  const g = group(parent, x, y, z, ry);
  g.scale.setScalar(sc);
  const V = T(P.vermilion), BLK = T(0x2b2529);
  for (const s of [-1, 1]) {
    cyl(g, 0.036, 0.042, 0.98, V, s * 0.23, 0.49, 0, { seg: 8, ol: 1.3 });
    cyl(g, 0.06, 0.065, 0.14, BLK, s * 0.23, 0.07, 0, { seg: 8, ol: 1.3 });
  }
  box(g, 0.68, 0.08, 0.11, V, 0, 0.98, 0, { ol: 1.4 });
  box(g, 0.6, 0.05, 0.08, V, 0, 0.83, 0, { ol: 1.3 });
  box(g, 0.72, 0.06, 0.14, BLK, 0, 1.04, 0, { ol: 1.3 });
  return g;
}

function foxStatue(parent, x, y, z, ry, sc = 1, bib = true) {
  const g = group(parent, x, y, z, ry);
  g.scale.setScalar(sc);
  const wh = T(0xf2ede0), whS = T(P.stoneLight);
  // body sitting
  add(g, new THREE.SphereGeometry(1, 9, 7), wh, 0, 0.27, -0.03, { sx: 0.16, sy: 0.26, sz: 0.17, ol: 1.4 });
  // head
  add(g, new THREE.SphereGeometry(1, 9, 7), wh, 0, 0.56, 0.06, { sx: 0.13, sy: 0.12, sz: 0.13, ol: 1.4 });
  // snout + ears
  add(g, new THREE.ConeGeometry(0.07, 0.2, 6), wh, 0, 0.53, 0.2, { rx: Math.PI / 2 - 0.25, ol: 1.2 });
  for (const s of [-1, 1]) cone(g, 0.05, 0.16, wh, s * 0.075, 0.72, 0.04, { seg: 5, rz: -s * 0.18, ol: 1.2 });
  // tail
  add(g, new THREE.SphereGeometry(1, 8, 6), wh, 0.02, 0.46, -0.2, { sx: 0.1, sy: 0.24, sz: 0.1, rx: 0.35, ol: 1.3 });
  // bib
  if (bib) {
    box(g, 0.19, 0.14, 0.03, P.clothRed, 0, 0.43, 0.155, { ol: 1.1 });
    box(g, 0.12, 0.06, 0.03, P.clothRed, 0, 0.36, 0.14, { ol: false });
  }
  // eyes
  for (const s of [-1, 1]) sph(g, 0.02, P.ink, s * 0.055, 0.59, 0.165, { seg: 5, ol: false });
  return g;
}

function buildInari(g) {
  const [ix, iy, iz] = SHRINE.inari;
  const I = group(g, ix, iy, iz, -0.3, 'inari');
  // stone base + hokora
  box(I, 1.5, 0.36, 1.25, P.stone, 0, 0.18, 0, { ol: 1.6 });
  box(I, 1.15, 0.18, 0.95, P.stoneLight, 0, 0.45, 0, { ol: 1.5 });
  box(I, 0.7, 0.14, 0.34, P.stoneLight, 0, 0.08, 0.78, { ol: 1.4 });
  // body
  const V = T(P.vermilion), W = T(P.woodDark), PL = T(P.plaster);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(I, 0.09, 0.78, 0.09, V, sx * 0.36, 0.94, sz * 0.28, { ol: 1.4 });
  box(I, 0.66, 0.66, 0.05, PL, 0, 0.94, -0.28, { ol: false });
  for (const s of [-1, 1]) box(I, 0.05, 0.66, 0.56, PL, s * 0.36, 0.94, 0, { ol: false });
  box(I, 0.62, 0.1, 0.1, V, 0, 1.34, 0.28, { ol: 1.3 });
  box(I, 0.62, 0.1, 0.1, V, 0, 0.56, 0.28, { ol: 1.3 });
  // open front: dark interior + gold mirror
  plane(I, 0.54, 0.6, T(0x3a2b26), 0, 0.95, 0.02, {});
  sph(I, 0.1, P.gold, 0, 1.0, 0.08, { seg: 8, sz: 0.3, ol: 1.1 });
  // lattice half door
  for (let k = 0; k < 4; k++) box(I, 0.025, 0.6, 0.025, W, -0.17 + k * 0.045, 0.95, 0.26, { ol: false, cast: false });
  // roof
  add(I, curvedRoofGeo(1.45, 1.2, 0.46, 0.09, 0.14, 6), tileRoofMat(), 0, 1.38, 0, { ol: 1.6 });
  box(I, 1.25, 0.12, 0.2, P.tileDark, 0, 1.88, 0, { ol: 1.4 });
  for (const s of [-1, 1]) {
    box(I, 0.05, 0.5, 0.1, W, s * 0.6, 1.98, 0.1, { rx: 0.45, ol: 1.3 });
    box(I, 0.05, 0.5, 0.1, W, s * 0.6, 1.98, -0.1, { rx: -0.45, ol: 1.3 });
  }
  // pair of fox statues with red bibs
  foxStatue(I, -0.56, 0.36, 0.78, 0.25, 0.72, true);
  foxStatue(I, 0.56, 0.36, 0.78, -0.25, 0.72, true);
  // white fox figurines on the step
  for (let k = 0; k < 5; k++) {
    const fx = -0.26 + k * 0.13;
    add(I, new THREE.SphereGeometry(1, 6, 5), 0xfaf5ea, fx, 0.24, 0.76, { sx: 0.04, sy: 0.065, sz: 0.045, ol: 0.9, cast: false });
    add(I, new THREE.SphereGeometry(1, 6, 5), 0xfaf5ea, fx, 0.3, 0.78, { sx: 0.032, sy: 0.03, sz: 0.034, ol: false, cast: false });
  }
  // cups and offerings
  for (let k = 0; k < 3; k++) {
    cyl(I, 0.035, 0.028, 0.045, P.white, -0.42 + k * 0.09, 0.175, 0.86, { seg: 8, ol: 1.0 });
  }
  sph(I, 0.055, P.persimmon, 0.42, 0.19, 0.86, { seg: 7, ol: 1.0 });
  sph(I, 0.055, P.persimmon, 0.54, 0.19, 0.84, { seg: 7, ol: 1.0 });

  // row of small torii + red flags along the path
  const a = new THREE.Vector2(12.35, -10.45), b = new THREE.Vector2(13.25, -12.15);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const ry = Math.atan2(dir.x, dir.y);
  const r = rng(523);
  for (let k = 0; k < 6; k++) {
    const kk = k / 5;
    miniTorii(g, a.x + dir.x * kk, PLATEAU_Y, a.y + dir.y * kk, ry, 1.0);
    // flags flanking each torii
    for (const s of [-1, 1]) {
      const nx = dir.y / len, nz = -dir.x / len;
      const fx = a.x + dir.x * kk + nx * s * 0.52, fz = a.y + dir.y * kk + nz * s * 0.52;
      const F = group(g, fx, PLATEAU_Y, fz, ry);
      cyl(F, 0.015, 0.02, 1.05, P.woodDark, 0, 0.52, 0, { seg: 5, ol: 1.0 });
      const flag = box(F, 0.04, 0.2, 0.3, basic(0xe4553c), 0, 0.9, 0.16, { ol: 1.0, cast: false });
      shrineRefs.sway.inariFlags.push(F);
    }
  }
  // stone path slabs under torii
  for (let k = 0; k < 6; k++) {
    const kk = (k + 0.5) / 6;
    cyl(g, 0.34, 0.34, 0.05, P.stoneLight, a.x + dir.x * kk, PLATEAU_Y + 0.026, a.y + dir.y * kk, { seg: 9, ol: 1.2, cast: false });
  }
}

// ---------------- sacred ginkgo site ----------------
function buildGinkgoSite(g) {
  const [gx, gy, gz] = SHRINE.ginkgo;
  ginkgo(g, gx, gy, gz);
  // stone hokora at the roots, facing the courtyard (+z)
  const h = group(g, gx + 2.35, gy, gz + 0.85, 0.12, 'stoneHokora');
  box(h, 0.86, 0.22, 0.66, P.stone, 0, 0.11, 0, { ol: 1.5 });
  box(h, 0.54, 0.46, 0.4, P.stoneLight, 0, 0.45, 0, { ol: 1.5 });
  plane(h, 0.3, 0.3, T(0x3a3430), 0, 0.47, 0.205, {});
  sph(h, 0.06, P.gold, 0, 0.46, 0.22, { seg: 7, sz: 0.3, ol: 1.0 });
  for (const s of [-1, 1]) box(h, 0.74, 0.07, 0.36, P.stoneDark, 0, 0.78, s * 0.13, { rx: s * 0.62, ol: 1.4 });
  box(h, 0.8, 0.09, 0.12, P.stoneDark, 0, 0.9, 0, { ol: 1.3 });
  sph(h, 0.06, P.stoneLight, 0, 0.98, 0, { seg: 7, ol: 1.1 });
  // small offerings
  cyl(h, 0.04, 0.032, 0.05, P.white, -0.2, 0.245, 0.24, { seg: 8, ol: 1.0 });
  cyl(h, 0.04, 0.032, 0.05, P.white, 0.2, 0.245, 0.24, { seg: 8, ol: 1.0 });

  // golden leaf carpet under the tree (instanced fallen ginkgo leaves)
  const r = rng(661);
  const items = [];
  for (let i = 0; i < 210; i++) {
    const a = r() * Math.PI * 2, rad = Math.pow(r(), 0.7) * 3.4;
    const px = gx + Math.cos(a) * rad, pz = gz + Math.sin(a) * rad + 0.3;
    if (px < -4.85 || pz < -14.6) continue;
    items.push({ p: [px, PLATEAU_Y + 0.016 + r() * 0.004, pz], r: [0, r() * 6.28, 0], s: 0.55 + r() * 0.5 });
  }
  // scatter some further out toward the front edge
  for (let i = 0; i < 50; i++) {
    items.push({ p: [gx + 0.5 + r() * 5.2, PLATEAU_Y + 0.016, -5.6 - r() * 1.7], r: [0, r() * 6.28, 0], s: 0.5 + r() * 0.45 });
  }
  instanced(g, leafGinkgoGeo, P.ginkgo, items, { ol: false, cast: false });
  const items2 = [];
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, rad = Math.pow(r(), 0.7) * 2.9;
    const px = gx + Math.cos(a) * rad, pz = gz + Math.sin(a) * rad + 0.3;
    if (px < -4.8 || pz < -14.6) continue;
    items2.push({ p: [px, PLATEAU_Y + 0.02, pz], r: [0, r() * 6.28, 0], s: 0.5 + r() * 0.45 });
  }
  instanced(g, leafGinkgoGeo, P.ginkgoLight, items2, { ol: false, cast: false });

  // moss mounds + small bushes around roots
  mossMound(g, gx + 1.2, PLATEAU_Y, gz + 1.0, 0.9, P.mossDark);
  mossMound(g, gx - 0.9, PLATEAU_Y, gz - 1.6, 1.0, P.mossDark);
  bush(g, gx - 0.4, PLATEAU_Y, gz + 1.3, 0.42, P.mossDark, P.moss, null, 5);
}

// ---------------- backdrop: cedars, paving, stepping stones, small decor ----------------
function buildBackdrop(g) {
  const Y = PLATEAU_Y;
  // plateau paving along the sando and before the honden
  const pavMat = new THREE.MeshToonMaterial({ map: pavingTex(9, 9), gradientMap: T(P.stone).gradientMap });
  plane(g, 2.6, 4.35, pavMat, SHRINE.sandoX, Y + 0.018, -7.15, { rx: -Math.PI / 2 });
  plane(g, 4.4, 1.05, pavMat, SHRINE.sandoX, Y + 0.02, -9.15, { rx: -Math.PI / 2 });
  // kerbs on plateau path
  const kerb = [];
  const rk = rng(727);
  for (let i = 0; i < 12; i++) {
    for (const s of [-1, 1]) kerb.push({ p: [SHRINE.sandoX + s * 1.36 + (rk() - 0.5) * 0.04, Y + 0.045, -5.25 - i * 0.36], r: [0, (rk() - 0.5) * 0.2, 0], s: [0.15, 0.09, 0.32] });
  }
  instanced(g, new THREE.BoxGeometry(1, 1, 1), P.stone, kerb, { ol: 1.2, cast: false });

  // stepping stones from sando to chozuya
  for (const [sx, sz, sr] of [[8.15, -6.82, 0.34], [7.35, -6.74, 0.3], [6.55, -6.7, 0.34], [5.75, -6.76, 0.3], [4.95, -6.68, 0.34], [4.2, -6.72, 0.3]]) {
    cyl(g, sr, sr * 1.08, 0.06, P.stoneLight, sx, Y + 0.03, sz, { seg: 10, ol: 1.3, ry: sx });
    mossMound(g, sx + 0.25, Y, sz + 0.14, 0.26, P.mossDark);
  }

  // cedars along the back edge (taller than roof, lower than ginkgo canopy)
  const cedars = [
    [4.3, -14.25, 6.2, 1], [6.2, -14.4, 6.8, 2], [8.4, -14.3, 7.0, 3], [10.6, -14.4, 6.6, 4],
    [12.7, -14.3, 7.1, 5], [14.3, -14.2, 6.3, 6], [1.4, -14.1, 5.9, 7], [-1.6, -14.25, 6.5, 8],
  ];
  cedars.forEach(([x, z, h, seed]) => cedar(g, x, Y, z, h, seed));

  // plateau moss patches and tufts near edges
  mossMound(g, 5.0, Y, -9.4, 1.0, P.mossDark);
  mossMound(g, 4.6, Y, -13.2, 1.1, P.mossDark);
  mossMound(g, 12.4, Y, -6.0, 0.7, P.moss);
  bush(g, 5.1, Y, -12.9, 0.55, P.mossDark, P.moss, P.flowerRed, 8);
  bush(g, 13.9, Y, -7.2, 0.5, P.mossDark, P.moss, null, 9);
  // small stone lanterns on plateau near corners
  stoneLantern(g, 5.1, Y, -6.1, 0.62, { ry: 0.3 });
  stoneLantern(g, 13.9, Y, -11.0, 0.6, { ry: -0.4 });
  // spider lilies near stair top & ginkgo
  spiderLilyCluster(g, 8.05, Y, -5.55, 8, 31, 1.0);
  spiderLilyCluster(g, 12.05, Y, -5.6, 8, 37, 1.0);
}
