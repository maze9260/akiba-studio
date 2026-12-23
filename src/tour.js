import * as THREE from 'three';
import { camera } from './core.js';
import { clamp, lerp } from './wind.js';

// Camera tour: 15 shots, 96 s. Every pose is a pure function of t (deterministic export).
const TOTAL = 96.0;
const DEG = Math.PI / 180;

const shots = [
  {
    name: '全景推進', t0: 0, t1: 7.5, amt: 0.05,
    p: [[26.5, 15.5, 39.5], [18.5, 10.5, 28.5]],
    g: [[-0.5, 4.0, 0.5], [-1.2, 3.6, 0.2]],
  },
  {
    name: '遠景半圈', t0: 7.5, t1: 16.0, orbit: true,
    o: { cx: 0, cz: 0, r0: 44.5, r1: 42.5, y0: 20.5, y1: 16.5, a0: 30 * DEG, a1: -170 * DEG },
    g: [[-0.4, 3.6, 0.2], [0.2, 4.8, -2.6]],
  },
  {
    name: '鳥居石階', t0: 16.0, t1: 23.5, amt: 0.15,
    p: [[10.28, 2.35, 17.9], [10.16, 2.45, 12.9], [10.1, 1.95, 8.4], [10.06, 2.7, 2.6], [10.02, 4.2, -1.5], [10.0, 5.3, -4.3]],
    g: [[10.0, 2.6, 7.0], [10.0, 2.8, 3.0], [10.0, 4.4, -3.0], [10.0, 5.6, -10.4]],
  },
  {
    name: '鳥居回望', t0: 23.5, t1: 28.5, amt: 0.2,
    p: [[10.35, 2.68, 13.55], [8.3, 3.35, 13.2], [6.4, 3.95, 13.0]],
    g: [[2.6, 1.5, 7.6], [-4.0, 1.7, 0.8], [-11.35, 2.15, -4.75]],
  },
  {
    name: '稻荷繪馬手水舍', t0: 28.5, t1: 34.5, amt: 0.2,
    p: [[14.1, 5.95, -11.3], [13.2, 9.7, -6.3], [10.9, 7.0, -4.6], [5.4, 6.4, -2.3], [1.1, 5.75, -1.7]],
    g: [[13.4, 4.2, -13.1], [13.25, 4.4, -11.9], [11.4, 4.4, -8.6], [5.2, 4.6, -7.3], [2.85, 4.5, -6.55]],
  },
  {
    name: '銀杏上升', t0: 34.5, t1: 39.5, amt: 0.2,
    p: [[3.4, 4.2, 0.6], [1.5, 6.7, 2.2], [-0.6, 8.9, 3.1]],
    g: [[-3.4, 3.9, -6.3], [-3.35, 6.5, -6.3], [-3.46, 9.4, -6.26]],
  },
  {
    name: '溪流落葉', t0: 39.5, t1: 45.0, amt: 0.15,
    p: [[3.9, 4.4, -0.6], [2.9, 3.8, 3.6], [2.2, 3.2, 6.6]],
    g: [[0.7, 0.9, 1.6], [0.1, 0.7, 4.5], [-1.6, 0.45, 7.0]],
  },
  {
    name: '畫室瓦頂', t0: 45.0, t1: 49.0, amt: 0.1,
    p: [[-16.6, 8.0, 8.8], [-13.8, 7.8, 10.6], [-10.4, 7.4, 11.4], [-7.0, 7.0, 11.2], [-4.4, 6.4, 9.8]],
    g: [[-11.2, 3.8, -4.2], [-11.0, 3.6, -4.2], [-10.8, 3.4, -4.0], [-10.6, 3.2, -3.8], [-10.2, 2.9, -2.4]],
  },
  {
    name: '金閣秋色', t0: 49.0, t1: 55.5, amt: 0.15,
    p: [[-4.4, 4.6, 21.8], [-1.8, 4.5, 21.6], [1.6, 4.1, 21.2], [5.4, 3.4, 20.2]],
    g: [[0.35, 2.75, 10.4], [0.35, 2.85, 10.4], [0.35, 2.8, 10.4], [0.35, 2.55, 10.4]],
  },
  {
    name: '檐廊花攤', t0: 55.5, t1: 61.5, amt: 0.1,
    p: [[-13.3, 2.45, 2.6], [-10.4, 2.2, 2.7], [-7.6, 2.25, 2.9], [-5.3, 2.45, 3.1]],
    g: [[-12.9, 2.0, -0.6], [-10.2, 2.4, -0.3], [-8.2, 2.5, 0.0], [-6.4, 2.3, -0.1]],
  },
  {
    name: '庭門入庭', t0: 61.5, t1: 68.0, amt: 0.15,
    p: [[-10.95, 2.35, 18.9], [-10.72, 1.8, 14.5], [-10.7, 2.2, 11.8], [-10.5, 2.7, 9.4]],
    g: [[-10.45, 1.7, 13.6], [-11.9, 1.15, 11.4], [-9.4, 0.95, 9.4], [-7.3, 0.55, 9.0]],
  },
  {
    name: '金閣特寫', t0: 68.0, t1: 76.0, amt: 0.1,
    p: [[-4.8, 2.7, 21.2], [-2.8, 2.95, 20.6], [-0.4, 3.1, 20.0], [2.2, 2.95, 19.7]],
    g: [[0.3, 2.8, 10.45], [0.35, 2.85, 10.45], [0.4, 2.85, 10.45], [0.3, 2.75, 10.5]],
  },
  {
    name: '入室觀星球', t0: 76.0, t1: 86.5, ease: 'out2', amt: 0.75,
    p: [[-9.85, 2.0, 1.9], [-10.2, 1.95, -1.2], [-10.36, 2.0, -2.35], [-10.42, 2.14, -2.9], [-10.45, 2.2, -3.2]],
    g: [[-9.75, 2.0, -2.3], [-9.5, 1.86, -2.9], [-9.8, 1.78, -3.15], [-10.75, 1.98, -4.25], [-11.35, 2.12, -4.75]],
  },
  {
    name: '茶席與貓', t0: 86.5, t1: 91.0, amt: 0.1,
    p: [[-11.85, 1.95, -3.25], [-12.15, 1.78, -3.8]],
    g: [[-13.15, 1.25, -5.15], [-13.1, 1.3, -4.98]],
  },
  {
    name: '拉門內望', t0: 91.0, t1: 96.0, ease: 'outSin',
    p: [[-10.62, 1.92, -2.55], [-11.55, 2.06, -3.45]],
    g: [[2.5, 1.45, 7.6], [10.0, 1.6, 12.7]],
  },
];

const _p = new THREE.Vector3();
const _g = new THREE.Vector3();

function makeCurve(keys) {
  if (keys.length < 3) return null;
  return new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k[0], k[1], k[2])), false, 'centripetal', 0.5);
}

function sample(shot, which, k, out) {
  const keys = shot[which];
  const curve = shot[which + 'Curve'];
  if (!curve) {
    const a = keys[0], b = keys[1];
    out.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  } else {
    curve.getPointAt(clamp(k, 0, 1), out);
  }
  return out;
}

function ease(shot, tau) {
  if (shot.ease === 'out2') return lerp(tau, 1 - (1 - tau) * (1 - tau), shot.amt || 0);
  if (shot.ease === 'outSin') return Math.sin((tau * Math.PI) / 2);
  const a = shot.amt || 0;
  return (1 - a) * tau + a * tau * tau * (3 - 2 * tau);
}

export function initTour() {
  for (const s of shots) {
    if (s.orbit) continue;
    s.pCurve = makeCurve(s.p);
    s.gCurve = makeCurve(s.g);
  }
}

export function tourStart() {}

export function tourDuration() { return TOTAL; }

export function tourInfo(t) {
  const tt = clamp(t, 0, TOTAL);
  for (let i = 0; i < shots.length; i++) {
    if (tt < shots[i].t1 || i === shots.length - 1) return { index: i, name: shots[i].name, t0: shots[i].t0, t1: shots[i].t1 };
  }
  return null;
}

export function tourApply(t, fps) {
  const tt = clamp(t, 0, TOTAL);
  let s = shots[shots.length - 1];
  for (let i = 0; i < shots.length; i++) {
    if (tt < shots[i].t1) { s = shots[i]; break; }
  }
  const tau = clamp((tt - s.t0) / (s.t1 - s.t0), 0, 1);
  if (s.orbit) {
    const o = s.o;
    const a = lerp(o.a0, o.a1, tau);
    const r = lerp(o.r0, o.r1, tau);
    _p.set(o.cx + Math.sin(a) * r, lerp(o.y0, o.y1, tau), o.cz + Math.cos(a) * r);
    const g = s.g;
    _g.set(lerp(g[0][0], g[1][0], tau), lerp(g[0][1], g[1][1], tau), lerp(g[0][2], g[1][2], tau));
  } else {
    const k = ease(s, tau);
    sample(s, 'p', k, _p);
    sample(s, 'g', k, _g);
  }
  camera.position.copy(_p);
  camera.up.set(0, 1, 0);
  camera.lookAt(_g);
  camera.updateMatrixWorld();
}
