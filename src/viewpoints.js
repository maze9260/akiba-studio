import * as THREE from 'three';
import { camera, controls, onUpdate } from './core.js';

// Each viewpoint: pos (camera), target (orbit centre), optional d:[min,max],
// polar:[min,max] absolute polar angle range, azim:{half} relative azimuth range around initial direction.
export const VIEWPOINTS = [
  { id: 'overview', name: '全景', pos: [27.3, 16.4, 40.6], target: [-0.2, 4.4, 0.4], d: [24, 95] },

  { id: 'section', name: '底座剖面', pos: [5.2, 2.9, 28.6], target: [0, 1.35, 14.3], d: [8, 30], polar: [0.95, 1.55], azim: 0.75 },
  { id: 'torii', name: '鳥居與參道', pos: [17.5, 4.2, 19.5], target: [9.6, 2.3, 7.0], d: [5, 26], polar: [0.7, 1.5], azim: 1.1 },
  { id: 'chozuya', name: '手水舍', pos: [0.6, 6.2, 1.0], target: [2.4, 4.5, -6.4], d: [4, 16], polar: [0.75, 1.5], azim: 1.0 },
  { id: 'haiden', name: '社殿', pos: [10.3, 6.3, -2.2], target: [10, 5.2, -10.0], d: [4, 15], polar: [0.8, 1.5], azim: 0.8 },
  { id: 'inari', name: '稻荷小祠', pos: [14.05, 5.6, -10.3], target: [13.45, 4.2, -13.1], d: [2.5, 8], polar: [0.75, 1.5], azim: 0.4 },
  { id: 'ginkgo', name: '御神木與紅氈長凳', pos: [5.6, 7.0, 11.8], target: [-1.8, 5.9, -4.3], d: [8, 28], polar: [0.6, 1.5], azim: 0.8 },
  { id: 'stream', name: '溪、小橋與枯山水', pos: [-7.6, 5.4, 15.8], target: [-2.2, 0.8, 6.4], d: [5, 20], polar: [0.5, 1.5], azim: 0.7 },
  { id: 'garden', name: '庭門、盆景架與菊花台', pos: [-1.4, 5.6, 20.2], target: [-10.6, 1.2, 8.2], d: [7, 24], polar: [0.5, 1.5], azim: 0.8 },
  { id: 'kinkaku', name: '金閣寺', pos: [1.4, 5.2, 21.8], target: [0.2, 2.3, 10.5], d: [7, 26], polar: [0.45, 1.5], azim: 1.0 },
  { id: 'engawa', name: '檐廊與花攤', pos: [-8.2, 3.4, 9.4], target: [-10.8, 1.9, -0.8], d: [4, 15], polar: [0.7, 1.5], azim: 0.8 },
  { id: 'studio', name: '畫室全貌', pos: [-1.2, 6.6, 10.6], target: [-10.6, 2.9, -4.2], d: [8, 24], polar: [0.35, 1.45], azim: 0.6 },
  { id: 'orrery', name: '觀星球', pos: [-10.15, 2.5, -0.55], target: [-11.3, 2.25, -4.75], d: [2.5, 6], polar: [1.15, 1.5], azim: 0.5 },
  { id: 'paint', name: '畫畫的角落與茶席', pos: [-9.6, 2.3, 0.42], target: [-10.9, 1.45, -4.45], d: [3.5, 7], polar: [1.2, 1.5], azim: 0.45 },
  { id: 'study', name: '觀星與讀書的角落', pos: [-10.45, 2.32, -2.7], target: [-8.75, 1.8, -6.3], d: [2.2, 6], polar: [1.0, 1.5], azim: 0.5 },
  { id: 'door', name: '拉門內向外望', pos: [-11.0, 2.02, -2.6], target: [10.0, 1.4, 12.7], d: [16, 30], polar: [1.3, 1.56], azim: 0.2 },
];

let current = null;
let tween = null;
let onSwitchCb = null;

export function getCurrentViewpoint() { return current; }

function boundsFor(v) {
  const p = new THREE.Vector3(...v.pos);
  const t = new THREE.Vector3(...v.target);
  const off = p.clone().sub(t);
  const r = off.length();
  const phi = Math.acos(THREE.MathUtils.clamp(off.y / r, -1, 1));
  const theta = Math.atan2(off.x, off.z);
  const out = {
    minDistance: v.d ? v.d[0] : 4,
    maxDistance: v.d ? v.d[1] : 80,
    minPolarAngle: v.polar ? v.polar[0] : 0.12,
    maxPolarAngle: v.polar ? Math.min(v.polar[1], Math.PI * 0.495) : Math.PI * 0.495,
    minAzimuthAngle: -Infinity,
    maxAzimuthAngle: Infinity,
    theta, phi, r,
  };
  if (v.azim) {
    out.minAzimuthAngle = theta - v.azim;
    out.maxAzimuthAngle = theta + v.azim;
  }
  return out;
}

function applyBounds(b) {
  controls.minDistance = b.minDistance;
  controls.maxDistance = b.maxDistance;
  controls.minPolarAngle = b.minPolarAngle;
  controls.maxPolarAngle = b.maxPolarAngle;
  controls.minAzimuthAngle = b.minAzimuthAngle;
  controls.maxAzimuthAngle = b.maxAzimuthAngle;
}

export function setViewpoint(id, instant = false, dur = 1.5) {
  const v = VIEWPOINTS.find((x) => x.id === id);
  if (!v) return;
  current = v;
  if (onSwitchCb) onSwitchCb(v);
  const toPos = new THREE.Vector3(...v.pos);
  const toTgt = new THREE.Vector3(...v.target);
  if (instant) {
    camera.position.copy(toPos);
    controls.target.copy(toTgt);
    applyBounds(boundsFor(v));
    controls.update();
    tween = null;
    controls.enabled = true;
    return;
  }
  const fromTgt = controls.target.clone();
  const off = camera.position.clone().sub(fromTgt);
  const fromR = Math.max(off.length(), 0.001);
  const fromPhi = Math.acos(THREE.MathUtils.clamp(off.y / fromR, -1, 1));
  const fromTheta = Math.atan2(off.x, off.z);
  const b = boundsFor(v);
  // shortest theta path
  let dTheta = b.theta - fromTheta;
  while (dTheta > Math.PI) dTheta -= Math.PI * 2;
  while (dTheta < -Math.PI) dTheta += Math.PI * 2;
  tween = {
    t: 0, dur: Math.max(0.35, dur),
    fromTgt, toTgt,
    fromR, toR: b.r,
    fromPhi, toPhi: b.phi,
    fromTheta, dTheta,
    v,
  };
  controls.enabled = false;
}

export function initViewpoints(cb) {
  onSwitchCb = cb;
  setViewpoint('overview', true);
  onUpdate((t, dt) => {
    if (!tween) return;
    const step = Math.min(dt, 0.05);
    tween.t += step;
    const k = Math.min(1, tween.t / tween.dur);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const tgt = tween.fromTgt.clone().lerp(tween.toTgt, e);
    const r = THREE.MathUtils.lerp(tween.fromR, tween.toR, e);
    const phi = THREE.MathUtils.lerp(tween.fromPhi, tween.toPhi, e);
    const theta = tween.fromTheta + tween.dTheta * e;
    camera.position.set(
      tgt.x + r * Math.sin(phi) * Math.sin(theta),
      tgt.y + r * Math.cos(phi),
      tgt.z + r * Math.sin(phi) * Math.cos(theta)
    );
    controls.target.copy(tgt);
    camera.lookAt(tgt);
    if (k >= 1) {
      applyBounds(boundsFor(tween.v));
      tween = null;
      controls.enabled = true;
      controls.update();
    }
  });
}

// dt for tween should be real-time even during exports: handled by caller (uses real dt).
// Export mode may call skipTween() to jump.
export function finishTween() {
  if (tween) {
    const v = tween.v;
    camera.position.set(...v.pos);
    controls.target.set(...v.target);
    tween = null;
    applyBounds(boundsFor(v));
    controls.enabled = true;
    controls.update();
  }
}
