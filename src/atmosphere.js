import * as THREE from 'three';
import { scene, P, add, plane, group, canvasTex, getGlowTex, rng, onUpdate } from './core.js';

export const SUN_POS = new THREE.Vector3(-15, 29, -23);

export const atmo = {
  cloud: 0,
  sun: null, hemi: null, fill: null, bounce: null,
  skyMat: null,
  shaftMats: [],
  dust: null,
  caustics: [],
  glints: [],
  interiorShade: null,
};

// 0..1 cloud-shadow amount; a thin cloud drifts across the sun once per ~64 s cycle.
export function cloudShadowAt(t) {
  const cyc = 64;
  const ph = ((t % cyc) + cyc) % cyc;
  const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const pulse = (a, b, c, d) => sm((ph - a) / (b - a)) * (1 - sm((ph - c) / (d - c)));
  return Math.max(0.9 * pulse(15, 19.5, 22.5, 28), 0.52 * pulse(44, 47.5, 49.5, 55));
}

function starTex() {
  return canvasTex(64, 64, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,246,222,0.55)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,253,244,0.95)';
    ctx.beginPath();
    ctx.moveTo(cx, 2); ctx.quadraticCurveTo(cx + 3.2, cy - 3.2, w - 2, cy); ctx.quadraticCurveTo(cx + 3.2, cy + 3.2, cx, h - 2);
    ctx.quadraticCurveTo(cx - 3.2, cy + 3.2, 2, cy); ctx.quadraticCurveTo(cx - 3.2, cy - 3.2, cx, 2);
    ctx.fill();
  });
}

function causticTex(seed) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const x = 28 + r() * (w - 56), y = 28 + r() * (h - 56), rad = 14 + r() * 28;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.55, 'rgba(205,235,255,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 44; i++) {
      const x = 20 + r() * (w - 40), y = 20 + r() * (h - 40), rad = 10 + r() * 26, a0 = r() * 6.28, span = 1.1 + r() * 1.9;
      ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 1.4 + r() * 1.9;
      ctx.beginPath(); ctx.arc(x, y, rad, a0, a0 + span); ctx.stroke();
    }
    // fade to a soft blob so the patch has no visible quad edges
    ctx.globalCompositeOperation = 'destination-in';
    const g2 = ctx.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5);
    g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.66, 'rgba(0,0,0,0.8)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h);
  });
}

function addShaft(parent, from, to, r0, r1, color, opacity, cloudMul, seed) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const dir = a.clone().sub(b);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r0, r1, len, 22, 6, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uMul: { value: 1 },
      uSeed: { value: seed },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vNv; varying vec3 vVp;
      void main() {
        vUv = uv;
        vNv = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vVp = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uOpacity, uMul, uSeed;
      varying vec2 vUv; varying vec3 vNv; varying vec3 vVp;
      void main() {
        float rim = pow(abs(dot(normalize(vNv), normalize(vVp))), 1.5);
        float fade = smoothstep(0.02, 0.3, vUv.y) * (1.0 - smoothstep(0.86, 1.0, vUv.y));
        float st = 0.68 + 0.32 * sin(vUv.x * 37.7 + uSeed) * sin(vUv.x * 15.1 + uSeed * 2.3);
        float a = uOpacity * rim * fade * st * uMul;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = false; m.receiveShadow = false;
  m.renderOrder = 6;
  parent.add(m);
  atmo.shaftMats.push({ mat, c: cloudMul });
  return m;
}

export function buildAtmosphere() {
  const g = group(scene, 0, 0, 0, 0, 'atmosphere');

  // --- sky dome with drifting cirrus ---
  const skyGeo = new THREE.SphereGeometry(230, 32, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      cTop: { value: new THREE.Color(P.skyTop) },
      cMid: { value: new THREE.Color(P.skyMid) },
      cHor: { value: new THREE.Color(P.skyHor) },
      cSun: { value: new THREE.Color(0xfff2d0) },
      sunDir: { value: SUN_POS.clone().normalize() },
      uTime: { value: 0 },
      uCloud: { value: 0 },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 cTop, cMid, cHor, cSun, sunDir;
      uniform float uTime, uCloud;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
        return v;
      }
      float cirrus(vec3 d) {
        vec2 p = d.xz / (d.y + 0.16);
        p = p * vec2(0.42, 0.9) + vec2(uTime * 0.011, 0.0);
        float n = fbm(p * 1.25 + vec2(0.0, fbm(p * 0.8 + 3.1) * 0.9));
        float n2 = fbm(p * 2.9 + vec2(4.0, uTime * 0.004));
        float c = n * 0.72 + n2 * 0.28;
        float w1 = smoothstep(0.5, 0.78, c);
        float streak = smoothstep(0.52, 0.8, fbm(vec2(p.x * 0.32, p.y * 2.4) + 7.0 + uTime * 0.005));
        return max(w1, streak * 0.62);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(cHor, cMid, smoothstep(-0.12, 0.30, h));
        col = mix(col, cTop, smoothstep(0.22, 0.78, h));
        if (h < 0.0) col = mix(col, cHor * 0.97, smoothstep(0.0, -0.4, h));
        if (h > 0.02) {
          float w = cirrus(d);
          float band = smoothstep(0.02, 0.16, h) * (1.0 - smoothstep(0.6, 0.96, h));
          col = mix(col, vec3(1.0, 0.985, 0.955), w * band * 0.72);
        }
        col = mix(col, col * vec3(0.86, 0.9, 0.99), uCloud * 0.45);
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += cSun * (pow(s, 24.0) * 0.35 + pow(s, 180.0) * 0.7) * (1.0 - 0.8 * uCloud);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  g.add(sky);
  atmo.skyMat = skyMat;

  // --- lights ---
  const hemi = new THREE.HemisphereLight(0xcfd9ff, 0xc79b8f, 0.92);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffdc9e, 2.4);
  sun.position.copy(SUN_POS);
  sun.target.position.set(0.5, 0, 1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26;
  sc.near = 2; sc.far = 95;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);

  // cool blue-violet fill from front-left so shaded faces stay readable
  const fill = new THREE.DirectionalLight(0xb4c2f2, 0.6);
  fill.position.set(-18, 14, 22);
  fill.target.position.set(0, 2, 0);
  scene.add(fill);
  scene.add(fill.target);

  // subtle warm bounce from the ground
  const bounce = new THREE.DirectionalLight(0xffc48a, 0.26);
  bounce.position.set(4, -6, 12);
  bounce.target.position.set(0, 3, 0);
  scene.add(bounce);
  scene.add(bounce.target);
  atmo.sun = sun; atmo.hemi = hemi; atmo.fill = fill; atmo.bounce = bounce;

  // --- warm gold light shafts from behind through the ginkgo onto courtyard & pool ---
  addShaft(g, [-2.9, 9.4, -6.6], [0.95, 0.05, 0.45], 0.5, 1.35, 0xffc36a, 0.4, 1.0, 1.3);
  addShaft(g, [-1.3, 8.6, -6.2], [2.95, 0.06, 0.35], 0.34, 0.95, 0xffcf80, 0.32, 1.0, 2.7);
  addShaft(g, [-3.7, 7.4, 1.35], [0.2, 0.06, 7.25], 0.42, 1.2, 0xffc36a, 0.34, 1.0, 4.1);
  // soft skylight beam falling from the round roof window onto the orrery
  addShaft(g, [-11.35, 4.84, -6.0], [-11.35, 1.02, -4.8], 0.46, 0.7, 0xfff0c4, 0.3, 0.55, 5.6);
  // small fill glow where the skylight beam lands
  const pool = add(g, new THREE.CircleGeometry(0.86, 20), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }), -11.35, 0.835, -4.72, { rx: -Math.PI / 2, ol: false, cast: false, recv: false });
  pool.renderOrder = 4;

  // --- dust motes drifting inside the shafts ---
  {
    const r = rng(717);
    const segs = [
      [[-2.9, 9.4, -6.6], [0.95, 0.05, 0.45]],
      [[-1.3, 8.6, -6.2], [2.95, 0.06, 0.35]],
      [[-3.7, 7.4, 1.35], [0.2, 0.06, 7.25]],
    ];
    const N = 54;
    const base = new Float32Array(N * 3), ph = new Float32Array(N * 2), pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const [a, b] = segs[i % 3];
      const k = 0.12 + r() * 0.78;
      base[i * 3] = a[0] + (b[0] - a[0]) * k + (r() - 0.5) * 1.0;
      base[i * 3 + 1] = a[1] + (b[1] - a[1]) * k;
      base[i * 3 + 2] = a[2] + (b[2] - a[2]) * k + (r() - 0.5) * 1.0;
      ph[i * 2] = r() * 6.28; ph[i * 2 + 1] = 0.35 + r() * 0.75;
      pos[i * 3] = base[i * 3]; pos[i * 3 + 1] = base[i * 3 + 1]; pos[i * 3 + 2] = base[i * 3 + 2];
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: getGlowTex(), color: 0xfff0cc, size: 0.12, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = 7;
    g.add(pts);
    atmo.dust = { geo, base, ph, mat, n: N };
  }

  // --- caustic light patches (pool shimmer on water, rim, engawa, under-deck, eave & tatami) ---
  {
    const texes = [causticTex(11), causticTex(23), causticTex(37)];
    const patches = [
      // x, y, z, w, h, mode, base, tex, color
      [-1.6, 0.6, 13.2, 2.8, 1.9, 'up', 0.2, 0, 0xbfe8ff],
      [2.7, 0.6, 12.3, 2.5, 1.8, 'up', 0.2, 1, 0xbfe8ff],
      [3.4, 0.6, 8.3, 2.0, 2.0, 'up', 0.17, 2, 0xbfe8ff],
      [-3.9, 0.67, 13.6, 1.9, 1.1, 'up', 0.17, 1, 0xfff0d0],
      [4.1, 0.67, 9.6, 1.6, 1.2, 'up', 0.16, 0, 0xfff0d0],
      [-6.9, 0.045, -4.4, 2.2, 4.6, 'up', 0.22, 2, 0xbfe8ff],
      [-8.6, 0.852, -0.5, 3.2, 1.2, 'up', 0.2, 0, 0xbfe8ff],
      [-10.1, 0.825, -2.75, 2.8, 1.8, 'up', 0.2, 1, 0xbfe8ff],
      [-10.2, 3.3, -0.15, 4.2, 1.1, 'down', 0.15, 2, 0xbfe8ff],
    ];
    patches.forEach(([x, y, z, w, h, mode, base, ti, color], i) => {
      const mat = new THREE.MeshBasicMaterial({ map: texes[ti], color, transparent: true, opacity: base, blending: THREE.AdditiveBlending, depthWrite: false });
      const m = add(g, new THREE.PlaneGeometry(w, h), mat, x, y, z, { ol: false, cast: false, recv: false });
      m.renderOrder = 4;
      atmo.caustics.push({ m, mat, base, mode, sp: 0.6 + (i % 3) * 0.25, ph: i * 1.7, spin: (i % 2 ? 1 : -1) * (0.09 + (i % 3) * 0.03), w, h });
    });
  }

  // --- stylized 4-point glints ---
  {
    const st = starTex();
    const defs = [
      // x, y, z, size, color
      [-1.9, 0.64, 10.4, 0.55, 0xffffff], [1.6, 0.64, 12.6, 0.65, 0xffffff], [3.2, 0.64, 9.1, 0.5, 0xffffff], [-0.3, 0.64, 8.2, 0.45, 0xffffff],
      [3.05, 0.36, -4.32, 0.62, 0xe4f8ff], [-0.7, 0.22, 3.75, 0.4, 0xecfcff],
      [-11.35, 2.12, -4.75, 0.8, 0xc8ecff], [-6.62, 2.52, -0.05, 0.44, 0xffe8b0],
      [-8.5, 1.52, 13.95, 0.32, 0xffffff], [-1.9, 8.2, -5.8, 0.72, 0xffe9a8],
    ];
    defs.forEach(([x, y, z, size, color], i) => {
      const mat = new THREE.SpriteMaterial({ map: st, color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.position.set(x, y, z);
      sp.scale.set(size, size, 1);
      sp.renderOrder = 8;
      g.add(sp);
      atmo.glints.push({ sp, mat, base: size, ph: i * 1.31, spd: 0.8 + (i % 4) * 0.27 });
    });
  }

  // --- overhead interior shade: tints the cut-open room slightly darker/bluer when seen from above ---
  {
    const shadeMat = new THREE.MeshBasicMaterial({ color: 0x1d2a58, transparent: true, opacity: 0.27, depthWrite: false });
    const shade = plane(g, 6.0, 6.0, shadeMat, -11.35, 3.44, -4.75, { rx: -Math.PI / 2, ol: false, cast: false, recv: false });
    shade.renderOrder = 1;
    atmo.interiorShade = shadeMat;
  }

  // --- deterministic atmosphere updater ---
  onUpdate((t) => {
    const cloud = cloudShadowAt(t);
    atmo.cloud = cloud;
    skyMat.uniforms.uTime.value = t;
    skyMat.uniforms.uCloud.value = cloud;
    sun.intensity = 2.4 * (1 - 0.52 * cloud);
    hemi.intensity = 0.92 * (1 - 0.16 * cloud);
    fill.intensity = 0.6 * (1 + 0.25 * cloud);
    bounce.intensity = 0.26 * (1 - 0.3 * cloud);
    for (const s of atmo.shaftMats) s.mat.uniforms.uMul.value = 1 - s.c * cloud;
    for (const c of atmo.caustics) {
      const a = c.ph + c.spin * t;
      if (c.mode === 'up') c.m.rotation.set(-Math.PI / 2, 0, a);
      else if (c.mode === 'down') c.m.rotation.set(Math.PI / 2, 0, a);
      else c.m.rotation.set(0, Math.PI / 2, a);
      const k = 1 + 0.08 * Math.sin(t * c.sp + c.ph);
      c.m.scale.set(k, k, 1);
      c.mat.opacity = c.base * (0.72 + 0.28 * Math.sin(t * c.sp * 1.6 + c.ph)) * (1 - 0.85 * cloud);
    }
    for (const gl of atmo.glints) {
      const k = Math.pow(0.5 + 0.5 * Math.sin(t * gl.spd + gl.ph), 3);
      const s = gl.base * (0.42 + 0.9 * k);
      gl.sp.scale.set(s, s, 1);
      gl.mat.opacity = (0.22 + 0.72 * k) * (1 - 0.75 * cloud);
    }
    if (atmo.interiorShade) atmo.interiorShade.opacity = 0.27 + 0.13 * cloud;
    if (atmo.dust) {
      const { geo, base, ph, mat, n } = atmo.dust;
      const p = geo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        const sp = ph[i * 2 + 1];
        p[i * 3] = base[i * 3] + Math.sin(t * 0.34 * sp + ph[i * 2]) * 0.17;
        p[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.27 * sp + ph[i * 2] * 1.7) * 0.3;
        p[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.31 * sp + ph[i * 2]) * 0.17;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 0.85 * (1 - 0.7 * cloud);
    }
  });

  return { g, sky, sun, hemi, fill };
}
