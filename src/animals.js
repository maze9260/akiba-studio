import * as THREE from 'three';
import { P, T, PLAT_Y, PLATEAU_Y, add, box, cyl, sph, cone, group, rng } from './core.js';
import { S, studioRefs } from './studio.js';
import { POOL, poolRefs } from './pool.js';
import { SHRINE } from './shrine.js';
import { clamp, lerp, sstep, wrapAngle, gustAt, gustPulse, GUST_START } from './wind.js';

function makePath(pts) {
  const cum = [0];
  let d = 0;
  for (let i = 1; i < pts.length; i++) {
    d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]);
    cum.push(d);
  }
  return { pts, cum, total: d };
}
function pathAt(path, s) {
  const { pts, cum, total } = path;
  s = clamp(s, 0, total);
  let i = 1;
  while (i < cum.length - 1 && cum[i] < s) i++;
  const a = pts[i - 1], b = pts[i];
  const seg = cum[i] - cum[i - 1] || 1;
  const k = (s - cum[i - 1]) / seg;
  return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), z: lerp(a[2], b[2], k) };
}

// ============================================================ CAT
function buildCat(scene) {
  const FL = PLAT_Y + 0.03;
  const cx0 = studioRefs.catCushion ? studioRefs.catCushion.x : -13.10;
  const cz0 = studioRefs.catCushion ? studioRefs.catCushion.z : -4.67;
  const cy0 = FL + (studioRefs.catCushion ? studioRefs.catCushion.y : 0.13) - 0.01;

  const cat = group(scene, cx0, cy0, cz0, 0, 'cat');
  const W = T(0xf7efe0), O = T(0xe08a3c), D = T(0x4a3b3a), PK = T(0xe89aa0), EY = T(0x2c2630);
  const body = group(cat, 0, 0.27, 0, 0);
  add(body, new THREE.SphereGeometry(1, 12, 9), W, 0, 0, -0.02, { sx: 0.155, sy: 0.155, sz: 0.295, ol: 1.5 });
  add(body, new THREE.SphereGeometry(1, 9, 7), O, 0.05, 0.085, -0.1, { sx: 0.115, sy: 0.085, sz: 0.15, ol: false, cast: false });
  add(body, new THREE.SphereGeometry(1, 9, 7), D, -0.075, 0.075, 0.06, { sx: 0.06, sy: 0.065, sz: 0.1, ol: false, cast: false });
  add(body, new THREE.SphereGeometry(1, 9, 7), W, 0, 0.0, 0.2, { sx: 0.115, sy: 0.12, sz: 0.11, ol: 1.3 });

  const tail = group(body, 0, 0.05, -0.29, 0);
  cyl(tail, 0.034, 0.04, 0.24, O, 0, 0.0, -0.1, { rx: Math.PI / 2, seg: 8, ol: 1.3 });
  const tail2 = group(tail, 0, 0.0, -0.22, 0);
  cyl(tail2, 0.028, 0.034, 0.2, O, 0, 0.03, -0.07, { rx: Math.PI / 2 - 0.5, seg: 8, ol: 1.3 });
  sph(tail2, 0.036, D, 0, 0.08, -0.16, { seg: 8, ol: 1.2 });

  const mkLeg = (x, z, col, sock) => {
    const lg = group(body, x, -0.08, z, 0);
    cyl(lg, 0.038, 0.043, 0.22, col, 0, -0.11, 0, { seg: 8, ol: 1.3 });
    sph(lg, 0.046, sock, 0, -0.225, 0.015, { sy: 0.62, sz: 1.25, seg: 8, ol: 1.2 });
    return lg;
  };
  const fl = mkLeg(-0.095, 0.17, W, O);
  const fr = mkLeg(0.095, 0.17, O, W);
  const bl = mkLeg(-0.1, -0.17, O, W);
  const br = mkLeg(0.1, -0.17, W, O);

  const head = group(body, 0, 0.15, 0.33, 0);
  add(head, new THREE.SphereGeometry(1, 12, 9), W, 0, 0, 0, { sx: 0.15, sy: 0.135, sz: 0.145, ol: 1.5 });
  cone(head, 0.055, 0.115, O, -0.09, 0.12, -0.01, { rz: 0.2, rx: -0.08, seg: 7, ol: 1.3 });
  cone(head, 0.055, 0.115, D, 0.09, 0.12, -0.01, { rz: -0.2, rx: -0.08, seg: 7, ol: 1.3 });
  cone(head, 0.03, 0.07, PK, -0.088, 0.115, 0.02, { rz: 0.2, rx: -0.08, seg: 5, ol: false, cast: false });
  cone(head, 0.03, 0.07, PK, 0.088, 0.115, 0.02, { rz: -0.2, rx: -0.08, seg: 5, ol: false, cast: false });
  add(head, new THREE.SphereGeometry(1, 9, 7), W, 0, -0.04, 0.118, { sx: 0.075, sy: 0.052, sz: 0.06, ol: false, cast: false });
  sph(head, 0.02, PK, 0, -0.018, 0.172, { seg: 7, ol: false, cast: false });
  sph(head, 0.026, EY, -0.062, 0.018, 0.118, { seg: 7, sy: 1.15, ol: false, cast: false });
  sph(head, 0.026, EY, 0.062, 0.018, 0.118, { seg: 7, sy: 1.15, ol: false, cast: false });
  add(head, new THREE.SphereGeometry(0.06, 8, 6), O, 0.065, 0.07, 0.06, { sx: 1, sy: 0.7, sz: 1, ol: false, cast: false });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      box(head, 0.15, 0.007, 0.007, T(0xf8f2e6), s * 0.14, -0.045 + k * 0.025, 0.13, { rz: s * (k ? -0.12 : 0.08), ry: s * 0.25, ol: false, cast: false });
    }
  }

  // paths (world coords; y = surface under the cat's paws)
  const P_CUSH = [cx0, cy0, cz0];
  const outPts = [
    [cx0, cy0, cz0],
    [-12.55, cy0, -3.75],
    [-12.05, FL, -2.85],
    [-11.45, FL, -2.15],
    [-10.72, FL, -1.80],
    [-10.20, FL, -1.15],
    [-9.30, FL, -0.55],
    [-8.45, FL, 0.20],
    [-7.80, 0.55, 0.62],
    [-7.42, 0.02, 1.35],
    [-6.70, 0.02, 3.15],
    [-5.85, 0.02, 5.65],
    [-5.20, 0.02, 8.35],
    [-4.75, 0.02, 10.35],
    [-4.50, 0.02, 10.85],
  ];
  const outPath = makePath(outPts);
  const retA = makePath([
    [-4.50, 0.02, 10.85],
    [-4.80, 0.02, 10.3],
    [-5.35, 0.02, 8.6],
    [-5.72, 0.02, 6.7],
    [-5.85, 0.02, 4.9],
    [-5.75, 0.02, 3.2],
    [-6.45, 0.02, 1.9],
    [-7.55, 0.02, 0.95],
    [-7.88, 0.55, 0.55],
    [-8.35, FL, 0.10],
    [-9.25, FL, -0.55],
    [-10.1, FL, -1.15],
    [-10.72, FL, -1.80],
    [-11.45, FL, -2.15],
    [-12.05, FL, -2.85],
    [-12.55, cy0, -3.75],
    [cx0, cy0, cz0],
  ]);
  const retB = makePath(outPts.slice().reverse());

  return {
    g: cat, body, head, tail, tail2, legs: { fl, fr, bl, br },
    cx0, cy0, cz0, outPath, retA, retB,
    napHeading: 0.54,
  };
}

const CAT = { CYCLE: 64, OFF: 43.5, NAP_END: 19, STRETCH_END: 22.2, OUT_END: 36.5, SIT_END: 48.5, BACK_END: 60.5 };

function updateCat(C, t, cam) {
  const { g, body, head, tail, tail2, legs } = C;
  const tc = t + CAT.OFF;
  const u = ((tc % CAT.CYCLE) + CAT.CYCLE) % CAT.CYCLE;
  const loop = Math.floor(tc / CAT.CYCLE);
  const poolFwdYaw = Math.atan2(POOL.cx - (-4.50), POOL.cz - 10.85);

  let mode, x = C.cx0, y = C.cy0, z = C.cz0, heading = C.napHeading, phase = 0, speedK = 0, pathS = 0, pathTotal = 1;

  if (u < CAT.NAP_END) { mode = 'nap'; }
  else if (u < CAT.STRETCH_END) { mode = 'stretch'; }
  else if (u < CAT.OUT_END) {
    mode = 'walk'; const f = (u - CAT.STRETCH_END) / (CAT.OUT_END - CAT.STRETCH_END);
    pathS = f * C.outPath.total; pathTotal = C.outPath.total;
    const p = pathAt(C.outPath, pathS);
    x = p.x; y = p.y; z = p.z;
    const a = pathAt(C.outPath, pathS - 0.15), b = pathAt(C.outPath, pathS + 0.35);
    heading = Math.atan2(b.x - a.x, b.z - a.z);
    speedK = 1;
  }
  else if (u < CAT.SIT_END) {
    mode = 'sit'; const e = C.outPath.pts[C.outPath.pts.length - 1];
    x = e[0]; y = e[1]; z = e[2]; heading = poolFwdYaw; speedK = 0;
  }
  else if (u < CAT.BACK_END) {
    mode = 'walk'; const f = (u - CAT.SIT_END) / (CAT.BACK_END - CAT.SIT_END);
    const path = (loop & 1) ? C.retA : C.retB;
    pathS = f * path.total; pathTotal = path.total;
    const p = pathAt(path, pathS);
    x = p.x; y = p.y; z = p.z;
    const a = pathAt(path, pathS - 0.15), b = pathAt(path, pathS + 0.35);
    heading = Math.atan2(b.x - a.x, b.z - a.z);
    speedK = 1;
    // ease heading in from the pool-facing yaw at the very start
    const kIn = sstep(0, 0.5, u - CAT.SIT_END);
    if (kIn < 1) heading = poolFwdYaw + wrapAngle(heading - poolFwdYaw) * kIn;
  }
  else { mode = 'settle'; }

  const wPhase = (mode === 'walk') ? pathS * 4.6 : 0;
  if (mode === 'walk') phase = wPhase;

  // ---- pose ----
  // defaults: standing
  let bodyY = 0.27, bodyRX = 0, bodyRY = 0, bodyZ = 0, bodySY = 1;
  let legFL = 0, legFR = 0, legBL = 0, legBR = 0;
  let headRX = 0, headRY = 0, headRZ = 0, headY = 0.15, headZ = 0.33;
  let tailRX = 0, tailRY = 0, tailRZ = 0, tail2RX = 0;

  if (mode === 'nap' || mode === 'settle') {
    let k = 1;
    if (mode === 'settle') {
      // turn back toward nap heading, then curl up
      const turnK = sstep(CAT.BACK_END, CAT.BACK_END + 1.6, u);
      const arrYaw = Math.atan2(C.cx0 - (-12.55), C.cz0 - (-3.75));
      heading = arrYaw + wrapAngle(C.napHeading - arrYaw) * turnK;
      k = sstep(CAT.BACK_END + 0.9, CAT.BACK_END + 3.1, u);
    }
    const br = Math.sin(t * 1.9) * 0.03;
    bodyY = lerp(0.27, 0.2, k);
    bodySY = 1 + br * k;
    legFL = legFR = 1.45 * k; legBL = legBR = 1.45 * k;
    headRX = 0.52 * k; headRY = 0.34 * k; headY = lerp(0.15, 0.08, k); headZ = lerp(0.33, 0.24, k);
    tailRY = 1.05 * k; tailRX = 0.18 * k; tailRZ = 0.1 * Math.sin(t * 1.3) * k;
    tail2RX = 0.9 * k;
    headRY += 0.04 * Math.sin(t * 0.5) * k;
    // look up at the camera when it comes close
    const d = Math.hypot(cam.x - x, cam.z - z);
    const look = (1 - sstep(3.0, 5.2, d)) * k;
    if (look > 0.01) {
      const wy = Math.atan2(cam.x - x, cam.z - z);
      const rel = clamp(wrapAngle(wy - heading), -1.1, 1.1);
      const pit = clamp(Math.atan2(cam.y - (y + 0.45), Math.max(0.4, d)), -0.5, 0.5);
      headRY = lerp(headRY, rel * 0.85, look);
      headRX = lerp(headRX, 0.52 * k - pit * 0.7, look);
      headY += 0.05 * look;
    }
  } else if (mode === 'stretch') {
    const e = sstep(0, 0.7, u - CAT.NAP_END) * (1 - sstep(2.4, 3.2, u - CAT.NAP_END));
    bodyRX = 0.4 * e; bodyY = 0.27 - 0.07 * e; bodyZ = -0.04 * e;
    legFL = legFR = -0.85 * e;
    legBL = legBR = 1.5 * (1 - e);
    headRX = 0.5 * (1 - e) - 0.32 * e;
    headY = lerp(0.08, 0.15, e);
    headZ = lerp(0.24, 0.33, e) + 0.06 * e;
    headRY = 0.34 * (1 - e);
    tailRX = lerp(0.18, -0.95, e) + 0.25 * e;
    tailRY = 1.05 * (1 - e);
    tailRZ = 0.12 * Math.sin(t * 2.4) * e;
    tail2RX = lerp(0.9, -0.2, e);
  } else if (mode === 'walk') {
    const sw = Math.sin(phase) * 0.55;
    legFL = sw; legBR = sw * 0.9;
    legFR = -sw; legBL = -sw * 0.9;
    bodyY = 0.27 + 0.018 * Math.abs(Math.sin(phase));
    bodyRX = 0.02 * Math.sin(phase * 2);
    tailRX = -0.55; tailRZ = 0.28 * Math.sin(t * 2.0 + 0.5); tail2RX = -0.35 + 0.2 * Math.sin(t * 2.0);
    headRX = -0.05 + 0.03 * Math.sin(phase * 2);
    headRY = 0.12 * Math.sin(t * 0.8);
  } else if (mode === 'sit') {
    bodyRX = -0.34; bodyY = 0.235; bodyZ = -0.02;
    legBL = legBR = 1.25; legFL = 0.18; legFR = 0.18;
    tailRX = 0.1; tailRY = 0.15; tailRZ = 1.15 + 0.14 * Math.sin(t * 1.5);
    tail2RX = 0.5; tail2RX += 0.12 * Math.sin(t * 1.5 + 0.6);
    // watch floating leaves, else idly look around
    let focusYaw = 0.28 * Math.sin(t * 0.55) + 0.1 * Math.sin(t * 1.3);
    let focusPitch = 0.16 + 0.04 * Math.sin(t * 0.9);
    const lf = poolRefs.leaves;
    if (lf && lf.length) {
      const l = lf[(Math.floor(t / 6) % lf.length + lf.length) % lf.length];
      const wy = Math.atan2(l.x - x, l.z - z);
      focusYaw = clamp(wrapAngle(wy - heading), -0.6, 0.6);
      focusPitch = 0.2;
    }
    headRY = focusYaw; headRX = focusPitch;
    // paw at drifting leaves: several separate reaches
    const w1 = Math.max(0, Math.sin(t * 0.9 - 0.6));
    const reach = Math.pow(w1, 5) * 1.6;
    if (reach > 0.02) {
      legFL = -0.95 - 0.5 * reach + 0.22 * Math.sin(t * 6.2) * reach;
      headRX += 0.12 * reach;
    }
    // look at camera if it comes very close
    const d = Math.hypot(cam.x - x, cam.z - z);
    const look = 1 - sstep(2.8, 4.8, d);
    if (look > 0.01) {
      const wy = Math.atan2(cam.x - x, cam.z - z);
      headRY = lerp(headRY, clamp(wrapAngle(wy - heading), -1.0, 1.0), look);
      headRX = lerp(headRX, -0.15, look);
    }
  }

  g.position.set(x, y, z);
  g.rotation.y = heading;
  body.position.y = bodyY;
  body.position.z = bodyZ;
  body.rotation.x = bodyRX;
  body.rotation.y = bodyRY;
  body.scale.y = bodySY;
  legs.fl.rotation.x = legFL; legs.fr.rotation.x = legFR;
  legs.bl.rotation.x = legBL; legs.br.rotation.x = legBR;
  head.position.set(0, headY, headZ);
  head.rotation.set(headRX, headRY, headRZ);
  tail.rotation.set(tailRX, tailRY, tailRZ);
  tail2.rotation.x = tail2RX;
}

// ============================================================ FOX
function buildFox(scene) {
  const [ix, , iz] = SHRINE.inari;
  const sit = { x: ix - 0.53, z: iz + 2.13 };
  const fox = group(scene, sit.x, PLATEAU_Y, sit.z, 0, 'fox');
  const W = T(0xfbf7ee), R = T(0xd8544a), DK = T(0x352c33);
  add(fox, new THREE.SphereGeometry(1, 12, 9), W, 0, 0.27, -0.02, { sx: 0.19, sy: 0.25, sz: 0.2, ol: 1.5 });
  add(fox, new THREE.SphereGeometry(1, 10, 8), W, 0, 0.36, 0.11, { sx: 0.125, sy: 0.17, sz: 0.1, ol: 1.3 });
  sph(fox, 0.16, W, -0.16, 0.16, -0.04, { sx: 0.62, sy: 0.9, sz: 1.0, seg: 9, ol: 1.3 });
  sph(fox, 0.16, W, 0.16, 0.16, -0.04, { sx: 0.62, sy: 0.9, sz: 1.0, seg: 9, ol: 1.3 });
  for (const s of [-1, 1]) {
    cyl(fox, 0.042, 0.05, 0.24, W, s * 0.085, 0.12, 0.13, { seg: 8, ol: 1.3 });
    sph(fox, 0.055, W, s * 0.085, 0.02, 0.16, { sy: 0.62, sz: 1.2, seg: 8, ol: 1.2 });
  }
  const head = group(fox, 0, 0.56, 0.12, 0);
  add(head, new THREE.SphereGeometry(1, 12, 9), W, 0, 0, 0, { sx: 0.135, sy: 0.118, sz: 0.125, ol: 1.5 });
  cone(head, 0.055, 0.17, W, 0, -0.03, 0.13, { rx: Math.PI / 2, seg: 8, ol: 1.3 });
  sph(head, 0.024, DK, 0, -0.03, 0.225, { seg: 7, ol: false, cast: false });
  for (const s of [-1, 1]) {
    cone(head, 0.052, 0.13, W, s * 0.08, 0.135, -0.01, { rz: -s * 0.2, rx: -0.06, seg: 7, ol: 1.3 });
    cone(head, 0.028, 0.08, R, s * 0.077, 0.13, 0.012, { rz: -s * 0.2, rx: -0.06, seg: 5, ol: false, cast: false });
    sph(head, 0.018, DK, s * 0.056, 0.028, 0.108, { seg: 7, ol: false, cast: false });
    add(head, new THREE.SphereGeometry(1, 6, 5), R, s * 0.072, 0.078, 0.092, { sx: 0.032, sy: 0.016, sz: 0.012, rz: s * 0.5, ol: false, cast: false });
  }
  const tail = group(fox, 0, 0.1, -0.15, 0);
  add(tail, new THREE.SphereGeometry(1, 10, 8), W, 0, 0.26, -0.12, { sx: 0.1, sy: 0.27, sz: 0.12, rx: 0.45, ol: 1.5 });
  sph(tail, 0.075, T(0xf2e6d2), 0, 0.52, -0.26, { seg: 8, ol: 1.3 });
  fox.traverse((o) => { if (o.isMesh && o.castShadow === false) o.castShadow = true; });
  return { g: fox, head, tail, sit, inPos: { x: ix + 0.32, z: iz - 0.35 } };
}

const FOX = { PERIOD: 34, T0: 4.0, WALK_IN: 2.2, SIT_END: 13.0, WALK_OUT: 16.0 };

function updateFox(F, t, cam) {
  const u = (((t - FOX.T0) % FOX.PERIOD) + FOX.PERIOD) % FOX.PERIOD;
  const { sit, inPos } = F;
  const camD = Math.hypot(cam.x - sit.x, cam.y - (PLATEAU_Y + 0.5), cam.z - sit.z);
  const shy = camD < 3.7;
  if (u > FOX.WALK_OUT || shy) { F.g.visible = false; return; }
  F.g.visible = true;
  const path = makePath([
    [inPos.x, PLATEAU_Y, inPos.z],
    [inPos.x - 0.35, PLATEAU_Y, inPos.z + 1.15],
    [sit.x, PLATEAU_Y, sit.z],
  ]);
  let x = sit.x, z = sit.z, heading = -0.49, k = 1, bob = 0;
  if (u < FOX.WALK_IN) {
    k = u / FOX.WALK_IN;
    const p = pathAt(path, k * path.total);
    x = p.x; z = p.z;
    const a = pathAt(path, k * path.total - 0.1), b = pathAt(path, Math.min(path.total, k * path.total + 0.25));
    heading = Math.atan2(b.x - a.x, b.z - a.z);
    bob = 0.025 * Math.abs(Math.sin(u * 9));
  } else if (u > FOX.SIT_END) {
    k = (u - FOX.SIT_END) / (FOX.WALK_OUT - FOX.SIT_END);
    const p = pathAt(path, (1 - k) * path.total);
    x = p.x; z = p.z;
    const a = pathAt(path, (1 - k) * path.total + 0.1), b = pathAt(path, Math.max(0, (1 - k) * path.total - 0.25));
    heading = Math.atan2(b.x - a.x, b.z - a.z);
    bob = 0.025 * Math.abs(Math.sin(u * 9));
  }
  F.g.position.set(x, PLATEAU_Y + bob, z);
  F.g.rotation.y = heading;
  const sitK = sstep(0, 0.5, u - FOX.WALK_IN) * (1 - sstep(0, 0.4, u - FOX.SIT_END));
  F.head.rotation.y = sitK * (0.42 * Math.sin(t * 0.42) + 0.14 * Math.sin(t * 1.17 + 1));
  F.head.rotation.z = sitK * 0.1 * Math.sin(t * 0.42 + 0.8);
  F.head.rotation.x = sitK * 0.06 * Math.sin(t * 0.8) + (1 - sitK) * 0.1 * Math.sin(u * 9);
  F.tail.rotation.z = 0.18 * Math.sin(t * 1.25) * (0.4 + 0.6 * sitK);
  F.tail.rotation.x = 0.08 * Math.sin(t * 0.9) + (1 - sitK) * 0.25 * bob * 40;
}

// ============================================================ SPARROWS + CROW
const PERCHES = [
  [8.88, 6.24, 12.7],
  [11.12, 6.24, 12.7],
  [8.06, 3.10, 8.4],
  [11.94, 3.10, 8.4],
  [-9.1, 1.32, 13.1],
  [4.15, 1.30, 3.3],
  [3.20, 4.27, -6.14],
  [2.15, 4.27, -6.2],
  [5.55, 1.17, 13.36],
];

function buildBird(parent, scale, white) {
  const g = group(parent, 0, 0, 0, 0, 'bird');
  g.scale.setScalar(scale);
  const bodyC = white ? T(0x4a464e) : T(0x9b6a45), belly = white ? T(0x5e5a62) : T(0xefe2c8), dark = white ? T(0x2c2a30) : T(0x6a4a30);
  add(g, new THREE.SphereGeometry(1, 9, 7), bodyC, 0, 0, 0, { sx: 0.075, sy: 0.07, sz: 0.1, ol: 1.1 });
  add(g, new THREE.SphereGeometry(1, 8, 6), belly, 0, -0.025, 0.035, { sx: 0.06, sy: 0.052, sz: 0.065, ol: false, cast: false });
  add(g, new THREE.SphereGeometry(1, 8, 6), dark, 0, 0.075, 0.07, { sx: 0.052, sy: 0.05, sz: 0.052, ol: 1.0 });
  cone(g, 0.016, 0.045, T(0xe0a040), 0, 0.065, 0.13, { rx: Math.PI / 2, seg: 5, ol: false, cast: false });
  sph(g, 0.009, T(0x241f24), -0.032, 0.088, 0.105, { seg: 5, ol: false, cast: false });
  sph(g, 0.009, T(0x241f24), 0.032, 0.088, 0.105, { seg: 5, ol: false, cast: false });
  box(g, 0.05, 0.016, 0.1, dark, 0, 0.01, -0.125, { rx: 0.35, ol: 1.0, cast: false });
  const wl = group(g, -0.055, 0.02, 0.0, 0);
  box(wl, 0.16, 0.012, 0.1, bodyC, -0.075, 0, -0.01, { ol: 1.0, cast: false });
  const wr = group(g, 0.055, 0.02, 0.0, 0);
  box(wr, 0.16, 0.012, 0.1, bodyC, 0.075, 0, -0.01, { ol: 1.0, cast: false });
  return { g, wl, wr };
}

function buildBirds(scene) {
  const birds = [];
  for (let i = 0; i < 5; i++) {
    const b = buildBird(scene, 1, false);
    birds.push({
      ...b,
      kind: i < 3 ? 'gust' : 'free',
      i,
      period: i < 3 ? 24 : (i === 3 ? 11.0 : 15.5),
      flyT: i < 3 ? 3.2 : 2.5,
      off: i === 3 ? 2.2 : 4.7,
      ph: i * 1.73,
    });
  }
  const crow = buildBird(scene, 2.1, true);
  return { birds, crow };
}

function updateBirds(B, t, cam) {
  for (const b of B.birds) {
    const n = PERCHES.length;
    let cycleStart, flyStart, flyDur, idxA, idxB, u;
    if (b.kind === 'gust') {
      const k = Math.floor((t - GUST_START) / 24);
      cycleStart = GUST_START + k * 24;
      flyStart = cycleStart + 0.8 + b.i * 0.28;
      flyDur = b.flyT;
      idxA = ((b.i * 3 + k * 2) % n + n) % n;
      idxB = (idxA + 2) % n;
      u = t;
    } else {
      const P = b.period;
      const k = Math.floor((t + b.off) / P);
      cycleStart = k * P - b.off;
      flyDur = b.flyT;
      flyStart = cycleStart + P - flyDur;
      idxA = ((b.i * 3 + 1 + k) % n + n) % n;
      idxB = ((b.i * 3 + 2 + k) % n + n) % n;
      u = t;
    }
    const pa = PERCHES[idxA], pb = PERCHES[idxB];
    let x, y, z, yaw, flap, pitch = 0, flying = false, f = 0;
    if (u >= flyStart && u < flyStart + flyDur) {
      flying = true;
      f = (u - flyStart) / flyDur;
      const e = f * f * (3 - 2 * f);
      x = lerp(pa[0], pb[0], e); z = lerp(pa[2], pb[2], e);
      const dist = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]);
      const g = b.kind === 'gust' ? gustAt(t, 1.0 + b.i * 0.25) : 0;
      y = lerp(pa[1], pb[1], e) + Math.sin(Math.PI * f) * (0.55 + dist * 0.12 + g * 1.6);
      yaw = Math.atan2(pb[0] - pa[0], pb[2] - pa[2]) + Math.sin(Math.PI * f) * 0.4;
      flap = Math.sin(u * 38 + b.ph) * 1.15;
      pitch = 0.35 * Math.sin(Math.PI * f);
    } else {
      // sitting at a perch (after the fly window -> destination, before -> origin)
      const after = u >= flyStart + flyDur;
      const kNow = Math.floor((t - GUST_START) / 24);
      let p;
      if (b.kind === 'gust') {
        // before fly within this cycle sits at idxA, after at idxB
        p = after ? pb : pa;
      } else {
        p = after ? pb : pa;
      }
      x = p[0] + 0.05 * Math.sin(t * 0.6 + b.ph); z = p[2] + 0.04 * Math.cos(t * 0.5 + b.ph);
      const hop = Math.pow(Math.max(0, Math.sin(t * 1.1 + b.ph)), 6);
      const peck = Math.pow(Math.max(0, Math.sin(t * 0.83 + b.ph * 2.1)), 8);
      y = p[1] + hop * 0.045;
      yaw = 2.2 * Math.sin(t * 0.23 + b.ph) * 0.6;
      pitch = peck * 0.55;
      flap = 0.12 + 0.1 * hop;
      // camera approach -> flutter off a little way
      const d = Math.hypot(cam.x - x, cam.y - y, cam.z - z);
      const scare = 1 - sstep(2.2, 3.6, d);
      if (scare > 0.02) {
        const dx = x - cam.x, dz = z - cam.z, dl = Math.hypot(dx, dz) || 1;
        x += (dx / dl) * 1.1 * scare; z += (dz / dl) * 1.1 * scare;
        y += Math.sin(scare * Math.PI) * 0.9 + 0.12 * scare;
        flap = Math.sin(t * 42 + b.ph) * 1.1 * scare + flap * (1 - scare);
        yaw = Math.atan2(dx, dz);
        pitch = -0.25 * scare;
        flying = true;
      }
    }
    b.g.position.set(x, y, z);
    b.g.rotation.set(pitch, yaw, 0, 'YXZ');
    b.wl.rotation.z = -flap; b.wr.rotation.z = flap;
    b.g.visible = true;
  }
  // crow crossing the sky every 36s
  {
    const P = 36, T0 = 20, DUR = 9;
    const u = (((t - T0) % P) + P) % P;
    const c = B.crow;
    if (u < DUR) {
      const f = u / DUR;
      const p0 = [21, 12.5, 18], p1 = [-21, 15.5, -16];
      const e = f;
      c.g.visible = true;
      c.g.position.set(lerp(p0[0], p1[0], e), lerp(p0[1], p1[1], e) + Math.sin(e * Math.PI) * 1.4, lerp(p0[2], p1[2], e));
      c.g.rotation.set(-0.1, Math.atan2(p1[0] - p0[0], p1[2] - p0[2]), 0, 'YXZ');
      const fl = Math.sin(u * 13.5) * 0.85;
      c.wl.rotation.z = -fl; c.wr.rotation.z = fl;
    } else {
      c.g.visible = false;
    }
  }
}

// ============================================================ entry
export function buildAnimals(scene) {
  const cat = buildCat(scene);
  const fox = buildFox(scene);
  const birds = buildBirds(scene);
  return {
    update(t, camera) {
      const cam = camera.position;
      updateCat(cat, t, cam);
      updateFox(fox, t, cam);
      updateBirds(birds, t, cam);
    },
  };
}
