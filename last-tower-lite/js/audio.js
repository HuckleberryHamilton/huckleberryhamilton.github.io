// All sound is made here from noise and simple waves, so there are no sound files to load.
import { clamp, hyp } from './geom.js';
const R = Math.random, rnd = (a, b) => a + R() * (b - a);
export class Sound {
  constructor() { this.c = null; this.vol = 1; this.music = 1; this.last = {}; this.ear = [0, 0]; this.beat = 0; this.next = 0; this.heat = 0; }
  start() { if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { const c = this.c = new A(); const l = this.lim = c.createDynamicsCompressor(); l.threshold.value = -16; l.ratio.value = 8; l.connect(c.destination); this.g = c.createGain(); this.g.connect(l); this.m = c.createGain(); this.m.connect(l); this.set(this.vol, this.music); const n = this.n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; } catch { this.c = null; } }
  set(v, m) { this.vol = v; this.music = m; if (this.c) { this.g.gain.value = v * .8; this.m.gain.value = m * .5; } }
  noise(o) { const c = this.c, t = o.at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.n; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.t); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.v, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0008, t + o.t); s.connect(f).connect(g).connect(o.to || this.g); s.start(t, R()); s.stop(t + o.t + .02); }
  tone(o) { const c = this.c, t = o.at || c.currentTime, s = c.createOscillator(), g = c.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + o.t); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.v, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0008, t + o.t); let e = s; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); e = f; } e.connect(g).connect(o.to || this.g); s.start(t); s.stop(t + o.t + .02); }
  /** Too many of one sound at once is only noise: each kind waits its turn, and far things are quieter. */
  ok(k, gap) { const t = performance.now(); if (t - (this.last[k] || 0) < gap) return false; this.last[k] = t; return true; }
  far(x, z) { return clamp(1.15 - hyp(x - this.ear[0], z - this.ear[1]) / 34, 0, 1); }
  play(e, me) {
    if (!this.c || this.vol <= 0 || this.c.state !== 'running') return; const k = e[0], N = o => this.noise(o), O = o => this.tone(o); let v;
    switch (k) {
      case 'k': v = this.far(e[2], e[3]); if (v <= 0) return; if (e[4] === 1 && this.ok('sq', 34)) { const p = rnd(.8, 1.3); N({ f: 700 * p, f2: 140, t: .13, v: .5 * v, q: 2.2 }); O({ f: 190 * p, f2: 52, t: .12, v: .38 * v }); N({ f: 2300 * p, f2: 600, t: .07, v: .16 * v, q: 5, at: this.c.currentTime + .03 }); } else if (e[4] === 2 && this.ok('ice', 50)) { for (let i = 0; i < 3; i++) O({ f: rnd(1800, 4200), t: .14, v: .06 * v, type: 'triangle', at: this.c.currentTime + i * .02 }); N({ f: 5200, t: .1, v: .15 * v, type: 'highpass' }); } else if (this.ok('kd', 42)) { N({ f: rnd(380, 620), f2: 120, t: .12, v: .32 * v, q: 1.6 }); if (R() < .35) this.yelp(v); } if (e[1] >= 14 && e[1] <= 21) O({ f: 90, f2: 30, t: .8, v: .7 * v }); break;
      case 'hit': v = this.far(e[1], e[2]); if (v > 0 && this.ok('hit', 45)) { N({ f: rnd(900, 1500), f2: 300, t: .07, v: .22 * v, q: 1.2 }); O({ f: 150, f2: 70, t: .06, v: .2 * v }); } break;
      case 's': { v = this.far(e[3], e[4]) * (e[2] === 'dart' ? .4 : 1); if (v <= 0) return; if (e[2] === 'spear') { if (this.ok('spear', 90)) { O({ f: 120, f2: 60, t: .2, v: .4 * v, type: 'triangle' }); N({ f: 1200, f2: 300, t: .16, v: .3 * v }); } } else if (e[2] === 'bolt' || e[2] === 'void') { if (this.ok(e[2], 70)) { O({ f: e[2] === 'void' ? 330 : 520, f2: e[2] === 'void' ? 120 : 980, t: .16, v: .12 * v, type: 'triangle' }); N({ f: 2400, f2: 700, t: .14, v: .08 * v }); } } else if (this.ok('bow', 60)) { N({ f: 2600, f2: 900, t: .07, v: .13 * v, q: 1.4 }); O({ f: 330, f2: 190, t: .06, v: .09 * v, type: 'triangle' }); } break; }
      case 'swing': if (this.ok('sw', 70)) N({ f: 500, f2: 1900, t: .14, v: .16, q: 1.4, a: .03 }); break;
      case 'stab': if (this.ok('stab', 60)) N({ f: 1500, f2: 3400, t: .07, v: .11, q: 2.2, a: .01 }); break;
      case 'step': if (this.ok('step', 60)) { O({ f: 700, f2: 180, t: .16, v: .13, type: 'triangle' }); N({ f: 3000, f2: 700, t: .14, v: .14, q: 1.5 }); } break;
      case 'volley': v = this.far(e[1], e[2]); if (v > 0 && this.ok('volley', 60)) for (let i = 0; i < 3; i++) N({ f: rnd(700, 1300), f2: 260, t: .06, v: .22 * v, q: 3, at: this.c.currentTime + i * .035 }); break;
      case 'tele': if (e[5] === 'volley' && this.ok('fall', 160)) O({ f: 1900, f2: 700, t: e[4], v: .035, a: .1 }); break;
      case 'range': this.horn(1); break;
      case 'cart': N({ f: 420, f2: 180, t: .7, v: .3, q: 3, a: .1 }); this.bell(); break;
      case 'freed': N({ f: 900, f2: 120, t: .5, v: .6, type: 'lowpass' }); [392, 523, 659, 784].forEach((f, i) => O({ f, t: .7, v: .13, type: 'triangle', at: this.c.currentTime + .2 + i * .1 })); break;
      case 'slam': v = this.far(e[2], e[3]); if (this.ok('slam', 80)) { O({ f: 130, f2: 40, t: .2, v: .6 * v }); N({ f: 500, f2: 120, t: .15, v: .35 * v }); } break;
      case 'burst': v = this.far(e[1], e[2]); if (this.ok('burst', 70)) { N({ f: 1100, f2: 250, t: .2, v: .26 * v }); O({ f: 420, f2: 120, t: .16, v: .16 * v, type: 'triangle' }); } break;
      case 'zap': if (this.ok('zap', 80)) N({ f: 3800, f2: 1500, t: .1, v: .14, q: 5 }); break;
      case 'clink': v = this.far(e[1], e[2]); if (this.ok('clink', 70)) { O({ f: rnd(1700, 2300), t: .1, v: .09 * v, type: 'square', lp: 4000 }); O({ f: 3100, t: .07, v: .05 * v }); } break;
      case 'dash': if (this.ok('dash', 60)) N({ f: 400, f2: 1500, t: .2, v: .22, q: .8, a: .03 }); break;
      case 'nova': O({ f: 1300, f2: 240, t: .5, v: .25, type: 'triangle' }); N({ f: 6000, f2: 1400, t: .6, v: .28 }); O({ f: 90, f2: 40, t: .4, v: .5 }); break;
      case 'quake': O({ f: 100, f2: 26, t: .7, v: .95 }); N({ f: 340, f2: 70, t: .6, v: .6, q: .7 }); break;
      case 'rain': for (let i = 0; i < 12; i++) N({ f: rnd(1800, 3400), f2: 700, t: .1, v: .09, at: this.c.currentTime + i * .16 }); break;
      case 'spin': for (let i = 0; i < 7; i++) N({ f: 450, f2: 1700, t: .2, v: .18, a: .06, at: this.c.currentTime + i * .22 }); break;
      case 'boom': v = this.far(e[1], e[2]); if (v > 0 && this.ok('boom', 60)) { const b = e[4] === 'keg' ? 1 : .6; N({ f: 700, f2: 60, t: .6 * b + .2, v: .75 * v * b, type: 'lowpass' }); O({ f: 110, f2: 28, t: .5, v: .85 * v * b }); } break;
      case 'smash': v = this.far(e[1], e[2]) * .8 + .2; if (this.ok('smash', 90)) { N({ f: 520, f2: 110, t: .3, v: .55 * v }); O({ f: 95, f2: 40, t: .26, v: .6 * v }); } break;
      case 'bash': v = this.far(e[1], e[2]); if (v > .05 && this.ok('bash', 110)) N({ f: rnd(260, 420), t: .08, v: .2 * v, q: 2 }); break;
      case 'breach': N({ f: 900, f2: 60, t: 1.3, v: .9, type: 'lowpass' }); O({ f: 80, f2: 25, t: 1, v: .8 }); this.bell(); break;
      case 'thud': O({ f: 70, f2: 24, t: .7, v: .9 * Math.max(.4, this.far(e[1], e[2])) }); break;
      case 'horn': this.horn(e[1]); break;
      case 'bossin': O({ f: 55, f2: 46, t: 1.6, v: .5, type: 'sawtooth', lp: 260 }); break;
      case 'roar': N({ f: 300, f2: 90, t: 1.3, v: .8, q: 1.6, a: .08 }); O({ f: 150, f2: 55, t: 1.2, v: .5, type: 'sawtooth', lp: 600, a: .08 }); break;
      case 'come': if (e[1] === 16 || e[1] === 17) O({ f: 60, f2: 40, t: 1, v: .6 }); break;
      case 'beat': v = Math.max(.12, this.far(e[1], e[2])); O({ f: 92, f2: 46, t: .32, v: .5 * v }); break;
      case 'fe': if (this.ok('fe', 60)) O({ f: rnd(1500, 1900), f2: 2500, t: .08, v: .045 }); break;
      case 'mend': v = this.ok('mend', 200); if (v) { N({ f: 1800, t: .05, v: .16, q: 4 }); O({ f: 700, f2: 500, t: .05, v: .1, type: 'square', lp: 2000 }); } break;
      case 'build': case 'up': for (let i = 0; i < 3; i++) { N({ f: 1500, t: .06, v: .2, q: 4, at: this.c.currentTime + i * .13 }); O({ f: 392 * [1, 1.25, 1.5][i], t: .3, v: .12, type: 'triangle', at: this.c.currentTime + i * .13 }); } break;
      case 'lvl': [523, 659, 784, 1046].forEach((f, i) => O({ f, t: .3, v: .12, type: 'triangle', at: this.c.currentTime + i * .07 })); break;
      case 'boon': case 'up2': case 'heir': [392, 523, 784].forEach((f, i) => O({ f, t: .4, v: .11, type: 'triangle', at: this.c.currentTime + i * .08 })); break;
      case 'food': if (me && e[1] === me.slot) { O({ f: 500, f2: 800, t: .12, v: .14 }); N({ f: 900, t: .06, v: .15, at: this.c.currentTime + .1 }); } break;
      case 'ouch': if (me && e[1] === me.slot && this.ok('ouch', 120)) { O({ f: 210, f2: 90, t: .16, v: .4, type: 'triangle' }); N({ f: 420, t: .1, v: .28 }); } break;
      case 'down': [330, 262, 196].forEach((f, i) => O({ f, t: .6, v: .18, type: 'triangle', at: this.c.currentTime + i * .16 })); break;
      case 'raise': O({ f: 110, f2: 220, t: .9, v: .28, type: 'sawtooth', lp: 500, a: .2 }); break;
      case 'blink': O({ f: 1200, f2: 200, t: .3, v: .14, type: 'triangle' }); break;
      case 'lad': case 'ladoff': N({ f: 700, f2: 200, t: .2, v: .4, q: 2 }); break;
      case 'splash': N({ f: 600, f2: 1300, t: .2, v: .25 * this.far(e[1], e[2]), q: 2 }); break;
      case 'lob': v = this.far(e[1], e[2]) * .6 + .2; N({ f: 280, f2: 700, t: .3, v: .26 * v, a: .04 }); break;
      case 'rout': case 'won': [262, 330, 392, 523, 659].forEach((f, i) => { O({ f, t: .9, v: .14, type: 'sawtooth', lp: 1500, at: this.c.currentTime + i * .13, a: .03 }); O({ f: f / 2, t: .9, v: .12, type: 'triangle', at: this.c.currentTime + i * .13 }); }); break;
      case 'lost': [220, 207, 174, 130].forEach((f, i) => O({ f, t: 1.3, v: .24, type: 'sawtooth', lp: 700, at: this.c.currentTime + i * .4, a: .06 })); break;
    }
  }
  yelp(v) { const p = rnd(.8, 1.5); this.tone({ f: 520 * p, f2: 250 * p, t: .14, v: .07 * v, type: 'sawtooth', lp: 1700 }); }
  horn(deep) { const f = deep === 2 ? 87 : 130; for (const m of [1, 1.5, 2.01]) this.tone({ f: f * m, f2: f * m * 1.02, t: 1.7, v: .2 / m, type: 'sawtooth', lp: 750, a: .14 }); }
  bell() { for (const m of [1, 2.76, 5.4]) this.tone({ f: 300 * m, t: 1.6, v: .15 / m }); }
  click() { if (this.c) this.tone({ f: 660, f2: 880, t: .06, v: .08, type: 'triangle' }); }
  /** War drums that thicken with the crowd. Called every frame. */
  tick(heat, on) {
    const c = this.c; if (!c || c.state !== 'running' || this.music <= 0) return; this.heat += (heat - this.heat) * .02; const h = this.heat; if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .15) { const b = this.beat++ % 32, t = this.next, q = b % 16; if (on) { const D = (f, v) => { this.tone({ f, f2: f * .5, t: .3, v, at: t, to: this.m }); this.noise({ f: f * 4, t: .05, v: v * .3, at: t, to: this.m }); };
        if (q === 0 || q === 6 || q === 10 && h > .3) D(82, .7); if (h > .2 && (q === 4 || q === 12)) D(130, .4); if (h > .45 && q % 2 === 0) D(190, .14); if (h > .7 && (q === 14 || q === 15 || q === 13)) D(150, .3); if (h > .85) this.noise({ f: 6500, t: .03, v: .07, type: 'highpass', at: t, to: this.m });
        if (b === 0 || b === 16) { const root = [55, 55, 65.4, 49][(this.beat >> 5) % 4]; for (const m of [1, 1.5, 2]) this.tone({ f: root * m, t: 2.6, v: .13 / m, type: 'sawtooth', lp: 240 + 420 * h, a: .5, at: t, to: this.m }); } if (h > .35 && [0, 3, 8, 11].includes(q) && (this.beat >> 5) % 2) { const n = [220, 261.6, 246.9, 196][(this.beat >> 3) % 4]; this.tone({ f: n, t: .3, v: .075, type: 'sawtooth', lp: 900, a: .02, at: t, to: this.m }); } }
      else if (b === 0) { const root = [110, 98, 87.3, 98][(this.beat >> 5) % 4]; for (const m of [1, 1.5, 2, 2.4]) this.tone({ f: root * m, t: 4.4, v: .1 / m, type: 'triangle', a: 1.2, at: t, to: this.m }); }
      else if ([6, 12, 20, 27].includes(b) && R() < .7) this.tone({ f: [440, 392, 523, 330, 587][R() * 5 | 0], t: 1.6, v: .035, type: 'triangle', a: .02, at: t, to: this.m });
      this.next += on ? .145 - .012 * h : .15; }
  }
}
