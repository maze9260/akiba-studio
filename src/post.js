import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { renderer, scene, camera } from './core.js';

// Tunable look; exposed on window.__app.post for QA.
export const postCfg = {
  bloom: { strength: 0.07, radius: 0.35, threshold: 1.0 },
  grade: {
    sat: 1.07, contrast: 1.045,
    lift: [0.006, 0.008, 0.020],   // cool shadow tint (display space)
    gain: [1.035, 1.005, 0.965],   // warm highlight tint
    vignette: 0.15,
  },
};

const GradeShader = {
  name: 'GradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uSat: { value: 1.0 },
    uContrast: { value: 1.0 },
    uLift: { value: new THREE.Vector3() },
    uGain: { value: new THREE.Vector3(1, 1, 1) },
    uVignette: { value: 0.0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uSat, uContrast, uVignette;
    uniform vec3 uLift, uGain;
    varying vec2 vUv;
    void main() {
      vec3 c = clamp(texture2D(tDiffuse, vUv).rgb, 0.0, 1.0);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat);
      float sw = 1.0 - smoothstep(0.0, 0.42, l);
      float hw = smoothstep(0.42, 0.95, l);
      c += uLift * sw;
      c *= mix(vec3(1.0), uGain, hw);
      c = (c - 0.5) * uContrast + 0.5;
      float vg = smoothstep(0.80, 0.30, length(vUv - 0.5));
      c *= 1.0 - uVignette * (1.0 - vg);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

function makeRT(samples) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
  rt.texture.name = 'EffectComposer.rt1';
  return rt;
}

let samples = 4;
const composer = new EffectComposer(renderer, makeRT(samples));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), postCfg.bloom.strength, postCfg.bloom.radius, postCfg.bloom.threshold);
const gradePass = new ShaderPass(GradeShader);

function applyGrade() {
  const g = postCfg.grade, u = gradePass.uniforms;
  u.uSat.value = g.sat;
  u.uContrast.value = g.contrast;
  u.uLift.value.fromArray(g.lift);
  u.uGain.value.fromArray(g.gain);
  u.uVignette.value = g.vignette;
}
applyGrade();

composer.addPass(new RenderPass(scene, camera));
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
composer.addPass(gradePass);

export function resizePost() {
  const size = renderer.getSize(new THREE.Vector2());
  const pr = renderer.getPixelRatio();
  const px = Math.max(1, Math.round(size.x * pr)) * Math.max(1, Math.round(size.y * pr));
  // MSAA is resolved through a multisampled RT; drop sample count for very large canvases (e.g. 4K export).
  const s = px > 5.0e6 ? 0 : px > 2.4e6 ? 2 : 4;
  if (s !== samples) {
    samples = s;
    composer.reset(makeRT(s));
    composer.setPixelRatio(pr);
  }
  composer.setSize(size.x, size.y);
}

export function renderPost() {
  composer.render();
}

export const post = { composer, bloomPass, gradePass, cfg: postCfg, applyGrade };
