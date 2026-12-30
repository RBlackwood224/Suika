'use strict';
// Circle physics (small position-based steps) + the pixel crumbs.
class World {
  constructor(w, h) { this.w = w; this.h = h; this.b = []; this.p = []; this.onMerge = () => {}; this.t = 0; this.crumbScale = 1; }
  add(l, x, y, grown = true) {
    const R = l === Fruits.STONE ? STONE_R : RADII[l];
    const o = { l, R, r: R, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 0, sx: x, sy: y, sa: 0, out: 0, hit: false, blink: Math.random() * 5, happy: 0, dead: false, born: grown ? 1 : 0 };
    this.b.push(o); return o;
  }
  step(dt) {
    this.t += dt;
    const N = 6, h = dt / N, b = this.b, merges = [];
    for (const o of b) { o.age += dt; if (o.born < 1) { o.born = Math.min(1, o.born + dt / .34); o.r = o.r0 + (o.R - o.r0) * Math.min(1, o.born * 1.4); } o.happy = Math.max(0, o.happy - dt); }
    for (let k = 0; k < N; k++) {
      const con = [];
      for (const o of b) { o.vy += 620 * h; o.pvx = o.vx; o.pvy = o.vy; o.px = o.x; o.py = o.y; o.x += o.vx * h; o.y += o.vy * h; o.a += o.w * h; o.im = 1 / (o.r * o.r); }
      for (let it = 0; it < 2; it++) {
        for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
          const A = b[i], B = b[j], dx = B.x - A.x, dy = B.y - A.y, s = A.r + B.r;
          if (dx > s || dx < -s || dy > s + .3 || dy < -s - .3) continue;
          const d = Math.hypot(dx, dy) || .01;
          if (d < s + .3 && A.l === B.l && A.l !== Fruits.STONE && !A.dead && !B.dead && A.born >= 1 && B.born >= 1) { A.dead = B.dead = true; merges.push([A, B]); }
          if (d >= s) continue;
          const nx = dx / d, ny = dy / d, pen = s - d, l = pen / (A.im + B.im);
          A.x -= nx * l * A.im; A.y -= ny * l * A.im; B.x += nx * l * B.im; B.y += ny * l * B.im;
          A.hit = B.hit = true;
          con.push([A, B, nx, ny, l / h]);
        }
        for (const o of b) {
          if (o.x < o.r) { con.push([null, o, 1, 0, (o.r - o.x) / o.im / h]); o.x = o.r; }
          if (o.x > this.w - o.r) { con.push([null, o, -1, 0, (o.x - this.w + o.r) / o.im / h]); o.x = this.w - o.r; }
          if (o.y > this.h - o.r) { con.push([null, o, 0, -1, (o.y - this.h + o.r) / o.im / h]); o.y = this.h - o.r; o.hit = true; }
        }
      }
      for (const o of b) { o.vx = (o.x - o.px) / h; o.vy = (o.y - o.py) / h; }
      const Z = { vx: 0, vy: 0, pvx: 0, pvy: 0, w: 0, r: 0, im: 0 };
      for (const [a, B, nx, ny, imp] of con) {
        const A = a || Z, wi = A.im + B.im, tx = -ny, ty = nx;
        const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny, pre = (B.pvx - A.pvx) * nx + (B.pvy - A.pvy) * ny;
        const want = pre < -50 ? Math.min(-pre * .14, 60) : 0;
        if (vn > want) { const j = (want - vn) / wi; A.vx -= nx * j * A.im; A.vy -= ny * j * A.im; B.vx += nx * j * B.im; B.vy += ny * j * B.im; }
        // friction makes them roll
        const vt = (B.vx - A.vx) * tx + (B.vy - A.vy) * ty - B.w * B.r - A.w * A.r;
        let j = -vt / (wi * 3); const m = .35 * imp; j = Math.max(-m, Math.min(m, j));
        A.vx -= tx * j * A.im; A.vy -= ty * j * A.im; B.vx += tx * j * B.im; B.vy += ty * j * B.im;
        if (a) A.w -= j * 2 * A.im / A.r; B.w -= j * 2 * B.im / B.r;
      }
      for (const o of b) { o.vx *= .9995; o.w *= .998; o.vx = Math.max(-260, Math.min(260, o.vx)); o.vy = Math.max(-150, Math.min(700, o.vy)); }
    }
    for (const o of b) { // small dead zone so resting fruits never shimmer
      if (Math.abs(o.x - o.sx) > .75) o.sx = o.x; if (Math.abs(o.y - o.sy) > .75) o.sy = o.y; if (Math.abs(o.a - o.sa) > .09) o.sa = o.a;
    }
    for (const [A, B] of merges) this.merge(A, B);
    if (merges.length || b.some(o => o.dead)) this.b = this.b.filter(o => !o.dead);
    this.crumbs(dt);
  }
  merge(A, B) {
    const x = (A.x * B.r + B.x * A.r) / (A.r + B.r), y = (A.y * B.r + B.y * A.r) / (A.r + B.r);
    let n = null;
    if (A.l < 10) {
      n = this.add(A.l + 1, x, y, false); n.r0 = A.r; n.r = A.r; n.vx = (A.vx + B.vx) / 2; n.vy = Math.min(0, (A.vy + B.vy) / 4); n.happy = 1.3; n.hit = true;
      n.a = n.sa = (Math.random() - .5) * .5;
    }
    this.shatter(A, x, y, n); this.shatter(B, x, y, n);
    for (const o of this.b) { // stones next to a merge crumble too
      if (o.l === Fruits.STONE && !o.dead && Math.hypot(o.x - x, o.y - y) < A.r * 2 + o.r + 8) { o.dead = true; this.shatter(o, x, y, null); }
    }
    this.onMerge(A.l, x, y, n);
  }
  // Break a fruit into its own pixels. Some fly into the new fruit, the rest rain down as crumbs.
  shatter(o, cx, cy, into) {
    const s = Fruits.sprite(o.l, o.R, o.sa), n = s.width, d = s.data, total = 3.1 * o.R * o.R, room = MAX_CRUMBS - this.p.length;
    const keep = Math.min(1, room / total * .6, 750 * this.crumbScale / total);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4; if (!d[i + 3] || Math.random() > keep) continue;
      const X = x - s.half, Y = y - s.half, a = Math.atan2(o.y + Y - cy, o.x + X - cx) + (Math.random() - .5) * .9, v = 30 + Math.random() * 130;
      const q = { x: o.x + X, y: o.y + Y, vx: Math.cos(a) * v + o.vx * .2, vy: Math.sin(a) * v - 40, c: `rgb(${d[i]},${d[i+1]},${d[i+2]})`, t: 0, life: .9 + Math.random() * 1.5, s: keep < .5 && Math.random() < .5 ? 2 : 1, into: null };
      if (into && Math.random() < .55) { const r = Math.sqrt(Math.random()) * into.R * .95, b = Math.random() * 6.283; q.into = into; q.tx = Math.cos(b) * r; q.ty = Math.sin(b) * r; q.life = .16 + Math.random() * .3; q.ox = q.x; q.oy = q.y; }
      this.p.push(q);
    }
  }
  crumbs(dt) {
    const p = this.p, b = this.b; let k = 0;
    for (let i = 0; i < p.length; i++) {
      const q = p[i]; q.t += dt; if (q.t > q.life) continue;
      if (q.into) { // swirl out, then snap into place
        const f = q.t / q.life, e = f * f * (3 - 2 * f), sw = Math.sin(f * Math.PI);
        q.x = q.ox + (q.into.x + q.tx - q.ox) * e + q.vx * .13 * sw; q.y = q.oy + (q.into.y + q.ty - q.oy) * e + q.vy * .13 * sw;
      } else {
        q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.x < 0) { q.x = 0; q.vx = Math.abs(q.vx) * .5; } if (q.x > this.w - 1) { q.x = this.w - 1; q.vx = -Math.abs(q.vx) * .5; }
        if (q.y > this.h - 1) { q.y = this.h - 1; q.vy *= -.3; q.vx *= .6; }
        if (q.t > .22) for (const o of b) { const dx = q.x - o.x, dy = q.y - o.y; if (dx * dx + dy * dy < o.r * o.r) { const d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, vn = q.vx * nx + q.vy * ny; q.x = o.x + nx * o.r; q.y = o.y + ny * o.r; if (vn < 0) { q.vx -= 1.35 * vn * nx; q.vy -= 1.35 * vn * ny; } break; } }
      }
      p[k++] = q;
    }
    p.length = k;
  }
  draw(ctx, ox, oy, lookX, lookY, worried) {
    for (const o of this.b) {
      const x = Math.round(ox + o.sx), y = Math.round(oy + o.sy), s = Fruits.sprite(o.l, o.R, o.sa);
      if (o.born < 1) { this.dissolve(ctx, s, x, y, o.born); if (o.born < .75) continue; } else ctx.drawImage(s, x - s.half, y - s.half);
      const bl = (this.t + o.blink) % 4.3 < .13;
      Fruits.face(ctx, o.l, o.R, x, y, o.sa, ox + lookX, oy + lookY, bl, o.happy > 0 ? 1 : worried || o.out > .3 ? 2 : 0);
    }
  }
  drawCrumbs(ctx, ox, oy) {
    for (const q of this.p) { if (!q.into && q.life - q.t < .35 && Math.random() < .5) continue; ctx.fillStyle = q.c; ctx.fillRect(Math.round(ox + q.x), Math.round(oy + q.y), q.s, q.s); }
  }
  dissolve(ctx, s, x, y, f) {
    const W = World, lv = Math.max(0, Math.min(9, f * 10 | 0));
    if (!W.mask) {
      W.tmp = document.createElement('canvas'); W.tmp.width = W.tmp.height = 190; const rnd = Array.from({ length: 190 * 190 }, Math.random);
      W.mask = Array.from({ length: 10 }, (_, l) => { const c = document.createElement('canvas'); c.width = c.height = 190; const g = c.getContext('2d'); for (let i = 0; i < rnd.length; i++) if (rnd[i] < (l + .4) / 10) g.fillRect(i % 190, i / 190 | 0, 1, 1); return c; });
    }
    const g = W.tmp.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(s, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(W.mask[lv], 0, 0);
    ctx.drawImage(W.tmp, 0, 0, s.width, s.height, x - s.half, y - s.half, s.width, s.height);
  }
}
