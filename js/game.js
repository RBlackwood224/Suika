'use strict';
(() => {
  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  let W = 640, H = 360, S = 1, mode = 'side', sizeKey = '', time = 0, focus = 0, btns = [], lastPointer = 'mouse';
  let screen = lang ? 'menu' : 'lang', players = [], paused = false, clock = 0, result = null, resultT = 0, slots = [null, null], demo = null, solo = true, lastKid = store.get('kid', true), lastTick = 0, hurry = false;
  const touchy = matchMedia('(pointer: coarse)').matches, COL = ['#ec3f69', '#2f8fd0'];

  // ---------- screen size: whole pixels when there is room, always fits TV / tablet / phone ----------
  function resize() {
    const dpr = window.devicePixelRatio || 1, dw = innerWidth * dpr, dh = innerHeight * dpr, inGame = screen === 'play' || screen === 'over';
    const key = [dw, dh, inGame, players.length].join(); if (key === sizeKey) return; sizeKey = key;
    const fit = (w, h) => Math.min(dw / w, dh / h);
    let s; if (!inGame) s = fit(236, 352);
    else { const a = solo ? fit(400, 356) : fit(584, 356), b = solo ? fit(222, 372) : fit(440, 372); mode = a >= b ? 'side' : 'top'; s = Math.max(a, b); }
    if (s >= 3 && Math.floor(s) > s * .9) s = Math.floor(s);
    S = Math.max(.5, s); W = Math.ceil(dw / S); H = Math.ceil(dh / S); cv.width = W; cv.height = H; cv.style.width = W * S / dpr + 'px'; cv.style.height = H * S / dpr + 'px'; S /= dpr;
    ctx.imageSmoothingEnabled = false; Scene.build(W, H); players.forEach((p, i) => p.place(i));
    if (!inGame) { const old = demo; demo = new World(W, H - 4); demo.crumbScale = .6; demo.next = 0; if (old) for (const o of old.b) if (o.x < W) { o.y += demo.h - old.h; demo.b.push(o); } }
  }

  // ---------- one player and one jar ----------
  class Player {
    constructor(i, dev, kid, seed) {
      this.i = i; this.dev = dev; this.kid = kid; this.seed = seed; this.wins = 0; this.score = 0; this.shown = 0; this.combo = 0; this.comboT = 0; this.cool = .3; this.tx = this.x = JAR_W / 2; this.dir = 1; this.walk = 0; this.fx = []; this.dead = false; this.stones = 0; this.top = 0; this.baaT = 0; this.vx = 0; this.party = 0; this.made = false;
      this.world = new World(JAR_W, JAR_H); this.world.crumbScale = solo ? 1 : .7; this.world.onMerge = (l, x, y, n) => this.merged(l, x, y, n);
      this.cur = this.draw(); this.nxt = this.draw(); this.place(i);
    }
    rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
    draw() { const w = this.kid ? DROP_WEIGHTS_KID : DROP_WEIGHTS; let r = this.rand() * w.reduce((a, b) => a + b); for (let i = 0; i < 5; i++) if ((r -= w[i]) < 0) return i; return 0; }
    place(i) {
      const n = solo ? 1 : 2, pw = W / n, x = pw * i; this.panel = [x, pw]; const cx = x + pw / 2;
      if (mode === 'side') { this.jy = Math.round((H - 356) / 2 + 88); this.jx = Math.round(solo ? cx - 100 : i ? x + (pw - 292) / 2 + 16 : cx - (292 / 2) + 76); this.sx = solo ? this.jx - 50 : i ? this.jx + 247 : this.jx - 47; this.nx = solo ? this.jx + 250 : this.sx; }
      else { this.jy = Math.round((H - 372) / 2 + 104); this.jx = Math.round(cx - 100); }
    }
    aim(vx) { this.tx = Math.max(0, Math.min(JAR_W, vx - this.jx)); }
    drop() {
      if (this.cool > 0 || (solo && this.party > 2) || this.dead || paused || screen !== 'play') return;
      const r = RADII[this.cur], o = this.world.add(this.cur, Math.max(r, Math.min(JAR_W - r, this.x)), -38 + r); o.vy = 60; o.a = o.sa = 0; o.w = (Math.random() - .5) * .6;
      this.cur = this.nxt; this.nxt = this.draw(); this.cool = DROP_DELAY; Sound.drop();
    }
    say(t, x, y, c = '#fff', s = 2) { this.fx.push({ t, x, y, c, s, a: 0 }); }
    merged(l, x, y, n) {
      this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 1.1;
      const pts = l === 10 ? 200 : (l + 1) * (l + 2) / 2 * (this.combo > 2 ? 2 : 1); this.score += pts;
      this.say('+' + pts, x, y - 6, l > 5 ? '#ffe871' : '#fff', l > 3 ? 2 : 1);
      if (this.combo > 2) { this.fx = this.fx.filter(f => !f.combo); this.say(T('combo') + ' ' + this.combo + '!', JAR_W / 2, 40, '#ffe871', 2); this.fx[this.fx.length - 1].combo = true; }
      Sound.merge(l, this.combo); Input.rumble(this.last || this.dev, Math.min(1, .15 + l * .09), 90 + l * 25);
      if (l >= 9) { Sound.baa(l === 10 ? .75 : 1); this.baaT = 1; this.say(T('saved'), JAR_W / 2, 70, '#fff', 3); }
      if (l === 9 && !this.made) { this.made = true; this.party = 5; Sound.party(); Input.rumble(this.last || this.dev, 1, 700); }
      if (!solo && this.combo === STONE_COMBO) { const o = players[1 - this.i]; if (!o.kid && !o.dead) o.stones++; }
    }
    update(dt, dv) {
      const w = this.world;
      if (this.dead) { // the jar crumbles from top to bottom
        this.deadT += dt; if (w.b.length && this.deadT > .09) { this.deadT = 0; const o = w.b.reduce((a, b) => a.y < b.y ? a : b); w.b = w.b.filter(q => q !== o); w.shatter(o, o.x, o.y + o.r, null); Sound.crumble(); } w.crumbs(dt);
      } else {
        if (dv) { if (dv.x) { this.vx = Math.min(1, this.vx + dt * 5); this.tx = Math.max(0, Math.min(JAR_W, this.x + dv.x * (70 + 150 * this.vx) * dt)); this.x = this.tx; } else this.vx = 0; }
        const r = RADII[this.cur], t = Math.max(r, Math.min(JAR_W - r, this.tx)), d = t - this.x, m = Math.max(-900 * dt, Math.min(900 * dt, d)); this.x += m;
        if (Math.abs(m) > .2) { this.dir = Math.sign(m); this.walk += Math.abs(m) * .16; }
        if (dv && dv.drop) this.drop();
        this.cool = Math.max(0, this.cool - dt); this.comboT -= dt;
        if (this.stones && this.comboT <= 0) { this.stones--; w.add(Fruits.STONE, 20 + Math.random() * (JAR_W - 40), -30); this.say(T('stone'), JAR_W / 2, 30, '#d0d0da', 2); Sound.stone(); }
        w.step(dt); if (this.party > 0) this.confetti(dt);
        this.top = JAR_H; let bust = false;
        for (const o of w.b) { if (!o.hit || o.age < .6) continue; const y = o.y - o.r; if (y < this.top) this.top = y; if (y < -2) { if (this.party <= 0) o.out += dt; if (o.out > OVERFLOW_SECONDS) bust = true; } else o.out = 0; }
        if (bust) this.kid ? this.rescue() : this.lose();
      }
      this.baaT = Math.max(0, this.baaT - dt); this.shown += (this.score - this.shown) * Math.min(1, dt * 9); if (this.score - this.shown < .6) this.shown = this.score;
      for (const f of this.fx) f.a += dt; this.fx = this.fx.filter(f => f.a < 1.1);
    }
    confetti(dt) { // first giant sheep of the game
      this.party = Math.max(0, this.party - dt); this.baaT = Math.max(this.baaT, .1); if (this.party < 1.5) return;
      const p = this.world.p, c = ['#ec3f69', '#ffbf66', '#ffe871', '#86c93b', '#5d7fe0', '#b77ddd', '#ffffff'];
      for (let i = 0; i < 5 && p.length < MAX_CRUMBS; i++) p.push({ x: Math.random() * JAR_W, y: -80 - Math.random() * 20, vx: (Math.random() - .5) * 90, vy: Math.random() * 40, c: c[Math.random() * c.length | 0], t: 0, life: 1.6 + Math.random() * 1.6, s: 2 + (Math.random() < .4), into: null });
    }
    rescue() { // Little mode: the sheep makes room
      const w = this.world, go = w.b.filter(o => o.l <= 2 || o.y - o.r < 24); w.b = w.b.filter(o => !go.includes(o)); for (const o of go) w.shatter(o, o.x, o.y, null);
      Sound.baa(1.15); Sound.crumble(); this.baaT = 1.2; this.say(T('saved'), JAR_W / 2, 50, '#fff', 3); Input.rumble(this.last || this.dev, .8, 300);
    }
    lose() { this.dead = true; this.deadT = 0; Input.rumble(this.last || this.dev, 1, 400); finish(); }
    render() {
      const { jx, jy, world: w } = this, danger = this.top < 26 && !this.dead, r = RADII[this.cur];
      Scene.jarBack(ctx, jx, jy);
      const hx = jx + Math.round(Math.max(r, Math.min(JAR_W - r, this.x))), hang = jy - 38;
      if (!this.dead && this.cool <= 0) { ctx.fillStyle = 'rgba(122,72,100,.4)'; for (let y = jy + 4; y < jy + JAR_H; y += 7) ctx.fillRect(hx - 1, y, 2, 3); }
      if (danger && time % .5 < .3) { ctx.fillStyle = '#e2383c'; for (let x = 0; x < JAR_W; x += 10) ctx.fillRect(jx + x, jy, 6, 2); }
      w.draw(ctx, jx, jy, hx - jx, -30, danger); 
      Scene.jarFront(ctx, jx, jy);
      // branch and sheep
      ctx.fillStyle = '#3a2440'; ctx.fillRect(jx - 8, jy - 50, JAR_W + 16, 7); ctx.fillStyle = '#8a5a3c'; ctx.fillRect(jx - 6, jy - 48, JAR_W + 12, 3); ctx.fillStyle = '#c08a5a'; ctx.fillRect(jx - 6, jy - 48, JAR_W + 12, 1);
      if (!this.dead) {
        const k = this.cool > .15 ? 0 : 1; if (k) { ctx.fillStyle = '#3a2440'; ctx.fillRect(hx, jy - 44, 1, 8); const s = Fruits.sprite(this.cur, r); ctx.drawImage(s, hx - s.half, hang + r - s.half); Fruits.face(ctx, this.cur, r, hx, hang + r, 0, hx, jy + 200, time % 3.7 < .12, 0); }
      }
      const sh = Fruits.sheep(this.walk & 3, time % 4 < .15 || this.dead), hop = this.baaT > 0 ? Math.round(Math.abs(Math.sin(this.baaT * 12)) * 5) : 0;
      ctx.save(); ctx.translate(hx, jy - 70 - hop); ctx.scale(this.dir, 1); ctx.drawImage(sh, -14, 0); ctx.restore();
      w.drawCrumbs(ctx, jx, jy);
      // the chain, smallest to biggest
      const cy = jy + JAR_H + 17; for (let i = 0; i < 11; i++) { const s = Fruits.sprite(i, 7); ctx.drawImage(s, jx + 5 + i * 19 - s.half, cy - s.half); }
      for (const f of this.fx) Font.draw(ctx, f.t, jx + Math.max(20, Math.min(JAR_W - 20, f.x)), jy + f.y - f.a * 22, { scale: f.s, color: f.c, align: .5, max: JAR_W });
      if (this.party > 0) { const y = jy + 44 + Math.round(Math.sin(time * 6) * 3); Scene.box(ctx, jx + 4, y - 14, JAR_W - 8, 44, '#ec3f69', '#ffffff77'); Font.draw(ctx, T('done'), jx + JAR_W / 2, y + 2, { scale: 3, align: .5, color: time % .4 < .2 ? '#ffe871' : '#fff', max: JAR_W - 20 }); }
      this.hud();
    }
    bubble(x, y) { Scene.box(ctx, x - 26, y - 26, 52, 52, '#fff2da', '#fff'); const r = RADII[this.nxt], s = Fruits.sprite(this.nxt, r); ctx.drawImage(s, x - s.half, y - s.half); Fruits.face(ctx, this.nxt, r, x, y, 0, x, y + 50, time % 3.1 < .12, 0); }
    hud() {
      const sc = Math.round(this.shown), best = Math.max(this.score, store.get(this.kid ? 'bestKid' : 'best', 0)), lab = (t, x, y) => Font.draw(ctx, t, x, y, { align: .5, color: '#fff2da' });
      if (mode === 'side') {
        const x = this.sx, y = this.jy; Scene.box(ctx, x - 37, y - 6, 74, solo ? 62 : 44, solo ? '#c9476c' : COL[this.i], '#ffffff66'); lab(T('score'), x, y + 4); Font.draw(ctx, sc, x, y + 17, { scale: 2, align: .5, max: 66 });
        if (solo) { lab(T('best'), x, y + 36); Font.draw(ctx, best, x, y + 46, { align: .5, color: '#ffe871' }); }
        const ny = solo ? y + 34 : y + 92; lab(T('next'), this.nx, ny - 38); this.bubble(this.nx, ny);
        if (!solo) { lab(T(this.kid ? 'kid' : 'normal'), x, y + 128); this.cups(x, y + 146); }
      } else {
        const x = this.jx, y = this.jy - 104 + 2; Scene.box(ctx, x - 4, y, 118, 30, solo ? '#c9476c' : COL[this.i], '#ffffff66'); Font.draw(ctx, sc, x + 55, y + 9, { scale: 2, align: .5 });
        if (solo) Font.draw(ctx, best, x + 120, y + 12, { color: '#ffe871' }); else this.cups(x + 132, y + 8);
        Scene.box(ctx, x + 162, y - 1, 42, 34, '#fff2da', '#fff'); const r = 11, s = Fruits.sprite(this.nxt, r); ctx.drawImage(s, x + 183 - s.half, y + 16 - s.half); Fruits.face(ctx, this.nxt, r, x + 183, y + 16, 0, x, y, false, 0);
      }
    }
    cups(x, y) { for (let i = 0; i < Math.min(5, this.wins); i++) { const s = Fruits.sprite(10, 8); ctx.drawImage(s, x - s.half + (i % 3 - 1) * 20, y + (i / 3 | 0) * 18 - s.half + 6); } }
  }

  // ---------- flow ----------
  function go(s) { screen = s; focus = 0; paused = false; sizeKey = ''; if (s !== 'play' && s !== 'over') { players = []; Sound.music('menu'); } }
  function begin(list, keepWins) {
    const seed = 1 + Math.random() * 2e9 | 0, wins = keepWins ? players.map(p => p.wins) : [0, 0];
    solo = list.length === 1; players = []; result = null; paused = false; clock = MATCH_SECONDS; lastTick = 0; hurry = false; Sound.hurry(false); screen = 'play'; sizeKey = '';
    players = list.map((p, i) => new Player(i, p.dev, p.kid, seed)); players.forEach((p, i) => p.wins = wins[i]); resize(); Sound.music('game');
  }
  const again = () => begin(players.map(p => ({ dev: p.dev, kid: p.kid })), true);
  function saveBest() { let rec = false; for (const p of players) { const k = p.kid ? 'bestKid' : 'best'; if (p.score > store.get(k, 0)) { store.set(k, p.score); if (solo) rec = true; } } return rec; }
  function finish() {
    if (screen !== 'play') return; screen = 'over'; Sound.hurry(false); resultT = 0; focus = 0; const rec = saveBest();
    if (solo) { result = { rec }; Sound.over(); return; }
    const [a, b] = players, w = a.dead ? 1 : b.dead ? 0 : a.score === b.score ? -1 : a.score > b.score ? 0 : 1; if (w >= 0) players[w].wins++;
    result = { w }; Sound.win(); if (w >= 0) { players[w].baaT = 3; setTimeout(() => Sound.baa(), 700); }
  }
  function quit() { saveBest(); go('menu'); }
  function setLang(l) { lang = l; store.set('lang', l); document.documentElement.lang = l; }
  function fullscreen() { const d = document, e = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const p = (e.requestFullscreen || e.webkitRequestFullscreen).call(e); if (p && p.catch) p.catch(() => {}); } } catch (x) {} }
  const devName = d => d === 'touch' ? T('touch') : d.startsWith('pad') ? T('pad') + ' ' + (+d.slice(3) + 1) : T('keys') + (d === 'keyL' ? ' Q/A D' : ' < >');

  // ---------- buttons, usable by touch, mouse, keyboard and gamepad ----------
  function button(x, y, w, h, label, act, color = '#ec3f69', icon) {
    const i = btns.length, on = i === focus && !(lastPointer === 'touch'); btns.push({ x, y, w, h, act });
    const bob = on ? Math.round(Math.sin(time * 7)) : 0;
    if (on) { Scene.box(ctx, x - 3, y - 3 + bob, w + 6, h + 6, '#ffe871'); }
    Scene.box(ctx, x, y + bob, w, h, color, '#ffffff77');
    const iw = icon == null ? 0 : 26; if (iw) { const s = Fruits.sprite(icon, 11); ctx.drawImage(s, Math.round(x + 19 - s.half), Math.round(y + h / 2 + bob - s.half)); Fruits.face(ctx, icon, 11, Math.round(x + 19), Math.round(y + h / 2 + bob), 0, W, y, time % 3 < .1, 0); }
    if (label) { const sc = Font.width(label, 2) <= w - 14 - iw ? 2 : 1; Font.draw(ctx, label, x + (w + iw * .8) / 2, y + h / 2 + bob - 3.5 * sc, { scale: sc, align: .5 }); }
  }
  function title(y) {
    const t = Math.sin(time * 2) * 2, one = W > 330; let x = one ? W / 2 - Font.width('FRUIT CRUMBLE', 4) / 2 : 0;
    if (one) { [...'FRUIT CRUMBLE'].forEach((c, i) => { if (c !== ' ') Font.draw(ctx, c, x, y + 8 + Math.round(Math.sin(time * 2.4 + i * .6) * 3), { scale: 4, color: ['#ff7391','#ffbf66','#ffe871','#b3e35c','#86a9f5','#fb7dbd'][i % 6] }); x += c === ' ' ? 16 : 24; }); }
    else { Font.draw(ctx, 'FRUIT', W / 2, y + t, { scale: 4, align: .5, color: '#ffe871' }); Font.draw(ctx, 'CRUMBLE', W / 2, y + 34 - t, { scale: 4, align: .5, color: '#ff7391' }); }
  }
  function ui() {
    btns = []; const cx = W / 2, top = Math.max(18, H * .5 - 158), bw = 190, bx = cx - bw / 2;
    if (screen === 'lang') { title(top); [['hu', 3], ['fr', 5], ['en', 0]].forEach(([l, ic], i) => button(bx, top + 92 + i * 52, bw, 42, TEXT[l].name, () => { setLang(l); go('menu'); }, ['#3a9a55','#2f6fc0','#d8455f'][i], ic)); }
    if (screen === 'menu') {
      title(top); button(bx, top + 78, bw, 44, T('p1'), () => go('solo'), '#ec3f69', 1); button(bx, top + 130, bw, 44, T('p2'), () => { slots = [null, null]; go('join'); }, '#2f8fd0', 0);
      const h = (bw - 8) / 2; button(bx, top + 184, h, 32, T('music') + ': ' + T(Sound.musicOn ? 'on' : 'off'), () => Sound.toggleMusic(), '#8a5fb0'); button(bx + h + 8, top + 184, h, 32, T('sound') + ': ' + T(Sound.soundOn ? 'on' : 'off'), () => Sound.toggleSound(), '#8a5fb0');
      button(bx, top + 224, h, 32, T('lang'), () => go('lang'), '#3a9a55'); button(bx + h + 8, top + 224, h, 32, T('full'), fullscreen, '#3a9a55');
    }
    if (screen === 'solo') {
      title(top); const st = kid => () => { lastKid = kid; store.set('kid', kid); begin([{ dev: 'any', kid }]); };
      button(bx, top + 84, bw, 46, T('kid'), st(true), '#3a9a55', 10); info(T('kidInfo'), top + 135); button(bx, top + 156, bw, 46, T('normal'), st(false), '#ec3f69', 9); info(T('normalInfo'), top + 207); button(bx, top + 230, bw, 32, T('back'), () => go('menu'), '#8a5fb0');
    }
    if (screen === 'join') {
      const pw = Math.min(150, (W - 24) / 2), y = top + 20; Font.draw(ctx, T('who'), cx, y - 14, { scale: 2, align: .5, max: W - 10 });
      const ready = slots[0] && slots[1]; if (ready) button(bx, y + 176, bw, 46, T('start'), () => begin(slots.map(s => ({ ...s }))), '#ec3f69', 9);
      for (let i = 0; i < 2; i++) {
        const x = i ? cx + 4 : cx - 4 - pw, s = slots[i], m = x + pw / 2; Scene.box(ctx, x, y + 12, pw, 152, COL[i], '#ffffff66');
        Font.draw(ctx, (lang === 'hu' ? (i + 1) + '. ' + T('player') : T('player') + ' ' + (i + 1)), m, y + 24, { align: .5, scale: 2, max: pw - 12 });
        const L = i ? 0 : 1, sp = Fruits.sprite(L, 22), yy = y + 74 + (s ? Math.round(Math.abs(Math.sin(time * 5 + i)) * -6) : 0); ctx.globalAlpha = s ? 1 : .55; ctx.drawImage(sp, Math.round(m) - sp.half, yy - sp.half); ctx.globalAlpha = 1; Fruits.face(ctx, L, 22, Math.round(m), yy, 0, cx, y, !s, s ? 1 : 0);
        if (s) { Font.draw(ctx, devName(s.dev), m, y + 106, { align: .5 }); const kid = s.kid; Scene.box(ctx, x + 10, y + 122, pw - 20, 30, kid ? '#3a9a55' : '#a8324f', '#ffffff55'); Font.draw(ctx, '< ' + T(kid ? 'kid' : 'normal') + ' >', m, y + 133, { align: .5 }); s.rect = [x + 10, y + 118, pw - 20, 38]; }
        else if (time % 1 < .7) { Font.draw(ctx, T('join'), m, y + 116, { align: .5 }); Font.draw(ctx, T('joinTouch'), m, y + 130, { align: .5, color: '#ffe0a0' }); }
      }
      button(bx + 45, y + (ready ? 230 : 180), 100, 28, T('back'), () => go('menu'), '#8a5fb0');
    }
    if (screen === 'play' && !paused) { const [x, y] = [W - 34, 4]; if (touchy || lastPointer !== 'pad') { btns.push({ x: x - 6, y: 0, w: 40, h: 40, act: () => { paused = true; focus = 0; } }); Scene.box(ctx, x, y, 28, 26, '#8a5fb0', '#ffffff66'); ctx.fillStyle = '#fff'; ctx.fillRect(x + 9, y + 8, 3, 10); ctx.fillRect(x + 16, y + 8, 3, 10); } }
    if (paused) { shade(); const y = H / 2 - 100; Font.draw(ctx, T('pause'), cx, y, { scale: 3, align: .5 }); button(bx, y + 36, bw, 42, T('resume'), () => paused = false, '#3a9a55'); button(bx, y + 84, bw, 34, T('again'), again, '#ec3f69'); button(bx, y + 124, bw, 34, T('music') + ': ' + T(Sound.musicOn ? 'on' : 'off'), () => Sound.toggleMusic(), '#2f8fd0'); button(bx, y + 164, bw, 34, T('menu'), quit, '#8a5fb0'); }
    if (screen === 'over' && resultT > 1.6) {
      const y = H / 2 - 92; if (solo) { shade(); Font.draw(ctx, T('over'), cx, y, { scale: 3, align: .5, max: W - 10 }); Font.draw(ctx, players[0].score, cx, y + 34, { scale: 5, align: .5, color: '#ffe871' }); if (result.rec) Font.draw(ctx, T('record'), cx, y + 78, { scale: 2, align: .5, color: Math.sin(time * 9) > 0 ? '#ff7391' : '#fff' }); }
      else for (const p of players) { const m = p.jx + 100, win = result.w === p.i; Font.draw(ctx, p.score, m, p.jy + 26, { scale: 3, align: .5, color: win ? '#ffe871' : '#fff' }); if (win || result.w < 0) Font.draw(ctx, T(win ? 'win' : 'draw'), m, p.jy + 58 + Math.round(Math.sin(time * 6) * 3), { scale: 3, align: .5, color: '#ff7391', max: 200 }); }
      button(bx, y + 104, bw, 44, T('again'), again, '#3a9a55', 2); button(bx, y + 156, bw, 34, T('menu'), quit, '#8a5fb0');
    }
    if (focus >= btns.length) focus = Math.max(0, btns.length - 1);
  }
  const info = (t, y) => Font.draw(ctx, t, W / 2, y, { align: .5, color: '#fff2da' });
  function shade() { ctx.fillStyle = 'rgba(58,36,64,.6)'; for (let y = 0; y < H; y += 2) ctx.fillRect(0, y, W, 1); ctx.fillStyle = 'rgba(58,36,64,.45)'; ctx.fillRect(0, 0, W, H); }

  // ---------- pointer (several fingers at once, one half each) ----------
  const fingers = new Map(), pos = e => [e.clientX / S, e.clientY / S], hitBtn = (x, y) => btns.findIndex(b => x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2);
  const owner = (x, type) => { const p = solo ? players[0] : players[x < W / 2 ? 0 : 1]; return p && (type !== 'mouse' || solo || p.dev === 'touch') ? p : null; };
  const playing = () => screen === 'play' && !paused;
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); Sound.unlock(); lastPointer = e.pointerType === 'mouse' ? 'mouse' : 'touch'; const [x, y] = pos(e), i = hitBtn(x, y);
    if (i >= 0) { fingers.set(e.pointerId, { btn: i, n: screen + paused }); return; }
    if (playing()) { const p = owner(x, e.pointerType); if (p) { p.aim(x); fingers.set(e.pointerId, { p }); } }
    else if (screen === 'join') { const k = x < W / 2 ? 0 : 1, s = slots[k]; if (!s) { if (y > H * .5 - 145 && y < H * .5 + 30) { slots[k] = { dev: 'touch', kid: k === 1 }; focus = 0; Sound.click(); } } else if (s.rect && x > s.rect[0] && x < s.rect[0] + s.rect[2] && y > s.rect[1] && y < s.rect[1] + s.rect[3]) { s.kid = !s.kid; Sound.click(); } }
  });
  cv.addEventListener('pointermove', e => { const [x, y] = pos(e), f = fingers.get(e.pointerId); if (f && f.p) f.p.aim(x); else if (!f && e.pointerType === 'mouse') { if (playing()) { const p = owner(x, 'mouse'); if (p) p.aim(x); } else { const i = hitBtn(x, y); if (i >= 0) { focus = i; lastPointer = 'mouse'; } } } });
  cv.addEventListener('pointerup', e => { const f = fingers.get(e.pointerId), [x, y] = pos(e); fingers.delete(e.pointerId); if (!f) return; if (f.p) { f.p.aim(x); if (playing()) { if (e.pointerType !== 'mouse') f.p.x = Math.max(RADII[f.p.cur], Math.min(JAR_W - RADII[f.p.cur], f.p.tx)); f.p.drop(); } } else if (f.n === screen + paused && hitBtn(x, y) === f.btn && btns[f.btn]) { Sound.click(); btns[f.btn].act(); } });
  cv.addEventListener('pointercancel', e => fingers.delete(e.pointerId)); addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play') { paused = true; focus = 0; } });

  // ---------- main loop ----------
  function navigate(ev) {
    for (const [dx, dy] of ev.nav) { // closest button in that direction
      const a = btns[focus]; lastPointer = 'pad'; if (!a) break; let best = -1, bd = 1e9;
      btns.forEach((b, i) => { if (i === focus) return; const X = b.x + b.w / 2 - a.x - a.w / 2, Y = b.y + b.h / 2 - a.y - a.h / 2, f = X * dx + Y * dy, s = Math.abs(X * dy) + Math.abs(Y * dx); if (f > 4 && f + s * 2 < bd) { bd = f + s * 2; best = i; } });
      if (best >= 0) { focus = best; Sound.click(); }
    }
    if (ev.ok && btns[focus]) { lastPointer = 'pad'; Sound.click(); btns[focus].act(); return true; }
  }
  function control(ev, dt) {
    if (screen === 'play' && !paused) {
      if (ev.start || ev.lost) { paused = true; focus = 0; return; }
      for (const d in ev.devices) if (ev.devices[d].x || ev.devices[d].drop) lastPointer = 'pad';
      return;
    }
    if (paused) { if (ev.start || ev.back) { paused = false; return; } navigate(ev); if (!paused) for (const d in ev.devices) ev.devices[d].drop = false; return; }
    if (screen === 'join') {
      for (const d in ev.devices) { const q = ev.devices[d], s = slots.find(s => s && s.dev === d);
        if (s && q.tapX) { s.kid = !s.kid; Sound.click(); }
        else if (!s && q.drop) { const k = slots.indexOf(null); if (k >= 0) { slots[k] = { dev: d, kid: false }; focus = 0; lastPointer = 'pad'; Sound.click(); Input.rumble(d, .6, 150); return; } } }
      if (ev.back) { go('menu'); return; }
      if (slots[0] && slots[1]) { focus = 0; const drop = Object.keys(ev.devices).some(d => ev.devices[d].drop && slots.some(s => s.dev === d)); if ((drop || ev.start) && btns[0]) { Sound.click(); btns[0].act(); } }
      return;
    }
    if (screen === 'over') { if (resultT > 2) navigate(ev); return; }
    if (ev.back && screen !== 'lang') { go('menu'); return; }
    navigate(ev);
  }
  function deviceFor(p, ev) {
    if (p.dev !== 'any') return ev.devices[p.dev];
    const o = { x: 0, drop: false }; for (const d in ev.devices) { const q = ev.devices[d]; if (Math.abs(q.x) > Math.abs(o.x)) o.x = q.x; if (q.drop) { o.drop = true; p.last = d; } } return o;
  }
  let prev = 0, acc = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; time += dt; resize();
    const ev = Input.poll(), was = screen; control(ev, dt); resize();
    acc = Math.min(acc + dt, .05);
    const fresh = was !== screen;
    let first = true;
    while (acc >= 1 / 60) {
      acc -= 1 / 60; const d = 1 / 60;
      if (players.length) { if (!paused) for (const p of players) { const dv = screen === 'play' && !fresh ? { ...deviceFor(p, ev) } : null; if (dv && !first) dv.drop = false; p.update(d, dv); } }
      else demoStep(d);
      if (screen === 'play' && !paused && !solo) { clock -= d; if (clock <= 20 && !hurry) { hurry = true; Sound.hurry(true); } if (clock <= 10 && Math.ceil(clock) !== lastTick) { lastTick = Math.ceil(clock); if (clock > 0) Sound.tick(); } if (clock <= 0) finish(); }
      if (screen === 'over') resultT += d; first = false;
    }
    if (first) for (const p of players) if (screen === 'play' && !paused && !fresh) { const q = deviceFor(p, ev); if (q && q.drop) p.drop(); } // very fast screens
    Scene.draw(ctx, time);
    if (players.length) {
      for (const p of players) p.render();
      if (!solo) { const c = Math.max(0, Math.ceil(clock)), low = c <= 10; Scene.box(ctx, W / 2 - 30, 4, 60, 26, low && time % .5 < .25 ? '#e2383c' : '#5a3e52', '#ffffff55'); Font.draw(ctx, (c / 60 | 0) + ':' + String(c % 60).padStart(2, '0'), W / 2, 10, { scale: 2, align: .5 }); }
    } else { demo.draw(ctx, 0, 0, W / 2, 0, false); demo.drawCrumbs(ctx, 0, 0); }
    ui(); requestAnimationFrame(frame);
  }
  function demoStep(d) {
    demo.next -= d; if (demo.next <= 0) { demo.next = .55; const l = Math.random() * 6 | 0, r = RADII[l]; const o = demo.add(l, r + Math.random() * (W - 2 * r), -r - 5); o.w = (Math.random() - .5) * 4; o.vy = 40; }
    demo.step(d); const area = demo.b.reduce((a, o) => a + o.r * o.r * 3.14, 0);
    if (area > W * Math.min(105, H * .24) || demo.b.some(o => o.l > 8)) { const o = demo.b.find(o => o.hit && (area > W * 80 || o.l > 8)); if (o) { demo.b = demo.b.filter(q => q !== o); demo.shatter(o, o.x, o.y, null); } }
  }
  if (lang) document.documentElement.lang = lang;
  Sound.music("menu"); // starts after the first touch or button
  if (location.hash === '#debug') window.FC = { get players() { return players; }, get state() { return { screen, paused, W, H, S, mode, btns: btns.length, slots, clock, result }; }, set clock(v) { clock = v; }, Sprite: Fruits };
  requestAnimationFrame(frame);
})();
