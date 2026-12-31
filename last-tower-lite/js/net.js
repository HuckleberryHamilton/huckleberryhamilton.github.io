// PLAYING TOGETHER, the way Farvoid VII does it. One screen hosts and runs the rules; friends join with a six letter code
// and the host lets each one in. The host sends what the battle looks like about ten times a second. A friend walks their
// own hero on their own screen, so walking never lags, and sends the same commands a button would.
// The link is the co-op relay on Ham's PC (lib/coop.js in the rubber-band-war repo).
import { KINDS, FOES, LORDS, BOONS, BUILDS, UPGRADES, HEROES, WATCHES, DIFF, VERSION, PADS, CAPTIVES, BLOODS, isBlood } from './data.js';
import { clamp, wrap, hyp } from './geom.js';
export const NET = { repo: 'HuckleberryHamilton/rubber-band-war', game: 'lasttower', hz: 10, inHz: 20 };
const LK = Object.keys(LORDS), CK = Object.keys(CAPTIVES), FK = ['muck', 'fire', 'oil', 'ember', 'rain', 'toss'], r2 = v => Math.round(v * 100) / 100, num = (v, d = 0) => Number.isFinite(v) ? v : d;

export class Net {
  constructor(on) { Object.assign(this, { on, ws: null, state: 'off', host: false, guest: false, code: '', slot: 0, token: '', first: null, retry: 0, t: 0, ti: 0, seq: 0, hostName: '', bytes: 0, rate: 0, at0: 0 }); }
  send(m) { if (this.ws && this.ws.readyState === 1) { const t = JSON.stringify(m); this.count(t.length); this.ws.send(t); } }
  count(n) { this.bytes += n; const t = performance.now(); if (t - this.at0 > 1000) { this.rate = this.bytes / 1024 / (t - this.at0) * 1000; this.bytes = 0; this.at0 = t; } }
  // where the relay is: the PC publishes its tunnel address on the rubber-band-war repo's play-link branch
  async server() {
    const q = new URLSearchParams(location.search).get('server'), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (q && local && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(q)) return q; if (!/\.github\.io$/i.test(location.hostname)) return null;
    const wait = ms => { const c = new AbortController; setTimeout(() => c.abort(), ms); return c.signal; };
    const ok = d => { try { const u = new URL(d.url); if (u.protocol !== 'https:' || u.username || u.password || u.port) return null; const h = u.hostname.toLowerCase(); return /^[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com$/.test(h) ? 'https://' + h : null; } catch { return null; } };
    try { const r = await fetch('https://api.github.com/repos/' + NET.repo + '/contents/server.json?ref=play-link', { headers: { Accept: 'application/vnd.github.raw+json' }, cache: 'no-store', signal: wait(4000) }); if (r.ok) return ok(await r.json()); if (r.status === 404) return null; } catch { }
    try { const r = await fetch('https://raw.githubusercontent.com/' + NET.repo + '/play-link/server.json?t=' + Math.floor(Date.now() / 6e4), { cache: 'no-store', signal: wait(4000) }); return r.ok ? ok(await r.json()) : null; } catch { return null; }
  }
  async open(first) {
    if (first) this.first = first; if (this.state === 'off') this.state = 'wait'; this.on.say('Finding the co-op server…'); const base = await this.server(); if (this.state === 'off') return;
    if (!base) { if (this.token) return this.again(); this.state = 'off'; this.on.off('The co-op server is offline right now. You can still play alone, or try again later.'); return; }
    let ws; try { ws = new WebSocket(base.replace(/^http/, 'ws') + '/coop'); } catch { this.state = 'off'; this.on.off('Could not reach the co-op server.'); return; } this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify(this.token ? { t: 'resume', token: this.token } : this.first));
    ws.onmessage = e => { let m; if (this.guest) this.count(e.data.length); try { m = JSON.parse(e.data); } catch { return; } if (this.ws === ws) try { this.got(m); } catch (x) { console.error(x); } };
    ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; if (this.state !== 'off') this.again(); }; ws.onerror = () => { };
  }
  again() { if (++this.retry > 15) return this.end('Lost the connection to the co-op server.'); if (this.state === 'on') this.on.shout('Connection dropped. Reconnecting…'); setTimeout(() => { if (this.state !== 'off' && !this.ws) this.open(); }, Math.min(4000, 500 * this.retry)); }
  end(why) { const was = this.guest, h = this.host; this.state = 'off'; const ws = this.ws; this.ws = null; try { ws?.close(); } catch { } Object.assign(this, { token: '', code: '', host: false, guest: false, retry: 0, first: null }); this.on.end(why || '', was, h); }
  leave() { this.send({ t: 'leave' }); this.end('You left the room'); }
  hostGame(name) { this.open({ t: 'host', game: NET.game, name }); }
  joinGame(code, name, hello) { this.open({ t: 'join', game: NET.game, code, name, hello: { ...hello, v: VERSION } }); }
  got(m) {
    if (m.t === 'room') { const first = this.state !== 'on'; this.code = m.code; this.slot = m.slot; this.token = m.token; this.retry = 0; this.state = 'on'; this.hostName = m.host || 'a friend'; if (m.slot === 0) this.host = true; else this.guest = true; return this.on.room(first); }
    if (m.t === 'wait') { this.hostName = m.host || 'the host'; return this.on.say('Asking ' + this.hostName + ' to let you in…'); }
    if (m.t === 'error') { if (['none', 'full', 'denied', 'busy'].includes(m.code) || !this.code) { this.state = 'off'; const ws = this.ws; this.ws = null; try { ws?.close(); } catch { } const g = this.guest; this.token = ''; this.first = null; this.code = ''; if (g) { this.guest = false; this.on.end(m.error, true, false); } else { this.host = false; this.on.off(m.error); } } else this.on.shout(m.error); return; }
    if (m.t === 'closed') return this.end(m.why || 'The room closed');
    if (this.host) { if (m.t === 'joined') return this.on.joined(m); if (m.t === 'ask') return this.on.ask(m); if (m.t === 'askGone') return this.on.askGone(m.id); if (m.t === 'left') return this.on.left(m.slot, m.name); if (m.t === 'away') return this.on.away(m.slot, true); if (m.t === 'back') return this.on.away(m.slot, false); if (m.t === 'in') return this.on.input(m); if (m.t === 'cmd') return this.on.cmd(m.slot, cleanCmd(m.c)); return; }
    if (this.guest) { if (m.t === 'state') return this.on.state(m.s); if (m.t === 'to') return this.on.to(m.m); if (m.t === 'hostAway') return this.on.shout('The host lost connection. Waiting for them', 1); if (m.t === 'hostBack') return this.on.shout('The host is back'); }
  }
}
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
/** Nothing from another screen reaches the rules without passing here. */
export function cleanCmd(c) {
  if (!c || typeof c !== 'object') return null;
  switch (c.do) { case 'dash': return { do: 'dash', x: clamp(num(c.x), -1, 1), z: clamp(num(c.z), -1, 1) }; case 'special': case 'kick': case 'horn': return { do: c.do }; case 'pick': return { do: 'pick', i: clamp(c.i | 0, 0, 2) };
    case 'build': return own(BUILDS, c.k) ? { do: 'build', k: c.k, p: clamp(c.p | 0, 0, 7) } : null; case 'sell': return { do: 'sell', p: clamp(c.p | 0, 0, 7) }; case 'up': return own(UPGRADES, c.k) ? { do: 'up', k: c.k } : null; case 'heir': return { do: 'heir', cls: own(HEROES, c.cls) ? c.cls : '', wed: own(BLOODS, c.wed) ? c.wed : 'same' }; case 'chat': return { do: 'chat', i: c.i | 0 }; } return null;
}

// ---------------- the picture of the battle, packed small ----------------
const REC = 13;
export function packState(S, fx, seq) {
  const n = S.foes.length, b = new Uint8Array(n * REC), u16 = (o, v) => { v = clamp(Math.round(v), 0, 65535); b[o] = v & 255; b[o + 1] = v >> 8; };
  S.foes.forEach((f, i) => { const o = i * REC, big = f.k === 'lord' ? LK.indexOf(f.lord) + 1 : f.k === 'wagon' ? CK.indexOf(f.cap) + 1 : 0; u16(o, f.id); b[o + 2] = KINDS.indexOf(f.k); u16(o + 3, (f.x + 100) * 200); u16(o + 5, (f.z + 100) * 200); b[o + 7] = clamp(Math.round((f.y || 0) * 20), 0, 255); b[o + 8] = Math.round((wrap(f.yaw) + Math.PI) / (Math.PI * 2) * 255);
    b[o + 9] = (f.atk > 0 ? 1 : 0) | (f.ice > 0 ? 2 : 0) | (f.burn > 0 ? 4 : 0) | (f.stun > 0 ? 8 : 0) | (f.aura > 0 || f.ward ? 16 : 0) | (f.hit > 0 ? 32 : 0) | (f.fly ? 64 : 0) | (f.st === 'climb' ? 128 : 0); b[o + 10] = Math.ceil(clamp(f.hp / f.max, 0, 1) * 255); b[o + 11] = big; b[o + 12] = Math.round((f.big || 1) * 50); });
  let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return { v: VERSION, q: seq, f: btoa(s), c: r2(S.clock), ph: S.phase, t: r2(S.t), w: S.watch, lo: S.loop, di: S.diff, ir: Math.floor(S.iron), xp: S.xp, lv: S.lvl, kl: S.killed, wk: S.wk, fi: Math.ceil(S.fire), fl: S.flood, bn: S.bossN, lx: S.lordOut ? 1 : 0,
    sg: S.segs.map(s => s.lad ? [Math.ceil(s.hp), s.lad.t] : Math.ceil(s.hp)), pd: S.pads.map(p => p.k ? [p.k, p.lv, p.a || 0] : 0), up: S.up,
    h: S.heroes.map(h => [h.slot, h.name, h.cls, r2(h.x), r2(h.z), r2(h.face), h.going, Math.ceil(h.hp), r2(h.dash), r2(h.sp), h.dashT > 0 ? r2(h.dashT) : 0, h.spin > 0 ? r2(h.spin) : 0, r2(h.down), r2(h.revive), h.warp, h.boons, h.offer, h.pend, h.heir, h.kills, S.clock - (h.aimT || -9) < .4 ? r2(h.aim) : null, h.swing > 0 ? r2(h.swing) : 0, h.inv > 0 ? r2(h.inv) : 0, h.poison > 0 ? 1 : 0, h.chill > 0 ? 1 : 0, h.mend > 0 ? 1 : 0, h.away ? 1 : 0, S.clock - h.hurtT < .15 ? 1 : 0, h.blood, h.un ? 1 : 0, r2(h.out || 0)]),
    al: S.allies.map(a => [a.id, CK.indexOf(a.k), r2(a.x), r2(a.z), r2(a.yaw), Math.ceil(a.t), a.atk > 0 ? r2(a.atk) : 0, a.going]),
    p: S.pools.map(p => [p.id, FK.indexOf(p.k), r2(p.x), r2(p.z), r2(p.r), r2(p.t)]), fd: S.food.map(f => [f.id, r2(f.x), r2(f.z), r2(f.t)]), fx };
}
const B64 = s => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
/** A friend's screen: turn a message back into a battle that View can draw. M is the copy from last time. */
export function readState(M, s, now) {
  if (!s || s.v !== VERSION || !own(DIFF, s.di) || !WATCHES[s.w] || !Array.isArray(s.sg) || s.sg.length !== 8 || !Array.isArray(s.h)) return null;
  M ||= { foes: [], ids: new Map(), heroes: [], segs: [], pads: PADS.map(() => ({ k: '', lv: 0 })), up: {}, pools: [], food: [], shots: [], tele: [], allies: [], got: 0 };
  Object.assign(M, { clock: num(s.c), phase: String(s.ph), t: num(s.t), watch: s.w | 0, loop: Math.max(0, s.lo | 0), diff: s.di, iron: num(s.ir), xp: num(s.xp), lvl: s.lv | 0, killed: s.kl | 0, wk: s.wk | 0, fire: num(s.fi), flood: s.fl ? 1 : 0, bossN: s.bn | 0, lordOut: !!s.lx }); for (const k in UPGRADES) M.up[k] = clamp(s.up?.[k] | 0, 0, 9);
  M.segs = s.sg.map(v => Array.isArray(v) ? { hp: num(v[0]), lad: { t: num(v[1]) } } : { hp: num(v), lad: null }); (s.pd || []).slice(0, 8).forEach((v, i) => { const p = M.pads[i]; if (v && own(BUILDS, v[0])) { p.k = v[0]; p.lv = clamp(v[1] | 0, 1, 3); p.a = num(v[2]); } else { p.k = ''; p.lv = 0; } });
  M.gap = M.got ? clamp((now - M.got) / 1000, .05, .3) : .1; M.got = now;
  const b = B64(String(s.f || '')), n = Math.floor(b.length / REC), u = o => b[o] | b[o + 1] << 8, L = [];
  for (let i = 0; i < n; i++) { const o = i * REC, id = u(o), k = KINDS[b[o + 2]]; if (!k) continue; let f = M.ids.get(id); const x = u(o + 3) / 200 - 100, z = u(o + 5) / 200 - 100, y = b[o + 7] / 20, yaw = b[o + 8] / 255 * Math.PI * 2 - Math.PI, g = b[o + 9]; if (!f || f.k !== k) { f = { id, k, x, z, y, yaw, vx: 0, vz: 0, max: FOES[k].hp, atk: 0, hit: 0 }; M.ids.set(id, f); }
    f.tx = x; f.tz = z; f.ty = y; f.tyaw = yaw; const D = f.k === 'lord' || FOES[k].r > 1.2 ? .8 : .32; if (g & 1 && !(f.atk > 0)) f.atk = D; if (!(g & 1)) f.atk = 0; f.ice = g & 2 ? .5 : 0; f.burn = g & 4 ? .5 : 0; f.stun = g & 8 ? .5 : 0; f.aura = g & 16 ? .5 : 0; f.ward = g & 16 && k === 'echlin' ? 1 : 0; if (g & 32) f.hit = .1; f.fly = g & 64 ? 1 : 0; f.st = g & 128 ? 'climb' : f.fly && y < 6 ? 'run' : 'out'; f.t = .5; f.hp = b[o + 10] / 255 * f.max; f.lord = k === 'lord' ? LK[b[o + 11] - 1] : undefined; if (k === 'wagon') f.cap = CK[b[o + 11] - 1]; f.big = b[o + 12] / 50 || 1; f.see = M.got; L.push(f); }
  for (const f of M.foes) if (f.see !== M.got) M.ids.delete(f.id); M.foes = L;
  const H = []; for (const a of s.h.slice(0, 4)) { if (!own(HEROES, a[2])) continue; let h = M.heroes.find(h => h.slot === a[0] && h.cls === a[2]); const fresh = !h; if (fresh) h = { slot: clamp(a[0] | 0, 0, 3), cls: a[2], x: num(a[3]), z: num(a[4]), face: num(a[5]), warp: a[14] | 0, dash: 0, sp: 0, dashT: 0, ix: 0, iz: 0 }; const boons = {}; for (const k in a[15] || {}) if (own(BOONS, k)) boons[k] = clamp(a[15][k] | 0, 0, 9);
    Object.assign(h, { name: String(a[1]).slice(0, 14), tx: num(a[3]), tz: num(a[4]), tf: num(a[5]), tg: a[6] ? 1 : 0, hp: num(a[7]), nd: num(a[8]), ns: num(a[9]), ndt: num(a[10]), spin: num(a[11]), down: num(a[12]), revive: num(a[13]), nwarp: a[14] | 0, boons, offer: Array.isArray(a[16]) && a[16].every(k => own(BOONS, k)) ? a[16].slice(0, 3) : null, pend: a[17] | 0, heir: String(a[18]).slice(0, 14), kills: a[19] | 0, swing: num(a[21]), inv: num(a[22]), poison: a[23] ? .3 : 0, chill: a[24] ? .3 : 0, mend: a[25] ? .2 : 0, away: !!a[26], blood: isBlood(a[28]) ? a[28] : 'human', un: a[29] ? 1 : 0, out: num(a[30]) }); if (a[20] !== null && Number.isFinite(a[20])) { h.aim = a[20]; h.aimT = M.clock; } if (a[27]) h.hurtT = M.clock; h.fresh = fresh; H.push(h); } M.heroes = H;
  M.allies = (Array.isArray(s.al) ? s.al.slice(0, 6) : []).map(a => { const k = CK[a[1]]; if (!k) return null; const o = M.allies.find(q => q.id === a[0]) || { id: a[0] | 0, k, x: num(a[2]), z: num(a[3]), yaw: num(a[4]) }; return Object.assign(o, { tx: num(a[2]), tz: num(a[3]), tf: num(a[4]), t: num(a[5]), atk: num(a[6]), going: a[7] ? 1 : 0 }); }).filter(Boolean);
  M.pools = (s.p || []).slice(0, 80).map(p => ({ id: p[0] | 0, k: FK[p[1]], x: num(p[2]), z: num(p[3]), r: num(p[4]), t: num(p[5]) })).filter(p => p.k); M.food = (s.fd || []).slice(0, 14).map(f => ({ id: f[0] | 0, x: num(f[1]), z: num(f[2]), t: num(f[3]) })); return M;
}
/** Between messages everybody glides towards where the host last saw them. */
export function glide(M, me, dt) {
  M.clock += dt; M.t += dt; const g = M.gap || .1, f1 = 1 - Math.exp(-dt / g * 1.7);
  for (const f of M.foes) { const dx = f.tx - f.x, dz = f.tz - f.z, far = dx * dx + dz * dz > 36 && f.k !== 'golkar'; const q = far ? 1 : f1, mx = dx * q, mz = dz * q; f.x += mx; f.z += mz; f.y += (f.ty - f.y) * f1; f.yaw += wrap(f.tyaw - f.yaw) * f1; const a = Math.min(1, dt * 8); f.vx += (mx / dt - f.vx) * a; f.vz += (mz / dt - f.vz) * a; if (Math.abs(f.vx) + Math.abs(f.vz) < .3) f.vx = f.vz = 0; f.atk -= dt; f.hit -= dt; }
  for (const h of M.heroes) { h.swing -= dt; if (h === me) continue; h.x += (h.tx - h.x) * f1; h.z += (h.tz - h.z) * f1; h.face += wrap(h.tf - h.face) * f1; h.going = h.tg; h.dashT = h.ndt; h.dash = h.nd; h.sp = h.ns; }
  for (const a of M.allies) { const q = hyp(a.tx - a.x, a.tz - a.z) > 3 ? 1 : f1; a.x += (a.tx - a.x) * q; a.z += (a.tz - a.z) * q; a.yaw += wrap(a.tf - a.yaw) * f1; a.atk -= dt; a.t -= dt; }
  for (const p of M.pools) p.t -= dt;
}
