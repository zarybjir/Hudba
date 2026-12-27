"""Kresby k výkladu jako papírový reliéf.  python kresby.py kresby.json <složka> [část/počet částí | jméno,…]"""
import sys, os, json, re, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papir import *
D = json.load(open(sys.argv[1])); KAM = sys.argv[2]; CO = sys.argv[3] if len(sys.argv) > 3 else '0/1'; K = .02
ids = list(D)[int(CO.split('/')[0])::int(CO.split('/')[1])] if '/' in CO else CO.split(',')
cisla = lambda c: [float(v) for v in re.findall(r'[\d.]+', c)]; hx = lambda c: '#%02x%02x%02x' % tuple(int(v) for v in cisla(c)[:3])
def pruh(t, w):
    L, P = [], []
    for i, (x, y) in enumerate(t):
        a, b = t[max(0, i - 1)], t[min(len(t) - 1, i + 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; n = (-(b[1] - a[1]) / d * w / 2, (b[0] - a[0]) / d * w / 2); L.append((x + n[0], y + n[1])); P.append((x - n[0], y - n[1]))
    def konec(s, a): u = math.atan2(a[1] - s[1], a[0] - s[0]); return [(s[0] + w / 2 * math.cos(u - i * math.pi / 6), s[1] + w / 2 * math.sin(u - i * math.pi / 6)) for i in range(1, 6)]
    return L + konec(t[-1], L[-1]) + P[::-1] + konec(t[0], P[0])
def drat(t, w, barva, d):
    """Tenká čára jako hranol. Přes křivku ji Blender někdy vytáhne mimo obraz nebo vynechá."""
    (ax, ay), (bx, by) = t[0], t[-1]; dl = math.hypot(bx - ax, by - ay) or 1
    if max(abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / dl for x, y in t) > .15: return False
    t = [t[0], t[-1]]; v, f = [], []
    for (x1, y1), (x2, y2) in zip(t, t[1:]):
        l = math.hypot(x2 - x1, y2 - y1)
        if l < 1e-6: continue
        nx, ny, n = -(y2 - y1) / l * w / 2, (x2 - x1) / l * w / 2, len(v); v += [(X * K, Y, -Z * K) for Y in (-d - .02, -d + .02) for X, Z in ((x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny))]
        f += [[n + q for q in s] for s in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0))]
    me = bpy.data.meshes.new('drat'); me.from_pydata(v, [], f); me.update(); me.materials.append(mat(barva, zrno=.3)); o = bpy.data.objects.new('drat', me); bpy.context.collection.objects.link(o); return True
def useky(t):
    """Rozdělí čáru v ostrých zlomech, aby se pruh nepřekřížil."""
    v = [[t[0]]]
    for i in range(1, len(t)):
        v[-1].append(t[i])
        if i < len(t) - 1:
            a = math.atan2(t[i][1] - t[i-1][1], t[i][0] - t[i-1][0]); b = math.atan2(t[i+1][1] - t[i][1], t[i+1][0] - t[i][0])
            if abs((b - a + math.pi) % math.tau - math.pi) > .6: v.append([t[i]])
    return v
for id in ids:
    x0, y0, w, v = map(float, D[id]['vb'].split()); M = 2 if w > 300 else 4; s = nova(int(w * M), int(v * M), 18, True); d = 0
    for c in D[id]['casti']:
        if c['o'] < .5: continue
        cara = c['f'] is None; d += .035; barva = hx(c['s'] if cara else c['f'])
        if c['o'] < .9: barva = '#%02x%02x%02x' % tuple(round(int(barva[i:i + 2], 16) * c['o'] + 245 * (1 - c['o'])) for i in (1, 3, 5)) # průsvitný pruh barré
        for t in c['t']:
            if cara and len(t) > 8 and t[0] != t[-2] and math.dist(t[0], t[-1]) < 1.2: t = t[:-1] + t[:2] if math.dist(t[0], t[-1]) < .3 else t + t[:2]
            if cara and len(t) > 4 and t[0] == t[-2] and t[1] == t[-1]: # uzavřený obrys jako prstenec
                u = t[:-2]; n = len(u); N = []
                for i in range(n): a, b = u[i - 1], u[(i + 1) % n]; q = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; N.append((-(b[1] - a[1]) / q * c['w'] / 2, (b[0] - a[0]) / q * c['w'] / 2))
                arch([[((x + z * i) * K, -(y + z * j) * K) for (x, y), (i, j) in zip(u, N)] for z in (1, -1)], barva, 0, -d, 0, tl=.02, obl=.012, zrno=.8, hrana=smes(hexa(barva), (1, .97, .9), .3)); continue
            if cara and c['w'] < 4.5 and drat(t, c['w'], barva, d): continue
            for n, o in enumerate([pruh(q, c['w']) for q in useky(t) if len(q) > 1] if cara else [t]):
                if len(o) < 3: continue
                m = c['w'] if cara else min(max(a for a, _ in o) - min(a for a, _ in o), max(a for _, a in o) - min(a for _, a in o))
                q = arch([(x * K, -y * K) for x, y in o], barva, 0, -d - n * .006, 0, tl=.02, obl=0 if m < 5 else .012 if min(hexa(barva)[:3]) > .8 else min(.045, m * K * .22), zrno=.8, hrana=smes(hexa(barva), (1, .97, .9), .3), lesk=.75)
                for f in q.data.polygons: f.use_smooth = False
    svetlo('SUN', (0, 0, 0), 3.3, '#FFEBD2', (44, -34, 0), angle=.08); svetlo('AREA', ((x0 + w / 2) * K, -6, -14), 160, '#A9C4FF', (110, 0, 0), size=8); obloha('#D5DDFA', .7)
    kamera(((x0 + w / 2) * K, -14, -(y0 + v / 2) * K), ((x0 + w / 2) * K, 0, -(y0 + v / 2) * K), orto=max(w, v) * K); uloz(f'{KAM}/{id}.png'); print('HOTOVO', id, flush=True)
print('KONEC', CO, flush=True)
