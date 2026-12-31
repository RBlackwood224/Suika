'use strict';
const Sound = (() => {
  let ac, out, noise, soundOn = store.get('sound', true), musicOn = store.get('music', true), want = null, el = null, idx = 0;
  const bad = new Set();
  function unlock() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = new C(); out = ac.createGain(); out.gain.value = SOUND_VOLUME; out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    if (!el) track();
    if (el && el.paused && musicOn && !document.hidden) el.play().catch(() => {});
  }
  function tone(type, f0, f1, len, vol, at = 0) {
    if (!ac || !soundOn) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
  }
  function hiss(f, len, vol) {
    if (!ac || !soundOn) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4, len);
  }
  function baa(p = 1) {
    if (!ac || !soundOn) return; const t = ac.currentTime, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), am = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(300 * p, t); o.frequency.linearRampToValueAtTime(235 * p, t + .7);
    l.frequency.value = 13; lg.gain.value = .45; am.gain.value = .55; l.connect(lg).connect(am.gain); f.type = 'bandpass'; f.frequency.value = 1050 * p; f.Q.value = 1.6;
    g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.55, t + .06); g.gain.setValueAtTime(.55, t + .5); g.gain.exponentialRampToValueAtTime(.001, t + .75);
    o.connect(f).connect(am).connect(g).connect(out); o.start(t); l.start(t); o.stop(t + .8); l.stop(t + .8);
  }
  const SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function track() { // your files from config.js; without them the built-in tune plays
    if (el) { el.pause(); el = null; }
    const list = (MUSIC[want] || []).filter(f => !bad.has(f)); if (!musicOn || document.hidden) { Tune.stop(); return; }
    if (!list.length) { if (ac) Tune.play(want, ac); return; } Tune.stop();
    const f = list[idx % list.length], a = el = new Audio(f); a.volume = MUSIC_VOLUME; a.loop = list.length === 1;
    a.onerror = () => { bad.add(f); if (el === a) track(); }; a.onended = () => { if (el === a) { idx++; track(); } };
    a.play().catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (el) document.hidden ? el.pause() : musicOn && el.play().catch(() => {}); else track(); });
  return {
    unlock, baa,
    hurry(on) { Tune.speed(on ? 1.18 : 1); if (el) el.playbackRate = on ? 1.1 : 1; },
    music(k) { if (want !== k) { want = k; idx = 0; track(); } },
    drop() { tone('sine', 420, 190, .12, .35); },
    merge(l, combo) { const f = 262 * Math.pow(2, (SC[l] + Math.min(combo - 1, 6)) / 12); tone('triangle', f, f * 1.5, .16, .5); tone('square', f * 2, f * 2, .09, .1, .07); hiss(3800 - l * 260, .16 + l * .035, .35); },
    crumble() { hiss(1500, .3, .4); }, click() { tone('square', 520, 780, .07, .16); }, tick() { tone('square', 880, 880, .06, .15); }, stone() { tone('triangle', 150, 60, .25, .7); hiss(500, .15, .4); },
    win() { [0, 4, 7, 12, 7, 12].forEach((n, i) => tone('triangle', 392 * 2 ** (n / 12), 392 * 2 ** (n / 12), .22, .4, i * .12)); },
    party() { [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((n, i) => { const f = 392 * 2 ** (n / 12); tone('triangle', f, f, .24, .45, .3 + i * .13); tone('square', f / 2, f / 2, .12, .08, .3 + i * .13); }); setTimeout(() => baa(1.2), 1700); setTimeout(() => baa(.8), 2400); },
    over() { [7, 4, 0, -5].forEach((n, i) => tone('triangle', 294 * 2 ** (n / 12), 294 * 2 ** (n / 12), .25, .4, i * .17)); },
    get soundOn() { return soundOn; }, get musicOn() { return musicOn; },
    toggleSound() { soundOn = !soundOn; store.set('sound', soundOn); }, toggleMusic() { musicOn = !musicOn; store.set('music', musicOn); track(); },
  };
})();
