import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { P, T, add, box, sph, plane, group, instanced, canvasTex, basic, glow, outline, rng } from './core.js';
import { stoneLantern } from './shrine.js';
import { maple, pine, pampas, bush, mossMound } from './plants.js';

export const KINKAKU = {
  x: 0.35, z: 10.35,
  basin: [-2.85, 7.25], basinY: 0.13,
};

export const kinkakuRefs = {
  dragonfly: null, dragonflyWings: [], basinWaterMat: null, basinRipples: [],
};

// roof tiers baked into assets/kinkaku.glb (used for leaf landing heights)
const ROOFS = [
  { y: 1.55, ew: 4.70, ed: 3.60, tw: 2.78, td: 1.88, rise: 0.56, upturn: 0.17, thick: 0.085 },
  { y: 2.60, ew: 3.90, ed: 3.00, tw: 1.84, td: 1.84, rise: 0.52, upturn: 0.15, thick: 0.08 },
  { y: 3.75, ew: 2.60, ed: 2.60, tw: 0.08, td: 0.08, rise: 1.06, upturn: 0.22, thick: 0.085 },
];
const ROOF_POW = 1.35;

// height of the pavilion roof surface at world (x, z), or null if the point is not over a roof
export function kinkakuRoofY(x, z) {
  const dx = Math.abs(x - KINKAKU.x), dz = Math.abs(z - KINKAKU.z);
  for (let i = ROOFS.length - 1; i >= 0; i--) {
    const r = ROOFS[i];
    const ex = r.ew / 2, ez = r.ed / 2, tx = r.tw / 2, tz = r.td / 2;
    if (dx > ex || dz > ez) continue;
    const sx = ex > tx ? Math.min(1, Math.max(0, (ex - dx) / (ex - tx))) : 1;
    const sz = ez > tz ? Math.min(1, Math.max(0, (ez - dz) / (ez - tz))) : 1;
    const s = Math.min(sx, sz);
    const hx = ex + (tx - ex) * s, hz = ez + (tz - ez) * s;
    const u = Math.min(1, dx / Math.max(0.001, hx)), v = Math.min(1, dz / Math.max(0.001, hz));
    return r.y + r.rise * Math.pow(s, ROOF_POW) + r.upturn * Math.pow(1 - s, 2) * Math.pow(u * v, 2.2);
  }
  return null;
}

// ---------------- golden pavilion (Blender-authored glTF) ----------------
const PAVILION_MATS = {
  gold: { c: 0xe9c35c, ol: 1.5 },
  gold_hi: { c: 0xf7db7f, ol: 1.4 },
  gold_dk: { c: 0xc99a3c, ol: 1.4 },
  plaster: { c: P.plaster, ol: 1.5 },
  wood_dark: { c: P.woodDark, ol: 1.4 },
  wood_mid: { c: P.woodMid, ol: 1.3 },
  wood: { c: P.wood, ol: 1.3 },
  tile: { c: P.tile, ol: 1.8 },
  tile_dark: { c: P.tileDark, ol: 1.5 },
  window: { c: 0x352b2e, ol: false, cast: false },
  window_gold: { c: 0x3a2c2a, ol: false, cast: false },
  stone: { c: P.stone, ol: 1.6 },
  stone_light: { c: P.stoneLight, ol: 1.4 },
  stone_dark: { c: P.stoneDark, ol: 1.3 },
};

async function buildPavilion(g) {
  const k = group(g, KINKAKU.x, 0, KINKAKU.z, 0, 'pavilion');
  const gltf = await new GLTFLoader().loadAsync(new URL('../assets/kinkaku.glb', import.meta.url).href);
  const src = [];
  gltf.scene.traverse((o) => { if (o.isMesh) src.push(o); });
  for (const o of src) {
    const info = PAVILION_MATS[o.material.name];
    if (!info) { console.warn('kinkaku: unknown material', o.material.name); continue; }
    const geo = o.geometry;
    if (!geo.getAttribute('uv')) {
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 2), 2));
    }
    const m = new THREE.Mesh(geo, T(info.c));
    m.name = 'kv:' + o.material.name;
    m.position.copy(o.position);
    m.quaternion.copy(o.quaternion);
    m.scale.copy(o.scale);
    m.castShadow = info.cast !== false;
    m.receiveShadow = true;
    k.add(m);
    if (info.ol) outline(m, info.ol);
  }
  glow(k, 0xffe6a0, 1.08, 0, 5.7, 0, 0.22);
  return k;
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

export async function buildKinkaku(scene) {
  const g = group(scene, 0, 0, 0, 0, 'kinkaku');
  buildForecourt(g);
  buildBasin(g);
  await buildPavilion(g);
  buildPlanting(g);
  return g;
}
