import { VIEWPOINTS, setViewpoint, getCurrentViewpoint } from './viewpoints.js';

export function initUI() {
  const root = document.getElementById('ui-root');
  const wrap = document.createElement('div');
  wrap.className = 'vp-wrap';
  const toggle = document.createElement('button');
  toggle.className = 'vp-toggle';
  toggle.type = 'button';
  const star = document.createElement('span'); star.className = 'star'; star.textContent = '✦';
  const label = document.createElement('span'); label.className = 'vp-label'; label.textContent = '全景';
  const chev = document.createElement('span'); chev.className = 'chev'; chev.textContent = '▲';
  toggle.append(star, label, chev);

  const panel = document.createElement('div');
  panel.className = 'vp-panel';

  const items = new Map();
  VIEWPOINTS.forEach((v, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'vp-item';
    b.dataset.id = v.id;
    const idx = document.createElement('span'); idx.className = 'idx'; idx.textContent = String(i + 1);
    const nm = document.createElement('span'); nm.textContent = v.name;
    b.append(idx, nm);
    b.addEventListener('click', () => {
      setViewpoint(v.id);
      wrap.classList.remove('open');
    });
    panel.appendChild(b);
    items.set(v.id, b);
  });
  const hint = document.createElement('div');
  hint.className = 'vp-hint';
  hint.textContent = '拖曳旋轉 · 滾輪縮放 · 右鍵平移 · [ ] 切換觀景點';
  panel.appendChild(hint);

  wrap.append(panel, toggle);
  root.appendChild(wrap);

  toggle.addEventListener('click', () => wrap.classList.toggle('open'));
  window.addEventListener('keydown', (e) => {
    if (document.body.classList.contains('exporting')) return;
    if (e.key === 'Escape') { wrap.classList.remove('open'); return; }
    if (e.key === '[' || e.key === ']') {
      const cur = getCurrentViewpoint();
      const i = cur ? VIEWPOINTS.findIndex((v) => v.id === cur.id) : 0;
      const ni = (i + (e.key === ']' ? 1 : -1) + VIEWPOINTS.length) % VIEWPOINTS.length;
      setViewpoint(VIEWPOINTS[ni].id);
    }
  });

  const setActive = (v) => {
    label.textContent = v.name;
    items.forEach((el, id) => el.classList.toggle('active', id === v.id));
  };
  setActive(getCurrentViewpoint());
  return { setActive, close: () => wrap.classList.remove('open') };
}
