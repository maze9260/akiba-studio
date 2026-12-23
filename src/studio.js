import * as THREE from 'three';
import { P, T, PLAT_Y, add, box, cyl, sph, cone, plane, torus, group, outline, instanced, canvasTex, lathe, glow, basic, rng } from './core.js';
import { tex } from './textures.js';

// Studio geometry reference (shared with interior.js / animation.js)
export const S = {
  x0: -14.4, x1: -8.3, z0: -7.8, z1: -1.7,
  cx: -11.35, cz: -4.75,
  wallH: 2.55,
  top: PLAT_Y + 2.55, // 3.33
  ridgeY: PLAT_Y + 2.55 + 2.35, // 5.68
  ridgeZ: -4.75,
  eaveZ: 0.78, eaveY: PLAT_Y + 2.64, // 3.42
  backEaveZ: -8.56, backEaveY: PLAT_Y + 2.64,
  plat: { x0: -14.7, x1: -5.7, z0: -8.3, z1: 0.8 },
  engFront: { x0: -14.4, x1: -6.0, z0: -1.7, z1: 0.5 },
  engRight: { x0: -8.3, x1: -6.0, z0: -7.8, z1: -1.7 },
  stepsCX: -10.0,
  doorOpen: { x0: -11.35, x1: -8.36 },
};

export const studioRefs = {
  sway: {},        // animated swaying groups
  lights: {},
  orrery: {},
  fan: null,
  pendulum: null,
  planetsMobile: null,
  steam: [],
  lanterns: [],
  flowerBuckets: [],
  skylight: null,
};

export function buildStudio(scene) {
  const g = group(scene, 0, 0, 0, 0, 'studio');
  buildPlatform(g);
  buildWalls(g);
  buildRoof(g);
  buildEngawa(g);
  buildFlowerStall(g);
  return g;
}

// ---------------- platform ----------------
function buildPlatform(g) {
  const { x0, x1, z0, z1 } = S.plat;
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const floorMat = T(0xffffff, { map: tex.plankFloor });
  const deckTop = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.plankFloor });
  const deck = box(g, w, 0.26, d, deckTop, cx, PLAT_Y - 0.13, cz, { ol: 1.6 });
  deck.material.map.wrapS = deck.material.map.wrapT = THREE.RepeatWrapping;
  deck.material.map.repeat.set(2.2, 2.2);
  // trim rim
  const trimC = P.woodDark;
  box(g, w + 0.08, 0.1, 0.1, trimC, cx, PLAT_Y - 0.05, z1 + 0.03, { ol: 1.4 });
  box(g, w + 0.08, 0.1, 0.1, trimC, cx, PLAT_Y - 0.05, z0 - 0.03, { ol: 1.4 });
  box(g, 0.1, 0.1, d + 0.08, trimC, x0 - 0.03, PLAT_Y - 0.05, cz, { ol: 1.4 });
  box(g, 0.1, 0.1, d + 0.08, trimC, x1 + 0.03, PLAT_Y - 0.05, cz, { ol: 1.4 });

  // foundation stones + posts
  const postXs = [x0 + 0.25, x0 + 2.35, x0 + 4.5, x0 + 6.65, x1 - 0.25];
  const postZs = [z0 + 0.25, z0 + 3.0, z0 + 5.75, z1 - 0.25];
  const stoneMat = T(P.stone);
  postXs.forEach((px) => {
    postZs.forEach((pz) => {
      cyl(g, 0.21, 0.24, 0.1, stoneMat, px, 0.05, pz, { seg: 10, ol: 1.4 });
      box(g, 0.16, 0.5, 0.16, P.woodDark, px, 0.33, pz, { ol: 1.4 });
    });
  });

  // stored things in the gap under the floor
  const potMat = T(0xb56b43);
  lathe(g, [[0, 0], [0.16, 0], [0.22, 0.18], [0.19, 0.36], [0.22, 0.4], [0, 0.4]], potMat, -8.6, 0.04, 0.45, { ol: 1.4, seg: 12 });
  lathe(g, [[0, 0], [0.13, 0], [0.18, 0.15], [0.16, 0.3], [0, 0.3]], potMat, -7.6, 0.04, 0.5, { ol: 1.3, seg: 12 });
  lathe(g, [[0, 0], [0.1, 0], [0.15, 0.13], [0.13, 0.24], [0, 0.24]], T(0xc98a5e), -6.6, 0.04, 0.42, { ol: 1.3, seg: 12 });
  // wooden crate
  box(g, 0.62, 0.4, 0.46, P.woodMid, -9.8, 0.24, 0.48, { ol: 1.5 });
  box(g, 0.66, 0.05, 0.5, P.wood, -9.8, 0.43, 0.48, { ol: 1.4 });
  box(g, 0.58, 0.04, 0.42, P.woodDark, -9.8, 0.3, 0.48, { ol: false });
  // crate + pot on the right side gap
  box(g, 0.5, 0.36, 0.6, P.wood, -6.15, 0.24, -2.6, { ol: 1.5 });
  lathe(g, [[0, 0], [0.15, 0], [0.2, 0.16], [0.18, 0.34], [0, 0.34]], potMat, -6.2, 0.04, -4.0, { ol: 1.3, seg: 12 });
}

// ---------------- walls ----------------
function buildWalls(g) {
  const { x0, x1, z0, z1, cx, cz, wallH, top } = S;
  const H = wallH + PLAT_Y; // world y of wall top
  const woodC = P.woodDark;
  const plaster = T(P.plaster);
  const wallG = group(g, 0, 0, 0, 0, 'studio-walls');

  // corner & structural posts
  const posts = [
    [x0, z0], [x0, z1], [x1, z0], [x1, z1],   // 4 corners
    [x0, cz],                                  // ridge support on cut side
    [x0 + (x1 - x0) / 2, z0], [x0 + (x1 - x0) / 2, z0], // mid back post (dedup below)
  ];
  const uniq = [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [x0, cz]];
  uniq.forEach(([px, pz]) => box(wallG, 0.16, wallH, 0.16, woodC, px, PLAT_Y + wallH / 2, pz, { ol: 1.6 }));
  // extra back-wall mid post
  box(wallG, 0.14, wallH, 0.14, woodC, cx, PLAT_Y + wallH / 2, z0, { ol: 1.5 });

  // top wall plate beams (perimeter)
  box(wallG, x1 - x0 + 0.3, 0.18, 0.2, woodC, cx, H - 0.02, z0, { ol: 1.6 });
  box(wallG, x1 - x0 + 0.3, 0.18, 0.2, woodC, cx, H - 0.02, z1, { ol: 1.6 });
  box(wallG, 0.2, 0.18, z1 - z0 + 0.3, woodC, x0, H - 0.02, cz, { ol: 1.6 });
  box(wallG, 0.2, 0.18, z1 - z0 + 0.3, woodC, x1, H - 0.02, cz, { ol: 1.6 });

  // ---- back wall (z0) ----
  const bw = x1 - x0 - 0.16;
  box(wallG, bw, wallH - 0.2, 0.1, plaster, cx, PLAT_Y + (wallH - 0.2) / 2, z0 + 0.01, { ol: false });
  // wainscot dark boards
  box(wallG, bw, 0.42, 0.06, T(0x5c4030), cx, PLAT_Y + 0.21, z0 + 0.07, { ol: 1.2 });
  box(wallG, bw, 0.06, 0.08, P.wood, cx, PLAT_Y + 0.45, z0 + 0.08, { ol: 1.2 });
  // horizontal rail
  box(wallG, bw, 0.08, 0.08, P.wood, cx, PLAT_Y + 1.98, z0 + 0.075, { ol: 1.2 });

  // ---- right wall (x1) with round window ----
  const winZ = -4.15, winY = 2.2, winR = 0.56;
  const shape = new THREE.Shape();
  const wHalf = (z1 - z0) / 2 - 0.02;
  shape.moveTo(-wHalf, 0); shape.lineTo(wHalf, 0); shape.lineTo(wHalf, wallH - 0.14); shape.lineTo(-wHalf, wallH - 0.14); shape.closePath();
  const hole = new THREE.Path();
  // shape x maps to world z - cz  (rotateY(-PI/2): shape x -> world z)
  const hx = winZ - cz, hy = winY - PLAT_Y;
  hole.absarc(hx, hy, winR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: 24 });
  wallGeo.rotateY(-Math.PI / 2); // shape x -> world z, extrude -> world -x
  const rw = new THREE.Mesh(wallGeo, plaster);
  rw.position.set(-8.3, PLAT_Y, cz);
  rw.castShadow = true; rw.receiveShadow = true;
  wallG.add(rw);
  // wainscot on right wall
  box(wallG, 0.06, 0.42, z1 - z0 - 0.1, T(0x5c4030), -8.24, PLAT_Y + 0.21, cz, { ol: 1.2 });
  box(wallG, 0.08, 0.06, z1 - z0 - 0.1, P.wood, -8.23, PLAT_Y + 0.45, cz, { ol: 1.2 });
  // round window frame (both faces) + lattice + glass
  const frameMat = T(P.wood);
  const ringOut = torus(wallG, winR + 0.03, 0.085, frameMat, -8.36, winY, winZ, { ry: Math.PI / 2, seg: 28, ol: 1.5 });
  const ringIn = torus(wallG, winR + 0.03, 0.075, frameMat, -8.205, winY, winZ, { ry: Math.PI / 2, seg: 28, ol: 1.5 });
  // lattice bars inside circle
  for (let i = -1; i <= 1; i++) {
    const chord = Math.sqrt(Math.max(0, winR * winR - (i * 0.28) * (i * 0.28))) * 2;
    box(wallG, 0.045, 0.045, chord, frameMat, -8.28, winY + i * 0.28, winZ, { ol: 1.1 });
    box(wallG, 0.045, chord, 0.045, frameMat, -8.28, winY, winZ + i * 0.28, { ol: 1.1 });
  }
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xd4ecf4, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const winGlass = add(wallG, new THREE.CircleGeometry(winR, 28), glassMat, -8.28, winY, winZ, { ry: Math.PI / 2, cast: false, recv: false });

  // ---- left wall (plaster, wainscot and a wooden lattice window) ----
  box(wallG, 0.1, wallH - 0.2, z1 - z0 - 0.16, plaster, x0 + 0.02, PLAT_Y + (wallH - 0.2) / 2, cz, { ol: false });
  box(wallG, 0.06, 0.42, z1 - z0 - 0.1, T(0x5c4030), x0 - 0.03, PLAT_Y + 0.21, cz, { ol: 1.2 });
  box(wallG, 0.08, 0.06, z1 - z0 - 0.1, P.wood, x0 - 0.04, PLAT_Y + 0.45, cz, { ol: 1.2 });
  box(wallG, 0.08, 0.08, z1 - z0 - 0.1, P.wood, x0 - 0.04, PLAT_Y + 1.98, cz, { ol: 1.2 });
  {
    const lwY = PLAT_Y + 1.85, lwZ = cz - 0.1, lwW = 1.5, lwH = 0.92;
    box(wallG, 0.07, 0.09, lwW + 0.12, woodC, x0 - 0.05, lwY + lwH / 2 + 0.045, lwZ, { ol: 1.3 });
    box(wallG, 0.07, 0.09, lwW + 0.12, woodC, x0 - 0.05, lwY - lwH / 2 - 0.045, lwZ, { ol: 1.3 });
    box(wallG, 0.07, lwH + 0.18, 0.09, woodC, x0 - 0.05, lwY, lwZ - lwW / 2 - 0.045, { ol: 1.3 });
    box(wallG, 0.07, lwH + 0.18, 0.09, woodC, x0 - 0.05, lwY, lwZ + lwW / 2 + 0.045, { ol: 1.3 });
    add(wallG, new THREE.PlaneGeometry(lwW, lwH), T(0xf3e3bd, { emissive: 0xffc864, emissiveIntensity: 0.3 }), x0 - 0.06, lwY, lwZ, { ry: -Math.PI / 2, ol: false, cast: false });
    for (let k = -3; k <= 3; k++) box(wallG, 0.035, lwH, 0.035, woodC, x0 - 0.065, lwY, lwZ + k * (lwW / 7), { ol: 1.0 });
    for (let k = -1; k <= 1; k++) box(wallG, 0.035, 0.035, lwW, woodC, x0 - 0.065, lwY + k * (lwH / 3.2), lwZ, { ol: 1.0 });
  }

  // ---- front: sliding glass doors + ranma ----
  const doorTop = PLAT_Y + 2.02;
  const zDoor = z1;
  // door track beam
  box(wallG, x1 - x0, 0.1, 0.16, woodC, cx, doorTop + 0.05, zDoor, { ol: 1.5 });
  // ranma lattice (transom) between doorTop+0.1 and H
  const ranBot = doorTop + 0.1, ranTop = H - 0.1;
  box(wallG, x1 - x0 - 0.1, 0.05, 0.08, woodC, cx, ranBot, zDoor, { ol: 1.1 });
  box(wallG, x1 - x0 - 0.1, 0.05, 0.08, woodC, cx, ranTop, zDoor, { ol: 1.1 });
  const barItems = [];
  for (let x = x0 + 0.2; x <= x1 - 0.15; x += 0.13) {
    barItems.push({ p: [x, (ranBot + ranTop) / 2, zDoor], s: [0.028, ranTop - ranBot, 0.03] });
  }
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), T(P.wood), barItems.length);
  const dm = new THREE.Object3D();
  barItems.forEach((it, i) => { dm.position.set(...it.p); dm.rotation.set(0, 0, 0); dm.scale.set(...it.s); dm.updateMatrix(); bars.setMatrixAt(i, dm.matrix); });
  bars.castShadow = true; wallG.add(bars);

  // glass sliding door panels
  const panelW = 1.495, doorH = 2.02;
  const makePanel = (pcx, pz) => {
    const pg = group(wallG, pcx, PLAT_Y, pz, 0);
    const fw = 0.075, fd = 0.06;
    // stiles & rails
    box(pg, fw, doorH, fd, woodC, -panelW / 2 + fw / 2, doorH / 2, 0, { ol: 1.3 });
    box(pg, fw, doorH, fd, woodC, panelW / 2 - fw / 2, doorH / 2, 0, { ol: 1.3 });
    box(pg, panelW, 0.14, fd, woodC, 0, 0.07, 0, { ol: 1.3 });
    box(pg, panelW, fw, fd, woodC, 0, doorH - fw / 2, 0, { ol: 1.3 });
    // center mullion + horizontal muntins forming glass grid (2 cols x 4 rows)
    box(pg, 0.05, doorH - 0.2, fd * 0.8, woodC, 0, doorH / 2, 0, { ol: 1.1 });
    for (let r = 1; r < 4; r++) box(pg, panelW - 0.12, 0.045, fd * 0.8, woodC, 0, 0.14 + (doorH - 0.14 - fw) * (r / 4), 0, { ol: 1.0 });
    // glass
    const glass = new THREE.MeshBasicMaterial({ color: 0xcfe9f0, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
    add(pg, new THREE.PlaneGeometry(panelW - 0.14, doorH - 0.2), glass, 0, doorH / 2, 0, { cast: false, recv: false });
    return pg;
  };
  // closed panels 1 & 2 (left), slid panels 3 & 4 stacked in front of panel 2
  makePanel(x0 + panelW / 2 + 0.02, zDoor);
  makePanel(x0 + panelW * 1.5 + 0.02, zDoor);
  const slid1 = makePanel(x0 + panelW * 1.5 + 0.02, zDoor + 0.07);
  const slid2 = makePanel(x0 + panelW * 1.5 + 0.02, zDoor + 0.13);

  // door threshold
  box(wallG, x1 - x0, 0.05, 0.14, P.wood, cx, PLAT_Y + 0.025, zDoor, { ol: 1.2 });
}

// ---------------- roof ----------------
function buildRoof(g) {
  const { x0, x1, cx, cz, ridgeY, ridgeZ, eaveZ, eaveY, backEaveZ, backEaveY, top } = S;
  const roofG = group(g, 0, 0, 0, 0, 'studio-roof');
  const woodC = P.woodDark;

  // ---- back slope (tiled) ----
  const backAng = Math.atan2(ridgeY - backEaveY, ridgeZ - backEaveZ); // ~0.53
  const backLen = Math.hypot(ridgeY - backEaveY, ridgeZ - backEaveZ);
  const roofW = (x1 - x0) + 1.05; // overhang each side
  const bx = cx - 0.05;
  const tileTex = tex.tile.clone(); tileTex.needsUpdate = true;
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(6, 2.2);
  const tileMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tileTex });
  const tileDark = T(P.tileDark);
  const slopeGeo = new THREE.BoxGeometry(roofW, 0.14, backLen);
  const slope = new THREE.Mesh(slopeGeo, [tileDark, tileDark, tileMat, tileDark, tileDark, tileDark]);
  slope.position.set(bx, (ridgeY + backEaveY) / 2 + 0.05, (ridgeZ + backEaveZ) / 2);
  slope.rotation.x = -backAng;
  slope.castShadow = true; slope.receiveShadow = true;
  roofG.add(slope);
  outline(slope, 1.8);

  // eave-end round tiles (瓦当) along back eave
  const discItems = [];
  for (let x = bx - roofW / 2 + 0.14; x <= bx + roofW / 2 - 0.1; x += 0.36) {
    discItems.push({ p: [x, backEaveY + 0.02, backEaveZ - 0.04], r: [Math.PI / 2 - backAng * 0.15, 0, 0], s: [0.085, 0.05, 0.085] });
  }
  instanced(roofG, new THREE.CylinderGeometry(1, 1, 1, 10), P.tileLight, discItems, { ol: 1.1, cast: false });

  // ridge beam + ridge tiles + end ornaments
  box(roofG, roofW + 0.1, 0.2, 0.3, P.tileDark, bx, ridgeY + 0.14, ridgeZ, { ol: 1.8 });
  box(roofG, roofW + 0.14, 0.09, 0.34, P.tile, bx, ridgeY + 0.29, ridgeZ, { ol: 1.6 });
  box(roofG, 0.34, 0.42, 0.4, P.tileDark, bx - roofW / 2 + 0.02, ridgeY + 0.28, ridgeZ, { ol: 1.7 });
  box(roofG, 0.34, 0.42, 0.4, P.tileDark, bx + roofW / 2 - 0.02, ridgeY + 0.28, ridgeZ, { ol: 1.7 });

  // ---- front slope (tiled, mirrors the back slope) ----
  const frAng = Math.atan2(ridgeY - eaveY, eaveZ - ridgeZ); // ~0.385
  const frLen = Math.hypot(ridgeY - eaveY, eaveZ - ridgeZ);
  const frMidZ = (ridgeZ + eaveZ) / 2, frMidY = (ridgeY + eaveY) / 2;
  const frTex = tex.tile.clone(); frTex.needsUpdate = true;
  frTex.wrapS = frTex.wrapT = THREE.RepeatWrapping; frTex.repeat.set(6, 2.2 * (frLen / backLen));
  const frTileMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: frTex });
  const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.14, frLen), [tileDark, tileDark, frTileMat, tileDark, tileDark, tileDark]);
  frontSlope.position.set(bx, frMidY + 0.05, frMidZ);
  frontSlope.rotation.x = frAng;
  frontSlope.castShadow = true; frontSlope.receiveShadow = true;
  roofG.add(frontSlope);
  outline(frontSlope, 1.8);

  // eave-end round tiles (瓦当) along front eave
  const fDiscItems = [];
  for (let x = bx - roofW / 2 + 0.14; x <= bx + roofW / 2 - 0.1; x += 0.36) {
    fDiscItems.push({ p: [x, eaveY + 0.02, eaveZ + 0.04], r: [Math.PI / 2 - frAng * 0.15, 0, 0], s: [0.085, 0.05, 0.085] });
  }
  instanced(roofG, new THREE.CylinderGeometry(1, 1, 1, 10), P.tileLight, fDiscItems, { ol: 1.1, cast: false });

  // ---- rafters & purlins of the front slope (seen from under the eave) ----
  const rafGeo = new THREE.BoxGeometry(0.08, 0.11, frLen + 0.1);
  const rafItems = [];
  for (let x = x0 - 0.15; x <= x1 + 0.3; x += 0.86) {
    rafItems.push({ p: [x, frMidY - 0.02, frMidZ], r: [frAng, 0, 0], s: [1, 1, 1] });
  }
  instanced(roofG, rafGeo, P.wood, rafItems, { ol: 1.5 });
  // purlins along x at 4 points on front slope
  for (const f of [0.22, 0.55, 0.86]) {
    const pz = ridgeZ + (eaveZ - ridgeZ) * f;
    const py = ridgeY - (ridgeY - eaveY) * f + 0.02;
    box(roofG, roofW - 0.2, 0.11, 0.13, woodC, bx, py, pz, { ol: 1.5 });
  }
  // eave beam (front) held by corner posts
  box(roofG, roofW - 0.1, 0.14, 0.16, woodC, bx, eaveY - 0.07, eaveZ, { ol: 1.6 });
  // eave-corner support post on the engawa corner + mid posts on engawa
  box(roofG, 0.14, eaveY - PLAT_Y - 0.1, 0.14, woodC, -6.12, (eaveY + PLAT_Y) / 2, eaveZ - 0.08, { ol: 1.6 });
  box(roofG, 0.14, eaveY - PLAT_Y - 0.1, 0.14, woodC, -10.2, (eaveY + PLAT_Y) / 2, 0.42, { ol: 1.6 });
  box(roofG, 0.14, eaveY - PLAT_Y - 0.1, 0.14, woodC, -6.1, (eaveY + PLAT_Y) / 2, -4.75, { ol: 1.6 });

  // gable end panels (full house profile tucked under both slopes)
  const mkGable = (gx) => {
    const yb = PLAT_Y + 2.2;
    const sh = new THREE.Shape();
    sh.moveTo(backEaveZ, yb);
    sh.lineTo(eaveZ, yb);
    sh.lineTo(eaveZ, eaveY - 0.05);
    sh.lineTo(ridgeZ, ridgeY - 0.12);
    sh.lineTo(backEaveZ, backEaveY - 0.05);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false });
    // shape x -> world z, shape y -> world y, extrude -> world x
    geo.rotateY(-Math.PI / 2);
    const m = new THREE.Mesh(geo, T(P.plaster));
    m.position.set(gx + 0.05, 0, 0);
    m.castShadow = true; m.receiveShadow = true;
    roofG.add(m); outline(m, 1.5);
    return m;
  };
  mkGable(x1);
  mkGable(x0);

  // ---- circular skylight on the back slope above the orrery ----
  const skyZ = -6.05;
  const tAlong = (ridgeZ - skyZ) / (ridgeZ - backEaveZ);
  const skyY = ridgeY - (ridgeY - backEaveY) * tAlong;
  const skyG = group(roofG, cx, skyY + 0.04, skyZ, 0);
  skyG.rotation.x = -backAng;
  torus(skyG, 0.6, 0.085, P.woodDark, 0, 0, 0.1, { seg: 26, ol: 1.6 });
  const skyGlass = add(skyG, new THREE.CircleGeometry(0.6, 26), new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0.75, side: THREE.DoubleSide }), 0, 0, 0.08, { cast: false, recv: false });
  // cross mullions
  box(skyG, 1.2, 0.05, 0.05, P.woodDark, 0, 0, 0.1, { ol: 1.0 });
  box(skyG, 0.05, 1.2, 0.05, P.woodDark, 0, 0, 0.1, { ol: 1.0 });
  studioRefs.skylight = { group: skyG, y: skyY, z: skyZ };

  // ---- rain chain + stone basin at back-right eave corner ----
  const rcX = -6.35, rcZ = -8.72;
  cyl(roofG, 0.018, 0.018, backEaveY - 0.55, T(P.brass), rcX, (backEaveY + 0.55) / 2, rcZ + 0.2, { seg: 6, ol: false });
  const cupItems = [];
  for (let i = 0; i < 9; i++) {
    const yy = backEaveY - 0.35 - i * 0.26;
    cupItems.push({ p: [rcX, yy, rcZ + 0.2 - i * 0.015], s: [0.075, 0.07, 0.075] });
  }
  instanced(roofG, new THREE.CylinderGeometry(0.8, 0.35, 1, 8), P.brass, cupItems, { ol: 1.1, cast: false });
  // basin
  const basinG = group(g, rcX, 0, rcZ + 0.25, 0);
  lathe(basinG, [[0, 0], [0.34, 0], [0.42, 0.14], [0.44, 0.3], [0.36, 0.34], [0.3, 0.3], [0.3, 0.12], [0, 0.12]], T(P.stone), 0, 0, 0, { ol: 1.5, seg: 14 });
  add(basinG, new THREE.CircleGeometry(0.31, 16), new THREE.MeshBasicMaterial({ color: 0x7fcbe8 }), 0, 0.3, 0, { rx: -Math.PI / 2, cast: false, recv: false });
}

// ---------------- engawa ----------------
function buildEngawa(g) {
  const { x0, x1, z1 } = S;
  const eg = group(g, 0, 0, 0, 0, 'engawa');
  const floorTex = tex.plankFloor.clone(); floorTex.needsUpdate = true;
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2.2, 1.6);
  const flushMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.plankFloor });
  // front strip x[-14.4,-6.0], z[-1.7,0.5]; right strip x[-8.3,-6.0], z[-7.8,-1.7]
  const front = box(eg, 8.4, 0.12, 2.2, flushMat, -10.2, PLAT_Y - 0.02, -0.6, { ol: 1.5 });
  front.material.map = floorTex;
  const rightTex = tex.plankFloor.clone(); rightTex.needsUpdate = true;
  rightTex.wrapS = rightTex.wrapT = THREE.RepeatWrapping; rightTex.repeat.set(0.6, 1.6);
  const rightMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: rightTex });
  box(eg, 2.3, 0.12, 6.1, rightMat, -7.15, PLAT_Y - 0.02, -4.75, { ol: 1.5 });
  // polished highlight strips (subtle)
  const hiMat = new THREE.MeshBasicMaterial({ color: 0xffe9c4, transparent: true, opacity: 0.22, depthWrite: false });
  add(eg, new THREE.PlaneGeometry(7.6, 0.16), hiMat, -10.2, PLAT_Y + 0.045, -0.15, { rx: -Math.PI / 2, cast: false, recv: false });
  add(eg, new THREE.PlaneGeometry(0.14, 5.4), hiMat, -6.9, PLAT_Y + 0.045, -4.6, { rx: -Math.PI / 2, cast: false, recv: false });

  // front edge beam (engawa lip)
  box(eg, 8.44, 0.2, 0.1, P.woodDark, -10.2, PLAT_Y - 0.1, 0.52, { ol: 1.5 });
  box(eg, 0.1, 0.2, 6.1, P.woodDark, -5.98, PLAT_Y - 0.1, -4.75, { ol: 1.5 });

  // steps in front of the open doors: cx=-10.0, width 2.2
  const stX = S.stepsCX, stW = 2.3;
  box(eg, stW, 0.15, 0.5, flushMat, stX, 0.53, 0.82, { ol: 1.5 });
  box(eg, stW, 0.15, 0.5, flushMat, stX, 0.295, 1.3, { ol: 1.5 });
  box(eg, stW - 0.24, 0.3, 0.2, P.woodDark, stX - stW / 2 + 0.18, 0.14, 1.02, { ol: 1.3 });
  box(eg, stW - 0.24, 0.3, 0.2, P.woodDark, stX + stW / 2 - 0.18, 0.14, 1.02, { ol: 1.3 });
  // stepping stone + slippers
  cyl(eg, 0.62, 0.68, 0.12, T(P.stone), stX, 0.055, 1.86, { seg: 12, ol: 1.5, sx: 1.15, sz: 0.75 });
  const slipC = T(0xe8d2a8);
  box(eg, 0.15, 0.055, 0.32, slipC, stX - 0.13, 0.145, 1.88, { ry: 0.12, ol: 1.2 });
  box(eg, 0.15, 0.055, 0.32, slipC, stX + 0.15, 0.145, 1.84, { ry: -0.1, ol: 1.2 });
  box(eg, 0.15, 0.05, 0.13, T(0xc96a54), stX - 0.13, 0.185, 2.0, { ry: 0.12, ol: 1.1 });
  box(eg, 0.15, 0.05, 0.13, T(0xc96a54), stX + 0.15, 0.185, 1.96, { ry: -0.1, ol: 1.1 });

  // ---- props on the corner engawa ----
  // telescope on tripod at front-right corner
  const tel = group(eg, -6.62, PLAT_Y + 0.04, -0.05, -0.55, 'telescope');
  const legMat = T(P.woodDark);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.3;
    const leg = cyl(tel, 0.02, 0.026, 1.02, legMat, Math.cos(a) * 0.16, 0.49, Math.sin(a) * 0.16, { seg: 6, ol: 1.3 });
    leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
  }
  cyl(tel, 0.05, 0.05, 0.12, T(P.brass), 0, 1.02, 0, { seg: 8, ol: 1.2 });
  const tube = group(tel, 0, 1.22, 0, 0);
  tube.rotation.x = -0.75; // pointing up/outward
  cyl(tube, 0.075, 0.095, 0.72, T(P.brass), 0, 0.1, 0, { seg: 12, ol: 1.5 });
  cyl(tube, 0.1, 0.1, 0.06, T(P.brassLight), 0, 0.49, 0, { seg: 12, ol: 1.3 });
  cyl(tube, 0.045, 0.05, 0.16, T(P.brass), 0, -0.32, 0, { seg: 10, ol: 1.3 });
  cyl(tube, 0.03, 0.035, 0.12, T(P.woodDark), 0, 0.12, 0.12, { seg: 8, ol: 1.1 });

  // rolled bamboo blind at the corner post
  const blind = group(eg, -6.35, PLAT_Y + 2.35, -1.55, 0, 'blind');
  cyl(blind, 0.1, 0.1, 0.9, T(P.straw), 0, 0, 0, { rz: Math.PI / 2, seg: 10, ol: 1.4 });
  cyl(blind, 0.035, 0.035, 0.86, P.bambooDark, 0, 0, 0, { rz: Math.PI / 2, seg: 6, ol: false });
  box(blind, 0.9, 0.42, 0.025, T(P.straw), 0, -0.28, 0.05, { ol: 1.2 });

  // paper umbrella leaning in the corner
  const umb = group(eg, -6.18, PLAT_Y + 0.05, -1.42, 0.4, 'umbrella');
  const umbCone = cone(umb, 0.085, 1.5, T(0xd9503a), 0, 0.75, 0, { seg: 10, ol: 1.5 });
  umb.rotation.z = -0.16; umb.rotation.x = 0.1;
  cyl(umb, 0.018, 0.018, 0.3, T(P.woodDark), 0, 1.58, 0, { seg: 6, ol: 1.1 });

  // basket of chestnuts & pinecones
  const bas = group(eg, -7.3, PLAT_Y + 0.04, -0.35, 0.3, 'basket');
  lathe(bas, [[0, 0], [0.16, 0], [0.22, 0.16], [0.24, 0.26], [0.22, 0.27], [0, 0.05]], T(P.straw), 0, 0, 0, { ol: 1.4, seg: 12 });
  const rr = rng(303);
  for (let i = 0; i < 7; i++) {
    sph(bas, 0.07, i < 4 ? 0x8a5a34 : 0x6b4a2e, Math.cos(i * 1.7) * 0.12, 0.25 + rr() * 0.05, Math.sin(i * 1.7) * 0.12, { sy: 0.8, ol: 1.1 });
  }

  // ---- hanging persimmon strings + wind chime (under front eave beam) ----
  const beamY = S.eaveY - 0.16, beamZ = S.eaveZ - 0.08;
  const strXs = [-8.9, -8.4, -7.9];
  strXs.forEach((sx, si) => {
    const pivot = group(eg, sx, beamY, beamZ, 0);
    cyl(pivot, 0.012, 0.012, 0.95, T(P.rope), 0, -0.475, 0, { seg: 5, ol: false });
    for (let k = 0; k < 4; k++) {
      const py = -0.3 - k * 0.2;
      sph(pivot, 0.085, 0xea7c33, 0, py, 0, { sy: 0.82, ol: 1.2 });
      cyl(pivot, 0.03, 0.035, 0.03, 0x6a4a2e, 0, py + 0.07, 0, { seg: 6, ol: false });
    }
    studioRefs.sway['persimmon' + si] = { obj: pivot, axis: 'z', amp: 0.06 + si * 0.01, speed: 1.6 + si * 0.25, phase: si * 1.3 };
  });
  // wind chime
  const chime = group(eg, -6.3, beamY, beamZ, 0, 'chime');
  cyl(chime, 0.008, 0.008, 0.22, T(P.rope), 0, -0.11, 0, { seg: 4, ol: false });
  add(chime, new THREE.SphereGeometry(0.085, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), T(0xa7d8ea), 0, -0.29, 0, { ol: 1.2 });
  sph(chime, 0.028, 0xd8b04a, 0, -0.33, 0, { ol: 1.0 });
  const strip = group(chime, 0, -0.34, 0, 0);
  strip.position.y = -0.34;
  cyl(strip, 0.006, 0.006, 0.14, T(P.rope), 0, -0.08, 0, { seg: 4, ol: false });
  box(strip, 0.09, 0.3, 0.012, T(0xfff0d2), 0, -0.3, 0, { ol: 1.0 });
  studioRefs.sway.chime = { obj: chime, axis: 'z', amp: 0.1, speed: 2.2, phase: 0.5 };
  studioRefs.sway.chimeStrip = { obj: strip, axis: 'x', amp: 0.28, speed: 2.6, phase: 1.2 };
}

// ---------------- flower stall on front engawa ----------------
function buildFlowerStall(g) {
  const fg = group(g, -13.05, PLAT_Y + 0.04, -0.85, 0, 'flower-stall');
  const tableTop = 0.86;
  // old wooden table with drawer
  box(fg, 2.2, 0.07, 0.82, T(0x9c6b45), 0, tableTop, 0, { ol: 1.6 });
  box(fg, 2.08, 0.2, 0.7, T(P.wood), 0, tableTop - 0.13, 0, { ol: 1.5 });
  // drawer fronts + knobs
  for (const dx of [-0.52, 0.52]) {
    box(fg, 0.86, 0.15, 0.04, T(0xb07c50), dx, tableTop - 0.13, 0.37, { ol: 1.3 });
    sph(fg, 0.035, T(P.brass), dx, tableTop - 0.13, 0.4, { ol: 1.0 });
  }
  // legs
  for (const lx of [-1.0, 1.0]) for (const lz of [-0.32, 0.32]) {
    box(fg, 0.08, tableTop - 0.06, 0.08, P.woodDark, lx, (tableTop - 0.06) / 2, lz, { ol: 1.4 });
  }
  // shelf below
  box(fg, 2.0, 0.05, 0.66, T(P.wood), 0, 0.3, 0, { ol: 1.4 });

  const tinColors = [0xc8d2d8, 0xb8c4cc, 0xd8c9a8, 0x9fb3bd, 0xc9a97c];
  const rr = rng(808);

  // flower types builders (local space, stem goes down into bucket at y=0)
  const flowerMakers = {
    rose(color, R) {
      // spiral bud
      const s = new THREE.Group();
      sph(s, 0.115, color, 0, 0.1, 0, { sy: 0.85, ol: 1.3, seg: 10 });
      sph(s, 0.075, color, 0.03, 0.17, 0.02, { sy: 0.9, ol: 1.2, seg: 8 });
      torus(s, 0.085, 0.03, color, 0, 0.1, 0, { rx: Math.PI / 2.2, seg: 10, ol: 1.1 });
      return s;
    },
    ranunculus(color) {
      const s = new THREE.Group();
      sph(s, 0.09, color, 0, 0.08, 0, { sy: 0.8, ol: 1.2, seg: 9 });
      torus(s, 0.075, 0.028, color, 0, 0.1, 0, { rx: Math.PI / 2, seg: 10, ol: 1.1 });
      sph(s, 0.05, 0xf5e2a0, 0, 0.11, 0, { sy: 0.6, ol: false, seg: 7 });
      return s;
    },
    anemone(color) {
      const s = new THREE.Group();
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3;
        add(s, new THREE.CylinderGeometry(0.055, 0.02, 0.02, 6), color, Math.cos(a) * 0.075, 0.03, Math.sin(a) * 0.075, { rz: 0.25 * Math.cos(a), rx: -0.25 * Math.sin(a), ol: 1.0, cast: false });
      }
      sph(s, 0.045, 0x3a3340, 0, 0.045, 0, { sy: 0.7, ol: 1.1, seg: 7 });
      return s;
    },
    dahlia(color) {
      const s = new THREE.Group();
      sph(s, 0.095, color, 0, 0.07, 0, { sy: 0.85, ol: 1.2, seg: 9 });
      for (let ring = 0; ring < 2; ring++) {
        const n = 8 + ring * 4, rad = 0.085 - ring * 0.025;
        for (let k = 0; k < n; k++) {
          const a = k * Math.PI * 2 / n + ring * 0.3;
          add(s, new THREE.ConeGeometry(0.035, 0.11, 4), color, Math.cos(a) * rad, 0.06 + ring * 0.05, Math.sin(a) * rad, { rz: -Math.cos(a) * 1.15, rx: Math.sin(a) * 1.15, ol: 0.9, cast: false });
        }
      }
      return s;
    },
    cosmos(color) {
      const s = new THREE.Group();
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        add(s, new THREE.CylinderGeometry(0.05, 0.03, 0.018, 5), color, Math.cos(a) * 0.08, 0.03, Math.sin(a) * 0.08, { rz: 0.3 * Math.cos(a), rx: -0.3 * Math.sin(a), ol: 0.9, cast: false });
      }
      sph(s, 0.035, 0xf2c23c, 0, 0.045, 0, { sy: 0.7, ol: 1.1, seg: 7 });
      return s;
    },
    mum(color) {
      const s = new THREE.Group();
      sph(s, 0.1, color, 0, 0.07, 0, { sy: 0.7, ol: 1.2, seg: 10 });
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI * 2 / 10;
        add(s, new THREE.ConeGeometry(0.032, 0.09, 4), color, Math.cos(a) * 0.085, 0.055, Math.sin(a) * 0.085, { rz: -Math.cos(a) * 1.35, rx: Math.sin(a) * 1.35, ol: 0.9, cast: false });
      }
      return s;
    },
    lavender() {
      const s = new THREE.Group();
      for (let k = 0; k < 9; k++) {
        sph(s, 0.032, k % 2 ? 0x8a67c8 : 0x9d7bd8, (k % 3 - 1) * 0.025, 0.03 + k * 0.036, ((k * 7) % 3 - 1) * 0.02, { sy: 1.35, ol: 1.0, seg: 6 });
      }
      return s;
    },
  };

  const bucketsSpec = [
    // [dx, tableOrShelf 'top'|'shelf'|'floor', kind, color, count, height]
    { dx: -0.82, dy: 0, at: 'top', kind: 'rose', color: 0xd93a35, n: 5, h: 0.34, size: 1.0 },
    { dx: -0.42, dy: 0, at: 'top', kind: 'anemone', color: 0x5b74d6, n: 5, h: 0.3, size: 1.0 },
    { dx: -0.02, dy: 0, at: 'top', kind: 'dahlia', color: 0xf08a3c, n: 4, h: 0.36, size: 1.05 },
    { dx: 0.4, dy: 0, at: 'top', kind: 'cosmos', color: 0xf3aec2, n: 5, h: 0.42, size: 1.0 },
    { dx: 0.82, dy: 0, at: 'top', kind: 'mum', color: 0xf3d34c, n: 4, h: 0.32, size: 1.0 },
    { dx: -0.78, dy: 0, at: 'shelf', kind: 'lavender', color: 0x8d67c8, n: 6, h: 0.44, size: 1.0 },
    { dx: -0.3, dy: 0, at: 'shelf', kind: 'ranunculus', color: 0xf2a05a, n: 5, h: 0.3, size: 1.0 },
    { dx: 0.2, dy: 0, at: 'shelf', kind: 'rose', color: 0xf29b3c, n: 4, h: 0.36, size: 0.95 },
    { dx: 0.7, dy: 0, at: 'shelf', kind: 'dahlia', color: 0xd93a48, n: 4, h: 0.32, size: 0.95 },
  ];
  const atY = { top: tableTop + 0.035, shelf: 0.325, floor: 0.02 };

  bucketsSpec.forEach((b, bi) => {
    const gy = atY[b.at];
    const bg = group(fg, b.dx, gy, (bi % 3 - 1) * 0.14, (bi * 1.7) % 1.2);
    const tinC = tinColors[bi % tinColors.length];
    const rad = 0.115 + (b.kind === 'lavender' ? 0.01 : 0);
    // bucket (tapered, rim)
    cyl(bg, rad, rad * 0.82, 0.26, T(tinC), 0, 0.13, 0, { seg: 12, ol: 1.4 });
    torus(bg, rad, 0.018, T(tinC), 0, 0.26, 0, { rx: Math.PI / 2, seg: 14, ol: 1.1 });
    // handle
    torus(bg, rad * 0.95, 0.012, T(0x6f7276), 0, 0.27, 0, { rx: Math.PI / 2, arc: Math.PI, rseg: 5, ol: false });
    // flowers
    const bgRnd = rng(900 + bi * 7);
    for (let k = 0; k < b.n; k++) {
      const a = (k / b.n) * Math.PI * 2 + bgRnd() * 0.8;
      const rad2 = k === 0 ? 0 : (0.05 + bgRnd() * 0.06) * b.size;
      const fx = Math.cos(a) * rad2, fz = Math.sin(a) * rad2;
      const fh = b.h * (0.82 + bgRnd() * 0.32);
      const stem = cyl(bg, 0.011, 0.014, fh, T(P.bambooDark), fx * 0.6, 0.24 + fh / 2, fz * 0.6, { seg: 5, ol: false, rz: -fx * 1.1, rx: fz * 1.1 });
      const head = flowerMakers[b.kind](b.color, b.size);
      head.position.set(fx, 0.24 + fh, fz);
      head.scale.setScalar((0.95 + bgRnd() * 0.25) * b.size);
      head.rotation.set((bgRnd() - 0.5) * 0.5, bgRnd() * 3, (bgRnd() - 0.5) * 0.5);
      bg.add(head);
      // a couple leaves
      if (k % 2 === 0) {
        add(bg, new THREE.ConeGeometry(0.04, 0.16, 3), P.mossDark, fx * 0.7 + 0.03, 0.24 + fh * 0.6, fz * 0.7, { rz: 0.8, ol: false, cast: false });
      }
    }
    studioRefs.flowerBuckets.push(bg);
  });

  // props on the table: spray bottle, shears, twine, kraft paper roll
  const spray = group(fg, -0.2, tableTop + 0.035, 0.3, 0.4);
  cyl(spray, 0.045, 0.05, 0.13, T(0x8fb8c9), 0, 0.065, 0, { seg: 10, ol: 1.2 });
  cyl(spray, 0.02, 0.026, 0.06, T(P.brass), 0, 0.16, 0, { seg: 8, ol: 1.1 });
  box(spray, 0.09, 0.025, 0.03, T(P.brass), 0.02, 0.19, 0, { ol: 1.0 });
  // kraft paper roll
  const kraft = group(fg, 0.95, tableTop + 0.115, -0.24, 0.2);
  cyl(kraft, 0.085, 0.085, 0.5, T(0xc9a26b), 0, 0, 0, { rz: Math.PI / 2, seg: 12, ol: 1.3 });
  // twine ball
  sph(fg, 0.055, T(0xc9b07a), 0.55, tableTop + 0.09, 0.24, { ol: 1.2 });
  // shears
  box(fg, 0.2, 0.015, 0.05, T(P.metal || 0x9aa0a8), 0.25, tableTop + 0.07, -0.25, { ry: 0.5, ol: 1.0, rz: 0.2 });
  box(fg, 0.2, 0.015, 0.05, T(0xb04a3a), 0.28, tableTop + 0.075, -0.19, { ry: 0.56, ol: 1.0, rz: 0.2 });

  // hanging dried bunches under the eave beam above the stall
  const dryCols = [0xd9a25c, 0xe0b46a, 0xc98d5e, 0xb7a05a];
  [-1.75, -0.85, 0.05].forEach((hx, i) => {
    const pv = group(g, -13.05 + hx, S.eaveY - 0.16, 0.35, 0);
    cyl(pv, 0.01, 0.01, 0.26, T(P.rope), 0, -0.13, 0, { seg: 4, ol: false });
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26;
      add(pv, new THREE.ConeGeometry(0.055, 0.32, 5), T(dryCols[(i + k) % 4]), Math.cos(a) * 0.05, -0.4, Math.sin(a) * 0.05, { rx: Math.sin(a) * 0.24, rz: -Math.cos(a) * 0.24, ol: 1.1, cast: false });
    }
    studioRefs.sway['dried' + i] = { obj: pv, axis: 'z', amp: 0.045, speed: 1.3 + i * 0.2, phase: i * 2.1 };
  });

  // handwritten little sign in front of the table
  const sign = group(fg, 0.3, 0.02, 0.72, 0.08, 'sign');
  box(sign, 0.05, 0.3, 0.04, P.woodDark, 0, 0.15, 0, { ol: 1.2 });
  const signTex = canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#5a3b2c';
    ctx.font = 'bold 44px "Yu Mincho", "SimSun", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('花 束', w / 2, h / 2 - 14);
    ctx.font = '24px "Yu Mincho", "SimSun", serif';
    ctx.fillText('一束 ¥300', w / 2, h / 2 + 30);
  });
  add(sign, new THREE.PlaneGeometry(0.46, 0.23), new THREE.MeshToonMaterial({ map: signTex }), 0, 0.36, 0.03, { ol: 1.2 });
  add(sign, new THREE.PlaneGeometry(0.46, 0.23), T(0xe9d9b8), 0, 0.36, 0.022, { ry: Math.PI, ol: false });
  sign.rotation.x = -0.12;

  // scattered petals on the engawa floor
  const rr2 = rng(4242);
  const petalItems = [];
  const petalCols = [0xd93a35, 0xf08a3c, 0xf3aec2, 0x8d67c8, 0xf3d34c, 0xf2a05a];
  for (let i = 0; i < 26; i++) {
    petalItems.push({
      p: [rr2() * 2.4 - 1.2, -0.025, rr2() * 1.0 - 0.25],
      r: [0, rr2() * 6, 0],
      s: 0.5 + rr2() * 0.5,
      c: petalCols[i % petalCols.length],
    });
  }
  petalCols.forEach((c, ci) => {
    const items = petalItems.filter((p, i) => i % petalCols.length === ci).map((p) => ({ p: p.p, r: p.r, s: p.s }));
    if (items.length) instanced(fg, new THREE.CircleGeometry(0.05, 6), T(c), items, { cast: false, recv: false });
  });
  // a few fallen leaves & cut sprigs
  for (let i = 0; i < 6; i++) {
    add(fg, new THREE.ConeGeometry(0.018, 0.22, 3), P.mossDark, rr2() * 2.2 - 1.1, 0.012, rr2() * 0.9 - 0.35, { rx: Math.PI / 2, ry: rr2() * 3, ol: false, cast: false });
  }
}
