import * as THREE from 'three';

// Bakes static meshes (and rigid parts of animated groups) into one mesh per
// material/shadow-flag bucket so the scene needs far fewer draw calls.
// "Animated" is detected by probing every updater over a spread of times.

function probeTimes() {
  const ts = [];
  for (let t = 0.4; t < 30; t += 0.5) ts.push(t);
  for (let t = 31; t < 152; t += 2.3) ts.push(t);
  return ts;
}

function findAnimated(scene, applyTime) {
  const entries = [];
  scene.traverse((o) => {
    entries.push({
      o, p: o.position.toArray(), q: o.quaternion.toArray(), s: o.scale.toArray(), v: o.visible, moved: false,
    });
  });
  applyTime(0, 0);
  for (const t of probeTimes()) {
    applyTime(t, 0);
    for (const e of entries) {
      if (e.moved) continue;
      const o = e.o;
      if (o.position.x !== e.p[0] || o.position.y !== e.p[1] || o.position.z !== e.p[2]
        || o.quaternion.x !== e.q[0] || o.quaternion.y !== e.q[1] || o.quaternion.z !== e.q[2] || o.quaternion.w !== e.q[3]
        || o.scale.x !== e.s[0] || o.scale.y !== e.s[1] || o.scale.z !== e.s[2]
        || o.visible !== e.v) e.moved = true;
    }
  }
  applyTime(0, 0);
  const set = new Set();
  for (const e of entries) if (e.moved) set.add(e.o);
  return set;
}

function meshOk(o, animSet) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh) return false;
  if (animSet.has(o)) return false;
  if (o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return false;
  const m = o.material;
  if (!m || Array.isArray(m)) return false;
  if (m.transparent || m.vertexColors || m.isMeshPhysicalMaterial) return false;
  const g = o.geometry;
  if (!g || g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
  if (m.isShaderMaterial) {
    if (!(g.getAttribute('onormal') && m.uniforms && m.uniforms.uWidth)) return false;
  } else if (m.isMeshToonMaterial || m.isMeshBasicMaterial) {
    if (!g.getAttribute('position') || !g.getAttribute('normal') || !g.getAttribute('uv')) return false;
  } else return false;
  if (o.matrixWorld.determinant() <= 0) return false;
  return true;
}

// true when o and every descendant is a mergeable mesh (covers hull children)
function subtreeOk(o, animSet) {
  for (const c of o.children) {
    if (!c.isMesh || !subtreeOk(c, animSet)) return false;
  }
  return meshOk(o, animSet);
}

function collect(o, out) {
  out.push(o);
  for (const c of o.children) collect(c, out);
}

export function optimizeStatics(scene, applyTime) {
  scene.updateMatrixWorld(true);
  const animSet = findAnimated(scene, applyTime);
  scene.updateMatrixWorld(true);

  const roots = [];
  const visit = (o) => {
    if (o.isMesh && subtreeOk(o, animSet)) { roots.push(o); return; }
    for (const c of o.children) visit(c);
  };
  for (const c of scene.children) visit(c);

  const buckets = new Map();
  const inv = new THREE.Matrix4();
  const rel = new THREE.Matrix4();
  for (const root of roots) {
    let par = root.parent, anchor = null;
    while (par) { if (animSet.has(par)) { anchor = par; break; } par = par.parent; }
    if (anchor) inv.copy(anchor.matrixWorld).invert();
    const meshes = [];
    collect(root, meshes);
    for (const mesh of meshes) {
      const mat = mesh.material;
      const isHull = mat.isShaderMaterial;
      if (anchor) rel.multiplyMatrices(inv, mesh.matrixWorld);
      const xf = anchor ? rel : mesh.matrixWorld;
      const key = (anchor ? anchor.uuid : 'world') + '|' + mat.uuid + '|' + (mesh.castShadow ? 1 : 0)
        + '|' + (mesh.receiveShadow ? 1 : 0) + '|' + mesh.renderOrder + '|' + (isHull ? 'h' : 't');
      let b = buckets.get(key);
      if (!b) {
        b = { mat, hull: isHull, cast: mesh.castShadow, recv: mesh.receiveShadow, order: mesh.renderOrder, anchor, items: [] };
        buckets.set(key, b);
      }
      b.items.push({ geometry: mesh.geometry, xf: xf.clone() });
    }
  }

  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  const added = [];
  for (const b of buckets.values()) {
    let count = 0;
    for (const it of b.items) {
      const g = it.geometry;
      count += g.index ? g.index.count : g.getAttribute('position').count;
    }
    const pos = new Float32Array(count * 3);
    const nor = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    let vo = 0;
    for (const it of b.items) {
      let g = it.geometry;
      if (g.index) g = g.toNonIndexed();
      const gp = g.getAttribute('position');
      const gd = b.hull ? g.getAttribute('onormal') : g.getAttribute('normal');
      const gu = g.getAttribute('uv');
      nm.getNormalMatrix(it.xf);
      const n = gp.count;
      for (let i = 0; i < n; i++) {
        v.set(gp.getX(i), gp.getY(i), gp.getZ(i)).applyMatrix4(it.xf);
        pos[vo * 3] = v.x; pos[vo * 3 + 1] = v.y; pos[vo * 3 + 2] = v.z;
        v.set(gd.getX(i), gd.getY(i), gd.getZ(i)).applyMatrix3(nm).normalize();
        nor[vo * 3] = v.x; nor[vo * 3 + 1] = v.y; nor[vo * 3 + 2] = v.z;
        uv[vo * 2] = gu.getX(i); uv[vo * 2 + 1] = gu.getY(i);
        vo++;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute(b.hull ? 'onormal' : 'normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    const m = new THREE.Mesh(geo, b.mat);
    m.castShadow = b.cast;
    m.receiveShadow = b.recv;
    m.renderOrder = b.order;
    m.name = 'batch:' + (b.mat.name || b.mat.type);
    m.matrixAutoUpdate = true;
    (b.anchor || scene).add(m);
    added.push(m);
  }

  for (const root of roots) if (root.parent) root.parent.remove(root);
  applyTime(0, 0);
  scene.updateMatrixWorld(true);
  return { merged: roots.length, batches: added.length };
}
