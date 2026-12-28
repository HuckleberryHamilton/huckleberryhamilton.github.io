#!/usr/bin/env python3
"""Cut Ham's cockpit art into the layers the game draws, and write art.js.

Run from anywhere:  python3 promoted-outward/art/prep.py
Needs Pillow and numpy. Reads art/src/*.png, writes art/*.webp and art/art.js.

To swap in new art: drop the new PNG over the old one in art/src/ (same name),
run this again, and check the numbers in CUT below if the new picture is laid
out differently. Everything the game needs to know about a picture (where its
windows are, where it clamps to a rail) comes from here, so game code never
hard-codes picture coordinates.
"""
import json, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
SOLID = 100      # alpha at or above this counts as metal
GLASS = 60       # alpha below this in the frame is glass, and is cut out

# Hand-checked layout of each source picture (1024 x 1024 pixels).
CUT = {
    'frame': {
        'rail_end': 860,          # rails above this row are re-laid along the screen; below is the base
        'base_mid': [468, 554],   # a symmetric slice of the base, repeated to widen it
        'base_dark': 985,         # the plain dark band starts here
    },
    'compass': {
        'crop': [0, 100, 1024, 900],
        'clamp': [270, 754],      # the clamp and pendant, drawn as is
        'arch_left': [0, 275],    # columns of plain arch left of the clamp
        'arch_right': [748, 1024],
        'window_seed': [512, 620],
    },
    'gauge': {
        'window_seeds': [[226, 521], [512, 496], [797, 521]],
    },
    'pods': {
        # box: the pod body kept whole; brackets: rows where the clamp wraps the rail;
        # strip: the column of the pod's own rail piece, which is dropped so the frame rail shows
        'left':  {'box': [76, 355, 260, 700], 'brackets': [[400, 452], [606, 656]], 'keep_from': 15, 'rail_x': 48, 'window_seed': [174, 458]},
        'right': {'box': [764, 355, 948, 700], 'brackets': [[400, 452], [606, 656]], 'keep_to': 1009, 'rail_x': 975, 'window_seed': [850, 458]},
    },
}


def load(name):
    return np.array(Image.open(os.path.join(SRC, name)).convert('RGBA'))


def save(arr, name):
    Image.fromarray(arr.astype(np.uint8), 'RGBA').save(os.path.join(HERE, name), 'WEBP', quality=88, method=6)


def hole(alpha, seed, limit=320):
    """Flood the see-through window around seed; return centre and radius, and the box."""
    x0, y0 = seed
    X0, Y0 = max(0, x0 - limit), max(0, y0 - limit)
    clear = alpha[Y0:y0 + limit, X0:x0 + limit] < 40
    m = np.zeros_like(clear)
    m[y0 - Y0, x0 - X0] = True
    while True:
        g = m.copy()
        g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
        g &= clear
        if (g == m).all():
            break
        m = g
    ys, xs = np.where(m)
    xs = xs + X0; ys = ys + Y0
    bx = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    return {'x': (bx[0] + bx[2]) / 2, 'y': (bx[1] + bx[3]) / 2, 'r': min(bx[2] - bx[0], bx[3] - bx[1]) / 2, 'box': bx}


def centreline(alpha, cols=None, rows=None):
    """Centre of the metal in each row (rows=...) or column (cols=...)."""
    pts, widths = [], []
    if rows is not None:
        y0, y1, x0, x1, step = rows
        for y in list(range(y0, y1, step)) + [y1]:
            xs = np.where(alpha[y, x0:x1] >= SOLID)[0]
            if len(xs):
                pts.append([round(x0 + (xs.min() + xs.max()) / 2, 1), y]); widths.append(int(xs.max() - xs.min() + 1))
    else:
        x0, x1, y0, y1, step = cols
        for x in list(range(x0, x1, step)) + [x1 - 1]:
            ys = np.where(alpha[y0:y1, x] >= SOLID)[0]
            if len(ys):
                pts.append([x, round(y0 + (ys.min() + ys.max()) / 2, 1)]); widths.append(int(ys.max() - ys.min() + 1))
    return pts, int(np.median(widths))


art = {}

# ---- frame: metal only, glass cut out, rails traced ----
f = load('frame.png')
c = CUT['frame']
f[f[:, :, 3] < GLASS] = 0
save(f, 'frame.webp')
a = f[:, :, 3]
left, lw = centreline(a, rows=(0, c['rail_end'], 0, 512, 10))
right, rw = centreline(a, rows=(0, c['rail_end'], 512, 1024, 10))
art['frame'] = {'src': 'frame.webp', 'w': 1024, 'h': 1024, 'railEnd': c['rail_end'], 'mid': c['base_mid'], 'dark': c['base_dark'],
                'rails': [{'pts': left, 'w': lw}, {'pts': right, 'w': rw}]}

# ---- compass: clamp and round window; plain arch either side, traced ----
k = load('compass-mount.png')
c = CUT['compass']
x0, y0, x1, y1 = c['crop']
k = k[y0:y1, x0:x1]
save(k, 'compass.webp')
a = k[:, :, 3]
w = hole(a, [c['window_seed'][0] - x0, c['window_seed'][1] - y0])
al, aw = centreline(a, cols=(c['arch_left'][0] - x0, c['arch_left'][1] - x0, 0, 330, 12))
ar, _ = centreline(a, cols=(c['arch_right'][0] - x0, c['arch_right'][1] - x0, 0, 330, 12))
ys, xs = np.where(a >= SOLID)
art['compass'] = {'src': 'compass.webp', 'w': k.shape[1], 'h': k.shape[0], 'clamp': c['clamp'], 'window': w,
                  'archLeft': {'pts': al, 'w': aw}, 'archRight': {'pts': ar[::-1], 'w': aw}, 'bottom': int(ys.max())}

# ---- gauge plate: cropped to the metal, three round windows ----
g = load('gauge-plate.png')
ys, xs = np.where(g[:, :, 3] >= SOLID)
bx = [int(xs.min()) - 2, int(ys.min()) - 2, int(xs.max()) + 3, int(ys.max()) + 3]
g = g[bx[1]:bx[3], bx[0]:bx[2]]
save(g, 'gauge.webp')
wins = [hole(g[:, :, 3], [sx - bx[0], sy - bx[1]]) for sx, sy in CUT['gauge']['window_seeds']]
art['gauge'] = {'src': 'gauge.webp', 'w': g.shape[1], 'h': g.shape[0], 'windows': wins}

# ---- side pods: body and brackets only; the frame's own rail runs under the brackets ----
p = load('side-pods.png')
for side, c in CUT['pods'].items():
    keep = np.zeros(p.shape[:2], bool)
    L, T, R, B = c['box']
    keep[T:B, L:R] = True
    for b0, b1 in c['brackets']:
        if side == 'left':
            keep[b0:b1, c['keep_from']:R] = True
        else:
            keep[b0:b1, L:c['keep_to']] = True
    q = p.copy()
    q[~keep] = 0
    ys, xs = np.where(q[:, :, 3] >= SOLID)
    bx = [int(xs.min()) - 2, int(ys.min()) - 2, int(xs.max()) + 3, int(ys.max()) + 3]
    win = hole(p[:, :, 3], c['window_seed'])
    q = q[bx[1]:bx[3], bx[0]:bx[2]]
    save(q, f'pod-{side}.webp')
    mid = sum(sum(c['brackets'], [])) / 4
    art['pod' + side.title()] = {'src': f'pod-{side}.webp', 'w': q.shape[1], 'h': q.shape[0],
                                 'rail': [c['rail_x'] - bx[0], mid - bx[1]],
                                 'box': [L - bx[0], T - bx[1], R - bx[0], B - bx[1]],
                                 'window': {'box': [v - o for v, o in zip(win['box'], [bx[0], bx[1], bx[0], bx[1]])]}}

with open(os.path.join(HERE, 'art.js'), 'w') as fh:
    fh.write('/* written by art/prep.py from the pictures in art/src; run it again after swapping art */\n')
    fh.write('window.PO_ART=' + json.dumps(art, separators=(',', ':')) + ';\n')
print({k: (v['w'], v['h']) for k, v in art.items()})
print('gauge windows', [(round(w['x']), round(w['y']), round(w['r'])) for w in art['gauge']['windows']])
print('compass window', art['compass']['window'])
print('pods', art['podLeft']['window'], art['podLeft']['rail'], art['podRight']['window'], art['podRight']['rail'])
