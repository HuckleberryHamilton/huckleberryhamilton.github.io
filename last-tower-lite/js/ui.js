// Small helpers for the menus, the icons, and the portraits.
import { Horde, heroGeo, FOE_GEO, ALLY_GEO, sky } from './models.js';
import { HEROES, LORDS, CAPTIVES } from './data.js';
const T = window.THREE;
export const $ = id => document.getElementById(id);
/** Text always goes in as text: names come from other people's screens. */
export function el(tag, o = {}, ...kids) { const e = document.createElement(tag); for (const k in o) { if (k === 'on') e.addEventListener('click', o.on); else if (k === 'style') e.style.cssText = o.style; else if (k in e && k !== 'list') e[k] = o[k]; else e.setAttribute(k, o[k]); } for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c); return e; }
const NS = 'http://www.w3.org/2000/svg';
export function icon(k) { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + k); s.append(u); return s; }
const I = {
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1', x: 'M6 6l12 12M18 6L6 18',
  fire: 'M12 21c-4 0-6.5-2.6-6.5-6 0-4.5 4-6 4.5-12 4 2.5 8.5 7 8.5 12 0 3.4-2.5 6-6.5 6zM12 21c-1.7 0-2.7-1.2-2.7-2.8 0-2 1.7-2.7 2.7-5 1 2.3 2.7 3 2.7 5 0 1.6-1 2.8-2.7 2.8z', iron: 'M3 17l3-6h12l3 6zM8 11l1.5-4h5L16 11',
  boot: 'M7 3h7v9l6 3v4H5v-3l2-3zM5 19h15M7 7h4', wind: 'M3 9h11a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M3 17h8', sword: 'M20 4l-9.5 9.5M20 4h-4l-8 8M20 4v4l-8 8M6 12l6 6M8.5 15.5L4 20', hand: 'M7 20l-3-6 2-1 2 2V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 6-5 6z', heart: 'M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.5C20 15 12 20 12 20z', drop: 'M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3zM9 15a3 3 0 0 0 3 3',
  horn: 'M3 11c5 0 9-2 13-7l4 12c-6-2-10-1.5-13 0-3 1-5-4-4-5zM8 15l1 5h3l-1-5', wall: 'M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19', spike: 'M12 3l3 7 6-2-3 6 3 6-6-2-3 3-3-3-6 2 3-6-3-6 6 2z', trail: 'M20 5c-6 0-5 6-10 6s-4 6-7 8M20 5l-4-2M20 5l-3 4M14 14l1 2M9 17l1 2M17 12l2 1', wave: 'M5 4c9 2 9 14 0 16 4-5 4-11 0-16zM13 5c6 3 6 11 0 14 2-5 2-9 0-14z',
  split: 'M4 12h16M20 12l-3-2M20 12l-3 2M4 12L17 4M17 4h-4M17 4l-1 4M4 12l13 8M17 20h-4M17 20l-1-4', arrow: 'M4 20L20 4M20 4h-6M20 4v6M4 20l1-5M4 20l5-1', spark: 'M13 2L5 14h6l-1 8 9-13h-6z', burst: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l3 3M15.4 15.4l3 3M18.4 5.6l-3 3M8.6 15.4l-3 3M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4', quake: 'M8 3h8v6H8zM12 9v5M3 17l4-2 3 3 3-3 3 3 5-3M5 21h14', stone: 'M5 17l-1-6 5-6 7 1 4 6-3 6-7 1zM9 5l2 6 9 1M11 11l-6 6', 
  archers: 'M7 3c8 4 8 14 0 18M7 3v18M4 12h16M20 12l-3-2M20 12l-3 2', ballista: 'M4 7c5 3 11 3 16 0M4 7l8 8 8-8M12 3v18M12 3l-2 3M12 3l2 3', oil: 'M4 8h16l-2 9a3 3 0 0 1-3 2H9a3 3 0 0 1-3-2zM8 5c0-2 2-1 2-3M14 5c0-2 2-1 2-3M4 8h16', shrine: 'M5 21h14M7 21V10h10v11M4 10l8-7 8 7zM12 13v5M10 15h4', garrison: 'M5 21V9h3V6h8v3h3v12zM10 21v-5h4v5M8 6V3M16 6V3', smithy: 'M4 9h12c0 3-2 5-5 5v3h3v3H6v-3h3v-3c-3 0-5-2-5-5zM16 9l4-1', mend: 'M14 4l6 6M12 6l6 6 2-2-6-6zM14 8L4 18l2 2L16 10', kick: 'M6 3v18M14 3v18M6 7h8M6 12h8M6 17h8M17 9l4 3-4 3', build: 'M12 5v14M5 12h14',
  whirl: 'M12 12c0-3 5-3 5 1s-6 6-9 2-1-10 5-10 9 5 7 10', rain: 'M6 3v10M6 13l-2-3M6 13l2-3M12 7v12M12 19l-2-3M12 19l2-3M18 3v10M18 13l-2-3M18 13l2-3', nova: 'M12 2v20M3.5 7l17 10M20.5 7l-17 10M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2', skull: 'M6 16v-3a7 7 0 1 1 12 0v3h-3v4H9v-4zM9.5 11v1M14.5 11v1', help: 'M12 4v9M12 17v2', lad: 'M8 3v18M16 3v18M8 7h8M8 12h8M8 17h8', step: 'M20 3l-8 8M20 3v4l-7 7-3-3 7-7zM9 12l3 3M7 14l-4 4 3 3 4-4M3 9h4M4 5h7', cage: 'M4 5h16v12H4zM8 5v12M12 5v12M16 5v12M7 20a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M17 20a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3',
};
export const SPEC = { warrior: 'whirl', archer: 'rain', mage: 'nova', berserker: 'quake', shadow: 'step' };
export function defs() { $('defs').innerHTML = Object.entries(I).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join(''); }
/** Little pictures of the heroes and the gorbs, made when somebody first asks, from the same models the game uses. */
let studio = null; const pics = {};
function snap(key, id, make, o = {}) {
  if (pics[key]) return pics[key]; try {
    if (!studio) { const c = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(220, 220, false); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.2; const s = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 100); s.add(new T.HemisphereLight('#d4dcf4', '#7a5a40', 2.6)); const d = new T.DirectionalLight('#ffe4bc', 4); d.position.set(3, 5, 6); s.add(d); const rim = new T.DirectionalLight('#7aa8ff', 3); rim.position.set(-5, 3, -4); s.add(rim); studio = { c, r, s, cam, h: new Horde(s, false) }; }
    const { c, r, s, cam, h } = studio; h.need(id, make, 1); h.begin(); h.put(id, 0, 0, 0, o.yaw ?? .5, 1, 1, { ph: .7, walk: .35, atk: 0, flap: .3, col: o.col || [1, 1, 1] }); h.end(); const b = new T.Box3().setFromBufferAttribute(h.k[id].m.geometry.attributes.position), z = b.getSize(new T.Vector3()), m = b.getCenter(new T.Vector3()); if (o.man) { m.set(.02, .98, .1); z.set(1, 1.98, 1); } const k = Math.max(z.y, Math.max(z.x, z.z) * .82) * (o.k || 1);
    cam.position.set(m.x, m.y + k * .42, m.z + k * 2.75); cam.lookAt(m.x, m.y, m.z); r.render(s, cam); pics[key] = c.toDataURL(); h.begin(); h.end(); } catch (e) { console.warn('portrait', e); return ''; } return pics[key];
}
const red = hex => { const c = new T.Color(hex); return [c.r + 2, c.g, c.b]; };
export const face = (cls, blood) => snap('h' + cls + blood, 'h_' + cls + blood, () => heroGeo(cls, blood), { col: red(HEROES[cls].col), man: 1 });
export const foeFace = k => snap('f' + k, k, FOE_GEO[k], { col: k === 'lord' ? red(LORDS.skarn.col) : undefined });
export const allyFace = k => snap('a' + k, 'a_' + k, ALLY_GEO[k === 'shaman' ? 'shadowblade' : k], { col: red(CAPTIVES[k].col), man: 1 });
void sky;
