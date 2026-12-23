import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, torus, group, instanced, canvasTex, basic, glow, rng } from './core.js';
import { stoneLantern } from './shrine.js';
import { maple, pine, pampas, bush, mossMound } from './plants.js';

export const KINKAKU = {
  x: 0.35, z: 10.35,
  basin: [-2.85, 7.25], basinY: 0.13,
};

export const kinkakuRefs = {
  dragonfly: null, dragonflyWings: [], basinWaterMat: null, basinRipples: [],
};

// roof tiers (local to the pavilion): eave size, top opening, eave height, rise, corner upturn, shell thickness
const ROOFS = [
  { y: 1.50, ew: 4.70, ed: 3.60, tw: 2.78, td: 1.88, rise: 0.56, upturn: 0.17, thick: 0.085 },
  { y: 2.36, ew: 3.90, ed: 3.00, tw: 1.84, td: 1.84, rise: 0.54, upturn: 0.15, thick: 0.08 },
  { y: 3.44, ew: 2.60, ed: 2.60, tw: 0.08, td: 0.08, rise: 1.14, upturn: 0.22, thick: 0.085 },
];
const ROOF_POW = 1.35;

// height of the pavilion roof surface at world (x, z), or null if the point is not over a roof
export function kinkakuRoofY(x, z) {
  const dx = Math.abs(x - KINKAKU.x), dz = Math.abs(z - KINKAKU.z);
  for (let i = ROOFS.length - 1; i >= 0; i--) {
    const r = ROOFS[i];
    const ex = r.ew / 2, ez = r.ed / 2, tx = r.tw / 2, tz = r.td / 2;
    if (dx > ex || dz > ez) continue;
    const sx = ex > tx ? (ex - dx) / (ex - tx) : 1;
    const sz = ez > tz ? (ez - dz) / (ez - tz) : 1;
    const s = Math.min(1, Math.max(0, sx, sz));
    const hx = ex + (tx - ex) * s, hz = ez + (tz - ez) * s;
    const u = Math.min(1, dx / Math.max(0.001, hx)), v = Math.min(1, dz / Math.max(0.001, hz));
    return r.y + r.rise * Math.pow(s, ROOF_POW) + r.upturn * Math.pow(1 - s, 2) * Math.pow(u * v, 2.2);
  }
  return null;
}

// closed shell for a hipped/pyramidal roof with a concave profile and upturned eave corners
function roofShellGeo(eaveW, eaveD, topW, topD, rise, upturn, thick) {
  const NS = 6, NU = 7, W = NU + 1;
  const pos = [], idx = [];
  const P0 = (s, u, v, yo) => {
    const hx = (eaveW + (topW - eaveW) * s) / 2, hz = (eaveD + (topD - eaveD) * s) / 2;
    const y = rise * Math.pow(s, ROOF_POW) + upturn * Math.pow(1 - s, 2) * Math.pow(Math.abs(u * v), 2.2) + yo;
    return [u * hx, y, v * hz];
  };
  const surf = (yo, flip) => {
    const base = pos.length / 3;
    for (let is = 0; is <= NS; is++) for (let iv = 0; iv <= NU; iv++) for (let iu = 0; iu <= NU; iu++) {
      const p = P0(is / NS, -1 + (2 * iu) / NU, -1 + (2 * iv) / NU, yo);
      pos.push(p[0], p[1], p[2]);
    }
    const at = (is, iv, iu) => base + (is * W + iv) * W + iu;
    for (let is = 0; is < NS; is++) for (let iv = 0; iv < NU; iv++) for (let iu = 0; iu < NU; iu++) {
      const a = at(is, iv, iu), b = at(is, iv, iu + 1), c = at(is, iv + 1, iu), d = at(is, iv + 1, iu + 1);
      if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
  };
  surf(0, false);
  surf(-thick, true);
  const quad = (t1, t2, b1, b2) => pos.push(...t1, ...t2, ...b1, ...t2, ...b2, ...b1);
  for (let i = 0; i < NU; i++) {
    const a0 = -1 + (2 * i) / NU, a1 = -1 + (2 * (i + 1)) / NU;
    quad(P0(0, a0, -1, 0), P0(0, a1, -1, 0), P0(0, a0, -1, -thick), P0(0, a1, -1, -thick)); // -z eave
    quad(P0(0, a1, 1, 0), P0(0, a0, 1, 0), P0(0, a1, 1, -thick), P0(0, a0, 1, -thick));   // +z eave
    quad(P0(0, 1, a0, 0), P0(0, 1, a1, 0), P0(0, 1, a0, -thick), P0(0, 1, a1, -thick));   // +x eave
    quad(P0(0, -1, a1, 0), P0(0, -1, a0, 0), P0(0, -1, a1, -thick), P0(0, -1, a0, -thick)); // -x eave
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function lattice(parent, x, y, z, w, h, ry, frameCol, panelCol, bars = 6) {
  const g = group(parent, x, y, z, ry);
  box(g, w + 0.1, h + 0.1, 0.05, frameCol, 0, 0, 0, { ol: 1.2 });
  box(g, w, h, 0.06, panelCol, 0, 0, 0.004, { ol: false, cast: false });
  for (let i = 0; i < bars; i++) {
    box(g, 0.028, h, 0.025, frameCol, -w / 2 + (w * (i + 0.5)) / bars, 0, 0.04, { ol: false, cast: false });
  }
  return g;
}

function railRun(parent, x0, z0, x1, z1, y, h, col, colTop, postW = 0.075) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
  const n = Math.max(1, Math.round(len / 0.5));
  const ry = Math.atan2(-dz, dx);
  for (let i = 0; i <= n; i++) {
    box(parent, postW, h, postW, col, x0 + (dx * i) / n, y + h / 2, z0 + (dz * i) / n, { ol: 1.2 });
  }
  box(parent, len, 0.05, 0.07, colTop, (x0 + x1) / 2, y + h, (z0 + z1) / 2, { ry, ol: 1.3 });
  box(parent, len, 0.035, 0.045, col, (x0 + x1) / 2, y + h * 0.5, (z0 + z1) / 2, { ry, ol: 1.1 });
}

// ---------------- golden pavilion ----------------
function buildPavilion(g) {
  const k = group(g, KINKAKU.x, 0, KINKAKU.z, 0, 'pavilion');
  const ST = P.stone, STL = P.stoneLight, STD = P.stoneDark;
  const GOLD = 0xe9c35c, GOLD_HI = 0xf7db7f, GOLD_DK = 0xc99a3c;
  const WD = P.woodDark, WM = P.woodMid, PL = P.plaster;
  const TILE = P.tile, WINDOW = 0x352b2e;

  // stone plinth, slab and front steps
  box(k, 5.4, 0.3, 4.4, T(ST), 0, 0.15, 0, { ol: 1.6 });
  box(k, 5.52, 0.08, 4.52, T(STL), 0, 0.34, 0, { ol: 1.5 });
  for (let i = 0; i < 3; i++) {
    box(k, 1.6, 0.12, 0.32, T(i % 2 ? ST : STL), 0, 0.30 - i * 0.115, 2.34 + i * 0.3, { ol: 1.4 });
  }
  box(k, 0.22, 0.26, 0.22, T(STD), -2.55, 0.22, 2.08, { ol: 1.3 });
  box(k, 0.22, 0.26, 0.22, T(STD), 2.55, 0.22, 2.08, { ol: 1.3 });

  // ---- first floor: white plaster hall with timber frame, veranda and railing ----
  const Y0 = 0.38, H1 = 1.12;
  box(k, 4.3, 0.05, 3.22, T(WD), 0, Y0 + 0.01, 0, { ol: 1.3 });
  box(k, 4.24, 0.07, 3.16, T(WM), 0, Y0 + 0.06, 0, { ol: 1.5 });
  box(k, 3.44, H1, 2.44, T(PL), 0, Y0 + H1 / 2, 0, { ol: 1.5 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(k, 0.15, H1 + 0.04, 0.15, T(WD), sx * 1.68, Y0 + H1 / 2, sz * 1.18, { ol: 1.5 });
  }
  for (const sz of [-1, 1]) {
    box(k, 3.52, 0.11, 0.13, T(WD), 0, Y0 + H1 - 0.05, sz * 1.2, { ol: 1.4 });
    box(k, 3.52, 0.1, 0.13, T(WD), 0, Y0 + 0.05, sz * 1.2, { ol: 1.4 });
    for (const sx of [-0.56, 0.56]) box(k, 0.1, H1, 0.12, T(WD), sx, Y0 + H1 / 2, sz * 1.2, { ol: 1.3 });
  }
  for (const sx of [-1, 1]) {
    box(k, 0.13, 0.11, 2.52, T(WD), sx * 1.72, Y0 + H1 - 0.05, 0, { ol: 1.4 });
    box(k, 0.13, 0.1, 2.52, T(WD), sx * 1.72, Y0 + 0.05, 0, { ol: 1.4 });
    for (const sz of [-0.42, 0.42]) box(k, 0.12, H1, 0.1, T(WD), sx * 1.72, Y0 + H1 / 2, sz, { ol: 1.3 });
  }
  for (const sx of [-0.56, 0.56]) lattice(k, sx, Y0 + 0.56, 1.235, 0.76, 0.62, 0, T(WD), T(WINDOW), 6);
  lattice(k, 1.735, Y0 + 0.56, 0, 0.92, 0.62, Math.PI / 2, T(WD), T(WINDOW), 8);
  lattice(k, -1.735, Y0 + 0.56, 0, 0.92, 0.62, -Math.PI / 2, T(WD), T(WINDOW), 8);
  lattice(k, 0, Y0 + 0.56, -1.235, 1.0, 0.6, Math.PI, T(WD), T(WINDOW), 8);

  // veranda railing (opening at the front steps) with gold corner finials
  const dY = Y0 + 0.095, rH = 0.26;
  railRun(k, -2.02, 1.5, -0.58, 1.5, dY, rH, T(WD), T(WD));
  railRun(k, 0.58, 1.5, 2.02, 1.5, dY, rH, T(WD), T(WD));
  railRun(k, -2.02, -1.5, 2.02, -1.5, dY, rH, T(WD), T(WD));
  railRun(k, -2.02, 1.5, -2.02, -1.5, dY, rH, T(WD), T(WD));
  railRun(k, 2.02, 1.5, 2.02, -1.5, dY, rH, T(WD), T(WD));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    sph(k, 0.05, T(GOLD), sx * 2.02, dY + rH + 0.07, sz * 1.5, { seg: 8, ol: 1.1 });
  }

  // ---- roofs ----
  const roofCol = T(TILE);
  ROOFS.forEach((r, i) => {
    add(k, roofShellGeo(r.ew, r.ed, r.tw, r.td, r.rise, r.upturn, r.thick), roofCol, 0, r.y, 0, { ol: 1.8 });
    const cx = r.ew / 2 - 0.03, cz = r.ed / 2 - 0.03;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(k, new THREE.SphereGeometry(0.075, 7, 5), T(GOLD), sx * cx, r.y + r.upturn + 0.02, sz * cz, { sy: 0.75, ol: 1.1 });
    }
    if (i === 2) {
      // gold hip ridges on the top roof
      const apex = 0.04, ay = r.y + r.rise;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const c0 = [sx * (r.ew / 2 - 0.03), r.y + r.upturn + 0.01, sz * (r.ed / 2 - 0.03)];
        const hm = (r.ew + r.tw) / 4, hd = (r.ed + r.td) / 4;
        const my = r.y + r.rise * Math.pow(0.5, ROOF_POW) + r.upturn * 0.25;
        const c1 = [sx * hm, my + 0.01, sz * hd];
        const c2 = [sx * apex, ay - 0.02, sz * apex];
        limbGold(k, c0, c1, 0.03, 0.024, GOLD_HI);
        limbGold(k, c1, c2, 0.024, 0.018, GOLD_HI);
      }
    }
  });

  // ---- second floor (gold, railed balcony) ----
  const F2 = 1.56, H2 = 0.98;
  box(k, 2.84, H2, 1.94, T(GOLD), 0, F2 + H2 / 2, 0, { ol: 1.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(k, 0.11, H2 + 0.06, 0.11, T(GOLD_DK), sx * 1.38, F2 + H2 / 2, sz * 0.93, { ol: 1.3 });
  }
  for (const sz of [-1, 1]) {
    box(k, 2.94, 0.09, 0.1, T(GOLD_HI), 0, F2 + H2 - 0.045, sz * 0.98, { ol: 1.3 });
    box(k, 2.94, 0.08, 0.1, T(GOLD_HI), 0, F2 + 0.04, sz * 0.98, { ol: 1.3 });
  }
  for (const sx of [-1, 1]) {
    box(k, 0.1, 0.09, 2.04, T(GOLD_HI), sx * 1.43, F2 + H2 - 0.045, 0, { ol: 1.3 });
    box(k, 0.1, 0.08, 2.04, T(GOLD_HI), sx * 1.43, F2 + 0.04, 0, { ol: 1.3 });
  }
  for (const sx of [-0.64, 0.64]) {
    lattice(k, sx, F2 + 0.5, 0.985, 0.72, 0.56, 0, T(GOLD_HI), T(0x3a2c2a), 5);
    lattice(k, sx, F2 + 0.5, -0.985, 0.72, 0.56, Math.PI, T(GOLD_HI), T(0x3a2c2a), 5);
  }
  lattice(k, 1.435, F2 + 0.5, 0, 0.86, 0.56, Math.PI / 2, T(GOLD_HI), T(0x3a2c2a), 6);
  lattice(k, -1.435, F2 + 0.5, 0, 0.86, 0.56, -Math.PI / 2, T(GOLD_HI), T(0x3a2c2a), 6);
  // balcony deck + gold railing resting on the lower roof
  box(k, 2.94, 0.06, 2.04, T(GOLD_DK), 0, 2.07, 0, { ol: 1.4 });
  const bY = 2.1, bH = 0.24;
  railRun(k, -1.42, 0.97, 1.42, 0.97, bY, bH, T(GOLD), T(GOLD_HI), 0.055);
  railRun(k, -1.42, -0.97, 1.42, -0.97, bY, bH, T(GOLD), T(GOLD_HI), 0.055);
  railRun(k, -1.42, 0.97, -1.42, -0.97, bY, bH, T(GOLD), T(GOLD_HI), 0.055);
  railRun(k, 1.42, 0.97, 1.42, -0.97, bY, bH, T(GOLD), T(GOLD_HI), 0.055);

  // ---- third floor (all gold, lattice windows) ----
  const F3 = 2.56, H3 = 1.0;
  box(k, 1.94, H3, 1.94, T(GOLD), 0, F3 + H3 / 2, 0, { ol: 1.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(k, 0.1, H3 + 0.04, 0.1, T(GOLD_DK), sx * 0.93, F3 + H3 / 2, sz * 0.93, { ol: 1.3 });
  }
  for (const sz of [-1, 1]) box(k, 2.02, 0.09, 0.1, T(GOLD_HI), 0, F3 + H3 - 0.045, sz * 0.975, { ol: 1.3 });
  for (const sx of [-1, 1]) box(k, 0.1, 0.09, 2.02, T(GOLD_HI), sx * 0.975, F3 + H3 - 0.045, 0, { ol: 1.3 });
  lattice(k, 0, F3 + 0.51, 0.975, 0.72, 0.64, 0, T(GOLD_HI), T(0x4a3428), 5);
  lattice(k, 0, F3 + 0.51, -0.975, 0.72, 0.64, Math.PI, T(GOLD_HI), T(0x4a3428), 5);
  lattice(k, 0.975, F3 + 0.51, 0, 0.72, 0.64, Math.PI / 2, T(GOLD_HI), T(0x4a3428), 5);
  lattice(k, -0.975, F3 + 0.51, 0, 0.72, 0.64, -Math.PI / 2, T(GOLD_HI), T(0x4a3428), 5);

  // ---- finial, golden phoenix and a soft halo ----
  cyl(k, 0.1, 0.13, 0.1, T(GOLD_DK), 0, 4.62, 0, { seg: 10, ol: 1.3 });
  cyl(k, 0.035, 0.05, 0.42, T(GOLD), 0, 4.82, 0, { seg: 8, ol: 1.2 });
  for (const [fy, fr] of [[4.72, 0.11], [4.81, 0.085], [4.9, 0.065]]) {
    torus(k, fr, 0.018, T(GOLD_HI), 0, fy, 0, { rx: Math.PI / 2, seg: 12, rseg: 5, ol: 1.0 });
  }
  const ph = group(k, 0, 5.0, 0, 0.5, 'phoenix');
  const G1 = T(GOLD), G2 = T(GOLD_HI), G3 = T(GOLD_DK);
  add(ph, new THREE.SphereGeometry(1, 9, 7), G1, 0, 0.06, 0, { sx: 0.07, sy: 0.065, sz: 0.13, ol: 1.1 });
  limbGold(ph, [0, 0.1, 0.07], [0, 0.2, 0.13], 0.032, 0.022, GOLD);
  sph(ph, 0.042, G2, 0, 0.22, 0.15, { seg: 7, ol: 1.0 });
  cone(ph, 0.016, 0.07, G3, 0, 0.22, 0.2, { rx: Math.PI / 2, seg: 5, ol: false });
  cone(ph, 0.02, 0.07, G3, 0, 0.27, 0.12, { rx: -0.5, seg: 5, ol: 0.9 });
  for (const s of [-1, 1]) {
    add(ph, new THREE.SphereGeometry(1, 7, 5), G2, s * 0.15, 0.14, 0.01, { sx: 0.17, sy: 0.03, sz: 0.085, rz: s * 0.62, ol: 1.0 });
    add(ph, new THREE.SphereGeometry(1, 7, 5), G1, s * 0.24, 0.21, -0.02, { sx: 0.12, sy: 0.026, sz: 0.07, rz: s * 0.5, ol: 1.0 });
  }
  limbGold(ph, [0, 0.05, -0.08], [-0.07, 0.2, -0.3], 0.024, 0.012, GOLD_HI);
  limbGold(ph, [0, 0.05, -0.08], [0, 0.24, -0.34], 0.024, 0.012, GOLD);
  limbGold(ph, [0, 0.05, -0.08], [0.07, 0.2, -0.3], 0.024, 0.012, GOLD_HI);
  glow(k, 0xffe6a0, 1.05, 0, 5.14, 0, 0.24);
}

function limbGold(parent, a, b, r0, r1, color) {
  const va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = vb.clone().sub(va), len = dir.length();
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const m = cyl(parent, r1, r0, len, T(color), mid.x, mid.y, mid.z, { seg: 6, ol: 1.0 });
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

// ---------------- raked white gravel forecourt ----------------
function buildForecourt(g) {
  const rakeTex = canvasTex(256, 256, (ctx, w, h) => {
    const r = rng(73);
    ctx.fillStyle = '#e9e2cf'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,252,240,0.5)' : 'rgba(170,160,135,0.32)';
      ctx.fillRect(r() * w, r() * h, 1.5 + r() * 2, 1.5 + r() * 2);
    }
    for (let y = 10; y < h; y += 16) {
      ctx.strokeStyle = 'rgba(160,148,120,0.34)'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.08 + y) * 1.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,252,242,0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y + 5 + Math.sin(x * 0.08 + y + 1) * 1.5);
      ctx.stroke();
    }
  });
  const FX = 0.75, FZ = 13.63, FW = 6.6, FD = 2.05;
  plane(g, FW, FD, T(0xffffff, { map: rakeTex }), FX, 0.03, FZ, { rx: -Math.PI / 2 });
  const km = T(P.stone);
  box(g, FW + 0.2, 0.07, 0.1, km, FX, 0.045, FZ - FD / 2, { ol: 1.2, cast: false });
  box(g, FW + 0.2, 0.07, 0.1, km, FX, 0.045, FZ + FD / 2, { ol: 1.2, cast: false });
  box(g, 0.1, 0.07, FD + 0.1, km, FX - FW / 2, 0.045, FZ, { ol: 1.2, cast: false });
  box(g, 0.1, 0.07, FD + 0.1, km, FX + FW / 2, 0.045, FZ, { ol: 1.2, cast: false });
}

// ---------------- spring basin where the stream ends ----------------
function buildBasin(g) {
  const [bx, bz] = KINKAKU.basin;
  const r = rng(4711);
  const wMat = basic(0x5ab9de, { transparent: true, opacity: 0.88 });
  const water = add(g, new THREE.CircleGeometry(0.62, 20), wMat, bx, KINKAKU.basinY, bz, { rx: -Math.PI / 2, ol: false, cast: false, recv: false });
  water.renderOrder = 2;
  kinkakuRefs.basinWaterMat = wMat;
  // rock ring with a gap where the stream enters
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockA = [], rockB = [], rockC = [];
  const entry = Math.atan2(6.78 - bz, -2.54 - bx);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.15;
    let da = Math.abs(a - entry) % (Math.PI * 2);
    if (da > Math.PI) da = Math.PI * 2 - da;
    if (da < 0.5) continue;
    const rad = 0.68 + (r() - 0.5) * 0.06;
    const sx = 0.17 + r() * 0.1, sy = 0.13 + r() * 0.08, sz = 0.16 + r() * 0.09;
    const it = {
      p: [bx + Math.cos(a) * rad, KINKAKU.basinY - 0.04 + sy * 0.5, bz + Math.sin(a) * rad],
      r: [(r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4], s: [sx, sy, sz],
    };
    (i % 3 === 0 ? rockA : i % 3 === 1 ? rockB : rockC).push(it);
  }
  instanced(g, rockGeo, P.stone, rockA, { ol: 1.3 });
  instanced(g, rockGeo, P.stoneDark, rockB, { ol: 1.3 });
  instanced(g, rockGeo, P.stoneLight, rockC, { ol: 1.3 });
  // expanding rings on the basin surface
  for (let i = 0; i < 3; i++) {
    const mat = basic(0xf2fdff, { transparent: true, opacity: 0, depthWrite: false });
    const m = add(g, new THREE.TorusGeometry(1, 0.022, 5, 22), mat, bx, KINKAKU.basinY + 0.02, bz, { rx: Math.PI / 2, ol: false, cast: false, recv: false });
    m.renderOrder = 4;
    kinkakuRefs.basinRipples.push({ m, mat, ph: i / 3 });
  }
  mossMound(g, bx + 0.66, 0.02, bz + 0.3, 0.28, P.mossDark);
  mossMound(g, bx - 0.64, 0.02, bz - 0.28, 0.24, P.mossDark);
  mossMound(g, bx + 0.12, 0.02, bz - 0.66, 0.26, P.mossDark);
  add(g, rockGeo, T(P.stoneDark), bx + 0.36, 0.1, bz + 0.62, { sx: 0.2, sy: 0.14, sz: 0.18, ry: 0.7, ol: 1.4 });
  add(g, rockGeo, T(P.stone), bx - 0.6, 0.09, bz + 0.42, { sx: 0.17, sy: 0.12, sz: 0.15, ry: 0.3, ol: 1.3 });

  // red dragonfly that patrols the basin and forecourt
  const DG = group(g, -1.6, 1.2, 11.5, 0.4, 'dragonfly');
  add(DG, new THREE.SphereGeometry(1, 7, 5), T(P.vermilion), 0, 0, 0, { sx: 0.03, sy: 0.03, sz: 0.11, ol: 1.0, cast: false });
  sph(DG, 0.045, T(0xb8321f), 0, 0.01, 0.14, { seg: 7, ol: 1.0, cast: false });
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xf6fbff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const w1 = add(DG, new THREE.PlaneGeometry(0.3, 0.085), wingMat, s * 0.17, 0.03, 0.05, { rx: -Math.PI / 2, ry: 0, rz: s * 0.25, ol: false, cast: false });
    const w2 = add(DG, new THREE.PlaneGeometry(0.26, 0.075), wingMat, s * 0.15, 0.03, -0.06, { rx: -Math.PI / 2, rz: -s * 0.25, ol: false, cast: false });
    w1.renderOrder = 4; w2.renderOrder = 4;
    kinkakuRefs.dragonflyWings.push(w1, w2);
  }
  kinkakuRefs.dragonfly = DG;
}

// ---------------- planting & garden dressing around the pavilion ----------------
function buildPlanting(g) {
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rocks = [
    [-2.28, 12.72, 0.24, 0.17, 0.2, P.stoneDark], [3.18, 12.66, 0.2, 0.14, 0.18, P.stone],
    [-2.42, 8.24, 0.22, 0.16, 0.19, P.stone], [3.12, 8.42, 0.21, 0.15, 0.18, P.stoneDark],
    [-3.72, 14.42, 0.26, 0.18, 0.22, P.stoneDark],
  ];
  for (const [x, z, sx, sy, sz, c] of rocks) {
    add(g, rockGeo, T(c), x, sy * 0.55, z, { sx, sy, sz, ry: x * 1.7, ol: 1.4 });
    mossMound(g, x + sx * 0.9, 0.02, z - sz * 0.5, 0.26, P.mossDark);
  }
  for (const [x, z, rm] of [[-2.62, 9.6, 0.34], [-2.56, 11.2, 0.3], [3.28, 9.6, 0.32], [3.32, 11.3, 0.3], [4.42, 12.72, 0.26]]) {
    mossMound(g, x, 0.02, z, rm, P.moss);
  }
  // stone lanterns (the right one doubles as a sparrow perch)
  stoneLantern(g, 5.55, 0, 13.35, 0.5, { ry: -0.3, lit: true });
  stoneLantern(g, -5.55, 0, 9.1, 0.62, { ry: 0.3 });
  // pine leaning toward the golden roof, autumn maple at the front-left
  pine(g, 5.85, 0, 9.95, -1, 0.82);
  maple(g, -3.35, 13.78, 0.62, [P.mapleRed, P.mapleOrange, P.mapleDeep], 26);
  pampas(g, 4.55, 0, 14.34, 0.78, 3);
  pampas(g, -5.9, 0, 12.65, 0.88, 5);
  bush(g, 4.55, 0, 13.75, 0.3, P.mossDark, P.moss, P.flowerRed, 17);
  bush(g, -5.2, 0, 14.25, 0.32, P.mossDark, P.moss, null, 18);
}

export function buildKinkaku(scene) {
  const g = group(scene, 0, 0, 0, 0, 'kinkaku');
  buildForecourt(g);
  buildBasin(g);
  buildPavilion(g);
  buildPlanting(g);
  return g;
}
