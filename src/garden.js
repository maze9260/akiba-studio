import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, torus, lathe, group, instanced, canvasTex, basic, rng } from './core.js';
import { stoneLantern, curvedRoofGeo, tileRoofMat } from './shrine.js';
import { maple, pine, persimmon, bush, pampas, spiderLilyCluster, mossMound, limb, blob, leafMapleGeo, leafGinkgoGeo, leafRoundGeo, mushroom } from './plants.js';

export const gardenRefs = {
  shishio: null,
  shishioDrip: null,
  goldfish: [],
  pinwheels: [],
  vat: null,
  stream: { mat: null, tex: null, len: 0 },
  ripples: [],
  hangLantern: null,
  sweetPotato: [-2.85, 0.26, -2.92],
  bridgePts: { a: [-1.9, 3.63], b: [-0.08, 4.98] },
  shishioPos: [0.65, 4.3],
};

// ---------------- stream ----------------
const STREAM_PTS = [
  [3.05, -4.55], [3.0, -3.4], [2.7, -1.9], [2.05, -0.15], [1.1, 1.75], [-0.15, 3.45], [-1.45, 4.8], [-2.3, 5.95], [-2.54, 6.78],
];

function nearStream(x, z, d = 0.85) {
  const P0 = STREAM_PTS;
  for (let i = 0; i < P0.length - 1; i++) {
    const ax = P0[i][0], az = P0[i][1], bx = P0[i + 1][0], bz = P0[i + 1][1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < d) return true;
  }
  return false;
}

function flowTex() {
  const t = canvasTex(64, 256, (ctx, w, h) => {
    const r = rng(51);
    ctx.fillStyle = '#7fd2ee'; ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, len = 20 + r() * 60;
      ctx.strokeStyle = r() > 0.35 ? 'rgba(240,253,255,0.62)' : 'rgba(210,242,252,0.5)';
      ctx.lineWidth = 1.5 + r() * 2.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (r() - 0.5) * 6, y + len / 2, x, y + len); ctx.stroke();
    }
    for (let i = 0; i < 22; i++) { ctx.fillStyle = 'rgba(70,170,210,0.32)'; ctx.beginPath(); ctx.arc(r() * w, r() * h, 2 + r() * 3, 0, 7); ctx.fill(); }
    for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(r() * w, r() * h, 1 + r() * 1.6, 0, 7); ctx.fill(); }
  }, { repeat: [1, 1] });
  return t;
}

function streamWidth(t) { return 0.66 + 0.34 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5); }

function buildStream(g) {
  const curve = new THREE.CatmullRomCurve3(STREAM_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
  const N = 36;
  const S = [];
  for (let i = 0; i <= N; i++) S.push(curve.getPoint(i / N));
  const frames = S.map((p, i) => {
    const p0 = S[Math.max(0, i - 1)], p1 = S[Math.min(N, i + 1)];
    const tx = p1.x - p0.x, tz = p1.z - p0.z, tl = Math.hypot(tx, tz) || 1;
    return { nx: -tz / tl, nz: tx / tl };
  });
  function ribbon(halfAdd, y) {
    const pos = [], uv = [], idx = [];
    let dist = 0;
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = S[i], f = frames[i];
      if (i > 0) dist += Math.hypot(p.x - S[i - 1].x, p.z - S[i - 1].z);
      const w = streamWidth(t) + halfAdd;
      pos.push(p.x + f.nx * w / 2, y, p.z + f.nz * w / 2, p.x - f.nx * w / 2, y, p.z - f.nz * w / 2);
      uv.push(0, dist / 2.6, 1, dist / 2.6);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return { geo, dist };
  }
  const bed = ribbon(0.34, 0.075);
  add(g, bed.geo, T(0x8e8371, { side: THREE.DoubleSide }), 0, 0, 0, { ol: false, cast: false });
  const wat = ribbon(0, 0.115);
  const ft = flowTex();
  const wm = new THREE.MeshBasicMaterial({ map: ft, color: 0xffffff, side: THREE.DoubleSide });
  add(g, wat.geo, wm, 0, 0, 0, { ol: false, cast: false, recv: false });
  gardenRefs.stream = { mat: wm, tex: ft, len: wat.dist };

  // pebbles + boulders + bank tufts
  const r = rng(414);
  const pebA = [], pebB = [], pebC = [], tufts = [];
  for (let i = 0; i < 96; i++) {
    const k = r(), fi = k * N, i0 = Math.floor(fi), i1 = Math.min(N, i0 + 1), fr = fi - i0;
    const p = S[i0].clone().lerp(S[i1], fr);
    const f = frames[i0];
    const side = r() > 0.5 ? 1 : -1;
    const off = streamWidth(k) / 2 + 0.02 + r() * 0.24;
    const px = p.x + f.nx * off * side, pz = p.z + f.nz * off * side;
    const s = 0.07 + r() * 0.13;
    const it = { p: [px, 0.03 + s * 0.35, pz], r: [r() * 3, r() * 3, r() * 3], s: [s, s * (0.6 + r() * 0.3), s * (0.8 + r() * 0.4)] };
    (i % 3 === 0 ? pebA : i % 3 === 1 ? pebB : pebC).push(it);
    if (i % 2 === 0) {
      const off2 = streamWidth(k) / 2 + 0.1 + r() * 0.22;
      tufts.push({ p: [p.x + f.nx * off2 * side, 0.12, p.z + f.nz * off2 * side], r: [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5], s: [0.8 + r() * 0.5, 0.7 + r() * 0.6, 0.8 + r() * 0.5] });
    }
  }
  const pebGeo = new THREE.DodecahedronGeometry(1, 0);
  instanced(g, pebGeo, P.stone, pebA, { ol: 1.2 });
  instanced(g, pebGeo, P.stoneDark, pebB, { ol: 1.2 });
  instanced(g, pebGeo, P.stoneLight, pebC, { ol: 1.2 });
  instanced(g, new THREE.ConeGeometry(0.06, 0.28, 4), P.mossLight, tufts, { ol: false, cast: false });

  // boulders along banks & waterfall foot
  const boulders = [
    [2.62, -4.42, 0.36, 0.3, 0.3, P.stoneDark], [3.5, -4.36, 0.3, 0.26, 0.28, P.stone],
    [2.82, -4.16, 0.2, 0.16, 0.18, P.stoneDeep], [3.3, -4.1, 0.16, 0.13, 0.15, P.stoneLight],
    [2.32, -2.55, 0.3, 0.24, 0.28, P.stone], [3.42, -2.25, 0.28, 0.2, 0.24, P.stoneDark],
    [1.42, 0.42, 0.28, 0.22, 0.26, P.stoneDark], [2.52, 0.72, 0.24, 0.18, 0.2, P.stone],
    [0.2, 3.62, 0.28, 0.22, 0.24, P.stone], [0.95, 2.48, 0.22, 0.16, 0.2, P.stoneDark],
    [-2.72, 5.25, 0.26, 0.2, 0.24, P.stoneDark], [-2.95, 6.35, 0.24, 0.18, 0.22, P.stone],
  ];
  for (const [x, z, sx, sy, sz, c] of boulders) {
    add(g, pebGeo, T(c), x, sy * 0.55, z, { sx, sy, sz, ry: x * 2.1, ol: 1.5 });
    mossMound(g, x + 0.12, 0.02, z - 0.1, 0.3, P.mossDark);
  }
  // waterfall foot ripples
  for (const [x, z, rad] of [[3.05, -4.34, 0.26], [3.05, -4.06, 0.17], [3.05, -3.82, 0.11]]) {
    const rp = torus(g, rad, 0.022, basic(0xecfbff, { transparent: true, opacity: 0.8, depthWrite: false }), x, 0.13, z, { rx: Math.PI / 2, seg: 20, rseg: 5, ol: false, cast: false, recv: false });
    gardenRefs.ripples.push(rp);
  }
}

// ---------------- shishiodoshi ----------------
function buildShishiodoshi(g) {
  const s = group(g, 0.65, 0, 4.15, -0.25, 'shishiodoshi');
  box(s, 0.16, 0.1, 0.62, T(P.stoneDark), -0.15, 0.05, 0, { ol: 1.3 });
  box(s, 0.16, 0.1, 0.62, T(P.stoneDark), 0.15, 0.05, 0, { ol: 1.3 });
  for (const sx of [-0.15, 0.15]) box(s, 0.075, 0.72, 0.075, P.bambooDark, sx, 0.36, 0, { ol: 1.3 });
  cyl(s, 0.032, 0.032, 0.42, T(P.woodDark), 0, 0.6, 0, { rz: Math.PI / 2, seg: 8, ol: 1.2 });
  const piv = group(s, 0, 0.6, 0, 0, 'shishio-pivot');
  cyl(piv, 0.085, 0.09, 1.32, P.bamboo, 0, 0, 0.14, { rx: Math.PI / 2, seg: 10, ol: 1.5 });
  for (const zz of [-0.25, 0.12, 0.5]) torus(piv, 0.092, 0.014, P.bambooDark, 0, 0, zz, { seg: 10, rseg: 5, ol: false });
  // lighter cut mouth at upstream (-z) end
  cyl(piv, 0.078, 0.078, 0.02, T(P.bambooLight), 0, 0, -0.515, { rx: Math.PI / 2, seg: 10, ol: 1.2 });
  piv.rotation.x = 0.24;
  // spout stake + arm
  box(s, 0.06, 0.96, 0.06, P.bambooDark, 0.34, 0.48, -0.64, { ol: 1.3 });
  limb(s, [0.34, 0.93, -0.64], [0.04, 0.88, -0.5], 0.036, 0.03, P.bamboo, { ol: 1.3 });
  const drip = cyl(s, 0.012, 0.012, 0.3, basic(0xd6f4fc, { transparent: true, opacity: 0.8 }), 0.03, 0.7, -0.48, { ol: false, cast: false, recv: false });
  gardenRefs.shishioDrip = drip;
  // striking stone
  add(s, new THREE.DodecahedronGeometry(1, 0), T(P.stone), 0, 0.2, 0.88, { sx: 0.27, sy: 0.2, sz: 0.23, ry: 0.5, ol: 1.5 });
  mossMound(s, 0.1, 0.04, 0.95, 0.26, P.mossDark);
  gardenRefs.shishio = piv;
}

// ---------------- tsukubai (stone basin + ladle) ----------------
function buildTsukubai(g) {
  const t = group(g, 0.55, 0, 1.15, 0.3, 'tsukubai');
  cyl(t, 0.36, 0.43, 0.36, T(P.stoneDark), 0, 0.18, 0, { seg: 12, ol: 1.5 });
  torus(t, 0.3, 0.055, T(P.stone), 0, 0.36, 0, { rx: Math.PI / 2, seg: 16, rseg: 6, ol: 1.3 });
  add(t, new THREE.CircleGeometry(0.27, 16), basic(0x3f9fc4), 0, 0.345, 0, { rx: -Math.PI / 2, cast: false, recv: false });
  const pebGeo = new THREE.DodecahedronGeometry(1, 0);
  for (const [px, pz, s2, c] of [[0.44, 0.16, 0.12, P.stone], [-0.34, 0.36, 0.1, P.stoneLight], [-0.3, -0.38, 0.13, P.stoneDark], [0.32, -0.4, 0.09, P.stone]]) {
    add(t, pebGeo, T(c), px, s2 * 0.6, pz, { sx: s2 * 1.2, sy: s2 * 0.8, sz: s2, ry: px * 3, ol: 1.3 });
  }
  cyl(t, 0.045, 0.05, 0.62, P.bambooDark, -0.54, 0.31, -0.3, { seg: 8, ol: 1.3 });
  limb(t, [-0.54, 0.6, -0.3], [0.02, 0.53, -0.07], 0.03, 0.028, P.bamboo, { ol: 1.3 });
  cyl(t, 0.012, 0.012, 0.16, basic(0xd6f4fc, { transparent: true, opacity: 0.82 }), 0.02, 0.44, -0.06, { ol: false, cast: false, recv: false });
  const lad = group(t, 0.02, 0.415, 0.1, 0.6);
  cyl(lad, 0.014, 0.014, 0.66, P.bambooLight, 0.12, 0.02, 0, { rz: Math.PI / 2, seg: 6, ol: 1.1 });
  cyl(lad, 0.055, 0.05, 0.09, P.bambooLight, 0.47, 0.045, 0, { seg: 10, ol: 1.2 });
}

// ---------------- vermilion arch bridge ----------------
function buildBridge(g) {
  const b = group(g, -1.0, 0, 4.3, -0.636, 'bridge');
  const yAt = (x) => 0.3 + 0.22 * (1 - (x / 1.12) * (x / 1.12));
  const tilt = (x) => Math.atan(-0.44 * x / 1.2544) * 0.8;
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.26;
    box(b, 0.245, 0.055, 0.92, i % 2 ? P.woodMid : P.woodLight, x, yAt(x), 0, { rz: tilt(x), ol: 1.4 });
  }
  for (const sz of [-0.4, 0.4]) {
    for (const x of [-0.9, -0.45, 0, 0.45, 0.9]) {
      box(b, 0.52, 0.1, 0.07, P.vermilion, x, yAt(x) - 0.075, sz, { rz: tilt(x), ol: 1.4 });
    }
    for (const x of [-1.0, -0.34, 0.34, 1.0]) {
      const big = Math.abs(x) > 0.9;
      const h = big ? 0.54 : 0.46;
      box(b, big ? 0.085 : 0.06, h, big ? 0.085 : 0.06, P.vermilionDeep, x, yAt(x) + h / 2, sz, { ol: 1.4 });
      sph(b, big ? 0.055 : 0.045, P.gold, x, yAt(x) + h + 0.04, sz, { seg: 8, ol: 1.2 });
      if (big) cone(b, 0.045, 0.09, P.vermilionDeep, x, yAt(x) + h + 0.13, sz, { seg: 8, ol: 1.1 });
    }
    for (const x of [-0.67, 0, 0.67]) {
      box(b, 0.72, 0.055, 0.06, P.vermilion, x, yAt(x) + 0.5, sz, { rz: tilt(x), ol: 1.4 });
    }
  }
  add(b, new THREE.DodecahedronGeometry(1, 0), T(P.stoneDark), -1.14, 0.16, 0.36, { sx: 0.3, sy: 0.22, sz: 0.28, ol: 1.4 });
  add(b, new THREE.DodecahedronGeometry(1, 0), T(P.stoneDark), 1.14, 0.16, 0.36, { sx: 0.3, sy: 0.22, sz: 0.28, ol: 1.4 });
  add(b, new THREE.DodecahedronGeometry(1, 0), T(P.stone), -1.14, 0.16, -0.36, { sx: 0.3, sy: 0.22, sz: 0.28, ry: 1, ol: 1.4 });
  add(b, new THREE.DodecahedronGeometry(1, 0), T(P.stone), 1.14, 0.16, -0.36, { sx: 0.3, sy: 0.22, sz: 0.28, ry: 2, ol: 1.4 });
}

// ---------------- stepping stones ----------------
const stoneCols = [P.stone, P.stoneLight, P.stone, 0xb9b2a0, P.stoneLight, P.stoneDark];
function steppingStones(g, pts, seed = 1) {
  const r = rng(seed * 73 + 5);
  pts.forEach(([x, z, rad = 0.3], i) => {
    const rr = rad * (0.9 + r() * 0.25);
    cyl(g, rr, rr * 1.06, 0.09, T(stoneCols[i % stoneCols.length]), x, 0.045, z, { seg: 9, ol: 1.3, sx: 0.94 + r() * 0.22, sz: 0.82 + r() * 0.26, ry: r() * 3 });
    if (i % 3 === 1) mossMound(g, x + rr * 0.85, 0.01, z + (r() - 0.5) * 0.4, 0.2, P.mossDark);
  });
}

// ---------------- jizo row ----------------
function buildJizo(g) {
  const hatCols = [P.clothRed, null, P.clothYellow, P.clothBlue, null];
  const xs = [4.72, 5.12, 5.52, 5.92, 6.32];
  const stL = T(P.stoneLight), stD = T(P.stoneDark);
  xs.forEach((x, i) => {
    const z = 4.06 + (i % 2) * 0.06;
    const j = group(g, x, 0, z, (i - 2) * -0.07);
    box(j, 0.3, 0.08, 0.26, stD, 0, 0.04, 0, { ol: 1.3 });
    cyl(j, 0.1, 0.13, 0.3, stL, 0, 0.27, 0, { seg: 10, ol: 1.4 });
    sph(j, 0.095, stL, 0, 0.49, 0, { seg: 10, ol: 1.4 });
    sph(j, 0.036, stL, 0, 0.31, 0.11, { seg: 6, ol: 1.0 });
    box(j, 0.21, 0.17, 0.03, P.clothRed, 0, 0.34, 0.105, { ol: 1.2 });
    box(j, 0.05, 0.03, 0.04, P.clothRed, 0, 0.43, 0.09, { ol: false });
    if (hatCols[i]) {
      add(j, new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), T(hatCols[i]), 0, 0.53, 0, { ol: 1.3 });
      torus(j, 0.098, 0.027, T(hatCols[i]), 0, 0.54, 0, { rx: Math.PI / 2, seg: 12, rseg: 6, ol: 1.1 });
      sph(j, 0.035, P.white, 0, 0.65, 0, { seg: 6, ol: 1.1 });
    }
    if (i % 2 === 0) sph(j, 0.05, P.persimmon, 0.09, 0.13, 0.15, { seg: 8, ol: 1.1 });
    else cyl(j, 0.03, 0.03, 0.012, P.brass, -0.08, 0.086, 0.15, { seg: 8, ol: false });
  });
}

// ---------------- pinwheel ----------------
function pinwheel(parent, x, y, z, color, ry = 0, s = 1) {
  const g = group(parent, x, y, z, ry);
  cyl(g, 0.012 * s, 0.015 * s, 0.6 * s, P.bambooLight, 0, 0.3 * s, 0, { seg: 5, ol: false });
  const head = group(g, 0, 0.6 * s, 0.02, 0, 'pw-head');
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + 0.3;
    box(head, 0.16 * s, 0.085 * s, 0.012, k % 2 ? P.white : color, Math.cos(a) * 0.075 * s, Math.sin(a) * 0.075 * s, 0.01, { rz: a + 0.55, ol: 1.0 });
  }
  sph(head, 0.022 * s, P.brass, 0, 0, 0.02, { seg: 6, ol: false });
  gardenRefs.pinwheels.push({ g: head, ph: gardenRefs.pinwheels.length * 1.37, sp: 1.5 + (gardenRefs.pinwheels.length % 3) * 0.5 });
  return head;
}

function buildPinwheelRack(g) {
  const rk = group(g, 6.98, 0, 6.6, 0.1, 'pinwheels');
  for (const sx of [-0.98, 0.98]) {
    box(rk, 0.09, 1.86, 0.09, P.woodDark, sx, 0.93, 0, { ol: 1.4 });
    box(rk, 0.16, 0.05, 0.16, P.wood, sx, 1.88, 0, { ol: 1.2 });
  }
  box(rk, 2.0, 0.06, 0.06, P.woodDark, 0, 0.3, 0, { ol: 1.2 });
  const bars = [[1.62, 5], [1.18, 5], [0.74, 4]];
  const pal = [P.vermilion, P.flowerYellow, P.clothPink, P.clothBlue, P.flowerOrange, P.clothPurple, P.flowerYellow, P.clothRed];
  let idx = 0;
  for (const [by, cnt] of bars) {
    box(rk, 2.06, 0.06, 0.07, P.wood, 0, by, 0, { ol: 1.3 });
    for (let i = 0; i < cnt; i++) {
      const x = (i - (cnt - 1) / 2) * (1.72 / (cnt - 1));
      pinwheel(rk, x, by + 0.04, 0.06, pal[idx % pal.length], 0, 1.0);
      idx++;
    }
  }
  // two extra pinwheels stuck by the jizo row
  pinwheel(g, 4.45, 0, 4.28, P.vermilion, 0.15, 0.8);
  pinwheel(g, 6.62, 0, 4.32, P.flowerYellow, -0.1, 0.8);
}

// ---------------- fence / gate / mailbox / bicycle ----------------
function fenceRun(g, x0, z0, x1, z1, h = 1.18) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
  const f = group(g, x0, 0, z0, Math.atan2(-dz, dx), 'fence');
  const n = Math.max(1, Math.round(len / 1.12));
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * len;
    box(f, 0.11, h + 0.12, 0.11, P.woodDark, x, (h + 0.12) / 2, 0, { ol: 1.4 });
    box(f, 0.16, 0.045, 0.16, P.wood, x, h + 0.145, 0, { ol: 1.2 });
  }
  box(f, len, 0.07, 0.06, P.wood, len / 2, h - 0.02, 0, { ol: 1.4 });
  box(f, len, 0.06, 0.05, P.wood, len / 2, 0.28, 0, { ol: 1.3 });
  const sl = [];
  const cnt = Math.floor(len / 0.165);
  for (let i = 0; i < cnt; i++) {
    const x = 0.1 + i * ((len - 0.2) / (cnt - 1));
    if (Math.abs(x - Math.round(x / (len / n)) * (len / n)) < 0.08) continue;
    sl.push({ p: [x, 0.08 + h * 0.84 / 2, 0], s: [1, 0.82 + ((i * 37) % 11) * 0.02, 1] });
  }
  instanced(f, new THREE.BoxGeometry(0.088, h * 0.84, 0.028), P.woodLight, sl, { ol: 1.2 });
}

function buildGate(g) {
  const dg = group(g, -10.6, 0, 14.35, 0, 'garden-gate');
  const st = T(P.stone);
  for (const sx of [-1.15, 1.15]) {
    box(dg, 0.36, 0.2, 0.36, st, sx, 0.1, 0, { ol: 1.5 });
    box(dg, 0.2, 2.3, 0.2, P.woodDark, sx, 1.35, 0, { ol: 1.6 });
  }
  box(dg, 2.96, 0.16, 0.22, P.wood, 0, 2.52, 0, { ol: 1.5 });
  box(dg, 2.56, 0.12, 0.14, P.woodDark, 0, 2.04, 0, { ol: 1.4 });
  add(dg, curvedRoofGeo(3.34, 1.22, 0.3, 0.09, 0.2, 7), tileRoofMat(), 0, 2.63, 0, { ol: 1.6 });
  box(dg, 3.12, 0.085, 0.15, P.tileDark, 0, 2.94, 0, { ol: 1.4 });
  box(dg, 0.1, 0.1, 0.17, P.tileDark, -1.56, 2.94, 0, { ol: 1.2 });
  box(dg, 0.1, 0.1, 0.17, P.tileDark, 1.56, 2.94, 0, { ol: 1.2 });
  // plaque
  const signTex = canvasTex(128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#b8834f'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6b4426'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#33231e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 76px "Yu Mincho", "MS Mincho", "SimSun", serif';
    ctx.fillText('秋', w / 2, 58); ctx.fillText('庭', w / 2, 136);
  });
  box(dg, 0.44, 0.64, 0.035, P.woodDark, 0, 2.28, 0.1, { ol: 1.3 });
  plane(dg, 0.37, 0.56, basic(0xffffff, { map: signTex }), 0, 2.28, 0.12, { ol: false });
  // doors (open inward)
  const door = (hx, ry, flip) => {
    const hg = group(dg, hx, 0, 0, ry);
    const w = P.woodMid, d = P.wood;
    box(hg, 0.07, 1.72, 0.05, d, 0.045, 0.9, 0, { ol: 1.3 });
    box(hg, 0.07, 1.72, 0.05, d, 0.87, 0.9, 0, { ol: 1.3 });
    box(hg, 0.9, 0.09, 0.05, d, 0.46, 0.1, 0, { ol: 1.3 });
    box(hg, 0.9, 0.09, 0.05, d, 0.46, 1.71, 0, { ol: 1.3 });
    box(hg, 0.86, 0.07, 0.045, d, 0.46, 0.95, 0, { ol: 1.2 });
    for (let k = 0; k < 5; k++) box(hg, 0.075, 1.56, 0.03, w, 0.19 + k * 0.13, 0.9, 0, { ol: 1.1 });
    box(hg, 0.22, 0.05, 0.06, P.brass, 0.76, 0.92, 0, { ol: 1.0 });
    return hg;
  };
  door(-1.05, 1.85);
  door(1.05, Math.PI - 1.42);
  // little hanging lantern under the tie beam
  const hl = group(dg, 0.62, 1.98, 0.06, 0);
  cyl(hl, 0.012, 0.012, 0.16, P.woodDark, 0, -0.06, 0, { seg: 5, ol: false });
  cyl(hl, 0.11, 0.11, 0.22, P.paperWarm, 0, -0.26, 0, { seg: 10, ol: 1.3 });
  cyl(hl, 0.07, 0.07, 0.035, P.woodDark, 0, -0.14, 0, { seg: 8, ol: 1.0 });
  cyl(hl, 0.07, 0.07, 0.035, P.woodDark, 0, -0.385, 0, { seg: 8, ol: 1.0 });
  gardenRefs.hangLantern = hl;
  // threshold slab
  box(dg, 1.94, 0.07, 0.42, T(P.stoneLight), 0, 0.035, 0, { ol: 1.4 });

  // fences: front-left, front-right, left side return
  fenceRun(g, -14.92, 14.82, -11.86, 14.82);
  fenceRun(g, -9.34, 14.82, -6.32, 14.82);
  fenceRun(g, -14.86, 14.76, -14.86, 5.6);
  // short return behind gate right
  fenceRun(g, -6.38, 14.8, -6.38, 13.4, 1.1);

  // mailbox
  const mb = group(g, -8.5, 0, 13.95, -0.2, 'mailbox');
  box(mb, 0.35, 0.1, 0.35, st, 0, 0.05, 0, { ol: 1.4 });
  box(mb, 0.09, 0.95, 0.09, P.woodDark, 0, 0.55, 0, { ol: 1.4 });
  box(mb, 0.44, 0.32, 0.3, P.vermilion, 0, 1.14, 0, { ol: 1.6 });
  add(mb, new THREE.CylinderGeometry(0.15, 0.15, 0.44, 12, 1, false, 0, Math.PI), T(P.vermilion), 0, 1.3, 0, { rz: Math.PI / 2, rx: -Math.PI / 2, ol: 1.5 });
  box(mb, 0.3, 0.03, 0.02, P.ink, 0, 1.24, 0.15, { ol: false });
  box(mb, 0.2, 0.1, 0.02, P.white, 0, 1.1, 0.155, { ol: false });
}

function buildBicycle(g) {
  const outer = group(g, -12.55, 0, 14.18, 0.14, 'bicycle');
  const b = group(outer, 0, 0, 0, 0);
  b.rotation.x = 0.16;
  const frame = T(0x4d7f86);
  const tire = T(0x3a3340);
  const wheel = (x) => {
    torus(b, 0.33, 0.036, tire, x, 0.365, 0, { seg: 20, rseg: 6, ol: 1.3 });
    cyl(b, 0.045, 0.045, 0.07, P.brass, x, 0.365, 0, { rx: Math.PI / 2, seg: 8, ol: 1.1 });
    for (let k = 0; k < 3; k++) box(b, 0.62, 0.014, 0.012, P.stoneLight, x, 0.365, 0, { rz: k * Math.PI / 3, ol: false, cast: false });
    torus(b, 0.375, 0.024, T(0x46608a), x, 0.365, 0, { seg: 14, rseg: 5, arc: 1.9, rz: x > 0 ? 0.55 : 0.75, ol: 1.1 });
  };
  wheel(-0.54); wheel(0.54);
  limb(b, [-0.54, 0.365, 0], [-0.08, 0.32, 0], 0.022, 0.022, frame, { ol: 1.1 });
  limb(b, [-0.54, 0.365, 0], [-0.26, 0.84, 0], 0.02, 0.02, frame, { ol: 1.1 });
  limb(b, [-0.08, 0.32, 0], [-0.27, 0.9, 0], 0.024, 0.022, frame, { ol: 1.1 });
  limb(b, [-0.08, 0.32, 0], [0.4, 0.7, 0], 0.026, 0.024, frame, { ol: 1.1 });
  limb(b, [-0.24, 0.84, 0], [0.37, 0.9, 0], 0.024, 0.022, frame, { ol: 1.1 });
  limb(b, [0.41, 0.7, 0], [0.54, 0.365, 0], 0.024, 0.02, frame, { ol: 1.1 });
  limb(b, [0.37, 0.9, 0], [0.33, 1.06, 0], 0.02, 0.018, P.stoneLight, { ol: 1.1 });
  cyl(b, 0.018, 0.018, 0.48, P.stoneLight, 0.33, 1.06, 0, { rz: Math.PI / 2, seg: 7, ol: 1.1 });
  cyl(b, 0.03, 0.03, 0.11, P.woodDark, 0.33, 1.06, 0.22, { rz: Math.PI / 2, seg: 7, ol: 1.0 });
  cyl(b, 0.03, 0.03, 0.11, P.woodDark, 0.33, 1.06, -0.22, { rz: Math.PI / 2, seg: 7, ol: 1.0 });
  box(b, 0.26, 0.055, 0.13, P.woodDark, -0.3, 0.94, 0, { ol: 1.3 });
  // basket with flowers
  box(b, 0.31, 0.23, 0.27, P.straw, 0.6, 0.84, 0, { ol: 1.3 });
  box(b, 0.33, 0.035, 0.29, T(0xb08a52), 0.6, 0.955, 0, { ol: 1.0 });
  const fl = [P.flowerYellow, P.flowerWhite, P.clothPink, P.flowerOrange, P.flowerYellow, P.clothPurple];
  fl.forEach((c, i) => blob(b, 0.51 + (i % 3) * 0.09, 1.02 + (i > 2 ? 0.05 : 0), -0.06 + ((i * 7) % 3) * 0.06, 0.075, 0.07, 0.075, c, 1.1));
  blob(b, 0.56, 1.0, 0.08, 0.09, 0.06, 0.08, P.moss, 1.0);
  // rear rack + kickstand
  box(b, 0.34, 0.025, 0.15, P.woodDark, -0.52, 0.76, 0, { ol: 1.1 });
  limb(b, [-0.38, 0.76, 0.05], [-0.5, 0.39, 0.05], 0.012, 0.012, P.stoneLight, { ol: false });
}

// ---------------- well ----------------
function buildWell(g) {
  const w = group(g, -13.05, 0, 11.55, 0, 'well');
  const st = T(P.stone), stL = T(P.stoneLight), stD = T(P.stoneDark);
  cyl(w, 0.72, 0.78, 0.86, st, 0, 0.43, 0, { seg: 12, ol: 1.7 });
  torus(w, 0.74, 0.075, stL, 0, 0.87, 0, { rx: Math.PI / 2, seg: 18, rseg: 6, ol: 1.4 });
  add(w, new THREE.CircleGeometry(0.64, 16), basic(0x2f6079), 0, 0.82, 0, { rx: -Math.PI / 2, cast: false, recv: false });
  // block seams
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3 + 0.25;
    box(w, 0.05, 0.84, 0.06, stD, Math.sin(a) * 0.75, 0.43, Math.cos(a) * 0.75, { ry: a, ol: false });
  }
  for (const sx of [-0.98, 0.98]) {
    box(w, 0.12, 2.05, 0.12, P.woodDark, sx, 1.1, 0, { ol: 1.5 });
  }
  box(w, 2.08, 0.1, 0.1, P.wood, 0, 2.06, 0, { ol: 1.4 });
  add(w, curvedRoofGeo(2.3, 1.42, 0.32, 0.085, 0.15, 7), tileRoofMat(), 0, 2.1, 0, { ol: 1.6 });
  box(w, 2.1, 0.08, 0.14, P.tileDark, 0, 2.45, 0, { ol: 1.3 });
  // windlass + crank + rope + bucket
  cyl(w, 0.075, 0.075, 1.86, P.wood, 0, 1.52, 0, { rz: Math.PI / 2, seg: 10, ol: 1.4 });
  for (const sx of [-0.28, 0, 0.28]) torus(w, 0.1, 0.028, P.rope, sx, 1.52, 0, { seg: 10, rseg: 5, ol: 1.0 });
  box(w, 0.05, 0.34, 0.06, P.woodDark, 1.06, 1.42, 0, { ol: 1.1 });
  cyl(w, 0.03, 0.03, 0.16, P.woodDark, 1.13, 1.26, 0, { rz: Math.PI / 2, seg: 7, ol: 1.1 });
  cyl(w, 0.022, 0.022, 0.55, P.rope, 0.05, 1.2, 0.04, { seg: 6, ol: 1.0 });
  const bk = group(w, 0.05, 0.98, 0.04, 0.4);
  cyl(bk, 0.155, 0.12, 0.28, P.woodMid, 0, 0, 0, { seg: 12, ol: 1.4 });
  torus(bk, 0.15, 0.022, P.woodDark, 0, 0.11, 0, { rx: Math.PI / 2, seg: 14, rseg: 5, ol: 1.1 });
  torus(bk, 0.135, 0.022, P.woodDark, 0, -0.09, 0, { rx: Math.PI / 2, seg: 14, rseg: 5, ol: 1.1 });
  torus(bk, 0.16, 0.018, P.rope, 0, 0.17, 0, { seg: 14, rseg: 5, arc: Math.PI, ol: 1.1 });
  // splash stones at well foot
  mossMound(w, 0.85, 0.02, 0.45, 0.3, P.moss);
  mossMound(w, -0.7, 0.02, 0.6, 0.25, P.mossDark);
}

// ---------------- karesansui ----------------
function zenTex() {
  return canvasTex(384, 768, (ctx, w, h) => {
    const g0 = ctx.createLinearGradient(0, 0, w, h);
    g0.addColorStop(0, '#f5f0e2'); g0.addColorStop(1, '#e7dfcc');
    ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    for (let x = 11; x < w; x += 22) {
      ctx.strokeStyle = 'rgba(160,146,122,0.55)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,253,246,0.72)'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(x + 3.2, 0); ctx.lineTo(x + 3.2, h); ctx.stroke();
    }
    const rocks = [[118, 178, 56], [286, 330, 40], [112, 520, 44], [272, 646, 28]];
    for (const [cx, cy, rr0] of rocks) {
      ctx.fillStyle = '#f1ebdb'; ctx.beginPath(); ctx.arc(cx, cy, rr0 + 80, 0, 7); ctx.fill();
      for (let r = rr0 + 10; r < rr0 + 80; r += 17) {
        ctx.strokeStyle = 'rgba(160,146,122,0.6)'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,253,246,0.78)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, cy, r + 3.2, 0, 7); ctx.stroke();
      }
      const gm = ctx.createRadialGradient(cx, cy, rr0 * 0.5, cx, cy, rr0 + 12);
      gm.addColorStop(0, '#7c9c4c'); gm.addColorStop(0.62, '#8cab5a'); gm.addColorStop(1, 'rgba(140,171,90,0)');
      ctx.fillStyle = gm; ctx.beginPath(); ctx.arc(cx, cy, rr0 + 12, 0, 7); ctx.fill();
    }
    const r = rng(88);
    for (let i = 0; i < 460; i++) { ctx.fillStyle = r() > 0.5 ? 'rgba(255,252,240,0.35)' : 'rgba(150,138,116,0.25)'; ctx.fillRect(r() * w, r() * h, 2, 2); }
  });
}

function buildKaresansui(g) {
  const X0 = -8.75, Z0 = 7.0, W = 2.6, D = 5.4;
  const cx = X0 + W / 2, cz = Z0 + D / 2;
  const ks = group(g, 0, 0, 0, 0, 'karesansui');
  plane(ks, W, D, T(0xffffff, { map: zenTex() }), cx, 0.135, cz, { rx: -Math.PI / 2 });
  // kerb
  const kc = T(P.stoneDark), kcL = T(P.stone);
  box(ks, 0.15, 0.17, D + 0.3, kc, X0 - 0.075, 0.085, cz, { ol: 1.5 });
  box(ks, 0.15, 0.17, D + 0.3, kc, X0 + W + 0.075, 0.085, cz, { ol: 1.5 });
  box(ks, W + 0.3, 0.17, 0.15, kc, cx, 0.085, Z0 - 0.075, { ol: 1.5 });
  box(ks, W + 0.3, 0.17, 0.15, kc, cx, 0.085, Z0 + D + 0.075, { ol: 1.5 });
  for (const [x, z] of [[X0 - 0.07, Z0 - 0.07], [X0 + W + 0.07, Z0 - 0.07], [X0 - 0.07, Z0 + D + 0.07], [X0 + W + 0.07, Z0 + D + 0.07]]) {
    box(ks, 0.24, 0.22, 0.24, kcL, x, 0.11, z, { ol: 1.5 });
  }
  // rocks (aligned with painted ring centres)
  const rocks = [[-7.95, 8.25, 0.47, 0.58, 0.4, P.stoneDark], [-6.81, 9.32, 0.34, 0.42, 0.3, P.stone], [-7.99, 10.66, 0.37, 0.5, 0.33, P.stoneDark], [-6.91, 11.54, 0.24, 0.3, 0.22, P.stone]];
  const geo = new THREE.DodecahedronGeometry(1, 0);
  rocks.forEach(([x, z, sx, sy, sz, c], i) => {
    add(ks, geo, T(c), x, 0.14 + sy * 0.48, z, { sx, sy, sz, ry: i * 1.3 + 0.4, ol: 1.6 });
    mossMound(ks, x + 0.1, 0.13, z - 0.08, Math.max(sx, sz) * 1.25, i % 2 ? P.mossDark : P.moss);
  });
  // fallen maple leaves on the sand
  const r = rng(57);
  const la = [], lb = [];
  for (let i = 0; i < 22; i++) {
    const it = { p: [X0 + 0.2 + r() * (W - 0.4), 0.15, Z0 + 0.2 + r() * (D - 0.4)], r: [(r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3], s: 0.62 + r() * 0.3 };
    (i % 2 ? la : lb).push(it);
  }
  instanced(ks, leafMapleGeo, P.mapleRed, la, { ol: false, cast: false });
  instanced(ks, leafMapleGeo, P.mapleOrange, lb, { ol: false, cast: false });
  // bamboo rake leaning on the front kerb
  const rk = group(ks, -8.15, 0.19, 12.32, 0.25);
  rk.rotation.z = -0.5;
  cyl(rk, 0.022, 0.026, 1.55, P.bambooLight, 0, 0.0, 0, { rz: Math.PI / 2, seg: 6, ol: 1.2 });
  box(rk, 0.05, 0.05, 0.52, P.bamboo, 0.78, -0.05, 0, { ol: 1.2 });
  for (let k = 0; k < 6; k++) box(rk, 0.02, 0.05, 0.03, P.bambooDark, 0.78, -0.09, -0.22 + k * 0.088, { ol: false });
}

// ---------------- bonsai rack ----------------
function bonsai(g, x, y, z, kind, seed, sc = 1) {
  const r = rng(seed * 41 + 3);
  const t = group(g, x, y, z, r() * 6.28);
  t.scale.setScalar(sc);
  const W = P.woodDark;
  if (kind === 'pine' || kind === 'cascade') {
    limb(t, [0, 0, 0], [0.09, 0.24, 0.03], 0.036, 0.028, W, { ol: 1.2 });
    if (kind === 'cascade') {
      limb(t, [0.09, 0.24, 0.03], [0.24, 0.3, 0.04], 0.028, 0.02, W, { ol: 1.2 });
      limb(t, [0.24, 0.3, 0.04], [0.34, 0.18, 0.05], 0.02, 0.014, W, { ol: 1.2 });
      blob(t, 0.38, 0.15, 0.05, 0.2, 0.08, 0.17, P.pine, 1.2);
      blob(t, 0.2, 0.36, 0.03, 0.2, 0.08, 0.17, P.pineDark, 1.2);
      blob(t, -0.08, 0.34, 0, 0.17, 0.075, 0.15, P.pine, 1.1);
    } else {
      limb(t, [0.09, 0.24, 0.03], [-0.06, 0.42, 0], 0.028, 0.02, W, { ol: 1.2 });
      limb(t, [0.06, 0.34, 0.02], [0.22, 0.4, 0.05], 0.02, 0.014, W, { ol: 1.1 });
      blob(t, -0.08, 0.5, 0, 0.25, 0.09, 0.21, P.pine, 1.3);
      blob(t, 0.22, 0.42, 0.05, 0.18, 0.075, 0.15, P.pineDark, 1.2);
      blob(t, -0.24, 0.37, -0.04, 0.16, 0.07, 0.14, P.pine, 1.1);
    }
  } else if (kind === 'shrub') {
    blob(t, 0, 0.2, 0, 0.24, 0.2, 0.22, P.moss, 1.3);
    blob(t, 0.12, 0.3, 0.05, 0.15, 0.13, 0.14, P.mossDark, 1.2);
    blob(t, -0.13, 0.16, -0.04, 0.14, 0.12, 0.13, P.mossLight, 1.1);
  } else {
    const tones = kind === 'mapleOrange' ? [P.mapleOrange, P.mapleDeep, P.mapleRed] : [P.mapleRed, P.mapleDeep, P.mapleOrange];
    limb(t, [0, 0, 0], [0.07, 0.3, 0.02], 0.032, 0.024, W, { ol: 1.2 });
    limb(t, [0.07, 0.3, 0.02], [-0.06, 0.44, 0], 0.024, 0.016, W, { ol: 1.2 });
    limb(t, [0.05, 0.34, 0.02], [0.2, 0.42, 0.04], 0.018, 0.012, W, { ol: 1.1 });
    blob(t, -0.07, 0.5, 0, 0.24, 0.15, 0.22, tones[0], 1.3);
    blob(t, 0.2, 0.44, 0.04, 0.16, 0.11, 0.15, tones[1], 1.2);
    blob(t, -0.22, 0.38, -0.05, 0.15, 0.1, 0.14, tones[2], 1.1);
  }
  return t;
}

function buildBonsaiRack(g) {
  const rk = group(g, -13.0, 0, 4.35, 0, 'bonsai-rack');
  box(rk, 2.34, 0.06, 0.68, P.woodMid, 0, 0.86, 0, { ol: 1.5 });
  box(rk, 2.12, 0.05, 0.56, P.woodMid, 0, 0.42, 0, { ol: 1.4 });
  for (const sx of [-1.06, 1.06]) for (const sz of [-0.26, 0.26]) box(rk, 0.075, 0.86, 0.075, P.woodDark, sx, 0.43, sz, { ol: 1.4 });
  box(rk, 2.12, 0.055, 0.055, P.woodDark, 0, 0.2, 0.26, { ol: 1.2 });
  box(rk, 2.12, 0.055, 0.055, P.woodDark, 0, 0.2, -0.26, { ol: 1.2 });
  const pots = [
    [-0.82, 0.89, 0.0, 0x3d5a8a, 'pine', 1.0, 11], [-0.27, 0.89, 0.02, 0x9c5a3c, 'maple', 0.95, 12],
    [0.28, 0.89, 0.0, 0xe8e0cc, 'cascade', 1.0, 13], [0.82, 0.89, 0.0, 0x5a6e56, 'mapleOrange', 0.9, 14],
    [-0.7, 0.445, 0.0, 0x9c5a3c, 'pine', 0.82, 15], [0.0, 0.445, 0.02, 0x3d5a8a, 'shrub', 1.0, 16], [0.7, 0.445, 0.0, 0xe8e0cc, 'maple', 0.8, 17],
  ];
  for (const [px, py, pz, potC, kind, sc, seed] of pots) {
    const pg = group(rk, px, py, pz, 0);
    cyl(pg, 0.15 * sc, 0.11 * sc, 0.17, T(potC), 0, 0.085, 0, { seg: 10, ol: 1.3 });
    cyl(pg, 0.165 * sc, 0.155 * sc, 0.035, T(potC), 0, 0.165, 0, { seg: 10, ol: 1.2 });
    cyl(pg, 0.13 * sc, 0.13 * sc, 0.02, T(0x4a382c), 0, 0.185, 0, { seg: 10, ol: false });
    bonsai(pg, 0, 0.19, 0, kind, seed, sc);
  }
}

// ---------------- chrysanthemum stand ----------------
function buildKikuStand(g) {
  const st = group(g, -7.9, 0, 3.55, 0.06, 'kiku-stand');
  box(st, 2.44, 0.05, 0.46, P.wood, 0, 0.645, 0.0, { ol: 1.4 });
  box(st, 2.44, 0.05, 0.4, P.wood, 0, 0.315, 0.36, { ol: 1.4 });
  for (const sx of [-1.21, 1.21]) box(st, 0.06, 0.67, 0.86, P.woodDark, sx, 0.335, 0.17, { ol: 1.3 });
  box(st, 2.4, 0.05, 0.05, P.woodDark, 0, 0.14, 0.52, { ol: 1.1 });
  const cols = [P.flowerYellow, P.flowerWhite, P.flowerViolet, P.clothPink, P.flowerOrange];
  const top = [[-0.92, 0, 0], [-0.46, 1, 0], [0, 2, 0], [0.46, 3, 0], [0.92, 4, 0]];
  const low = [[-0.92, 1, 0.36], [-0.46, 3, 0.36], [0, 0, 0.36], [0.46, 2, 0.36], [0.92, 0, 0.36]];
  const pots = [], soils = [], stems = [], leaves = [];
  const bloomCore = cols.map(() => []), bloomPet = cols.map(() => []);
  const r = rng(74);
  const rows = [[top, 0.672], [low, 0.342]];
  for (const [row, baseY] of rows) {
    for (const [px, ci, pz] of row) {
      pots.push({ p: [px, baseY + 0.085, pz], s: 1 });
      soils.push({ p: [px, baseY + 0.168, pz], s: 1 });
      const size = 0.115 + r() * 0.03, stemH = 0.25 + r() * 0.06;
      const tiltX = (r() - 0.5) * 0.14, tiltZ = (r() - 0.5) * 0.14;
      const sy = baseY + 0.17, cy = sy + stemH + size * 0.55;
      stems.push({ p: [px + Math.sin(tiltZ) * stemH * 0.5, sy + stemH * 0.5, pz - Math.sin(tiltX) * stemH * 0.5], r: [tiltX, 0, tiltZ], s: [1, stemH / 0.26, 1] });
      bloomCore[ci].push({ p: [px + Math.sin(tiltZ) * stemH, cy, pz - Math.sin(tiltX) * stemH], r: [r(), r() * 3, r()], s: [size, size * 0.86, size] });
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + r() * 0.2;
        bloomPet[ci].push({ p: [px + Math.sin(tiltZ) * stemH + Math.cos(a) * size * 0.8, cy - size * 0.1, pz - Math.sin(tiltX) * stemH + Math.sin(a) * size * 0.8], r: [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25], s: size / 0.24 });
      }
      for (let k = 0; k < 2; k++) {
        const a = r() * 6.28;
        leaves.push({ p: [px + Math.cos(a) * 0.1, sy + 0.08, pz + Math.sin(a) * 0.1], r: [Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0], s: 1 });
      }
    }
  }
  instanced(st, new THREE.CylinderGeometry(0.115, 0.085, 0.17, 10), T(0xb2603c), pots, { ol: 1.3 });
  instanced(st, new THREE.CylinderGeometry(0.105, 0.105, 0.022, 10), T(0x4a382c), soils, { ol: false });
  instanced(st, new THREE.CylinderGeometry(0.02, 0.024, 0.26, 6), P.bambooDark, stems, { ol: false });
  instanced(st, new THREE.ConeGeometry(0.055, 0.22, 3), P.mossDark, leaves, { ol: false });
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  const petal = new THREE.ConeGeometry(0.078, 0.2, 4);
  cols.forEach((c, i) => {
    if (bloomCore[i].length) instanced(st, sphere, c, bloomCore[i], { ol: 1.3 });
    if (bloomPet[i].length) instanced(st, petal, c, bloomPet[i], { ol: 0.9 });
  });
}

// ---------------- goldfish vat ----------------
function buildGoldfishVat(g) {
  const vat = group(g, -11.75, 0, 6.3, 0, 'goldfish-vat');
  cyl(vat, 0.54, 0.58, 0.12, T(P.stoneDark), 0, 0.06, 0, { seg: 10, ol: 1.5 });
  lathe(vat, [[0.0, 0.0], [0.3, 0.0], [0.42, 0.1], [0.53, 0.34], [0.54, 0.52], [0.47, 0.66], [0.5, 0.72], [0.46, 0.75]], T(0x39557f), 0, 0.12, 0, { seg: 16, ol: 1.7 });
  torus(vat, 0.465, 0.04, T(0x56779f), 0, 0.87, 0, { rx: Math.PI / 2, seg: 18, rseg: 6, ol: 1.2 });
  const wy = 0.845;
  add(vat, new THREE.CircleGeometry(0.43, 18), basic(0x3f9fc4), 0, wy, 0, { rx: -Math.PI / 2, cast: false, recv: false });
  gardenRefs.vat = { x: -11.75, z: 6.3, y: wy };
  // lily pads + floating leaves
  for (const [lx, lz, sc, ry] of [[-0.2, 0.14, 1.5, 0.3], [0.2, -0.12, 1.3, 1.4], [0.06, 0.26, 1.0, 2.6]]) {
    add(vat, leafRoundGeo, P.mint, lx, wy + 0.008, lz, { sx: sc, sz: sc, ry, ol: false, cast: false });
  }
  blob(vat, 0.2, wy + 0.03, -0.12, 0.05, 0.035, 0.05, P.flowerWhite, 1.0);
  // goldfish
  const fishDefs = [[P.koiOrange, 0.24, 0.18, 1.5, 0.2], [P.koiRed, 0.2, 0.26, -1.9, 2.4], [P.koiWhite, 0.28, 0.16, 1.2, 4.1]];
  fishDefs.forEach(([col, rx0, rz0, sp, ph], i) => {
    const fg = group(vat, 0, wy + 0.012, 0, 0);
    const body = sph(fg, 1, col, 0, 0, 0, { sx: 0.085, sy: 0.034, sz: 0.045, seg: 10, ol: 1.1 });
    body.castShadow = false;
    if (i !== 2) sph(fg, 1, P.koiWhite, 0.02, 0.012, 0, { sx: 0.04, sy: 0.025, sz: 0.04, seg: 8, ol: false, cast: false });
    const tail = cone(fg, 0.04, 0.08, col, -0.1, 0, 0, { rz: Math.PI / 2, seg: 7, ol: 1.0, cast: false });
    tail.scale.z = 0.5;
    gardenRefs.goldfish.push({ g: fg, rx: rx0, rz: rz0, sp, ph, y: wy + 0.012 });
  });
}

// ---------------- red bench corner ----------------
function buildBenchCorner(g) {
  const b = group(g, -2.05, 0, -3.62, 0, 'red-bench');
  for (const sx of [-0.95, 0.95]) for (const sz of [-0.22, 0.22]) box(b, 0.08, 0.45, 0.08, P.woodDark, sx, 0.225, sz, { ol: 1.4 });
  box(b, 2.0, 0.06, 0.06, P.woodDark, 0, 0.2, 0.22, { ol: 1.2 });
  box(b, 2.0, 0.06, 0.06, P.woodDark, 0, 0.2, -0.22, { ol: 1.2 });
  box(b, 2.36, 0.09, 0.64, P.wood, 0, 0.49, 0, { ol: 1.6 });
  box(b, 2.42, 0.05, 0.72, P.feltRed, 0, 0.555, 0, { ol: 1.6 });
  box(b, 2.42, 0.34, 0.035, P.feltRed, 0, 0.38, 0.362, { ol: 1.4 });
  box(b, 0.035, 0.34, 0.72, P.feltRed, -1.225, 0.38, 0, { ol: 1.4 });
  box(b, 0.035, 0.34, 0.72, P.feltRed, 1.225, 0.38, 0, { ol: 1.4 });
  box(b, 2.44, 0.022, 0.022, P.gold, 0, 0.583, 0.362, { ol: false });
  box(b, 0.022, 0.022, 0.74, P.gold, -1.225, 0.583, 0, { ol: false });
  box(b, 0.022, 0.022, 0.74, P.gold, 1.225, 0.583, 0, { ol: false });
  // tea tray
  box(b, 0.52, 0.03, 0.32, P.woodDark, 0.74, 0.595, 0.02, { ol: 1.3 });
  lathe(b, [[0, 0], [0.075, 0.01], [0.105, 0.06], [0.085, 0.125], [0.05, 0.145], [0.034, 0.18], [0.045, 0.205]], T(0x4f7396), 0.6, 0.612, -0.02, { seg: 12, ol: 1.2 });
  limb(b, [0.68, 0.66, -0.02], [0.73, 0.71, -0.02], 0.016, 0.012, T(0x4f7396), { ol: 1.0 });
  cyl(b, 0.046, 0.034, 0.07, T(0xe8e0cc), 0.82, 0.646, -0.05, { seg: 10, ol: 1.1 });
  cyl(b, 0.046, 0.034, 0.07, T(0xe8e0cc), 0.9, 0.646, 0.03, { seg: 10, ol: 1.1 });
  // dango skewers on the tray edge
  for (const [dx, cols2, rz] of [[0.82, [P.clothPink, P.white, P.mint], 0.25], [0.86, [P.mint, P.white, P.clothPink], -0.35]]) {
    const sk = group(b, dx, 0.636, 0.1, 0);
    sk.rotation.y = rz;
    cyl(sk, 0.008, 0.008, 0.3, P.bambooLight, 0, 0, 0, { rz: Math.PI / 2, seg: 5, ol: false });
    cols2.forEach((c, k) => sph(sk, 0.036, c, -0.07 + k * 0.07, 0.02, 0, { seg: 8, ol: 1.1 }));
  }
  // big red umbrella
  const um = group(g, -0.42, 0, -3.5, 0, 'umbrella');
  box(um, 0.46, 0.18, 0.46, T(P.stoneDark), 0, 0.09, 0, { ol: 1.4 });
  cyl(um, 0.07, 0.1, 0.5, P.woodDark, 0, 0.43, 0, { seg: 8, ol: 1.3 });
  cyl(um, 0.035, 0.042, 2.34, P.wood, 0, 1.36, 0, { seg: 8, ol: 1.4 });
  add(um, new THREE.ConeGeometry(1.32, 0.46, 18, 1, true), T(P.clothRed, { side: THREE.DoubleSide }), 0, 2.48, 0, { ol: 1.6 });
  torus(um, 1.3, 0.03, P.vermilionDeep, 0, 2.255, 0, { rx: Math.PI / 2, seg: 24, rseg: 5, ol: 1.2 });
  cyl(um, 0.075, 0.11, 0.1, P.woodDark, 0, 2.73, 0, { seg: 10, ol: 1.3 });
  sph(um, 0.055, P.gold, 0, 2.82, 0, { seg: 8, ol: 1.2 });
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    box(um, 1.26, 0.02, 0.02, P.woodDark, Math.cos(a) * 0.62, 2.44, Math.sin(a) * 0.62, { ry: -a, rz: -0.29, ol: false, cast: false });
  }
  // golden leaf pile
  const pile = group(g, -3.45, 0, -3.72, 0, 'leaf-pile');
  blob(pile, 0, 0.1, 0, 0.82, 0.26, 0.62, P.ginkgo, 1.5);
  blob(pile, -0.55, 0.08, 0.22, 0.5, 0.2, 0.42, P.ginkgoDeep, 1.4);
  blob(pile, 0.5, 0.07, -0.12, 0.48, 0.18, 0.4, P.ginkgoLight, 1.4);
  blob(pile, 0.15, 0.18, 0.18, 0.4, 0.2, 0.34, P.ginkgoLight, 1.3);
  const r = rng(303);
  const ga = [], gb = [];
  for (let i = 0; i < 96; i++) {
    const a = r() * 6.28, rad = 0.2 + r() * 1.2;
    const hgt = rad < 0.78 ? 0.34 * (1 - rad / 0.95) : 0.015;
    const it = { p: [-3.45 + Math.cos(a) * rad * 1.15, hgt + r() * 0.05, -3.72 + Math.sin(a) * rad * 0.9], r: [(r() - 0.5) * 0.8, r() * 6.28, (r() - 0.5) * 0.8], s: 0.55 + r() * 0.42 };
    (i % 2 ? ga : gb).push(it);
  }
  instanced(pile, leafGinkgoGeo, P.ginkgoLight, ga, { ol: false, cast: false });
  instanced(pile, leafGinkgoGeo, P.ginkgo, gb, { ol: false, cast: false });
  // charcoal grill with roasted sweet potatoes
  const gr = group(g, -2.9, 0, -2.92, 0.22, 'yakiimo');
  for (const sx of [-0.28, 0.28]) box(gr, 0.16, 0.14, 0.6, T(P.stoneDark), sx, 0.07, 0, { ol: 1.4 });
  for (const [cx, cz] of [[-0.08, -0.15], [0.06, -0.02], [-0.05, 0.12], [0.09, 0.2]]) blob(gr, cx, 0.035, cz, 0.07, 0.04, 0.08, 0x3d3638, 1.0);
  for (const bz of [-0.24, -0.12, 0, 0.12, 0.24]) cyl(gr, 0.012, 0.012, 0.86, T(0x4a4448), 0, 0.15, bz, { rz: Math.PI / 2, seg: 6, ol: false });
  for (const [px, pz, ry] of [[-0.04, -0.1, 0.3], [0.02, 0.04, -0.2], [-0.02, 0.17, 0.1]]) {
    sph(gr, 1, 0x8a4e72, px, 0.205, pz, { sx: 0.075, sy: 0.06, sz: 0.16, ry, seg: 10, ol: 1.3 });
  }
  box(gr, 0.06, 0.03, 0.19, P.flowerYellow, 0.02, 0.255, 0.04, { ry: -0.2, ol: 1.0 });
  // broom leaning at the wall foot
  const br = group(g, 0.5, 0, -4.38, 0.25, 'broom');
  box(br, 0.42, 0.5, 0.13, P.straw, 0, 0.27, 0, { ol: 1.4 });
  box(br, 0.09, 0.1, 0.15, P.rope, 0, 0.45, 0, { ol: 1.1 });
  limb(br, [0.02, 0.48, 0], [0.28, 2.0, -0.14], 0.028, 0.022, P.bamboo, { ol: 1.3 });
}

// ---------------- scatter (grass tufts, flowers, fallen leaves) ----------------
function buildScatter(g) {
  const r = rng(909);
  const excl = [
    [-10.6, 14.35, 1.55], [-12.55, 14.18, 0.95], [-8.5, 13.95, 0.55], [-13.05, 11.55, 0.95], [-13.0, 4.35, 1.35], [-7.9, 3.55, 1.35],
    [-11.75, 6.3, 0.7], [-2.05, -3.62, 1.7], [-3.45, -3.72, 1.2], [-0.42, -3.5, 0.72], [-2.9, -2.92, 0.62], [-1.0, 4.3, 1.35], [0.65, 4.15, 0.8],
    [0.55, 1.15, 0.65], [5.5, 4.08, 1.2], [6.98, 6.6, 1.25], [13.55, 2.3, 0.5], [0.5, -4.38, 0.45],
    [-13.95, 13.1, 0.5], [-13.85, 7.5, 0.5], [-7.15, 13.3, 0.5], [-4.15, 2.35, 0.5], [13.9, 9.4, 0.5], [13.65, 13.3, 0.5], [5.8, 8.25, 0.5],
    [5.85, 9.95, 0.55], [-3.35, 13.78, 0.5], [5.55, 13.35, 0.5], [-5.55, 9.1, 0.55], [4.55, 14.34, 0.45], [-5.9, 12.65, 0.45], [4.55, 13.75, 0.45], [-5.2, 14.25, 0.45],
  ];
  const ok = (x, z, pad = 0) => {
    if (x > -2.95 && x < 5.35 && z > 7.6 && z < 14.75) return false;
    if (Math.hypot(x + 2.85, z - 7.25) < 1.15 + pad) return false;
    if (x > 7.55 && z > -1.6) return false;
    if (x < -4.3 && z < 2.75) return false;
    if (x > -9.15 && x < -5.8 && z > 6.65 && z < 12.75) return false;
    if (z > 3.2 && z < 5.8 && x > -4.9 && x < 8.35) return false;
    if (x > -11.15 && x < -9.55 && z > 2.7 && z < 14.3) return false;
    if (nearStream(x, z, 0.92)) return false;
    for (const [ex, ez, er] of excl) if (Math.hypot(x - ex, z - ez) < er) return false;
    return true;
  };
  const tufts = [];
  let tries = 0;
  while (tufts.length < 210 && tries++ < 4000) {
    const x = -14.5 + r() * 29, z = -4.35 + r() * 18.9;
    if (!ok(x, z)) continue;
    tufts.push({ p: [x, 0.1, z], r: [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5], s: [0.75 + r() * 0.6, 0.7 + r() * 0.7, 0.75 + r() * 0.6] });
  }
  instanced(g, new THREE.ConeGeometry(0.07, 0.3, 4), P.mossLight, tufts, { ol: false, cast: false });
  // small wildflowers
  const fcols = [P.flowerWhite, P.flowerYellow, P.flowerViolet, P.flowerBlue];
  const fls = fcols.map(() => []);
  const stemItems = [];
  let fn = 0; tries = 0;
  while (fn < 76 && tries++ < 2000) {
    const x = -14.4 + r() * 28.8, z = -4.2 + r() * 18.6;
    if (!ok(x, z, 0.1)) continue;
    const h = 0.14 + r() * 0.12, ci = fn % 4;
    stemItems.push({ p: [x, h / 2, z], r: [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4], s: [1, h / 0.2, 1] });
    fls[ci].push({ p: [x, h + 0.02, z], s: 0.04 + r() * 0.025 });
    fn++;
  }
  instanced(g, new THREE.CylinderGeometry(0.01, 0.012, 0.2, 4), P.mossDark, stemItems, { ol: false, cast: false });
  const fs = new THREE.IcosahedronGeometry(1, 0);
  fls.forEach((arr, i) => { if (arr.length) instanced(g, fs, fcols[i], arr, { ol: false, cast: false }); });
  // fallen maple leaves
  const lm = [], lo = [];
  tries = 0; let ln = 0;
  while (ln < 64 && tries++ < 1500) {
    const x = -14.3 + r() * 28.6, z = -4.3 + r() * 18.6;
    if (!ok(x, z, -0.1)) { if (z > 3.4 && z < 5.7) { /* allow on path edges */ } else continue; }
    const it = { p: [x, 0.022 + r() * 0.012, z], r: [(r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3], s: 0.6 + r() * 0.35 };
    (ln % 2 ? lm : lo).push(it);
    ln++;
  }
  instanced(g, leafMapleGeo, P.mapleRed, lm, { ol: false, cast: false });
  instanced(g, leafMapleGeo, P.mapleOrange, lo, { ol: false, cast: false });
  // fallen ginkgo leaves near the wall foot / bench
  const gg = [], gl = [];
  for (let i = 0; i < 54; i++) {
    const x = -4.6 + r() * 6.4, z = -4.45 + r() * 3.6;
    const it = { p: [x, 0.024 + r() * 0.015, z], r: [(r() - 0.5) * 0.35, r() * 6.28, (r() - 0.5) * 0.35], s: 0.5 + r() * 0.34 };
    (i % 2 ? gg : gl).push(it);
  }
  instanced(g, leafGinkgoGeo, P.ginkgo, gg, { ol: false, cast: false });
  instanced(g, leafGinkgoGeo, P.ginkgoLight, gl, { ol: false, cast: false });
}

// ---------------- main ----------------
export function buildGarden(scene) {
  const g = group(scene, 0, 0, 0, 0, 'garden');

  buildStream(g);
  buildShishiodoshi(g);
  buildTsukubai(g);
  buildBridge(g);
  // stone path along the garden's back shore: studio side -> bridge -> sando
  steppingStones(g, [[-4.5, 3.55, 0.32], [-3.55, 3.5, 0.3], [-2.72, 3.5, 0.3], [-1.9, 3.62, 0.36], [-0.08, 4.98, 0.36], [0.72, 5.25, 0.3], [1.65, 5.12, 0.3], [2.65, 5.02, 0.3], [3.65, 4.9, 0.3], [4.65, 4.85, 0.3], [5.65, 4.88, 0.3], [6.65, 4.95, 0.3], [7.65, 5.05, 0.3]], 4);
  buildJizo(g);
  buildPinwheelRack(g);
  buildGate(g);
  buildBicycle(g);
  buildWell(g);
  buildKaresansui(g);
  buildBonsaiRack(g);
  buildKikuStand(g);
  buildGoldfishVat(g);
  buildBenchCorner(g);

  // slab path from the garden gate to the engawa gravel
  const PATH = [[-10.62, 13.45], [-10.4, 12.55], [-10.3, 11.62], [-10.4, 10.7], [-10.6, 9.78], [-10.52, 8.85], [-10.3, 7.92], [-10.42, 6.98], [-10.6, 6.05], [-10.5, 5.12], [-10.38, 4.2], [-10.5, 3.45]];
  const rp = rng(611);
  PATH.forEach(([x, z], i) => {
    box(g, 0.8 + rp() * 0.16, 0.07, 0.5 + rp() * 0.08, T(stoneCols[(i * 2 + 1) % stoneCols.length]), x, 0.036, z, { ry: (rp() - 0.5) * 0.35, ol: 1.4 });
    if (i % 3 === 0) add(g, new THREE.DodecahedronGeometry(1, 0), T(P.stoneDark), x + 0.55 + rp() * 0.1, 0.06, z + 0.1, { sx: 0.1, sy: 0.07, sz: 0.12, ry: rp() * 3, ol: 1.2 });
  });

  // trees
  maple(g, -13.95, 13.1, 0.92, [P.mapleRed, P.mapleOrange, P.mapleDeep], 21);
  maple(g, -13.85, 7.5, 0.82, [P.mapleOrange, P.mapleRed, P.mapleDeep], 22);
  maple(g, -7.15, 13.3, 0.68, [P.mapleOrange, P.mapleDeep, P.mapleRed], 23);
  maple(g, -4.15, 2.35, 0.78, [P.mapleRed, P.mapleOrange, P.mapleDeep], 24);
  maple(g, 13.9, 9.4, 0.88, [P.mapleRed, P.mapleOrange, P.mapleDeep], 25);
  maple(g, 13.65, 13.3, 0.72, [P.mapleOrange, P.mapleRed, P.mapleDeep], 26);
  pine(g, 5.8, 0, 8.25, -1, 0.85);
  persimmon(g, 13.55, 0, 2.3, 0.78, 13);
  mushroom(g, -13.35, 0, 12.5, 0.85);
  mushroom(g, -13.6, 0, 7.05, 0.65);
  mushroom(g, -7.5, 0, 2.85, 0.6);

  // bushes (some nanten with red berries)
  const bushes = [
    [-14.1, 14.25, 0.5, P.flowerRed, 3], [-8.15, 13.4, 0.42, P.flowerRed, 4], [-6.72, 14.25, 0.38, null, 5],
    [-14.25, 9.75, 0.45, P.persimmon, 6], [-4.95, 6.75, 0.5, P.flowerRed, 7], [-5.3, 4.15, 0.4, null, 8],
    [3.5, -1.05, 0.42, P.persimmon, 9], [5.05, -4.28, 0.46, P.flowerRed, 10], [7.25, -4.32, 0.42, P.persimmon, 11],
    [13.35, 5.9, 0.5, P.flowerRed, 12], [13.75, 11.1, 0.42, null, 13], [13.15, -0.2, 0.42, P.persimmon, 14],
    [-4.35, -4.35, 0.44, P.persimmon, 15],
  ];
  for (const [x, z, r, berries, seed] of bushes) bush(g, x, 0, z, r, P.mossDark, P.moss, berries, seed);

  // pampas & spider lilies
  pampas(g, -9.05, 0, 13.9, 0.85, 31);
  pampas(g, 13.15, 0, 14.05, 0.9, 32);
  pampas(g, -4.75, 0, -4.15, 0.8, 33);
  spiderLilyCluster(g, 2.15, 0, -2.75, 8, 4, 0.85);
  spiderLilyCluster(g, 0.35, 0, 0.5, 6, 5, 0.8);
  spiderLilyCluster(g, 1.42, 0, 2.65, 7, 6, 0.85);
  spiderLilyCluster(g, -2.8, 0, 4.9, 7, 7, 0.8);
  spiderLilyCluster(g, -5.1, 0, -3.3, 7, 8, 0.85);
  spiderLilyCluster(g, 4.15, 0, -4.1, 6, 9, 0.8);

  // garden stone lanterns
  stoneLantern(g, -9.1, 0, 13.1, 0.56, { ry: 0.3 });
  stoneLantern(g, -11.6, 0, 10.95, 0.6, { ry: -0.2 });
  stoneLantern(g, 4.15, 0, 3.3, 0.55, { ry: 0.4 });

  buildScatter(g);
  return g;
}
