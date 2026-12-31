// THE LAST TOWER LITE. This file joins it all up: the menus, the controls, the save, and who is playing with whom.
import { MAP, HEROES, DASH, BOONS, BUILDS, UPGRADES, PADS, FOES, KINDS, BIG, LORDS, WATCHES, AGES, DIFF, BOOK, VERSION, TAU } from './data.js';
import { hyp, clamp, octD, octK, lat, at, SEG, moveHero, route, reachable } from './geom.js';
import { Sim, newRun, segMax, fireMax, needXp, buildCost, pack, unpack, retry } from './sim.js';
import { View, SEATS } from './view.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { Net, NET, packState, readState, glide } from './net.js';
import { $, el, icon, defs, portraits, SPEC } from './ui.js';

const PC = 'https://github.com/HuckleberryHamilton/last-tower/releases/latest', KEY = 'last-tower-lite', num = n => Math.round(n).toLocaleString('en-US'), DOC = document, B = DOC.body;
const G = { mode: 'title', sim: null, M: null, me: null, slot: 0, menu: null, out: [], job: null, combo: 0, comboT: 0, slow: 0, tips: 0, asks: new Map(), lostUp: false, sent: 0, lastDash: 0, lastSpec: 0, seen: 0 };

// ---------------- the save: one box in this browser, written every 5 seconds and when the page closes ----------------
const SAVE = { v: 1, run: null, name: '', cls: 'warrior', diff: 'normal', id: '', set: { vol: 1, mus: .8, q: 'auto', calm: 0, zoom: 1 }, life: { sq: 0, best: 0, loop: 0, wins: 0, combo: 0, by: {} }, tips: 0 };
function load() {
  let d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { } if (!d || d.v !== 1) d = {}; const n = (v, a, b, z) => Number.isFinite(v) ? clamp(v, a, b) : z;
  if (typeof d.run === 'string') SAVE.run = d.run; if (typeof d.name === 'string') SAVE.name = d.name.slice(0, 14); if (Object.hasOwn(HEROES, d.cls)) SAVE.cls = d.cls; if (Object.hasOwn(DIFF, d.diff)) SAVE.diff = d.diff; SAVE.id = typeof d.id === 'string' && /^[a-z0-9]{8,24}$/.test(d.id) ? d.id : Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
  const s = d.set || {}, S = SAVE.set; S.vol = n(s.vol, 0, 1, 1); S.mus = n(s.mus, 0, 1, .8); S.q = ['low', 'auto', 'high'].includes(s.q) ? s.q : 'auto'; S.calm = s.calm ? 1 : 0; S.zoom = n(s.zoom, .55, 1.7, 1); const l = d.life || {}, L = SAVE.life; for (const k of ['sq', 'best', 'loop', 'wins', 'combo']) L[k] = Math.floor(n(l[k], 0, 1e12, 0)); for (const k of KINDS) if (l.by?.[k] > 0) L.by[k] = Math.floor(n(l.by[k], 0, 1e12, 0)); SAVE.tips = n(d.tips, 0, 9, 0) | 0;
}
let erased = false;
function save() { if (erased) return; if (G.mode === 'play' && G.sim) SAVE.run = pack(G.sim.S); try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch { } }
/** The saved game, with friends' heroes put back on the bench until they return. */
function saved() { const S = SAVE.run && unpack(SAVE.run); if (!S || !S.heroes.some(h => h.slot === 0)) return null; return S; }
load(); setInterval(() => { if (G.mode !== 'title') save(); }, 5000); addEventListener('pagehide', () => { if (G.mode !== 'title') save(); }); DOC.addEventListener('visibilitychange', () => { if (DOC.hidden && G.mode !== 'title') save(); });

// ---------------- start up ----------------
defs(); const sound = new Sound(); sound.set(SAVE.set.vol, SAVE.set.mus); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => sound.start(), true);
let view, cv = $('view');
function makeView() { try { view = new View(cv, SAVE.set.q); view.zoom = SAVE.set.zoom; view.cine = G.mode === 'title' ? 1 : 0; return true; } catch (e) { console.error(e); return false; } }
addEventListener('resize', () => view?.size());
const S = () => G.mode === 'guest' ? G.M : G.sim?.S;
const together = () => net.state === 'on', solo = () => G.mode === 'play' && !together();
let toastT = 0; function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 3800); }

// ---------------- the title: a real battle behind it, with three heroes that play themselves ----------------
function attract() {
  const s = newRun('normal', 2 + Math.random() * 4 | 0); G.sim = new Sim(s); G.more = 0; const L = Object.keys(HEROES).sort(() => Math.random() - .5); for (let i = 0; i < 4; i++) { const h = G.sim.addHero(i, '', L[i], ''); for (const k of ['edge', 'hands', 'boots', 'hide', 'hide', 'horn']) h.boons[k] = 2; h.offer = null; } s.pads.forEach((p, i) => { p.k = ['ballista', 'archers', 'oil', 'archers', 'shrine', 'archers', 'oil', 'archers'][i]; p.lv = 2; }); s.t = 99; for (let i = 0; i < 700; i++) { robots(); G.sim.step(.05); } G.sim.fx.length = 0; view.mood(G.sim.W.sky); }
function robots() {
  const m = G.sim, s = m.S; if (s.phase === 'fight' && s.foes.length < 150 && s.clock > (G.more || 0)) { G.more = s.clock + 2.4; const a = Math.PI + Math.random() * 1.7 - .6; for (let i = 0; i < 9; i++) m.spawnFoe(i ? 'grunt' : ['shield', 'torch', 'brute', 'climber'][Math.random() * 4 | 0], Math.sin(a) * 34 + Math.random() * 4, -Math.cos(a) * 34 + Math.random() * 4); }
  for (const h of s.heroes) { h.offer = null; h.pend = 0; h.ix = h.iz = 0; if (h.down > 0) continue; const post = [[-4, 19], [5, 19], [11, 13], [0, -12]][h.slot]; let b = null, bd = 16; for (const f of s.foes) { const d = hyp(f.x - h.x, f.z - h.z); if (d < bd && !f.fly && octD(f.x, f.z) < 23) { bd = d; b = f; } } const C = HEROES[h.cls], go = (x, z) => { const p = route(s, h.x, h.z, x, z)[0], l = hyp(p[0] - h.x, p[1] - h.z); if (l > .4) { h.ix = (p[0] - h.x) / l; h.iz = (p[1] - h.z) / l; } };
    if (b) { if (bd > C.range * .8) go(b.x, b.z); if (bd < 4 && Math.random() < .03) m.cmd(h, { do: 'dash', x: b.x - h.x, z: b.z - h.z }); if (bd < 5 && Math.random() < .02) m.cmd(h, { do: 'special' }); } else go(...post); } if (s.fire < 200) s.fire = 600; for (const g of s.segs) if (g.hp < 60) g.hp = 300; }
function title() {
  save(); G.mode = 'title'; G.me = G.M = null; G.job = null; G.lostUp = false; view.cine = 1; B.classList.add('title'); $('hud').hidden = true; $('cards').hidden = true; $('tags').textContent = ''; G.offer = null; $('veil').style.opacity = ''; attract(); home();
}
function home() {
  const s = saved(), L = SAVE.life, h = s?.heroes.find(h => h.slot === 0); G.menu = home;
  screen(el('div', { className: 'home' }, el('h1', {}, 'The Last Tower ', el('em', {}, 'Lite')), el('p', {}, 'Hold the wall. Keep the fire. Squash the gorbs.'),
    s && el('button', { className: 'btn go', on: () => play(s) }, 'Carry on', el('small', {}, `${WATCHES[s.watch].n} · ${HEROES[h.cls].name} · level ${s.lvl + 1}`)),
    el('button', { className: 'btn' + (s ? '' : ' go'), on: () => pick('new') }, s ? 'New game' : 'Play'), el('button', { className: 'btn', on: friends }, 'Play with friends', el('small', {}, '1 to 4 players')),
    el('div', { className: 'two' }, el('button', { className: 'btn', on: () => book(home) }, 'Gorb book'), el('button', { className: 'btn', on: () => settings(home) }, 'Settings')), pcCard('Like squashing gorbs? The full game is on PC', 'Bigger battles, more ages and the whole story. Free tester build for Windows.'),
    L.sq > 0 && el('p', { className: 'count' }, el('b', {}, num(L.sq)), ' gorbs squashed so far')), false);
}
function pcCard(a, b) { return el('a', { className: 'pc', href: PC, target: '_blank', rel: 'noopener' }, el('b', {}, a), b); }
function screen(node, dim = true) { const s = $('screen'); s.replaceChildren(...(node ? [node] : [])); s.classList.toggle('dim', !!node && dim); s.scrollTop = 0; input.clear(); if (node && !B.classList.contains('touch')) (node.querySelector('.go') || node.querySelector('button'))?.focus({ preventScroll: true }); if (!node) { G.menu = null; cv.focus({ preventScroll: true }); } }
function sheet(t, back, kids, wide) { return el('section', { className: 'sheet' + (wide ? ' wide' : ''), role: 'dialog', 'aria-label': t }, el('header', {}, el('h2', {}, t), back && el('button', { className: 'x', 'aria-label': 'Close', on: back }, icon('x'))), kids); }
function seg(now, list, set) { const d = el('div', { className: 'seg' }); for (const [k, t] of list) { const b = el('button', { type: 'button', 'aria-pressed': String(k === now), on: () => { for (const c of d.children) c.setAttribute('aria-pressed', String(c === b)); set(k); sound.click(); } }, t); d.append(b); } return d; }

/** Choose who to be. how: new (alone), host, join */
function pick(how, code) {
  G.menu = () => how === 'new' ? home() : friends(); const pics = portraits(), who = el('div', { className: 'who' });
  for (const k in HEROES) { const H = HEROES[k], b = el('button', { 'aria-pressed': String(k === SAVE.cls), on: () => { SAVE.cls = k; for (const c of who.children) c.setAttribute('aria-pressed', String(c === b)); sound.click(); } }, el('img', { src: pics[k] || '', alt: '' }), el('b', {}, H.name), el('span', {}, H.say), el('small', {}, H.sp1)); who.append(b); }
  const go = () => { if (how === 'join') return join(code); const s = newRun(SAVE.diff, 0), m = new Sim(s); m.addHero(0, SAVE.name || HEROES[SAVE.cls].name, SAVE.cls, 'host'); play(s); if (how === 'host') host(); };
  let sure = !saved() || how === 'join'; const b = el('button', { className: 'btn go c', on: () => { if (!sure) { sure = true; b.textContent = 'This replaces your saved game. Tap again to start'; return; } go(); } }, how === 'join' ? 'Ask to join' : how === 'host' ? 'Open the gates' : 'Man the wall');
  screen(sheet('Who takes the watch?', G.menu, [who, how !== 'join' && el('h3', {}, 'How hard?'), how !== 'join' && seg(SAVE.diff, Object.entries(DIFF).map(([k, d]) => [k, d.n]), k => SAVE.diff = k), b], true));
}
function nameRow() { const i = el('input', { value: SAVE.name, maxLength: 14, placeholder: 'What friends will see', autocomplete: 'off', 'aria-label': 'Your name' }); i.oninput = () => { SAVE.name = i.value.trim(); const h = G.sim?.hero(0); if (G.mode === 'play' && h && SAVE.name) h.name = SAVE.name; }; return el('label', { className: 'row' }, 'Your name', i); }
function friends(code) {
  G.menu = home; const s = saved(), c = el('input', { className: 'code', maxLength: 8, value: typeof code === 'string' ? code : '', placeholder: 'ABC123', autocomplete: 'off', spellcheck: false, 'aria-label': 'Room code' }), go = () => { const v = c.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.length < 4) { c.focus(); return toast('Type the code your friend sees on their screen'); } pick('join', v); }; c.onkeydown = e => { if (e.key === 'Enter') go(); };
  screen(sheet('Play with friends', home, [nameRow(), el('h3', {}, 'Got a code?'), el('div', { className: 'two' }, c, el('button', { className: 'btn go c', on: go }, 'Join')), el('h3', {}, 'Or be the host'), s && el('button', { className: 'btn', on: () => { play(s); host(); } }, 'Host my saved game', el('small', {}, WATCHES[s.watch].n)), el('button', { className: 'btn', on: () => pick('host') }, 'Host a new game'), el('p', {}, 'You get a code to share. Up to three friends can join, and you say yes to each one. They can come and go, and their hero is kept for them.')]));
}

// ---------------- into a game ----------------
function play(s) {
  for (const h of [...s.heroes]) if (h.slot) { const m = new Sim(s); m.removeHero(h.slot); } G.sim = new Sim(s); G.mode = 'play'; G.me = G.sim.hero(0); if (SAVE.name) G.me.name = SAVE.name; SAVE.cls = G.me.cls; enter();
}
function enter() { G.slot = G.me.slot; G.job = null; G.offer = null; G.combo = 0; G.lostUp = false; G.seen = S().killed; view.cine = 0; view.pan = [0, 0]; view.look.set(G.me.x, 0, G.me.z); B.classList.remove('title'); $('hud').hidden = false; $('feed').textContent = ''; screen(null); view.mood(WATCHES[S().watch].sky); view.clean(); save(); hud(true); G.tipT = 0; }
const stop = () => !!(G.menu || G.offer && !$('cards').hidden && solo());

// ---------------- together ----------------
const net = new Net({
  say: t => G.mode === 'title' ? wait(t) : toast(t), shout: t => toast(t), off: t => { toast(t); if (G.mode === 'title') friends(net.want); roomTag(); },
  room(first) { roomTag(); if (first) $('toast').hidden = true; if (net.host) { if (first) { G.menu = null; roomSheet(); } return; } if (first) { G.mode = 'join'; wait('Walking up to the gate…'); } },
  joined(m) { const g = G.sim, he = m.hello || {}; if (he.v !== VERSION) { toast(m.name + ' has another version of the game'); net.send({ t: 'kick', slot: m.slot }); return; } const key = typeof he.key === 'string' && /^[a-z0-9]{8,24}$/.test(he.key) ? 'g' + he.key : 'g' + m.slot, h = g.addHero(clamp(m.slot | 0, 1, 3), String(m.name || 'Friend').slice(0, 14), he.cls, key); h.remote = true; h.tx = h.x; h.tz = h.z; h.tf = h.face; g.say(h.name + ' has come to help', 1); },
  ask(m) { const d = el('div', {}, el('p', {}, el('b', {}, String(m.name || 'Someone').slice(0, 14)), ' wants to join'), el('div', { className: 'two' }, el('button', { className: 'btn go c', on: () => { net.send({ t: 'admit', id: m.id }); done(); } }, 'Let them in'), el('button', { className: 'btn c', on: () => { net.send({ t: 'deny', id: m.id }); done(); } }, 'No thanks'))), done = () => { d.remove(); G.asks.delete(m.id); }; G.asks.set(m.id, d); $('asks').append(d); sound.play(['lvl']); }, askGone(id) { G.asks.get(id)?.remove(); G.asks.delete(id); },
  left(slot) { const h = G.sim.hero(slot); if (h) { G.sim.say(h.name + ' has left'); G.sim.removeHero(slot); } }, away(slot, a) { const h = G.sim.hero(slot); if (h) { h.away = a; if (a) { h.act = 0; G.sim.say(h.name + ' lost connection'); } } },
  input(m) { const h = G.sim.hero(m.slot); if (!h || !h.remote) return; if ((m.w | 0) !== h.warp || ![m.x, m.z, m.f].every(Number.isFinite)) return; h.tx = clamp(m.x, -60, 60); h.tz = clamp(m.z, -60, 60); h.tf = clamp(m.f, -9, 9); h.act = m.a ? 1 : 0; },
  cmd(slot, c) { const h = G.sim.hero(slot); if (!h || !c) return; if (c.do === 'chat') return call(h, c.i); G.sim.cmd(h, c); },
  state(s) { const M = readState(G.M, s, performance.now()); if (!M) { net.leave(); return toast('Your friend has another version of the game. Refresh the page and try again'); } G.M = M; const me = M.heroes.find(h => h.slot === net.slot); if (!me) { G.me = null; return; }
    const now = performance.now(); if (me !== G.me || me.nwarp !== me.warp || me.fresh) { me.x = me.tx; me.z = me.tz; me.face = me.tf; me.warp = me.nwarp; me.dashT = 0; me.dash = me.nd; me.sp = me.ns; G.job = null; } if (now - G.lastDash > 600) me.dash = me.nd; if (now - G.lastSpec > 600) me.sp = me.ns; G.me = me; if (!G.gs || G.gs.S !== M) G.gs = new Sim(M);
    if (G.mode === 'join') { G.mode = 'guest'; enter(); } for (const e of Array.isArray(s.fx) ? s.fx.slice(0, 260) : []) if (Array.isArray(e)) try { happen(e, true); } catch (x) { console.warn(x); } },
  to() { }, end(why, guest) { for (const d of G.asks.values()) d.remove(); G.asks.clear(); roomTag(); if (guest || G.mode === 'join') { G.M = null; G.gs = null; title(); } else if (G.sim) for (const h of [...G.sim.S.heroes]) if (h.slot) G.sim.removeHero(h.slot); if (why) toast(why); },
});
const host = () => { if (net.state !== 'off') return; net.hostGame(SAVE.name || G.me.name); };
function join(code) { net.want = code; save(); G.mode = 'title'; wait('Knocking on the gate…'); net.joinGame(code, SAVE.name || HEROES[SAVE.cls].name, { cls: SAVE.cls, key: SAVE.id }); }
function wait(t) { G.menu = () => { }; screen(sheet('Joining', null, [el('p', {}, t), el('button', { className: 'btn c', on: () => { net.leave(); G.mode = 'title'; if (!G.sim) attract(); home(); } }, 'Never mind')])); }
function roomTag() { const r = $('room'); r.hidden = !together(); r.replaceChildren('Room', el('b', {}, net.code)); }
const invite = () => { const q = new URLSearchParams(location.search).get('server'); return location.origin + location.pathname + '?join=' + net.code + (q ? '&server=' + encodeURIComponent(q) : ''); };
function roomSheet() {
  if (!together()) return; G.menu = resume; const b = el('button', { className: 'btn go c', on: async () => { const u = invite(); try { if (navigator.share && B.classList.contains('touch')) await navigator.share({ title: 'The Last Tower Lite', text: 'Help me hold the wall. Code: ' + net.code, url: u }); else { await navigator.clipboard.writeText(u); b.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') b.textContent = u; } } }, 'Share an invite link');
  screen(sheet(net.host ? 'Your room' : net.hostName + '’s room', resume, [el('p', { className: 'bigcode' }, net.code), el('p', { style: 'text-align:center' }, net.host ? 'Friends type this code under “Play with friends”. You let each one in.' : 'Friends can join with this code too.'), b, el('div', {}, S().heroes.map(h => el('div', { className: 'row', style: 'grid-template-columns:14px 1fr auto;min-height:44px' }, el('i', { style: `width:14px;height:14px;border-radius:50%;background:${SEATS[h.slot]}` }), el('span', {}, `${h.name} · ${HEROES[h.cls].name}`), net.host && h.slot ? el('button', { className: 'btn', style: 'min-height:40px;width:auto', on: () => { net.send({ t: 'kick', slot: h.slot }); setTimeout(() => { if (G.menu === resume) roomSheet(); }, 400); } }, 'Send home') : ''))), el('button', { className: 'btn c', on: resume }, 'Back to the wall')]));
}
const CALLS = ['Help me!', 'Ladder!', 'To the gate!', 'Nice squash!', 'Build something!'], call = (h, i) => { const t = CALLS[i | 0]; if (t && !(G.sim.S.clock - (h.callT || -9) < 1.5)) { h.callT = G.sim.S.clock; G.sim.say(h.name + ': ' + t, 1); } };

/** Ask the rules for something: straight away here, or by way of the host. */
function cmd(c) {
  const me = G.me; if (!me || !S()) return false; if (G.mode === 'play') return c.do === 'chat' ? call(me, c.i) : G.sim.cmd(me, c);
  if (G.mode !== 'guest') return false; if (me.down > 0 && c.do !== 'pick') return false; const now = performance.now();
  if (c.do === 'dash') { if (me.dash > 0) return false; let l = hyp(c.x, c.z), x = c.x, z = c.z; if (l < .01) { x = Math.sin(me.face); z = Math.cos(me.face); l = 1; } c = { do: 'dash', x: x / l, z: z / l }; me.dash = G.gs.stat(me).dashCd; me.dashT = DASH.time; me.dvx = c.x * DASH.v; me.dvz = c.z * DASH.v; me.face = Math.atan2(c.x, c.z); G.lastDash = now; const e = ['dash', me.x, me.z, me.slot]; view.play(e, G.M, me); sound.play(e, me); tell(); }
  if (c.do === 'special') { if (me.sp > 0) return false; me.sp = G.gs.stat(me).spCd; G.lastSpec = now; } net.send({ t: 'cmd', c }); return true;
}
const tell = () => { const m = G.me; if (m && G.mode === 'guest') net.send({ t: 'in', x: Math.round(m.x * 100) / 100, z: Math.round(m.z * 100) / 100, f: Math.round(m.face * 100) / 100, w: m.warp, a: m.act ? 1 : 0 }); };

// ---------------- hands ----------------
const input = new Input(cv, {
  dash: (x, z) => { G.job = null; cmd({ do: 'dash', x, z }); }, stick: () => { G.job = null; view.pan = [0, 0]; }, zoom: k => { view.zoom = SAVE.set.zoom = clamp(view.zoom * k, .55, 1.7); }, pan: (x, y) => { const k = .034 * view.zoom; view.pan[0] = clamp(view.pan[0] - x * k, -26, 26); view.pan[1] = clamp(view.pan[1] - y * k * 1.2, -26, 26); }, tap, pad: i => { if (stop() || G.menu) { if (G.offer && !G.menu && i < 4) take([1, 2, 0, -1][i]); return; } if (i === 0) big(); else if (i === 1 || i === 7) cmd({ do: 'dash', x: input.dir()[0], z: input.dir()[1] }); else if (i === 2 || i === 5) cmd({ do: 'special' }); else if (i === 3) cmd({ do: 'horn' }); else if (i === 9) pause(); },
  key(k, menu) {
    if (k === 'Escape') { if (G.menu) G.menu(); else if (G.mode === 'play' || G.mode === 'guest') pause(); return; } const n = /^(Digit|Numpad)([1-9])$/.exec(k); if (n && G.offer && !G.menu) return take(n[2] - 1); if (menu) { if (n) $('screen').querySelectorAll('.opt')[n[2] - 1]?.click(); return; }
    if (k === 'Space' || k === 'KeyE') big(k === 'KeyE'); else if (k === 'KeyQ' || k === 'KeyF') cmd({ do: 'special' }); else if (k === 'KeyH') cmd({ do: 'horn' }); else if (k === 'KeyP') pause(); else if (k === 'KeyT' && together()) calls(); else if (k === 'KeyC') view.pan = [0, 0];
  },
}); input.live = () => (G.mode === 'play' || G.mode === 'guest') && !G.menu && !(G.offer && solo()) && !!G.me;
const rules = () => G.mode === 'guest' ? G.gs : G.sim;
/** What the big button does right now. In the thick of it, the big move comes before the builders' work. */
function can() { const m = rules(), me = G.me; if (!m || !me) return null; const c = m.can(me); if (!c) return null; if (c.k === 'lad') return c; const s = S(); if (s.phase === 'fight') { let n = 0; for (const f of s.foes) if (!f.fly && hyp(f.x - me.x, f.z - me.z) < 4) n++; if (c.k === 'mend' ? n > 4 && s.segs[c.seg].hp > segMax(s, c.seg) * .35 : n > 1) return null; } return c; }
function big(only) { const c = can(); if (!c) { if (!only) cmd({ do: 'special' }); return; } if (c.k === 'lad') cmd({ do: 'kick' }); else if (c.k === 'pad') padSheet(c.p); else if (c.k === 'keep') keepSheet(); }
function tap(x, y) {
  const s = S(), me = G.me; if (!s || !me || me.down > 0) return; let [gx, gz] = view.ground(x, y), then = null; const K = MAP.keep; view.pan = [0, 0];
  if (hyp(gx, gz) > MAP.edge) { const l = hyp(gx, gz); gx *= MAP.edge / l; gz *= MAP.edge / l; } const p = PADS.findIndex(p => hyp(p.x - gx, p.z - gz) < 2), d = octD(gx, gz), k = octK(), t = lat(k, gx, gz), g = s.segs[k];
  if (p >= 0) { then = { k: 'pad', p }; const P = PADS[p], l = hyp(P.x, P.z); gx = P.x - P.x / l * 1.9; gz = P.z - P.z / l * 1.9; } else if (Math.abs(gx - K.x) < K.r + .5 && Math.abs(gz - K.z) < K.r + .5) { then = { k: 'keep' }; gx = clamp(me.x, K.x - 3, K.x + 3); gz = me.z < K.z ? K.z - K.r - 1.3 : K.z + K.r + 1.3; } else if (Math.abs(d - MAP.apo) < 1.6 && (g.hp < segMax(s, k) - 1 || g.lad)) { then = { k: g.lad ? 'lad' : 'mend', seg: k }; const o = octD(me.x, me.z) > MAP.apo ? 1.7 : -1.7;[gx, gz] = at(k, MAP.apo + o, g.lad ? g.lad.t : clamp(t, -5, 5)); }
  [gx, gz] = reachable(s, gx, gz); G.job = { p: route(s, me.x, me.z, gx, gz), then, t: 0, x: me.x, z: me.z }; view.mark(2, gx, gz, .9, '#ffe2a0', .9, .45, { grow: .3 });
}
/** Where the feet go this frame: stick, keys or the walk somebody tapped. */
function feet(me, dt) {
  let [x, z] = input.dir(), act = input.act() ? 1 : 0; if (x || z) { G.job = null; const k = Math.exp(-dt * 3); view.pan[0] *= k; view.pan[1] *= k; }
  const j = G.job; if (j) { if (me.down > 0) { G.job = null; return [0, 0, 0]; } if (j.p.length) { const [a, b] = j.p[0], l = hyp(a - me.x, b - me.z); if (l < (j.p.length > 1 ? .7 : .22)) j.p.shift(); else { const v = j.p.length > 1 ? 1 : Math.min(1, l / .5 + .25); x = (a - me.x) / l * v; z = (b - me.z) / l * v; } if ((j.t += dt) > .7) { if (hyp(me.x - j.x, me.z - j.z) < .25) j.p.length = 0; j.t = 0; j.x = me.x; j.z = me.z; } }
    if (!j.p.length) { const c = rules().can(me), t = j.then; if (!t || !c) G.job = null; else if (t.k === 'mend' && c.k === 'mend') act = 1; else { G.job = null; if (c.k === 'lad') cmd({ do: 'kick' }); else if (t.k === 'pad' && c.k === 'pad') padSheet(c.p); else if (t.k === 'keep' && c.k === 'keep') keepSheet(); else if (c.k === 'mend' && t.k !== 'pad' && t.k !== 'keep') G.job = { p: [], then: { k: 'mend' }, t: 0, x: 0, z: 0 }; } } }
  return [x, z, act];
}

// ---------------- what just happened ----------------
const WORDS = [[8, 'Splat!'], [15, 'Gorb jam!'], [30, 'Mind the mess!'], [50, 'Carpet of gorb!'], [80, 'The boots of legend!'], [120, 'Is anyone left?'], [200, 'Ridiculous!']];
function happen(e, far) {
  const s = S(), me = G.me, k = e[0]; if (far && k === 'dash' && me && e[3] === me.slot) return; view.play(e, s, me); if (G.mode === 'title') return; sound.play(e, me);
  if (k === 'k') { const kind = KINDS[e[1]]; if (!kind) return; SAVE.life.by[kind] = (SAVE.life.by[kind] || 0) + 1; SAVE.life.sq++; if (me && e[5] === me.slot) { G.combo++; G.comboT = 2.4; const c = $('combo'); c.firstChild.textContent = '×' + G.combo; const w = WORDS.findLast(w => G.combo >= w[0]); c.children[1].textContent = w ? w[1] : ''; if (G.combo >= 5) { c.classList.add('on'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } if (G.combo > SAVE.life.combo) SAVE.life.combo = G.combo; } }
  else if (k === 'say') feed(String(e[1]).slice(0, 120), e[2]); else if (k === 'lvl') feed('Level ' + (e[1] + 1), 1);
  else if (k === 'boss') { if (solo()) G.slow = .7; } else if (k === 'won') wonCard(e); else if (k === 'horn' && e[1] === 1) { view.mood(WATCHES[s.watch].sky); G.tip = 0; } else if (k === 'ouch' && me && e[1] === me.slot) { const v = $('veil'); v.style.transition = 'none'; v.style.opacity = SAVE.set.calm ? .25 : .55; void v.offsetWidth; v.style.transition = ''; v.style.opacity = 0; }
}
function feed(t, hot) { const f = $('feed'), p = el('p', { className: hot ? 'hot' : '' }, t); while (f.children.length > 3) f.firstChild.remove(); f.append(p); setTimeout(() => p.classList.add('old'), hot ? 4200 : 2800); setTimeout(() => p.remove(), hot ? 4800 : 3400); }

// ---------------- level up cards ----------------
let offerAt = 0;
function cards() {
  const me = G.me, o = me?.offer, C = $('cards'); if (!o || G.menu || G.mode === 'title' || S().phase === 'lost') { if (!C.hidden) C.hidden = true; if (!o) G.offer = null; return; } const key = o.join() + me.pend; if (G.offer === key) { C.hidden = false; return; } if (G.pickT && performance.now() - G.pickT < 900 && G.offer === null && G.pickK === key) return; G.offer = key; offerAt = performance.now(); C.hidden = false; const live = !solo(); C.classList.toggle('live', live); if (!live) input.clear();
  C.replaceChildren(el('h2', {}, me.pend > 1 ? `Learn something new (${me.pend} left)` : 'Learn something new'), el('div', {}, o.map((k, i) => { const b = BOONS[k], n = me.boons[k] || 0; return el('button', { className: 'boon', on: () => take(i) }, icon(b.i), el('b', {}, b.n), el('span', {}, b.d), !live && el('small', {}, n ? `You have ${n} of ${b.max}` : `Press ${i + 1}`)); })));
}
function take(i) { if (!G.offer || !G.me?.offer || !G.me.offer[i] || performance.now() - offerAt < 280) return; G.pickK = G.offer; G.pickT = performance.now(); G.offer = null; $('cards').hidden = true; cmd({ do: 'pick', i }); if (G.mode === 'guest') G.me.offer = null; cv.focus({ preventScroll: true }); }

// ---------------- sheets ----------------
const resume = () => screen(null);
function padSheet(i) {
  const s = S(), p = s.pads[i]; G.menu = resume; const where = SIDES[PADS[i].k], L = [];
  const opt = (k, lv) => { const b = BUILDS[k], c = buildCost(k, lv); return el('button', { className: 'opt', disabled: s.iron < c, on: () => { cmd({ do: 'build', p: i, k }); resume(); } }, icon(k), el('div', {}, el('b', {}, lv ? `${b.n}, level ${lv + 1}` : b.n), el('span', {}, lv ? ['', 'Hits harder and faster.', 'As good as it gets.'][lv] : b.d)), el('em', {}, c + ' iron')); };
  if (!p.k) for (const k in BUILDS) L.push(opt(k, 0)); else { if (p.lv < 3) L.push(opt(p.k, p.lv)); else L.push(el('p', {}, 'This one is as good as it gets.')); let v = 0; for (let l = 0; l < p.lv; l++) v += buildCost(p.k, l); L.push(el('button', { className: 'btn', on: () => { cmd({ do: 'sell', p: i }); resume(); } }, 'Take it down', el('small', {}, `get ${Math.round(v * .6)} iron back`))); }
  screen(sheet(p.k ? BUILDS[p.k].n : `Build by the ${where}`, resume, [el('p', {}, 'You have ', el('b', {}, Math.floor(s.iron) + ' iron'), '. Squash gorbs to get more.'), ...L]));
}
function keepSheet() { const s = S(); G.menu = resume; screen(sheet('The keep', resume, [el('p', {}, 'You have ', el('b', {}, Math.floor(s.iron) + ' iron'), '. What you buy here lasts.'), ...Object.entries(UPGRADES).map(([k, u]) => { const l = s.up[k], full = l >= u.max, c = full ? 0 : u.cost(l); return el('button', { className: 'opt', disabled: full || s.iron < c, on: () => { cmd({ do: 'up', k }); setTimeout(() => { if (G.menu === resume) keepSheet(); }, G.mode === 'guest' ? 260 : 0); } }, icon({ walls: 'wall', fire: 'fire' }[k] || k), el('div', {}, el('b', {}, `${u.n} ${l}/${u.max}`), el('span', {}, u.d)), el('em', {}, full ? 'Full' : c + ' iron')); })])); }
const SIDES = ['north gate', 'north-east wall', 'east gate', 'south-east wall', 'south gate', 'south-west wall', 'west gate', 'north-west wall'];
function pause() { const s = S(); G.menu = resume; const guest = G.mode === 'guest'; screen(sheet(solo() ? 'Paused' : 'Menu', resume, [el('button', { className: 'btn go c', on: resume }, 'Back to the wall'), together() ? el('button', { className: 'btn', on: roomSheet }, 'Room and invite', el('small', {}, net.code)) : el('button', { className: 'btn', on: () => { resume(); host(); } }, 'Let friends join', el('small', {}, 'Host with a code')), together() && el('button', { className: 'btn', on: calls }, 'Call out'), el('div', { className: 'two' }, el('button', { className: 'btn', on: () => help(pause) }, 'How to play'), el('button', { className: 'btn', on: () => settings(pause) }, 'Settings')), el('button', { className: 'btn', on: () => { if (net.state !== 'off') net.leave(); if (G.mode !== 'title') title(); } }, guest ? 'Leave the room' : 'Save and go to the title', el('small', {}, guest ? 'Your hero is kept here for you' : together() ? 'Closes the room' : '')), el('p', {}, `Year ${year(s)} · ${WATCHES[s.watch].n} · ${num(s.killed)} squashed this game`)])); }
function calls() { G.menu = resume; screen(sheet('Call out', resume, CALLS.map((t, i) => el('button', { className: 'opt', on: () => { cmd({ do: 'chat', i }); resume(); } }, el('b', { style: 'text-align:center;color:var(--gold)' }, i + 1), el('b', {}, t), '')))); }
function help(back) { G.menu = back; const K = (a, b) => [el('dt', {}, a), el('dd', {}, b)]; screen(sheet('How to play', back, [el('p', {}, 'Gorbs want to put out the fire on the keep. Do not let them. Your weapon swings by itself: you do the walking, the dashing and the building.'), el('h3', {}, 'Touch'), el('dl', { className: 'keys' }, K('Drag', 'walk'), K('Tap', 'walk there, build, or mend'), K('Flick', 'dash, and squash whatever is in the way'), K('Two fingers', 'look around and zoom'), K('Big button', 'your big move, or the job in front of you. Hold it to mend')), el('h3', {}, 'Keys'), el('dl', { className: 'keys' }, K('WASD', 'walk'), K('Shift', 'dash'), K('Space', 'big button. Hold it to mend'), K('Q', 'big move'), K('H', 'sound the horn and start early'), K('Wheel', 'zoom'), K('Right drag', 'look around')), el('p', {}, 'Squashed gorbs drop iron. Spend it on the stone circles by the walls, and at the keep.')])); }
let eraseT = 0;
function settings(back) {
  G.menu = back; const R = (t, n) => el('label', { className: 'row' }, t, n), range = (v, f) => { const i = el('input', { type: 'range', min: 0, max: 1, step: .05, value: v }); i.oninput = () => { f(+i.value); sound.set(SAVE.set.vol, SAVE.set.mus); }; i.onchange = () => sound.play(['build']); return i; }, row = (t, n) => el('div', { className: 'row' }, t, n); const fs = el('button', { className: 'btn c', type: 'button', on: async () => { try { if (DOC.fullscreenElement) await DOC.exitFullscreen(); else await DOC.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { toast('This browser has no full screen for games. On a phone, add the page to your Home Screen'); } } }, 'Full screen');
  const er = el('button', { className: 'btn', on: () => { if (performance.now() - eraseT > 4000) { eraseT = performance.now(); er.textContent = 'Tap again to erase everything'; setTimeout(() => er.textContent = 'Start over', 4000); return; } erased = true; try { localStorage.removeItem(KEY); } catch { } location.reload(); } }, 'Start over');
  screen(sheet('Settings', back, [R('Sounds', range(SAVE.set.vol, v => SAVE.set.vol = v)), R('Music', range(SAVE.set.mus, v => SAVE.set.mus = v)), row('Picture', seg(SAVE.set.q, [['low', 'Fast'], ['auto', 'Auto'], ['high', 'Best']], q => { SAVE.set.q = q; remake(); })), row('Screen shake', seg(SAVE.set.calm, [[0, 'On'], [1, 'Off']], v => SAVE.set.calm = v)), nameRow(), el('div', { className: 'two' }, fs, el('a', { className: 'btn c', href: '/' }, 'More games')), G.mode === 'title' && er]));
}
/** Picture quality is set when the picture is made, so save, start the page again, and come back to the same moment. */
function remake() { save(); if (together()) return toast('The new picture setting starts next time'); try { sessionStorage.setItem('ltl-back', G.mode === 'play' ? 'play' : 'title'); } catch { } location.reload(); }
function book(back) { G.menu = back; const pics = portraits(), by = SAVE.life.by; screen(sheet('Gorb book', back, [el('p', {}, el('b', {}, num(SAVE.life.sq)), ' squashed. Best run of squashes: ', el('b', {}, '×' + num(SAVE.life.combo)), '.'), el('div', { className: 'guide' }, KINDS.map(k => { const n = by[k] || 0; return el('div', { className: n ? '' : 'no' }, el('img', { src: pics['f_' + k] || '', alt: '', loading: 'lazy' }), el('b', {}, n ? FOES[k].n : '???'), el('span', {}, n ? BOOK[k] : 'Not met yet.'), n ? el('em', {}, num(n) + ' squashed') : ''); }))], true)); }
const year = s => WATCHES[s.watch].y + 500 * s.loop;

// ---------------- between watches ----------------
function wonCard(e) {
  const [, w, kills, pay, last, y, loop] = e, L = SAVE.life; if (loop * 12 + w + 1 > L.loop * 12 + L.best) { L.best = w + 1; L.loop = loop; } if (last) L.wins++; save(); view.mood(WATCHES[S().watch]?.sky || 'dawn'); feed(`${WATCHES[w]?.n} is over. ${num(kills)} squashed, ${pay} iron`, 1);
  if (last) { G.menu = resume; const next = () => { resume(); feed('The years roll on. They are coming back, and there are more', 1); }; screen(sheet('The river turned back', next, [el('p', {}, `Year ${num(y)}. The water is going down, the wall is standing and the fire is still lit. Five hundred years, one tower, and a truly upsetting number of gorbs.`), stats(), pcCard('That was the small one', 'The Last Tower on PC has the whole siege: more ages, more warlords and the story behind the fire. Free tester build for Windows.'), el('button', { className: 'btn go c', on: next }, 'Keep watch: 500 more years'), solo() && el('button', { className: 'btn c', on: title }, 'Rest')])); }
}
function stats() { const s = S(), me = G.me; return el('div', { className: 'stats' }, el('div', {}, el('b', {}, num(s.killed)), 'squashed'), el('div', {}, el('b', {}, num(me?.kills || 0)), 'by you'), el('div', {}, el('b', {}, '×' + num(SAVE.life.combo)), 'best run')); }
function lost() {
  G.lostUp = true; G.menu = () => { }; const guest = G.mode === 'guest', s = S(); screen(sheet('The fire is out', null, [el('p', {}, `Year ${year(s)}, ${WATCHES[s.watch].n}. The keep went dark, for now. Somebody always comes back to light it again.`), stats(), guest ? el('p', {}, net.hostName + ' can light the fire again. Hang on.') : el('button', { className: 'btn go c', on: () => { retry(G.sim.S); G.lostUp = false; resume(); save(); feed('The fire is lit again. Same watch, stronger walls', 1); } }, 'Light it again'), el('p', { style: 'text-align:center;font-size:15px' }, guest ? '' : 'You keep everything you built and learned, and get 25 iron.'), pcCard('Want a bigger wall?', 'The full game for Windows is a free download.'), el('button', { className: 'btn c', on: () => { if (net.state !== 'off') net.leave(); if (G.mode !== 'title') title(); } }, guest ? 'Leave the room' : 'Back to the title')]));
}

// ---------------- what the screen says ----------------
const TIPS = [
  [() => 'Walk: ' + (T() ? 'drag anywhere, or tap a spot' : 'WASD, or click a spot'), s => (G.walked || 0) > 6], [() => 'Dash: ' + (T() ? 'flick your thumb' : 'press Shift') + '. Dashing squashes gorbs', () => (G.dashed || 0) > 1], [() => 'Walk to a stone circle and ' + (T() ? 'tap the big button' : 'press Space') + ' to build', s => s.pads.some(p => p.k)],
  [() => 'Your big move is ready: ' + (T() ? 'the big button' : 'Space'), () => G.used], [() => 'A wall is cracking. Stand by it and hold ' + (T() ? 'the big button' : 'Space') + ' to mend', () => G.mended],
]; const T = () => B.classList.contains('touch') || !matchMedia('(hover:hover)').matches;
function tips(dt) {
  const s = S(), me = G.me, t = $('tip'); if (SAVE.tips >= TIPS.length || !me) { if (!t.hidden) t.hidden = true; return; } if (me.going) G.walked = (G.walked || 0) + dt * 6; if (me.dashT > 0 && !G.wasD) G.dashed = (G.dashed || 0) + 1; G.wasD = me.dashT > 0; if (me.sp > 0) G.used = 1; if (me.mend > 0) G.mended = (G.mended || 0) + dt > .8 ? 1 : (G.mended || 0) + dt; const i = SAVE.tips, q = TIPS[i];
  if (i === 4 ? G.mended === 1 : q[1](s)) { SAVE.tips++; G.tipT = 0; t.hidden = true; return; } G.tipT = (G.tipT || 0) + dt; const ok = i === 2 ? s.iron >= 35 : i === 3 ? me.sp <= 0 && s.phase === 'fight' && s.foes.some(f => hyp(f.x - me.x, f.z - me.z) < 6) : i === 4 ? s.segs.some((g, k) => g.hp < segMax(s, k) * .7) : true; const show = ok && G.tipT > .8 && !G.menu; if (t.hidden === show) t.hidden = !show; if (show && t.textContent !== q[0]()) t.textContent = q[0]();
}
const set = (n, k, v) => { if (n[k] !== v) n[k] = v; }, bar = (n, v) => { v = clamp(v, 0, 1).toFixed(3); if (n._v !== v) { n._v = v; n.style.width = v * 100 + '%'; } };
let hudT = 0; const mini = $('mini').getContext('2d'), fireU = $('fire').querySelector('u'), hpI = $('me').querySelector('.hp'), xpU = $('me').querySelector('.xp u'), ironB = $('iron').querySelector('b'), D = Object.fromEntries(['bBig', 'bDash', 'bSpec', 'where', 'when', 'heir', 'lvl', 'horn', 'boss', 'mates', 'combo'].map(k => [k, $(k)]));
function hud(now) {
  const s = S(), me = G.me; if (!s || !me) return; const m = rules(), st = m.stat(me), W = WATCHES[s.watch];
  { const c = can(), k = c ? c.k : 'spec', b = D.bBig; if (b._k !== k) { b._k = k; b.classList.toggle('do', !!c); b.querySelector('use').setAttribute('href', '#i-' + (c ? { lad: 'kick', mend: 'mend', pad: 'build', keep: 'garrison' }[k] : SPEC[me.cls])); b.querySelector('span').textContent = { lad: 'Kick', mend: 'Mend', pad: 'Build', keep: 'Keep', spec: '' }[k]; b.setAttribute('aria-label', { lad: 'Kick the ladder off', mend: 'Hold to mend the wall', pad: 'Build here', keep: 'Spend iron at the keep', spec: HEROES[me.cls].sp1 }[k]); } const w = v => clamp(v, 0, 1).toFixed(3), W2 = (n, v) => { v = w(v); if (n._w !== v) { n._w = v; n.style.setProperty('--w', v); } }; W2(b, c ? 0 : me.sp / st.spCd); W2(D.bSpec, me.sp / st.spCd); W2(D.bDash, me.dash / st.dashCd); set(D.bSpec, 'hidden', !c); }
  hpI.classList.toggle('low', me.hp < st.hp * .35); bar(hpI.firstChild, me.hp / st.hp); set(hpI.children[1], 'textContent', me.down > 0 ? (s.heroes.length > 1 ? `down, ${Math.ceil(me.down)} s` : `next hero in ${Math.ceil(me.down)}`) : `${Math.ceil(me.hp)} / ${Math.round(st.hp)}`); hudT -= 1; if (!now && hudT > 0) return; hudT = 6;
  if (D.bSpec._c !== me.cls) { D.bSpec._c = me.cls; D.bSpec.querySelector('use').setAttribute('href', '#i-' + SPEC[me.cls]); D.bBig._k = ''; }
  set(D.where, 'textContent', W.n); const mus = m.muster ? m.muster() : 22; set(D.when, 'textContent', `Year ${year(s)} · ` + (s.phase === 'muster' ? `the Host in ${Math.max(0, Math.ceil(mus - s.t))}` : s.phase === 'fight' ? (s.lordOut ? 'the last push' : `hold ${Math.max(0, Math.ceil(W.len - s.t))} s`) : 'they run!'));
  bar(fireU, s.fire / fireMax(s)); $('fire').classList.toggle('low', s.fire < fireMax(s) * .35); set(ironB, 'textContent', String(Math.floor(s.iron))); set(D.heir, 'textContent', me.heir); set(D.lvl, 'textContent', `${HEROES[me.cls].name} ${s.lvl + 1}`); bar(xpU, s.xp / needXp(s.lvl));
  const hn = s.phase === 'muster' && s.t < mus - 3.2 && !G.menu && $('cards').hidden; set(D.horn, 'hidden', !hn); if (hn) set(D.horn.children[1], 'textContent', `Ready? Sound the horn`);
  const bosses = s.foes.filter(f => FOES[f.k].boss).slice(0, 3), key = bosses.map(f => f.id).join(); if (D.boss._k !== key) { D.boss._k = key; D.boss.hidden = !key; D.boss.replaceChildren(...bosses.map(f => el('div', {}, el('b', {}, f.lord ? LORDS[f.lord].n : FOES[f.k].n), el('i', {}, el('u', {}))))); } bosses.forEach((f, i) => bar(D.boss.children[i].querySelector('u'), f.hp / f.max));
  const pals = s.heroes.filter(h => h !== me), pk = pals.map(h => h.slot + h.name + h.cls).join(); if (D.mates._k !== pk) { D.mates._k = pk; D.mates.replaceChildren(...pals.map(h => { const d = el('div', {}, el('span', {}, ''), el('i', {}, el('u', {}))); d.style.setProperty('--c', SEATS[h.slot]); return d; })); } pals.forEach((h, i) => { const d = D.mates.children[i]; set(d.firstChild, 'textContent', h.name + (h.away ? ' (lost connection)' : h.down > 0 ? ' is down!' : '')); bar(d.querySelector('u'), h.hp / m.stat(h).hp); });
  drawMini(s, me);
}
function drawMini(s, me) {
  const c = mini, k = 90 / 27; c.setTransform(1, 0, 0, 1, 90, 90); c.clearRect(-90, -90, 180, 180); c.fillStyle = '#4b3d2f'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, r = MAP.apo / Math.cos(Math.PI / 8) * k; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.fill(); c.fillStyle = '#9a98a2'; c.fillRect(-3.4 * k, .1 * k, 6.8 * k, 6.8 * k); c.fillStyle = '#ff9a4a'; c.beginPath(); c.arc(0, 3.5 * k, 4, 0, TAU); c.fill();
  for (let i = 0; i < 8; i++) { const g = s.segs[i], f = g.hp / segMax(s, i), [a, b] = at(i, MAP.apo * k, -5.6 * k), [x, y] = at(i, MAP.apo * k, 5.6 * k); c.lineWidth = SEG[i].gate ? 7 : 5; c.strokeStyle = f <= 0 ? '#ff3b26' : f < .35 ? '#ff8242' : f < .75 ? '#e8bb5c' : '#c9c7d0'; c.setLineDash(f <= 0 ? [4, 5] : []); c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); c.setLineDash([]); if (g.lad) { const [p, q] = at(i, (MAP.apo + 3) * k, g.lad.t * k); c.fillStyle = '#ff5a46'; c.fillRect(p - 4, q - 4, 8, 8); } if (s.pads[i].k) { c.fillStyle = '#6fb4ff'; c.fillRect(PADS[i].x * k - 3, PADS[i].z * k - 3, 6, 6); } }
  for (const f of s.foes) { const l = hyp(f.x, f.z), r = l > 25.5 ? 25.5 / l : 1, B2 = BIG.has(f.k) || FOES[f.k].boss; c.fillStyle = B2 ? '#ff4a36' : '#9fd050'; const w = B2 ? 8 : 3; c.fillRect(f.x * r * k - w / 2, f.z * r * k - w / 2, w, w); } for (const h of s.heroes) { c.fillStyle = SEATS[h.slot]; c.strokeStyle = '#fff'; c.lineWidth = h === me ? 3 : 1.5; c.beginPath(); c.arc(h.x * k, h.z * k, h === me ? 6 : 5, 0, TAU); c.fill(); c.stroke(); }
}
// names over friends, and arrows at the edge of the screen for trouble you cannot see
const tagP = []; function tags(s, me) {
  const L = [], w = innerWidth, h = innerHeight; for (const q of s.heroes) if (q !== me) { const [x, y, ok] = view.toScreen(q.x, 2.7, q.z); if (ok && x > 0 && x < w && y > 20 && y < h) L.push({ x, y: y - 18, t: q.name, c: SEATS[q.slot] }); else L.push({ far: q.down > 0 ? 'help' : 'heart', X: q.x, Z: q.z, c: SEATS[q.slot] }); }
  s.segs.forEach((g, k) => { if (g.lad) { const [x, z] = at(k, MAP.apo, g.lad.t); L.push({ far: 'lad', X: x, Z: z, c: '#ff8242', edge: 1 }); } }); if (s.phase === 'fight') for (const f of s.foes) if ((f.k === 'ram' || f.k === 'cata' || f.k === 'troll' || FOES[f.k].boss) && L.length < 11) L.push({ far: f.k === 'ram' || f.k === 'cata' ? 'stone' : 'skull', X: f.x, Z: f.z, c: '#ff5a46', edge: 1 });
  let n = 0; for (const q of L) { let e = tagP[n]; if (!e) { e = tagP[n] = el('div', {}); $('tags').append(e); } if (q.far) { let [x, y, ok] = view.toScreen(q.X, .5, q.Z); if (ok && x > 24 && x < w - 24 && y > 24 && y < h - 24) continue; let dx = q.X - view.look.x, dy = q.Z - view.look.z; const l = hyp(dx, dy) || 1; dx /= l; dy /= l; const a = w / 2 - 34, b = h / 2 - 34, k = Math.min(a / Math.max(.001, Math.abs(dx)), b / Math.max(.001, Math.abs(dy))) * .97; x = w / 2 + dx * k; y = h / 2 + dy * k; if (y > h - 210 && x > w - 230) x = w - 232; if (y > h - 130 && x < 280) x = 286; if (y < 140 && x < 300) y = 140; if (e._t !== q.far) { e._t = q.far; e.className = 'far'; e.replaceChildren(icon(q.far)); } e.style.setProperty('--a', Math.atan2(dy, dx) + 'rad'); e.style.setProperty('--c', q.c); e.style.transform = `translate(${x | 0}px,${y | 0}px)`; } else { if (e._t !== '_' + q.t) { e._t = '_' + q.t; e.className = ''; e.textContent = q.t; } e.style.color = q.c; e.style.transform = `translate(${q.x | 0}px,${q.y | 0}px) translateX(-50%)`; } if (e.hidden) e.hidden = false; n++; }
  for (; n < tagP.length; n++) if (!tagP[n].hidden) tagP[n].hidden = true;
}

// ---------------- time ----------------
let last = performance.now(), sendT = 0, fps = 60, fpsN = 0, cut = 0;
/** Move the world on. Runs from the screen's clock, or from a worker's when this tab is hidden and friends still need it. */
function advance(dt) {
  if (G.mode === 'title') { for (let t = dt; t > 0; t -= .034) { robots(); G.sim.step(Math.min(t, .034)); } const s = G.sim.S; for (const e of G.sim.fx) happen(e); G.sim.fx.length = 0; if (s.phase === 'muster' && s.t < 15 && s.t > 3) s.t = 21; if (s.phase === 'lost') attract(); return; }
  const me = G.me; if (G.mode === 'play') {
    const g = G.sim, [x, z, act] = stop() ? [0, 0, 0] : feet(me, dt); me.ix = x; me.iz = z; me.act = act; if (!stop() || !solo()) { let q = dt; if (G.slow > 0) { G.slow -= dt; q *= .3; } for (const h of g.S.heroes) if (h.away) h.inv = Math.max(h.inv, .5); for (let t = q; t > 1e-6; t -= .034) g.step(Math.min(t, .034)); }
    for (const e of g.fx) { happen(e); if (net.host && G.out.length < 240 && !(e[0] === 'hit' && G.out.length > 90)) G.out.push(e); } g.fx.length = 0; if (g.saved) { g.saved = false; save(); }
    if (net.host && together()) { if ((sendT -= dt) <= 0) { sendT = Math.max(-.05, sendT) + 1 / NET.hz; if (g.S.heroes.length > 1) net.send({ t: 'state', s: packState(g.S, G.out, ++net.seq) }); G.out = []; } } else G.out.length = 0;
  } else if (G.mode === 'guest' && G.M) {
    const M = G.M; glide(M, me, dt); if (me) { const [x, z, act] = stop() ? [0, 0, 0] : feet(me, dt); me.act = act; me.dash -= dt; me.sp -= dt; me.dashT -= dt; const x0 = me.x, z0 = me.z; if (me.down <= 0 && M.phase !== 'lost') { if (me.dashT > 0) moveHero(M, me, me.dvx * dt, me.dvz * dt); else { const l = hyp(x, z); if (l > .08) { const v = G.gs.speed(me) * Math.min(1, l); moveHero(M, me, x / l * v * dt, z / l * v * dt); me.face = Math.atan2(x, z); } } } me.going = hyp(me.x - x0, me.z - z0) > .4 * dt ? 1 : 0; if ((sendT -= dt) <= 0) { sendT = 1 / NET.inHz; tell(); } } }
}
function frame(now) {
  requestAnimationFrame(frame); if (!view || DOC.hidden) return; const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0, .1); input.pads(); try { advance(dt); } catch (e) { console.error(e); }
  const s = S(), me = G.me; if (!s) return; const t = Math.min(.05, stop() && solo() ? 0 : G.slow > 0 ? dt * .3 : dt); view.calm = SAVE.set.calm; view.frame(s, G.mode === 'title' ? null : me, t || 1e-5, { calm: SAVE.set.calm, big: s.lordOut && s.bossN > 0 });
  if (G.mode === 'play' || G.mode === 'guest') { if ((G.comboT -= t) <= 0 && G.combo) { G.combo = 0; $('combo').classList.remove('on'); } if (me) { sound.ear = [me.x, me.z]; hud(); cards(); tips(dt); tags(s, me); } if (s.phase === 'lost') { if (!G.lostUp && s.t > 2) lost(); } else if (G.lostUp) { G.lostUp = false; resume(); } sound.tick(clamp(s.foes.length / 190, 0, 1), s.phase === 'fight' || s.phase === 'rout'); } else sound.tick(0, false);
  // slow machines get fewer pixels before they get fewer frames
  if (raw < .5) { fps += (1 / Math.max(.004, raw) - fps) * .03; if (++fpsN > 150 && SAVE.set.q === 'auto' && cut < 3 && fps < 42) { fpsN = 0; cut++; const r = view.r; if (cut < 3) r.setPixelRatio(Math.max(.6, r.getPixelRatio() * .75)); else { r.shadowMap.autoUpdate = false; r.setPixelRatio(Math.max(.5, r.getPixelRatio() * .8)); } } }
}
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }))); w.onmessage = () => { if (!DOC.hidden || !together() || !view) return; const n = performance.now(), dt = clamp((n - last) / 1000, 0, .25); last = n; advance(dt); }; } catch { }

// ---------------- buttons ----------------
$('gear').onclick = pause; $('room').onclick = roomSheet; D.horn.onclick = () => cmd({ do: 'horn' });
const press = (n, f, hold) => { n.addEventListener('pointerdown', e => { e.preventDefault(); if (!input.live()) return; if (e.pointerType !== 'mouse') B.classList.add('touch'); try { n.setPointerCapture(e.pointerId); } catch { } if (hold) input.big = true; f(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) n.addEventListener(k, () => { if (hold) input.big = false; }); n.addEventListener('click', e => { if (!e.detail && input.live()) f(); }); };
press(D.bBig, () => big(), true); press(D.bDash, () => cmd({ do: 'dash', x: input.dir()[0], z: input.dir()[1] })); press(D.bSpec, () => cmd({ do: 'special' }));

if (!makeView()) $('load').lastChild.textContent = 'This browser could not start the 3D picture. Try another browser, or turn on hardware acceleration.';
else { if (!matchMedia('(hover:hover)').matches) B.classList.add('touch'); let back = null; try { back = sessionStorage.getItem('ltl-back'); sessionStorage.removeItem('ltl-back'); } catch { } title(); const code = (new URLSearchParams(location.search).get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), s = back === 'play' && saved(); if (s) { play(s); pause(); } else if (code) { history.replaceState(null, '', location.pathname + (new URLSearchParams(location.search).get('server') ? '?server=' + encodeURIComponent(new URLSearchParams(location.search).get('server')) : '')); friends(code); } requestAnimationFrame(frame); }
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.LTL = { G, SAVE, net, view: () => view, save, fps: () => fps, cmd, S, input, advance };
