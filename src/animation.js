// Ambient + scheduled motion. Every visual state is a pure function of time t (and the
// camera position for "watched" reactions), so exported frames are fully deterministic.
import * as THREE from 'three';
import { P, T, PLAT_Y, PLATEAU_Y, add, group, instanced, basic, getGlowTex, rng, onUpdate, camera } from './core.js';
import { S, studioRefs } from './studio.js';
import { POOL, poolRefs } from './pool.js';
import { gardenRefs } from './garden.js';
import { shrineRefs } from './shrine.js';
import { atmo } from './atmosphere.js';
import { leafMapleGeo, leafGinkgoGeo } from './plants.js';
import { clamp, lerp, sstep, wrapAngle, gustAt, gustPulse, GUST_PERIOD, GUST_START } from './wind.js';
import { buildAnimals } from './animals.js';

const mod = (a, n) => ((a % n) + n) % n;
const angLerp = (a, b, k) => a + wrapAngle(b - a) * k;
const dummy = new THREE.Object3D();

// gust travel direction (from the torii side across the garden to the studio)
const WIND = { x: -0.55, z: -0.835 };
const POOL_ENTRY = { x: -2.12, z: 7.42 }; // where the stream spills into the tart pond
const TREES = [[-13.95, 13.1, 0.92], [-13.85, 7.5, 0.82], [-7.15, 13.3, 0.68], [-4.15, 2.35, 0.78], [13.9, 9.4, 0.88], [13.65, 13.3, 0.72]];

// ---------------- stream centre-line (mirrors garden.js STREAM_PTS) ----------------
const STREAM_PTS = [
  [3.05, -4.55], [3.0, -3.4], [2.7, -1.9], [2.05, -0.15], [1.1, 1.75], [-0.15, 3.45], [-1.45, 4.8], [-2.3, 5.95], [-2.54, 6.78],
];
const streamCurve = new THREE.CatmullRomCurve3(STREAM_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
const streamPts = streamCurve.getSpacedPoints(80);
const streamCum = [0];
for (let i = 1; i < streamPts.length; i++) streamCum.push(streamCum[i - 1] + Math.hypot(streamPts[i].x - streamPts[i - 1].x, streamPts[i].z - streamPts[i - 1].z));
const STREAM_LEN = streamCum[streamCum.length - 1];

function streamAt(s) {
  s = clamp(s, 0, STREAM_LEN);
  let lo = 0, hi = streamCum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (streamCum[mid] <= s) lo = mid; else hi = mid; }
  const a = streamPts[lo], b = streamPts[hi];
  const seg = (streamCum[hi] - streamCum[lo]) || 1;
  const k = (s - streamCum[lo]) / seg;
  const dx = b.x - a.x, dz = b.z - a.z, dl = Math.hypot(dx, dz) || 1;
  return { x: a.x + dx * k, z: a.z + dz * k, tx: dx / dl, tz: dz / dl };
}
function nearestOnStream(x, z) {
  let best = 1e9, bs = 0;
  for (let i = 0; i < streamPts.length; i++) {
    const p = streamPts[i], d = Math.hypot(p.x - x, p.z - z);
    if (d < best) { best = d; bs = streamCum[i]; }
  }
  return { d: best, s: bs };
}

// ---------------- where a falling leaf comes to rest ----------------
function surfaceAt(x, z) {
  if (x > -14.975 && x < -7.825 && z > S.backEaveZ && z < S.ridgeZ) {
    const k = (S.ridgeZ - z) / (S.ridgeZ - S.backEaveZ);
    return { y: S.ridgeY - (S.ridgeY - S.backEaveY) * k + 0.12, kind: 'roof' };
  }
  const r = Math.hypot(x - POOL.cx, z - POOL.cz);
  if (r < 4.42 && z < 14.6) return { y: POOL.waterY + 0.045, kind: 'pool' };
  if (r < 5.02 && z < 14.95) return { y: 0.64, kind: 'rim' };
  if (x > -5.05 && x < 14.85 && z > -14.85 && z < -5.05) return { y: PLATEAU_Y + 0.04, kind: 'plateau' };
  if (x > -14.68 && x < -5.72 && z > -8.28 && z < 0.78) return { y: PLAT_Y + 0.04, kind: 'deck' };
  if (x > -8.75 && x < -6.15 && z > 7.0 && z < 12.4) return { y: 0.19, kind: 'sand' };
  const ns = nearestOnStream(x, z);
  if (ns.d < 0.33 && z > -4.45) return { y: 0.135, kind: 'stream', s: ns.s };
  return { y: 0.045, kind: 'ground' };
}
function landFrom(x0, y0, z0, dx, dz) {
  let lx = x0 + dx, lz = z0 + dz;
  const s0 = surfaceAt(lx, lz);
  if (s0.kind === 'roof' && y0 < s0.y + 0.5) {
    // blown out in front of the eave instead of settling unseen on the tiles
    lz = 0.95 + (Math.abs(x0 * 3.7 + z0 * 1.9) % 1) * 0.75;
  }
  lx = clamp(lx, -14.2, 14.4);
  lz = clamp(lz, -14.4, 14.3);
  const s = surfaceAt(lx, lz);
  return { x: lx, y: s.y, z: lz, kind: s.kind };
}

// ---------------- leaf instancing ----------------
function leafBatch(parent, geo, color, n) {
  const im = instanced(parent, geo, T(color, { side: THREE.DoubleSide }), Array.from({ length: n }, () => ({ p: [0, -60, 0], s: 0.0001 })), { ol: false, cast: false, recv: false });
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  im.renderOrder = 1;
  return im;
}
function putLeaf(im, i, x, y, z, rx, ry, rz, s) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(rx, ry, rz);
  dummy.scale.setScalar(Math.max(0.0001, s));
  dummy.updateMatrix();
  im.setMatrixAt(i, dummy.matrix);
}

function makePuff(parent) {
  const mat = new THREE.SpriteMaterial({ map: getGlowTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.renderOrder = 5;
  parent.add(s);
  return s;
}

// ---------------- constellation (points + connecting lines) on a flat surface ----------------
function buildConstellation(parent, x, y, z, n, seed, radius, rx, ry, flat) {
  const r = rng(seed);
  const p2 = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * radius;
    p2.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  const pp = [], lp = [];
  const seen = new Set();
  for (let i = 0; i < n; i++) {
    pp.push(p2[i][0], p2[i][1], 0);
    let bj = -1, bd = radius * 0.62;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const d = Math.hypot(p2[j][0] - p2[i][0], p2[j][1] - p2[i][1]);
      if (d < bd) { bd = d; bj = j; }
    }
    if (bj >= 0) {
      const key = i < bj ? i + '-' + bj : bj + '-' + i;
      if (!seen.has(key)) {
        seen.add(key);
        lp.push(p2[i][0], p2[i][1], 0, p2[bj][0], p2[bj][1], 0);
      }
    }
  }
  const g = group(parent, x, y, z, 0);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
  const pMat = new THREE.PointsMaterial({ map: getGlowTex(), color: 0xfff0c2, size: 0.19, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  const pts = new THREE.Points(pg, pMat);
  pts.renderOrder = 6; pts.frustumCulled = false;
  g.add(pts);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lMat = new THREE.LineBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
  const lines = new THREE.LineSegments(lg, lMat);
  lines.renderOrder = 6; lines.frustumCulled = false;
  g.add(lines);
  g.scale.set(1, flat, 1);
  const spinW = (seed % 2 ? 1 : -1) * (0.03 + (seed % 5) * 0.008);
  return { g, pMat, lMat, rx, ry, spinW, ph: seed * 1.7 };
}

// ============================================================ build
export function buildAnimation(scene) {
  const anim = group(scene, 0, 0, 0, 0, 'animation');

  // ---------------- leaf batches ----------------
  const LB = {
    mapleA: leafBatch(anim, leafMapleGeo, P.mapleRed, 14),
    mapleB: leafBatch(anim, leafMapleGeo, P.mapleOrange, 14),
    ginkgoA: leafBatch(anim, leafGinkgoGeo, P.ginkgo, 16),
    ginkgoB: leafBatch(anim, leafGinkgoGeo, P.ginkgoLight, 16),
    gustA: leafBatch(anim, leafGinkgoGeo, P.ginkgo, 20),
    gustB: leafBatch(anim, leafGinkgoGeo, P.ginkgoLight, 20),
  };
  const leafMeshes = [LB.mapleA, LB.mapleB, LB.ginkgoA, LB.ginkgoB, LB.gustA, LB.gustB];

  // ---------------- maple leaves: pool / stream / garden trees ----------------
  const mapleLeaves = [];
  const poolEventDefs = [];
  {
    const mr = rng(20261);
    const poolSpots = [[-2.2, 11.5], [1.5, 12.3], [2.7, 9.7], [-0.7, 9.0]];
    const poolY = POOL.waterY + 0.045;
    for (let i = 0; i < 28; i++) {
      const L = {
        i, im: i % 2 === 0 ? LB.mapleA : LB.mapleB,
        mode: i < 4 ? 'pool' : i < 6 ? 'stream' : 'tree',
        ph: mr() * 6.283,
      };
      if (L.mode === 'pool') {
        const [lx, lz] = poolSpots[i];
        L.lx = lx; L.lz = lz; L.ly = poolY; L.landKind = 'pool';
        L.fallT = 3.0 + mr() * 0.9;
        L.y0 = 2.5 + mr() * 0.9;
        const wx = 0.28 + mr() * 0.4, wz = -0.35 + mr() * 0.5;
        L.x0 = lx - wx * L.fallT; L.z0 = lz - wz * L.fallT;
        L.rad = 0.12 + mr() * 0.1;
        L.spinW = 1.6 + mr() * 1.2;
        L.driftYaw = mr() * 6.283;
        L.sc = 0.78 + mr() * 0.35;
        const stay = 6 + mr() * 3;
        L.landDur = stay;
        L.P = L.fallT + stay + 0.7;
        L.off = mr() * L.P;
        poolEventDefs.push({ P: L.P, t0: L.off + L.fallT, x: lx, z: lz });
      } else if (L.mode === 'stream') {
        const s0 = STREAM_LEN * (i === 4 ? 0.34 : 0.58);
        const pt = streamAt(s0);
        L.s0 = s0; L.lx = pt.x; L.lz = pt.z; L.ly = 0.135; L.poolY = poolY; L.landKind = 'stream';
        L.fallT = 2.6 + mr() * 0.8;
        L.y0 = 2.4 + mr() * 0.8;
        L.x0 = pt.x + 0.45 + mr() * 0.3;
        L.z0 = pt.z - 0.55 - mr() * 0.3;
        L.rad = 0.1 + mr() * 0.1;
        L.spinW = 1.7 + mr() * 1.3;
        L.entryAge = (STREAM_LEN - s0) / 0.62;
        L.hop = 0.55; L.floatDur = 12.5;
        L.landDur = L.entryAge + L.hop + L.floatDur;
        L.sc = 0.82 + mr() * 0.3;
        L.P = L.fallT + L.landDur + 0.65;
        L.off = i === 4 ? 1.2 : 13.5;
        poolEventDefs.push({ P: L.P, t0: L.off + L.fallT + L.entryAge + 0.27, x: POOL_ENTRY.x, z: POOL_ENTRY.z });
      } else {
        const tr = TREES[i % TREES.length];
        L.fallT = 3.0 + mr() * 1.4;
        L.y0 = (1.95 + mr() * 0.75) * tr[2];
        L.x0 = tr[0] + (mr() - 0.5) * 1.5 * tr[2];
        L.z0 = tr[1] + (mr() - 0.5) * 1.5 * tr[2];
        const sp = 0.45 + mr() * 0.45;
        const ang = Math.atan2(WIND.z, WIND.x) + (mr() - 0.5) * 0.7;
        const land = landFrom(L.x0, L.y0, L.z0, Math.cos(ang) * sp * L.fallT, Math.sin(ang) * sp * L.fallT);
        L.lx = land.x; L.ly = land.y; L.lz = land.z; L.landKind = land.kind;
        L.rad = 0.1 + mr() * 0.1;
        L.spinW = 1.7 + mr() * 1.3;
        L.sc = 0.75 + mr() * 0.4;
        const stay = 4.5 + mr() * 3.5;
        L.landDur = stay;
        L.P = L.fallT + stay + 0.65;
        L.off = mr() * L.P;
      }
      mapleLeaves.push(L);
    }
  }

  // ---------------- ginkgo ambient leaves (side-to-side sway) ----------------
  const ginkgoLeaves = [];
  const GX = -3.46, GZ = -6.26;
  {
    const gr = rng(20262);
    for (let i = 0; i < 32; i++) {
      const L = { i, im: i % 2 === 0 ? LB.ginkgoA : LB.ginkgoB };
      L.x0 = GX + (gr() - 0.5) * 3.8;
      L.z0 = GZ + (gr() - 0.5) * 3.4;
      L.y0 = 8.8 + gr() * 1.8;
      L.fallT = 6.2 + gr() * 3.0;
      const sp = 0.2 + gr() * 0.24;
      const ang = Math.atan2(WIND.z, WIND.x) + (gr() - 0.5) * 0.5;
      const land = landFrom(L.x0, L.y0, L.z0, Math.cos(ang) * sp * L.fallT, Math.sin(ang) * sp * L.fallT);
      L.lx = land.x; L.ly = land.y; L.lz = land.z; L.landKind = land.kind;
      L.stay = 5 + gr() * 4;
      L.P = L.fallT + L.stay + 0.7;
      L.off = gr() * L.P;
      L.ph = gr() * 6.283;
      L.swayA = 0.45 + gr() * 0.45;
      L.swayW = 1.5 + gr() * 0.7;
      L.sc = 0.72 + gr() * 0.35;
      ginkgoLeaves.push(L);
    }
  }

  // ---------------- ginkgo gust rain (one burst per gust cycle) ----------------
  const gustLeaves = [];
  {
    const ur = rng(20263);
    for (let i = 0; i < 40; i++) {
      const L = { i, im: i % 2 === 0 ? LB.gustA : LB.gustB };
      const a0 = ur() * 6.283, rr0 = ur() * 1.5;
      L.sx = GX + Math.cos(a0) * rr0;
      L.sz = GZ + Math.sin(a0) * rr0;
      L.sy = 8.7 + ur() * 1.8;
      const ang = Math.atan2(WIND.z, WIND.x) + (ur() - 0.5) * 0.55;
      const dist = 1.0 + ur() * 1.8;
      const tx = clamp(L.sx + Math.cos(ang) * dist, -4.95, 2.5);
      const tz = clamp(L.sz + Math.sin(ang) * dist, -11.5, -5.2);
      const sg = surfaceAt(tx, tz);
      L.lx = tx; L.lz = tz; L.ly = sg.y; L.landKind = sg.kind;
      L.travel = 3.8 + ur() * 1.7;
      L.stay = 2.2; L.fade = 0.65;
      L.life = L.travel + L.stay + L.fade;
      L.tBase = GUST_START + 1.9 + i * 0.05 + ur() * 0.35;
      L.ph = ur() * 6.283;
      L.swayA = 0.25 + ur() * 0.25;
      L.swayW = 2.6 + ur() * 1.6;
      L.spin = (ur() > 0.5 ? 1 : -1) * (1.2 + ur() * 1.6);
      L.sc = 0.7 + ur() * 0.32;
      gustLeaves.push(L);
    }
  }

  // ---------------- pool ripple rings (one per leaf splash event) ----------------
  const poolRings = [];
  {
    const ringGeo = new THREE.TorusGeometry(1, 0.032, 5, 28);
    for (const ev of poolEventDefs) {
      const mat = basic(0xf2fdff, { transparent: true, opacity: 0, depthWrite: false });
      const m = add(anim, ringGeo, mat, ev.x, POOL.waterY + 0.035, ev.z, { rx: Math.PI / 2, ol: false, cast: false, recv: false });
      m.renderOrder = 4;
      m.visible = false;
      poolRings.push({ m, mat, t0: ev.t0, P: ev.P, x: ev.x, z: ev.z });
    }
  }
  function poolEventAt(time) {
    let best = null;
    for (const r of poolRings) {
      const age = mod(time - r.t0, r.P);
      if (age < 8.5 && (!best || age < best.age)) best = { x: r.x, z: r.z, age };
    }
    return best;
  }

  // ---------------- steam & leaf-pile smoke wisps ----------------
  const puffs = [];
  {
    const steamDefs = {
      cup: { dur: 3.0, rise: 0.42, s0: 0.13, s1: 0.3, spread: 0.05, op: 0.5, color: 0xfdfbf4 },
      kettle: { dur: 3.8, rise: 0.62, s0: 0.18, s1: 0.46, spread: 0.08, op: 0.55, color: 0xf6f2ea },
    };
    for (const st of studioRefs.steam) {
      const def = steamDefs[st.kind] || steamDefs.cup;
      for (let pi = 0; pi < 2; pi++) {
        const s = makePuff(anim);
        s.material.color.setHex(def.color);
        puffs.push({
          s, kind: 'steam', x: st.x, y: st.y, z: st.z, dur: def.dur, rise: def.rise, s0: def.s0, s1: def.s1, spread: def.spread, op: def.op,
          off: st.phase * 0.7 + pi * (st.kind === 'kettle' ? 1.9 : 1.5), ph: pi * 2.1 + st.phase,
        });
      }
    }
    for (let i = 0; i < 3; i++) {
      const s = makePuff(anim);
      s.material.color.setHex(0xe9e4dc);
      puffs.push({ s, kind: 'smoke', x: -3.45, y: 0.42, z: -3.72, dur: 6, off: i * 2, ph: i * 2.1 });
    }
  }

  // ---------------- capture rest poses ----------------
  const sheenMat = poolRefs.sheen && poolRefs.sheen.children.length ? poolRefs.sheen.children[0].material : null;
  for (const L of poolRefs.limes) L.baseRy = L.g.rotation.y;
  for (const s of poolRefs.stars) { s.baseRy = s.m.rotation.y; s.baseY = s.m.position.y; }
  const mob = studioRefs.planetsMobile;
  const mobBaseY = mob.group.position.y;

  // ---------------- swaying items ----------------
  const sways = [];
  function addSway(obj, axis, amp, speed, phase, delay, gamp) {
    if (!obj) return;
    sways.push({ obj, axis, base: obj.rotation[axis] || 0, amp, speed, phase, delay, gamp });
  }
  const SWAY_META = {
    persimmon0: [3.1, 2.4], persimmon1: [3.1, 2.4], persimmon2: [3.1, 2.4],
    chime: [3.0, 3.2], chimeStrip: [3.0, 2.0],
    dried0: [3.0, 2.5], dried1: [3.0, 2.5], dried2: [3.0, 2.5],
  };
  for (const [key, it] of Object.entries(studioRefs.sway)) {
    const meta = SWAY_META[key] || [3.0, 2.0];
    addSway(it.obj, it.axis, it.amp, it.speed, it.phase, meta[0], meta[1]);
  }
  {
    const sw = shrineRefs.sway;
    sw.paperLanterns.forEach((lp, i) => {
      addSway(lp, 'z', 0.13, 1.5, i * 0.9, 0.2, 1.6);
      addSway(lp, 'x', 0.08, 1.7, i * 1.3 + 0.5, 0.2, 1.2);
    });
    sw.toriiShide.forEach((s, i) => {
      addSway(s, 'z', 0.3, 2.3, i * 0.7, 0.0, 2.2);
      addSway(s, 'x', 0.2, 2.6, i * 0.9 + 0.4, 0.0, 1.8);
    });
    sw.hondenShide.forEach((s, i) => {
      addSway(s, 'z', 0.3, 2.1, i * 0.8, 1.0, 2.0);
      addSway(s, 'x', 0.2, 2.4, i * 1.1, 1.0, 1.7);
    });
    if (sw.bell) {
      addSway(sw.bell, 'z', 0.06, 1.5, 0.3, 0.5, 0.9);
      addSway(sw.bell, 'x', 0.05, 1.7, 1.1, 0.5, 0.8);
    }
    if (gardenRefs.hangLantern) {
      addSway(gardenRefs.hangLantern, 'z', 0.12, 1.6, 0.3, 1.0, 1.6);
      addSway(gardenRefs.hangLantern, 'x', 0.08, 1.8, 0.9, 1.0, 1.2);
    }
    studioRefs.lanterns.forEach((lg, i) => {
      addSway(lg, 'z', 0.045, 1.1, i * 1.7, 3.1, 1.0);
      addSway(lg, 'x', 0.03, 1.3, i * 2.1 + 0.5, 3.1, 0.8);
    });
  }

  // ema boards + inari flags
  const emaBoards = shrineRefs.sway.emaBoards;
  const emaBase = emaBoards.map((b) => ({ x: b.rotation.x, y: b.rotation.y, z: b.rotation.z }));
  const inariFlags = shrineRefs.sway.inariFlags.map((F) => ({
    F, flag: F.children.find((c) => c.isMesh && c.geometry && c.geometry.type === 'BoxGeometry') || null,
  }));

  // notebook pages (hinged at the spine, lifted by the gust)
  const nbHinges = [];
  {
    const nb = studioRefs.notebook;
    const root = group(anim, nb.x, nb.y, nb.z, nb.ry, 'notebook-pages');
    const cols = [0xfbf6e6, 0xf4eedb, 0xefe7d0];
    for (let i = 0; i < 3; i++) {
      const hg = group(root, 0, 0.004 + i * 0.004, 0, 0);
      const mat = new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.92 - i * 0.05, side: THREE.DoubleSide, depthWrite: false });
      const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.162, 0.222), mat);
      pg.rotation.x = -Math.PI / 2;
      pg.position.x = 0.081;
      pg.renderOrder = 3;
      hg.add(pg);
      nbHinges.push(hg);
    }
  }

  // shishiodoshi pour stream + splash ring
  let shishioPour = null, shishioSplash = null;
  {
    const s = gardenRefs.shishio.parent;
    const pourMat = basic(0xd6f4fc, { transparent: true, opacity: 0 });
    shishioPour = add(s, new THREE.CylinderGeometry(0.018, 0.022, 0.16, 6), pourMat, 0.03, 0.78, -0.5, { ol: false, cast: false, recv: false });
    const splMat = basic(0xecfbff, { transparent: true, opacity: 0, depthWrite: false });
    shishioSplash = add(s, new THREE.TorusGeometry(0.2, 0.024, 5, 20), splMat, 0, 0.43, 0.88, { rx: Math.PI / 2, ol: false, cast: false, recv: false });
    shishioSplash.renderOrder = 3;
    shishioSplash.visible = false;
  }

  // ---------------- orrery alignment setup ----------------
  const OR = studioRefs.orrery;
  const OR_PERIOD = 21, OR_T0 = 20.75;
  const ALIGN_N = new THREE.Vector3(0, -0.42, 0.9).normalize();
  const ringInit = OR.rings.map((rg) => {
    const pivot = rg.spinG.parent;
    const baseQ = pivot.quaternion.clone();
    const axis = new THREE.Vector3(0, 0, 1).applyQuaternion(baseQ).normalize();
    const alignQ = new THREE.Quaternion().setFromUnitVectors(axis, ALIGN_N).multiply(baseQ);
    return { rg, pivot, baseQ, alignQ };
  });

  // ---------------- constellations projected on ceiling / walls ----------------
  const consts = [
    buildConstellation(anim, -11.35, 3.02, -4.75, 22, 11, 2.6, Math.PI / 2, 0, 1),
    buildConstellation(anim, -13.15, 2.4, -7.66, 18, 23, 0.9, 0, 0, 0.6),
    buildConstellation(anim, -8.36, 2.3, -5.3, 14, 37, 0.62, 0, Math.PI / 2, 0.55),
  ];

  // ---------------- lamp halo modulation (warm glows stand out in the cloud shade) ----------------
  const glowMods = [];
  function regGlow(sprite, boost) {
    if (!sprite || !sprite.material) return;
    glowMods.push({ sprite, base: sprite.material.opacity, boost, ph: glowMods.length * 1.9 });
  }
  for (const lg of studioRefs.lanterns) regGlow(lg.children.find((c) => c.isSprite), 0.8);
  for (const s of shrineRefs.glows.stoneLantern) regGlow(s, 1.1);
  for (const lp of shrineRefs.sway.paperLanterns) regGlow(lp.children.find((c) => c.isSprite && c.userData.isLanternGlow), 1.0);

  // ---------------- turtle orbit constants ----------------
  const TU = {
    A: { x: -1.15, z: 8.85, ry: 0.6 },
    B: { x: -2.75, z: 10.4, ry: -1.1 },
    C: { x: -2.05, z: 9.85 }, RX: 0.6, RZ: 0.45,
    restY: POOL.waterY + 0.05, swimY: 0.335, P: 46,
  };
  TU.a0 = Math.atan2((TU.A.z - TU.C.z) / TU.RZ, (TU.A.x - TU.C.x) / TU.RX);
  const tuEll = (a) => ({ x: TU.C.x + Math.cos(a) * TU.RX, z: TU.C.z + Math.sin(a) * TU.RZ });
  const tuYaw = (a) => Math.atan2(-Math.sin(a) * TU.RX, Math.cos(a) * TU.RZ);
  TU.W0 = tuEll(TU.a0);
  TU.a1 = TU.a0 + Math.PI * 3;
  TU.W1 = tuEll(TU.a1);

  // ---------------- dragonfly waypoints ----------------
  const DF = {
    WP: [[3.15, 0.8, 12.35], [1.6, 1.25, 11.2], [5.75, 1.45, 10.2], [3.0, 1.0, 8.6], [-0.5, 1.05, 12.4], [2.05, 0.82, 13.02]],
    TC: 18, SEG: 3, HOV: 2.2,
  };
  const dfHover = (i, tt) => {
    const w = DF.WP[i];
    return {
      x: w[0] + 0.11 * Math.sin(tt * 2.3 + i * 1.7),
      y: w[1] + 0.05 * Math.sin(tt * 3.1 + i * 0.9),
      z: w[2] + 0.11 * Math.cos(tt * 1.9 + i * 2.2),
    };
  };
  const dfYaw = (i, tt) => 0.6 * Math.sin(tt * 0.8 + i * 1.4);

  // koi schooling toward a landing leaf, with a slow scatter/regroup wave when the camera is close
  function koiPos(k, time, ev, scare, cam) {
    const a = k.ph + time * k.sp;
    let x = k.cx + Math.cos(a) * k.rx;
    let z = k.cz + Math.sin(a) * k.rz;
    let y = k.y + 0.02 * Math.sin(time * 1.1 + k.ph);
    if (ev) {
      const w = sstep(0, 1.6, ev.age) * (1 - sstep(4.2, 7.5, ev.age)) * 0.72;
      if (w > 0) {
        const tx = ev.x + Math.cos(ev.age * 0.5 + k.ph) * 0.34;
        const tz = ev.z + Math.sin(ev.age * 0.5 + k.ph) * 0.34;
        x = lerp(x, tx, w);
        z = lerp(z, tz, w);
        y += 0.05 * w;
      }
    }
    if (scare > 0) {
      const dx = x - cam.x, dz = z - cam.z;
      const dl = Math.hypot(dx, dz) || 1;
      x += (dx / dl) * 1.25 * scare;
      z += (dz / dl) * 1.25 * scare;
      y -= 0.04 * scare;
    }
    const px = x - POOL.cx, pz = z - POOL.cz;
    const pr = Math.hypot(px, pz);
    if (pr > 3.85) { const s = 3.85 / pr; x = POOL.cx + px * s; z = POOL.cz + pz * s; }
    if (z > 14.4) z = 14.4;
    return { x, y, z };
  }

  // ---------------- animals ----------------
  const animals = buildAnimals(scene);

  // ============================================================ per-frame update
  function update(t) {
    const cloud = atmo.cloud || 0;

    // ---- pool water surface, glints, stream flow ----
    poolRefs.water.position.y = POOL.waterY + 0.008 * Math.sin(t * 0.8);
    poolRefs.waterMat.opacity = 0.42 + 0.03 * Math.sin(t * 0.6 + 1);
    poolRefs.sheen.rotation.y = 0.07 * Math.sin(t * 0.23);
    const shs = 1 + 0.03 * Math.sin(t * 0.7);
    poolRefs.sheen.scale.set(shs, 1, shs);
    if (sheenMat) sheenMat.opacity = clamp((0.42 + 0.16 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 2.1 + 0.7)) * (1 - 0.45 * cloud), 0.08, 0.9);

    gardenRefs.stream.tex.offset.y = -((t * 0.35) % 1);
    gardenRefs.ripples.forEach((rp, i) => {
      const k = mod(t * 0.9 + i * 0.33, 1);
      const sc = 0.8 + 0.65 * k;
      rp.scale.set(sc, sc, 1);
      rp.material.opacity = 0.8 * (1 - k) * (1 - 0.3 * cloud);
    });

    const swt = shrineRefs.water;
    if (swt.stream) { swt.stream.material.opacity = 0.78 + 0.12 * Math.sin(t * 11); swt.stream.scale.y = 1 + 0.03 * Math.sin(t * 13.5); }
    if (swt.spill) swt.spill.material.opacity = 0.82 + 0.1 * Math.sin(t * 9.1);
    if (swt.spillChan) swt.spillChan.material.opacity = 0.85 + 0.1 * Math.sin(t * 8.3 + 1);
    if (swt.basinWater) swt.basinWater.material.opacity = 0.92 + 0.04 * Math.sin(t * 2.3);
    if (swt.waterfall) { swt.waterfall.material.opacity = 0.78 + 0.08 * Math.sin(t * 7.3); swt.waterfall.scale.x = 1 + 0.06 * Math.sin(t * 9.1); }
    if (swt.ripple) {
      const k = mod(t * 0.8, 1), sc = 1 + 0.35 * k;
      swt.ripple.scale.set(sc, sc, 1);
      swt.ripple.material.opacity = 0.7 * (1 - k);
    }

    // ---- floating fruit ----
    for (const L of poolRefs.limes) {
      L.g.position.y = L.y + 0.01 * Math.sin(t * 0.9 + L.ph);
      L.g.rotation.y = L.baseRy + L.spin * t;
      L.g.rotation.x = 0.018 * Math.sin(t * 0.8 + L.ph);
      L.g.rotation.z = 0.018 * Math.cos(t * 0.7 + L.ph * 1.3);
    }
    for (const s of poolRefs.stars) {
      s.m.rotation.y = s.baseRy + 0.14 * Math.sin(t * 0.35 + s.ph);
      s.m.position.y = s.baseY + 0.012 * Math.sin(t * 1.0 + s.ph);
    }
    for (const b of poolRefs.berries) b.m.position.y = b.y + 0.015 * Math.sin(t * 1.1 + b.ph);
    for (const lf of poolRefs.leaves) {
      lf.m.position.set(
        lf.x + 0.2 * Math.sin(t * 0.17 + lf.ph),
        POOL.waterY + 0.042 + 0.012 * Math.sin(t * 1.4 + lf.ph),
        lf.z + 0.13 * Math.cos(t * 0.13 + lf.ph * 1.3),
      );
      lf.m.rotation.set(0.02 * Math.sin(t * 1.2 + lf.ph), lf.ph + 0.3 * Math.sin(t * 0.3 + lf.ph), 0.02 * Math.cos(t * 1.1 + lf.ph));
    }

    // ---- koi ----
    {
      const ev = poolEventAt(t);
      const camD = Math.hypot(camera.position.x - POOL.cx, camera.position.z - POOL.cz);
      const scareBase = 1 - sstep(5.2, 8.4, camD);
      const scare = scareBase * (0.15 + 0.85 * (0.5 + 0.5 * Math.sin(t * 0.5 - 1.2)));
      const evNext = ev ? { x: ev.x, z: ev.z, age: ev.age + 0.07 } : null;
      for (const k of poolRefs.koi) {
        const p0 = koiPos(k, t, ev, scare, camera.position);
        const p1 = koiPos(k, t + 0.07, evNext, scare, camera.position);
        const dx = p1.x - p0.x, dz = p1.z - p0.z;
        if (dx * dx + dz * dz > 1e-9) k.lastYaw = Math.atan2(dx, dz);
        k.g.position.set(p0.x, p0.y, p0.z);
        k.g.rotation.set(0, k.lastYaw || 0, 0.06 * Math.sin(t * 2.2 + k.ph));
      }
    }

    // ---- goldfish ----
    for (const f of gardenRefs.goldfish) {
      const a = f.ph + t * f.sp;
      f.g.position.set(Math.cos(a) * f.rx, f.y + 0.014 * Math.sin(t * 1.6 + f.ph), Math.sin(a) * f.rz);
      const vx = -Math.sin(a) * f.rx * f.sp, vz = Math.cos(a) * f.rz * f.sp;
      f.g.rotation.y = Math.atan2(-vz, vx) + 0.18 * Math.sin(t * 5 + f.ph);
    }

    // ---- turtle ----
    {
      const TG = poolRefs.turtle;
      const u = mod(t, TU.P);
      let x, y, z, ry;
      if (u < 14) {
        x = TU.A.x; z = TU.A.z; y = TU.restY + 0.004 * Math.sin(t * 2);
        ry = TU.A.ry + 0.1 * Math.sin(t * 0.6) * sstep(0, 1.2, u);
      } else if (u < 16) {
        const k = (u - 14) / 2, e = sstep(0, 1, k);
        x = lerp(TU.A.x, TU.W0.x, e); z = lerp(TU.A.z, TU.W0.z, e);
        y = lerp(TU.restY, TU.swimY, sstep(0.12, 0.82, k));
        ry = angLerp(TU.A.ry + 0.1 * Math.sin(t * 0.6), tuYaw(TU.a0), sstep(0, 0.55, k));
      } else if (u < 28) {
        const a = TU.a0 + ((u - 16) / 12) * Math.PI * 3;
        const p = tuEll(a);
        x = p.x; z = p.z; y = TU.swimY + 0.012 * Math.sin(t * 1.7);
        ry = tuYaw(a);
      } else if (u < 30) {
        const k = (u - 28) / 2, e = sstep(0, 1, k);
        x = lerp(TU.W1.x, TU.B.x, e); z = lerp(TU.W1.z, TU.B.z, e);
        y = lerp(TU.swimY, TU.restY, sstep(0.3, 0.95, k));
        ry = angLerp(tuYaw(TU.a1), TU.B.ry, sstep(0.1, 0.7, k));
      } else if (u < 42) {
        x = TU.B.x; z = TU.B.z; y = TU.restY + 0.004 * Math.sin(t * 2.1 + 1);
        ry = TU.B.ry + 0.1 * Math.sin(t * 0.5 + 1) * sstep(0, 1.2, u - 30);
      } else {
        const k = (u - 42) / 4, e = sstep(0, 1, k);
        x = lerp(TU.B.x, TU.A.x, e); z = lerp(TU.B.z, TU.A.z, e);
        y = k < 0.5 ? lerp(TU.restY, TU.swimY, sstep(0, 0.3, k)) : lerp(TU.swimY, TU.restY, sstep(0.72, 1, k));
        const idleB = TU.B.ry + 0.1 * Math.sin(t * 0.5 + 1);
        const dirAB = Math.atan2(TU.A.x - TU.B.x, TU.A.z - TU.B.z);
        ry = angLerp(angLerp(idleB, dirAB, sstep(0, 0.3, k)), TU.A.ry, sstep(0.7, 1, k));
      }
      TG.position.set(x, y, z);
      TG.rotation.set(0, ry, 0.03 * Math.sin(t * 1.3));
    }

    // ---- dragonfly ----
    {
      const DG = poolRefs.dragonfly;
      const tt = mod(t - 4.7, DF.TC);
      const i = Math.min(5, Math.floor(tt / DF.SEG));
      const local = tt - i * DF.SEG;
      let x, y, z, yaw, pitch, roll;
      if (local < DF.HOV) {
        const p = dfHover(i, tt);
        x = p.x; y = p.y; z = p.z;
        yaw = dfYaw(i, tt);
        pitch = 0.12 * Math.sin(tt * 2.7 + i);
        roll = 0.08 * Math.sin(tt * 2.0 + i);
      } else {
        const k = clamp((local - DF.HOV) / 0.8, 0, 1);
        const A = dfHover(i, i * DF.SEG + DF.HOV);
        const j = (i + 1) % 6;
        const Bp = dfHover(j, j * DF.SEG);
        const e = sstep(0, 1, k);
        x = lerp(A.x, Bp.x, e);
        y = lerp(A.y, Bp.y, e) + 0.14 * Math.sin(Math.PI * k);
        z = lerp(A.z, Bp.z, e);
        const dir = Math.atan2(Bp.x - A.x, Bp.z - A.z);
        const yStart = dfYaw(i, i * DF.SEG + DF.HOV);
        const y1 = angLerp(yStart, dir, sstep(0, 0.35, k));
        yaw = angLerp(y1, dfYaw(j, j * DF.SEG), sstep(0.65, 1, k));
        pitch = 0.22 * Math.sin(Math.PI * k) + 0.12 * Math.sin(tt * 2.7 + i);
        roll = 0.2 * Math.cos(Math.PI * k) * (Math.sin(dir - yStart) >= 0 ? 1 : -1);
      }
      DG.position.set(x, y, z);
      DG.rotation.order = 'YXZ';
      DG.rotation.set(pitch, yaw, roll);
      const wings = poolRefs.dragonflyWings;
      for (let wi = 0; wi < wings.length; wi++) {
        const side = wi < 2 ? -1 : 1;
        const w = wings[wi];
        w.rotation.order = 'ZYX';
        w.rotation.set(-Math.PI / 2, 0, side * (0.3 + 0.55 * Math.sin(t * 46 + wi * 1.1 + (side > 0 ? 0.25 : 0))));
      }
    }

    // ---- shishiodoshi ----
    {
      const u = mod(t + 1.2, 5.6) / 5.6;
      let th;
      if (u < 0.66) th = 0.24 + 0.022 * Math.sin(t * 9) * sstep(0.3, 0.66, u);
      else if (u < 0.76) { const k = (u - 0.66) / 0.1; th = lerp(0.24, -0.62, k * k); }
      else if (u < 0.81) th = -0.62 + 0.02 * Math.sin(t * 30);
      else if (u < 0.86) { const k = (u - 0.81) / 0.05; th = lerp(-0.62, 0.24, k * k); }
      else if (u < 0.905) { const k = (u - 0.86) / 0.045; th = 0.24 - 0.085 * Math.sin(Math.PI * k); }
      else { const k = (u - 0.905) / 0.095; th = 0.24 + 0.035 * Math.exp(-5 * k) * Math.sin(k * 20); }
      gardenRefs.shishio.rotation.x = th;

      const flowing = 1 - sstep(0.7, 0.78, u);
      const drip = gardenRefs.shishioDrip;
      drip.material.opacity = 0.8 * flowing;
      drip.scale.y = (0.85 + 0.2 * Math.sin(t * 16)) * (0.2 + 0.8 * flowing);
      drip.visible = flowing > 0.01;

      if (shishioPour) shishioPour.material.opacity = 0.75 * sstep(0.67, 0.74, u) * (1 - sstep(0.8, 0.86, u));
      if (shishioSplash) {
        if (u >= 0.86 && u < 0.97) {
          const k = (u - 0.86) / 0.11, sc = 0.6 + 1.5 * k;
          shishioSplash.visible = true;
          shishioSplash.scale.set(sc, sc, 1);
          shishioSplash.material.opacity = 0.8 * (1 - k);
        } else shishioSplash.visible = false;
      }
    }

    // ---- maple leaves ----
    for (const L of mapleLeaves) {
      const age = mod(t - L.off, L.P);
      if (age < L.fallT) {
        const a = age, k = a / L.fallT;
        const vx = (L.lx - L.x0) / L.fallT, vz = (L.lz - L.z0) / L.fallT;
        const spAmt = Math.min(1, 4 * k) * (1 - sstep(0.75, 1, k));
        const x = L.x0 + vx * a + Math.cos(L.spinW * a + L.ph) * L.rad * spAmt;
        const z = L.z0 + vz * a + Math.sin(L.spinW * a + L.ph) * L.rad * spAmt;
        const y = lerp(L.y0, L.ly, k) + 0.04 * Math.sin(a * 5 + L.ph) * (1 - k);
        const rk = sstep(L.fallT - 0.25, L.fallT, a);
        const ry = L.ph + L.spinW * a * 0.9 * (1 - rk * 0.7);
        const rx = (1 - rk) * (0.7 * Math.sin(a * 2.6 + L.ph) + 0.35);
        const rz = (1 - rk) * 0.6 * Math.sin(a * 1.8 + L.ph * 1.7);
        putLeaf(L.im, L.i >> 1, x, y, z, rx, ry, rz, L.sc);
        continue;
      }
      const al = age - L.fallT;
      if (al > L.landDur + 0.65) { putLeaf(L.im, L.i >> 1, 0, -60, 0, 0, 0, 0, 0.0001); continue; }
      const fade = 1 - sstep(L.landDur, L.landDur + 0.65, al);
      let x, y, z, rx, ry, rz;
      if (L.mode === 'pool') {
        x = L.lx + Math.cos(L.driftYaw) * 0.045 * al;
        z = L.lz + Math.sin(L.driftYaw) * 0.045 * al;
        y = L.ly + 0.012 * Math.sin(t * 1.5 + L.ph) * sstep(0, 0.8, al);
        rx = 0.02 * Math.sin(t * 1.2 + L.ph);
        ry = L.ph + al * 0.12;
        rz = 0.02 * Math.cos(t * 1.1 + L.ph);
      } else if (L.mode === 'stream') {
        if (al < L.entryAge) {
          const p = streamAt(L.s0 + al * 0.62);
          x = p.x; z = p.z;
          y = 0.135 + 0.012 * Math.sin(t * 4 + L.ph) * sstep(0, 0.6, al);
          ry = Math.atan2(p.tx, p.tz) + 0.35 * Math.sin(t * 2.2 + L.ph);
          rx = 0.04 * Math.sin(t * 3.1 + L.ph);
          rz = 0.04 * Math.cos(t * 2.7 + L.ph);
        } else {
          const alx = al - L.entryAge;
          if (alx < L.hop) {
            const k = alx / L.hop, e = sstep(0, 1, k);
            const se = streamAt(STREAM_LEN);
            x = lerp(se.x, POOL_ENTRY.x, e);
            z = lerp(se.z, POOL_ENTRY.z, e);
            y = lerp(0.135, L.poolY, e) + 0.1 * Math.sin(Math.PI * k);
            ry = L.ph + k * 1.2;
            rx = 0.15 * Math.sin(Math.PI * k);
            rz = 0;
          } else {
            const ap = alx - L.hop;
            const ux = POOL.cx - POOL_ENTRY.x, uz = POOL.cz - POOL_ENTRY.z, ul = Math.hypot(ux, uz) || 1;
            const uxn = ux / ul, uzn = uz / ul;
            const d = Math.min(1.7, 0.13 * ap);
            const sw = sstep(0, 1.2, ap);
            x = POOL_ENTRY.x + uxn * d + Math.cos(ap * 0.5 + L.ph) * 0.16 * sw;
            z = POOL_ENTRY.z + uzn * d + Math.sin(ap * 0.42 + L.ph * 1.3) * 0.12 * sw;
            y = L.poolY + 0.014 * Math.sin(t * 1.4 + L.ph);
            ry = Math.atan2(uxn, uzn) + 0.4 * Math.sin(ap * 0.35 + L.ph);
            rx = 0.025 * Math.sin(t * 1.3 + L.ph);
            rz = 0.025 * Math.cos(t * 1.1 + L.ph);
          }
        }
      } else {
        x = L.lx; z = L.lz; y = L.ly + 0.004;
        rx = L.landKind === 'roof' ? -0.535 : 0.03 * Math.sin(t * 1.3 + L.ph);
        ry = L.ph;
        rz = 0.02 * Math.sin(t * 1.1 + L.ph * 1.3);
      }
      putLeaf(L.im, L.i >> 1, x, y, z, rx, ry, rz, L.sc * fade);
    }

    // ---- ginkgo ambient leaves ----
    for (const L of ginkgoLeaves) {
      const age = mod(t - L.off, L.P);
      const roofRx = L.landKind === 'roof' ? -0.535 : 0.03;
      if (age < L.fallT) {
        const a = age, k = a / L.fallT;
        const vx = (L.lx - L.x0) / L.fallT, vz = (L.lz - L.z0) / L.fallT;
        const sd = Math.hypot(vx, vz) || 1;
        const px = -vz / sd, pz = vx / sd;
        const lat = L.swayA * Math.sin(a * L.swayW + L.ph) * (1 - sstep(0.8, 1, k));
        const x = L.x0 + vx * a + px * lat;
        const z = L.z0 + vz * a + pz * lat;
        const y = lerp(L.y0, L.ly, Math.pow(k, 0.95)) + 0.03 * Math.sin(a * L.swayW * 2 + L.ph) * (1 - k);
        const rk = sstep(L.fallT - 0.3, L.fallT, a);
        const ry = Math.atan2(vx, vz) + 0.5 * Math.sin(a * L.swayW * 0.6 + L.ph) * (1 - rk);
        const rx = (1 - rk) * (0.4 + 0.65 * Math.sin(a * L.swayW + L.ph)) + rk * roofRx;
        const rz = (1 - rk) * 0.3 * Math.sin(a * L.swayW * 0.7 + L.ph);
        putLeaf(L.im, L.i >> 1, x, y, z, rx, ry, rz, L.sc);
      } else {
        const al = age - L.fallT;
        if (al > L.stay + 0.7) { putLeaf(L.im, L.i >> 1, 0, -60, 0, 0, 0, 0, 0.0001); continue; }
        const f = 1 - sstep(L.stay, L.stay + 0.7, al);
        putLeaf(L.im, L.i >> 1, L.lx, L.ly + 0.003, L.lz,
          L.landKind === 'roof' ? -0.535 : 0.03 * Math.sin(t * 1.2 + L.ph),
          L.ph + 0.15 * Math.sin(t * 0.8 + L.ph),
          0.02 * Math.sin(t * 1.0 + L.ph * 1.3), L.sc * f);
      }
    }

    // ---- gust ginkgo leaf rain ----
    for (const L of gustLeaves) {
      const kk = Math.floor((t - L.tBase) / GUST_PERIOD);
      let u = t - (L.tBase + kk * GUST_PERIOD);
      if (u < 0) u += GUST_PERIOD;
      if (u >= L.life) { putLeaf(L.im, L.i >> 1, 0, -60, 0, 0, 0, 0, 0.0001); continue; }
      const roofRx = L.landKind === 'roof' ? -0.535 : 0.03;
      if (u < L.travel) {
        const k = u / L.travel;
        const e = 1 - (1 - k) * (1 - k);
        const dx = L.lx - L.sx, dz = L.lz - L.sz, dl = Math.hypot(dx, dz) || 1;
        const px = -dz / dl, pz = dx / dl;
        const sway = L.swayA * Math.sin(u * L.swayW + L.ph) * (1 - k);
        const x = L.sx + dx * e + px * sway;
        const z = L.sz + dz * e + pz * sway;
        const y = lerp(L.sy, L.ly, k) + 0.04 * Math.sin(u * 5 + L.ph) * (1 - k);
        const rk = sstep(L.travel - 0.3, L.travel, u);
        const ry = L.ph + u * L.spin * (1 - rk);
        const rx = (1 - rk) * (0.45 + 0.7 * Math.sin(u * L.swayW + L.ph + 0.9)) + rk * roofRx;
        const rz = (1 - rk) * 0.35 * Math.sin(u * L.swayW * 0.8 + L.ph);
        putLeaf(L.im, L.i >> 1, x, y, z, rx, ry, rz, L.sc);
      } else {
        const al = u - L.travel;
        const f = 1 - clamp((al - L.stay) / L.fade, 0, 1);
        putLeaf(L.im, L.i >> 1, L.lx, L.ly + 0.004, L.lz, roofRx, L.ph, 0, L.sc * Math.max(0.0001, f));
      }
    }
    for (const im of leafMeshes) im.instanceMatrix.needsUpdate = true;

    // ---- pool ripple rings ----
    for (const r of poolRings) {
      const age = mod(t - r.t0, r.P);
      if (age < 2.6) {
        const k = age / 2.6;
        r.m.visible = true;
        r.m.position.set(r.x, POOL.waterY + 0.035, r.z);
        const sc = 0.22 + 1.3 * (1 - (1 - k) * (1 - k));
        r.m.scale.set(sc, sc, 1);
        r.mat.opacity = 0.78 * (1 - k) * (1 - 0.4 * cloud);
      } else r.m.visible = false;
    }

    // ---- steam & smoke ----
    const gSm = gustAt(t, 3.3);
    for (const p of puffs) {
      const k = mod(t + p.off, p.dur) / p.dur;
      if (p.kind === 'steam') {
        p.s.position.set(
          p.x + p.spread * Math.sin(k * 4.2 + p.ph) * (0.4 + k),
          p.y + p.rise * k,
          p.z + p.spread * Math.cos(k * 3.6 + p.ph * 1.3) * (0.4 + k),
        );
        const sz = lerp(p.s0, p.s1, k);
        p.s.scale.set(sz, sz, 1);
        p.s.material.opacity = p.op * Math.pow(Math.max(0, Math.sin(Math.PI * k)), 1.15) * (0.8 + 0.2 * Math.sin(t * 2.3 + p.ph));
      } else {
        const lean = (0.3 + 0.85 * gSm) * k * k * 1.35;
        p.s.position.set(
          p.x + WIND.x * lean + 0.08 * Math.sin(k * 6 + p.ph),
          p.y + 1.55 * k + 0.06 * Math.sin(k * 9 + p.ph),
          p.z + WIND.z * lean + 0.08 * Math.cos(k * 5 + p.ph),
        );
        const sz = 0.17 + 0.4 * k;
        p.s.scale.set(sz, sz, 1);
        p.s.material.opacity = 0.5 * Math.pow(Math.max(0, Math.sin(Math.PI * k)), 0.85) * (1 + 0.35 * gSm);
      }
    }

    // ---- swaying items ----
    for (const s of sways) {
      const g = gustAt(t, s.delay);
      s.obj.rotation[s.axis] = s.base
        + s.amp * (0.55 * Math.sin(t * s.speed + s.phase) + 0.3 * Math.sin(t * s.speed * 1.73 + s.phase * 2.3))
        + s.amp * s.gamp * g * (1 + 0.35 * Math.sin(t * s.speed * 2.6 + s.phase));
    }

    // ---- ema boards ----
    for (let i = 0; i < emaBoards.length; i++) {
      const b = emaBoards[i], bb = emaBase[i], ph = i * 0.63;
      const g = gustAt(t, 0.9 + i * 0.02);
      b.rotation.x = bb.x + 0.14 * Math.sin(t * 2.1 + ph) + g * (0.5 * Math.sin(t * 17 + ph * 3) + 0.22 * Math.sin(t * 23 + ph));
      b.rotation.y = bb.y + 0.08 * Math.sin(t * 1.9 + ph * 1.3) + g * 0.3 * Math.sin(t * 19 + ph * 1.7);
      b.rotation.z = bb.z + 0.1 * Math.sin(t * 1.7 + ph) + g * 0.32 * Math.sin(t * 20 + ph * 2.1);
    }

    // ---- inari flags ----
    for (let i = 0; i < inariFlags.length; i++) {
      const { F, flag } = inariFlags[i];
      const g = gustAt(t, 0.6 + i * 0.03), ph = i * 1.1;
      F.rotation.z = 0.05 * Math.sin(t * 1.3 + ph) + g * 0.05 * Math.sin(t * 5 + ph);
      F.rotation.x = 0.04 * Math.sin(t * 1.1 + ph * 1.7) + g * 0.04 * Math.sin(t * 4.3 + ph);
      if (flag) {
        flag.rotation.y = 0.25 * Math.sin(t * 3.1 + ph) + g * (0.45 * Math.sin(t * 12 + ph) + 0.2 * Math.sin(t * 16.5 + ph * 2));
        flag.rotation.z = 0.12 * Math.sin(t * 2.3 + ph) + g * 0.3 * Math.sin(t * 15 + ph);
        flag.rotation.x = g * 0.25 * Math.sin(t * 13.7 + ph * 1.3);
      }
    }

    // ---- flower stall bouquets ----
    for (let bi = 0; bi < studioRefs.flowerBuckets.length; bi++) {
      const bg = studioRefs.flowerBuckets[bi];
      const g = gustAt(t, 2.8 + bi * 0.045);
      bg.rotation.z = 0.05 * Math.sin(t * 1.3 + bi * 1.7) + g * 0.17 * Math.sin(t * 4.4 + bi * 1.3);
      bg.rotation.x = 0.04 * Math.sin(t * 1.1 + bi * 0.9) + g * 0.13 * Math.sin(t * 3.8 + bi * 0.7);
    }

    // ---- pinwheels (gust ripens sequentially from one end of the rack to the other) ----
    {
      const pws = gardenRefs.pinwheels, n = pws.length || 1;
      for (let i = 0; i < pws.length; i++) {
        const pw = pws[i];
        const delay = 1.4 + (i / n) * 1.0;
        const pulse = gustPulse(t, delay, 1.3);
        const g = gustAt(t, delay);
        pw.g.rotation.z = t * pw.sp * 0.45 + 0.85 * pw.sp * Math.sin(t * 0.45 + pw.ph) + pulse * 10.5 * pw.sp + g * 0.4 * pw.sp * Math.sin(t * 15 + i * 1.3);
      }
    }

    // ---- sketches lift at the corners ----
    for (let i = 0; i < studioRefs.sketchPapers.length; i++) {
      const sp = studioRefs.sketchPapers[i];
      const g = gustAt(t, 3.3 + i * 0.05);
      sp.m.rotation.set(-Math.PI / 2 + g * (0.28 + 0.08 * Math.sin(t * 9 + i * 1.7)), 0, sp.ry);
      sp.m.position.y = 0.012 + 0.05 * g;
    }

    // ---- notebook pages flip ----
    for (let i = 0; i < nbHinges.length; i++) {
      const hg = nbHinges[i];
      const g = gustAt(t, 3.4 + i * 0.45);
      const lift = sstep(0.12, 0.65, g);
      hg.rotation.z = Math.PI * 0.96 * lift + 0.3 * lift * Math.sin(t * 12 + i * 1.9) + 0.012 * Math.sin(t * 0.7 + i);
      hg.rotation.y = 0.05 * lift * Math.sin(t * 8 + i * 1.3);
    }

    // ---- ceiling fan, clock pendulum, planet mobile ----
    studioRefs.fan.rotation.y = t * 0.55;
    studioRefs.pendulum.rotation.z = 0.22 * Math.sin(t * 2.4);
    mob.group.position.y = mobBaseY + 0.05 * Math.sin(t * 0.45);
    mob.group.rotation.y = 0.35 * Math.sin(t * 0.22);
    for (let i = 0; i < mob.arms.length; i++) mob.arms[i].rotation.z = 0.075 * Math.sin(t * 0.7 + i * 1.3);

    // ---- orrery: rings, planets, motes, alignment flash + burst ----
    const kOr = Math.round((t - OR_T0) / OR_PERIOD);
    const te = OR_T0 + kOr * OR_PERIOD;
    const dOr = Math.abs(t - te);
    const sAlign = 1 - sstep(0.7, 2.4, dOr);
    const flash = Math.pow(Math.max(0, 1 - dOr / 1.15), 2);
    for (const ri of ringInit) {
      ri.pivot.quaternion.slerpQuaternions(ri.baseQ, ri.alignQ, sAlign);
      ri.rg.spinG.rotation.z = 0.4 * ri.rg.speed * t;
    }
    for (const pl of OR.planets) pl.piv.rotation.y = t * pl.speed * 1.6;
    OR.moteGroups.forEach((mg, gi) => {
      mg.pts.rotation.y = t * mg.speed * mg.dir * 1.4;
      mg.pts.rotation.x = 0.25 * Math.sin(t * 0.3 + gi * 2.1);
    });
    OR.orbMat.uniforms.uTime.value = t;
    OR.orbMat.uniforms.uFlash.value = flash;
    const gwS = 1.5 * (1 + 0.12 * flash + 0.12 * cloud + 0.05 * Math.sin(t * 2.1));
    OR.glowWarm.scale.set(gwS, gwS, 1);
    OR.glowWarm.material.opacity = clamp(0.72 + 0.14 * flash + 0.15 * cloud, 0, 1);
    const gcS = 2.6 * (1 + 0.15 * flash + 0.3 * cloud + 0.04 * Math.sin(t * 0.9 + 1));
    OR.glowCool.scale.set(gcS, gcS, 1);
    OR.glowCool.material.opacity = clamp(0.36 + 0.12 * flash + 0.25 * cloud, 0, 1);
    studioRefs.lights.orrery.intensity = 5.5 * (1 + 0.1 * Math.sin(t * 0.9 + 1) + 0.85 * cloud + 0.9 * flash);
    {
      const age = t - te;
      if (age > 0 && age < 2.4) {
        const k = age / 2.4, e = 1 - Math.pow(1 - k, 3);
        const rad = 0.34 + 2.2 * e;
        OR.burstMat.opacity = 0.95 * Math.pow(1 - k, 1.5);
        const sc = 1 - 0.55 * k;
        for (let i = 0; i < OR.burstItems.length; i++) {
          const it = OR.burstItems[i];
          const cp = Math.cos(it.ph);
          dummy.position.set(Math.cos(it.a) * rad * cp, Math.sin(it.ph) * rad * 0.75, Math.sin(it.a) * rad * cp);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          OR.burstMesh.setMatrixAt(i, dummy.matrix);
        }
        OR.burstMesh.instanceMatrix.needsUpdate = true;
        OR.burstMesh.visible = true;
      } else {
        OR.burstMat.opacity = 0;
        OR.burstMesh.visible = false;
      }
      const bk = Math.max(0, 1 - dOr / 0.75);
      const bk2 = Math.max(0, 1 - dOr / 0.9);
      OR.burstGlow.material.opacity = 0.6 * bk * bk;
      const bgs = 1.1 + 0.8 * bk2 * bk2;
      OR.burstGlow.scale.set(bgs, bgs, 1);
    }

    // ---- constellations ----
    for (const c of consts) {
      c.g.rotation.set(c.rx, c.ry, c.spinW * t);
      const o = clamp(0.2 + 0.8 * cloud + 0.9 * flash, 0, 1) * (0.82 + 0.18 * Math.sin(t * 1.4 + c.ph));
      c.pMat.opacity = o;
      c.lMat.opacity = o * 0.6;
    }

    // ---- warm glows ----
    for (const gm of glowMods) {
      const fl = 0.86 + 0.14 * Math.sin(t * 6.3 + gm.ph) + 0.05 * Math.sin(t * 13.7 + gm.ph * 2.3);
      gm.sprite.material.opacity = clamp(gm.base * (1 + gm.boost * cloud * fl), 0, 0.98);
    }

    // ---- animals (cat, fox, sparrows, crow) ----
    animals.update(t, camera);
  }

  onUpdate(update);
}
