import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- world constants ----------
export const BASE = 30;
export const HALF = 15;
export const PLAT_Y = 0.78;      // studio wooden platform top
export const PLATEAU_Y = 3.2;    // shrine plateau top
export const SOIL_DEPTH = 3.0;   // base side wall depth below y=0

// ---------- palette ----------
export const P = {
  ink: 0x3a2933,
  skyTop: 0x6fb0e8, skyMid: 0xbfe1f6, skyHor: 0xffe8c6,
  sun: 0xffdca6, sunDeep: 0xffc978,
  fill: 0xbcd2f2,
  moss: 0x84a653, mossLight: 0xa3bd63, mossDark: 0x668a47,
  soilHumus: 0x4e3a2c, soilBrown: 0x7d583b, soilGravel: 0xa89473, soilRock: 0x7b756e,
  stone: 0xa5a198, stoneLight: 0xc4bfb2, stoneDark: 0x817d76, stoneDeep: 0x68655f,
  vermilion: 0xd8432a, vermilionDeep: 0xb0301e, vermilionFaded: 0xdd6a4b,
  woodDark: 0x523628, wood: 0x74503a, woodMid: 0x8a6042, woodLight: 0xc79463, floor: 0xc08d58,
  plaster: 0xf2e8d4, plasterShade: 0xe4d7bf,
  tatami: 0xb9bb78, tatamiDark: 0x39482f,
  tile: 0x4d5361, tileLight: 0x6a7186, tileDark: 0x363b47,
  brass: 0xd9a642, brassLight: 0xeec465, gold: 0xe9c35c,
  orreryCool: 0x86d8ff, orreryWarm: 0xffe4ac,
  crust: 0xdfa24f, crustDark: 0xbf813a, crustLight: 0xf1c475,
  jelly: 0x63c6e8, jellyDeep: 0x3fa3cf, jellyLight: 0xb6ecf7,
  lime: 0xb6d94b, limeRind: 0x7fa52d, limeFlesh: 0xe0f08f,
  blueberry: 0x4a5aa8, starfruit: 0xf2e07a, mint: 0x62b26a,
  mapleRed: 0xd2482c, mapleOrange: 0xe6743a, mapleDeep: 0xb62f27, maplePink: 0xe89a5a,
  ginkgo: 0xf0c240, ginkgoDeep: 0xe4aa2a, ginkgoLight: 0xf8dc72,
  bamboo: 0x7ea659, bambooLight: 0x9dbd6c, bambooDark: 0x5f8747,
  cedar: 0x3f6a49, cedarDark: 0x2f573c,
  pine: 0x4b7848, pineDark: 0x39613c,
  persimmon: 0xe87f2f,
  water: 0x56b6dd, waterLight: 0x9fe0f0, waterDeep: 0x3e93bd,
  straw: 0xd9c08a, rope: 0xcdb47c,
  paper: 0xf7f0dd, paperWarm: 0xffe7b0, lanternRed: 0xe5563a,
  white: 0xf7f2e5, clothRed: 0xc7352b, feltRed: 0xcf3d2e,
  clothBlue: 0x3f5f9e, clothPink: 0xdf7f96, clothPurple: 0x7a58a6, clothYellow: 0xe9c344,
  flowerRed: 0xe0453a, flowerOrange: 0xf0863a, flowerPaleOrange: 0xf5b06a,
  flowerBlue: 0x6a7fd6, flowerViolet: 0x8d67c8, flowerYellow: 0xf2cf4a, flowerWhite: 0xfaf5e8,
  koiOrange: 0xf07a2e, koiRed: 0xd9462b, koiWhite: 0xf5efe0, koiGold: 0xeab63e,
  skin: 0xf5d7b8,
  crystalPink: 0xf29fb0,
  smoke: 0xf0ece4,
  waterInk: 0x2f6f8f,
};

// ---------- seeded rng ----------
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export const rand = rng(20261222);
export function rr(a, b, r = rand) { return a + (b - a) * r(); }
export function pick(arr, r = rand) { return arr[Math.floor(r() * arr.length) % arr.length]; }

// ---------- renderer / scene / camera ----------
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('app').appendChild(renderer.domElement);

export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf3e2c4, 75, 210);

export const camera = new THREE.PerspectiveCamera(36, 1, 0.08, 420);

export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.65;
controls.zoomSpeed = 0.85;
controls.panSpeed = 0.7;
controls.screenSpacePanning = true;
controls.maxPolarAngle = Math.PI * 0.495;

// ---------- toon materials ----------
function makeGradientMap(levels) {
  const data = new Uint8Array(levels.length * 4);
  for (let i = 0; i < levels.length; i++) {
    const v = Math.round(levels[i] * 255);
    data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v; data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, levels.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
export const gradientMap = makeGradientMap([0.36, 0.62, 0.84, 1.0]);

const matCache = new Map();
export function T(color, opts) {
  if (color && color.isMaterial) return color;
  const key = color + '|' + (opts ? JSON.stringify(opts, (k, v) => (v && v.isTexture) ? v.uuid : v) : '');
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap }, opts || {}));
    matCache.set(key, m);
  }
  return m;
}
export function basic(color, opts) {
  return new THREE.MeshBasicMaterial(Object.assign({ color }, opts || {}));
}

// ---------- outline (inverted hull, constant pixel width) ----------
export const outlineUniforms = { uRes: { value: new THREE.Vector2(1024, 768) } };
const hullCache = new Map();
function hullMat(width, color) {
  const key = width + '|' + color;
  let m = hullCache.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uRes: outlineUniforms.uRes,
        uWidth: { value: width },
        uColor: { value: new THREE.Color(color) },
      },
      vertexShader: /* glsl */`
        attribute vec3 onormal;
        uniform float uWidth;
        uniform vec2 uRes;
        void main() {
          vec4 pos = vec4(position, 1.0);
          vec3 n = onormal;
          #ifdef USE_INSTANCING
            pos = instanceMatrix * pos;
            n = mat3(instanceMatrix) * n;
          #endif
          vec4 mvPos = modelViewMatrix * pos;
          vec4 clip = projectionMatrix * mvPos;
          vec3 nv = normalize(normalMatrix * n);
          float w = max(clip.w, 0.001);
          clip.xy += nv.xy * (uWidth * 2.0 / uRes) * w;
          gl_Position = clip;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor;
        void main() {
          gl_FragColor = vec4(uColor, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    hullCache.set(key, m);
  }
  return m;
}

export function ensureSmoothNormals(geo) {
  if (geo.getAttribute('onormal')) return;
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const n = pos.count;
  const acc = new Map();
  const keys = new Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.round(pos.getX(i) * 500) + ',' + Math.round(pos.getY(i) * 500) + ',' + Math.round(pos.getZ(i) * 500);
    keys[i] = k;
    let a = acc.get(k);
    if (!a) { a = [0, 0, 0]; acc.set(k, a); }
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = acc.get(keys[i]);
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
  }
  geo.setAttribute('onormal', new THREE.BufferAttribute(out, 3));
}

export const DEFAULT_OUTLINE = 1.7;
export function outline(obj, width = DEFAULT_OUTLINE, color = P.ink) {
  if (width === false || width === 0) return obj;
  if (Array.isArray(obj)) { obj.forEach((o) => outline(o, width, color)); return obj; }
  if (obj.isInstancedMesh) {
    const hull = new THREE.InstancedMesh(obj.geometry, hullMat(width, color), obj.count);
    hull.instanceMatrix = obj.instanceMatrix;
    hull.castShadow = false; hull.receiveShadow = false;
    obj.parent.add(hull);
    hull.userData.isHull = true;
    return obj;
  }
  ensureSmoothNormals(obj.geometry);
  const hull = new THREE.Mesh(obj.geometry, hullMat(width, color));
  hull.castShadow = false;
  hull.receiveShadow = false;
  hull.renderOrder = -1;
  obj.add(hull);
  return obj;
}

// ---------- mesh helpers ----------
// add(parent, geometry, colorOrMat, x, y, z, opts)
// opts: rx,ry,rz (rotation), sx,sy,sz (scale), ol (outline width / false), cast, recv, mat, name
export function add(parent, geo, color, x = 0, y = 0, z = 0, o = {}) {
  const mat = o.mat || (color && color.isMaterial ? color : T(color, o.matOpts));
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) {
    m.scale.set(o.sx === undefined ? 1 : o.sx, o.sy === undefined ? 1 : o.sy, o.sz === undefined ? 1 : o.sz);
  }
  if (o.name) m.name = o.name;
  m.castShadow = o.cast !== undefined ? o.cast : true;
  m.receiveShadow = o.recv !== undefined ? o.recv : true;
  parent.add(m);
  if (o.ol !== undefined && o.ol !== false) outline(m, o.ol === true ? undefined : o.ol, o.olColor);
  return m;
}
export function box(parent, w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
  return add(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, o);
}
export function cyl(parent, rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) {
  const seg = o.seg || 14;
  return add(parent, new THREE.CylinderGeometry(rt, rb, h, seg, 1, o.open || false, o.th0 || 0, o.thLen || Math.PI * 2), color, x, y, z, o);
}
export function sph(parent, r, color, x = 0, y = 0, z = 0, o = {}) {
  const seg = o.seg || 14;
  return add(parent, new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), color, x, y, z, o);
}
export function cone(parent, r, h, color, x = 0, y = 0, z = 0, o = {}) {
  const seg = o.seg || 12;
  return add(parent, new THREE.ConeGeometry(r, h, seg, 1, o.open || false, o.th0 || 0, o.thLen || Math.PI * 2), color, x, y, z, o);
}
export function plane(parent, w, h, color, x = 0, y = 0, z = 0, o = {}) {
  const m = add(parent, new THREE.PlaneGeometry(w, h), color, x, y, z, Object.assign({ cast: false }, o));
  return m;
}
export function torus(parent, R, r, color, x = 0, y = 0, z = 0, o = {}) {
  return add(parent, new THREE.TorusGeometry(R, r, o.rseg || 8, o.seg || 24, o.arc || Math.PI * 2), color, x, y, z, o);
}
export function lathe(parent, pts, color, x = 0, y = 0, z = 0, o = {}) {
  const geo = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 16);
  return add(parent, geo, color, x, y, z, o);
}

export function group(parent, x = 0, y = 0, z = 0, ry = 0, name) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  if (name) g.name = name;
  if (parent) parent.add(g);
  return g;
}

// instanced helper: items = [{p:[x,y,z], r:[rx,ry,rz], s:number|[sx,sy,sz]}]
export function instanced(parent, geo, color, items, o = {}) {
  const mat = o.mat || (color && color.isMaterial ? color : T(color, o.matOpts));
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    dummy.position.set(it.p[0], it.p[1], it.p[2]);
    if (it.r) dummy.rotation.set(it.r[0], it.r[1], it.r[2]); else dummy.rotation.set(0, 0, 0);
    if (it.s === undefined) dummy.scale.set(1, 1, 1);
    else if (typeof it.s === 'number') dummy.scale.set(it.s, it.s, it.s);
    else dummy.scale.set(it.s[0], it.s[1], it.s[2]);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  im.castShadow = o.cast !== undefined ? o.cast : true;
  im.receiveShadow = o.recv !== undefined ? o.recv : true;
  parent.add(im);
  if (o.ol !== undefined && o.ol !== false) outline(im, o.ol === true ? undefined : o.ol, o.olColor);
  return im;
}

export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (o.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(o.repeat[0], o.repeat[1]);
  }
  if (o.nearest) { tex.magFilter = THREE.NearestFilter; }
  return tex;
}

export function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }

// ---------- animation registry ----------
export const updaters = [];
export function onUpdate(fn) { updaters.push(fn); }

// emissive glow helper: sprite-like additive sprite using canvas radial gradient texture
let glowTex = null;
export function getGlowTex() {
  if (!glowTex) {
    glowTex = canvasTex(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
  }
  return glowTex;
}
export function glow(parent, color, size, x, y, z, opacity = 0.8) {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTex(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  parent.add(s);
  return s;
}

// resize
export function resize() {
  const w = window.innerWidth || document.documentElement.clientWidth || 1280;
  const h = window.innerHeight || document.documentElement.clientHeight || 720;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const pr = renderer.getPixelRatio();
  outlineUniforms.uRes.value.set(w * pr, h * pr);
}
