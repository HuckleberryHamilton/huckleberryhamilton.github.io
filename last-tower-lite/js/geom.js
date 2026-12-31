// Shapes everybody agrees on: the eight sided wall, the keep and what a body may walk through.
import { MAP, PADS } from './data.js';

export const hyp = (a, b) => Math.sqrt(a * a + b * b);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const SEG = Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return { nx: Math.sin(a), nz: -Math.cos(a), ux: Math.cos(a), uz: Math.sin(a), gate: k % 2 === 0 }; });

let oD = 0, oK = 0;
/** How far out (x,z) is, measured across the wall it faces. The side is left in octK(). */
export function octD(x, z) { oD = -1e9; for (let k = 0; k < 8; k++) { const s = SEG[k], d = x * s.nx + z * s.nz; if (d > oD) { oD = d; oK = k; } } return oD; }
export const octK = () => oK;
export const lat = (k, x, z) => x * SEG[k].ux + z * SEG[k].uz;
export const at = (k, d, t) => [SEG[k].nx * d + SEG[k].ux * t, SEG[k].nz * d + SEG[k].uz * t];

/** Move a hero by (dx,dz) through the world: gates let the Watch by, whole walls do not. */
export function moveHero(W, h, dx, dz) {
  const len = hyp(dx, dz), n = Math.max(1, Math.ceil(len / .35)), r = .45;
  for (let i = 0; i < n; i++) {
    const d0 = octD(h.x, h.z); let x = h.x + dx / n, z = h.z + dz / n;
    const d = octD(x, z), k = oK, half = MAP.band + r, off = d - MAP.apo;
    if (Math.abs(off) < half && W.segs[k].hp > 0) {
      const t = lat(k, x, z);
      if (!(SEG[k].gate && Math.abs(t) < MAP.gate - .1)) {
        const inGate = SEG[k].gate && Math.abs(lat(k, h.x, h.z)) < MAP.gate && Math.abs(d0 - MAP.apo) < half - .02;
        if (inGate) { const c = Math.sign(t) * (MAP.gate - .12); x += SEG[k].ux * (c - t); z += SEG[k].uz * (c - t); }
        else { const to = MAP.apo + (d0 >= MAP.apo ? half : -half); x += SEG[k].nx * (to - d); z += SEG[k].nz * (to - d); }
      }
    }
    const K = MAP.keep, b = K.r + r; // the keep is a square
    if (Math.abs(x - K.x) < b && Math.abs(z - K.z) < b) { const ex = b - Math.abs(x - K.x), ez = b - Math.abs(z - K.z); if (ex < ez) x += Math.sign(x - K.x || 1) * ex; else z += Math.sign(z - K.z || 1) * ez; }
    for (let p = 0; p < 8; p++) if (W.pads[p].k) { const q = PADS[p], a = x - q.x, c = z - q.z, m = hyp(a, c); if (m < 1.45 && m > .001) { x = q.x + a / m * 1.45; z = q.z + c / m * 1.45; } }
    const e = hyp(x, z); if (e > MAP.edge) { x *= MAP.edge / e; z *= MAP.edge / e; }
    h.x = x; h.z = z;
  }
}
/** A walkable spot next to where somebody tapped. */
export function reachable(W, x, z) { const h = { x, z }; moveHero(W, h, 0, 0); return [h.x, h.z]; }
/** Walk from a to b: straight when both are on the same side of the wall, else by the best gate or gap. */
export function route(W, x, z, tx, tz) {
  const d0 = octD(x, z), k0 = oK, d1 = octD(tx, tz), k1 = oK, out0 = d0 > MAP.apo, out1 = d1 > MAP.apo;
  const P = [];
  if (out0 !== out1) {
    let best = null, bs = 1e9;
    for (let k = 0; k < 8; k++) { const open = W.segs[k].hp <= 0; if (!SEG[k].gate && !open) continue; const t = open ? clamp(lat(k, (x + tx) / 2, (z + tz) / 2), -4, 4) : 0, a = at(k, MAP.apo, t), s = hyp(a[0] - x, a[1] - z) + hyp(tx - a[0], tz - a[1]); if (s < bs) { bs = s; best = [k, t]; } }
    const [k, t] = best, a = at(k, MAP.apo + 2.2, t), b = at(k, MAP.apo - 2.2, t); if (out0) P.push(...around(x, z, k0, k), a, b); else { P.push(b, a, ...around(a[0], a[1], k, k1)); }
  } else if (out0) P.push(...around(x, z, k0, k1));
  // keep in the way
  const from = P.length ? P[P.length - 1] : [x, z]; if (!out1) { const K = MAP.keep; if (cuts(from[0], from[1], tx, tz, K.x, K.z, K.r + .8)) { const s = K.r + 1.3, c = [[-s, -s], [s, -s], [s, s], [-s, s]].map(q => [K.x + q[0], K.z + q[1]]); let b = null, bs = 1e9; for (const q of c) { if (cuts(from[0], from[1], ...q, K.x, K.z, K.r + .5) || cuts(...q, tx, tz, K.x, K.z, K.r + .5)) continue; const l = hyp(q[0] - from[0], q[1] - from[1]) + hyp(tx - q[0], tz - q[1]); if (l < bs) { bs = l; b = q; } } if (b) P.push(b); } }
  P.push([tx, tz]); return P;
}
function cuts(ax, az, bx, bz, cx, cz, h) { let t0 = 0, t1 = 1; for (const [a, b, c] of [[ax, bx, cx], [az, bz, cz]]) { const d = b - a; if (Math.abs(d) < 1e-6) { if (Math.abs(a - c) >= h) return false; continue; } let u = (c - h - a) / d, v = (c + h - a) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false; } return true; }
function around(x, z, a, b) { const P = []; let d = ((b - a) % 8 + 8) % 8; const s = d > 4 ? -1 : 1; d = Math.min(d, 8 - d); let k = a; for (let i = 0; i < d; i++) { const v = (k + s * .5) * Math.PI / 4, R = MAP.apo / Math.cos(Math.PI / 8) + 1.8; P.push([Math.sin(v) * R, -Math.cos(v) * R]); k += s; } return P; }
