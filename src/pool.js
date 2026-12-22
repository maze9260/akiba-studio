import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, torus, group, outline, instanced, canvasTex, basic, glow, rng } from './core.js';
import { tex } from './textures.js';
import { stoneLantern } from './shrine.js';
import { mossMound, pampas, leafMapleGeo, bush } from './plants.js';

export const POOL = {
  cx: 0.2, cz: 11.2, R: 5.0,
  cutZ: 15.0,
  crustH: 0.17, waterY: 0.585, rimY: 0.62,
  slicePos: [-4.55, 0.02, 13.55],
};

export const poolRefs = {
  water: null, waterMat: null, jellyFloor: null,
  limes: [], koi: [], leaves: [], stars: [], mint: [], berries: [],
  turtle: null, dragonfly: null, slice: null, sheen: null, ripples: [],
};

function pondShape(R, cutLocalY) {
  const a0 = Math.asin(cutLocalY / R);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, R, a0, Math.PI - a0, true);
  shape.closePath();
  return { shape, a0, arcLen: Math.PI * 2 - (Math.PI - 2 * a0) };
}

function flatShapeGeo(shape) {
  const g = new THREE.ShapeGeometry(shape, 24);
  g.rotateX(Math.PI / 2);
  return g;
}

let limeFaceTex = null;
function getLimeTex() {
  if (!limeFaceTex) {
    limeFaceTex = canvasTex(128, 128, (ctx, w, h) => {
      const c = w / 2;
      ctx.fillStyle = '#7fa52d'; ctx.beginPath(); ctx.arc(c, c, 63, 0, 7); ctx.fill();
      ctx.fillStyle = '#f2f7c8'; ctx.beginPath(); ctx.arc(c, c, 56, 0, 7); ctx.fill();
      ctx.fillStyle = '#e3f09a'; ctx.beginPath(); ctx.arc(c, c, 50, 0, 7); ctx.fill();
      ctx.strokeStyle = '#f8fce0'; ctx.lineWidth = 5;
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2 + 0.2;
        ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * 6, c + Math.sin(a) * 6); ctx.lineTo(c + Math.cos(a) * 50, c + Math.sin(a) * 50); ctx.stroke();
      }
      ctx.fillStyle = '#f6fadc'; ctx.beginPath(); ctx.arc(c, c, 7, 0, 7); ctx.fill();
    });
  }
  return limeFaceTex;
}

function sectionTex() {
  return canvasTex(2048, 196, (ctx, w, h) => {
    const r = rng(151);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#b4ecf8'); g.addColorStop(0.2, '#6fd0ec'); g.addColorStop(0.74, '#45aed9'); g.addColorStop(1, '#3895c1');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(238,253,255,0.8)'; ctx.fillRect(0, 0, w, 7);
    ctx.fillStyle = 'rgba(190,244,252,0.4)'; ctx.fillRect(0, 7, w, 9);
    const fruit = (x, y, rad, type) => {
      ctx.save(); ctx.translate(x, y);
      if (type === 'lime') {
        ctx.fillStyle = '#7fa52d'; ctx.beginPath(); ctx.arc(0, 0, rad, 0, 7); ctx.fill();
        ctx.fillStyle = '#e6f29a'; ctx.beginPath(); ctx.arc(0, 0, rad * 0.84, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(252,255,225,0.95)'; ctx.lineWidth = Math.max(2, rad * 0.14);
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rad * 0.8, Math.sin(a) * rad * 0.8); ctx.stroke(); }
      } else if (type === 'star') {
        ctx.fillStyle = '#f5e488'; ctx.beginPath();
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2; const rr2 = k % 2 === 0 ? rad : rad * 0.45; if (k === 0) ctx.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); else ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
        ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#44549e'; ctx.beginPath(); ctx.arc(0, 0, rad, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(160,180,255,0.6)'; ctx.beginPath(); ctx.arc(-rad * 0.3, -rad * 0.3, rad * 0.28, 0, 7); ctx.fill();
      }
      ctx.restore();
    };
    const pts = [[110, 58, 26, 'lime'], [230, 92, 22, 'star'], [340, 52, 26, 'lime'], [455, 88, 17, 'berry'], [560, 54, 28, 'lime'], [685, 90, 21, 'star'],
      [790, 56, 25, 'lime'], [905, 92, 18, 'berry'], [1010, 54, 27, 'lime'], [1130, 88, 23, 'star'], [1240, 56, 26, 'lime'], [1355, 90, 20, 'lime'],
      [1460, 56, 25, 'star'], [1570, 90, 18, 'berry'], [1680, 54, 27, 'lime'], [1790, 90, 22, 'star'], [1900, 56, 26, 'lime'], [1990, 92, 16, 'berry']];
    for (const [x, y, rad, t] of pts) fruit(x, y, rad, t);
    const koi = (x, y, s, col, flip) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, 46, 13, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-66, -12); ctx.lineTo(-58, 0); ctx.lineTo(-66, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.beginPath(); ctx.ellipse(2, -3, 22, 5, 0, 0, 7); ctx.fill();
      ctx.restore();
    };
    koi(420, 112, 0.85, '#f07a2e', false);
    koi(760, 118, 0.7, '#f3eee4', true);
    koi(1180, 112, 0.8, '#f2c852', false);
    koi(1560, 116, 0.72, '#de4f30', true);
    koi(1880, 112, 0.78, '#f07a2e', false);
    // depth shading
    const g2 = ctx.createLinearGradient(0, h * 0.66, 0, h * 0.76);
    g2.addColorStop(0, 'rgba(40,120,165,0)'); g2.addColorStop(1, 'rgba(36,105,150,0.5)');
    ctx.fillStyle = g2; ctx.fillRect(0, h * 0.66, w, h * 0.1);
    // tart base layer
    const gy = h * 0.76;
    const g3 = ctx.createLinearGradient(0, gy, 0, h);
    g3.addColorStop(0, '#f3c97c'); g3.addColorStop(0.35, '#dea252'); g3.addColorStop(1, '#b9772f');
    ctx.fillStyle = g3;
    ctx.beginPath(); ctx.moveTo(0, gy + 3);
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, gy + Math.sin(x * 0.05) * 2 + Math.sin(x * 0.17) * 1.2);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,230,170,0.5)' : 'rgba(140,85,30,0.4)';
      ctx.beginPath(); ctx.arc(r() * w, gy + 5 + r() * (h - gy - 7), 1.2 + r() * 2.6, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4;
      const bx = r() * w, by = 16 + r() * h * 0.56, br = 1.5 + r() * 3.5;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.stroke();
    }
  });
}

export function makeLime(parent, x, y, z, r, seed = 1, o = {}) {
  const g = group(parent, x, y, z, o.ry || 0);
  const side = T(P.limeRind);
  const top = T(0xffffff, { map: getLimeTex() });
  const bot = T(P.limeFlesh);
  const geo = new THREE.CylinderGeometry(r, r * 0.96, o.h || 0.085, 22);
  const m = add(g, geo, null, 0, 0, 0, { mat: [side, top, bot], ol: o.ol !== undefined ? o.ol : 1.5, cast: o.cast !== undefined ? o.cast : true, rx: (o.rx || 0) });
  if (o.tilt) { m.rotation.x = o.tilt[0] || 0; m.rotation.z = o.tilt[1] || 0; }
  return g;
}

export function buildPool(scene) {
  const g = group(scene, 0, 0, 0, 0, 'pool');
  const { cx, cz, R } = POOL;
  const cutLocal = POOL.cutZ - cz; // 3.8
  const { shape, a0, arcLen } = pondShape(R, cutLocal);
  // cylinder-theta equivalents for the arc (theta measured from +z toward +x)
  const thStart = Math.PI / 2 - (Math.PI - a0); // -(PI/2 - a0) ... computed below robustly
  // x = sin(th), z = cos(th): arc keeps z <= cutLocal*(R/R) i.e. cos(th) <= 3.8/5 -> th from 40.54deg down to -220.54deg
  const thEnd = Math.asin(cutLocal / R); // 0.8636 rad = 49.46deg -> theta at chord end (+x side) = 90-49.46 = 40.54deg = 0.7076
  const theta0 = -(Math.PI - thEnd); // -2.434? no...
  // robust: chord points at theta = ±(PI/2 - a0) around +z; keep the complementary long arc: from +(PI/2 - a0) ... going backward through -PI
  const chord = Math.PI / 2 - a0; // 0.7076
  const thetaStart = -Math.PI - chord; // -3.8492
  const thetaLength = Math.PI * 2 - 2 * chord; // 4.5568

  // --- tart base (golden crust solid) ---
  const baseGeo = new THREE.ExtrudeGeometry(shape, { depth: POOL.crustH, bevelEnabled: false, curveSegments: 28 });
  baseGeo.rotateX(Math.PI / 2);
  baseGeo.translate(cx, POOL.crustH, cz);
  add(g, baseGeo, P.crustDark, 0, 0, 0, { ol: 1.8 });

  // --- outer tart shell wall rising to the rim ---
  const shellH = POOL.rimY - POOL.crustH;
  const shellGeo = new THREE.CylinderGeometry(R, R, shellH, 48, 1, true, thetaStart, thetaLength);
  add(g, shellGeo, T(P.crust, { side: THREE.DoubleSide }), cx, POOL.crustH + shellH / 2 - 0.01, cz, { ol: false, cast: true, recv: true });
  // darker band at the bottom of the shell
  const bandGeo = new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.14, 48, 1, true, thetaStart, thetaLength);
  add(g, bandGeo, T(P.crustDark, { side: THREE.DoubleSide }), cx, 0.09, cz, { ol: false, cast: false });

  // --- scalloped, wavy crust rim (fluted border) ---
  const r = rng(811);
  const n = 62;
  const rimA = [], rimB = [], rimC = [];
  for (let i = 0; i <= n; i++) {
    const th = thetaStart + (i / n) * thetaLength;
    const x = cx + Math.sin(th) * (R + 0.04), z = cz + Math.cos(th) * (R + 0.04);
    const wave = 0.05 * Math.sin(i * 1.25);
    if (i % 2 === 0) rimA.push({ p: [x, POOL.rimY - 0.03 + wave, z], r: [0, th, 0], s: [0.27 + r() * 0.04, 0.22, 0.3 + r() * 0.04] });
    else rimB.push({ p: [x, POOL.rimY + 0.0 - wave * 0.5, z], r: [0, th, 0], s: [0.24 + r() * 0.03, 0.2, 0.26 + r() * 0.03] });
    if (i % 3 === 0) rimC.push({ p: [cx + Math.sin(th) * (R - 0.03), POOL.rimY - 0.07, cz + Math.cos(th) * (R - 0.03)], r: [0, th, 0], s: [0.2, 0.13, 0.22] });
  }
  const rimGeo = new THREE.SphereGeometry(1, 10, 7);
  instanced(g, rimGeo, P.crust, rimA, { ol: 1.3 });
  instanced(g, rimGeo, P.crustLight, rimB, { ol: 1.3 });
  instanced(g, rimGeo, P.crustDark, rimC, { ol: 1.2 });

  // --- cut face (cross-section) flush with the base front edge ---
  const secMat = basic(0xffffff);
  secMat.map = sectionTex();
  const secPlane = plane(g, 6.52, POOL.rimY, secMat, cx, POOL.rimY / 2, POOL.cutZ + 0.012, { ol: false });
  secPlane.receiveShadow = false;

  // --- jelly floor + inner wall + water surface ---
  const jellyMat = new THREE.MeshBasicMaterial({ color: 0x3fb0dc, side: THREE.DoubleSide });
  const jellyFloor = add(g, flatShapeGeo(shape), jellyMat, cx, 0.172, cz, { ol: false, cast: false, recv: false });
  poolRefs.jellyFloor = jellyFloor;
  // brighter jelly floor patches (light pools)
  const patchMat = new THREE.MeshBasicMaterial({ color: 0x8fd8ee, transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const a = 0.5 + i * 0.85, rr2 = 1.2 + (i % 3) * 1.0;
    const px = cx + Math.cos(a) * rr2 * 0.9, pz = cz + Math.sin(a) * rr2 * 0.8 - 0.6;
    if (pz > 14.3) continue;
    add(g, new THREE.CircleGeometry(0.9 + (i % 2) * 0.5, 16), patchMat, px, 0.176, pz, { rx: -Math.PI / 2, ol: false, cast: false, recv: false });
  }
  const innerWall = new THREE.CylinderGeometry(R - 0.03, R - 0.03, POOL.waterY - 0.16, 48, 1, true, thetaStart, thetaLength);
  add(g, innerWall, new THREE.MeshBasicMaterial({ color: 0x5cc0e2, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), cx, 0.16 + (POOL.waterY - 0.16) / 2, cz, { ol: false, cast: false, recv: false });

  const waterMat = new THREE.MeshBasicMaterial({ color: 0x76d4ef, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  const water = add(g, flatShapeGeo(shape), waterMat, cx, POOL.waterY, cz, { ol: false, cast: false, recv: false });
  water.renderOrder = 2;
  poolRefs.water = water; poolRefs.waterMat = waterMat;

  // stylized color-block glints on the water (flat white streaks)
  const sheen = group(g, cx, POOL.waterY + 0.012, cz, 0);
  const sheenMat = new THREE.MeshBasicMaterial({ color: 0xf4fdff, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, rad = 0.8 + r() * 3.4;
    const sx = Math.cos(a) * rad, sz = Math.sin(a) * rad * 0.85 - 0.4;
    if (sz + cz > 14.5) continue;
    const w = 0.3 + r() * 0.7;
    const m = add(sheen, new THREE.PlaneGeometry(w, 0.07 + r() * 0.05), sheenMat, sx, 0, sz, { rx: -Math.PI / 2, rz: r() * 1.2 - 0.6, ol: false, cast: false, recv: false });
    m.renderOrder = 3;
  }
  poolRefs.sheen = sheen;

  // --- floating & submerged fruit ---
  // limes (lily-pad style), a stepping row across the front of the pond
  const limeSpots = [
    [-2.35, 12.35, 0.5], [-0.95, 12.85, 0.46], [0.45, 13.0, 0.52], [1.85, 12.85, 0.45], [3.15, 12.35, 0.5],
    [-1.15, 8.85, 0.62], [2.55, 8.55, 0.55], [-2.75, 10.4, 0.42], [1.05, 10.9, 0.38], [3.45, 10.55, 0.44],
    [-0.15, 9.55, 0.34],
  ];
  limeSpots.forEach(([lx, lz, lr], i) => {
    const h = 0.085 + (i % 3) * 0.02;
    const lm = makeLime(g, lx, POOL.waterY - 0.01 + (i % 2) * 0.01, lz, lr, i + 1, { ry: r() * 6.28, h, tilt: [(r() - 0.5) * 0.05, (r() - 0.5) * 0.05] });
    poolRefs.limes.push({ g: lm, x: lx, z: lz, y: POOL.waterY - 0.01 + (i % 2) * 0.01, ph: r() * 6.28, spin: (r() - 0.5) * 0.06 });
  });
  // submerged limes (deeper color, under water)
  for (const [lx, lz, lr, ly] of [[-3.1, 9.2, 0.4, 0.36], [0.6, 8.4, 0.36, 0.34], [2.15, 11.5, 0.32, 0.38]]) {
    const lm = makeLime(g, lx, ly, lz, lr, 9, { ry: r() * 6.28, h: 0.07, tilt: [0.15, 0.1], cast: false });
    lm.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshToonMaterial) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.82); o.material.transparent = true; o.material.opacity = 0.85; } });
  }
  // starfruit slices
  const starShape = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    const rr2 = k % 2 === 0 ? 0.24 : 0.095;
    if (k === 0) starShape.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
    else starShape.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.07, bevelEnabled: false });
  starGeo.translate(0, 0, -0.035);
  const starData = [[-1.85, 11.6, POOL.waterY + 0.02, 1.0, 0.4], [0.95, 12.25, POOL.waterY + 0.02, 0.9, 1.2], [3.7, 11.3, POOL.waterY + 0.02, 0.95, 2.2], [-0.4, 10.15, POOL.waterY + 0.02, 0.85, 0.8],
    [-2.4, 9.5, 0.33, 0.95, 0.3], [1.75, 9.45, 0.32, 0.9, 1.7], [0.15, 11.65, 0.3, 0.8, 2.6]];
  starData.forEach(([sx, sz, sy, sc, ry], i) => {
    const m = add(g, starGeo, i < 4 ? P.starfruit : T(0xd8c765), sx, sy, sz, { rx: i < 4 ? -Math.PI / 2 : -Math.PI / 2 + 0.2, ry: 0, rz: ry, sx: sc, sy: sc, sz: sc, ol: 1.3, cast: false });
    m.rotation.order = 'YXZ';
    m.rotation.set(-Math.PI / 2 + (i < 4 ? (r() - 0.5) * 0.12 : 0.35), ry, 0);
    poolRefs.stars.push({ m, ph: r() * 6.28 });
  });
  // blueberries
  const berData = [[-0.6, 12.15], [1.45, 11.85], [2.9, 11.75], [-2.05, 10.9], [0.35, 9.05], [3.65, 9.85], [-1.6, 8.35], [2.35, 12.3]];
  berData.forEach(([bx, bz], i) => {
    const sub = i >= 5;
    const b = sph(g, 0.095, sub ? T(0x3d4c92) : P.blueberry, bx, sub ? 0.34 : POOL.waterY + 0.04, bz, { seg: 9, sy: 0.85, ol: 1.3, cast: false });
    sph(b, 0.03, P.ink, 0, 0.085, 0, { seg: 5, sy: 0.4, ol: false, cast: false });
    poolRefs.berries.push({ m: b, y: sub ? 0.34 : POOL.waterY + 0.04, ph: r() * 6.28 });
  });
  // mint leaves floating
  const mintGeo = new THREE.CircleGeometry(0.16, 5);
  const mintItems = [];
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, rad = 1.0 + r() * 3.6;
    const mx = cx + Math.cos(a) * rad, mz = cz + Math.sin(a) * rad * 0.8 - 0.5;
    if (mz > 14.4) continue;
    mintItems.push({ p: [mx, POOL.waterY + 0.035, mz], r: [-Math.PI / 2 + 0.08, 0, r() * 6.28], s: 0.7 + r() * 0.6 });
  }
  instanced(g, mintGeo, P.mint, mintItems, { ol: 1.0, cast: false });

  // --- koi ---
  const koiDefs = [
    { cx: -0.2, cz: 10.2, rx: 2.6, rz: 1.9, sp: 0.42, ph: 0.0, col: P.koiOrange, patch: P.koiWhite, dir: 1 },
    { cx: 0.4, cz: 10.6, rx: 3.1, rz: 1.5, sp: -0.34, ph: 1.7, col: P.koiWhite, patch: P.koiRed, dir: -1 },
    { cx: 0.0, cz: 10.0, rx: 1.7, rz: 1.1, sp: 0.55, ph: 3.1, col: P.koiGold, patch: P.koiWhite, dir: 1 },
    { cx: 0.6, cz: 11.3, rx: 2.3, rz: 1.6, sp: -0.46, ph: 4.4, col: P.koiRed, patch: P.koiWhite, dir: -1 },
    { cx: 0.1, cz: 10.7, rx: 3.4, rz: 1.15, sp: 0.3, ph: 5.6, col: P.koiWhite, patch: P.koiOrange, dir: 1 },
  ];
  koiDefs.forEach((k) => {
    const kg = group(g, k.cx, 0.3, k.cz, 0);
    add(kg, new THREE.SphereGeometry(1, 10, 8), k.col, 0, 0, 0, { sx: 0.11, sy: 0.085, sz: 0.34, ol: 1.3, cast: false });
    add(kg, new THREE.SphereGeometry(1, 8, 6), k.patch, 0, 0.03, 0.04, { sx: 0.075, sy: 0.055, sz: 0.16, ol: false, cast: false });
    // tail fins
    add(kg, new THREE.ConeGeometry(0.12, 0.26, 4), k.col, 0, 0, -0.46, { rx: -Math.PI / 2, sx: 1.4, sy: 1, sz: 0.25, ol: 1.2, cast: false });
    add(kg, new THREE.ConeGeometry(0.05, 0.16, 4), k.col, 0.13, 0, 0.05, { rz: -1.2, sx: 1.5, sy: 1, sz: 0.3, ol: 1.0, cast: false });
    add(kg, new THREE.ConeGeometry(0.05, 0.16, 4), k.col, -0.13, 0, 0.05, { rz: 1.2, sx: 1.5, sy: 1, sz: 0.3, ol: 1.0, cast: false });
    // dorsal fin
    add(kg, new THREE.ConeGeometry(0.05, 0.16, 4), k.col, 0, 0.08, -0.02, { rx: 0.4, sx: 0.5, sy: 1, sz: 1.2, ol: 1.0, cast: false });
    poolRefs.koi.push({ g: kg, ...k, y: 0.31 + r() * 0.06 });
  });

  // --- turtle resting on a lime ---
  const TG = group(g, -1.15, POOL.waterY + 0.05, 8.85, 0.6, 'turtle');
  const sh = T(0x4f7f4c), shD = T(0x3a6440);
  add(TG, new THREE.SphereGeometry(1, 10, 7), sh, 0, 0.1, 0, { sx: 0.17, sy: 0.1, sz: 0.21, ol: 1.4 });
  add(TG, new THREE.SphereGeometry(1, 8, 6), shD, 0, 0.13, 0, { sx: 0.11, sy: 0.07, sz: 0.14, ol: false, cast: false });
  for (const [lx, lz] of [[-0.14, 0.1], [0.14, 0.1], [-0.14, -0.1], [0.14, -0.1]]) {
    add(TG, new THREE.SphereGeometry(1, 6, 5), sh, lx, 0.05, lz, { sx: 0.05, sy: 0.04, sz: 0.06, ol: 1.0, cast: false });
  }
  add(TG, new THREE.SphereGeometry(1, 7, 6), 0x6c9a58, 0, 0.12, 0.24, { sx: 0.065, sy: 0.06, sz: 0.085, ol: 1.2 });
  add(TG, new THREE.ConeGeometry(0.03, 0.1, 4), sh, 0, 0.09, -0.24, { rx: -1.4, ol: 1.0, cast: false });
  for (const s of [-1, 1]) sph(TG, 0.016, P.ink, s * 0.04, 0.145, 0.31, { seg: 5, ol: false });
  poolRefs.turtle = TG;

  // --- red dragonfly ---
  const DG = group(g, 1.35, 1.08, 10.3, 0.4, 'dragonfly');
  const red = T(P.vermilion);
  add(DG, new THREE.SphereGeometry(1, 7, 5), red, 0, 0, 0, { sx: 0.03, sy: 0.03, sz: 0.11, ol: 1.0, cast: false });
  sph(DG, 0.045, T(0xb8321f), 0, 0.01, 0.14, { seg: 7, ol: 1.0, cast: false });
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xf6fbff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const wings = [];
  for (const s of [-1, 1]) {
    const w1 = add(DG, new THREE.PlaneGeometry(0.3, 0.085), wingMat, s * 0.17, 0.03, 0.05, { rx: -Math.PI / 2, ry: 0, rz: s * 0.25, ol: false, cast: false });
    const w2 = add(DG, new THREE.PlaneGeometry(0.26, 0.075), wingMat, s * 0.15, 0.03, -0.06, { rx: -Math.PI / 2, rz: -s * 0.25, ol: false, cast: false });
    w1.renderOrder = 4; w2.renderOrder = 4;
    wings.push(w1, w2);
  }
  poolRefs.dragonflyWings = wings;
  poolRefs.dragonfly = DG;

  // --- floating maple leaves ---
  const fl = [[-2.6, 11.6, P.mapleRed], [-0.8, 12.55, P.mapleOrange], [1.5, 11.3, P.mapleDeep], [2.6, 9.9, P.mapleRed], [-1.4, 10.1, P.mapleOrange], [0.2, 8.7, P.mapleRed], [3.6, 12.0, P.mapleOrange], [-3.0, 12.9, P.mapleDeep], [0.9, 13.3, P.mapleRed]];
  fl.forEach(([fx, fz, c], i) => {
    const m = add(g, leafMapleGeo, c, fx, POOL.waterY + 0.035, fz, { rx: 0, ry: 0, sx: 1.25, sy: 1, sz: 1.25, ol: false, cast: false });
    poolRefs.leaves.push({ m, x: fx, z: fz, y: POOL.waterY + 0.035, ph: r() * 6.28 });
  });

  // --- the cut slice on a silver cake server ---
  const SG = group(g, POOL.slicePos[0], POOL.slicePos[1], POOL.slicePos[2], 0.42, 'cakeSlice');
  // silver server: blade + neck + handle (handle reaches to shore)
  const silver = T(0xd9dde4), silverD = T(0xaeb6c2);
  box(SG, 1.5, 0.045, 0.78, silver, 0.1, 0.09, 0, { ol: 1.5 });
  add(SG, new THREE.ConeGeometry(0.4, 0.55, 4), silver, 1.02, 0.09, 0, { ry: Math.PI / 4, rx: -Math.PI / 2, sx: 1.0, sy: 1, sz: 0.12, ol: 1.4 });
  cyl(SG, 0.05, 0.065, 0.42, silverD, -0.82, 0.12, 0, { rz: Math.PI / 2 - 0.16, seg: 8, ol: 1.3 });
  cyl(SG, 0.075, 0.06, 1.15, silver, -1.58, 0.22, 0, { rz: Math.PI / 2 - 0.16, seg: 10, ol: 1.5 });
  add(SG, new THREE.SphereGeometry(0.1, 8, 6), silver, -2.16, 0.3, 0, { sx: 1.2, sy: 0.5, sz: 1, ol: 1.3 });
  // crust base of the slice (wedge)
  const wedge = new THREE.Shape();
  wedge.moveTo(0, 0); wedge.absarc(0, 0, 1.25, -0.42, 0.42, false); wedge.closePath();
  const wBase = new THREE.ExtrudeGeometry(wedge, { depth: 0.16, bevelEnabled: false, curveSegments: 10 });
  wBase.rotateX(Math.PI / 2); wBase.translate(0.08, 0.16 + 0.115, 0);
  add(SG, wBase, P.crustDark, 0, 0, 0, { ol: 1.6 });
  const wJellyMat = new THREE.MeshBasicMaterial({ color: 0x62c8e6, transparent: true, opacity: 0.82 });
  const wJelly = new THREE.ExtrudeGeometry(wedge, { depth: 0.4, bevelEnabled: false, curveSegments: 10 });
  wJelly.rotateX(Math.PI / 2); wJelly.translate(0.08, 0.4 + 0.16 + 0.115, 0);
  add(SG, wJelly, wJellyMat, 0, 0, 0, { ol: false, cast: true });
  // outer crust arc of the slice
  const wShell = new THREE.CylinderGeometry(1.25, 1.25, 0.42, 12, 1, true, Math.PI / 2 - 0.42, 0.84);
  add(SG, wShell, T(P.crust, { side: THREE.DoubleSide }), 0.08, 0.16 + 0.115 + 0.21, 0, { ol: false });
  // a lime + mint on top of the slice
  makeLime(SG, 0.62, 0.16 + 0.115 + 0.42, 0.0, 0.3, 5, { ry: 0.8, h: 0.06, ol: 1.3 });
  add(SG, new THREE.CircleGeometry(0.14, 5), P.mint, 0.36, 0.16 + 0.115 + 0.425, 0.22, { rx: -Math.PI / 2, rz: 0.5, ol: false, cast: false });
  poolRefs.slice = SG;

  // --- shore dressing: lantern, rocks, moss, pampas, crumbs, stool with sketchbook ---
  const shore = group(g, 0, 0, 0, 0, 'poolShore');
  stoneLantern(shore, -5.55, 0, 9.1, 0.62, { ry: 0.3 });
  stoneLantern(shore, 5.55, 0, 13.35, 0.5, { ry: -0.3, lit: true });
  // rocks
  const rockDefs = [[-5.3, 14.05, 0.42, 0.34, 0.4], [-5.65, 10.75, 0.36, 0.3, 0.34], [5.55, 11.75, 0.46, 0.36, 0.42], [5.7, 9.0, 0.34, 0.28, 0.34], [-4.55, 14.35, 0.3, 0.24, 0.28], [4.95, 14.35, 0.28, 0.22, 0.3]];
  rockDefs.forEach(([x, z, sx, sy, sz], i) => {
    add(shore, new THREE.SphereGeometry(1, 8, 6), i % 2 ? P.stone : P.stoneDark, x, sy * 0.55, z, { sx, sy, sz, ry: i, ol: 1.5 });
    mossMound(shore, x + sx * 0.5, 0, z + 0.1, 0.24, P.mossDark);
  });
  // moss ring around the tart
  const mk = rng(907);
  for (let i = 0; i < 16; i++) {
    const th = -3.6 + i * 0.29;
    const rad = R + 0.42 + mk() * 0.2;
    const mx = cx + Math.sin(th) * rad, mz = cz + Math.cos(th) * rad;
    if (mz > 14.55) continue;
    mossMound(shore, mx, 0, mz, 0.26 + mk() * 0.16, i % 2 ? P.mossDark : P.moss);
  }
  // crumbs along the shore
  const crumbA = [], crumbB = [];
  for (let i = 0; i < 34; i++) {
    const th = -3.7 + mk() * 4.6;
    const rad = R + 0.55 + mk() * 0.6;
    const mx = cx + Math.sin(th) * rad, mz = cz + Math.cos(th) * rad;
    if (mz > 14.6 || mx < -14 || mx > 14) continue;
    (i % 2 ? crumbA : crumbB).push({ p: [mx, 0.04, mz], r: [mk() * 3, mk() * 3, mk() * 3], s: 0.045 + mk() * 0.05 });
  }
  instanced(shore, new THREE.BoxGeometry(1, 0.6, 1), P.crust, crumbA, { ol: 1.0, cast: false });
  instanced(shore, new THREE.BoxGeometry(1, 0.6, 1), P.crustLight, crumbB, { ol: 1.0, cast: false });
  // pampas grass
  pampas(shore, 5.85, 0, 10.2, 1.05, 3);
  pampas(shore, -5.9, 0, 12.6, 0.95, 5);
  pampas(shore, 4.45, 0, 14.45, 0.8, 7);
  // stepping stones connecting to the lime stepping row
  const stA = T(P.stoneLight);
  for (const [sx, sz, sr] of [[-4.7, 13.05, 0.36], [-3.65, 12.6, 0.32], [4.2, 12.75, 0.34], [5.05, 13.2, 0.3]]) {
    cyl(shore, sr, sr * 1.06, 0.07, stA, sx, 0.035, sz, { seg: 10, ol: 1.3, ry: sx });
  }
  // folding stool with open sketchbook + pencils
  const ST = group(shore, -5.6, 0, 12.15, 0.75, 'stool');
  box(ST, 0.56, 0.05, 0.4, P.woodMid, 0, 0.42, 0, { ol: 1.4 });
  for (const s of [-1, 1]) {
    box(ST, 0.05, 0.44, 0.34, P.woodDark, s * 0.24, 0.2, 0, { rz: s * 0.12, ol: 1.3 });
    box(ST, 0.05, 0.44, 0.34, P.woodDark, s * 0.24, 0.2, 0, { rz: -s * 0.12, ol: 1.3 });
  }
  // sketchbook: two open pages with a sketch
  box(ST, 0.5, 0.03, 0.36, 0x8a5a3a, 0.02, 0.46, 0.02, { ol: 1.2 });
  plane(ST, 0.22, 0.32, T(0xfbf6e8), -0.1, 0.48, 0.02, { rx: -Math.PI / 2, rz: 0.12 });
  plane(ST, 0.22, 0.32, T(0xfbf6e8), 0.13, 0.48, 0.02, { rx: -Math.PI / 2, rz: -0.1 });
  // tiny red torii doodle on the page
  box(ST, 0.1, 0.005, 0.02, T(P.vermilion), -0.1, 0.487, 0.02, { ry: 0.12, ol: false, cast: false });
  box(ST, 0.02, 0.005, 0.09, T(P.vermilion), -0.13, 0.486, 0.03, { ol: false, cast: false });
  box(ST, 0.02, 0.005, 0.09, T(P.vermilion), -0.07, 0.486, 0.01, { ol: false, cast: false });
  // pencils
  for (const [px, pz, c, ry] of [[0.2, 0.22, P.clothYellow, 0.6], [0.27, 0.16, P.vermilion, 0.9], [-0.02, 0.25, P.clothBlue, 0.3]]) {
    cyl(ST, 0.014, 0.014, 0.26, T(c), px, 0.47, pz, { rz: Math.PI / 2, ry, seg: 6, ol: 1.0, cast: false });
  }
  // a small closed watercolor tin beside the stool
  box(shore, 0.34, 0.06, 0.22, P.clothBlue, -5.15, 0.05, 12.72, { ry: 0.4, ol: 1.3 });
  box(shore, 0.34, 0.02, 0.22, P.clothYellow, -5.15, 0.09, 12.72, { ry: 0.4, ol: 1.2 });
  return g;
}
