'use strict';
function sky(hero) {
  if (!hero) return;
  if (typeof hero.__castleCleanup === 'function') hero.__castleCleanup();

  // Prefer the connected 360-degree Three.js 3D Voxel Castle Diorama when WebGL is available.
  if (typeof window.mountCastleDiorama === 'function') {
    const cleanup = window.mountCastleDiorama(hero);
    if (cleanup) {
      hero.insertAdjacentHTML('beforeend', '<i aria-hidden="true" class="meteor"></i><i aria-hidden="true" class="glint"></i><i aria-hidden="true" class="glint second"></i>');
      return;
    }
  }

  // Static 2D pixel-castle fallback only when WebGL is unavailable (zero overlay controls).
  const W = 540, H = 124;
  let seed = 28314;
  const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const el = document.createElement('canvas');
  el.className = 'castleFallback';
  el.setAttribute('aria-hidden', 'true');
  el.width = W;
  el.height = H;
  hero.prepend(el);
  const ctx = el.getContext('2d');
  if (!ctx) return;

  const fill = (col, x, y, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (col, x, y, r) => {
    for (let i = -r; i <= r; i++) {
      const m = Math.floor(Math.sqrt(r * r - i * i));
      fill(col, x - m, y + i, m * 2 + 1);
    }
  };
  for (let i = 0; i < 200; i++) {
    const x = rand() * W, y = rand() * 98;
    fill(['#5374b6', '#769ee0', '#fcfab4'][i % 3], x, y);
  }
  disc('#7d6bd2', 332, 31, 14);
  disc('#c8afff', 329, 29, 11);
  for (let j = -23; j <= 23; j++) if (Math.abs(j) > 13 || j < 10) fill('#eddbff', 332 + j, 34 - j * 0.31, 1, 2);

  // Grounded island & castle silhouette
  for (let j = -64; j <= 64; j++) {
    const l = 1 - Math.abs(j / 64), h = Math.floor(l * 24 + 4), t = 83 + Math.floor(l * 4);
    fill('#202d62', 400 + j, t, 1, h);
    fill('#67cea7', 400 + j, t - 2, 1, 3);
    fill('#bef587', 400 + j, t - 3, 1, 2);
  }
  const drawTower = (x, y, w, h) => {
    fill('#101e49', x - w - 1, y - h, w * 2 + 3, h + 1);
    fill('#7998d6', x - w, y - h, w * 2, h);
    fill('#d3e5e9', x - w, y - h, w + 3, h);
    for (let j = 0; j < w * 1.5; j++) {
      const r = Math.ceil((w + 3) * (1 - j / (w * 1.5)));
      fill('#3957ad', x - r, y - h - j, 2 * r, 1);
      fill('#71bcf2', x - r, y - h - j, r, 1);
    }
  };
  drawTower(379, 81, 9, 29);
  drawTower(423, 81, 10, 33);
  drawTower(401, 81, 13, 43);
  fill('#bcd4ee', 389, 68, 24, 16);
  disc('#172950', 401, 77, 5);
  fill('#172950', 396, 77, 11, 8);
  window.__castleScene = { container: hero, isWebGL: false, setAngle() {}, getAngle() { return 0; } };
  hero.insertAdjacentHTML('beforeend', '<i aria-hidden="true" class="meteor"></i><i aria-hidden="true" class="glint"></i><i aria-hidden="true" class="glint second"></i>');
}
