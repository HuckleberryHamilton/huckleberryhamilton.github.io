// @ts-check
// rev27, the monster pass (Ham, Jan 2: "give our monsters a model upgrade
// pass"): the creatures rev18 left as stacked boxes, remade with bodies the
// way creatures.js made the gorbs and wolves: the thornling, the bog wisp,
// the carrion crow, the cairn troll, Jenny Greenteeth, the spriggan, the
// knocker, the gloomweaver, the Gorb Mother, and the passes' crag goat,
// frostling, Cailleach and Grey Man. Same sizes as the table in bodies.js,
// facing +z, feet on y = 0.
import { hex, shade, mix, STRIDE } from './geo.js?v=9e0a92ee70';
import { loft, face, tip, light, off } from './heroes.js?v=9e0a92ee70';
import { C, hull, eye, pelt, gorb } from './creatures.js?v=9e0a92ee70';

const TAU = Math.PI * 2;
const K = {
  bark: hex('#5e4330'), barkDark: hex('#3b2a1f'), barkLight: hex('#8a6a4c'), moss: hex('#5f7f3a'), leaf: hex('#4f7d34'), leafLight: hex('#7aa84a'),
  thorn: hex('#d8caa6'), berry: hex('#b02638'), rose: hex('#d85a7a'), amber: hex('#ffc54a'),
  wisp: hex('#b9d8c8'), wispDeep: hex('#5d8a78'), flame: hex('#a8ffcf'), lamp: hex('#ffd27a'),
  ink: hex('#1c1922'), sheen: hex('#3b3656'), beak: hex('#4a4a52'), red: hex('#ff3a2a'),
  stone: hex('#8d8a84'), stoneDark: hex('#5f5c58'), stoneLight: hex('#b3aea4'), lichen: hex('#b9b36a'), fire: hex('#ff9a3c'),
  hag: hex('#708f6a'), hagDark: hex('#3f5a3a'), weed: hex('#35502a'), weedLight: hex('#5f7f3e'), tooth: hex('#b8d86a'), eyeGreen: hex('#c8ff6a'),
  acorn: hex('#8a5a2c'), acornCap: hex('#5e3c1e'), gold: hex('#f0c050'),
  skinK: hex('#8c7a66'), soot: hex('#2b2420'), cap: hex('#7a3a28'), cloth: hex('#5a4030'), iron: hex('#5f6672'), wood: hex('#7a5638'),
  spider: hex('#2c2733'), spiderBand: hex('#6e5c86'), spiderHair: hex('#46405a'), eyePale: hex('#b9fff0'),
  goat: hex('#ddd4c4'), goatDark: hex('#9a8e7c'), horn: hex('#5c4a38'), hoof: hex('#2e2620'),
  ice: hex('#bfe4f2'), iceDeep: hex('#6fb8d8'), frost: hex('#e4f2fa'), iceEye: hex('#8ff0ff'),
  crone: hex('#5d6876'), croneDark: hex('#3b4450'), croneFace: hex('#7f98b0'), hair: hex('#eef4f8'),
  mist: hex('#aeb6be'), mistDark: hex('#7c848c'), mistLight: hex('#d4dade'), black: hex('#121114'),
};

/** What this file draws. */
export const FINER2 = new Set(['thornling', 'bog_wisp', 'carrion_crow', 'cairn_troll', 'greenteeth', 'spriggan', 'knocker', 'gloomweaver', 'gorb_mother', 'crag_goat', 'frostling', 'cailleach', 'grey_man']);

/** A bent branch or limb in a few straight pieces, thinning as it goes. */
function bough(g, pts, r0, r1, n, col) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
    g.limb(pts[i], pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, n, col);
  }
}

/** A cluster of thin spikes (thorns, icicles, bristles) along a direction. */
function spikes(g, at, dir, len, r, col, count, spread, seed) {
  for (let i = 0; i < count; i++) {
    const a = seed + i * 2.399, s = spread * (0.4 + 0.6 * ((i * 0.618) % 1));
    const d = [dir[0] + Math.cos(a) * s, dir[1] + Math.sin(a) * s * 0.6, dir[2] + Math.sin(a) * s];
    const l = Math.hypot(...d) || 1, L = len * (0.7 + 0.5 * ((i * 0.37) % 1));
    g.limb(at, [at[0] + (d[0] / l) * L, at[1] + (d[1] / l) * L, at[2] + (d[2] / l) * L], r, 0.002, 4, col);
  }
}

/** A hand of long thin fingers reaching along +z from (x, y, z). */
function claws(g, x, y, z, k, len, r, col, tipCol, n = 4) {
  for (let i = 0; i < n; i++) {
    const t = (i - (n - 1) / 2) * 0.05;
    const mid = [x + k * t * 1.6, y - len * 0.15, z + len * 0.55], end = [x + k * t * 2.4, y - len * 0.45, z + len * 0.95];
    g.limb([x + k * t, y, z], mid, r, r * 0.8, 4, col); g.limb(mid, end, r * 0.8, 0.002, 4, tipCol);
  }
}

/** @param {any} g @param {string} type @returns {boolean} true when it drew this one */
export function finerMonster2(g, type) {
  switch (type) {
    case 'thornling': {
      // a walking briar: a twisted trunk on splayed roots, bramble arms, a
      // crown of thorns and leaves with a rose in it, two amber knots for eyes
      const bark = K.bark, dark = K.barkDark;
      const twist = (a, j) => 1 + 0.12 * Math.cos(a * 3 + j * 0.9);
      loft(g, [
        { y: 0.2, rx: 0.3, rz: 0.27, c: dark }, { y: 0.45, rx: 0.26, rz: 0.24, c: bark }, { y: 0.75, rx: 0.24, rz: 0.22, cz: 0.02, c: bark },
        { y: 1.0, rx: 0.3, rz: 0.27, cz: 0.04, c: shade(bark, 1.08) }, { y: 1.18, rx: 0.27, rz: 0.24, cz: 0.04, c: bark },
      ], { n: 12, fold: twist, paint: (a, j, c) => shade(c, 0.82 + 0.3 * (0.5 + 0.5 * Math.cos(a * 5 + j * 1.7))) });
      // a hollow of a face, the eyes deep in it
      g.ball(0, 0.98, 0.2, 0.15, dark, { sy: 0.8, sz: 0.5 });
      for (const k of [-1, 1]) { g.ball(k * 0.075, 1.0, 0.27, 0.045, K.black, { detail: 0 }); g.glow(1).ball(k * 0.075, 1.0, 0.295, 0.03, K.amber, { detail: 0 }).glow(0); }
      g.limb([-0.06, 0.88, 0.27], [0.06, 0.88, 0.27], 0.018, 0.018, 4, K.black);
      // roots for feet, four of them, curling out and down
      for (let i = 0; i < 4; i++) {
        const a = 0.5 + i * (TAU / 4), c = Math.cos(a), s = Math.sin(a);
        bough(g, [[s * 0.2, 0.3, c * 0.18], [s * 0.38, 0.16, c * 0.34], [s * 0.5, 0.02, c * 0.46]], 0.1, 0.03, 6, i % 2 ? dark : bark);
      }
      // bramble arms, thorny, ending in twig fingers
      for (const k of [-1, 1]) {
        const p = [[k * 0.24, 1.02, 0.02], [k * 0.5, 0.92, 0.12], [k * 0.62, 0.66, 0.28], [k * 0.6, 0.46, 0.44]];
        bough(g, p, 0.085, 0.04, 6, bark);
        for (let i = 0; i < 3; i++) spikes(g, p[i + 1], [k * 0.6, 0.5, 0.3], 0.12, 0.018, K.thorn, 2, 0.8, i * 1.7 + k);
        for (let f = 0; f < 3; f++) g.limb(p[3], [p[3][0] + k * (f - 1) * 0.07, p[3][1] - 0.12, p[3][2] + 0.14], 0.025, 0.004, 4, dark);
      }
      // the crown: a tangle of briars with leaves, thorns and a rose
      g.wind(0.35, 1.2);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698, r = 0.18 + (i % 3) * 0.05;
        const b0 = [Math.sin(a) * 0.12, 1.16, Math.cos(a) * 0.1], b1 = [Math.sin(a) * r * 1.6, 1.38 + (i % 2) * 0.08, Math.cos(a) * r * 1.4], b2 = [Math.sin(a + 0.4) * r * 2.1, 1.44 + (i % 3) * 0.05, Math.cos(a + 0.4) * r * 1.8];
        bough(g, [b0, b1, b2], 0.045, 0.012, 5, i % 2 ? bark : dark);
        spikes(g, b1, [Math.sin(a), 0.7, Math.cos(a)], 0.1, 0.015, K.thorn, 2, 0.9, i);
        g.ball(b2[0], b2[1], b2[2], 0.09, i % 3 ? K.leaf : K.leafLight, { detail: 0, sy: 0.55, jitter: 0.3 });
      }
      g.ball(0, 1.34, 0, 0.2, K.leaf, { detail: 0, jitter: 0.35, sy: 0.7 });
      g.ball(0.16, 1.44, 0.14, 0.07, K.rose, { detail: 0 }); g.ball(-0.18, 1.4, -0.08, 0.045, K.berry, { detail: 0 }); g.ball(-0.05, 1.47, 0.18, 0.04, K.berry, { detail: 0 });
      g.wind(0);
      return true;
    }
    case 'bog_wisp': {
      // a lantern-ghost of the fen: a pale hooded shape that thins to wisps
      // below, a cold flame glowing in its breast and a little lamp held out
      const body = K.wisp, deep = K.wispDeep;
      loft(g, [
        { y: 0.15, rx: 0.05, rz: 0.05, cz: -0.25, c: deep }, { y: 0.4, rx: 0.16, rz: 0.15, cz: -0.14, c: mix(deep, body, 0.4) }, { y: 0.75, rx: 0.3, rz: 0.27, cz: -0.04, c: body },
        { y: 1.1, rx: 0.34, rz: 0.3, c: light(body, 0.1) }, { y: 1.38, rx: 0.27, rz: 0.25, c: body },
      ], { n: 18, fold: (a, j) => 1 + [0.25, 0.18, 0.1, 0.04, 0][j] * Math.cos(a * 5), sway: (j) => [0.9, 0.6, 0.3, 0.05, 0][j], paint: (a, j, c) => shade(c, 0.86 + 0.2 * (0.5 + 0.5 * Math.cos(a * 5))) });
      // the hood and a face of two dark hollows
      loft(g, [{ y: 1.3, rx: 0.27, rz: 0.26, c: body }, { y: 1.55, rx: 0.25, rz: 0.27, c: light(body, 0.08) }, { y: 1.74, rx: 0.16, rz: 0.19, cz: -0.03, c: body }, { y: 1.8, rx: 0.02, rz: 0.03, cz: -0.14, c: body }], { n: 16, skip: (a, j) => j < 2 && off(a) < 0.62 });
      loft(g, [{ y: 1.33, rx: 0.2, c: deep }, { y: 1.55, rx: 0.2, c: deep }, { y: 1.7, rx: 0.13, c: deep }], { n: 10, a0: 0.62, a1: TAU - 0.62 });
      g.ball(0, 1.5, 0.08, 0.15, mix(deep, body, 0.3), { sz: 0.8 });
      for (const k of [-1, 1]) g.glow(1).ball(k * 0.06, 1.52, 0.19, 0.03, K.flame, { detail: 0 }).glow(0);
      // the cold flame inside, showing through a rent in the breast
      g.glow(1).ball(0, 1.02, 0.24, 0.12, K.flame, { sy: 1.3 }).ball(0, 1.12, 0.27, 0.06, [1, 1, 1], { detail: 0 }).glow(0);
      // wisps trailing behind
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.11; g.wind(0.8, 0.2); bough(g, [[x, 0.45, -0.18], [x * 1.4, 0.3, -0.42], [x * 1.8, 0.2, -0.66 - i * 0.05]], 0.05, 0.004, 5, mix(deep, body, 0.5)); g.wind(0); }
      // thin arms, one holding out a lamp on a crook
      for (const k of [-1, 1]) {
        g.limb([k * 0.3, 1.2, 0.02], [k * 0.42, 0.95, 0.24], 0.06, 0.04, 6, body); g.limb([k * 0.42, 0.95, 0.24], [k * 0.38, 0.92, 0.46], 0.04, 0.03, 6, light(body, 0.1));
        for (let f = 0; f < 3; f++) g.limb([k * 0.38, 0.92, 0.46], [k * (0.36 + f * 0.03), 0.86, 0.56], 0.015, 0.003, 4, body);
      }
      g.limb([0.38, 0.92, 0.5], [0.4, 1.2, 0.62], 0.02, 0.018, 4, K.barkDark); g.limb([0.4, 1.2, 0.62], [0.5, 1.22, 0.74], 0.018, 0.015, 4, K.barkDark);
      g.limb([0.5, 1.2, 0.74], [0.5, 1.08, 0.74], 0.006, 0.006, 3, K.iron);
      g.shine(0.6).cyl(0.5, 0.92, 0.74, 0.05, 0.06, 0.16, 6, K.iron, { bottom: true }).shine(0);
      g.glow(1).ball(0.5, 0.99, 0.74, 0.055, K.flame, { detail: 0 }).glow(0);
      return true;
    }
    case 'carrion_crow': {
      // a crow the size of a child, hunched on big talons, wings half open,
      // a ragged tail fan, a heavy beak and coal-red eyes
      const ink = K.ink, sheen = K.sheen;
      hull(g, [
        { z: -0.42, y: 0.78, rx: 0.08, c: ink }, { z: -0.28, y: 0.78, rx: 0.2, ry: 0.22, c: ink }, { z: -0.02, y: 0.82, rx: 0.28, ry: 0.32, c: sheen },
        { z: 0.22, y: 0.92, rx: 0.27, ry: 0.32, c: ink }, { z: 0.38, y: 1.08, rx: 0.2, ry: 0.22, c: ink },
      ], { n: 12, paint: (a, j, c) => mix(c, sheen, Math.max(0, Math.cos(a)) * 0.35) });
      // head and the ruff of hackles under it
      g.ball(0, 1.28, 0.42, 0.2, ink, { sz: 1.15 });
      for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.47; g.limb([Math.sin(a) * 0.12, 1.12, 0.36 + Math.cos(a) * 0.08], [Math.sin(a) * 0.22, 1.0, 0.36 + Math.cos(a) * 0.14], 0.05, 0.006, 4, i % 2 ? ink : sheen); }
      hull(g, [{ z: 0.55, y: 1.27, rx: 0.075, ry: 0.07, c: K.beak }, { z: 0.72, y: 1.22, rx: 0.05, ry: 0.045, c: K.beak }, { z: 0.86, y: 1.15, rx: 0.012, ry: 0.012, c: shade(K.beak, 0.7) }], { n: 8 });
      for (const k of [-1, 1]) { g.ball(k * 0.11, 1.32, 0.52, 0.045, K.black, { detail: 0 }); g.glow(1).ball(k * 0.115, 1.325, 0.545, 0.024, K.red, { detail: 0 }).glow(0); }
      // the wings: long primaries splayed like fingers, held out and down
      for (const k of [-1, 1]) {
        const sh = [k * 0.24, 1.0, 0.18], el = [k * 0.6, 1.2, 0.0], wr = [k * 0.95, 1.05, -0.12];
        g.limb(sh, el, 0.07, 0.05, 6, ink); g.limb(el, wr, 0.05, 0.03, 6, ink);
        for (let i = 0; i < 9; i++) {
          const t = i / 8, root = [sh[0] + (wr[0] - sh[0]) * t, sh[1] + (wr[1] - sh[1]) * t * 0.5 + 0.1 * Math.sin(t * Math.PI), sh[2] + (wr[2] - sh[2]) * t];
          const len = 0.35 + t * 0.45, aim = [k * (0.2 + t * 0.6), -0.55 - t * 0.2, -0.45 - t * 0.2], l = Math.hypot(...aim);
          const end = [root[0] + (aim[0] / l) * len, root[1] + (aim[1] / l) * len, root[2] + (aim[2] / l) * len];
          const w = 0.1;
          const A = [root[0], root[1] + w * 0.3, root[2] + w], B = [root[0], root[1] - w * 0.3, root[2] - w];
          if (k > 0) { g.tri(A, B, end, i % 2 ? ink : sheen); g.tri(B, A, end, shade(ink, 0.8)); } else { g.tri(B, A, end, i % 2 ? ink : sheen); g.tri(A, B, end, shade(ink, 0.8)); }
        }
        // legs and talons
        g.limb([k * 0.12, 0.66, 0.02], [k * 0.14, 0.38, 0.06], 0.07, 0.035, 6, ink);
        g.limb([k * 0.14, 0.38, 0.06], [k * 0.15, 0.06, 0.08], 0.03, 0.025, 5, K.beak);
        for (const [dx, dz] of [[-0.08, 0.14], [0, 0.17], [0.08, 0.14], [0, -0.12]]) g.limb([k * 0.15, 0.05, 0.08], [k * 0.15 + dx, 0.01, 0.08 + dz], 0.02, 0.004, 4, K.beak);
      }
      // the tail fan, ragged
      for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.2, L = 0.42 + (i % 2) * 0.08; const r = [0, 0.78, -0.38], e = [Math.sin(a) * L, 0.62, -0.38 - Math.cos(a) * L]; g.tri([r[0] - 0.05, r[1], r[2]], [r[0] + 0.05, r[1], r[2]], e, i % 2 ? ink : sheen); g.tri([r[0] + 0.05, r[1], r[2]], [r[0] - 0.05, r[1], r[2]], e, shade(ink, 0.8)); }
      return true;
    }
    case 'cairn_troll': {
      // a cairn that stood up: a hunched body of fitted stones, lichen and
      // moss on the shoulders, arms long enough to lean on, a small head sunk
      // between them with ember eyes, a standing stone grown into its back
      const st = K.stone, dk = K.stoneDark, lt = K.stoneLight;
      const lump = (a, j) => 1 + 0.08 * Math.cos(a * 4 + j * 2.1) + 0.05 * Math.cos(a * 9 + j);
      loft(g, [
        { y: 0.75, rx: 0.62, rz: 0.52, cz: -0.08, c: dk }, { y: 1.05, rx: 0.84, rz: 0.68, cz: -0.02, c: st }, { y: 1.5, rx: 0.98, rz: 0.78, cz: 0.08, c: st },
        { y: 1.95, rx: 0.9, rz: 0.72, cz: 0.18, c: lt }, { y: 2.22, rx: 0.6, rz: 0.52, cz: 0.24, c: st }, { y: 2.32, rx: 0.2, rz: 0.2, cz: 0.26, c: st },
      ], { n: 14, fold: lump, top: true, paint: (a, j, c) => (j >= 3 && Math.cos(a) < -0.2 ? mix(c, K.moss, 0.55) : shade(c, 0.86 + 0.24 * (0.5 + 0.5 * Math.cos(a * 4 + j * 2.1)))) });
      // the seams between the stones
      for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6, y = 1.3 + (i % 2) * 0.35; g.limb([Math.sin(a) * 0.98, y, Math.cos(a) * 0.78 + 0.08], [Math.sin(a + 0.35) * 0.98, y + 0.12, Math.cos(a + 0.35) * 0.78 + 0.08], 0.03, 0.03, 4, shade(dk, 0.7)); }
      // stumpy legs of stacked stone
      for (const k of [-1, 1]) { g.ball(k * 0.42, 0.55, -0.02, 0.36, dk, { jitter: 0.2, detail: 0 }); g.ball(k * 0.46, 0.2, 0.04, 0.33, st, { jitter: 0.2, detail: 0, sy: 0.7 }); }
      // the head, low and forward, a brow like a lintel
      g.ball(0, 2.18, 0.72, 0.36, st, { jitter: 0.12, sy: 0.85 });
      g.box(0, 2.34, 0.92, 0.5, 0.1, 0.18, dk);
      for (const k of [-1, 1]) { g.ball(k * 0.13, 2.22, 1.0, 0.06, K.black, { detail: 0 }); g.glow(1).ball(k * 0.13, 2.22, 1.04, 0.04, K.fire, { detail: 0 }).glow(0); }
      g.box(0, 2.02, 1.0, 0.26, 0.05, 0.08, K.black);
      for (const x of [-0.1, 0.1]) g.cyl(x, 1.98, 1.02, 0.03, 0, 0.1, 3, lt);
      // the arms: boulders for shoulders, long forearms, knuckles on the ground
      for (const k of [-1, 1]) {
        g.ball(k * 0.98, 1.92, 0.22, 0.42, lt, { jitter: 0.25, detail: 0 });
        g.ball(k * 1.0, 2.2, 0.15, 0.28, K.moss, { jitter: 0.35, detail: 0, sy: 0.55 });
        g.limb([k * 1.08, 1.75, 0.3], [k * 1.2, 1.1, 0.45], 0.3, 0.26, 7, st);
        g.ball(k * 1.2, 1.08, 0.46, 0.28, dk, { jitter: 0.2, detail: 0 });
        g.limb([k * 1.2, 1.05, 0.48], [k * 1.16, 0.38, 0.62], 0.26, 0.3, 7, dk);
        g.ball(k * 1.16, 0.28, 0.66, 0.34, st, { jitter: 0.25, detail: 0, sy: 0.8 });
        for (const t of [-0.16, 0, 0.16]) g.ball(k * 1.16 + t, 0.1, 0.92, 0.12, lt, { detail: 0 });
      }
      // the standing stone in its back, with a ring carved on it
      g.box(0, 2.1, -0.62, 0.42, 1.5, 0.26, lt, 0.08);
      g.limb([-0.12, 2.35, -0.48], [0.12, 2.35, -0.48], 0.04, 0.04, 6, K.lichen);
      g.ball(0.18, 2.75, -0.5, 0.12, K.lichen, { detail: 0, sy: 0.4 });
      // lichen in patches
      for (let i = 0; i < 6; i++) { const a = 1.5 + i * 0.9; g.ball(Math.sin(a) * 0.9, 1.2 + (i % 3) * 0.3, Math.cos(a) * 0.72, 0.1, K.lichen, { detail: 0, sy: 0.35 }); }
      return true;
    }
    case 'greenteeth': {
      // Jenny Greenteeth risen from the water: a skirt of pondweed, a long
      // thin body, a green grin full of teeth, hair like weed down her back,
      // and arms that reach
      const skin = K.hag, dark = K.hagDark;
      loft(g, [
        { y: 0.02, rx: 0.56, rz: 0.52, c: K.weed }, { y: 0.35, rx: 0.42, rz: 0.38, c: K.weed }, { y: 0.72, rx: 0.28, rz: 0.24, c: mix(K.weed, dark, 0.5) },
      ], { n: 20, fold: (a, j) => 1 + [0.16, 0.1, 0.04][j] * Math.cos(a * 7), lift: (a, j) => (j ? 0 : Math.round((a / TAU) * 20) % 2 ? 0.12 : -0.02), sway: (j) => [0.6, 0.3, 0][j], paint: (a, j, c) => shade(c, 0.8 + 0.3 * (0.5 + 0.5 * Math.cos(a * 7))) });
      loft(g, [
        { y: 0.7, rx: 0.22, rz: 0.18, c: dark }, { y: 1.0, rx: 0.24, rz: 0.19, cz: 0.04, c: skin }, { y: 1.3, rx: 0.27, rz: 0.2, cz: 0.08, c: skin },
        { y: 1.48, rx: 0.13, rz: 0.11, cz: 0.12, c: shade(skin, 0.9) },
      ], { n: 14, paint: pelt(light(skin, 0.1)) });
      for (let i = 0; i < 4; i++) g.limb([-0.12, 1.08 + i * 0.07, 0.2], [0.12, 1.08 + i * 0.07, 0.2], 0.012, 0.012, 3, dark);
      // the head: long jaw, sunken cheeks, the grin
      hull(g, [
        { z: 0.02, y: 1.72, rx: 0.15, ry: 0.15, c: skin }, { z: 0.12, y: 1.75, rx: 0.18, ry: 0.19, c: skin }, { z: 0.24, y: 1.68, rx: 0.15, ry: 0.19, c: light(skin, 0.06) },
        { z: 0.31, y: 1.6, rx: 0.1, ry: 0.13, c: skin },
      ], { n: 12 });
      g.box(0, 1.56, 0.34, 0.16, 0.05, 0.05, K.black);
      for (let i = 0; i < 6; i++) { const x = -0.065 + i * 0.026; g.cyl(x, 1.585, 0.35, 0.011, 0, -0.05, 3, K.tooth); g.cyl(x + 0.013, 1.535, 0.35, 0.011, 0, 0.045, 3, K.tooth); }
      g.cyl(0, 1.64, 0.36, 0.03, 0.005, 0.12, 4, dark, { tipZ: 0.06 });
      for (const k of [-1, 1]) { g.ball(k * 0.07, 1.73, 0.31, 0.04, K.black, { detail: 0 }); g.glow(1).ball(k * 0.07, 1.73, 0.335, 0.022, K.eyeGreen, { detail: 0 }).glow(0); }
      // weed for hair, long strands down the back and over the shoulders
      g.wind(0.55, 1.4);
      for (let i = 0; i < 13; i++) {
        const a = -2.3 + i * 0.38, x = Math.sin(a) * 0.16, z = Math.cos(a) * 0.14 + 0.08;
        bough(g, [[x, 1.86, z], [x * 1.7, 1.6, z - 0.12], [x * 2.0, 1.1 - (i % 3) * 0.1, z - 0.2]], 0.04, 0.008, 4, i % 2 ? K.weed : K.weedLight);
      }
      g.ball(0, 1.82, 0.08, 0.17, K.weed, { detail: 0, sy: 0.6, jitter: 0.2 });
      g.wind(0);
      // arms reaching forward, long fingers webbed with weed
      for (const k of [-1, 1]) {
        g.ball(k * 0.27, 1.36, 0.08, 0.08, skin, { detail: 0 });
        g.limb([k * 0.28, 1.34, 0.08], [k * 0.4, 1.18, 0.38], 0.06, 0.045, 6, skin); g.limb([k * 0.4, 1.18, 0.38], [k * 0.36, 1.2, 0.72], 0.045, 0.035, 6, shade(skin, 0.92));
        claws(g, k * 0.36, 1.2, 0.74, k, 0.24, 0.016, skin, dark);
        g.tri([k * 0.33, 1.18, 0.8], [k * 0.41, 1.18, 0.8], [k * 0.37, 1.1, 0.93], mix(K.weed, skin, 0.3));
      }
      return true;
    }
    case 'spriggan': {
      // a knee-high woodling in bark and a cloak of leaves, an acorn cup for
      // a hat, wide gold eyes, twig arms and an acorn to throw
      const bark = K.barkLight, dark = K.bark;
      loft(g, [{ y: 0.32, rx: 0.2, rz: 0.17, c: dark }, { y: 0.5, rx: 0.22, rz: 0.19, c: bark }, { y: 0.66, rx: 0.17, rz: 0.15, c: bark }], { n: 12, top: true, paint: (a, j, c) => shade(c, 0.85 + 0.25 * (0.5 + 0.5 * Math.cos(a * 6))) });
      // a cloak of leaves, overlapping, over the shoulders
      g.wind(0.3, 0.4);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) {
        const a = 1.0 + i * 0.53, y = 0.68 - r * 0.16, R = 0.2 + r * 0.04;
        const p = [Math.sin(a) * R, y, Math.cos(a) * R * 0.9], q = [Math.sin(a) * (R + 0.08), y - 0.2, Math.cos(a) * (R + 0.08) * 0.9];
        g.quad([p[0] - Math.cos(a) * 0.06, p[1], p[2] + Math.sin(a) * 0.06], [p[0] + Math.cos(a) * 0.06, p[1], p[2] - Math.sin(a) * 0.06], [q[0] + Math.cos(a) * 0.05, q[1], q[2] - Math.sin(a) * 0.05], [q[0] - Math.cos(a) * 0.05, q[1], q[2] + Math.sin(a) * 0.05], (i + r) % 2 ? K.leaf : K.leafLight);
      }
      g.wind(0);
      // head: round, bark-brown, gold eyes, a twig nose
      g.ball(0, 0.82, 0.02, 0.19, light(bark, 0.08), { sy: 0.95 });
      for (const k of [-1, 1]) eye(g, k * 0.075, 0.84, 0.15, 0.055, K.gold);
      g.limb([0, 0.8, 0.19], [0, 0.78, 0.29], 0.02, 0.006, 4, dark);
      g.limb([-0.05, 0.74, 0.17], [0.05, 0.74, 0.17], 0.01, 0.01, 3, K.black);
      // the acorn cup, scaled in rings, with a stalk
      loft(g, [{ y: 0.88, rx: 0.23, c: K.acornCap }, { y: 0.96, rx: 0.24, c: light(K.acornCap, 0.12) }, { y: 1.02, rx: 0.2, c: K.acornCap }, { y: 1.06, rx: 0.1, c: light(K.acornCap, 0.1) }], { n: 14, top: true, paint: (a, j, c) => shade(c, 0.85 + 0.3 * (Math.round((a / TAU) * 14 + j) % 2)) });
      g.limb([0, 1.05, 0], [0.03, 1.15, -0.03], 0.02, 0.012, 4, dark);
      // twig arms and legs
      for (const k of [-1, 1]) {
        bough(g, [[k * 0.16, 0.6, 0.02], [k * 0.3, 0.48, 0.1], [k * 0.34, 0.36, 0.2]], 0.035, 0.018, 5, dark);
        for (let f = 0; f < 3; f++) g.limb([k * 0.34, 0.36, 0.2], [k * (0.32 + f * 0.03), 0.3, 0.27], 0.012, 0.003, 3, dark);
        bough(g, [[k * 0.09, 0.34, 0], [k * 0.12, 0.16, 0.03], [k * 0.12, 0.02, 0.08]], 0.045, 0.03, 5, dark);
        g.ball(k * 0.12, 0.02, 0.12, 0.05, K.barkDark, { detail: 0, sy: 0.5, sz: 1.5 });
      }
      // an acorn in the right hand
      g.ball(0.35, 0.3, 0.27, 0.06, K.acorn, { sy: 1.2, detail: 0 }); g.ball(0.35, 0.36, 0.27, 0.05, K.acornCap, { sy: 0.5, detail: 0 });
      return true;
    }
    case 'knocker': {
      // a mine sprite: squat and broad, a nose like a parsnip, a beard of
      // soot to the belt, a peaked cap, a pick on the shoulder and a lamp
      const skin = K.skinK, soot = K.soot, cloth = K.cloth;
      loft(g, [{ y: 0.22, rx: 0.3, rz: 0.26, c: shade(cloth, 0.85) }, { y: 0.42, rx: 0.36, rz: 0.31, c: cloth }, { y: 0.62, rx: 0.33, rz: 0.28, c: cloth }, { y: 0.74, rx: 0.22, rz: 0.2, c: shade(cloth, 0.9) }], { n: 14, top: true });
      loft(g, [{ y: 0.36, rx: 0.37, rz: 0.32, c: K.barkDark }, { y: 0.42, rx: 0.375, rz: 0.325, c: K.barkDark }], { n: 14 });
      g.shine(0.8).box(0, 0.39, 0.33, 0.1, 0.07, 0.02, K.gold).shine(0);
      // head: big nose, beetle brows, the beard
      g.ball(0, 0.86, 0.02, 0.22, skin);
      hull(g, [{ z: 0.16, y: 0.86, rx: 0.06, ry: 0.06, c: skin }, { z: 0.3, y: 0.82, rx: 0.065, ry: 0.06, c: light(skin, 0.08) }, { z: 0.38, y: 0.77, rx: 0.045, ry: 0.045, c: hex('#a87a66') }], { n: 8 });
      for (const k of [-1, 1]) { g.ball(k * 0.08, 0.92, 0.18, 0.035, K.black, { detail: 0 }); g.glow(1).ball(k * 0.08, 0.92, 0.2, 0.02, K.fire, { detail: 0 }).glow(0); g.limb([k * 0.03, 0.97, 0.2], [k * 0.14, 0.99, 0.16], 0.025, 0.015, 4, soot); g.ball(k * 0.21, 0.86, 0, 0.05, skin, { sx: 0.5, detail: 0 }); }
      loft(g, [{ y: 0.42, rx: 0.02, rz: 0.02, cz: 0.3, c: soot }, { y: 0.6, rx: 0.16, rz: 0.08, cz: 0.24, c: soot }, { y: 0.78, rx: 0.19, rz: 0.1, cz: 0.18, c: shade(soot, 1.2) }], { n: 10, a0: -1.6, a1: 1.6, lift: (a, j) => (j ? 0 : Math.round((a / TAU) * 20) % 2 ? 0.05 : 0) });
      // the peaked cap, flopping back
      const from = g.n / STRIDE;
      loft(g, [{ y: 0.98, rx: 0.23, c: K.cap }, { y: 1.1, rx: 0.19, c: light(K.cap, 0.08) }, { y: 1.28, rx: 0.1, c: K.cap }, { y: 1.42, rx: 0.02, c: K.cap }], { n: 12, top: true });
      tip(g, from, -0.5, 0, 1.0);
      g.ball(0, 1.35, -0.32, 0.05, K.thorn, { detail: 0 });
      // boots and arms; the pick over the right shoulder, a lamp in the left hand
      for (const k of [-1, 1]) {
        g.limb([k * 0.13, 0.24, 0], [k * 0.15, 0.06, 0.02], 0.09, 0.08, 6, K.soot); g.ball(k * 0.15, 0.05, 0.08, 0.1, K.soot, { sy: 0.5, sz: 1.4, detail: 0 });
        g.limb([k * 0.3, 0.66, 0], [k * 0.4, 0.5, 0.1], 0.08, 0.065, 6, cloth); g.ball(k * 0.41, 0.48, 0.13, 0.065, skin, { detail: 0 });
      }
      g.limb([0.4, 0.46, 0.14], [0.2, 1.05, -0.22], 0.025, 0.025, 5, K.wood);
      g.shine(0.6); g.limb([0.2, 1.05, -0.22], [0.52, 1.18, -0.2], 0.035, 0.01, 5, K.iron); g.limb([0.2, 1.05, -0.22], [-0.06, 0.92, -0.24], 0.035, 0.01, 5, K.iron);
      g.limb([-0.41, 0.46, 0.14], [-0.41, 0.36, 0.14], 0.006, 0.006, 3, K.iron);
      g.cyl(-0.41, 0.2, 0.14, 0.07, 0.08, 0.16, 6, K.iron, { bottom: true }); g.cyl(-0.41, 0.36, 0.14, 0.08, 0.02, 0.05, 6, K.iron); g.shine(0);
      g.glow(1).ball(-0.41, 0.28, 0.14, 0.055, K.fire, { detail: 0 }).glow(0);
      return true;
    }
    case 'gloomweaver': {
      // a cave spider as big as a dog: a banded, bristled abdomen, a low
      // head with a cluster of pale eyes and fangs, eight legs bent high
      const body = K.spider, band = K.spiderBand;
      hull(g, [
        { z: -1.05, y: 0.62, rx: 0.08, c: body }, { z: -0.92, y: 0.64, rx: 0.32, ry: 0.28, c: body }, { z: -0.66, y: 0.68, rx: 0.46, ry: 0.4, c: body },
        { z: -0.38, y: 0.66, rx: 0.44, ry: 0.38, c: body }, { z: -0.16, y: 0.6, rx: 0.26, ry: 0.24, c: body }, { z: -0.08, y: 0.58, rx: 0.1, ry: 0.1, c: body },
      ], { n: 14, paint: (a, j, c) => (off(a) < 0.5 && j >= 1 && j <= 3 ? (Math.abs(((a + 0.25) % 0.7) - 0.35) < 0.08 ? band : mix(c, band, 0.25)) : c) });
      // a chevron on the back
      for (let i = 0; i < 3; i++) for (const k of [-1, 1]) g.limb([0, 1.02 - i * 0.04, -0.5 - i * 0.16], [k * 0.2, 0.96 - i * 0.05, -0.62 - i * 0.16], 0.028, 0.02, 4, band);
      hull(g, [{ z: -0.1, y: 0.56, rx: 0.2, ry: 0.16, c: body }, { z: 0.08, y: 0.58, rx: 0.26, ry: 0.2, c: light(body, 0.06) }, { z: 0.3, y: 0.54, rx: 0.2, ry: 0.16, c: body }, { z: 0.42, y: 0.5, rx: 0.1, ry: 0.09, c: body }], { n: 12 });
      // eyes: two big, four small, all pale and glowing
      for (const [x, y, z, r] of [[-0.07, 0.62, 0.4, 0.045], [0.07, 0.62, 0.4, 0.045], [-0.15, 0.64, 0.34, 0.03], [0.15, 0.64, 0.34, 0.03], [-0.04, 0.69, 0.35, 0.025], [0.04, 0.69, 0.35, 0.025]]) g.glow(1).ball(x, y, z, r, K.eyePale, { detail: 0 }).glow(0);
      for (const k of [-1, 1]) { g.limb([k * 0.07, 0.5, 0.42], [k * 0.08, 0.38, 0.5], 0.04, 0.03, 5, body); g.limb([k * 0.08, 0.38, 0.5], [k * 0.04, 0.3, 0.52], 0.028, 0.003, 4, K.thorn); }
      // eight legs: up from the body to a high knee, then down and out
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
        const z = 0.26 - i * 0.14, fan = (i - 1.5) * 0.45;
        const hip = [k * 0.2, 0.56, z], knee = [k * 0.6, 0.98 - Math.abs(i - 1.5) * 0.05, z + Math.sin(fan) * 0.3], ank = [k * 0.95, 0.5, z + Math.sin(fan) * 0.6], foot = [k * 1.08, 0.02, z + Math.sin(fan) * 0.72];
        g.limb(hip, knee, 0.055, 0.045, 5, body); g.ball(knee[0], knee[1], knee[2], 0.05, band, { detail: 0 });
        g.limb(knee, ank, 0.045, 0.035, 5, body); g.limb(ank, foot, 0.035, 0.008, 5, shade(body, 0.8));
        spikes(g, knee, [k * 0.5, 0.6, 0], 0.08, 0.01, K.spiderHair, 3, 0.9, i + k);
      }
      // a strand of web trailing from the spinnerets
      g.limb([0, 0.62, -1.06], [0, 0.0, -1.5], 0.006, 0.004, 3, K.frost);
      return true;
    }
    case 'gorb_mother': {
      // the Gorb Mother: a gorb grown to a hill, pale with age, a crown of
      // bone, tusks, pustules, egg sacs clinging to her flanks
      const skin = shade(C.gorb, 0.7);
      gorb(g, 3.9, skin, { warts: 18, ears: 0.6, tusks: true, horns: 0.3 });
      // a crown of bones round the top of her head
      for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.375; g.limb([Math.sin(a) * 1.05, 4.9, Math.cos(a) * 0.95 - 0.15], [Math.sin(a) * 1.15, 5.45 + (i % 2) * 0.35, Math.cos(a) * 1.05 - 0.2], 0.12, 0.02, 5, C.bone); }
      // egg sacs in clusters on her back and sides
      for (let i = 0; i < 16; i++) {
        const a = 2.0 + (i / 16) * 2.3 + ((i * 0.37) % 0.3), y = 1.2 + ((i * 5) % 7) * 0.42, r = 2.75 - Math.max(0, y - 3.2) * 0.8;
        g.ball(Math.sin(a) * r, y, Math.cos(a) * r * 0.95, 0.2 + (i % 3) * 0.08, mix(C.belly, hex('#d9a07a'), 0.4), { detail: 0 });
        if (i % 3 === 0) g.glow(1).ball(Math.sin(a) * (r + 0.12), y, Math.cos(a) * (r + 0.12) * 0.95, 0.07, hex('#e8ff9a'), { detail: 0 }).glow(0);
      }
      // a slick of gel round her feet
      loft(g, [{ y: 0.02, rx: 3.0, rz: 2.8, c: hex('#5c7a34') }, { y: 0.05, rx: 2.4, rz: 2.2, c: hex('#6f8f3e') }], { n: 20, top: true, fold: (a) => 1 + 0.12 * Math.cos(a * 5) });
      return true;
    }
    case 'crag_goat': {
      // a mountain goat: shaggy, deep-chested, horns that sweep back and
      // curl, a beard, neat dark hooves
      const coat = K.goat, dark = K.goatDark;
      hull(g, [
        { z: -0.5, y: 0.84, rx: 0.12, c: coat }, { z: -0.38, y: 0.84, rx: 0.26, ry: 0.27, c: coat }, { z: -0.05, y: 0.82, rx: 0.3, ry: 0.32, c: coat },
        { z: 0.25, y: 0.84, rx: 0.3, ry: 0.35, c: coat }, { z: 0.45, y: 0.92, rx: 0.22, ry: 0.26, c: coat },
      ], { n: 12, paint: pelt(light(coat, 0.1)) });
      // shag hanging from the belly and flanks
      g.wind(0.2, 0.5);
      for (const k of [-1, 1]) for (let i = 0; i < 6; i++) g.limb([k * 0.24, 0.72, 0.3 - i * 0.14], [k * 0.28, 0.46 + (i % 2) * 0.05, 0.28 - i * 0.15], 0.07, 0.008, 4, i % 2 ? coat : light(coat, 0.1));
      g.wind(0);
      // neck and head
      g.limb([0, 0.98, 0.4], [0, 1.14, 0.58], 0.17, 0.12, 8, coat);
      hull(g, [{ z: 0.5, y: 1.18, rx: 0.12, ry: 0.13, c: coat }, { z: 0.66, y: 1.16, rx: 0.13, ry: 0.13, c: coat }, { z: 0.8, y: 1.08, rx: 0.09, ry: 0.09, c: light(coat, 0.05) }, { z: 0.9, y: 1.02, rx: 0.06, ry: 0.06, c: dark }], { n: 10 });
      g.ball(0, 1.02, 0.92, 0.03, K.black, { detail: 0 });
      g.wind(0.2, 0.8); g.limb([0, 0.98, 0.82], [0, 0.8, 0.84], 0.05, 0.01, 5, light(coat, 0.15)); g.wind(0);
      for (const k of [-1, 1]) {
        eye(g, k * 0.1, 1.2, 0.72, 0.03, hex('#e8c060'), true);
        g.tri([k * 0.1, 1.24, 0.6], [k * 0.13, 1.2, 0.58], [k * 0.26, 1.24, 0.5], dark);
        // horns: up, back, and round in a curl
        const pts = [];
        for (let i = 0; i <= 6; i++) { const t = i / 6, a = t * 2.6; pts.push([k * (0.07 + t * 0.14), 1.28 + Math.sin(a) * 0.2, 0.62 - t * 0.2 - (1 - Math.cos(a)) * 0.12]); }
        bough(g, pts, 0.055, 0.015, 6, K.horn);
        // legs with a knee and a hoof
        for (const [z, fz] of [[0.32, 0.34], [-0.36, -0.32]]) {
          g.limb([k * 0.16, 0.7, z], [k * 0.17, 0.36, fz], 0.085, 0.05, 6, coat); g.limb([k * 0.17, 0.36, fz], [k * 0.17, 0.06, fz + 0.02], 0.045, 0.04, 6, dark);
          g.cyl(k * 0.17, 0, fz + 0.02, 0.05, 0.045, 0.07, 6, K.hoof, { bottom: true });
        }
      }
      g.limb([0, 0.92, -0.48], [0, 1.02, -0.58], 0.05, 0.02, 5, coat);
      return true;
    }
    case 'frostling': {
      // an imp of rime: a body of ice facets, icicles for hair, a frost-white
      // face with glowing eyes, a hailstone in its fist
      const ice = K.ice, deep = K.iceDeep, frost = K.frost;
      g.shine(0.5);
      loft(g, [{ y: 0.24, rx: 0.16, rz: 0.15, c: deep }, { y: 0.42, rx: 0.25, rz: 0.22, c: ice }, { y: 0.6, rx: 0.24, rz: 0.21, c: light(ice, 0.1) }, { y: 0.72, rx: 0.16, rz: 0.15, c: ice }], { n: 7, top: true, paint: (a, j, c) => shade(c, 0.85 + 0.3 * ((Math.round((a / TAU) * 7) + j) % 2)) });
      g.shine(0);
      // legs of ice, pointed feet
      for (const k of [-1, 1]) { g.limb([k * 0.09, 0.28, 0], [k * 0.12, 0.06, 0.03], 0.07, 0.05, 5, deep); g.limb([k * 0.12, 0.05, 0.02], [k * 0.13, 0.02, 0.16], 0.05, 0.01, 5, ice); }
      // the head: frost-white, a long chin, glowing eyes, a sharp grin
      g.ball(0, 0.86, 0.02, 0.2, frost, { sy: 1.05 });
      g.cyl(0, 0.78, 0.12, 0.08, 0.02, -0.12, 5, frost, { tipZ: 0.06 });
      for (const k of [-1, 1]) { g.ball(k * 0.075, 0.9, 0.16, 0.04, deep, { detail: 0 }); g.glow(1).ball(k * 0.075, 0.9, 0.185, 0.028, K.iceEye, { detail: 0 }).glow(0); g.tri([k * 0.14, 0.92, 0.08], [k * 0.15, 0.86, 0.06], [k * 0.3, 0.98, -0.02], ice); }
      for (let i = 0; i < 5; i++) g.cyl(-0.05 + i * 0.025, 0.8, 0.19, 0.01, 0, -0.03, 3, [1, 1, 1]);
      // icicle hair, sweeping back
      g.shine(0.6); spikes(g, [0, 0.98, -0.02], [0, 0.8, -0.6], 0.32, 0.045, deep, 7, 0.7, 0.3); spikes(g, [0, 1.0, 0.04], [0, 1, -0.2], 0.24, 0.035, ice, 5, 0.6, 1.9); g.shine(0);
      // arms: one raised with a hailstone, the other clawed
      g.limb([0.2, 0.62, 0], [0.34, 0.72, 0.12], 0.05, 0.04, 5, ice); g.limb([0.34, 0.72, 0.12], [0.36, 0.92, 0.2], 0.04, 0.035, 5, ice);
      g.glow(1).ball(0.37, 0.99, 0.22, 0.08, hex('#dff8ff'), { detail: 1 }).glow(0);
      g.limb([-0.2, 0.62, 0], [-0.34, 0.5, 0.12], 0.05, 0.04, 5, ice);
      claws(g, -0.34, 0.5, 0.13, -1, 0.14, 0.012, ice, frost, 3);
      // frost crystals on the shoulders
      g.shine(0.6); for (const k of [-1, 1]) spikes(g, [k * 0.2, 0.68, -0.02], [k * 0.5, 0.8, -0.1], 0.14, 0.03, deep, 3, 0.6, k); g.shine(0);
      return true;
    }
    case 'cailleach': {
      // the Cailleach, winter's old woman: bent under a great hooded cloak
      // that drags in the snow, a blue face with a long nose, white hair, one
      // bony hand out and a staff topped with ice
      const cloak = K.crone, dark = K.croneDark;
      const from = g.n / STRIDE;
      loft(g, [
        { y: 0.02, rx: 0.95, rz: 0.88, c: dark }, { y: 0.4, rx: 0.78, rz: 0.72, c: cloak }, { y: 1.1, rx: 0.58, rz: 0.52, c: cloak },
        { y: 1.75, rx: 0.52, rz: 0.46, cz: 0.08, c: light(cloak, 0.06) }, { y: 2.2, rx: 0.42, rz: 0.38, cz: 0.2, c: cloak },
      ], { n: 26, fold: (a, j) => 1 + [0.1, 0.08, 0.06, 0.03, 0.02][j] * Math.cos(a * 8), lift: (a, j) => (j ? 0 : Math.round((a / TAU) * 26) % 2 ? 0.12 : -0.01), sway: (j) => [0.45, 0.3, 0.1, 0, 0][j], paint: (a, j, c) => shade(c, 0.8 + 0.28 * (0.5 + 0.5 * Math.cos(a * 8))) });
      // snow caught on the hem and shoulders
      loft(g, [{ y: 0.03, rx: 0.99, rz: 0.92, c: K.hair }, { y: 0.12, rx: 0.96, rz: 0.89, c: K.frost }], { n: 26, fold: (a) => 1 + 0.1 * Math.cos(a * 8) });
      // the hood, tipped forward, the face deep in it
      loft(g, [{ y: 2.1, rx: 0.4, rz: 0.38, cz: 0.24, c: dark }, { y: 2.4, rx: 0.42, rz: 0.44, cz: 0.32, c: cloak }, { y: 2.72, rx: 0.34, rz: 0.38, cz: 0.3, c: light(cloak, 0.08) }, { y: 2.92, rx: 0.14, rz: 0.2, cz: 0.2, c: cloak }, { y: 2.96, rx: 0.02, rz: 0.03, cz: 0.02, c: cloak }], { n: 20, skip: (a, j) => j < 2 && off(a) < 0.65 });
      loft(g, [{ y: 2.14, rx: 0.32, c: K.black }, { y: 2.42, rx: 0.34, c: K.black }, { y: 2.7, rx: 0.26, c: K.black }], { n: 12, a0: 0.65, a1: TAU - 0.65 });
      tip(g, from, 0.12, 0, 0.5);
      // the face: blue, gaunt, a long nose and chin, eyes of ice
      const fy = 2.38, fz = 0.66;
      g.ball(0, fy, fz - 0.06, 0.2, K.croneFace, { sy: 1.2, sz: 0.9 });
      hull(g, [{ z: fz + 0.08, y: fy + 0.04, rx: 0.04, ry: 0.05, c: K.croneFace }, { z: fz + 0.26, y: fy - 0.06, rx: 0.03, ry: 0.03, c: shade(K.croneFace, 0.9) }], { n: 6 });
      g.ball(0, fy - 0.2, fz + 0.06, 0.07, K.croneFace, { detail: 0, sz: 1.3 });
      for (const k of [-1, 1]) { g.ball(k * 0.075, fy + 0.07, fz + 0.08, 0.04, K.black, { detail: 0 }); g.glow(1).ball(k * 0.075, fy + 0.07, fz + 0.11, 0.024, K.iceEye, { detail: 0 }).glow(0); }
      // white hair spilling out of the hood
      g.wind(0.4, 2.0);
      for (let i = 0; i < 10; i++) { const x = -0.27 + i * 0.06; bough(g, [[x, 2.55, 0.55], [x * 1.3, 2.2, 0.66], [x * 1.4, 1.75 + (i % 3) * 0.1, 0.7]], 0.035, 0.008, 4, i % 2 ? K.hair : K.frost); }
      g.wind(0);
      // a sleeve and a bony hand reaching out; the other on the staff
      g.limb([0.48, 1.95, 0.4], [0.72, 1.6, 0.8], 0.16, 0.2, 8, cloak, { caps: false }); g.ball(0.72, 1.6, 0.8, 0.17, K.black, { detail: 0 });
      g.limb([0.72, 1.6, 0.84], [0.76, 1.58, 0.98], 0.05, 0.05, 5, K.croneFace);
      claws(g, 0.76, 1.58, 1.0, 1, 0.2, 0.016, K.croneFace, K.hair);
      g.limb([-0.5, 1.9, 0.35], [-0.8, 1.55, 0.6], 0.16, 0.2, 8, cloak, { caps: false }); g.ball(-0.82, 1.5, 0.62, 0.09, K.croneFace, { detail: 0 });
      g.limb([-0.84, 0.0, 0.66], [-0.84, 2.9, 0.62], 0.06, 0.045, 6, K.barkDark);
      for (let i = 0; i < 3; i++) g.limb([-0.84, 2.6 + i * 0.1, 0.62], [-0.84 + (i - 1) * 0.15, 2.85 + i * 0.08, 0.62], 0.025, 0.006, 4, K.barkDark);
      g.shine(0.7); spikes(g, [-0.84, 2.9, 0.62], [0, 1, 0], 0.4, 0.07, K.ice, 5, 0.5, 0.5); g.shine(0);
      g.glow(1).ball(-0.84, 3.02, 0.62, 0.09, K.iceEye, { detail: 1 }).glow(0);
      return true;
    }
    case 'grey_man': {
      // Am Fear Liath Mòr: a tall grey shape out of the mist, thin as a post,
      // stooped, arms down to its knees, a small head with no face but two
      // holes, mist pooling where its feet should be
      const grey = K.mist, dark = K.mistDark;
      loft(g, [
        { y: 0.0, rx: 0.7, rz: 0.66, c: K.mistLight }, { y: 0.3, rx: 0.5, rz: 0.46, c: grey }, { y: 0.9, rx: 0.34, rz: 0.3, c: grey },
        { y: 1.7, rx: 0.36, rz: 0.3, cz: 0.05, c: light(grey, 0.05) }, { y: 2.4, rx: 0.44, rz: 0.34, cz: 0.18, c: grey }, { y: 2.78, rx: 0.3, rz: 0.26, cz: 0.3, c: dark },
      ], { n: 16, fold: (a, j) => 1 + [0.2, 0.12, 0.04, 0.03, 0.03, 0][j] * Math.cos(a * 5), sway: (j) => [0.8, 0.5, 0.1, 0, 0, 0][j], paint: (a, j, c) => shade(c, 0.82 + 0.25 * (0.5 + 0.5 * Math.cos(a * 5 + j))) });
      // ribs showing through, faintly
      for (let r = 0; r < 4; r++) for (const k of [-1, 1]) g.limb([0, 2.2 - r * 0.16, 0.44], [k * 0.3, 2.1 - r * 0.17, 0.3], 0.025, 0.02, 4, dark);
      // the head: long, smooth, no features but two dark holes
      g.limb([0, 2.72, 0.32], [0, 2.92, 0.5], 0.13, 0.1, 7, grey);
      g.ball(0, 3.12, 0.58, 0.24, light(grey, 0.08), { sy: 1.35 });
      for (const k of [-1, 1]) g.ball(k * 0.08, 3.16, 0.79, 0.055, K.black, { detail: 0, sy: 1.4, sz: 0.5 });
      g.ball(0, 2.95, 0.78, 0.04, K.black, { detail: 0, sx: 1.6, sy: 0.6, sz: 0.5 });
      // long arms down past the knees, long fingers
      for (const k of [-1, 1]) {
        g.ball(k * 0.42, 2.55, 0.22, 0.14, grey);
        g.limb([k * 0.44, 2.52, 0.22], [k * 0.62, 1.6, 0.34], 0.11, 0.08, 7, grey); g.ball(k * 0.62, 1.6, 0.34, 0.085, dark, { detail: 0 });
        g.limb([k * 0.62, 1.58, 0.34], [k * 0.64, 0.82, 0.5], 0.08, 0.06, 7, shade(grey, 0.92));
        for (let f = 0; f < 4; f++) bough(g, [[k * (0.6 + f * 0.03), 0.8, 0.52], [k * (0.6 + f * 0.05), 0.55, 0.6], [k * (0.58 + f * 0.06), 0.36, 0.56]], 0.022, 0.004, 4, dark);
      }
      // mist curling round its feet
      for (let i = 0; i < 7; i++) { const a = i * 0.9; g.wind(0.6, 0); g.ball(Math.cos(a) * 0.85, 0.2, Math.sin(a) * 0.85, 0.42, mix(K.mistLight, K.mist, 0.4), { detail: 1, jitter: 0.3, sy: 0.45 }); g.wind(0); }
      return true;
    }
  }
  return false;
}
