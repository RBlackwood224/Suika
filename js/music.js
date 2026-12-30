'use strict';
// Built-in tunes, played live by the browser (no files needed).
// One word per eighth note: a note, "-" = hold, "." = silence. Your own mp3 in music/ replaces them.
const Tune = (() => {
  const A = ['C|g4 . c5 . e5 . c5 .', 'Am|a4 . c5 e5 . d5 c5 .', 'F|f5 . f5 e5 d5 . a4 .', 'G|g5 - . d#5 d5 . b4 .',
    'C|g4 . c5 . e5 . g5 .', 'Am|a5 . g5 e5 . c5 d5 .', 'G|f5 e5 d5 . b4 . d5 .', 'C|c5 - . g4 c5 . . .'];
  const B = ['F|a5 . a5 g5 f5 . c5 .', 'C|g5 . g5 f#5 g5 . e5 .', 'F|a5 . c6 . a5 f5 . .', 'C|g5 - - . . . . .',
    'Dm|f5 . f5 e5 d5 . f5 .', 'C|e5 . e5 d#5 e5 . g5 .', 'D|f#5 . a5 . f#5 . d5 .', 'G|g5 . d5 . b4 . g4 .'];
  const C = ['Am|a4 . . c5 b4 . a4 .', 'E|g#4 . . b4 a4 . g#4 .', 'Am|a4 . c5 . e5 . a5 .', 'E|g#5 - . e5 . . . .',
    'Dm|f5 . d5 . a4 . d5 .', 'Am|e5 . c5 . a4 . c5 .', 'E|b4 . g#4 . e4 . f#4 g#4', 'G|g4 . a4 . b4 . d5 .'];
  const W = ['F|a5 . c6 . a5 .', 'F|f5 - - - c5 .', 'Bb|d5 . f5 . a#5 .', 'F|a5 - - - . .', 'Gm|g5 . a#5 . g5 .', 'F|a5 . f5 . c5 .', 'C|e5 . g5 . a#5 .', 'C|a5 . g5 - - .',
    'F|a5 . c6 . a5 .', 'F|f5 . a5 . c6 .', 'Bb|d6 - - . a#5 .', 'F|c6 . a5 . f5 .', 'Gm|g5 . a5 . a#5 .', 'C|c6 . e5 . g5 .', 'F|f5 - - . c5 .', 'F|f5 - . . . .'];
  // [bars, voice, gag at the end of the part]
  const SONGS = {
    game: { bpm: 132, per: 8, swing: .14, parts: [[A, 'whistle', 'baa'], [A, 'duo', 'boing'], [B, 'clarinet', ''], [A, 'duo', 'baa'], [C, 'sneaky', ''], [A, 'whistle', 'boing'], [B, 'duo', ''], [A, 'duo', 'baa']] },
    menu: { bpm: 112, per: 6, swing: 0, parts: [[W, 'box', ''], [W, 'boxduo', 'baa']] },
  };
  const CH = { C:[0,4,7], Am:[9,0,4], F:[5,9,0], G:[7,11,2], Dm:[2,5,9], D:[2,6,9], E:[4,8,11], Bb:[10,2,5], Gm:[7,10,2] }, SEMI = { c:0, d:2, e:4, f:5, g:7, a:9, b:11 };
  const midi = n => SEMI[n[0]] + (n[1] === '#' ? 1 : 0) + 12 * (+n[n.length - 1] + 1), hz = m => 440 * 2 ** ((m - 69) / 12);
  for (const s of Object.values(SONGS)) s.bars = s.parts.flatMap(([b, v, gag]) => b.map((t, i) => { const [c, m] = t.split('|'); return { c: CH[c], m: m.split(' '), v, gag: i === b.length - 1 ? gag : '', turn: i === 3 && b === B }; }));

  let ac, bus, noise;
  function note(t, m, len, vol, type, { vib = 0, slide = 0, cut = 0, att = .008 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(), f = hz(m); o.type = type;
    o.frequency.setValueAtTime(slide ? f * 2 ** (slide / 12) : f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f, t + .05);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = f * vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + len + .1); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(vol * .45, t + len * .7); g.gain.exponentialRampToValueAtTime(.0001, t + len + .05);
    if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q).connect(g); } else o.connect(g);
    g.connect(bus); o.start(t); o.stop(t + len + .07);
  }
  function tick(t, f, len, vol) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(bus); s.start(t, Math.random() * .3, len);
  }
  function boing(t) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(520, t + .4); l.frequency.setValueAtTime(26, t); l.frequency.linearRampToValueAtTime(12, t + .4); lg.gain.value = 60; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.0001, t + .45); o.connect(g).connect(bus); o.start(t); l.start(t); o.stop(t + .46); l.stop(t + .46); }
  function baa(t, v) { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), am = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(350, t); o.frequency.linearRampToValueAtTime(262, t + .5); l.frequency.value = 14; lg.gain.value = .45; am.gain.value = .55; f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 1.6; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + .55); l.connect(lg).connect(am.gain); o.connect(f).connect(am).connect(g).connect(bus); o.start(t); l.start(t); o.stop(t + .56); l.stop(t + .56); }

  function step(song, i, t, e) { // everything that happens on eighth number i, e = seconds per eighth
    const bar = song.bars[(i / song.per | 0) % song.bars.length], k = i % song.per, n = bar.m[k], root = bar.c[0], chord = bar.c.map(x => 60 + x);
    if (n !== '.' && n !== '-') {
      let L = 1; while (bar.m[k + L] === '-') L++; const m = midi(n), len = e * (L > 1 ? L : .85), v = bar.v;
      if (v === 'whistle' || v === 'duo') note(t, m + 12, len, .17, 'sine', { vib: L > 1 ? .012 : .005, slide: -1.5 });
      if (v === 'duo') { const h = chord.concat(chord.map(x => x + 12)).filter(x => x < m - 2).pop(); if (h) note(t, h, len * .8, .07, 'square', { cut: 1500 }); }
      if (v === 'clarinet') note(t, m, len, .12, 'square', { cut: 1700, vib: .006, att: .02 });
      if (v === 'sneaky') { note(t, m - 12, len * .6, .16, 'square', { cut: 1100 }); note(t, m + 12, len * .3, .05, 'triangle'); }
      if (v[0] === 'b') { note(t, m, e * (L + 1.4), .19, 'sine', { att: .003 }); note(t, m + 24, e * .5, .035, 'sine', { att: .002 }); }
    }
    if (song.per === 8) { // oom-pah
      if (k === 0) note(t, 36 + root % 12, e * 1.1, .3, 'triangle', { slide: 2 }); if (k === 4) note(t, 36 + bar.c[2] % 12, e * 1.1, .27, 'triangle', { slide: 2 });
      if (k === 2 || k === 6) for (const c of chord) note(t, c, e * .4, .042, 'square', { cut: 2300 });
      if (k === 0 || k === 4) tick(t, 180, .09, .5); if (k === 2 || k === 6) tick(t, 1900, .05, .28); tick(t, 6500, .03, k % 2 ? .1 : .05);
      if (k === 7 && bar.v !== 'sneaky') note(t, 91, .03, .06, 'triangle');
      if (bar.gag && k === 6) bar.gag === 'baa' ? baa(t, .4) : boing(t); if (bar.turn && k >= 4) note(t, [55, 57, 59, 60][k - 4] - 12, e * .7, .2, 'triangle', { slide: 3 });
    } else { // waltz
      if (k === 0) note(t, 48 + root % 12, e * 3, .17, 'triangle'); if (k === 2 || k === 4) for (const c of chord) note(t, c, e * 1.1, .04, 'triangle');
      if (bar.v === 'boxduo' && k % 2) note(t, chord[(k >> 1) % 3] + 24, e, .045, 'sine'); if (bar.gag && k === 3) baa(t, .22);
    }
  }
  let timer = 0, cur = '', pos = {}, next = 0, speed = 1;
  function init(a, out) { ac = a; noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; bus = ac.createGain(); bus.connect(out); }
  function sched(until) { const s = SONGS[cur]; while (next < until) { const i = pos[cur] || 0, e = 30 / s.bpm / speed; step(s, i, next + (i % 2 ? e * s.swing : 0), e); next += e; pos[cur] = (i + 1) % (s.bars.length * s.per); } }
  return {
    play(name, a) {
      if (cur === name && timer) return; this.stop(); if (!SONGS[name]) return; init(a, a.destination); bus.gain.value = MUSIC_VOLUME; cur = name; if (name === 'game') pos[name] = 0; speed = 1; next = a.currentTime + .08;
      const run = () => { if (a.state !== 'running') { next = a.currentTime + .08; return; } if (next < a.currentTime) next = a.currentTime + .05; sched(a.currentTime + .3); }; timer = setInterval(run, 60); run();
    },
    stop() { clearInterval(timer); timer = 0; cur = ''; if (bus) { const b = bus; try { b.gain.setTargetAtTime(0, ac.currentTime, .04); } catch (e) {} setTimeout(() => b.disconnect(), 400); bus = null; } },
    speed(x) { speed = x; }, get playing() { return cur; },
    async render(name, sec) { const o = new OfflineAudioContext(1, sec * 44100, 44100); init(o, o.destination); cur = name; pos[name] = 0; next = .05; speed = 1; sched(sec - .3); cur = ''; bus = null; return (await o.startRendering()).getChannelData(0); },
  };
})();
