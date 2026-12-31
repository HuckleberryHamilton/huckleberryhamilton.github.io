// The rules. No drawing in here: this runs on the host's screen (or alone), and in node for tests.
// Everything in `S` is plain data, so saving is JSON.stringify and loading is JSON.parse.
import { MAP, HEROES, BLOODS, isBlood, wed, gift, OLDBLOOD, CAPTIVES, CARTS, DASH, HEIRS, BOONS, BUILDS, UPGRADES, PADS, FOES, KINDS, BIG, LORDS, WATCHES, MUSTER, MUSTER1, ALIVE, DIFF, CROWD, BOSSHP, WALL_HP, GATE_HP, FIRE_HP, TAU } from './data.js';
import { hyp, clamp, wrap, SEG, octD, octK, lat, at, moveHero, route } from './geom.js';

const R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = L => L[R() * L.length | 0], r2 = v => Math.round(v * 100) / 100;
const HC = 2, HN = 72, HO = 72;                      // the crowd grid: cell size, cells a side, offset
const head = new Int32Array(HN * HN);
let next = new Int32Array(512);

export const segMax = (S, k) => Math.round((SEG[k].gate ? GATE_HP : WALL_HP) * (1 + .3 * S.up.walls));
export const fireMax = S => Math.round(FIRE_HP * (1 + .2 * S.up.fire));
export const needXp = l => Math.round(18 + l * 15 + l * l * 1.5);
export const buildCost = (k, lv) => BUILDS[k].cost[lv];

export function newRun(diff = 'normal', watch = 0) {
  const S = { v: 1, id: Math.random().toString(36).slice(2, 10), diff, watch, loop: 0, phase: 'muster', t: 0, clock: 0, iron: 50, xp: 0, lvl: 0, killed: 0, wk: 0, uid: 1, fire: FIRE_HP,
    segs: SEG.map(() => ({ hp: 0, lad: null })), pads: PADS.map(() => ({ k: '', lv: 0, cd: 0 })), up: { walls: 0, garrison: 0, smithy: 0, fire: 0 }, gcd: 0,
    heroes: [], benched: {}, foes: [], shots: [], pools: [], tele: [], food: [], corpses: [], spawn: [], lordOut: false, bossN: 0, deaths: 0, flood: 0, allies: [], caps: [], capT: 0 };
  S.segs.forEach((s, k) => s.hp = segMax(S, k)); return S;
}

export class Sim {
  constructor(S) { this.S = S; this.fx = []; this.saved = false; this.hash(); }
  get W() { return this.S.loop ? { ...WATCHES[this.S.watch], y: WATCHES[this.S.watch].y + 500 * this.S.loop } : WATCHES[this.S.watch]; }
  ev(...a) { if (this.fx.length < 220) this.fx.push(a); }
  say(t, hot) { this.ev('say', t, hot ? 1 : 0); }

  // ---------------- heroes ----------------
  addHero(slot, name, cls, keep, blood, un) {
    const S = this.S; if (!Object.hasOwn(HEROES, cls)) cls = 'warrior'; if (!isBlood(blood)) blood = OLDBLOOD[cls]; un = un ? 1 : 0; if (!un) { if (HEROES[cls].lock) cls = 'warrior'; if (/gorb/.test(blood)) blood = 'human'; }
    const old = keep && S.benched[keep + ':' + cls], h = { slot, name, cls, blood: old ? old.blood || blood : blood, un, next: null, out: 0, volT: 0, stepN: 0, key: keep || '', boons: old ? old.boons : {}, heir: old ? old.heir : pick(HEIRS), kills: old ? old.kills : 0, pend: 0, offer: null };
    if (old) delete S.benched[keep + ':' + cls];
    const p = MAP.start[slot] || MAP.start[0]; Object.assign(h, { x: p[0], z: p[1], face: Math.PI, going: 0, cd: 0, sp: 0, dash: 0, dashT: -1, dvx: 0, dvz: 0, swing: 0, spin: 0, down: 0, inv: 1.5, hurtT: 0, leech: 0, stoneT: 2, poison: 0, chill: 0, warp: 0, revive: 0, mend: 0, ix: 0, iz: 0 });
    h.hp = this.stat(h).hp; S.heroes = S.heroes.filter(q => q.slot !== slot); S.heroes.push(h); S.heroes.sort((a, b) => a.slot - b.slot);
    h.pend = Math.max(0, S.lvl - Object.values(h.boons).reduce((a, b) => a + b, 0)); this.offer(h); return h;
  }
  removeHero(slot) { const S = this.S, h = S.heroes.find(q => q.slot === slot); if (!h) return; if (h.key) S.benched[h.key + ':' + h.cls] = { boons: h.boons, heir: h.heir, kills: h.kills, blood: h.blood }; S.heroes = S.heroes.filter(q => q !== h); }
  hero(slot) { return this.S.heroes.find(q => q.slot === slot); }
  stat(h) {
    const C = HEROES[h.cls], b = h.boons, n = k => b[k] || 0, g = gift(h.blood);
    return { hp: Math.round(C.hp * (1 + g.hp)) + 30 * n('hide'), sp: C.sp * (1 + g.sp), dmg: C.dmg * (1 + g.dmg) * (1 + .2 * n('edge')) * (1 + .12 * this.S.up.smithy), cd: C.cd / (1 + g.cd) / (1 + .16 * n('hands')), crit: (C.crit || 0) + .12 * n('crit'), range: C.range * (1 + g.range) * (1 + (h.cls === 'warrior' ? .18 * n('reach') : 0)),
      dashCd: DASH.cd / (1 + g.dashCd) * Math.pow(.78, n('nimble')), dashD: DASH.dmg * (1 + g.dashD) * (1 + .5 * n('boots')) * (1 + .12 * this.S.up.smithy), dashR: DASH.r * (1 + .25 * n('boots')), spCd: C.spCd / (1 + g.spCd) * Math.pow(.82, n('horn')), burn: n('ember') };
  }
  offer(h) {
    if (h.offer || h.pend <= 0) return; const L = Object.keys(BOONS).filter(k => (h.boons[k] || 0) < BOONS[k].max && (!BOONS[k].c || BOONS[k].c === h.cls)), o = [];
    while (o.length < 3 && L.length) { const own = L.filter(k => BOONS[k].c), k = o.length === 0 && own.length && R() < .6 ? pick(own) : pick(L); o.push(k); L.splice(L.indexOf(k), 1); }
    if (o.length) h.offer = o; else h.pend = 0;
  }
  /** The next of the family takes over. Levels and lessons pass down; tricks that only the old calling could use come back as fresh choices. */
  succeed(h) {
    const n = h.next, was = h.cls, name = h.heir; h.next = null; if (n) { h.cls = n.cls; h.blood = n.blood; } if (h.cls !== was) { for (const k in h.boons) if (BOONS[k].c) delete h.boons[k]; h.offer = null; h.pend = Math.max(0, this.S.lvl - Object.values(h.boons).reduce((a, b) => a + b, 0)); h.sp = 0; this.offer(h); }
    do h.heir = pick(HEIRS); while (h.heir === name); h.hp = this.stat(h).hp; h.poison = h.chill = h.spin = h.stepN = 0; h.aimT = -9;
  }
  /** Everything a player can ask for, from a button here or from a friend's screen. */
  cmd(h, c) {
    const S = this.S; if (!h || !c) return false;
    if (c.do === 'pick') { const k = h.offer && h.offer[c.i | 0]; if (!k) return false; h.boons[k] = (h.boons[k] || 0) + 1; h.pend--; h.offer = null; if (k === 'hide') h.hp = Math.min(this.stat(h).hp, h.hp + 60); this.ev('boon', r2(h.x), r2(h.z), h.slot); this.offer(h); return true; }
    if (c.do === 'horn') { if (S.phase === 'muster' && S.t < this.muster() - 3) { S.t = this.muster() - 3; this.say(h.name + ' sounded the horn'); this.ev('horn'); return true; } return false; }
    if (c.do === 'heir') { const cls = Object.hasOwn(HEROES, c.cls) ? c.cls : h.cls, w = Object.hasOwn(BLOODS, c.wed) ? c.wed : 'same'; if (!h.un && (HEROES[cls].lock || BLOODS[w]?.lock) || S.phase === 'lost') return false;
      if (h.down > 0) { h.next = { cls, blood: wed(h.blood, w) }; if (S.heroes.length < 2) h.down = Math.min(h.down, .35); return true; }
      if (S.phase !== 'muster') return false; h.next = { cls, blood: wed(h.blood, w) }; this.succeed(h); this.ev('heir', h.slot); this.say(h.heir + ' takes up the watch', 1); return true; }
    if (h.down > 0 || S.phase === 'lost') return false;
    if (c.do === 'dash') { if (h.dash > 0) return false; let x = +c.x || 0, z = +c.z || 0, l = hyp(x, z); if (l < .01) { x = Math.sin(h.face); z = Math.cos(h.face); l = 1; } h.dash = this.stat(h).dashCd; h.dashT = DASH.time; h.dvx = x / l * DASH.v; h.dvz = z / l * DASH.v; h.hit = []; h.inv = Math.max(h.inv, DASH.time + .08); h.face = Math.atan2(x, z); this.ev('dash', r2(h.x), r2(h.z), h.slot); return true; }
    if (c.do === 'kick') { const q = this.can(h); if (!q || q.k !== 'lad') return false; const s = S.segs[q.seg], [x, z] = at(q.seg, MAP.apo + 1.3, s.lad.t); s.lad = null; this.ev('ladoff', q.seg, r2(x), r2(z)); for (const f of S.foes) if (f.st === 'climb' && f.k !== 'climber' && f.e === q.seg) { f.y = 0; this.hurt(f, 60, h, { squash: 1 }); f.st = 'out'; const p = at(q.seg, MAP.apo + 1.6, f.et); f.x = p[0]; f.z = p[1]; f.stun = 1.5; } return true; }
    if (c.do === 'special') return this.special(h);
    if (c.do === 'build') { const i = c.p | 0, P = PADS[i], p = S.pads[i]; if (!P || !Object.hasOwn(BUILDS, c.k) || hyp(h.x - P.x, h.z - P.z) > 4 || p.k && p.k !== c.k || p.lv >= 3) return false; const cost = buildCost(c.k, p.lv); if (S.iron < cost) return false; S.iron -= cost; p.k = c.k; p.lv++; p.cd = .5; this.ev('build', P.x, P.z, p.lv); this.say(h.name + (p.lv > 1 ? ' improved the ' : ' built ' + (/^[AO]/.test(BUILDS[c.k].n) ? 'an ' : 'a ')) + BUILDS[c.k].n.toLowerCase()); for (const q of S.heroes) moveHero(S, q, 0, 0); return true; }
    if (c.do === 'sell') { const i = c.p | 0, P = PADS[i], p = S.pads[i]; if (!P || !p.k || hyp(h.x - P.x, h.z - P.z) > 4) return false; let v = 0; for (let l = 0; l < p.lv; l++) v += buildCost(p.k, l); S.iron += Math.round(v * .6); S.pads[i] = { k: '', lv: 0, cd: 0 }; this.ev('boom', P.x, P.z, 1.5); return true; }
    if (c.do === 'up') { const U = Object.hasOwn(UPGRADES, c.k) && UPGRADES[c.k]; if (!U || !this.nearKeep(h) || S.up[c.k] >= U.max) return false; const cost = U.cost(S.up[c.k]); if (S.iron < cost) return false; S.iron -= cost; const was = S.segs.map((_, k) => segMax(S, k)), fm = fireMax(S); S.up[c.k]++; if (c.k === 'walls') S.segs.forEach((s, k) => s.hp = segMax(S, k)); if (c.k === 'fire') S.fire = Math.min(fireMax(S), S.fire + fireMax(S) - fm + fm / 3); this.ev('up'); this.say(h.name + ' paid for ' + U.n.toLowerCase()); void was; return true; }
    return false;
  }
  nearKeep(h) { const K = MAP.keep; return Math.abs(h.x - K.x) < K.r + 2.4 && Math.abs(h.z - K.z) < K.r + 2.4; }
  /** What the big button would do for this hero: {k:'mend',seg} | {k:'pad',p} | {k:'keep'} | null */
  can(h) {
    const S = this.S; if (h.down > 0) return null; const d = octD(h.x, h.z), k = octK(), t = lat(k, h.x, h.z);
    if (S.segs[k].lad && Math.abs(d - MAP.apo) < 3 && Math.abs(t - S.segs[k].lad.t) < 2.6) return { k: 'lad', seg: k };
    if (Math.abs(d - MAP.apo) < 3.4 && Math.abs(t) < MAP.half && S.segs[k].hp < segMax(S, k) - 1) return { k: 'mend', seg: k };
    for (let i = 0; i < 8; i++) if (hyp(h.x - PADS[i].x, h.z - PADS[i].z) < 2.7) return { k: 'pad', p: i };
    return this.nearKeep(h) ? { k: 'keep' } : null;
  }
  special(h) {
    const S = this.S, C = HEROES[h.cls]; if (h.sp > 0) return false; const s = this.stat(h); h.sp = s.spCd;
    if (h.cls === 'warrior') { h.spin = 1.7; h.spinT = 0; h.inv = Math.max(h.inv, .4); this.ev('spin', h.slot); }
    else if (h.cls === 'archer') { const [x, z] = this.densest(h.x, h.z, 16, 4) || [h.x + Math.sin(h.face) * 7, h.z + Math.cos(h.face) * 7]; S.pools.push({ id: S.uid++, k: 'rain', x, z, r: 4.2, t: 2.6, tick: 0, d: s.dmg * .75, slot: h.slot }); this.ev('rain', r2(x), r2(z)); }
    else if (h.cls === 'mage') { this.ev('nova', r2(h.x), r2(h.z), 7.5); this.near(h.x, h.z, 7.5, f => { this.hurt(f, s.dmg * 1.6, h, { ice: 3.2 }); }); }
    else if (h.cls === 'shadow') { h.stepN = 8; h.stepT = 0; h.seen = []; h.inv = Math.max(h.inv, .3); }
    else { this.ev('quake', r2(h.x), r2(h.z), 6); this.near(h.x, h.z, 6, f => { const a = f.x - h.x, c = f.z - h.z, l = hyp(a, c) || 1; this.hurt(f, s.dmg * 2.3, h, { kx: a / l * 9, kz: c / l * 9, stun: 1.6, squash: 1 }); }); h.inv = Math.max(h.inv, .5); }
    this.ev('shout', h.slot); void C; return true;
  }
  /** Shadowstep: out of one gorb's shadow and into the next. */
  shadowstep(h, s, dt) {
    h.inv = Math.max(h.inv, .3); if ((h.stepT -= dt) > 0) return; let b = null, bd = 1e9; this.near(h.x, h.z, 7.5, (f, a, c) => { if (f.fly || h.seen.includes(f.id) || !this.clear(f, h)) return; const d = hyp(a, c) - (BIG.has(f.k) || FOES[f.k].boss ? 3 : 0); if (d < bd) { bd = d; b = f; } });
    if (!b) { h.stepN = 0; h.inv = Math.max(h.inv, .5); return; } h.seen.push(b.id); h.stepN--; h.stepT = .1; const x0 = h.x, z0 = h.z, a = Math.atan2(b.x - h.x, b.z - h.z), r = FOES[b.k].r + .5; h.x = b.x + Math.sin(a) * r * .8; h.z = b.z + Math.cos(a) * r * .8; if (octD(h.x, h.z) > MAP.apo !== octD(x0, z0) > MAP.apo || hyp(h.x, h.z) > MAP.edge) { h.x = x0; h.z = z0; } moveHero(this.S, h, 0, 0); h.warp++; h.face = h.aim = a + Math.PI; h.aimT = this.S.clock; h.swing = .2;
    this.ev('step', r2(x0), r2(z0), r2(h.x), r2(h.z), h.slot); this.near(b.x, b.z, 1.5, f => this.hurt(f, s.dmg * (f === b ? 5 : 2.5), h, { stun: .5, burn: s.burn, slotHit: 1, heavy: 1 })); if (!h.stepN) h.inv = Math.max(h.inv, .5);
  }
  densest(x, z, range, rad) { let b = null, bs = 0; for (const f of this.S.foes) { if (f.fly || hyp(f.x - x, f.z - z) > range) continue; if (f.id % 3 && this.S.foes.length > 60) continue; let n = 0; this.near(f.x, f.z, rad, g => { n += BIG.has(g.k) || FOES[g.k].boss ? 5 : 1; }); if (n > bs) { bs = n; b = [f.x, f.z]; } } return b; }

  // ---------------- the crowd ----------------
  hash() { const F = this.S.foes; if (next.length < F.length) next = new Int32Array(F.length * 2); head.fill(-1); for (let i = 0; i < F.length; i++) { const f = F[i], c = clamp((f.x + HO) / HC | 0, 0, HN - 1) + HN * clamp((f.z + HO) / HC | 0, 0, HN - 1); next[i] = head[c]; head[c] = i; } }
  near(x, z, r, fn) { const F = this.S.foes, e = r + 2.6, x0 = clamp((x - e + HO) / HC | 0, 0, HN - 1), x1 = clamp((x + e + HO) / HC | 0, 0, HN - 1), z0 = clamp((z - e + HO) / HC | 0, 0, HN - 1), z1 = clamp((z + e + HO) / HC | 0, 0, HN - 1);
    for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) for (let i = head[a + HN * b]; i >= 0; i = next[i]) { const f = F[i]; if (!f || f.hp <= 0) continue; const dx = f.x - x, dz = f.z - z, q = r + FOES[f.k].r * (f.big || 1); if (dx * dx + dz * dz < q * q) fn(f, dx, dz); } }

  spawnFoe(k, x, z, o = {}) {
    const S = this.S, D = FOES[k], late = 1 + S.watch * .1 + S.watch * S.watch * .012 + S.loop * 2, B = D.boss ? BOSSHP[Math.max(1, S.heroes.length)] : BIG.has(k) ? 1 + (Math.max(1, S.heroes.length) - 1) * .5 : 1;
    const f = { id: S.uid = S.uid % 65000 + 1, k, x, z, y: 0, yaw: Math.atan2(-x, -z), hp: 0, max: 0, st: 'out', e: 0, et: 0, t: 0, cd: R() * D.cd, thk: R() * .4, vx: 0, vz: 0, kx: 0, kz: 0, ice: 0, burn: 0, bd: 0, stun: 0, atk: 0, sf: rnd(.88, 1.12), off: rnd(-4.6, 4.6), ...o };
    f.max = f.hp = Math.round(D.hp * late * B * DIFF[S.diff].hp * (o.hpx || 1)); octD(x, z); f.e = octK(); S.foes.push(f); return f;
  }
  hurt(f, d, h, o = {}) {
    if (f.hp <= 0) return; const D = FOES[f.k];
    if (f.k === 'echlin' && f.ward) { this.ev('clink', r2(f.x), r2(f.z)); return; }
    if (f.fly && !o.air) return; if (f.k === 'wagon' && !h) return; // only heroes break carts open
    if (f.k === 'shield' && o.shot && !(f.ice > 0) && !(f.stun > 0)) { const a = wrap(Math.atan2(o.sx, o.sz) + Math.PI - f.yaw); if (Math.abs(a) < 1.25) { d *= .2; this.ev('clink', r2(f.x), r2(f.z)); } }
    if (f.aura > 0) d *= .5; if (f.ice > 0) d *= 1.25;
    f.hp -= d; f.hit = .12; f.last = this.S.clock;
    if (o.ice) f.ice = D.boss || BIG.has(f.k) ? Math.max(f.ice, .5) : Math.max(f.ice, o.ice);
    if (o.stun && !D.boss) f.stun = Math.max(f.stun, BIG.has(f.k) ? o.stun * .3 : o.stun);
    if (o.burn) { f.burn = Math.max(f.burn, 2.6); f.bd = Math.max(f.bd, 5 * o.burn * (1 + this.S.watch * .06)); }
    if (o.kx || o.kz) { const p = D.kb * (h ? 1 + gift(h.blood).kb : 1); f.kx += o.kx * p; f.kz += o.kz * p; }
    if (f.hp <= 0) this.kill(f, h, o); else if (h && o.slotHit) this.ev('hit', r2(f.x), r2(f.z), o.heavy ? 1 : 0);
  }
  kill(f, h, o = {}) {
    const S = this.S, D = FOES[f.k]; f.hp = 0; f.dead = 1;
    const how = o.squash && !D.boss && !BIG.has(f.k) ? 1 : f.ice > 0 ? 2 : o.boom || BIG.has(f.k) ? 3 : 0;      // 1 flat, 2 shattered, 3 blown apart, 0 falls
    this.ev('k', KINDS.indexOf(f.k), r2(f.x), r2(f.z), how, h ? h.slot : -1, r2(clamp(f.kx + (o.kx || 0), -12, 12)), r2(clamp(f.kz + (o.kz || 0), -12, 12)), r2(f.y), r2(f.yaw));
    if (!o.quiet) { S.killed++; S.wk++; S.xp += D.xp; if (h) { h.kills++; const l = h.boons.leech; if (l && ++h.leech >= 4) { h.leech = 0; this.heal(h, 3 * l); } }
      let fe = R() < D.fe * DIFF[S.diff].iron * .6 / (1 + S.heroes.length * .15) ? 1 : 0; if (D.xp >= 6) fe = Math.ceil(D.xp / 2.2 * DIFF[S.diff].iron); if (D.boss) fe = 45; if (fe) { S.iron += fe; this.ev('fe', r2(f.x), r2(f.z), fe, h ? h.slot : -1); }
      if (R() < (D.xp >= 6 ? .5 : .012) && S.food.length < 12) S.food.push({ id: S.uid++, x: clamp(f.x, -36, 36), z: clamp(f.z, -36, 36), t: 25 });
      while (S.xp >= needXp(S.lvl)) { S.xp -= needXp(S.lvl); S.lvl++; for (const q of S.heroes) { q.pend++; this.offer(q); } this.ev('lvl', S.lvl); } }
    if (f.k === 'wagon') this.freed(f, h);
    if (f.k === 'sapper') this.tele(f.x, f.z, 3.4, o.boom ? .18 : .55, 'keg');
    if (f.k === 'troll' || f.k === 'giant') this.ev('thud', r2(f.x), r2(f.z), f.k === 'giant' ? 2 : 1);
    if (f.k === 'ladder' || f.k === 'ram') for (let i = 0; i < 3; i++) this.spawnFoe('grunt', f.x + rnd(-1, 1), f.z + rnd(-1, 1), { st: f.st });
    if (['grunt', 'torch', 'archer', 'shield', 'brute'].includes(f.k)) { S.corpses.push([f.x, f.z, S.clock]); if (S.corpses.length > 60) S.corpses.shift(); }
    if (D.boss) { S.bossN = Math.max(0, S.bossN - 1); this.say((f.lord ? LORDS[f.lord].n : D.n) + (f.k === 'golkar' ? ' is down!' : ' has been squashed!'), 1); this.ev('boss', r2(f.x), r2(f.z)); }
  }
  heal(h, n) { if (h.down > 0) return; if (h.poison > 0) n *= .4; h.hp = Math.min(this.stat(h).hp, h.hp + n); }
  hurtHero(h, d, f, any) {
    const S = this.S; if (h.down > 0 || h.inv > 0 || S.phase !== 'fight' && !any || S.phase === 'lost') return; if (!any && R() < gift(h.blood).dodge) { this.ev('dodge', h.slot); return; } d *= DIFF[S.diff].d * (1 + S.watch * .06 + S.loop * .6); h.hp -= d; h.hurtT = S.clock; this.ev('ouch', h.slot, r2(d));
    if (f && h.boons.thorns) this.hurt(f, 14 * h.boons.thorns, h, {});
    if (h.hp <= 0) { h.hp = 0; h.down = S.heroes.length > 1 ? 14 : 5; h.revive = 0; h.dashT = -1; h.spin = h.stepN = 0; h.next = null; S.deaths++; this.ev('down', r2(h.x), r2(h.z), h.slot); this.say(h.heir + (S.heroes.length > 1 ? ' is down! Stand close to help them up' : ' falls'), 1); }
  }
  hurtSeg(k, d) { const S = this.S, s = S.segs[k]; if (s.hp <= 0) return; s.hp -= d; s.ht = S.clock; if (s.hp <= 0) { s.hp = 0; s.lad = null; const [x, z] = at(k, MAP.apo, 0); this.ev('breach', k, r2(x), r2(z)); this.say('The ' + SIDE[k] + (SEG[k].gate ? ' gate' : ' wall') + ' is down!', 1); } }
  hurtFire(d) { const S = this.S; if (S.phase !== 'fight') return; S.fire -= d * DIFF[S.diff].d; if (S.clock - (S.fireT || -9) > 6) { S.fireT = S.clock; this.say('Gorbs at the keep! They are putting the fire out', 1); } if (S.fire <= 0) { S.fire = 0; S.phase = 'lost'; S.t = 0; this.ev('lost'); } }
  /** A warning ring on the ground, then something lands there. */
  tele(x, z, r, t, k, o = {}) { this.S.tele.push({ x, z, r, t, k, ...o }); this.ev('tele', r2(x), r2(z), r2(r), r2(t), k); }
  land(q) {
    const S = this.S, big = q.k === 'stomp' || q.k === 'rock' || q.k === 'keg' || q.k === 'ash';
    if (q.k === 'volley') { this.ev('volley', r2(q.x), r2(q.z), r2(q.r)); for (const h of S.heroes) if (hyp(h.x - q.x, h.z - q.z) < q.r + .2) this.hurtHero(h, q.d / DIFF[S.diff].d / (1 + S.watch * .06 + S.loop * .6), null, 1); return; }
    if (q.k === 'vial') { S.pools.push({ id: S.uid++, k: 'muck', x: q.x, z: q.z, r: q.r, t: 9, tick: 0 }); this.ev('splash', r2(q.x), r2(q.z)); return; }
    this.ev(q.k === 'void' ? 'voidhit' : 'boom', r2(q.x), r2(q.z), r2(q.r), q.k);
    for (const h of S.heroes) if (hyp(h.x - q.x, h.z - q.z) < q.r + .3) this.hurtHero(h, q.d || (q.k === 'keg' ? 26 : 20));
    if (q.k === 'keg') { this.near(q.x, q.z, q.r, (f, a, c) => { const l = hyp(a, c) || 1; this.hurt(f, 90 + S.watch * 6, S.heroes.find(h => h.slot === q.slot), { boom: 1, kx: a / l * 8, kz: c / l * 8, stun: .8 }); }); }
    if (big && q.w) { const d = octD(q.x, q.z), k = octK(); if (Math.abs(d - MAP.apo) < q.r + .8) this.hurtSeg(k, q.w); else { const K = MAP.keep; if (hyp(q.x - K.x, q.z - K.z) < K.r + q.r) this.hurtFire(q.w * .35); } }
    if (q.k === 'ash') S.pools.push({ id: S.uid++, k: 'ember', x: q.x, z: q.z, r: q.r * .8, t: 3.5, tick: 0 });
  }

  // ---------------- time ----------------
  muster() { return this.S.watch === 0 && !this.S.loop ? MUSTER1 : MUSTER; }
  begin() {
    const S = this.S, W = this.W; S.phase = 'fight'; S.t = 0; S.wk = 0; S.lordOut = false; S.bossN = 0; S.deaths = 0; S.flood = W.flood ? 1 : 0;
    if (CARTS[S.watch]) { const c = CARTS[S.watch] === 'any' || S.loop ? pick(Object.keys(CAPTIVES)) : CARTS[S.watch]; if (!S.caps.includes(c)) S.caps.push(c); } S.capT = S.caps.length ? rnd(14, 20) : 0;
    S.spawn = W.w.map(w => ({ t: w[1] + (w[1] ? rnd(0, 2) : 0) })); this.ev('horn', 1); this.say(W.o, 1);
  }
  dir(spread) { return (R() + R() - 1) * spread * (this.S.loop ? 1.5 : 1); }
  party(k, n, spread) {
    const S = this.S, a = this.dir(spread) * Math.PI / 4, r = MAP.spawn + rnd(-1.5, 2.5), cx = Math.sin(a) * r, cz = -Math.cos(a) * r, w = Math.sqrt(n) * .9;
    for (let i = 0; i < n && S.foes.length < ALIVE; i++) this.spawnFoe(k, cx + rnd(-w, w), cz + rnd(-w, w));
    if (['ram', 'troll', 'cata', 'drum', 'ladder', 'giant'].includes(k)) { this.ev('come', KINDS.indexOf(k), r2(cx), r2(cz)); if (k === 'ram' || k === 'cata') for (let i = 0; i < 4; i++) this.spawnFoe('grunt', cx + rnd(-3, 3), cz + rnd(-3, 3)); }
  }
  /** A prison cart rolls across the field, well outside the walls. */
  cart() {
    const S = this.S, c = S.caps[0], s = R() < .5 ? 1 : -1, a = pick([0, 0, Math.PI / 2, -Math.PI / 2]), P = rnd(25, 29), rot = (x, z) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)], [x, z] = rot(-s * 54, -P), [gx, gz] = rot(s * 56, -P);
    const w = this.spawnFoe('wagon', x, z, { cap: c, gx, gz }); for (let i = 0; i < 6 + Math.min(6, S.watch); i++) this.spawnFoe(i % 4 === 3 ? 'shield' : i % 7 === 5 ? 'brute' : 'grunt', x + rnd(-4, 4), z + rnd(-4, 4), { gd: w.id, gx: rnd(-4.5, 4.5), gz: rnd(-4.5, 4.5) });
    w.way = a ? a > 0 ? 'east' : 'west' : 'north'; this.say('Prison cart, ' + w.way + ' of the wall! Break it open to free ' + CAPTIVES[c].a, 1); this.ev('cart', r2(x), r2(z));
  }
  freed(f, h) {
    const S = this.S, c = f.cap, C = CAPTIVES[c]; if (!C) return; S.caps = S.caps.filter(q => q !== c); S.allies = S.allies.filter(q => q.k !== c); const a = { id: S.uid++, k: c, x: f.x, z: f.z, yaw: f.yaw, t: C.t, cd: .8, sp: 4, atk: 0, going: 0 }; S.allies.push(a); if (c === 'shaman') for (const q of S.heroes) q.un = 1;
    this.ev('freed', Object.keys(CAPTIVES).indexOf(c), r2(f.x), r2(f.z), h ? h.slot : -1);
  }
  /** Somebody you broke out of a cart. They stay near a hero, hit whatever comes, and cannot be hurt. */
  allyStep(a, dt) {
    const S = this.S, live = S.phase === 'fight' || S.phase === 'rout', L = (1 + S.watch * .1 + S.watch * S.watch * .012 + S.loop * 2) * (1 + .12 * S.up.smithy); a.cd -= dt; a.atk -= dt; a.sp -= dt; if (live) a.t -= dt; if (a.t <= 0) { this.say(CAPTIVES[a.k].bye); this.ev('gone', r2(a.x), r2(a.z)); return; }
    const far = a.k === 'ranger' ? 14 : a.k === 'magelord' ? 11 : 0; let pal = null, pd = 1e9; for (const h of S.heroes) { const d = hyp(h.x - a.x, h.z - a.z) + (h.down > 0 ? 30 : 0); if (d < pd) { pd = d; pal = h; } }
    let b = null, bd = 1e9; this.near(a.x, a.z, far || 11, (f, x, z) => { if (f.k === 'wagon' || f.fly && !far || !far && !this.clear(f, a) || pal && hyp(f.x - pal.x, f.z - pal.z) > 17) return; const d = hyp(x, z) - FOES[f.k].r; if (d < bd) { bd = d; b = f; } });
    let tx = a.x, tz = a.z; if (!far && b && pd < 15) { if (bd > 1.3) { tx = b.x; tz = b.z; } } else if (pal && pd > (b ? 7 : 3.2)) { tx = pal.x; tz = pal.z; } else if (far && b && bd < 3 && pal) { tx = a.x * 2 - b.x; tz = a.z * 2 - b.z; }
    const x0 = a.x, z0 = a.z; if (hyp(tx - a.x, tz - a.z) > .3) { const p = route(S, a.x, a.z, tx, tz)[0], x = p[0] - a.x, z = p[1] - a.z, l = hyp(x, z) || 1, m = Math.min(l, (pd > 9 ? 8.5 : 6.6) * dt); moveHero(S, a, x / l * m, z / l * m); const e = hyp(a.x, a.z); if (e > MAP.edge - 2) { a.x *= (MAP.edge - 2) / e; a.z *= (MAP.edge - 2) / e; } } a.going = hyp(a.x - x0, a.z - z0) > .4 * dt ? 1 : 0; if (a.going) a.yaw += wrap(Math.atan2(a.x - x0, a.z - z0) - a.yaw) * Math.min(1, dt * 12);
    if (a.k === 'stonekeeper' && live) S.segs.forEach((s, k) => { if (s.hp > 0) s.hp = Math.min(segMax(S, k), s.hp + 7 * dt); });
    if (!b || a.cd > 0) return; const g = Math.atan2(b.x - a.x, b.z - a.z), ty = b.fly ? b.y : 0;
    if (a.k === 'ranger') { a.cd = .5; for (const q of [-.12, 0, .12]) this.shoot('arrow', a.x, a.z, g + q, 32, 17, { d: 17 * L, slot: -1, pierce: 2, y0: 1.3, ty }); }
    else if (a.k === 'magelord') { a.cd = .95; if (a.sp <= 0 && bd < 6) { a.sp = 9; this.ev('nova', r2(a.x), r2(a.z), 8); this.near(a.x, a.z, 8, f => this.hurt(f, 40 * L, null, { ice: 3 })); } else this.shoot('bolt', a.x, a.z, g, 20, 14, { d: 26 * L, slot: -1, splash: 2.7, chain: 3, y0: 1.5, ty }); }
    else if (a.k === 'stonekeeper') { if (bd > 1.7) return; a.cd = 1; const x = a.x + Math.sin(g) * 1.5, z = a.z + Math.cos(g) * 1.5; this.ev('ring', r2(x), r2(z), 3.2); this.ev('thud', r2(x), r2(z), .5); this.near(x, z, 3.2, f => this.hurt(f, 46 * L, null, { kx: Math.sin(g) * 6, kz: Math.cos(g) * 6, stun: .5, squash: 1 })); }
    else { if (bd > 1.6) { if (bd > 9 || a.sp > 0) return; a.sp = .45; const x1 = a.x, z1 = a.z, r = FOES[b.k].r + .5; a.x = b.x + Math.sin(g) * r; a.z = b.z + Math.cos(g) * r; if (octD(a.x, a.z) > MAP.apo !== octD(x1, z1) > MAP.apo) { a.x = x1; a.z = z1; return; } moveHero(S, a, 0, 0); this.ev('step', r2(x1), r2(z1), r2(a.x), r2(a.z), -1); } a.cd = .24; this.near(b.x, b.z, .9, f => this.hurt(f, 24 * L * (R() < .3 ? 3 : 1), null, {})); }
    a.atk = .28; a.yaw = g;
  }
  /** Past the edge of the field the Host's bowmen have you in range. It starts as a warning and ends as weather. */
  volleys(h, dt) {
    const S = this.S, d = hyp(h.x, h.z) - MAP.edge; if (d <= 0) { h.out = Math.max(0, h.out - dt * 1.5); return; } if (h.out <= 0) this.ev('range', h.slot); h.out += dt; if ((h.volT -= dt) > 0 || h.out < .35) return; const w = h.out + d * .35; h.volT = Math.max(.13, .5 - w * .055);
    const near = R() < .45 + w * .05, r = 1.25 + Math.min(1.1, w * .1), v = h.going ? 4 : 0; this.tele(h.x + (near ? Math.sin(h.face) * v * .6 : rnd(-5, 5)), h.z + (near ? Math.cos(h.face) * v * .6 : rnd(-5, 5)), r, .7, 'volley', { d: 7 + w * 2.6 });
  }
  lord(id) { const S = this.S, L = LORDS[id], a = this.dir(.4) * Math.PI / 4, x = Math.sin(a) * MAP.spawn, z = -Math.cos(a) * MAP.spawn; this.spawnFoe('lord', x, z, { lord: id, big: L.big || 1, hpx: L.hp || 1, call: 3 }); S.bossN++; this.say(L.n + ' has come', 1); this.ev('horn', 2); this.ev('bossin', L.n); for (let i = 0; i < 6; i++) this.spawnFoe('grunt', x + rnd(-4, 4), z + rnd(-3, 3)); }
  hour() {
    const S = this.S, W = this.W; S.lordOut = true;
    if (W.lord) this.lord(W.lord); if (W.lord2) this.lord(W.lord2);
    if (W.boss) { S.bossN++; const f = this.spawnFoe(W.boss, rnd(-6, 6), -MAP.spawn); this.say(FOES[W.boss].n + (W.boss === 'giant' ? ': the ground is shaking' : ' is here'), 1); this.ev('horn', 2); this.ev('bossin', FOES[W.boss].n); if (W.boss === 'golkar') Object.assign(f, { fly: 1, y: 9, st: 'circle', t: 5, a: 0, runs: 0 }); if (W.boss === 'echlin') f.ph = 0; }
    if (!W.lord && !W.boss) { S.lordOut = true; }
  }
  step(dt) {
    const S = this.S; S.clock += dt; S.t += dt; ladders(S, dt);
    if (S.phase === 'muster') { if (S.t >= this.muster()) this.begin(); }
    else if (S.phase === 'fight') this.host(dt);
    else if (S.phase === 'rout') { if (S.t > 6 || !S.foes.length && S.t > 2.5) this.won(); }
    for (const h of S.heroes) this.heroStep(h, dt);
    for (const f of S.foes) if (f.hp > 0) this.foeStep(f, dt);
    if (S.allies.length) { for (const a of S.allies) this.allyStep(a, dt); S.allies = S.allies.filter(a => a.t > 0); }
    this.shoves(dt); this.shotStep(dt); this.poolStep(dt); this.towers(dt);
    for (let i = S.tele.length; i--;) { const q = S.tele[i]; if ((q.t -= dt) <= 0) { S.tele.splice(i, 1); this.land(q); } }
    for (let i = S.food.length; i--;) { const q = S.food[i]; q.t -= dt; const h = S.heroes.find(h => h.down <= 0 && h.hp < this.stat(h).hp && hyp(h.x - q.x, h.z - q.z) < 1.5); if (h) { h.poison = 0; this.heal(h, 28); this.ev('food', h.slot); S.food.splice(i, 1); } else if (q.t <= 0) S.food.splice(i, 1); }
    if (S.foes.some(f => f.dead)) S.foes = S.foes.filter(f => !f.dead); this.hash();
  }
  host(dt) {
    const S = this.S, W = this.W, n = Math.max(1, S.heroes.length), many = CROWD[n] * DIFF[S.diff].count * (1.35 + S.watch * .09) * (1 + S.loop * .3);
    W.w.forEach((w, i) => { const q = S.spawn[i]; if (!q || S.t < q.t) return; const heavy = FOES[w[0]].xp >= 6 || w[0] === 'ladder'; if (S.t <= w[2]) { q.t += w[3] * rnd(.85, 1.15) / (heavy ? Math.sqrt(many) : 1); if (S.foes.length < ALIVE) this.party(w[0], Math.max(1, Math.round(w[4] * (heavy ? 1 : many) * rnd(.8, 1.2))), w[5]); } });
    if (S.capT && S.t > S.capT) { S.capT = 0; this.cart(); }
    if (!S.lordOut && S.t >= W.len) this.hour();
    if (S.lordOut && S.bossN > 0 && S.foes.length < 45 * many && R() < dt * .55) this.party('grunt', Math.round(5 * many), 1.4);
    if (S.lordOut && S.bossN <= 0 && (S.foes.length < 6 || W.lord || W.boss)) { S.phase = 'rout'; S.t = 0; S.tele.length = 0; for (const f of S.foes) f.st = 'flee'; this.say('The Host breaks! Squash them while they run', 1); this.ev('rout'); }
  }
  won() {
    const S = this.S, W = this.W; for (const f of S.foes) this.ev('gone', r2(f.x), r2(f.z)); S.foes.length = S.shots.length = S.pools.length = S.tele.length = S.corpses.length = 0;
    const pay = Math.round((35 + S.watch * 6) * DIFF[S.diff].iron); S.iron += pay; S.segs.forEach((s, k) => { s.lad = null; s.hp = Math.min(segMax(S, k), Math.max(s.hp, 0) + segMax(S, k) * .5); }); S.fire = Math.min(fireMax(S), S.fire + fireMax(S) * .35);
    for (const h of S.heroes) { if (h.down > 0) { h.down = 0; h.warp++; } h.hp = this.stat(h).hp; h.poison = 0; moveHero(S, h, 0, 0); }
    const last = S.watch === WATCHES.length - 1; this.ev('won', S.watch, S.wk, pay, last ? 1 : 0, W.y, S.loop); S.flood = 0;
    if (last) { S.watch = 0; S.loop++; } else S.watch++; S.phase = 'muster'; S.t = 0; this.saved = true;
  }

  heroStep(h, dt) {
    const S = this.S, C = HEROES[h.cls], s = this.stat(h);
    h.dash -= dt; h.sp -= dt; h.cd -= dt; h.inv -= dt; h.swing -= dt; h.poison -= dt; h.chill -= dt;
    if (h.down > 0) {
      const pal = S.heroes.find(q => q !== h && q.down <= 0 && hyp(q.x - h.x, q.z - h.z) < 2.6); if (pal) { h.revive += dt; if (h.revive > 2.4) { h.down = 0; h.hp = s.hp * .5; h.inv = 2; h.revive = 0; this.ev('up2', h.slot); this.say(pal.name + ' helped ' + h.name + ' up'); return; } } else h.revive = Math.max(0, h.revive - dt);
      if ((h.down -= dt) <= 0) { const p = MAP.start[h.slot] || MAP.start[0]; h.down = 0; h.x = p[0]; h.z = p[1]; h.inv = 3; h.warp++; h.revive = 0; h.out = 0; this.succeed(h); if (S.phase === 'fight') this.hurtFire(fireMax(S) * .06 / DIFF[S.diff].d); moveHero(S, h, 0, 0); this.ev('heir', h.slot); this.say(h.heir + ' takes up the watch', 1); } return;
    }
    if (h.poison > 0) { h.hp = Math.max(1, h.hp - 4 * dt); } else if (S.clock - h.hurtT > 5) this.heal(h, 3.5 * dt);
    // walking
    const x0 = h.x, z0 = h.z;
    if (h.dashT > 0) { const t = Math.min(dt, h.dashT); h.dashT -= dt; moveHero(S, h, h.dvx * t, h.dvz * t); this.dashHits(h, s); if (h.boons.trail && (h.trT = (h.trT || 0) - dt) <= 0) { h.trT = .06; S.pools.push({ id: S.uid++, k: 'fire', x: h.x, z: h.z, r: 1.1, t: 1.6 + h.boons.trail, tick: 0, d: 9 * h.boons.trail, slot: h.slot }); } }
    else if (h.remote) this.follow(h, s, dt);
    else { const l = hyp(h.ix, h.iz); if (l > .08) { const v = this.speed(h) * Math.min(1, l); moveHero(S, h, h.ix / l * v * dt, h.iz / l * v * dt); h.face = Math.atan2(h.ix, h.iz); } }
    h.going = hyp(h.x - x0, h.z - z0) > .4 * dt ? 1 : 0;
    this.volleys(h, dt); if (h.stepN > 0) return this.shadowstep(h, s, dt);
    // mending holds the hero's hands
    if (h.act) { const c = this.can(h); if (c && c.k === 'mend') { const seg = S.segs[c.seg], n = h.boons.mason || 0, amt = Math.min(segMax(S, c.seg) - seg.hp, 75 * (1 + n) * dt), fe = amt / (n ? 22 * n : 11); if (S.iron >= fe || S.phase !== 'fight') { if (S.phase === 'fight') S.iron = Math.max(0, S.iron - fe); const was = seg.hp; seg.hp += amt; if (was <= 0 && seg.hp > 0) for (const f of S.foes) { const d = octD(f.x, f.z); if (octK() === c.seg && Math.abs(d - MAP.apo) < 1.3) { const p = at(c.seg, MAP.apo + 1.6, lat(c.seg, f.x, f.z)); f.x = p[0]; f.z = p[1]; } } h.mend = .2; if ((h.mendT = (h.mendT || 0) - dt) <= 0) { h.mendT = .35; this.ev('mend', c.seg); } } } }
    h.mend -= dt;
    if (h.spin > 0) { h.spin -= dt; if ((h.spinT -= dt) <= 0) { h.spinT = .2; const r = s.range * 1.15; this.near(h.x, h.z, r, (f, a, c) => { const l = hyp(a, c) || 1; this.hurt(f, s.dmg * .85, h, { kx: a / l * 4, kz: c / l * 4, burn: s.burn, slotHit: 1 }); }); } return; }
    // the weapon looks after itself
    if (h.cls === 'berserker' && h.boons.stone && (h.stoneT -= dt) <= 0) { const p = this.densest(h.x, h.z, 13, 2.5); h.stoneT = p ? 4.2 - h.boons.stone * .7 : .4; if (p) { S.pools.push({ id: S.uid++, k: 'toss', x: p[0], z: p[1], r: 2.4, t: .7, tick: 9, d: s.dmg * 1.3, slot: h.slot }); this.ev('toss', r2(h.x), r2(h.z), r2(p[0]), r2(p[1]), .7); } }
    if (h.cd > 0 || h.mend > 0) return;
    let best = null, bd = 1e9; this.near(h.x, h.z, s.range, (f, a, c) => { if (f.fly && !C.shot) return; const d = hyp(a, c) - FOES[f.k].r - (f.k === 'sapper' ? 2 : 0); if (d < bd) { bd = d; best = f; } });
    if (!best) return; h.cd = s.cd * (C.rage ? 1 - C.rage * (1 - clamp(h.hp / s.hp, 0, 1)) : 1); h.aim = Math.atan2(best.x - h.x, best.z - h.z); h.aimT = S.clock; if (!h.going) h.face = h.aim; h.swing = .28; const ax = Math.sin(h.aim), az = Math.cos(h.aim);
    if (C.shot) { const n = 1 + (h.boons.split || 0) * (C.shot === 'arrow' ? 1 : 0); for (let i = 0; i < n; i++) this.shoot(C.shot, h.x, h.z, h.aim + (i - (n - 1) / 2) * .13, C.v, s.range + 2, { d: s.dmg, slot: h.slot, pierce: h.boons.pierce && C.shot === 'arrow' ? h.boons.pierce : 0, splash: C.splash ? C.splash * (1 + .25 * (h.boons.burst || 0)) : 0, chain: (h.boons.chain || 0) * 2, burn: s.burn, y0: 1.2, ty: best.fly ? best.y : 0 }); }
    else if (C.stab) { this.ev('stab', h.slot, r2(h.aim), r2(s.range)); this.near(h.x, h.z, s.range, (f, a, c) => { if (f !== best && Math.abs(wrap(Math.atan2(a, c) - h.aim)) > C.arc) return; const x = R() < s.crit; this.hurt(f, s.dmg * (x ? 3 : 1), h, { kx: ax * 1.5, kz: az * 1.5, burn: s.burn, slotHit: 1, heavy: x }); });
      if (h.boons.knives && (h.wn = (h.wn || 0) + 1) % 5 === 0) { const n = 1 + 2 * h.boons.knives; for (let i = 0; i < n; i++) this.shoot('knife', h.x, h.z, h.aim + (i - (n - 1) / 2) * .2, 26, 10, { d: s.dmg * 1.5, slot: h.slot, pierce: 2, burn: s.burn, y0: 1 }); } }
    else if (h.cls === 'warrior') { this.ev('swing', h.slot, r2(h.aim), r2(s.range)); this.near(h.x, h.z, s.range, (f, a, c) => { if (Math.abs(wrap(Math.atan2(a, c) - h.aim)) < C.arc) this.hurt(f, s.dmg, h, { kx: ax * 3.2, kz: az * 3.2, burn: s.burn, slotHit: 1 }); }); if (h.boons.wave && (h.wn = (h.wn || 0) + 1) % 3 === 0) this.shoot('wave', h.x, h.z, h.aim, 17, 9, { d: s.dmg * (.7 + .4 * h.boons.wave), slot: h.slot, pierce: 99, wide: 1.5, burn: s.burn }); }
    else { const p = Math.min(bd + FOES[best.k].r, s.range), x = h.x + ax * Math.min(p, 1.9), z = h.z + az * Math.min(p, 1.9), r = C.blast; this.ev('slam', h.slot, r2(x), r2(z), r); const blow = (rr, m) => this.near(x, z, rr, (f, a, c) => { const l = hyp(f.x - h.x, f.z - h.z) || 1; this.hurt(f, s.dmg * m, h, { kx: (f.x - h.x) / l * C.kb, kz: (f.z - h.z) / l * C.kb, burn: s.burn, squash: 1, slotHit: 1, heavy: 1 }); }); blow(r, 1); if (h.boons.quake) { blow(r + 1 + .5 * h.boons.quake, .3 * h.boons.quake); this.ev('ring', r2(x), r2(z), r + 1 + .5 * h.boons.quake); } }
  }
  speed(h) { const S = this.S; return this.stat(h).sp * (S.flood && octD(h.x, h.z) > MAP.apo ? .78 : 1) * (h.chill > 0 ? .7 : 1) * (h.poison > 0 ? .85 : 1) * (h.mend > 0 ? .6 : 1); }
  // a friend walks on their own screen; here their hero follows as far as the rules allow
  follow(h, s, dt) { const dx = h.tx - h.x, dz = h.tz - h.z, d = hyp(dx, dz); h.face = h.tf ?? h.face; if (d < .02) return; const st = Math.min(d, this.speed(h) * 1.45 * dt + .04); if (d > 9) { h.warp++; h.tx = h.x; h.tz = h.z; return; } moveHero(this.S, h, dx / d * st, dz / d * st); }
  dashHits(h, s) { this.near(h.x, h.z, s.dashR, (f, a, c) => { if (h.hit.includes(f.id) || f.fly) return; h.hit.push(f.id); const l = hyp(h.dvx, h.dvz) || 1, side = a * h.dvz - c * h.dvx > 0 ? 1 : -1; this.hurt(f, s.dashD * (FOES[f.k].sq ? 1 : .6), h, { kx: h.dvx / l * 5 + h.dvz / l * 4 * side, kz: h.dvz / l * 5 - h.dvx / l * 4 * side, stun: .9, squash: FOES[f.k].sq, burn: s.burn, slotHit: 1 }); }); }

  // ---------------- things in the air and on the ground ----------------
  shoot(k, x, z, a, v, range, o) { const S = this.S, q = { id: S.uid++, k, x, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, left: range / v, seen: [], ...o }; S.shots.push(q); this.ev('s', q.id % 65536, k, r2(x), r2(z), r2(q.vx), r2(q.vz), r2(q.left), o.y0 || 1, o.ty || 0); return q; }
  shotStep(dt) {
    const S = this.S;
    for (let i = S.shots.length; i--;) {
      const q = S.shots[i]; q.left -= dt; q.x += q.vx * dt; q.z += q.vz * dt; let end = q.left <= 0;
      if (q.foe) { for (const h of S.heroes) if (h.down <= 0 && h.inv <= 0 && hyp(h.x - q.x, h.z - q.z) < .75) { this.hurtHero(h, q.d); if (q.k === 'void') h.chill = 1.6; end = true; break; } }
      else { const h = S.heroes.find(h => h.slot === q.slot) || null, l = hyp(q.vx, q.vz), o = { shot: 1, air: 1, sx: q.vx, sz: q.vz, kx: q.vx / l * (q.kb || 1.2), kz: q.vz / l * (q.kb || 1.2), burn: q.burn, slotHit: h ? 1 : 0 };
        this.near(q.x, q.z, q.wide || (q.k === 'bolt' ? .35 : .3), f => { if (end || q.seen.includes(f.id)) return; q.seen.push(f.id);
          if (q.splash) { this.near(q.x, q.z, q.splash, g => this.hurt(g, q.d * (g === f ? 1 : .75), h, { ...o, shot: g === f ? 1 : 0 })); this.ev('burst', r2(q.x), r2(q.z), r2(q.splash)); let from = f, n = q.chain, seen = [f.id]; while (n-- > 0) { let b = null, bd = 6; this.near(from.x, from.z, 5, g => { const d = hyp(g.x - from.x, g.z - from.z); if (!seen.includes(g.id) && d < bd) { bd = d; b = g; } }); if (!b) break; seen.push(b.id); this.ev('zap', r2(from.x), r2(from.z), r2(b.x), r2(b.z)); this.hurt(b, q.d * .6, h, { air: 1 }); from = b; } end = true; }
          else { this.hurt(f, q.d, h, o); if (!(q.pierce-- > 0)) end = true; } }); }
      if (end) { this.ev('x', q.id % 65536, r2(q.x), r2(q.z)); S.shots.splice(i, 1); }
    }
  }
  poolStep(dt) {
    const S = this.S;
    for (let i = S.pools.length; i--;) { const q = S.pools[i]; q.t -= dt; const h = S.heroes.find(h => h.slot === q.slot);
      if (q.k === 'toss') { if (q.t <= 0) { this.ev('boom', r2(q.x), r2(q.z), q.r, 'toss'); this.near(q.x, q.z, q.r, (f, a, c) => { const l = hyp(a, c) || 1; this.hurt(f, q.d, h, { kx: a / l * 5, kz: c / l * 5, squash: 1 }); }); S.pools.splice(i, 1); } continue; }
      if ((q.tick -= dt) <= 0) { q.tick = .35;
        if (q.k === 'rain') this.near(q.x, q.z, q.r, f => this.hurt(f, q.d, h, { air: 1 }));
        else if (q.k === 'fire' || q.k === 'oil') this.near(q.x, q.z, q.r, f => this.hurt(f, q.d * .35, h, { burn: 1 }));
        else if (q.k === 'muck') { this.near(q.x, q.z, q.r, f => { if (f.hp < f.max && !FOES[f.k].boss) f.hp = Math.min(f.max, f.hp + 6); }); for (const p of S.heroes) if (hyp(p.x - q.x, p.z - q.z) < q.r) p.poison = 2.2; }
        else if (q.k === 'ember') for (const p of S.heroes) if (hyp(p.x - q.x, p.z - q.z) < q.r) this.hurtHero(p, 4); }
      if (q.t <= 0) S.pools.splice(i, 1); }
  }
  towers(dt) {
    const S = this.S; if (S.phase !== 'fight' && S.phase !== 'rout') return; const up = 1 + .12 * S.up.smithy;
    S.pads.forEach((p, i) => { if (!p.k || (p.cd -= dt) > 0) return; const B = BUILDS[p.k], l = p.lv - 1, P = PADS[i], d = B.dmg[l] * up;
      if (p.k === 'archers' || p.k === 'ballista') { let b = null, bs = -1e9; this.near(P.x, P.z, B.range, (f, a, c) => { if (f.k === 'wagon') return; const m = hyp(a, c), v = p.k === 'ballista' ? (f.fly || FOES[f.k].boss ? 60 : BIG.has(f.k) ? 40 : f.k === 'brute' ? 12 : 0) - m * .5 : -m; if (v > bs) { bs = v; b = f; } }); if (!b) { p.cd = .25; return; } p.cd = B.cd[l]; const v = p.k === 'ballista' ? 40 : 28, t = hyp(b.x - P.x, b.z - P.z) / v, a = Math.atan2(b.x + b.vx * t - P.x, b.z + b.vz * t - P.z); p.a = r2(a); this.shoot(p.k === 'ballista' ? 'spear' : 'arrow', P.x, P.z, a, v, B.range + 3, { d, slot: -1, pierce: p.k === 'ballista' ? 6 + 3 * l : 0, wide: p.k === 'ballista' ? .55 : .3, kb: p.k === 'ballista' ? 6 : 1, y0: 3, ty: b.fly ? b.y : 0 }); }
      else if (p.k === 'oil') { const s = SEG[P.k]; let b = null, bs = 2; for (const t of [-3.5, 0, 3.5]) { const [x, z] = at(P.k, MAP.apo + 2, t); let n = 0; this.near(x, z, 2.6, f => n += f.fly ? 0 : BIG.has(f.k) || FOES[f.k].boss ? 3 : 1); if (n > bs) { bs = n; b = [x, z]; } } void s; if (!b) { p.cd = .4; return; } p.cd = B.cd[l]; S.pools.push({ id: S.uid++, k: 'oil', x: b[0], z: b[1], r: 2.9 + .3 * l, t: 4, tick: .3, d: d * 1.3, slot: -1 }); this.ev('oil', P.x, P.z, r2(b[0]), r2(b[1])); }
      else { p.cd = B.cd[l]; let b = null, bd = 1e9; this.near(P.x, P.z, B.range, (f, a, c) => { const m = hyp(a, c); if (m < bd && octD(f.x, f.z) < MAP.apo) { bd = m; b = f; } }); if (b) { this.ev('zap', P.x, P.z, r2(b.x), r2(b.z), 1); this.hurt(b, d * 1.4, null, { air: 1 }); } for (const h of S.heroes) if (hyp(h.x - P.x, h.z - P.z) < B.range && h.hp < this.stat(h).hp) { h.poison = 0; this.heal(h, 4 + 3 * l); this.ev('glow', h.slot); } } });
    const n = 2 + 2 * S.up.garrison; if ((S.gcd -= dt) <= 0) { S.gcd = 1.5 / n; const K = MAP.keep; let b = null, bd = 1e9; this.near(K.x, K.z, 22, (f, a, c) => { if (f.k === 'wagon') return; const m = hyp(a, c) + (f.id * 7 % 11) - (f.k === 'sapper' ? 9 : 0); if (m < bd) { bd = m; b = f; } }); if (b) { const v = 30, a = R() * TAU, x = K.x + Math.sin(a) * 2, z = K.z + Math.cos(a) * 2, t = hyp(b.x - x, b.z - z) / v, g = Math.atan2(b.x + b.vx * t - x, b.z + b.vz * t - z); this.shoot('arrow', x, z, g, v, 25, { d: 10 * up * (1 + S.watch * .04), slot: -1, pierce: 0, y0: MAP.keep.h + .6, ty: b.fly ? b.y : 0 }); } }
  }

  // ---------------- gorb brains ----------------
  shoves(dt) {
    const F = this.S.foes;
    for (let i = 0; i < F.length; i++) { const f = F[i], D = FOES[f.k]; if (f.hp <= 0 || f.fly || f.st === 'climb') continue; const r = D.r * (f.big || 1);
      const cx = clamp((f.x + HO) / HC | 0, 1, HN - 2), cz = clamp((f.z + HO) / HC | 0, 1, HN - 2); let sx = 0, sz = 0;
      for (let b = cz - 1; b <= cz + 1; b++) for (let a = cx - 1; a <= cx + 1; a++) for (let j = head[a + HN * b]; j >= 0; j = next[j]) { if (j === i) continue; const g = F[j]; if (!g || g.hp <= 0 || g.fly) continue; const E = FOES[g.k], dx = f.x - g.x, dz = f.z - g.z, q = r + E.r * (g.big || 1), m = dx * dx + dz * dz; if (m < q * q && m > 1e-6) { const l = Math.sqrt(m), p = (q - l) / l * (E.r > r * 1.3 ? .9 : D.r > E.r * 1.3 ? .08 : .5); sx += dx * p; sz += dz * p; } }
      const l = hyp(sx, sz), m = 5 * dt; if (l > m) { sx *= m / l; sz *= m / l; } this.go(f, sx, sz); }
  }
  /** Move a gorb: whole walls stop it, and so do the keep and what is built in the yard. */
  go(f, dx, dz) {
    const S = this.S, r = FOES[f.k].r * (f.big || 1), d0 = octD(f.x, f.z); let x = f.x + dx, z = f.z + dz; const d = octD(x, z), k = octK(), h = MAP.band + Math.min(r, 1.1);
    f.wall = -1; if (S.segs[k].hp > 0 && Math.abs(d - MAP.apo) < h) { const to = MAP.apo + (d0 >= MAP.apo ? h : -h); x += SEG[k].nx * (to - d); z += SEG[k].nz * (to - d); f.wall = k; }
    const K = MAP.keep, b = K.r + Math.min(r, .9); f.keep = 0; if (Math.abs(x - K.x) < b && Math.abs(z - K.z) < b) { const ex = b - Math.abs(x - K.x), ez = b - Math.abs(z - K.z); if (ex < ez) x += Math.sign(x - K.x || 1) * ex; else z += Math.sign(z - K.z || 1) * ez; f.keep = 1; }
    if (d < MAP.apo) for (let p = 0; p < 8; p++) if (S.pads[p].k) { const q = PADS[p], a = x - q.x, c = z - q.z, m = hyp(a, c), w = 1.1 + r; if (m < w && m > .001) { x = q.x + a / m * w; z = q.z + c / m * w; } }
    f.x = x; f.z = z;
  }
  toward(f, x, z, dt, v = 1) { const D = FOES[f.k], dx = x - f.x, dz = z - f.z, l = hyp(dx, dz); if (l < .05) { f.vx = f.vz = 0; return l; } const s = D.sp * f.sf * v * (f.hop > 0 ? 1.35 : 1) * (this.S.flood && octD(f.x, f.z) > MAP.apo ? .85 : 1), m = Math.min(l, s * dt); f.vx = dx / l * s; f.vz = dz / l * s; this.go(f, dx / l * m, dz / l * m); f.yaw += wrap(Math.atan2(dx, dz) - f.yaw) * Math.min(1, dt * 9); return l; }
  prey(f, r) { let b = null, bd = r; for (const h of this.S.heroes) { if (h.down > 0) continue; const d = hyp(h.x - f.x, h.z - f.z); if (d < bd) { bd = d; b = h; } } return b; }
  /** Can they see each other without a whole wall between? */
  clear(f, h) { const a = octD(f.x, f.z) > MAP.apo, k = octK(), b = octD(h.x, h.z) > MAP.apo; return a === b || this.S.segs[k].hp <= 0 || this.S.segs[octK()].hp <= 0; }
  entry(f) {
    const S = this.S, d = octD(f.x, f.z), k0 = octK(); let b = k0, bs = 1e9, bt = 0; void d;
    for (const j of [0, 1, -1]) { const k = (k0 + j + 8) % 8, s = S.segs[k]; let c = Math.abs(j) * 6, t = clamp(lat(k, f.x, f.z), -4.6, 4.6); if (s.hp > 0) { if (s.lad) { t = s.lad.t; c += 2 + s.lad.n * .5; } else c += 7 + s.hp / 90; } if (c < bs) { bs = c; b = k; bt = t; } }
    f.e = b; f.et = S.segs[b].hp > 0 && S.segs[b].lad ? bt : clamp(bt, -4.6, 4.6);
  }
  blow(f, x, z) { f.atk = .32; f.yaw = Math.atan2(x - f.x, z - f.z); }
  foeStep(f, dt) {
    const S = this.S, D = FOES[f.k]; f.hit -= dt; f.atk -= dt; f.aura = (f.aura || 0) - dt; f.hop = (f.hop || 0) - dt;
    if (f.kx || f.kz) { this.go(f, f.kx * dt, f.kz * dt); const q = Math.exp(-7 * dt); f.kx *= q; f.kz *= q; if (Math.abs(f.kx) + Math.abs(f.kz) < .1) f.kx = f.kz = 0; }
    if (f.burn > 0) { f.burn -= dt; f.hp -= f.bd * dt; if (f.hp <= 0) return this.kill(f, null, {}); }
    if (f.ice > 0) { f.ice -= dt; f.vx = f.vz = 0; if (!D.boss) return; } if (f.stun > 0) { f.stun -= dt; f.vx = f.vz = 0; return; }
    if (f.k === 'golkar') return this.golkar(f, dt); if (f.k === 'echlin') return this.echlin(f, dt);
    if (f.st === 'flee') { const l = hyp(f.x, f.z) || 1; this.toward(f, f.x / l * 80, f.z / l * 80, dt, 1.4); if (octD(f.x, f.z) < MAP.apo && f.wall >= 0) { const p = at(f.wall, MAP.apo + 2, lat(f.wall, f.x, f.z)); f.x = p[0]; f.z = p[1]; } if (l > 64) { f.dead = 1; f.hp = 0; } return; }
    if (f.k === 'wagon') { if (f.way && hyp(f.x - f.gx, f.z - f.gz) < 62) { this.say('The prison cart is passing the ' + f.way + ' gate. Go and get it!', 1); f.way = ''; } if (this.toward(f, f.gx, f.gz, dt) < 1.5) { f.dead = 1; f.hp = 0; this.say('The cart got away. They will bring it past again'); } return; }
    if (f.gd) { const w = S.foes.find(g => g.id === f.gd && g.hp > 0); if (w && f.hp >= f.max && !this.prey(f, 6)) { this.toward(f, w.x + f.gx, w.z + f.gz, dt, .8); return; } f.gd = 0; }
    if (f.st === 'climb') { f.t += dt / (f.k === 'climber' ? 1.5 : 1.15); const u = Math.min(1, f.t), d = MAP.apo + 1.3 - 2.7 * clamp((u - .45) / .4, 0, 1), [x, z] = at(f.e, d, f.et); f.x = x; f.z = z; f.y = u < .5 ? u * 5.8 : u < .8 ? 2.9 : 2.9 * (1 - (u - .8) / .2); f.yaw = Math.atan2(-SEG[f.e].nx, -SEG[f.e].nz); if (u >= 1) { f.y = 0; f.st = 'in'; f.t = 0; } return; }
    f.cd -= dt; f.thk -= dt; const d = octD(f.x, f.z), out = d > MAP.apo;
    if (f.k === 'cata') return this.cata(f, dt); if (f.k === 'brood') return this.brood(f, dt); if (f.k === 'drum' && (f.t -= dt) <= 0) { f.t = .9; this.ev('beat', r2(f.x), r2(f.z)); f.atk = .3; this.near(f.x, f.z, 9, g => g.hop = 1.2); }
    if (f.k === 'necro' && (f.t -= dt) <= 0) { f.t = 5; let n = 0; const up = S.corpses.splice(-6); for (const c of up) if (hyp(c[0] - f.x, c[1] - f.z) < 22 && S.foes.length < ALIVE) { this.spawnFoe('bones', c[0], c[1], { stun: .7, st: octD(c[0], c[1]) < MAP.apo ? 'in' : 'out' }); n++; } if (n) { f.atk = .5; this.ev('raise', r2(f.x), r2(f.z)); } }
    if (f.k === 'voidw' && (f.t -= dt) <= 0) { f.t = 6; this.ev('ring', r2(f.x), r2(f.z), 4, 1); this.near(f.x, f.z, 4, g => { if (g.k !== 'voidw') g.aura = 3.5; }); }
    if (f.lord) this.lordCall(f, dt);
    // people first, when they are close enough and in the open
    const sight = f.k === 'laffer' ? 30 : D.range ? D.range : f.k === 'lord' ? 9 : f.k === 'troll' || f.k === 'giant' ? 6 : f.k === 'ram' || f.k === 'ladder' || f.k === 'drum' ? 0 : f.k === 'sapper' || f.k === 'climber' && out ? 0 : 5, h = sight ? this.prey(f, sight) : null;
    if (h && (D.range || this.clear(f, h))) {
      const l = hyp(h.x - f.x, h.z - f.z), reach = D.r * (f.big || 1) + .95 + (BIG.has(f.k) ? .8 : 0);
      if (D.range) { if (f.cd <= 0) { f.cd = D.cd * rnd(.85, 1.2); this.blow(f, h.x, h.z); const v = f.k === 'archer' ? 13 : 9, lead = rnd(0, .7) * l / v, a = Math.atan2(h.x + (h.vx || 0) * lead - f.x, h.z + (h.vz || 0) * lead - f.z) + rnd(-.07, .07); this.shoot(f.k === 'archer' ? 'dart' : 'void', f.x, f.z, a, v, D.range + 3, { foe: 1, d: D.d, y0: 1 }); } if (l < D.range * .8) { f.yaw = Math.atan2(h.x - f.x, h.z - f.z); f.vx = f.vz = 0; return; } }
      else if (l < reach) { f.vx = f.vz = 0; f.yaw += wrap(Math.atan2(h.x - f.x, h.z - f.z) - f.yaw) * Math.min(1, dt * 10); if (f.cd <= 0) { f.cd = D.cd * rnd(.9, 1.15) * (D.r > 1 || f.lord ? 1.3 : 1); this.blow(f, h.x, h.z); if (f.k === 'troll' || f.k === 'giant' || f.lord) { f.stun = .75; f.atk = .8; this.tele(h.x, h.z, f.k === 'giant' ? 3.6 : f.lord ? 2.3 : 2.7, .75, 'stomp', { d: D.d, w: f.k === 'giant' ? 60 : 0 }); } else this.hurtHero(h, D.d, f); } return; }
      else { this.toward(f, h.x, h.z, dt, 1.05); return; }
    }
    if (out) {
      if (f.thk <= 0) { f.thk = rnd(.7, 1.4); this.entry(f); }
      const s = S.segs[f.e];
      if (s.hp > 0 && s.lad && f.k !== 'ladder' && f.k !== 'sapper' && !BIG.has(f.k) && f.k !== 'lord') { const [x, z] = at(f.e, MAP.apo + 1.3, s.lad.t); if (this.toward(f, x, z, dt) < .9) { if ((s.lad.n || 0) <= 0) { s.lad.n = .55; f.st = 'climb'; f.t = 0; f.et = s.lad.t; } } return; }
      if (f.k === 'climber' && s.hp > 0 && d < MAP.apo + 1.6) { f.st = 'climb'; f.t = 0; f.et = clamp(lat(f.e, f.x, f.z), -5, 5); return; }
      const t = f.k === 'ram' && SEG[f.e].gate ? 0 : f.k === 'ram' ? clamp(f.et, -2, 2) : clamp(f.et, -4.6, 4.6), [x, z] = at(f.e, s.hp > 0 ? MAP.apo - .5 : MAP.apo - 3, t); this.toward(f, x, z, dt);
      if (f.wall >= 0 && S.segs[f.wall].hp > 0) { f.vx = f.vz = 0; const k = f.wall, q = at(k, MAP.apo, lat(k, f.x, f.z));
        if (f.k === 'ladder') { if (!S.segs[k].lad) { S.segs[k].lad = { t: r2(clamp(lat(k, f.x, f.z), -5, 5)), n: .4, hp: 1, at: S.clock }; this.ev('lad', k); this.say('Ladder on the ' + SIDE[k] + (SEG[k].gate ? ' gate' : ' wall') + '!'); f.dead = 1; f.hp = 0; for (let i = 0; i < 4 && S.foes.length < ALIVE; i++) this.spawnFoe('grunt', f.x + rnd(-1, 1), f.z + rnd(-1, 1)); } else { f.dead = 1; f.hp = 0; for (let i = 0; i < 4; i++) this.spawnFoe('grunt', f.x + rnd(-1, 1), f.z + rnd(-1, 1)); } return; }
        if (f.k === 'sapper') { this.hurtSeg(k, D.w); this.kill(f, null, { boom: 1, quiet: 1 }); return; }
        if (f.cd <= 0) { f.cd = D.cd * rnd(.9, 1.1); this.blow(f, q[0], q[1]); this.hurtSeg(k, D.w * (f.k === 'torch' && SEG[k].gate ? 1.5 : 1) * (1 + S.watch * .06)); this.ev(D.w >= 40 ? 'smash' : 'bash', r2(q[0]), r2(q[1]), k); } }
    } else {
      const K = MAP.keep; f.st = 'in'; this.toward(f, K.x + clamp(f.x - K.x, -2.5, 2.5), K.z + clamp(f.z - K.z, -2.5, 2.5), dt);
      if (f.keep) { f.vx = f.vz = 0; if (f.k === 'sapper') { this.hurtFire(55); this.kill(f, null, { boom: 1, quiet: 1 }); return; } if (f.cd <= 0) { f.cd = D.cd || 1; this.blow(f, K.x, K.z); this.hurtFire(BIG.has(f.k) ? D.w * .4 : f.lord ? 14 : D.d * .7 + 1); this.ev('bash', r2(f.x), r2(f.z), -1); } }
    }
  }
  lordCall(f, dt) { const S = this.S; if ((f.call -= dt) > 0) return; f.call = 15; const k = LORDS[f.lord].more, big = FOES[k].xp >= 6 || k === 'ladder'; if (S.foes.length > ALIVE - 12) return; const n = big ? 1 : 5, a = Math.atan2(f.x, f.z); for (let i = 0; i < n; i++) this.spawnFoe(k, Math.sin(a) * 50 + rnd(-3, 3), Math.cos(a) * 50 + rnd(-3, 3)); f.atk = .6; this.ev('call', r2(f.x), r2(f.z)); }
  cata(f, dt) { const S = this.S, D = FOES.cata, l = hyp(f.x, f.z); if (l > 29) { this.toward(f, 0, 0, dt); return; } f.vx = f.vz = 0; f.yaw += wrap(Math.atan2(-f.x, -f.z) - f.yaw) * dt * 3; if (f.cd <= 0) { f.cd = D.cd * rnd(.9, 1.1); f.atk = .7; let x, z; const h = this.prey(f, 26); octD(f.x, f.z); const k = octK(); if (h && R() < .4) { x = h.x; z = h.z; } else if (S.segs[k].hp > 0) [x, z] = at(k, MAP.apo, rnd(-4, 4)); else { x = MAP.keep.x + rnd(-2, 2); z = MAP.keep.z - MAP.keep.r; } this.tele(x, z, 2.6, 1.7, 'rock', { d: D.d, w: D.w }); this.ev('lob', r2(f.x), r2(f.z), r2(x), r2(z), 1.7, 0); } }
  brood(f, dt) { const D = FOES.brood, d = octD(f.x, f.z), h = this.prey(f, 17); if (d > MAP.apo + 8) this.toward(f, 0, 0, dt); else { f.vx = f.vz = 0; } if (h && f.cd <= 0) { f.cd = D.cd * rnd(.9, 1.2); this.blow(f, h.x, h.z); const x = h.x + rnd(-1, 1), z = h.z + rnd(-1, 1); this.tele(x, z, 2.7, 1.1, 'vial'); this.ev('lob', r2(f.x), r2(f.z), r2(x), r2(z), 1.1, 1); } }
  echlin(f, dt) {
    const S = this.S, D = FOES.echlin; f.cd -= dt; f.t -= dt; f.tp = (f.tp ?? 9) - dt; const h = this.prey(f, 40), rate = f.hp < f.max * .33 ? .65 : 1;
    if (f.ward) { if (!S.foes.some(g => g.mk && g.hp > 0) || S.clock > f.ward) { f.ward = 0; this.say('The ward breaks! Hit him now', 1); this.ev('ring', r2(f.x), r2(f.z), 5, 1); } }
    else if (f.hp < f.max * (f.ph ? .34 : .67) && f.ph < 2) { f.ph++; f.ward = S.clock + 26; f.hp = Math.max(1, f.hp); const n = 12 + 4 * S.heroes.length; for (let i = 0; i < n; i++) { const a = i / n * TAU; this.spawnFoe('bones', f.x + Math.sin(a) * 4, f.z + Math.cos(a) * 4, { mk: 1, stun: .8 }); } this.say('Echlin wards himself. Squash his risen to break it', 1); this.ev('raise', r2(f.x), r2(f.z)); }
    if (f.t <= 0) { f.t = 6 * rate; for (let i = 0; i < 4 + S.heroes.length && S.foes.length < ALIVE; i++) { const a = R() * TAU, r = rnd(2, 6), x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r; this.spawnFoe('bones', x, z, { stun: .7, st: octD(x, z) < MAP.apo ? 'in' : 'out' }); } this.ev('raise', r2(f.x), r2(f.z)); }
    if (f.tp <= 0) { f.tp = 9 * rate; this.ev('blink', r2(f.x), r2(f.z)); const a = rnd(-1.1, 1.1), r = rnd(17.5, 24); f.x = Math.sin(a) * r; f.z = -Math.cos(a) * r; this.ev('blink', r2(f.x), r2(f.z)); }
    if (h) { f.yaw = Math.atan2(h.x - f.x, h.z - f.z); const l = hyp(h.x - f.x, h.z - f.z); if (l > D.range * .8 && octD(f.x, f.z) > MAP.apo + 1.5) this.toward(f, h.x, h.z, dt); else f.vx = f.vz = 0; if (f.cd <= 0 && l < 20) { f.cd = D.cd * rate; f.atk = .4; for (const q of [-.28, 0, .28]) this.shoot('void', f.x, f.z, f.yaw + q, 10, 20, { foe: 1, d: D.d, y0: 1.4 }); } }
    else this.toward(f, 0, -19, dt);
  }
  golkar(f, dt) {
    const S = this.S, D = FOES.golkar; f.t -= dt; f.cd -= dt;
    if (f.st === 'flee') { f.fly = 1; f.y += dt * 6; f.z -= dt * 16; if (f.z < -80) { f.dead = 1; f.hp = 0; } return; }
    const to = (x, z, v) => { const dx = x - f.x, dz = z - f.z, l = hyp(dx, dz) || 1, m = Math.min(l, v * dt); f.x += dx / l * m; f.z += dz / l * m; f.vx = dx / l * v; f.vz = dz / l * v; f.yaw += wrap(Math.atan2(dx, dz) - f.yaw) * Math.min(1, dt * 5); return l; };
    if (f.st === 'circle') { f.a += dt * .55; f.y += (8.5 - f.y) * dt * 2; to(Math.sin(f.a) * 23, -Math.cos(f.a) * 23, D.sp * 1.1); if (f.t <= 0) { const h = pick(S.heroes.filter(h => h.down <= 0)) || { x: 0, z: 0 }; if (f.runs >= 2) { f.runs = 0; f.st = 'dive'; const a = rnd(-.7, .7); f.gx = Math.sin(a) * 22; f.gz = -Math.cos(a) * 22; this.say('Golkar is landing. Get in there!', 1); } else { f.runs++; const dx = h.x - f.x, dz = h.z - f.z, l = hyp(dx, dz) || 1; f.dx = dx / l; f.dz = dz / l; f.st = 'run'; f.n = 0; f.go = l + 14; f.wt = .9; this.ev('roar'); for (let i = 0; i < 9; i++) { const q = 5 + i * 3.6; if (q < f.go) this.tele(f.x + f.dx * q, f.z + f.dz * q, 2.5, 1 + q / 24, 'ash', { d: 17, w: 34 }); } } } }
    else if (f.st === 'run') { if ((f.wt -= dt) > 0) return; f.y += (4.2 - f.y) * dt * 4; f.x += f.dx * 24 * dt; f.z += f.dz * 24 * dt; f.yaw += wrap(Math.atan2(f.dx, f.dz) - f.yaw) * Math.min(1, dt * 8); f.breath = .2; if ((f.go -= 24 * dt) <= 0) { f.st = 'circle'; f.t = rnd(3.5, 5); f.a = Math.atan2(f.x, -f.z); } }
    else if (f.st === 'dive') { f.y = Math.max(0, f.y - dt * 7); if (to(f.gx, f.gz, 14) < .5 && f.y <= 0) { f.fly = 0; f.st = 'land'; f.t = 9; f.cd = 1; this.ev('thud', r2(f.x), r2(f.z), 2); } }
    else if (f.st === 'land') { f.vx = f.vz = 0; const h = this.prey(f, 9); if (h) { f.yaw += wrap(Math.atan2(h.x - f.x, h.z - f.z) - f.yaw) * Math.min(1, dt * 3); if (f.cd <= 0) { f.cd = 1.7; f.atk = .8; this.tele(h.x, h.z, 2.9, .8, 'stomp', { d: D.d }); } } if (f.t <= 0) { f.fly = 1; f.st = 'circle'; f.t = 4; f.a = Math.atan2(f.x, -f.z); this.ev('roar'); } }
  }
}
export const SIDE = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** Ladders wear out: called with the walls because both change what gorbs may do. */
export function ladders(S, dt) { for (const s of S.segs) if (s.lad) { s.lad.n = Math.max(0, (s.lad.n || 0) - dt); } }

// ---------------- saving ----------------
const DROP = new Set(['q', 'hit', 'last', 'aura', 'wall', 'keep', '_p', '_w', '_y']);
export const pack = S => JSON.stringify(S, (k, v) => DROP.has(k) ? undefined : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
export function unpack(t) {
  try { const S = typeof t === 'string' ? JSON.parse(t) : t; if (!S || S.v !== 1 || !WATCHES[S.watch] || !DIFF[S.diff] || !Array.isArray(S.foes) || S.segs?.length !== 8 || S.pads?.length !== 8) return null; const N = newRun(S.diff, S.watch); if (!S.caps && S.watch > 4) S.caps = ['shaman']; for (const k in N) if (S[k] === undefined) S[k] = N[k];
    if (S.phase === 'lost') return retry(S); S.foes = S.foes.filter(f => FOES[f.k]); 
    // saves from before bloods were a choice: the Dwarf calling is the Berserker now
    for (const k in S.benched) if (k.endsWith(':dwarf')) { S.benched[k.replace(/dwarf$/, 'berserker')] = S.benched[k]; delete S.benched[k]; } for (const k in S.benched) if (!isBlood(S.benched[k].blood)) S.benched[k].blood = OLDBLOOD[k.split(':').pop()] || 'human';
    S.heroes = S.heroes.filter(h => { if (h.cls === 'dwarf') h.cls = 'berserker'; return Object.hasOwn(HEROES, h.cls); }); S.allies = S.allies.filter(a => Object.hasOwn(CAPTIVES, a.k)); S.caps = S.caps.filter(c => Object.hasOwn(CAPTIVES, c));
    for (const h of S.heroes) { if (!isBlood(h.blood)) h.blood = OLDBLOOD[h.cls]; h.out ||= 0; h.volT ||= 0; h.stepN = 0; h.next ||= null; for (const k in h.boons) if (!BOONS[k]) delete h.boons[k]; h.offer = h.offer?.every(k => BOONS[k]) ? h.offer : null; h.remote = false; h.act = 0; h.ix = h.iz = 0; } return S; } catch { return null; }
}
/** After losing: the same watch again, with everything you built, and walls stood back up. */
export function retry(S) { S.foes = []; S.shots = []; S.pools = []; S.tele = []; S.corpses = []; S.food = []; S.allies = []; S.phase = 'muster'; S.t = 0; S.flood = 0; S.lordOut = false; S.bossN = 0; S.fire = fireMax(S); S.iron += 25; S.segs.forEach((s, k) => { s.hp = segMax(S, k); s.lad = null; }); for (const h of S.heroes) { h.down = 0; h.warp = (h.warp || 0) + 1; h.inv = 1; h.poison = 0; h.dashT = -1; h.spin = 0; const p = MAP.start[h.slot] || MAP.start[0]; h.x = p[0]; h.z = p[1]; h.out = 0; h.stepN = 0; h.hp = Math.round(HEROES[h.cls].hp * (1 + gift(h.blood).hp)) + 30 * (h.boons.hide || 0); } return S; }
