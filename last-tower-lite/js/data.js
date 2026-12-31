// THE LAST TOWER LITE: every number you may want to tune lives here.
// 1 unit = 1 metre. North is -z. The Watch is an eight sided wall round a keep.

export const VERSION = 2;               // co-op: everyone in a room must speak the same version
export const TAU = Math.PI * 2;

export const MAP = {
  apo: 15, half: 15 * Math.tan(Math.PI / 8), band: .7,       // the wall: middle line, half length of a side, half thickness
  gate: 1.7,                                                 // half width of a gate
  keep: { x: 0, z: 3.5, r: 3.6, h: 9 },
  spawn: 60, edge: 54, rim: 67,                              // where gorbs appear, where the Host's bowmen can reach you, where the trees really stop you
  start: [[-1.2, -6], [1.2, -6], [-3.6, -5.6], [3.6, -5.6]],
};

// ---- the Watch ----
// callings: what you do. Anybody of any blood can take up any of them
export const HEROES = {
  warrior:   { name: 'Warrior', col: '#c8443a', hp: 125, sp: 6.1, dmg: 15, cd: .5, range: 2.9, arc: 1.5, sp1: 'Whirlwind', spCd: 11, say: 'Big sword, wide swings. Wades in.' },
  archer:    { name: 'Archer',  col: '#4e9b57', hp: 90,  sp: 6.4, dmg: 16, cd: .5, range: 13,  shot: 'arrow', v: 30, sp1: 'Arrow storm', spCd: 12, say: 'Fast and far reaching. Hates being hugged.' },
  mage:      { name: 'Mage',    col: '#6f63d8', hp: 85,  sp: 6.0, dmg: 17, cd: .8, range: 10.5, shot: 'bolt', v: 19, splash: 1.9, sp1: 'Frost nova', spCd: 14, say: 'Bolts that burst. Freezes a crowd solid.' },
  berserker: { name: 'Berserker', col: '#d3953a', hp: 150, sp: 5.8, dmg: 27, cd: .85, range: 2.6, blast: 2.1, kb: 4.5, rage: .35, sp1: 'Earthbreaker', spCd: 10, say: 'Big axe, short temper. The more it hurts, the faster it swings.' },
  shadow:    { name: 'Shadowblade', col: '#8a63d0', hp: 90, sp: 6.8, dmg: 11, cd: .27, range: 2.5, arc: .8, stab: 1, crit: .2, sp1: 'Shadowstep', spCd: 9, lock: 1, say: 'Two knives, no manners. Steps through the dark from gorb to gorb.' },
};
// bloods: what you are. Every number is a share added on top (cd, spCd and dashCd come back that much sooner). A half-blood has half of each
export const BLOODS = {
  human: { n: 'Human',     say: 'Hard to put down. Big moves come back sooner.', hp: .2, spCd: .22 },
  elf:   { n: 'Elafai',    say: 'Quick hands, quick feet, long reach.', cd: .16, sp: .08, range: .08 },
  dwarf: { n: 'Duorvkiln', say: 'Hits hard, and everything hit goes flying.', dmg: .18, kb: .7, hp: .06, sp: -.03 },
  gorb:  { n: 'Gorbling',  say: 'Small and slippery. Dashes harder and more often.', dashCd: .35, dashD: .4, dodge: .15, hp: -.06, lock: 1 },
};
const HALF = { 'human+elf': 'Humelf', 'human+dwarf': 'Humarf', 'elf+dwarf': 'Elarf', 'elf+human': 'Eluman', 'dwarf+elf': 'Dwarelf', 'dwarf+human': 'Dwarmen', 'human+gorb': 'Humgorb', 'elf+gorb': 'Elgorb', 'dwarf+gorb': 'Dwargorb', 'gorb+human': 'Gorbman', 'gorb+elf': 'Gorbelf', 'gorb+dwarf': 'Gorbarf' };
export const isBlood = b => typeof b === 'string' && (Object.hasOwn(BLOODS, b) || Object.hasOwn(HALF, b));
export const bloodName = b => HALF[b] || BLOODS[b]?.n || 'Human';
/** The child of `blood` and somebody of people `w`. Human and Elafai make a Humelf; a Humelf and an Elafai make an Elafai (three parts in four is close enough). */
export function wed(blood, w) { const [p, s] = blood.split('+'); if (!w || w === 'same') return blood; if (!s) return w === p ? p : p + '+' + w; return w === p ? p : w === s ? s : w + '+' + p; }
const GIFT = ['hp', 'sp', 'dmg', 'cd', 'range', 'kb', 'spCd', 'dashCd', 'dashD', 'dodge'], gifts = {};
/** What a blood adds: all of a people's gifts, or half of each for a half-blood. */
export function gift(b) { if (gifts[b]) return gifts[b]; const [p, s] = String(b).split('+'), A = BLOODS[p] || BLOODS.human, B = BLOODS[s], o = {}; for (const k of GIFT) o[k] = B ? ((A[k] || 0) + (B[k] || 0)) / 2 : A[k] || 0; return gifts[b] = o; }
// before bloods could be chosen, every calling had one
export const OLDBLOOD = { warrior: 'human', archer: 'elf', mage: 'human', berserker: 'dwarf', shadow: 'gorb' };
export const DASH = { cd: 1.9, time: .2, v: 27, r: 1.05, dmg: 42 };
export const HEIRS = ['Vesna', 'Zane', 'Maelis', 'Ivo', 'Joren', 'Tamsin', 'Oswin', 'Brida', 'Halden', 'Runa', 'Edric', 'Sable', 'Corin', 'Wynn', 'Asta', 'Bram'];

// what a hero can learn. c = only that calling. Each can be taken `max` times
export const BOONS = {
  boots:  { n: 'Heavy boots',    d: 'Dashes squash wider and hit 50% harder.', max: 3, i: 'boot' },
  nimble: { n: 'Quick feet',     d: 'Dash comes back 22% sooner.', max: 3, i: 'wind' },
  edge:   { n: 'Sharp edge',     d: 'Your weapon does 20% more.', max: 5, i: 'sword' },
  hands:  { n: 'Quick hands',    d: 'You strike 16% faster.', max: 4, i: 'hand' },
  hide:   { n: 'Thick hide',     d: '30 more health, and a mend right now.', max: 4, i: 'heart' },
  leech:  { n: 'Battle hunger',  d: 'Every fourth gorb you squash mends 3 health.', max: 3, i: 'drop' },
  horn:   { n: 'War horn',       d: 'Your big move comes back 18% sooner.', max: 3, i: 'horn' },
  ember:  { n: 'Ember steel',    d: 'Your hits set gorbs alight.', max: 3, i: 'fire' },
  mason:  { n: 'Mason’s arms',   d: 'You mend walls twice as fast, for half the iron.', max: 2, i: 'wall' },
  thorns: { n: 'Spiked plate',   d: 'Gorbs that hit you get hurt back.', max: 2, i: 'spike' },
  trail:  { n: 'Burning trail',  d: 'Your dash leaves fire behind.', max: 2, i: 'trail' },
  wave:   { n: 'Sword wave',     d: 'Every third swing throws a cutting wave.', max: 3, c: 'warrior', i: 'wave' },
  reach:  { n: 'Longer blade',   d: 'Swings reach 18% further.', max: 3, c: 'warrior', i: 'sword' },
  split:  { n: 'Split arrow',    d: 'One more arrow with every shot.', max: 3, c: 'archer', i: 'split' },
  pierce: { n: 'Bodkin points',  d: 'Arrows go through one more gorb.', max: 3, c: 'archer', i: 'arrow' },
  chain:  { n: 'Chain spark',    d: 'Bolts leap to two more gorbs.', max: 3, c: 'mage', i: 'spark' },
  burst:  { n: 'Bigger burst',   d: 'Bolts burst 25% wider.', max: 3, c: 'mage', i: 'burst' },
  quake:  { n: 'Aftershock',     d: 'Axe blows shake a second ring.', max: 3, c: 'berserker', i: 'quake' },
  stone:  { n: 'Throwing stones', d: 'You lob a boulder at crowds every few seconds.', max: 3, c: 'berserker', i: 'stone' },
  knives: { n: 'Shadow knives',  d: 'Every fifth strike throws a fan of knives.', max: 3, c: 'shadow', i: 'split' },
  crit:   { n: 'Soft spots',     d: 'You find a weak spot more often, for triple damage.', max: 3, c: 'shadow', i: 'spark' },
};

// ---- what the Watch can build. Costs are shared iron ----
export const BUILDS = {
  archers:  { n: 'Archer post', d: 'Quick arrows at anything near.', cost: [35, 45, 70], range: 15, dmg: [11, 16, 24], cd: [.6, .5, .4] },
  ballista: { n: 'Ballista',    d: 'One huge bolt, straight through a line. The answer to big things and dragons.', cost: [50, 65, 95], range: 27, dmg: [75, 120, 190], cd: [2.4, 2.1, 1.7] },
  oil:      { n: 'Oil cauldron', d: 'Pours burning oil over its wall when gorbs bunch up.', cost: [40, 55, 80], range: 9.5, dmg: [13, 20, 30], cd: [7, 6, 5] },
  shrine:   { n: 'Shrine',      d: 'Mends heroes close by, and smites gorbs that get in.', cost: [40, 55, 80], range: 7, dmg: [16, 26, 40], cd: [1.6, 1.5, 1.3] },
};
export const UPGRADES = {
  walls:    { n: 'Masonry',  d: 'Walls and gates 30% tougher, and all of them mended now.', max: 5, cost: l => 45 + 30 * l },
  garrison: { n: 'Garrison', d: 'Two more archers on the crown.', max: 5, cost: l => 40 + 25 * l },
  smithy:   { n: 'Smithy',   d: 'Everybody’s weapons do 12% more.', max: 5, cost: l => 50 + 30 * l },
  fire:     { n: 'Signal fire', d: 'The fire burns 20% stronger, and a third of it comes back.', max: 5, cost: l => 40 + 25 * l },
};
export const WALL_HP = 420, GATE_HP = 520, FIRE_HP = 600;
// two spots for each gate side, one for each slanted side
export const PADS = (() => { const L = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, s = Math.sin(a), c = -Math.cos(a), ux = Math.cos(a), uz = Math.sin(a), t = k % 2 ? 0 : 4; L.push({ k, x: s * 11.4 + ux * t, z: c * 11.4 + uz * t }); } return L; })();

// ---- the Ashen Host ----
// hp, sp speed, r body size, d damage to people, w damage to walls, cd seconds between blows, xp, fe chance of iron,
// sq dash goes over them and squashes, kb how easily they are thrown (0 = never)
export const FOES = {
  grunt:   { hp: 22,  sp: 2.7, r: .42, d: 5,  w: 5,  cd: 1.1, xp: 1, fe: .3, sq: 1, kb: 1, n: 'Gorbling' },
  torch:   { hp: 16,  sp: 4.0, r: .4,  d: 4,  w: 9,  cd: 1.0, xp: 1, fe: .3, sq: 1, kb: 1, n: 'Torch gorb' },
  archer:  { hp: 17,  sp: 2.5, r: .4,  d: 6,  w: 2,  cd: 2.2, xp: 1, fe: .35, sq: 1, kb: 1, range: 10, n: 'Gorb archer' },
  shield:  { hp: 34,  sp: 2.2, r: .5,  d: 6,  w: 6,  cd: 1.3, xp: 2, fe: .5, sq: 1, kb: .7, n: 'Shield gorb' },
  ladder:  { hp: 95,  sp: 2.3, r: .9,  d: 0,  w: 0,  cd: 1,   xp: 4, fe: 1, kb: .15, n: 'Ladder crew' },
  sapper:  { hp: 20,  sp: 4.3, r: .42, d: 0,  w: 150, cd: 1,  xp: 2, fe: .6, sq: 1, kb: 1, n: 'Sapper' },
  climber: { hp: 48,  sp: 3.1, r: .5,  d: 10, w: 8,  cd: 1.1, xp: 3, fe: .6, kb: .6, sq: 1, n: 'Mountain gorb' },
  brute:   { hp: 150, sp: 2.2, r: .75, d: 15, w: 18, cd: 1.5, xp: 6, fe: 1, kb: .25, n: 'Gorb brute' },
  brood:   { hp: 110, sp: 2.0, r: .7,  d: 7,  w: 0,  cd: 5.5, xp: 7, fe: 1, kb: .3, n: 'Broodmother' },
  voidw:   { hp: 38,  sp: 2.4, r: .42, d: 9,  w: 4,  cd: 2.6, xp: 4, fe: .7, sq: 1, kb: .9, range: 9.5, n: 'Voidweave' },
  drum:    { hp: 120, sp: 2.1, r: .65, d: 0,  w: 0,  cd: 1,   xp: 6, fe: 1, kb: .3, n: 'War drummer' },
  laffer:  { hp: 32,  sp: 6.4, r: .55, d: 7,  w: 3,  cd: .9,  xp: 2, fe: .3, sq: 1, kb: .8, n: 'Leerlaffer' },
  bones:   { hp: 14,  sp: 3.0, r: .4,  d: 5,  w: 4,  cd: 1.1, xp: 0, fe: 0, sq: 1, kb: 1, n: 'Risen gorb' },
  necro:   { hp: 170, sp: 1.9, r: .5,  d: 10, w: 0,  cd: 3,   xp: 12, fe: 1, kb: .3, range: 11, n: 'Necromancer' },
  ram:     { hp: 620, sp: 1.5, r: 1.5, d: 0,  w: 95, cd: 2.3, xp: 16, fe: 1, kb: 0, n: 'Ram' },
  cata:    { hp: 380, sp: 1.4, r: 1.4, d: 20, w: 80, cd: 6,   xp: 16, fe: 1, kb: 0, n: 'Catapult' },
  troll:   { hp: 950, sp: 1.9, r: 1.3, d: 26, w: 70, cd: 2.2, xp: 25, fe: 1, kb: 0, n: 'Troll' },
  giant:   { hp: 3600, sp: 1.5, r: 2.1, d: 34, w: 170, cd: 3, xp: 60, fe: 1, kb: 0, boss: 1, n: 'Giant' },
  lord:    { hp: 900, sp: 2.5, r: .95, d: 18, w: 26, cd: 1.4, xp: 30, fe: 1, kb: .05, boss: 1, n: 'Warlord' },
  echlin:  { hp: 3000, sp: 1.8, r: .9, d: 13, w: 0,  cd: 2.6, xp: 60, fe: 1, kb: 0, boss: 1, range: 13, n: 'Echlin the Deathless' },
  golkar:  { hp: 2600, sp: 13, r: 2.6, d: 24, w: 60, cd: 2.6, xp: 60, fe: 1, kb: 0, boss: 1, n: 'Golkar the Ash-Wing' },
  wagon:   { hp: 330, sp: 1.75, r: 1.5, d: 0, w: 0,  cd: 1,   xp: 10, fe: 1, kb: 0, n: 'Prison cart' },
};
export const KINDS = Object.keys(FOES);      // the order is what co-op messages use: only add at the end
export const BIG = new Set(['ram', 'cata', 'troll', 'giant', 'golkar', 'wagon']);

// Warlords. more = what they bring extra of
export const LORDS = {
  skarn:    { n: 'Skarn the Ladder-King', col: '#d9803a', more: 'ladder' },
  murga:    { n: 'Murga Many-Shields', col: '#8fa3b8', more: 'shield' },
  vexa:     { n: 'Vexa Ember-Eye', col: '#e0523a', more: 'archer' },
  bulgrok:  { n: 'Bulgrok HalfGorb', col: '#7d9a4a', more: 'brute', hp: 1.25, big: 1.2 },
  gnorr:    { n: 'Gnorr the Gate-Gnawer', col: '#b8783a', more: 'ram' },
  hrothgul: { n: 'Hrothgul the Troll-Herd', col: '#5f8f7a', more: 'troll' },
  skrell:   { n: 'Skrell the Crag-King', col: '#e8a040', more: 'climber' },
  gashka:   { n: 'Gashka Kennel-Mother', col: '#a8633a', more: 'laffer' },
};

// The twelve watches. w = [kind, from second, to second, every, how many, spread of sides in eighths of a turn (0 = north only)]
export const AGES = ['The Fall', 'The Long Siege', 'The Giant Years'];
export const WATCHES = [
  { y: 3, age: 0, n: 'The First Torches', o: 'Little lights on the plain. Squash them.', sky: 'dusk', len: 70, lord: null,
    w: [['grunt', 0, 70, 5, 5, .4], ['torch', 14, 70, 7, 3, .6]] },
  { y: 12, age: 0, n: 'The Long Night', o: 'They brought bows. And something in a pot.', sky: 'night', len: 85, lord: 'vexa',
    w: [['grunt', 0, 85, 4.5, 6, .7], ['archer', 8, 85, 9, 3, .8], ['torch', 25, 85, 9, 4, 1], ['brood', 38, 80, 26, 1, .5]] },
  { y: 27, age: 0, n: 'The First Ladders', o: 'Somebody taught them to climb.', sky: 'storm', len: 95, lord: 'skarn',
    w: [['grunt', 0, 95, 4, 7, 1], ['ladder', 10, 92, 15, 1, 1.2], ['shield', 20, 95, 11, 3, .8], ['archer', 12, 95, 12, 4, 1], ['sapper', 45, 95, 12, 2, 1]] },
  { y: 42, age: 0, n: 'Ash-Wing Comes', o: 'Centuries early. The bows will want a word.', sky: 'ash', len: 60, lord: null, boss: 'golkar',
    w: [['grunt', 0, 60, 4.5, 7, 1], ['torch', 10, 60, 9, 5, 1.4], ['archer', 15, 60, 13, 3, 1]] },
  { y: 71, age: 1, n: 'Drums on the Plain', o: 'Kill the drummer. Then enjoy the quiet.', sky: 'day', len: 100, lord: 'gashka',
    w: [['grunt', 0, 100, 3.6, 8, 1.2], ['drum', 12, 95, 24, 1, .6], ['laffer', 25, 100, 13, 4, 2.4], ['shield', 15, 100, 12, 4, 1], ['ladder', 30, 95, 20, 1, 1.4]] },
  { y: 96, age: 1, n: 'The First Troll', o: 'It has never seen a door before.', sky: 'dusk', len: 105, lord: 'hrothgul',
    w: [['grunt', 0, 105, 3.6, 8, 1.2], ['troll', 28, 90, 42, 1, .5], ['archer', 8, 105, 11, 5, 1.2], ['brute', 18, 105, 16, 1, 1], ['climber', 40, 105, 14, 3, 2]] },
  { y: 138, age: 1, n: 'Wheels at Dawn', o: 'Rams for the gates. Catapults for everything else.', sky: 'dawn', len: 110, lord: 'gnorr',
    w: [['grunt', 0, 110, 3.4, 9, 1.4], ['ram', 14, 95, 30, 1, .9], ['cata', 35, 90, 38, 1, .7], ['torch', 20, 110, 10, 6, 1.6], ['shield', 10, 110, 12, 4, 1], ['sapper', 30, 110, 11, 3, 1.4]] },
  { y: 173, age: 1, n: 'Echlin the Deathless', o: 'The dead gorbs would like another go.', sky: 'grave', len: 70, lord: null, boss: 'echlin',
    w: [['bones', 0, 70, 3.2, 8, 2], ['grunt', 6, 70, 6, 7, 1.4], ['voidw', 14, 70, 13, 3, 1], ['brood', 25, 60, 24, 1, 1]] },
  { y: 262, age: 2, n: 'The Catapult Year', o: 'Go out there and break them.', sky: 'day', len: 115, lord: 'murga',
    w: [['grunt', 0, 115, 3.1, 10, 1.6], ['cata', 12, 105, 21, 1, 1.4], ['shield', 8, 115, 10, 5, 1.2], ['laffer', 30, 115, 14, 5, 3], ['necro', 40, 100, 34, 1, .8], ['climber', 25, 115, 15, 4, 2.4]] },
  { y: 318, age: 2, n: 'The Sappers’ Winter', o: 'Snow, kegs and poor decisions.', sky: 'snow', len: 115, lord: 'skrell',
    w: [['grunt', 0, 115, 3.1, 10, 1.6], ['sapper', 8, 115, 6, 4, 2], ['climber', 18, 115, 10, 4, 3], ['voidw', 20, 115, 13, 4, 1.4], ['brute', 24, 115, 14, 2, 1.4], ['drum', 30, 105, 30, 1, 1]] },
  { y: 431, age: 2, n: 'The First Giant', o: 'You will hear it before you see it.', sky: 'dusk', len: 85, lord: 'bulgrok', boss: 'giant',
    w: [['grunt', 0, 85, 3, 11, 1.8], ['troll', 20, 80, 34, 1, 1], ['ladder', 10, 85, 13, 2, 1.8], ['archer', 8, 85, 10, 6, 1.4], ['brute', 15, 85, 13, 2, 1.4]] },
  { y: 498, age: 2, n: 'The Drowning', o: 'They turned the river. Everyone is coming.', sky: 'flood', len: 130, lord: 'skarn', lord2: 'murga', boss: 'giant', flood: 1,
    w: [['grunt', 0, 130, 2.8, 12, 2.2], ['ladder', 8, 130, 14, 2, 2], ['troll', 25, 120, 32, 1, 1.4], ['ram', 15, 115, 34, 1, 1.4], ['laffer', 20, 130, 13, 6, 4], ['sapper', 30, 130, 10, 4, 2], ['necro', 45, 120, 36, 1, 1], ['climber', 35, 130, 13, 5, 3], ['voidw', 20, 130, 14, 4, 2]] },
];
// Who is in the prison carts. Break one open while it rolls past and they fight beside you for a while
export const CAPTIVES = {
  ranger:      { n: 'Elafai ranger', a: 'an Elafai ranger', col: '#8fc27a', t: 70, say: 'The Ashwood pays its debts in arrows.', bye: 'The ranger slips back to the Ashwood' },
  shaman:      { n: 'Shadowblade', a: 'an old Gorb shaman', col: '#b48cff', t: 70, say: 'You freed our shaman, and we leave no blood-debt unpaid. His life was yours, and in return so is mine.', bye: 'The Shadowblade is gone. You did not see it leave' },
  stonekeeper: { n: 'Duorvkiln stonekeeper', a: 'a Duorvkiln stonekeeper', col: '#e8a860', t: 75, say: 'Who let this wall get into this state? Hold my beer.', bye: 'The stonekeeper heads home, grumbling about mortar' },
  magelord:    { n: 'Human magelord', a: 'a Human magelord', col: '#8fb4ff', t: 65, say: 'Stand behind me. No. Further.', bye: 'The magelord walks back to the Westmarch' },
};
export const CARTS = { 2: 'ranger', 4: 'shaman', 6: 'stonekeeper', 8: 'magelord', 10: 'any', 11: 'any' };   // which watch each cart first rolls by
export const MUSTER = 22, MUSTER1 = 14, ALIVE = 280;

export const DIFF = {
  easy:   { n: 'Squire', hp: .8, d: .6, count: .75, iron: 1.25 },
  normal: { n: 'Keeper', hp: 1, d: 1, count: 1, iron: 1 },
  hard:   { n: 'Legend', hp: 1.25, d: 1.4, count: 1.3, iron: .95 },
};
export const CROWD = [1, 1, 1.5, 1.9, 2.3], BOSSHP = [1, 1, 1.75, 2.5, 3.2];

// One line each for the gorb book
export const BOOK = {
  grunt: 'Small, green, and there is always another one.', torch: 'Runs for the gates. Gates are wood. You see the problem.', archer: 'Stops, aims, misses a lot. Not always.', shield: 'Shots bounce off the front. Go round, or go through.', ladder: 'Kick their ladder off before they are all inside.', sapper: 'Fizzing keg. Squash it among its friends.', climber: 'Does not need a ladder. Very proud of that.',
  brute: 'Big arms, small plans.', brood: 'Throws jars of muck. Stand somewhere else.', voidw: 'Purple bolts that slow you, and wards for its friends.', drum: 'Everyone near it runs faster. Kill the music.', laffer: 'Runs on all fours, straight at you.', bones: 'Already dead once. Still annoying.', necro: 'Gets the dead ones up again. Go and stop it.',
  ram: 'Knock knock. Break it before it reaches a gate.', cata: 'Throws rocks from far off. Go out there.', troll: 'It has never seen a door before.', giant: 'You will hear it before you see it.', lord: 'Eight of them. All of them brought friends.', echlin: 'Squash his risen to break his ward.', golkar: 'Bows hurt it in the air. Axes when it lands.', wagon: 'Somebody is locked in there. Break it open before it is gone.',
};
