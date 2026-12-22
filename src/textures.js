import * as THREE from 'three';
import { canvasTex, hex, rng, P } from './core.js';

// ---- shared procedural textures ----
export const tex = {};

tex.moss = canvasTex(512, 512, (ctx, w, h) => {
  const r = rng(11);
  ctx.fillStyle = hex(P.moss); ctx.fillRect(0, 0, w, h);
  const cols = ['#7a9c4c', '#90b05a', '#6d9146', '#a3bd63', '#86a653', '#74984a'];
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = cols[Math.floor(r() * cols.length)];
    ctx.globalAlpha = 0.35 + r() * 0.4;
    const x = r() * w, y = r() * h, rad = 8 + r() * 30;
    ctx.beginPath(); ctx.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = r() > 0.5 ? '#b4cc72' : '#5e8340';
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(r() * w, r() * h, 0.8 + r() * 1.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}, { repeat: [4, 4] });

tex.soilSide = canvasTex(1024, 512, (ctx, w, h) => {
  const r = rng(23);
  const bands = [
    [0x00, 0.10, '#4a3427', '#3c2b20'],
    [0.10, 0.42, '#7a5439', '#6a4730'],
    [0.42, 0.70, '#a39070', '#8b7a5d'],
    [0.70, 1.00, '#77716a', '#63605b'],
  ];
  for (const [a, b, c1, c2] of bands) {
    const y0 = a * h, y1 = b * h;
    ctx.fillStyle = c1; ctx.fillRect(0, y0, w, y1 - y0);
    // wavy mottling
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = c2; ctx.globalAlpha = 0.35 + r() * 0.3;
      const x = r() * w, y = y0 + r() * (y1 - y0);
      ctx.beginPath(); ctx.ellipse(x, y, 10 + r() * 50, 4 + r() * 12, 0, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // wavy boundaries
  for (const by of [0.10, 0.42, 0.70]) {
    ctx.strokeStyle = 'rgba(40,30,24,0.45)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const y = by * h + Math.sin(x * 0.013 + by * 20) * 7 + Math.sin(x * 0.037 + by * 7) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // humus leaf litter flecks + roots
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = ['#c98b3a', '#b8622e', '#9aa34c', '#d9aa52'][Math.floor(r() * 4)];
    ctx.globalAlpha = 0.85;
    const x = r() * w, y = r() * 0.085 * h + 2;
    ctx.beginPath(); ctx.ellipse(x, y, 3 + r() * 4, 1.5 + r() * 2, r() * 3, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(210,180,120,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = (0.12 + r() * 0.5) * h;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 20 - r() * 40, y + 14, x + 20 - r() * 40, y + 30, x + 30 - r() * 60, y + 44 + r() * 20);
    ctx.stroke();
  }
  // pebbles
  const pebbleCols = ['#b7a988', '#8f836b', '#c7b896', '#7e7668', '#a08d6c', '#6f6a62'];
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = pebbleCols[Math.floor(r() * pebbleCols.length)];
    const y = (0.44 + r() * 0.56) * h;
    const rad = 3 + r() * (y / h > 0.7 ? 14 : 8);
    ctx.beginPath(); ctx.ellipse(r() * w, y, rad, rad * 0.7, r() * 3, 0, 7); ctx.fill();
    if (r() > 0.55) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.ellipse(r() * w, y, rad * 0.4, rad * 0.25, 0, 0, 7); ctx.fill();
    }
  }
  // big rocks in bottom band
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = (0.74 + r() * 0.2) * h, rad = 16 + r() * 26;
    ctx.fillStyle = ['#6c6862', '#7c7770', '#5d5a56', '#87817a'][Math.floor(r() * 4)];
    ctx.beginPath();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const rr = rad * (0.7 + r() * 0.35);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.75;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(35,30,28,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  }
}, { repeat: [1, 1] });

tex.stoneWall = canvasTex(512, 512, (ctx, w, h) => {
  const r = rng(41);
  ctx.fillStyle = '#57534d'; ctx.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  const shades = ['#a5a198', '#b6b0a2', '#928e86', '#c2bcad', '#9e988c', '#8a857c'];
  for (let row = 0; row < rows; row++) {
    let x = (row % 2) * -30 + r() * 10;
    const y = row * rh;
    while (x < w + 10) {
      const bw = 40 + r() * 55;
      const pad = 3;
      ctx.fillStyle = shades[Math.floor(r() * shades.length)];
      const x0 = Math.max(0, x), x1 = Math.min(w, x + bw);
      const ww = x1 - x0;
      if (ww > 4) {
        ctx.beginPath();
        const rr = 6;
        const yy = y + pad, hh = rh - pad * 2;
        ctx.moveTo(x0 + rr, yy);
        ctx.lineTo(x0 + ww - rr, yy); ctx.quadraticCurveTo(x0 + ww, yy, x0 + ww, yy + rr);
        ctx.lineTo(x0 + ww, yy + hh - rr); ctx.quadraticCurveTo(x0 + ww, yy + hh, x0 + ww - rr, yy + hh);
        ctx.lineTo(x0 + rr, yy + hh); ctx.quadraticCurveTo(x0, yy + hh, x0, yy + hh - rr);
        ctx.lineTo(x0, yy + rr); ctx.quadraticCurveTo(x0, yy, x0 + rr, yy);
        ctx.fill();
        // top light edge
        ctx.fillStyle = 'rgba(255,250,235,0.22)';
        ctx.fillRect(x0 + 4, yy + 1, Math.max(0, ww - 8), 3);
        ctx.fillStyle = 'rgba(30,26,22,0.18)';
        ctx.fillRect(x0 + 4, yy + hh - 4, Math.max(0, ww - 8), 3);
      }
      x += bw;
    }
  }
  // moss patches in crevices
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(116,152,74,0.55)' : 'rgba(90,130,60,0.5)';
    const x = r() * w, y = r() * h;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const rad = 4 + r() * 10;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.6;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
}, { repeat: [1, 1] });

tex.gravel = canvasTex(256, 256, (ctx, w, h) => {
  const r = rng(53);
  ctx.fillStyle = '#d8cfb9'; ctx.fillRect(0, 0, w, h);
  const cols = ['#c4b89c', '#e6dfcb', '#b9ad92', '#efe9d8', '#a99d84', '#d0c5ac'];
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = cols[Math.floor(r() * cols.length)];
    const rad = 1.5 + r() * 4;
    ctx.beginPath(); ctx.ellipse(r() * w, r() * h, rad, rad * 0.75, r() * 3, 0, 7); ctx.fill();
  }
}, { repeat: [3, 3] });

tex.sand = canvasTex(256, 256, (ctx, w, h) => {
  const r = rng(59);
  ctx.fillStyle = '#ebe4d2'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(200,190,166,0.6)' : 'rgba(255,252,240,0.7)';
    ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
  }
}, { repeat: [4, 4] });

export function woodTex(base, dark, planks = 6, vertical = false, repeat = [1, 1]) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const r = rng(77 + planks);
    ctx.fillStyle = hex(base); ctx.fillRect(0, 0, w, h);
    if (vertical) { ctx.translate(w / 2, h / 2); ctx.rotate(Math.PI / 2); ctx.translate(-h / 2, -w / 2); }
    const size = vertical ? h : w;
    const span = vertical ? w : h;
    const pw = span / planks;
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,235,200' : '40,22,10'},${0.03 + r() * 0.07})`;
      ctx.fillRect(0, i * pw, w, pw);
      // grain lines
      ctx.strokeStyle = 'rgba(45,25,12,0.22)'; ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        const gy = i * pw + pw * (0.15 + r() * 0.7);
        ctx.beginPath();
        for (let x = 0; x <= size; x += 16) {
          const y = gy + Math.sin(x * 0.04 + r() * 2) * 1.8;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // plank gap
      ctx.fillStyle = hex(dark);
      ctx.globalAlpha = 0.85;
      ctx.fillRect(0, i * pw, size, 1.8);
      ctx.globalAlpha = 1;
    }
  }, { repeat });
}
tex.plankFloor = woodTex(P.floor, 0x6b4526, 7, false, [1, 1]);
tex.plankWall = woodTex(P.wood, 0x3a2418, 8, true, [1, 1]);
tex.plankDark = woodTex(P.woodDark, 0x2a1a12, 6, false, [1, 1]);
tex.plankLight = woodTex(P.woodLight, 0x8a5e36, 6, false, [1, 1]);

tex.tatami = canvasTex(256, 256, (ctx, w, h) => {
  const r = rng(91);
  ctx.fillStyle = '#bdc083'; ctx.fillRect(0, 0, w, h);
  // weave lines
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,250,210,0.18)' : 'rgba(70,78,40,0.16)';
    ctx.fillRect(0, y, w, 2);
  }
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = 'rgba(80,85,40,0.12)';
    ctx.fillRect(r() * w, r() * h, 10 + r() * 40, 2);
  }
  // dark border (each texture = one mat)
  ctx.fillStyle = '#3d4a31';
  const b = 14;
  ctx.fillRect(0, 0, w, b); ctx.fillRect(0, h - b, w, b);
  ctx.fillRect(0, 0, b, h); ctx.fillRect(w - b, 0, b, h);
  ctx.strokeStyle = 'rgba(20,26,16,0.6)'; ctx.lineWidth = 2;
  ctx.strokeRect(b, b, w - b * 2, h - b * 2);
}, { repeat: [1, 1] });

tex.tile = canvasTex(256, 256, (ctx, w, h) => {
  const r = rng(103);
  ctx.fillStyle = '#454b58'; ctx.fillRect(0, 0, w, h);
  const cols = 8, rows = 8;
  const cw = w / cols, rh = h / rows;
  for (let row = 0; row < rows; row++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = row * rh;
      const shade = 0.85 + r() * 0.3;
      ctx.fillStyle = `rgba(${Math.round(92 * shade)},${Math.round(100 * shade)},${Math.round(118 * shade)},1)`;
      ctx.beginPath();
      ctx.moveTo(x + 1, y + rh);
      ctx.lineTo(x + 1, y + rh * 0.45);
      ctx.quadraticCurveTo(x + cw / 2, y - rh * 0.25, x + cw - 1, y + rh * 0.45);
      ctx.lineTo(x + cw - 1, y + rh);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(x + 4, y + rh * 0.5, cw - 8, 3);
      ctx.fillStyle = 'rgba(10,12,18,0.35)';
      ctx.fillRect(x, y + rh - 2, cw, 2);
    }
  }
}, { repeat: [1, 1] });

tex.paper = canvasTex(128, 128, (ctx, w, h) => {
  const r = rng(131);
  ctx.fillStyle = '#f7f0dd'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(210,190,150,0.25)' : 'rgba(255,255,255,0.4)';
    ctx.fillRect(r() * w, r() * h, 4 + r() * 14, 1);
  }
}, { repeat: [1, 1] });

// cross-section face of the cut tart/pool (mapped on plane: x right, y up)
tex.tartSection = canvasTex(1024, 256, (ctx, w, h) => {
  const r = rng(151);
  // jelly water background
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#9fe4f4');
  g.addColorStop(0.22, '#66c9ea');
  g.addColorStop(0.75, '#42a8d4');
  g.addColorStop(1, '#3592bd');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // water top highlight band
  ctx.fillStyle = 'rgba(235,252,255,0.75)'; ctx.fillRect(0, 0, w, 8);
  ctx.fillStyle = 'rgba(180,240,250,0.35)'; ctx.fillRect(0, 8, w, 10);
  // suspended fruit slices
  const fruit = (x, y, rad, type) => {
    ctx.save(); ctx.translate(x, y);
    if (type === 'lime') {
      ctx.fillStyle = '#7fa52d'; ctx.beginPath(); ctx.arc(0, 0, rad, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0f08f'; ctx.beginPath(); ctx.arc(0, 0, rad * 0.84, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(250,255,220,0.95)'; ctx.lineWidth = Math.max(2, rad * 0.13);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rad * 0.8, Math.sin(a) * rad * 0.8); ctx.stroke();
      }
    } else if (type === 'star') {
      ctx.fillStyle = '#f5e488'; ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const rr2 = k % 2 === 0 ? rad : rad * 0.45;
        if (k === 0) ctx.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
        else ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
      }
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#44549e'; ctx.beginPath(); ctx.arc(0, 0, rad, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(160,180,255,0.6)'; ctx.beginPath(); ctx.arc(-rad * 0.3, -rad * 0.3, rad * 0.28, 0, 7); ctx.fill();
    }
    ctx.restore();
  };
  const pts = [[90, 70, 34, 'lime'], [210, 130, 28, 'star'], [300, 62, 30, 'lime'], [410, 118, 20, 'berry'],
    [520, 66, 36, 'lime'], [635, 128, 26, 'star'], [730, 70, 30, 'lime'], [840, 126, 22, 'berry'], [930, 76, 32, 'lime'], [30, 110, 18, 'berry']];
  for (const [x, y, rad, t] of pts) fruit(x * w / 1024, y, rad, t);
  // koi silhouette swimming
  const koi = (x, y, s, col, flip) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, 42, 15, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-62, -15); ctx.lineTo(-56, 0); ctx.lineTo(-62, 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(2, -3, 20, 6, 0, 0, 7); ctx.fill();
    ctx.restore();
  };
  koi(380, 150, 0.9, '#f07a2e', false);
  koi(640, 160, 0.75, '#e8e4dc', true);
  koi(880, 150, 0.8, '#f2d38a', false);
  // depth shading
  const g2 = ctx.createLinearGradient(0, h * 0.62, 0, h * 0.75);
  g2.addColorStop(0, 'rgba(40,120,165,0)'); g2.addColorStop(1, 'rgba(36,105,150,0.55)');
  ctx.fillStyle = g2; ctx.fillRect(0, h * 0.62, w, h * 0.2);
  // tart paste layer (golden base)
  const gy = h * 0.76;
  const g3 = ctx.createLinearGradient(0, gy, 0, h);
  g3.addColorStop(0, '#f3c97c'); g3.addColorStop(0.35, '#dea252'); g3.addColorStop(1, '#b9772f');
  ctx.fillStyle = g3;
  ctx.beginPath(); ctx.moveTo(0, gy + 4);
  for (let x = 0; x <= w; x += 8) ctx.lineTo(x, gy + Math.sin(x * 0.05) * 2.5);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  // crumb speckles in crust
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(255,230,170,0.55)' : 'rgba(140,85,30,0.45)';
    ctx.beginPath(); ctx.arc(r() * w, gy + 6 + r() * (h - gy - 8), 1.5 + r() * 3, 0, 7); ctx.fill();
  }
  // little bubbles in water
  for (let i = 0; i < 46; i++) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
    const bx = r() * w, by = 20 + r() * h * 0.62, br = 2 + r() * 4;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.stroke();
  }
});

// warm interior shoji glass reflection streak texture
tex.glassStreak = canvasTex(128, 256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0.0, 'rgba(255,255,255,0)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.28)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.05)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.75, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});

tex.kanjiVermilion = canvasTex(256, 64, (ctx, w, h) => {
  ctx.fillStyle = '#2a1e18'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = '#f0d48a';
  ctx.font = 'bold 40px "Yu Mincho", "MS Mincho", "SimSun", serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('観 星 画 室', w / 2, h / 2 + 2);
});
