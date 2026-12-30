'use strict';
// Orchard background, painted once per screen size.
const Scene = (() => {
  let bg, W, H, clouds = [];
  const BY = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function build(w, h) {
    if (bg && w === W && h === H) return; W = w; H = h; bg = document.createElement('canvas'); bg.width = w; bg.height = h;
    const g = bg.getContext('2d'), R = rnd(77), px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
    const sky = ['#59b7c4','#79c8c9','#a3d9cb','#cfe7c8','#f6eec0','#ffdf9f'], hz = Math.round(h * .66);
    for (let y = 0; y < hz; y++) for (let x = 0; x < w; x += 2) { const t = y / hz * 5 + BY[(y >> 1 & 3) * 4 + (x >> 1 & 3)] / 16 - .5; px(x, y, sky[Math.max(0, Math.min(5, Math.round(t)))], 2); }
    const ball = (cx, cy, r, cols) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = Math.hypot(x, y) / r; if (q > 1 - .08 * R()) continue; const l = (-x * .5 - y * .7) / r + .5 + (R() - .5) * .35; px(cx + x, cy + y, cols[Math.max(0, Math.min(cols.length - 1, l * cols.length | 0))]); } };
    ball(w * .8, h * .3, 24, ['#fff3b0','#fff7cf','#fffbe6']);
    const hill = (y0, a, f, p, cs) => { for (let x = 0; x < w; x++) { const y = Math.round(y0 + Math.sin(x * f + p) * a + Math.sin(x * f * 2.3 + p) * a * .4); px(x, y, cs[0], 1, 3); px(x, y + 3, cs[1], 1, h - y); } };
    hill(hz - 30, 12, .012, 1, ['#8fc7a6','#7ab997']); hill(hz - 10, 10, .017, 3, ['#86c46c','#6cb05a']);
    const tree = (x, y, r, fr) => { px(x - 2, y - 4, '#5b3a2c', 5, 16); px(x - 2, y - 4, '#7b5138', 2, 16); ball(x, y - r, r, ['#246247','#2f7d4c','#46994f','#72b957']); ball(x - r * .7, y - r * .55, Math.round(r * .65), ['#246247','#2f7d4c','#46994f']); ball(x + r * .75, y - r * .5, Math.round(r * .6), ['#1e553f','#2f7d4c','#3d8f4e']);
      for (let i = 0; i < 9; i++) { const a = R() * 6.28, q = R() * r * .95; px(x + Math.cos(a) * q, y - r + Math.sin(a) * q * .8, fr, 3, 3); px(x + Math.cos(a) * q, y - r + Math.sin(a) * q * .8, '#fff2c8'); } };
    const fr = ['#e2383c','#f79b3c','#f8d33a','#9050bd']; for (let i = 0, x = 18; x < w + 20; i++, x += 62 + R() * 26) tree(x, hz + 6 + R() * 10, 17 + R() * 8 | 0, fr[i % 4]);
    const gy = hz + 18; for (let y = gy; y < h; y++) for (let x = 0; x < w; x += 2) { const t = (y - gy) / (h - gy) * 2.4 + BY[(y >> 1 & 3) * 4 + (x >> 1 & 3)] / 16 - .5; px(x, y, ['#8fce5e','#74ba50','#5aa448'][Math.max(0, Math.min(2, Math.round(t)))], 2); }
    for (let x = 6; x < w; x += 22) { px(x, gy - 9, '#4c3028', 5, 17); px(x, gy - 9, '#c08a5a', 4, 16); px(x, gy - 9, '#e0b27c', 1, 16); }
    for (const y of [gy - 5, gy + 2]) { px(0, y, '#d09c68', w, 2); px(0, y + 2, '#8a5a3c', w, 1); }
    for (let i = 0; i < w * h / 900; i++) { const x = R() * w, y = gy + 12 + R() * (h - gy); if (i % 4) { px(x, y, '#3f8a3e', 1, 3); px(x + 2, y + 1, '#3f8a3e', 1, 2); px(x + 1, y, '#a9dd72', 1, 2); } else { const c = ['#fff','#ffd1dc','#fff1a0'][i % 3]; px(x - 1, y, c, 3); px(x, y - 1, c, 1, 3); px(x, y, '#f0a030'); } }
    clouds = Array.from({ length: 4 }, (_, i) => { const c = document.createElement('canvas'); c.width = 70; c.height = 26; const q = c.getContext('2d'); for (const [x, y, r] of [[16,17,8],[29,12,11],[44,14,10],[56,18,7]]) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (j * j + k * k <= r * r && y + j < 23) { q.fillStyle = y + j > 18 ? '#dcefe9' : '#fffdf4'; q.fillRect(x + k, y + j, 1, 1); } return { c, x: R() * w, y: h * (.05 + .1 * i), v: 2 + i }; });
  }
  function draw(ctx, t) {
    ctx.drawImage(bg, 0, 0);
    for (const c of clouds) ctx.drawImage(c.c, Math.round((c.x + t * c.v) % (W + 80) - 75), Math.round(c.y));
  }
  function box(ctx, x, y, w, h, fill, hi, edge = '#3a2440') { // chunky rounded pixel box
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const rr = (i, c) => { ctx.fillStyle = c; ctx.fillRect(x + i + 3, y + i, w - 2*i - 6, h - 2*i); ctx.fillRect(x + i, y + i + 3, w - 2*i, h - 2*i - 6); ctx.fillRect(x + i + 1, y + i + 1, w - 2*i - 2, h - 2*i - 2); };
    rr(0, edge); rr(2, fill); if (hi) { ctx.fillStyle = hi; ctx.fillRect(x + 5, y + 2, w - 10, 2); ctx.fillRect(x + 3, y + 3, 2, 2); }
  }
  function jarBack(ctx, x, y) {
    const w = JAR_W, h = JAR_H; ctx.fillStyle = '#3a2440'; ctx.fillRect(x - 7, y - 4, w + 14, h + 6); ctx.fillRect(x - 5, y + h, w + 10, 7);
    ctx.fillStyle = '#b9e0e4'; ctx.fillRect(x - 5, y - 2, w + 10, h + 4); ctx.fillRect(x - 3, y + h, w + 6, 5);
    ctx.fillStyle = '#fff2da'; ctx.fillRect(x, y - 4, w, h + 4);
    for (let j = 0; j < h; j += 4) for (let i = (j >> 2 & 1) * 4; i < w; i += 8) { ctx.fillStyle = j < h * .5 ? '#fde9c8' : '#fbdfb6'; ctx.fillRect(x + i, y + j, 2, 2); }
    ctx.fillStyle = '#8fc4cf'; ctx.fillRect(x - 1, y - 2, 1, h + 2); ctx.fillRect(x + w, y - 2, 1, h + 2); ctx.fillRect(x, y + h, w, 1);
  }
  function jarFront(ctx, x, y) {
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 4, y + 8, 2, 70); ctx.fillRect(x - 4, y + 84, 2, 10); ctx.fillRect(x + JAR_W + 2, y + 150, 2, 50);
    ctx.fillStyle = '#3a2440'; for (const s of [x - 9, x + JAR_W]) { ctx.fillRect(s, y - 6, 9, 9); ctx.fillStyle = '#e0f5f5'; ctx.fillRect(s + 2, y - 4, 5, 5); ctx.fillStyle = '#3a2440'; }
  }
  return { build, draw, box, jarBack, jarFront };
})();
