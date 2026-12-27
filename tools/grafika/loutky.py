"""Loutky z papírového reliéfu, každý pohyblivý díl zvlášť.  python loutky.py obrysy.json <složka> [id,id…]
Vznikne <id>-<n>.png a loutky.json s rozmístěním dílů, které skládá js/loutky.js."""
import sys, os, json, re, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papir import *
D = json.load(open(sys.argv[1])); KAM = sys.argv[2]; KDO = sys.argv[3].split(',') if len(sys.argv) > 3 else list(D); K = .02; M = 3; POPIS = {}
cisla = lambda c: [float(v) for v in re.findall(r'[\d.]+', c)]; hx = lambda c: '#%02x%02x%02x' % tuple(int(v) for v in cisla(c)[:3])
pruhledna = lambda c: c == 'none' or (len(cisla(c)) > 3 and cisla(c)[3] == 0)
def pruh(t, w):
    L, P = [], []
    for i, (x, y) in enumerate(t):
        a, b = t[max(0, i - 1)], t[min(len(t) - 1, i + 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; n = (-(b[1] - a[1]) / d * w / 2, (b[0] - a[0]) / d * w / 2); L.append((x + n[0], y + n[1])); P.append((x - n[0], y - n[1]))
    def konec(s, a, b): u = math.atan2(a[1] - s[1], a[0] - s[0]); return [(s[0] + w / 2 * math.cos(u - i * math.pi / 6), s[1] + w / 2 * math.sin(u - i * math.pi / 6)) for i in range(1, 6)]
    return L + konec(t[-1], L[-1], P[-1]) + P[::-1] + konec(t[0], P[0], L[0])
for id in KDO:
    x0, y0, w, v = map(float, D[id]['vb'].split()); s = nova(int(w * M), int(v * M), 40, True); vrstvy = []; d = 0
    for c in D[id]['casti']:
        klic = (tuple(c['kl']), c['oko']); 
        if not vrstvy or vrstvy[-1][0] != klic: vrstvy.append((klic, [], [1e9, 1e9, -1e9, -1e9]))
        jen_cara = pruhledna(c['fill']); d += .05; b = vrstvy[-1][2]
        for t in c['t']:
            o = pruh(t, c['w']) if jen_cara else t; plocha = max(max(a for a, _ in o) - min(a for a, _ in o), max(a for _, a in o) - min(a for _, a in o))
            for x, y in o: b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = max(b[2], x); b[3] = max(b[3], y)
            barva = hx(c['stroke'] if jen_cara else c['fill']); ob_ = min(.05, c['w'] * K * .3) if jen_cara else .05 if plocha > 50 else .03 if plocha > 16 else .014
            q = arch([(x * K, -y * K) for x, y in o], barva, 0, -d, 0, tl=.02, obl=ob_, zrno=.9, hrana=smes(hexa(barva), (1, .97, .9), .3), lesk=.8 if not c['oko'] else .25)
            for f in q.data.polygons: f.use_smooth = False
            vrstvy[-1][1].append(q)
    svetlo('SUN', (0, 0, 0), 3.3, '#FFEBD2', (44, -34, 0), angle=.08); svetlo('AREA', (4, -6, -6), 120, '#A9C4FF', (110, 0, 30), size=5); svetlo('AREA', (-5, 1.5, 3), 160, '#FFD9B0', (60, 0, -110), size=3); obloha('#C9D3FA', .62)
    kamera(((x0 + w / 2) * K, -12, -(y0 + v / 2) * K), ((x0 + w / 2) * K, 0, -(y0 + v / 2) * K), orto=max(w, v) * K); s.render.use_border = True; s.render.use_crop_to_border = True; dily = []
    for n, (klic, objs, b) in enumerate(vrstvy):
        for (_, ob2, _) in vrstvy: 
            for o in ob2: o.hide_render = ob2 is not objs
        p = 4; a = [max(x0, math.floor(b[0] - p)), max(y0, math.floor(b[1] - p)), min(x0 + w, math.ceil(b[2] + p)), min(y0 + v, math.ceil(b[3] + p))]
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = (a[0] - x0) / w, (a[2] - x0) / w, 1 - (a[3] - y0) / v, 1 - (a[1] - y0) / v
        uloz(f'{KAM}/{id}-{n}.png'); dily.append({'kl': list(klic[0]), 'oko': klic[1], 'x': a[0], 'y': a[1], 'w': a[2] - a[0], 'v': a[3] - a[1]})
    json.dump({'vb': D[id]['vb'], 'klouby': D[id]['klouby'], 'dily': dily}, open(f'{KAM}/{id}.json', 'w')); print('HOTOVO', id, len(dily), flush=True)
