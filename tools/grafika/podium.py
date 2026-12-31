"""Divadelní pódium: scéna, opona a stupínek.  python podium.py <složka> [jeviste,opona,stupinek] [šířka] [vzorky]
Všechno je vystřižený arch: závěs jsou pruhy přes sebe, dřevo má léta z proužků papíru, třáseň je nastříhaná.
Vlákna papíru jsou přímo v barvě, odšumování by je jinak z obrazu vyhladilo."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from krajiny import *

def _nove(jm, drsnost=.9):
    m = bpy.data.materials.new(jm); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = drsnost; p.inputs['Specular IOR Level'].default_value = .25
    return m, t.nodes, t.links.new, p
def _sum(n, l, kde, meritko, detail=3, tvar=(1, 1, 1), drsnost=.5, ohyb=0):
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = tvar; l(kde, mp.inputs['Vector']); z = n.new('ShaderNodeTexNoise')
    for a, b in (('Scale', meritko), ('Detail', detail), ('Roughness', drsnost), ('Distortion', ohyb)): z.inputs[a].default_value = b
    l(mp.outputs[0], z.inputs['Vector']); return z.outputs[0]
def _rozsah(n, l, co, a, b, c, d):
    r = n.new('ShaderNodeMapRange'); [r.inputs[k].__setattr__('default_value', v) for k, v in (('From Min', a), ('From Max', b), ('To Min', c), ('To Max', d))]; l(co, r.inputs[0]); return r.outputs[0]
def _pocet(n, l, co, a, b):
    m = n.new('ShaderNodeMath'); m.operation = co
    for i, x in enumerate((a, b)):
        if isinstance(x, (int, float)): m.inputs[i].default_value = x
        else: l(x, m.inputs[i])
    return m.outputs[0]
def _michej(n, l, podil, a, b, jak='MIX'):
    m = n.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = jak; vst = [s for s in m.inputs if s.enabled]
    for s, x in zip(vst, (podil, a, b)):
        if isinstance(x, tuple): s.default_value = (*x[:3], 1)
        elif isinstance(x, (int, float)): s.default_value = x
        else: l(x, s)
    return next(o for o in m.outputs if o.enabled)
def _hrbol(n, l, p, vyska, sila, hloubka):
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = sila; b.inputs['Distance'].default_value = hloubka; l(vyska, b.inputs['Height']); l(b.outputs[0], p.inputs['Normal'])

def rucni(barva, vlakna=1.0, svit=0.0, mraky_=1.0):
    """Ruční papír: mraky v barvě, hrubé zrno a jednotlivá světlá i tmavá vlákna."""
    b = hexa(barva) if isinstance(barva, str) else barva; m, n, l, p = _nove('rucni'); k = n.new('ShaderNodeTexCoord').outputs['Object']
    mraky = _sum(n, l, k, 1.3, 5); zrno = _sum(n, l, k, 30, 6, drsnost=.75); v1 = _sum(n, l, k, 9, 2, (1, 1, 7), ohyb=2.5); v2 = _sum(n, l, k, 8, 2, (6, 1, 1), ohyb=3)
    c = _michej(n, l, _rozsah(n, l, mraky, .35, .65, .5 - .5 * mraky_, .5 + .5 * mraky_), smes(b, (0, 0, .01), .2), smes(b, (1, .9, .8), .035)); c = _michej(n, l, _rozsah(n, l, zrno, .38, .64, 0, .24 * vlakna), c, smes(b, (1, .9, .8), .2))
    c = _michej(n, l, _rozsah(n, l, v1, .66, .69, 0, .34 * vlakna), c, smes(b, (1, .97, .9), .5)); c = _michej(n, l, _rozsah(n, l, v2, .67, .7, 0, .4 * vlakna), c, smes(b, (0, 0, .02), .5)); l(c, p.inputs['Base Color'])
    if svit: l(c, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = svit
    _hrbol(n, l, p, zrno, .55, .03); return m
BILA_H = '#FFF3E6'
RUCNI = {}
def pap(barva, vlakna=.7, svit=0.0):
    k = (barva if isinstance(barva, str) else tuple(barva), vlakna, svit)
    if k not in RUCNI: RUCNI[k] = rucni(barva, vlakna, svit)
    return RUCNI[k]
def list_(barva, tvar, x=0, y=0, z=0, m=None, hrana=BILA_H, tl=.012, **k):
    """Vystřižený arch z ručního papíru se světlým střihem."""
    o = arch(tvar, barva if isinstance(barva, str) else '#888888', x, y, z, tl=tl, hrana=hrana, **k); o.data.materials[0] = m or pap(barva); return o
def leze(barva, tvar, z, hrana=BILA_H, tl=.006, **k):
    """Arch položený na podlaze, tvar je v (x, y)."""
    o = list_(barva, tvar, tl=tl, hrana=hrana, **k); o.matrix_world = Matrix.Translation((0, 0, z)); return o

RUDA = ['#CF1F30', '#AE1428', '#E2313A']; ZLATA = '#F0AE35'
def pruh(L, P, y, b, svetly=True, lem=0):
    """Jeden sklad závěsu: arch mezi levou a pravou hranou (shora dolů), na něm užší světlejší proužek a dole zlatý lem s nastříhanou třásní."""
    list_(b, L + P[::-1], 0, y, obl=.012); n = len(L)
    if svetly:
        a, c = [], []
        for i in range(2, n - 2): q = (i - 2) / (n - 5); w = .13 * math.sin(q * math.pi) ** .5; a.append(tuple(L[i][k] + (P[i][k] - L[i][k]) * (.34 - w) for k in (0, 1))); c.append(tuple(L[i][k] + (P[i][k] - L[i][k]) * (.34 + w) for k in (0, 1)))
        list_(smes(hexa(b), hexa('#FF7A66'), .3), a + c[::-1], 0, y - .02, tl=.006, obl=.003, hrana=smes(hexa(b), (1, 1, 1), .5))
    if lem:
        (xl, zl), (xp, zp) = L[-1], P[-1]; bod = lambda u, d: (xl + (xp - xl) * u, zl + (zp - zl) * u - d + .05 * math.sin(u * math.pi) * -1); N = 9
        zub = []
        for i in range(N): u = i / N; zub += [bod(u + .012, -.02), bod(u + .02, lem * R(.86, 1.05)), bod(u + 1 / N - .02, lem * R(.86, 1.05)), bod(u + 1 / N - .012, -.02)]
        list_('#E39A22', [bod(0, -.12)] + zub + [bod(1, -.12)], 0, y - .03, tl=.006, obl=.003); list_(ZLATA, [bod(i / 8, -.17) for i in range(9)] + [bod(i / 8, .02) for i in range(8, -1, -1)], 0, y - .055, tl=.008)
        for i in range(4): arch(kruh(.02, 12), '#B8351F', *(lambda b_: (b_[0], y - .075, b_[1]))(bod((i + .5) / 4, -.075)), tl=.002, obl=.001)
def zaves_p(s, x0, x1, y, zd, zh, n, barvy, stah=0.0, uvaz=.6, lem=.3, k=26):
    """Závěs z pruhů papíru přes sebe. x0 je vnější kraj, x1 vnitřní, stah ho v místě úvazu sváže k vnějšímu kraji."""
    vah = [R(.8, 1.25) for _ in range(n)]; S = sum(vah); hr = [0]
    for v in vah: hr.append(hr[-1] + v / S)
    def hrana(u, f):
        o = []
        for j in range(k + 1):
            v = j / k; pr = math.exp(-((v - uvaz) / (.32 if v < uvaz else .2)) ** 2); q = 1 - stah * pr * .8 - stah * .1 * (v > uvaz) * (1 - pr)
            o.append((x0 + (x1 - x0) * u * q + .035 * math.sin(v * 9 + f) * (1 - pr * stah) * (0 < u < 1), zh + (zd - zh) * v - .1 * math.sin(u * math.pi * n) ** 2 * (v == 1) * 0))
        return o
    for i in range(n):  # od středu ke kraji, vnější pruh leží nahoře
        j = n - 1 - i; f = j * 1.7; pruh(*(lambda a, b: (a, b) if s < 0 else (b, a))(hrana(max(0, hr[j] - .025), f - 1.7), hrana(hr[j + 1], f)), y - i * .035, barvy[j % len(barvy)], lem=lem)
    return y - n * .035
def krajka(x0, x1, z, y, n, r, b=ZLATA, prohyb=None):
    """Papírová krajka: obloučky s prostřiženými dírkami podél křivky."""
    g = prohyb or (lambda x: 0); d = (x1 - x0) / n; obrys = [(x0, z + g(x0) + r * .9)]
    for i in range(n): c = x0 + d * (i + .5); obrys += [(c - d / 2 * math.cos(a), z + g(c) - r * math.sin(a)) for a in [math.pi * q / 8 for q in range(0, 9)]]
    obrys += [(x1 - (x1 - x0) * q / 24, z + g(x1 - (x1 - x0) * q / 24) + r * .9) for q in range(0, 24)]; diry = [kruh(r * .27, 12, cx=x0 + d * (i + .5), cz=z + g(x0 + d * (i + .5)) - r * .38) for i in range(n)]
    list_(b, [obrys] + diry, 0, y, tl=.008)
def strapec(x, y, z, v):
    """Střapec z nastříhaného proužku."""
    for i in range(9): a = (i - 4) * .085; list_(['#E39A22', ZLATA, '#F6C65A'][i % 3], [(-.022 * v, 0), (.022 * v, 0), (.032 * v, -.5 * v), (-.032 * v, -.5 * v)], x, y - .012 * (4 - abs(i - 4)), z - .1 * v, otoc=-a, tl=.005, obl=.003)
    list_(ZLATA, obdel(.1 * v, .05 * v), x, y - .08, z - .13 * v); list_('#F6C65A', kruh(.085 * v, 24), x, y - .09, z); arch(kruh(.03 * v, 16), '#B8351F', x, y - .11, z, tl=.004)
def cip(cx, w, h, y, b, zh=6.0, z=4.0, hv=True):
    """Oblouk lambrekýnu: zlatá krajka vespod, rudý arch, na něm světlejší arch s vystřiženou hvězdou."""
    ob_ = lambda kx, kh: [(-w / 2 * kx, zh - z)] + [(-w / 2 * kx * math.cos(q * math.pi / 20), -h * kh * math.sin(q * math.pi / 20) ** .8) for q in range(21)] + [(w / 2 * kx, zh - z)]
    n = 13; pr = lambda x: -h * max(0, 1 - ((x - cx) / (w / 2)) ** 2) ** .42; kr = []
    for i in range(n): a = math.pi * (i + .5) / n; kr.append((-(w / 2 + .03) * math.cos(a), -(h + .02) * math.sin(a) ** .8))
    list_(ZLATA, [[(-w / 2 - .05, zh - z)] + [(x * 1.0 + .1 * math.cos(q), c + .1 * math.sin(q)) for x, c in kr for q in [math.pi * (1 + r / 6) for r in range(7)]] + [(w / 2 + .05, zh - z)]] + [kruh(.032, 12, cx=x, cz=c - .04) for x, c in kr], cx, y, z, tl=.01)
    list_(b, ob_(1, 1), cx, y - .06, z); s2 = smes(hexa(b), hexa('#FF8F7C'), .26); t2 = [ob_(.8, .72)]
    if hv: t2.append([(.17 * (1 if i % 2 == 0 else .46) * math.sin(i * math.pi / 5), -.2 * h - .17 * (1 if i % 2 == 0 else .46) * math.cos(i * math.pi / 5) * -1) for i in range(10)])
    list_(s2, t2, cx, y - .115, z, tl=.01)
    if hv: arch(kruh(.24, 24, cz=-.2 * h), '#FFCF5C', cx, y - .085, z, tl=.003)
def lampa(x, y, z, r):
    """Lampa ze skládaného papírového vějíře u kraje pódia, svítí na herce."""
    n = 9
    for i in range(n): a0, a1 = math.pi * i / n, math.pi * (i + 1) / n; am = (a0 + a1) / 2; list_([ZLATA, '#DB8F1F'][i % 2], [(0, 0), (r * math.cos(a0), r * math.sin(a0)), (r * 1.1 * math.cos(am), r * 1.1 * math.sin(am)), (r * math.cos(a1), r * math.sin(a1))], x, y - .012 * (i % 2), z, tl=.006, obl=.003)
    list_('#FFE6A0', [(r * .42 * math.cos(a), r * .42 * math.sin(a)) for a in [math.pi * q / 16 for q in range(17)]], x, y - .04, z, m=mat('#FFDF8E', svit=1.6)); list_('#8E1A30', obdel(r * 1.15, .035), x, y - .06, z); svetlo('POINT', (x, y + .24, z + .22), 5, '#FFB658', shadow_soft_size=.05)
PROUZKY = {}
def leta(x, w, y2, y, b):
    """Kresba dřeva na prkně: dlouhé vystřižené proužky a občas suk z kroužků."""
    tm = smes(hexa(b), hexa('#5E2C10'), .42); sv = smes(hexa(b), hexa('#5E2C10'), .22); H = smes(hexa(b), (1, .9, .7), .35); d = y - y2; suk = None
    if d > 1.4 and random.random() < .5: suk = (x + R(-.1, .1) * w, y2 + d * R(.3, .7)); [leze(c, [(suk[0] + r * w * math.cos(q * math.tau / 28), suk[1] + r * w * 2.1 * math.sin(q * math.tau / 28)) for q in range(28)], -.066 + i * .009, hrana=H, tl=.004, obl=.002) for i, (r, c) in enumerate(((.27, sv), (.17, b), (.09, tm)))]
    for i in range(4):
        cx = x + w * (-.33 + i * .22 + R(-.03, .03)); a = y2 + d * R(.04, .3); c = y - d * R(.04, .3)
        if suk and abs(cx - suk[0]) < w * .3: c = min(c, suk[1] - w * .75) if i % 2 else c; a = max(a, suk[1] + w * .75) if not i % 2 else a
        if c - a < .25: continue
        f = R(0, 6); sir = R(.028, .05) * w * 1.3; kr = lambda q, z_: (cx + .035 * w * math.sin(q * 5 + f) + z_ * sir * math.sin(q * math.pi) ** .6, a + (c - a) * q); PROUZKY.setdefault((tuple([tm, sv][i % 2]), tuple(H)), []).append([kr(q / 16, 1) for q in range(17)] + [kr(q / 16, -1) for q in range(15, 0, -1)])

def jeviste():
    list_('#141F5C', [(-20, -8), (20, -8), (20, 14), (-20, 14)], 0, 9.6); mx, mz = 0, 3.25
    # Paprsky a vroubkované kruhy kolem měsíce, každý arch o odstín světlejší.
    for i in range(14): a = i * math.tau / 14 + .1; q = .11; list_('#1C2B74', [(mx + math.cos(a) * 1, mz + math.sin(a) * 1), (mx + math.cos(a - q) * 11, mz + math.sin(a - q) * 11), (mx + math.cos(a + q) * 11, mz + math.sin(a + q) * 11)], 0, 9.5, tl=.004, obl=.003, hrana='#4458A8')
    for i, (r, b) in enumerate(((3.75, '#223688'), (3.05, '#2E489F'), (2.4, '#4160B6'))):
        n = 30 - i * 6; list_(b, [((r + .09 * abs(math.sin(j / 10 * math.pi))) * math.cos(j / (10 * n) * math.tau), (r + .09 * abs(math.sin(j / 10 * math.pi))) * math.sin(j / (10 * n) * math.tau)) for j in range(10 * n)], mx, 9.1 - i * .32, mz, hrana='#8FA4E4')
    K = [(-.62, .5, .3), (.5, -.42, .4), (.28, .78, .17), (-.35, -.62, .2), (.95, .28, .15), (-1.02, -.18, .13), (.02, .1, .1)]
    list_('#D9B878', kruh(1.74, 120), mx, 7.98, mz, m=rucni('#D9B878', .8, .26)); list_('#E9CF94', [kruh(1.69, 120)] + [kruh(r * .7, 40, sz=.94, cx=a + .02, cz=c - .02) for a, c, r in K[:3]], mx, 7.9, mz, m=rucni('#E9CF94', .8, .34)); list_('#FFE9B4', [kruh(1.63, 120)] + [ob([(a + r * (1 + .12 * math.sin(i * 2.4 + a * 5)) * math.cos(i * math.tau / 7), c + r * .94 * (1 + .12 * math.sin(i * 2.4 + a * 5)) * math.sin(i * math.tau / 7)) for i in range(7)], 6) for a, c, r in K], mx, 7.8, mz, tl=.02, m=rucni('#FFE9B4', .8, .4))
    svetlo('POINT', (mx, 7.0, mz), 55, '#FFD28A', shadow_soft_size=.9); svetlo('AREA', (mx, 8.55, mz), 60, '#FFC777', (90, 0, 0), size=3)
    for i in range(23): x = -6.2 + i * .565 + R(-.16, .16); hvezda(x, R(6, 7.3), R(3.6, 5.2) if abs(x) < 2.3 else R(2.5, 4.9), R(.08, .19), '#FFE08A', svit=1.3)
    for i, (b, b2, y, z) in enumerate((('#2A4390', '#4A66B4', 7, 1.65), ('#1D5383', '#3F7DA8', 6, 1.22), ('#17606F', '#3B8E92', 5.1, .86))):
        kopec(y + .07, z + .05, .3, b2, i * 2); f = kopec(y, z, .3, b, i * 2); bpy.context.collection.objects[-1].data.materials[0] = pap(b); les(f, y, b, 10 - i, v=(.7, 1.15), mez=1.9, sv='#9FB6F0')
        if i == 1: [dum(x, y - .15, f(x) - .16, v, st, s2, 1, 2, 2.2) for x, v, st, s2 in ((-3.3, .42, '#A98A86', '#8C3440'), (-2.72, .36, '#8C82A8', '#463A86'), (3.05, .4, '#94909E', '#23636E'), (3.62, .34, '#A98A86', '#8C3440'))]
    for x, z, v, y in ((-3.9, 3.75, .8, 6.4), (3.75, 4.05, .7, 6.6)): mrak(x, y, z, v, ('#50649F', '#7084BE', '#93A5D8'))
    for j, (b, y, r) in enumerate((('#124E58', 4.75, .5), ('#1C6B66', 4.6, .38))):
        P = [(-8, -.6)]; x = -8
        while x < 8: w = R(.55, 1.0) * r * 2; h = R(.75, 1.15) * r * (1.25 if abs(x) > 3 else .8); P += [(x + w * (.5 - .5 * math.cos(q * math.pi / 8)), -.05 + h * math.sin(q * math.pi / 8) ** .7) for q in range(0, 9)]; x += w * .93
        list_(b, P + [(8, -.6)], 0, y, hrana='#7CC4B6'); [kytka(R(-6, 6), y - .08, R(-.12, .02), R(.16, .24), V(['#F7B9C9', '#FFE2A0', '#FFF6E3'])) for _ in range(9)]
    # Podlaha: prkna jsou archy vedle sebe, mezi nimi je vidět tmavý podklad, léta jsou nalepené proužky.
    T = ['#D9984F', '#CB8740', '#E3A85F', '#BF7A38']; n = 17; w = 15.2 / n; predek = -1.72; arch([(-9, predek), (9, predek), (9, 9), (-9, 9)], '#4A2410').matrix_world = Matrix.Translation((0, 0, -.13)); posl = None; hreb = []; PROUZKY.clear()
    for i in range(n):
        x = -7.6 + w * (i + .5); y = 4.7
        while y > predek + .01:
            y2 = max(predek, y - (R(2.1, 3.4) if y < 4.7 or i % 2 else R(1.1, 2))); y2 = predek if y2 - predek < .7 else y2; b = V([q for q in T if q != posl]); posl = b; k = lambda: R(-.012, .012)
            leze(b, [(x - w / 2 + .022 + k(), y2 + .02), (x + w / 2 - .022 + k(), y2 + .02), (x + w / 2 - .022 + k(), y - .02), (x - w / 2 + .022 + k(), y - .02)], -.092 + R(0, .012), tl=.014, obl=.006); leta(x, w, y2, y, b); hreb += [kruh(.026, 10, cx=x + s * w * .36, cz=q) for q in (y - .13, y2 + .13) for s in (-1, 1)]; y = y2
    leze('#7A3E1A', hreb, -.062, hrana='#7A3E1A', tl=.004, obl=.002); [leze(b, S, -.066, hrana=H, tl=.004, obl=.002) for (b, H), S in PROUZKY.items()]
    list_('#8E1A30', [(-9, -1.5), (9, -1.5), (9, -.05), (-9, -.05)], 0, predek - .04, -.06); krajka(-9.1, 9.1, -.2, predek - .09, 52, .13); list_('#F6C65A', [(-9, -.12), (9, -.12), (9, -.01), (-9, -.01)], 0, predek - .12, -.05); [lampa(-5.1 + i * .85, predek + .2, -.05, .24) for i in range(13)]
    # Závěsy a lambrekýn.
    for s in (-1, 1): zaves_p(s, s * 6.7, s * 3.3, 1.7, .24, 6, 7, ['#8E1529', '#7A1023', '#A01C31'], stah=.62); u = zaves_p(s, s * 6.4, s * 2.75, .75, .24, 6, 8, RUDA, stah=.84)
    for s in (-1, 1): list_(ZLATA, [[(-.95, -.12), (.95, -.12), (.95, .12), (-.95, .12)]] + [kruh(.045, 14, cx=-.72 + q * .24) for q in range(7)], s * 5.35, u - .06, 2.36, otoc=s * .2); arch(obdel(.9, .07), '#B8351F', s * 5.35, u - .04, 2.36, otoc=s * .2, tl=.003); strapec(s * 4.55, u - .1, 2.2, 1.1)
    for i in range(8): cip(-5.95 + i * 1.7, 1.75, .62, .12, '#8E1529', z=4.12, hv=False)
    for i in range(7): cip(-5.1 + i * 1.7, 1.7, .74, -.12, RUDA[i % 2 * 2 if i % 2 else 0], z=4.16)
    for i in range(8): strapec(-5.95 + i * 1.7, -.32, 4.05, .8)
    svetlo('SPOT', (-3.2, -4.5, 8), 900, '#FFE3B0', (29, 0, -30), spot_size=.66, spot_blend=.6, shadow_soft_size=.12); svetlo('SPOT', (3.2, -4.5, 8), 900, '#FFD6BC', (29, 0, 30), spot_size=.66, spot_blend=.6, shadow_soft_size=.12); svetlo('AREA', (0, -8, 6), 300, '#FFDDB8', (52, 0, 0), size=5); den('#E4E4FF', 1.75, '#A5B4FF', .62)

def opona():
    """Půlka zavřené opony: rovné pruhy papíru přes sebe, dole krajka a třáseň."""
    random.seed(5); arch([(-5, -5), (5, -5), (5, 5), (-5, 5)], '#5E0C1C', 0, .4); n = 11; w = 7.6 / n
    for i in list(range(0, n, 2)) + list(range(1, n, 2)):
        x = -3.8 + i * w; f = i * 1.3; h = 0 if i % 2 == 0 else .16; L = [(x - .05 - h * .5 + .035 * math.sin(j / 26 * 8 + f), 3.7 - 6.62 * j / 26) for j in range(27)]; P = [(x + w + .05 + h * .5 + .035 * math.sin(j / 26 * 8 + f + 2), 3.7 - 6.62 * j / 26) for j in range(27)]; pruh(L, P, .1 - h, RUDA[i % 3] if i % 2 else ['#A91C30', '#8E1529'][i // 2 % 2], lem=.42)
    svetlo('SUN', (0, 0, 0), 3.1, '#FFE3C4', (46, -40, 0), angle=.05); svetlo('SPOT', (0, -9, 4), 800, '#FFD9A8', (66, 0, 0), spot_size=.9, spot_blend=.9); obloha('#8E9FF0', .45)
def stupinek():
    """Schod pro zadní řadu kapely: papírová prkna, rudé čelo s vystřiženými hvězdami, za kterými se svítí, a krajka."""
    T = ['#D9984F', '#CB8740', '#E3A85F', '#BF7A38']; arch([(-5.98, 0), (5.98, 0), (5.98, 1.6), (-5.98, 1.6)], '#4A2410').matrix_world = Matrix.Translation((0, 0, .99))
    for i in range(12): x = -5.5 + i; leze(T[i * 3 % 4], [(x - .48, .0), (x + .48, .0), (x + .48, 1.6), (x - .48, 1.6)], 1.02, tl=.014); [leze(smes(hexa(T[i * 3 % 4]), hexa('#5E2C10'), .3), ob([(x - .4 + q * .22, .3 + q * .3), (x + q * .2, .4 + q * .3), (x + .1 + q * .2, .46 + q * .3), (x - .3 + q * .22, .4 + q * .3)], 5), 1.045, tl=.004, obl=.002) for q in range(3)]
    hv = lambda x, r: [(x + r * (1 if i % 2 == 0 else .48) * math.sin(i * math.pi / 5), .32 + r * (1 if i % 2 == 0 else .48) * math.cos(i * math.pi / 5)) for i in range(10)]
    list_('#A91C30', [[(-5.96, -.3), (5.96, -.3), (5.96, .98), (-5.96, .98)]] + [hv(-5.25 + i * 1.5, .27 if i % 2 else .2) for i in range(8)], 0, -.02, tl=.02); arch([(-5.9, -.2), (5.9, -.2), (5.9, .95), (-5.9, .95)], '#FFC14D', 0, .16, svit=.9)
    krajka(-6, 6, .82, -.07, 40, .11); list_('#F6C65A', [(-6, .9), (6, .9), (6, 1.02), (-6, 1.02)], 0, -.1); list_(ZLATA, [(-6, -.3), (6, -.3), (6, -.2), (-6, -.2)], 0, -.06)
    svetlo('SUN', (0, 0, 0), 2.9, '#FFE9CC', (40, -28, 0), angle=.05); obloha('#A9B4FF', .62)

if __name__ == '__main__':
    kam = sys.argv[1]; kdo = sys.argv[2].split(',') if len(sys.argv) > 2 else ['jeviste', 'opona', 'stupinek']; w = int(sys.argv[3]) if len(sys.argv) > 3 else 2400; vz = int(sys.argv[4]) if len(sys.argv) > 4 else 90
    for jm in kdo:
        random.seed(24); RUCNI.clear(); t = time.time(); k = w / 2400
        if jm == 'jeviste': nova(w, round(w * 9 / 16), vz); jeviste(); kamera((0, -11.5, 2.1), (0, 0, 1.75), 47, 4, 11)
        elif jm == 'opona': nova(round(1500 * k), round(1350 * k), vz); opona(); kamera((0, -12, 0), (0, 0, 0), orto=7.0)
        else: nova(w, round(w * .13), vz, True); stupinek(); kamera((0, -20, 3.9), (0, 0, .42), orto=12.1)
        bpy.context.scene.cycles.denoising_prefilter = 'ACCURATE'; uloz(f'{kam}/{jm}.png'); print('HOTOVO', jm, round(time.time() - t), 's', flush=True)
