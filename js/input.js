'use strict';
// Devices: 'keyL' (A/Q D + S or Space), 'keyR' (arrows + Down or Enter), 'pad0'..'pad3', 'touch'.
// Key codes are physical positions, so AZERTY and QWERTY both work.
const Input = (() => {
  const down = new Set(), hit = new Set(), pads = {}, KL = { l:['KeyA'], r:['KeyD'], d:['KeyS','Space'] }, KR = { l:['ArrowLeft'], r:['ArrowRight'], d:['ArrowDown','Enter','NumpadEnter'] };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault(); if (!e.repeat) { down.add(e.code); hit.add(e.code); } Sound.unlock(); });
  addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
  const any = (s, a) => a.some(k => s.has(k));
  let lost = false; addEventListener('gamepaddisconnected', () => lost = true);
  function poll() {
    const ev = { devices: {}, nav: [], start: false, back: false, lost, padCount: 0 }; lost = false;
    ev.devices.keyL = { x: any(down, KL.r) - any(down, KL.l), drop: any(hit, KL.d), tapX: any(hit, KL.r) - any(hit, KL.l) };
    ev.devices.keyR = { x: any(down, KR.r) - any(down, KR.l), drop: any(hit, KR.d), tapX: any(hit, KR.r) - any(hit, KR.l) };
    for (const [c, x, y] of [['ArrowUp',0,-1],['ArrowDown',0,1],['ArrowLeft',-1,0],['ArrowRight',1,0],['KeyW',0,-1],['KeyS',0,1],['KeyA',-1,0],['KeyD',1,0]]) if (hit.has(c)) ev.nav.push([x, y]);
    ev.ok = hit.has('Enter') || hit.has('Space') || hit.has('NumpadEnter'); ev.start = hit.has('Escape') || hit.has('KeyP'); ev.back = hit.has('Backspace');
    hit.clear();
    let list = []; try { list = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) {}
    for (const g of list) {
      if (!g || !g.connected) continue; ev.padCount++;
      const was = pads[g.index] || (pads[g.index] = { b: g.buttons.map(b => b.pressed), dx: 0, dy: 0 }), B = i => !!(g.buttons[i] && g.buttons[i].pressed), E = i => B(i) && !was.b[i];
      let x = g.axes[0] || 0, y = g.axes[1] || 0; if (Math.abs(x) < .22) x = 0; if (Math.abs(y) < .22) y = 0;
      if (B(14)) x = -1; if (B(15)) x = 1; if (B(12)) y = -1; if (B(13)) y = 1;
      const dx = Math.abs(x) > .6 ? Math.sign(x) : 0, dy = Math.abs(y) > .6 ? Math.sign(y) : 0, tapX = dx && dx !== was.dx ? dx : 0;
      if (tapX) ev.nav.push([dx, 0]); if (dy && dy !== was.dy) ev.nav.push([0, dy]);
      const drop = E(0) || E(2) || E(3) || E(5) || E(7);
      if (E(0)) ev.ok = true; if (E(9)) ev.start = true; if (E(1)) ev.back = true;
      ev.devices['pad' + g.index] = { x, drop, tapX };
      if ([0,1,2,3,9].some(E)) Sound.unlock();
      pads[g.index] = { b: g.buttons.map(b => b.pressed), dx, dy };
    }
    return ev;
  }
  function rumble(dev, power, ms) {
    if (dev === 'touch') { if (navigator.vibrate) try { navigator.vibrate(ms / 3); } catch (e) {} return; }
    if (!dev || !dev.startsWith('pad')) return;
    try { const g = navigator.getGamepads()[+dev.slice(3)]; if (g && g.vibrationActuator) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: power, weakMagnitude: power }).catch(() => {}); } catch (e) {}
  }
  return { poll, rumble };
})();
