// Shared timing helpers + gust schedule (pure functions of t so export is deterministic).
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export const GUST_PERIOD = 24;
export const GUST_START = 3.5;
export const GUST_LEN = 8.4;

function gustAmp(k) {
  const f = Math.abs(Math.sin((k + 1.7) * 12.9898) * 43758.5453) % 1;
  return 0.72 + 0.28 * f;
}

// strength of the gust arriving at a location `delay` seconds after it enters at the torii
export function gustAt(t, delay = 0) {
  const tau = t - delay;
  const k = Math.floor((tau - GUST_START) / GUST_PERIOD);
  let g = 0;
  for (let kk = k - 1; kk <= k; kk++) {
    const u = tau - (GUST_START + kk * GUST_PERIOD);
    if (u < 0 || u > GUST_LEN) continue;
    const env = sstep(0, 0.9, u) * (1 - sstep(2.3, GUST_LEN, u));
    const v = env * gustAmp(kk);
    if (v > g) g = v;
  }
  return g;
}
// bounded spin-up while a gust passes (starts and ends at 0 so nothing snaps back)
export function gustPulse(t, delay = 0, span = 1.4) {
  const tau = t - delay;
  const k = Math.floor((tau - GUST_START) / GUST_PERIOD);
  let acc = 0;
  for (let kk = k - 1; kk <= k; kk++) {
    const u = tau - (GUST_START + kk * GUST_PERIOD);
    if (u <= 0) continue;
    acc += gustAmp(kk) * sstep(0, span, u) * (1 - sstep(span + 0.6, span + 4.2, u));
  }
  return acc;
}
