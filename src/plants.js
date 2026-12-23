import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, torus, group, outline, instanced, rng, rr, pick } from './core.js';

const blobGeo = new THREE.SphereGeometry(1, 12, 9);
const UP = new THREE.Vector3(0, 1, 0);

// tapered limb between two points
export function limb(parent, a, b, r0, r1, color, o = {}) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const m = cyl(parent, r1, r0, len, color, mid.x, mid.y, mid.z, Object.assign({ seg: 8 }, o));
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  return m;
}

export function blob(parent, x, y, z, sx, sy, sz, color, ol = 1.5) {
  return add(parent, blobGeo, color, x, y, z, { sx, sy, sz, ol });
}

// ---------------- leaf geometries ----------------
function fanLeaves(lobes, r0, depth) {
  const shape = new THREE.Shape();
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI * 2;
    const r = r0 * (depth + (1 - depth) * Math.pow(Math.abs(Math.cos((lobes / 2) * th)), 1.5));
    const x = Math.sin(th) * r, y = Math.cos(th) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}
export const leafMapleGeo = fanLeaves(5, 0.28, 0.45);
export const leafRoundGeo = (() => {
  const g = new THREE.CircleGeometry(0.16, 7);
  g.rotateX(-Math.PI / 2);
  return g;
})();
export const leafGinkgoGeo = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(-0.2, 0.3);
  shape.quadraticCurveTo(-0.15, 0.42, -0.02, 0.33);
  shape.lineTo(0, 0.26);
  shape.lineTo(0.02, 0.33);
  shape.quadraticCurveTo(0.15, 0.42, 0.2, 0.3);
  shape.closePath();
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  return g;
})();

// ---------------- trees ----------------
// Japanese maple: layered red/orange cloud canopy
export function maple(parent, x, z, sc = 1, tones = [P.mapleRed, P.mapleOrange, P.mapleDeep], seed = 1, opts = {}) {
  const r = rng(seed * 131 + 7);
  const g = group(parent, x, opts.y || 0, z, r() * 6.28);
  const th = 1.55 * sc;
  limb(g, [0, 0, 0], [0.08 * sc, th * 0.55, 0.05 * sc], 0.16 * sc, 0.11 * sc, P.woodDark, { ol: 1.5 });
  limb(g, [0.08 * sc, th * 0.55, 0.05 * sc], [-0.12 * sc, th, -0.05 * sc], 0.11 * sc, 0.07 * sc, P.woodDark, { ol: 1.5 });
  const top = [-0.12 * sc, th, -0.05 * sc];
  const branches = [
    [[0.75 * sc, th + 0.45 * sc, 0.35 * sc], 0.06 * sc],
    [[-0.8 * sc, th + 0.35 * sc, 0.3 * sc], 0.06 * sc],
    [[0.1 * sc, th + 0.55 * sc, -0.75 * sc], 0.06 * sc],
    [[-0.2 * sc, th + 0.5 * sc, 0.7 * sc], 0.05 * sc],
  ];
  branches.forEach(([b, rad]) => limb(g, top, b, rad, rad * 0.45, P.woodDark, { ol: 1.4 }));
  const cy = th + 0.62 * sc;
  const blobs = [
    [0, cy + 0.25 * sc, 0, 1.18, 0.72, 1.18],
    [0.85, cy, 0.3, 0.82, 0.58, 0.82],
    [-0.85, cy + 0.05, 0.25, 0.86, 0.6, 0.86],
    [0.15, cy + 0.15, -0.78, 0.82, 0.56, 0.82],
    [-0.2, cy + 0.05, 0.82, 0.78, 0.56, 0.78],
    [0.55, cy + 0.62, -0.25, 0.7, 0.5, 0.7],
    [-0.5, cy + 0.6, -0.4, 0.66, 0.48, 0.66],
    [0.0, cy + 0.75, 0.35, 0.62, 0.46, 0.62],
  ];
  blobs.forEach((b, i) => {
    const c = tones[i % tones.length];
    blob(g, b[0] * sc, b[1], b[2] * sc, b[3] * sc, b[4] * sc, b[5] * sc, c, 1.6);
  });
  // highlight small puffs on top
  for (let i = 0; i < 4; i++) {
    const a = r() * 6.28, rad = r() * 0.7 * sc;
    blob(g, Math.cos(a) * rad, cy + (0.72 + r() * 0.2) * sc, Math.sin(a) * rad, 0.36 * sc, 0.26 * sc, 0.36 * sc, tones[1], 1.3);
  }
  return g;
}

// Great ginkgo: trunk, spreading roots that clasp the plateau corner, broad golden canopy.
// Placed with group scale s: roots hug a corner whose edges sit at local +E (front) and -E (left).
export const GINKGO_SCALE = 0.72;
export function ginkgo(parent, x, y, z) {
  const g = group(parent, x, y, z, 0, 'ginkgo');
  g.scale.setScalar(GINKGO_SCALE);
  const W = P.woodDark;
  const CY = 0.85, CR = 1.14;
  // trunk (slightly leaning, wide base)
  limb(g, [0, 0, 0], [0.15, 2.3, -0.1], 0.78, 0.56, W, { ol: 1.9 });
  limb(g, [0.15, 2.3, -0.1], [0.35, 4.5, 0.05], 0.56, 0.45, W, { ol: 1.9 });
  limb(g, [0.35, 4.5, 0.05], [0.2, 6.2, 0.1], 0.45, 0.33, W, { ol: 1.8 });
  // main limbs
  const tops = [
    [2.5, 8.6, 0.8, 0.24], [-2.2, 8.8, 0.6, 0.24], [0.6, 9.0, -2.2, 0.22],
    [1.4, 9.6, 2.2, 0.2], [-1.6, 9.5, -1.6, 0.2], [0.4, 10.6, 0.4, 0.22],
    [-2.6, 7.8, -1.2, 0.17], [2.8, 8.0, -1.0, 0.17],
  ];
  tops.forEach(([tx, ty, tz, rad]) => {
    const bx = tx * CR, by = ty * CY, bz = tz * CR;
    limb(g, [0.2, 6.0, 0.05], [bx * 0.55, (6.0 + by) / 2 + 0.3, bz * 0.55], rad * 0.9, rad * 0.6, W, { ol: 1.6 });
    limb(g, [bx * 0.55, (6.0 + by) / 2 + 0.3, bz * 0.55], [bx, by, bz], rad * 0.6, rad * 0.32, W, { ol: 1.6 });
  });
  // canopy blobs: broad dome
  const tones = [P.ginkgo, P.ginkgoDeep, P.ginkgoLight, P.ginkgo];
  const blobs = [
    [0, 11.3, 0.2, 2.6, 1.9, 2.6],
    [2.6, 10.2, 0.7, 2.0, 1.5, 2.0],
    [-2.6, 10.0, 0.4, 2.1, 1.55, 2.1],
    [0.7, 10.0, -2.5, 2.0, 1.5, 2.0],
    [1.2, 10.2, 2.6, 1.95, 1.45, 1.95],
    [-1.7, 10.1, 2.1, 1.8, 1.35, 1.8],
    [-1.5, 10.3, -2.2, 1.85, 1.4, 1.85],
    [0.2, 12.9, 0.0, 1.9, 1.5, 1.9],
    [1.9, 12.2, -0.9, 1.5, 1.2, 1.5],
    [-1.8, 12.0, 0.7, 1.55, 1.2, 1.55],
    [0.4, 11.6, 1.8, 1.5, 1.15, 1.5],
    [-0.2, 12.0, -1.7, 1.45, 1.15, 1.45],
  ];
  blobs.forEach((b, i) => blob(g, b[0] * CR, b[1] * CY, b[2] * CR, b[3] * CR, b[4] * CY, b[5] * CR, tones[i % tones.length], 1.7));
  // lighter top puffs
  const hi = [[0.6, 13.7, 0.3, 1.0], [-0.9, 13.3, -0.6, 0.9], [1.0, 13.0, -1.3, 0.8], [-0.4, 13.4, 1.1, 0.9], [2.0, 11.6, 1.2, 0.8]];
  hi.forEach(([bx, by, bz, s]) => blob(g, bx * CR, by * CY, bz * CR, s * CR, s * CY * 0.7, s * CR, P.ginkgoLight, 1.4));

  // roots: clasp the front edge (z=+E) and left edge (x=-E) of the corner, drape down the wall face
  const rootCol = P.woodDark;
  const roots = [
    [[0.2, 0.5, 0.2], [1.6, 0.28, 1.1], [2.9, 0.05, 1.85], [3.6, -0.6, 2.05], [4.1, -1.5, 2.08]],
    [[0.1, 0.45, 0.3], [0.3, 0.2, 1.1], [0.5, -0.05, 1.9], [0.55, -1.1, 2.06], [0.6, -2.4, 2.05]],
    [[-0.2, 0.5, 0.1], [-1.1, 0.3, 0.45], [-1.7, 0.12, 0.6], [-2.03, -0.45, 0.68], [-2.06, -1.5, 0.75]],
    [[0.1, 0.45, -0.2], [0.7, 0.2, -1.9], [0.9, 0.02, -3.3]],
    [[-0.3, 0.5, 0.2], [-1.1, 0.25, 0.9], [-1.7, -0.1, 1.5], [-2.02, -1.0, 1.85], [-2.05, -2.0, 2.0]],
    [[0.35, 0.55, 0.05], [1.5, 0.3, -0.9], [2.7, 0.05, -1.5]],
    [[0.3, 0.4, 0.3], [1.5, 0.22, 0.9], [2.4, 0.06, 1.3]],
  ];
  roots.forEach((pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const r0 = 0.26 - i * 0.045, r1 = 0.22 - i * 0.045;
      limb(g, pts[i], pts[i + 1], Math.max(0.07, r0), Math.max(0.05, r1), rootCol, { ol: 1.5 });
    }
  });
  // shimenawa rope + shide on trunk
  torus(g, 0.6, 0.08, P.straw, 0.22, 2.55, 0.0, { rx: Math.PI / 2, ry: 0.1, seg: 18, ol: 1.4 });
  torus(g, 0.54, 0.06, P.straw, 0.33, 2.92, 0.03, { rx: Math.PI / 2, seg: 18, ol: 1.3 });
  for (let i = 0; i < 4; i++) {
    const a = -0.6 + i * 0.42;
    const sx = 0.58 + Math.sin(a) * 0.56, sz = 0.05 + Math.cos(a) * 0.54;
    box(g, 0.15, 0.46, 0.02, P.white, sx, 2.36 - (i % 2) * 0.05, sz, { ry: a, ol: 1.1 });
  }
  return g;
}

// Cedar (sugi): tall layered conical evergreen
export function cedar(parent, x, y, z, h = 7, seed = 1) {
  const r = rng(seed * 97 + 3);
  const g = group(parent, x, y, z, r() * 6);
  cyl(g, 0.1, 0.16, h * 0.45, P.woodDark, 0, h * 0.225, 0, { seg: 8, ol: 1.5 });
  const layers = 4;
  const tones = [P.cedarDark, P.cedar, P.cedarDark, P.cedar];
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1);
    const ry = h * (0.34 + 0.5 * k);
    const rad = (1.25 - 0.78 * k) * (h / 7) * 1.35;
    const ch = h * 0.36 * (1 - k * 0.28);
    add(g, new THREE.ConeGeometry(rad, ch, 9), tones[i], 0, ry + ch * 0.35, 0, { ol: 1.6, ry: r() * 2 });
  }
  return g;
}

// Bamboo grove along a line
export function bambooRow(parent, x0, z0, x1, z1, n, seed = 5, baseY = 0) {
  const r = rng(seed * 53 + 9);
  const g = group(parent, 0, baseY, 0);
  const stalkGeo = new THREE.CylinderGeometry(0.05, 0.065, 1, 6);
  const stalkItems = [];
  const leafItems = [];
  const leafItems2 = [];
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0.5 : i / (n - 1);
    const bx = x0 + (x1 - x0) * k + (r() - 0.5) * 0.7;
    const bz = z0 + (z1 - z0) * k + (r() - 0.5) * 0.7;
    const h = 3.6 + r() * 1.8;
    const lean = (r() - 0.5) * 0.16;
    stalkItems.push({ p: [bx, h / 2, bz], r: [lean, r() * 3, lean * 0.6], s: [1, h, 1] });
    // node rings illusion: add darker thin rings via leaf clusters top
    for (let j = 0; j < 5; j++) {
      const ly = h * (0.68 + r() * 0.34);
      const lx = bx + lean * ly + (r() - 0.5) * 0.9;
      const lz = bz + lean * ly + (r() - 0.5) * 0.9;
      const s = 0.32 + r() * 0.28;
      (j % 2 ? leafItems : leafItems2).push({ p: [lx, ly, lz], r: [r() * 0.8, r() * 3, r() * 0.8], s: [s * 1.3, s * 0.5, s * 1.3] });
    }
  }
  instanced(g, stalkGeo, P.bamboo, stalkItems, { ol: 1.3 });
  instanced(g, blobGeo, P.bambooLight, leafItems, { ol: 1.2, cast: true });
  instanced(g, blobGeo, P.bambooDark, leafItems2, { ol: 1.2, cast: true });
  return g;
}

// Pine leaning over the water
export function pine(parent, x, y, z, leanX = 1, sc = 1) {
  const g = group(parent, x, y, z, 0, 'pine');
  const W = P.woodDark;
  limb(g, [0, 0, 0], [0.5 * leanX * sc, 1.1 * sc, 0.05], 0.2 * sc, 0.14 * sc, W, { ol: 1.6 });
  limb(g, [0.5 * leanX * sc, 1.1 * sc, 0.05], [1.5 * leanX * sc, 1.9 * sc, 0.12], 0.14 * sc, 0.1 * sc, W, { ol: 1.6 });
  limb(g, [1.5 * leanX * sc, 1.9 * sc, 0.12], [2.5 * leanX * sc, 2.35 * sc, 0.0], 0.1 * sc, 0.06 * sc, W, { ol: 1.5 });
  limb(g, [0.9 * leanX * sc, 1.5 * sc, 0.05], [0.6 * leanX * sc, 2.25 * sc, -0.7 * sc], 0.08 * sc, 0.05 * sc, W, { ol: 1.5 });
  limb(g, [1.7 * leanX * sc, 2.05 * sc, 0.1], [1.4 * leanX * sc, 2.8 * sc, 0.75 * sc], 0.07 * sc, 0.045 * sc, W, { ol: 1.5 });
  const pads = [
    [2.55, 2.5, 0.0, 1.05, 0.34, 0.85],
    [0.6, 2.42, -0.72, 0.85, 0.3, 0.75],
    [1.45, 2.95, 0.72, 0.8, 0.28, 0.7],
    [1.65, 2.7, -0.1, 0.95, 0.32, 0.85],
    [0.15, 1.95, 0.15, 0.65, 0.24, 0.6],
  ];
  pads.forEach((p, i) => blob(g, p[0] * leanX * sc, p[1] * sc, p[2] * sc, p[3] * sc, p[4] * sc, p[5] * sc, i % 2 ? P.pine : P.pineDark, 1.6));
  return g;
}

// Bare persimmon tree full of orange fruit
export function persimmon(parent, x, y, z, sc = 1, seed = 11) {
  const r = rng(seed);
  const g = group(parent, x, y, z, 0.4, 'persimmon');
  const W = P.woodDark;
  limb(g, [0, 0, 0], [0.1 * sc, 1.5 * sc, 0.05], 0.17 * sc, 0.12 * sc, W, { ol: 1.6 });
  limb(g, [0.1 * sc, 1.5 * sc, 0.05], [-0.1 * sc, 2.8 * sc, 0], 0.12 * sc, 0.07 * sc, W, { ol: 1.6 });
  const fork = [-0.1 * sc, 2.8 * sc, 0];
  const tips = [];
  const ends = [
    [1.05, 3.7, 0.45], [-1.1, 3.6, 0.3], [0.15, 3.8, -1.05], [0.3, 4.0, 0.85], [-0.6, 4.1, -0.6], [0.9, 4.2, -0.5],
  ];
  ends.forEach(([ex, ey, ez]) => {
    const mid = [fork[0] + (ex - fork[0]) * 0.55, fork[1] + (ey - fork[1]) * 0.55, fork[2] + (ez - fork[2]) * 0.55];
    limb(g, fork, mid, 0.06 * sc, 0.04 * sc, W, { ol: 1.4 });
    limb(g, mid, [ex * sc, ey * sc, ez * sc], 0.04 * sc, 0.02 * sc, W, { ol: 1.3 });
    tips.push([ex * sc, ey * sc, ez * sc]);
    // twigs
    limb(g, mid, [mid[0] + (r() - 0.5) * 0.8 * sc, mid[1] + 0.5 * sc, mid[2] + (r() - 0.5) * 0.8 * sc], 0.03 * sc, 0.012 * sc, W, { ol: 1.2 });
  });
  const fruits = [];
  tips.forEach(([tx, ty, tz]) => {
    for (let i = 0; i < 3; i++) {
      fruits.push({ p: [tx + (r() - 0.5) * 0.42, ty - 0.12 - r() * 0.35, tz + (r() - 0.5) * 0.42], s: 0.085 * sc + r() * 0.03 });
    }
    fruits.push({ p: [tx * 0.8, ty - 0.3, tz * 0.8], s: 0.1 * sc });
  });
  instanced(g, new THREE.SphereGeometry(1, 8, 6), P.persimmon, fruits, { ol: 1.2 });
  return g;
}

// ---------------- small plants ----------------
export function mossMound(parent, x, y, z, r, color = P.mossDark) {
  return add(parent, blobGeo, color, x, y + r * 0.18, z, { sx: r, sy: r * 0.32, sz: r, ol: false, cast: false });
}

// spider lily cluster (higanbana): red spidery blooms on stems
export function spiderLilyCluster(parent, x, y, z, count = 9, seed = 3, scale = 1) {
  const r = rng(seed * 17 + 1);
  const g = group(parent, x, y, z, 0);
  const stems = [];
  const flowers = [];
  for (let i = 0; i < count; i++) {
    const px = (r() - 0.5) * 0.9 * scale, pz = (r() - 0.5) * 0.9 * scale;
    const h = (0.32 + r() * 0.22) * scale;
    stems.push({ p: [px, h / 2, pz], s: [0.7 * scale, h, 0.7 * scale] });
    flowers.push({ p: [px, h + 0.04, pz], r: [r() * 0.5, r() * 3, r() * 0.5], s: 0.17 * scale * (0.85 + r() * 0.35) });
    // spidery petals: small cones around
  }
  instanced(g, new THREE.CylinderGeometry(0.018, 0.022, 1, 5), P.bambooDark, stems, { ol: false, cast: false });
  instanced(g, new THREE.SphereGeometry(1, 7, 5), P.flowerRed, flowers, { ol: 1.0, cast: false });
  // petal spikes
  const spikes = [];
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 5; k++) {
      const f = flowers[i];
      spikes.push({ p: [f.p[0] + Math.cos(k * 1.256) * 0.12 * scale, f.p[1] + 0.04, f.p[2] + Math.sin(k * 1.256) * 0.12 * scale], r: [Math.sin(k * 1.256) * 1.1, 0, -Math.cos(k * 1.256) * 1.1], s: [0.35 * scale, 0.9 * scale, 0.35 * scale] });
    }
  }
  instanced(g, new THREE.ConeGeometry(0.07, 0.24, 4), P.flowerRed, spikes, { ol: false, cast: false });
  // small green leaves at base
  const leaves = [];
  for (let i = 0; i < 5; i++) leaves.push({ p: [(r() - 0.5) * 0.5 * scale, 0.1, (r() - 0.5) * 0.5 * scale], r: [0.4 + r() * 0.4, r() * 3, 0], s: [0.12 * scale, 0.5 * scale, 0.06 * scale] });
  instanced(g, new THREE.ConeGeometry(0.5, 1.6, 3), P.bambooDark, leaves, { ol: false, cast: false });
  return g;
}

// big chrysanthemum bloom (pom-pom)
export function chrysanthemum(parent, x, y, z, color, size = 0.26, stemH = 0.5) {
  const g = group(parent, x, y, z, 0);
  cyl(g, 0.028, 0.036, stemH, P.bambooDark, 0, stemH / 2, 0, { seg: 6, ol: false });
  blob(g, 0, stemH + size * 0.6, 0, size, size * 0.82, size, color, 1.3);
  // outer petals ring
  const pet = new THREE.ConeGeometry(size * 0.3, size * 0.8, 4);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    add(g, pet, color, Math.cos(a) * size * 0.82, stemH + size * 0.45, Math.sin(a) * size * 0.82, { rz: -Math.cos(a) * 1.25, rx: Math.sin(a) * 1.25, ol: 1.0 });
  }
  // leaves
  add(g, new THREE.ConeGeometry(0.1, 0.3, 3), P.bambooDark, 0.12, stemH * 0.45, 0, { rz: -1.1, ol: false });
  return g;
}

export function pampas(parent, x, y, z, sc = 1, seed = 1) {
  const r = rng(seed * 29 + 5);
  const g = group(parent, x, y, z, r() * 3);
  for (let i = 0; i < 5; i++) {
    const lean = (r() - 0.5) * 0.5;
    const h = (0.8 + r() * 0.5) * sc;
    const bx = (r() - 0.5) * 0.35 * sc, bz = (r() - 0.5) * 0.35 * sc;
    cyl(g, 0.014, 0.02, h, P.straw, bx + lean * 0.2, h / 2, bz, { seg: 5, ol: false, rz: lean });
    // plume
    add(g, blobGeo, i % 2 ? P.plaster : P.straw, bx + lean * 0.42, h + 0.06 * sc, bz, { sx: 0.1 * sc, sy: 0.3 * sc, sz: 0.1 * sc, rz: lean * 1.4, ol: 1.1, cast: false });
    // blades
    add(g, new THREE.ConeGeometry(0.05 * sc, 0.7 * sc, 3), P.mossDark, bx, 0.32 * sc, bz, { rz: lean * 1.6 + 0.2, ol: false, cast: false });
    add(g, new THREE.ConeGeometry(0.05 * sc, 0.62 * sc, 3), P.bambooDark, bx + 0.05, 0.28 * sc, bz, { rz: -0.5, rx: 0.3, ol: false, cast: false });
  }
  return g;
}

export function bush(parent, x, y, z, r = 0.5, color = P.mossDark, tone2 = P.moss, berries = null, seed = 2) {
  const rr2 = rng(seed * 31 + 3);
  const g = group(parent, x, y, z, 0);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const a = rr2() * 6.28, rad = rr2() * r * 0.5;
    blob(g, Math.cos(a) * rad, r * (0.45 + rr2() * 0.3), Math.sin(a) * rad, r * (0.65 + rr2() * 0.3), r * (0.55 + rr2() * 0.25), r * (0.65 + rr2() * 0.3), i % 2 ? color : tone2, 1.5);
  }
  if (berries) {
    const items = [];
    for (let i = 0; i < Math.round(r * 26); i++) {
      const a = rr2() * 6.28, ph = rr2() * 1.1 + 0.2, rad = r * 0.95;
      items.push({ p: [Math.cos(a) * Math.cos(ph) * rad, r * 0.55 + Math.sin(ph) * rad * 0.55, Math.sin(a) * Math.cos(ph) * rad], s: 0.075 });
    }
    instanced(g, new THREE.SphereGeometry(1, 7, 5), berries, items, { ol: 1.0, cast: false });
  }
  return g;
}

export function mushroom(parent, x, y, z, s = 1, color = 0xd65a3a) {
  const g = group(parent, x, y, z, 0);
  cyl(g, 0.03 * s, 0.045 * s, 0.12 * s, P.plaster, 0, 0.06 * s, 0, { seg: 6, ol: 1.1 });
  add(g, new THREE.SphereGeometry(0.11 * s, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), color, 0, 0.11 * s, 0, { sy: 0.8, ol: 1.2 });
  return g;
}
