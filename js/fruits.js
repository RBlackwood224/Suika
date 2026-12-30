'use strict';
// Every fruit is painted pixel by pixel from maths, so it stays crisp at any size and any angle,
// while the light always comes from the top left.
const Fruits = (() => {
  const FRAMES = 48, BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const hex = s => [parseInt(s.slice(1,3),16), parseInt(s.slice(3,5),16), parseInt(s.slice(5,7),16)];
  const pal = (...a) => a.map(hex); // outline, dark, mid, light, bright
  const P = [
    pal('#27306b','#3f55b5','#5d7fe0','#86a9f5','#b9d2ff'), // blueberry
    pal('#7a1236','#c2224f','#ec3f69','#ff7391','#ffb3c1'), // raspberry
    pal('#2f5a1c','#5a9a28','#86c93b','#b3e35c','#dcf79a'), // lime
    pal('#3d1a57','#6b3192','#9050bd','#b77ddd','#dcb4f2'), // plum
    pal('#8a3a12','#dd7424','#f79b3c','#ffbf66','#ffe0a0'), // apricot
    pal('#6e1018','#b81e2a','#e2383c','#f7645a','#ffa58f'), // apple
    pal('#8a6410','#dba71e','#f8d33a','#ffe871','#fff7bb'), // lemon
    pal('#74104f','#c02580','#e8489f','#fb7dbd','#ffb9db'), // dragon fruit
    pal('#3b2115','#6b4126','#8d5a35','#ad7a4c','#cfa474'), // coconut
    pal('#123f2a','#24783f','#3fa24f','#6cc566','#a5e48a'), // watermelon
    pal('#5a4666','#c9bcd6','#ece4ee','#fffaf2','#ffffff'), // sheep
    pal('#33333f','#64646f','#868692','#a9a9b5','#d0d0da'), // stone
  ];
  const GREEN = pal('#1f4d22','#38853a','#5fb54a'), DARKSTRIPE = pal('#0c2c22','#15512f','#1c6638','#2f8247','#58a75d'),
    FACE = pal('#3c2838','#5a3e52','#6e4e63','#80607a','#80607a'), BROWN = hex('#6b4226');
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const STONE = 11;

  function edge(l, th) { // outline of the shape, 1 = physics radius
    if (l === 1) return 0.965 + 0.045 * Math.cos(th * 11);
    if (l === 6) return 0.97 + 0.13 * Math.pow(Math.abs(Math.sin(th)), 26);
    if (l === 5) return 1 - 0.09 * Math.exp(-Math.pow((th + Math.PI / 2) / 0.28, 2));
    if (l === 7) return 0.95 + 0.17 * Math.pow(Math.abs(Math.cos(th * 4.5 + .8)), 14);
    if (l === 10) return 0.93 + 0.085 * Math.abs(Math.sin(th * 7));
    if (l === STONE) return 0.95 + 0.06 * Math.sin(th * 3 + 1) + 0.03 * Math.sin(th * 7);
    return 1;
  }
  // green bits and stems, may stick out of the body
  function extra(l, u, v, px) {
    const leaf = (cx, cy, a, L, W) => { const c = Math.cos(a), s = Math.sin(a), x = (u-cx)*c+(v-cy)*s, y = -(u-cx)*s+(v-cy)*c;
      if (x < 0 || x > L) return null; const w = W * Math.sin(Math.PI * Math.pow(x / L, .8)); if (Math.abs(y) > w) return null;
      return Math.abs(y) > w - px ? GREEN[0] : y < 0 ? GREEN[2] : GREEN[1]; };
    if (l === 1) { for (let i = -2; i <= 2; i++) { const r = leaf(0, -.92, Math.PI/2 + i*.75, .52, .13); if (r) return r; } }
    if (l === 4) return leaf(.02, -.95, -.35, .6, .17);
    if (l === 5) { if (Math.abs(u - (v + .8) * -.15) < Math.max(.05, px*.8) && v > -1.24 && v < -.78) return BROWN; return leaf(.04, -.98, -.45, .56, .16); }
    if (l === 3 && Math.abs(u) < Math.max(.05, px*.8) && v > -1.16 && v < -.86) return BROWN;
    if (l === 9 && Math.abs(u - Math.sin(v * 9) * .03) < .035 && v > -1.13 && v < -.9) return GREEN[1];
    if (l === 10) for (const s of [-1, 1]) { const x = u * s - .5, y = v + .02, a = .35, xx = x*Math.cos(a)+y*Math.sin(a), yy = -x*Math.sin(a)+y*Math.cos(a);
      const q = (xx*xx)/.036 + (yy*yy)/.0095; if (q < 1) return q > .62 ? FACE[0] : hex('#e79aa8'); }
    return null;
  }
  function paint(l, r, ang) {
    const h = Math.ceil(r * 1.32) + 1, n = 2 * h + 1, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, cs = Math.cos(ang), sn = Math.sin(ang), px = 1 / r, pa = P[l];
    for (let y = -h; y <= h; y++) for (let x = -h; x <= h; x++) {
      const X = x / r, Y = y / r, u = X * cs + Y * sn, v = -X * sn + Y * cs, q = Math.hypot(X, Y);
      if (q > 1.32) continue;
      let col = extra(l, u, v, px);
      if (!col) {
        const e = edge(l, Math.atan2(v, u)); if (q > e) continue;
        if (q > e - Math.max(px * 1.25, .035)) col = pa[0];
        else {
          let p = pa, z = Math.sqrt(Math.max(0, 1 - q * q)), li = .30 + .52 * (-X * .5 - Y * .62) + .42 * z; // light 0..1
          if (l === 0) { const a = Math.atan2(v + .5, u), k = Math.hypot(u, v + .5); if (k < .26 + .1 * Math.cos(a * 5)) li -= .38; }
          if (l === 1) { const s = .36, row = Math.round(v / (s * .82)), cu = (Math.round(u / s - (row & 1) * .5) + (row & 1) * .5) * s, k = Math.hypot(u - cu, v - row * s * .82) / s; li += k < .28 ? .16 : k > .47 ? -.3 : 0; }
          if (l === 2 || l === 6) { if (hash(Math.round(u * r / 2.2), Math.round(v * r / 2.2)) > .93) li -= .16; }
          if (l === 3 || l === 4) { const k = u - .52 * Math.sqrt(Math.max(0, 1 - v * v)) ; if (Math.abs(k) < Math.max(.035, px * .6)) li -= .24; }
          if (l === 3) li += .1 * Math.max(0, -v);
          if (l === 4 && u < -.25 + .15 * v) { const m = Math.min(1, (-.2 - u) * 1.3); if (BAYER[(y & 3) * 4 + (x & 3)] / 16 < m) p = [pa[0], hex('#c9481f'), hex('#ea6a35'), hex('#fb8f55'), pa[4]]; }
          if (l === 5) { if (Math.hypot(u, (v + .86) * 1.7) < .24) li -= .3; if (hash(Math.round(u * r / 2), Math.round(v * r / 2)) > .95) li += .2; }
          if (l === 7) { const s = .5, row = Math.round((v) / (s * .8)), cu = (Math.round(u / s - (row & 1) * .5) + (row & 1) * .5) * s, a = (u - cu) / s, b = (v - row * s * .8) / s;
            if (b < .1 && Math.abs(a) < .09 + (b + .4) * .22 && b > -.4) p = [GREEN[0], GREEN[1], GREEN[2], hex('#97d65c'), hex('#c8f08e')]; else if (Math.abs(b - .12 + Math.abs(a) * .5) < .05) li -= .16; }
          if (l === 8) { li += (hash(Math.round((u + Math.sin(v * 5) * .05) * r / 1.6), Math.round(v * r / 9)) - .5) * .36; }
          if (l === 9) { const w = Math.abs(v) < 1 ? u / Math.sqrt(1.02 - v * v) : 0, k = Math.asin(Math.max(-1, Math.min(1, w))) * 2.55 + .22 * Math.sin(v * 13) + .09 * Math.sin(v * 31); if (Math.abs(k - Math.round(k)) < .2) p = DARKSTRIPE; }
          if (l === 10) {
            const f = (u * u) / .2 + ((v - .12) * (v - .12)) / .17;
            if (f < 1) { p = FACE; li = f > .82 ? .1 : li * .7; }
            else { const s = .3, row = Math.round(v / (s * .8)), cu = (Math.round(u / s - (row & 1) * .5) + (row & 1) * .5) * s, a = u - cu, b = v - row * s * .8, k = Math.hypot(a, b) / s; if (k > .44 && k < .56 && a * .4 + b > .02) li -= .34; li += .16; }
          }
          if (l === STONE && hash(Math.round(u * r / 2), Math.round(v * r / 2)) > .85) li -= .15;
          const t = Math.max(0, Math.min(3.999, li * 4 + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .47) * .55));
          col = p[1 + (t | 0)] || p[4];
          // glossy spot, always top left
          if (l !== 10 && l !== 8 && l !== STONE && l !== 1) { const a = X + .42, b = Y + .47, k = (a * .75 - b * .66), m = (a * .66 + b * .75); if (k * k / .034 + m * m / .009 < 1) col = [255, 255, 255]; }
        }
      }
      const i = ((y + h) * n + x + h) * 4; d[i] = col[0]; d[i+1] = col[1]; d[i+2] = col[2]; d[i+3] = 255;
    }
    g.putImageData(im, 0, 0); c.half = h; c.data = d; return c;
  }
  const cache = new Map();
  function sprite(l, r, ang = 0) {
    let f = Math.round(ang / (2 * Math.PI) * FRAMES) % FRAMES; if (f < 0) f += FRAMES;
    const k = l * 1e5 + r * 100 + f; let s = cache.get(k);
    if (!s) cache.set(k, s = paint(l, r, f / FRAMES * 2 * Math.PI));
    return s;
  }
  // Faces are drawn live, so eyes can follow the next fruit. mood: 0 calm, 1 happy, 2 worried
  function face(ctx, l, r, x, y, ang, lookX, lookY, blink, mood) {
    if (l === STONE || r < 7) return;
    const c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [Math.round(x + (u * c - v * s) * r), Math.round(y + (u * s + v * c) * r)];
    const dark = l === 10 ? '#1d1020' : P[l].dark || (P[l].dark = '#2a1522'), sep = l === 10 ? .2 : .32, ey = l === 10 ? .04 : .08;
    const R = r < 14 ? 0 : Math.max(2, Math.round(r * .115)), dl = Math.hypot(lookX - x, lookY - y) || 1;
    for (const sd of [-1, 1]) {
      const [a, b] = at(sd * sep, ey);
      if (!R) { ctx.fillStyle = dark; ctx.fillRect(a - (r > 9), b - (blink ? 0 : 1), r > 9 ? 2 : 1, blink ? 1 : 2); continue; }
      if (blink) { ctx.fillStyle = dark; ctx.fillRect(a - R, b, 2 * R + 1, Math.max(1, R >> 1)); continue; }
      ctx.fillStyle = dark; disc(ctx, a, b, R + 1); ctx.fillStyle = '#fff'; disc(ctx, a, b, R);
      const p = Math.max(1, Math.round(R * .5)), m = R - p + .4;
      const ax = Math.round(a + (lookX - x) / dl * m), by = Math.round(b + (lookY - y) / dl * m);
      ctx.fillStyle = dark; disc(ctx, ax, by, p); if (R > 3) { ctx.fillStyle = '#fff'; ctx.fillRect(ax - 1, by - p + 1, 1, 1); }
    }
    ctx.fillStyle = l === 10 ? '#f7b9c4' : dark;
    if (r < 10) return;
    const w = l === 10 ? .1 : .15, my = l === 10 ? .24 : .34, st = Math.max(4, Math.round(r * w * 2.6)), th = r > 30 ? 2 : 1;
    for (let i = 0; i <= st; i++) { const t = i / st * 2 - 1, dip = (1 - t * t) * (mood === 2 ? -.09 : .09), [a, b] = at(t * w, my + dip); ctx.fillRect(a, b, th, th); }
    if (mood === 1 && r > 14) { for (let j = 0; j < 4; j++) for (let i = 0; i <= st; i++) { const t = i / st * 2 - 1, [a, b] = at(t * w, my + (1 - t * t) * .16 * j / 3); ctx.fillRect(a, b, th, th); } }
  }
  function disc(ctx, x, y, r) { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r + r * .6 - j * j)); ctx.fillRect(x - w, y + j, 2 * w + 1, 1); } }

  // Small walking sheep, facing right
  function sheep(frame, blink) {
    const k = 's' + frame + blink; if (cache.has(k)) return cache.get(k);
    const W = 30, H = 22, a = Array.from({ length: H }, () => Array(W).fill(null)), set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) a[y][x] = c; };
    const el = (cx, cy, rx, ry, c) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x-cx)/rx)**2 + ((y-cy)/ry)**2 <= 1) set(x, y, typeof c === 'function' ? c(x, y) : c); };
    const o = frame === 1 ? 1 : frame === 3 ? -1 : 0;
    for (const [x, m] of [[7, o], [11, -o], [16, o], [19, -o]]) for (let y = 14; y < 20 - (m > 0 ? 1 : 0); y++) { set(x + (y > 16 ? m : 0), y, '#5a3e52'); set(x + 1 + (y > 16 ? m : 0), y, '#5a3e52'); }
    const wool = (x, y) => y > 13 ? '#cdbfd8' : y > 11 || (x * 7 + y * 5) % 17 === 0 ? '#ebe2ee' : '#fffaf2';
    for (const [x, y, r] of [[6,10,4.4],[10,7,4.6],[15,7,4.6],[18,10,4.5],[12,11,5.2]]) el(x, y, r, r, wool);
    el(23.5, 9, 3.4, 3.9, '#6e4e63'); el(21, 5.6, 2.9, 2.2, '#fffaf2'); el(20, 9, 2, 1.2, '#e79aa8');
    if (blink) { set(24, 8, '#1d1020'); set(25, 8, '#1d1020'); } else { set(24, 7, '#fff'); set(25, 7, '#1d1020'); set(24, 8, '#fff'); set(25, 8, '#1d1020'); }
    set(26, 11, '#e79aa8'); set(25, 11, '#e79aa8');
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = a[y][x] || ((a[y][x-1] || a[y][x+1] || (a[y-1]||[])[x] || (a[y+1]||[])[x]) ? '#3a2440' : null);
      if (t) { g.fillStyle = t; g.fillRect(x, y, 1, 1); }
    }
    cache.set(k, c); return c;
  }
  return { sprite, face, sheep, STONE };
})();
