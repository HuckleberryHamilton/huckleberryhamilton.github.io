// The controls, the way Farvoid VII does them: tap the ground to walk, drag anywhere for a floating stick, flick to dash,
// two fingers or the right mouse button to look around, pinch or wheel to zoom, WASD and arrows, Shift to dash, Space for the big button.
import { clamp, hyp } from './geom.js';
const RIM = 46, GO = 9;
export class Input {
  constructor(cv, on) {
    this.on = on; this.keys = new Set(); this.p = new Map(); this.st = null; this.big = false; this.base = document.getElementById('stick'); this.knob = document.getElementById('knob'); this.padB = {}; this.live = () => true;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { if (!this.live()) return; document.body.classList.toggle('touch', e.pointerType !== 'mouse'); try { cv.setPointerCapture(e.pointerId); } catch { } const pan = e.pointerType === 'mouse' && e.button !== 0; this.p.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, pan, h: [] }); cv.focus({ preventScroll: true }); e.preventDefault(); if (this.p.size === 2) { this.drop(); this.two = this.span(); for (const q of this.p.values()) q.multi = 1; } });
    cv.addEventListener('pointermove', e => { const q = this.p.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
      if (this.p.size >= 2) { const s = this.span(); if (this.two && s.d > 10) { on.zoom(this.two.d / s.d); on.pan(s.x - this.two.x, s.y - this.two.y); } this.two = s; return; } if (q.multi) return; if (q.pan) return on.pan(dx, dy);
      const X = q.x - q.x0, Y = q.y - q.y0, l = hyp(X, Y), now = e.timeStamp; if (!q.st && l > GO) { q.st = 1; this.base.hidden = false; this.base.style.transform = `translate(${q.x0}px,${q.y0}px)`; on.stick(); }
      if (q.st) { const k = Math.min(1, l / RIM); this.st = [X / (l || 1) * k, Y / (l || 1) * k]; this.knob.style.transform = `translate(${this.st[0] * RIM}px,${this.st[1] * RIM}px)`;
        q.h.push([now, k, q.x, q.y]); while (q.h.length > 1 && now - q.h[0][0] > 90) q.h.shift(); const o = q.h[0], v = hyp(q.x - o[2], q.y - o[3]) / Math.max(1, now - o[0]) * 1000; if (now - q.t0 > 250 && o[1] < .45 && k > .92 && v > 750 && !(now - q.fl < 300)) { q.fl = now; on.dash(X / l, Y / l); } } });
    const up = e => { const q = this.p.get(e.pointerId); if (!q) return; this.p.delete(e.pointerId); this.two = null; const X = q.x - q.x0, Y = q.y - q.y0, l = hyp(X, Y), t = e.timeStamp - q.t0; if (e.type === 'pointerup' && !q.multi && !q.pan) { if (!q.st && t < 600) on.tap(q.x, q.y); else if (q.st && t < 250 && l > 30) on.dash(X / l, Y / l); } this.drop(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (this.live()) on.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -200, 200) * .0012)); }, { passive: false });
    const typing = e => e.target.closest?.('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey;
    addEventListener('keydown', e => { if (e.code === 'Escape') { if (!e.repeat) on.key('Escape'); return; } if (typing(e)) return; const menu = !this.live(); if (menu) { if (!e.repeat) on.key(e.code, true); return; } document.body.classList.remove('touch'); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); this.keys.add(e.code); if (e.repeat) return; if (/^Shift/.test(e.code)) on.dash(...this.keyDir()); else on.key(e.code); });
    addEventListener('keyup', e => { this.keys.delete(e.code); if (['ShiftLeft', 'ShiftRight'].includes(e.code)) { this.keys.delete('ShiftLeft'); this.keys.delete('ShiftRight'); } }); addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
  }
  span() { const [a, b] = [...this.p.values()]; return { d: hyp(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  drop() { this.st = null; this.base.hidden = true; this.knob.style.transform = ''; }
  clear() { this.keys.clear(); this.p.clear(); this.big = false; this.drop(); }
  keyDir() { const k = this.keys, h = (...c) => c.some(c => k.has(c)) ? 1 : 0; return [h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp')]; }
  /** Which way the player wants to go, screen right and screen down, at most 1 long. */
  dir() { if (this.st) return this.st; let [x, y] = this.keyDir(); const g = this.gp; if (!x && !y && g) [x, y] = g; const l = hyp(x, y); return l > 1 ? [x / l, y / l] : [x, y]; }
  act() { return this.big || this.keys.has('Space') || this.keys.has('KeyE') || !!this.padB[0]; }
  pads() { this.gp = null; const L = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of L) { if (!g || !g.connected || g.axes.length < 2) continue; const x = g.axes[0], y = g.axes[1]; if (hyp(x, y) > .22) this.gp = [x, y]; g.buttons.forEach((b, i) => { if (b.pressed && !this.padB[i]) this.on.pad(i); this.padB[i] = b.pressed; }); break; } }
}
