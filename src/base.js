import * as THREE from 'three';
import { BASE, HALF, PLATEAU_Y, SOIL_DEPTH, P, T, add, box, plane, group, outline } from './core.js';
import { tex } from './textures.js';

// Builds the plinth (soil cross-section), plateau (stone wall), and base ground overlays.
export function buildBase(scene) {
  const g = group(scene, 0, 0, 0, 0, 'base');

  // --- top ground (moss) ---
  const topMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.moss });
  const top = plane(g, BASE, BASE, topMat, 0, 0, 0, { rx: -Math.PI / 2 });
  top.name = 'ground-top';

  // --- soil side walls ---
  const sideMat = (rx) => {
    const t = tex.soilSide.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, 1);
    return new THREE.MeshToonMaterial({ color: 0xffffff, map: t });
  };
  const mkSide = (w, x, z, ry, rxRep) => {
    const m = plane(g, w, SOIL_DEPTH, sideMat(rxRep), x, -SOIL_DEPTH / 2, z, { ry });
    m.castShadow = false;
    return m;
  };
  // front (+z), back (-z), right (+x), left (-x)
  mkSide(BASE, 0, HALF, 0, 1.6).name = 'side-front';
  mkSide(BASE, 0, -HALF, Math.PI, 1.6).name = 'side-back';
  mkSide(BASE, HALF, 0, Math.PI / 2, 1.6).name = 'side-right';
  mkSide(BASE, -HALF, 0, -Math.PI / 2, 1.6).name = 'side-left';

  // --- thin lacquer base under the soil ---
  const lacquer = new THREE.MeshToonMaterial({ color: 0x3a2a22 });
  box(g, BASE + 0.5, 0.35, BASE + 0.5, lacquer, 0, -SOIL_DEPTH - 0.18, 0, { ol: false, cast: false });

  // --- plateau (back-mid + back-right cells) ---
  // x in [-5, 15], z in [-15, -5], top at PLATEAU_Y
  const pW = 20, pD = 10, pX = 5, pZ = -10;
  const wallFront = new THREE.MeshToonMaterial({ color: 0xffffff, map: (() => { const t = tex.stoneWall.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 1.1); return t; })() });
  const wallLeft = new THREE.MeshToonMaterial({ color: 0xffffff, map: (() => { const t = tex.stoneWall.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 1.1); return t; })() });
  const strataRight = sideMat(1.1);
  const strataBack = sideMat(1.1);
  const plateauTopMat = new THREE.MeshToonMaterial({ color: 0xd9d2c0, map: tex.moss.clone() });
  plateauTopMat.map.needsUpdate = true;
  plateauTopMat.map.wrapS = plateauTopMat.map.wrapT = THREE.RepeatWrapping;
  plateauTopMat.map.repeat.set(2.6, 1.4);
  const plateauDark = new THREE.MeshToonMaterial({ color: 0x3f3a35 });

  const plateau = new THREE.Mesh(
    new THREE.BoxGeometry(pW, PLATEAU_Y, pD),
    [strataRight, wallLeft, plateauTopMat, plateauDark, wallFront, strataBack]
  );
  plateau.position.set(pX, PLATEAU_Y / 2, pZ);
  plateau.castShadow = true; plateau.receiveShadow = true;
  plateau.name = 'plateau';
  g.add(plateau);

  // stone coping along the wall top edge (adds a little depth to the wall)
  const copMat = T(0xbdb8aa);
  const copItems = [];
  for (let i = 0; i < 21; i++) {
    copItems.push({ p: [-5 + i * 1 + 0.5, PLATEAU_Y + 0.06, -5 - 0.14], s: [0.94, 0.16, 0.36] });
  }
  for (let i = 0; i < 10; i++) {
    copItems.push({ p: [-5 - 0.14, PLATEAU_Y + 0.06, -14.6 + i * 1 + 0.5], r: [0, Math.PI / 2, 0], s: [0.94, 0.16, 0.36] });
  }
  const cop = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), copMat, copItems.length);
  const d = new THREE.Object3D();
  copItems.forEach((it, i) => { d.position.set(...it.p); d.rotation.set(...(it.r || [0, 0, 0])); d.scale.set(...(it.s || [1, 1, 1])); d.updateMatrix(); cop.setMatrixAt(i, d.matrix); });
  cop.castShadow = true; cop.receiveShadow = true;
  g.add(cop);
  outline(cop, 1.4);

  // --- courtyard ground overlays (flat planes slightly above moss) ---
  const gravelMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.gravel });
  // gravel apron around studio platform
  plane(g, 10.4, 11.6, gravelMat, -9.8, 0.014, -3.3, { rx: -Math.PI / 2, recv: true });
  // entry strip in front of engawa steps
  plane(g, 3.4, 2.6, gravelMat, -10.6, 0.016, 2.2, { rx: -Math.PI / 2 });

  return { g, plateau };
}
