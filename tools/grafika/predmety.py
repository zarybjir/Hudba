"""Hvězdy, rozety, klávesy, dřevo, opona, nápis a pozadí lekcí.  python predmety.py <složka> <font.ttf> [jméno,…]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from krajiny import *
KAM, FONT = sys.argv[1:3]; KDO = sys.argv[3].split(',') if len(sys.argv) > 3 else None; HOT = {}
def predmet(f): HOT[f.__name__] = f; return f
def studio(o=.6): svetlo('SUN', (0, 0, 0), 3.2, '#FFEBD2', (44, -34, 0), angle=.08); svetlo('AREA', (5, -6, -4), 140, '#A9C4FF', (105, 0, 35), size=5); obloha('#C9D3FA', o)
def sit(vrch, plochy, barvy, hladke=False, lesk=.8, zrno=1, svit=0):
    me = bpy.data.meshes.new('m'); me.from_pydata(vrch, [], plochy); q = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(q)
    for b in barvy: me.materials.append(mat(b, lesk=lesk, zrno=zrno, svit=svit))
    for i, f in enumerate(me.polygons): f.material_index = i % len(barvy); f.use_smooth = hladke
    return q
def hvezda3(jm, b1, b2, svit=0):
    nova(240, 240, 64, True); v = [(0, -.42, 0)] + [((1 if i % 2 == 0 else .47) * math.sin(i * math.pi / 5), 0, (1 if i % 2 == 0 else .47) * math.cos(i * math.pi / 5)) for i in range(10)]
    sit(v, [(0, 1 + (i + 1) % 10, 1 + i) for i in range(10)], [b1, b2], lesk=.55, svit=svit); arch([(1.09 * x, 1.09 * z) for x, _, z in v[1:]], '#FFF6DC', 0, .06, tl=.02); studio(); kamera((0, -10, -.02), (0, 0, -.02), orto=2.4); uloz(f'{KAM}/{jm}.png')
@predmet
def hvezda_ma(): hvezda3('hvezda', '#FFC21F', '#FFB000', .12)
@predmet
def hvezda_ne(): hvezda3('hvezda0', '#C3CBE4', '#B2BBDA')
def rozeta(jm, b, b2, b3):
    nova(300, 300, 56, True); n = 28; v, f = [], []
    for k, (r1, r2, y, h) in enumerate([(.45, 1.16, 0, .13), (.3, .93, -.14, .1)]):
        z = len(v)
        for i in range(2 * n): a = i * math.pi / n; q = h if i % 2 else 0; v += [(r1 * math.cos(a), y - q, r1 * math.sin(a)), (r2 * math.cos(a), y - q, r2 * math.sin(a))]
        f += [(z + 2 * i, z + 2 * i + 1, z + (2 * i + 3) % (4 * n), z + (2 * i + 2) % (4 * n)) for i in range(2 * n)]
    o = sit(v, f, [b]); [setattr(p, 'material_index', 0) for p in o.data.polygons]; o.data.materials.append(mat(b2)); 
    for i, p in enumerate(o.data.polygons): p.material_index = 1 if i >= 2 * n else 0
    arch(kruh(.72, 80), b3, 0, -.34, tl=.03, obl=.02); arch(kruh(.63, 80), b, 0, -.42, tl=.02, obl=.015, zrno=.6); studio(); kamera((0, -10, 0), (0, 0, 0), orto=2.45); uloz(f'{KAM}/{jm}.png')
@predmet
def rozeta_hot(): rozeta('rozeta-hotova', '#12A19B', '#3CC4B6', '#FFF6E3')
@predmet
def rozeta_ted(): rozeta('rozeta-ted', '#E5432D', '#FF7A4E', '#FFF6E3')
@predmet
def rozeta_kon(): rozeta('rozeta-koncert', '#F2A81D', '#FFCB52', '#FFF6E3')
@predmet
def rozeta_zam(): rozeta('rozeta-zamek', '#A9B1CC', '#C6CCE0', '#EEF0F7')
@predmet
def rozeta_mod(): rozeta('rozeta-modra', '#2F6FD6', '#5E98F2', '#FFF6E3')
def hranol(x0, x1, z0, z1, y0, y1, m, b=.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); q = o.modifiers.new('b', 'BEVEL'); q.width = b; q.segments = 5; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def lak(b, r): m = mat(b, zrno=0, lesk=r, skvrny=.12).copy(); p = m.node_tree.nodes['Principled BSDF']; p.inputs['Coat Weight'].default_value = .7; p.inputs['Coat Roughness'].default_value = .12; return m
@predmet
def klavesy():
    for jm, w, v, b, r, dole in [('bila', 200, 560, '#FFFBF2', .3, 0), ('bila-dole', 200, 560, '#F3E9D8', .35, 1), ('cerna', 140, 380, '#1C2033', .25, 0), ('cerna-dole', 140, 380, '#12152A', .3, 1)]:
        nova(w, v, 64, True); X, Z = w / 200, v / 200; c = jm.startswith('cerna'); k = .3 if c else .16
        if c: hranol(-X + .02, X - .02, -Z + .02, Z + .3, 0, .4, lak(b, r), .1); hranol(-X + .13, X - .13, -Z + .32 - .12 * dole, Z + .3, -.4 + .2 * dole, 0, lak('#30364F', r), .1)
        else: hranol(-X + .015, X - .015, -Z + .02, -Z + .5, .05, .5, lak('#D9CBB3', r), .06); hranol(-X + .015, X - .015, -Z + k - .1 * dole, Z + .4, -.2 + .15 * dole, .3, lak(b, r), .07)
        svetlo('SUN', (0, 0, 0), 2.4 - .5 * dole, '#FFEBD2', (38, -30, 0), angle=.12); svetlo('AREA', (-2, -6, 5), 260, '#FFFFFF', (52, 0, -12), size=3); obloha('#C9D3FA', .75); kamera((0, -10, 0), (0, 0, 0), orto=2 * max(X, Z)); uloz(f'{KAM}/{jm}.png')
@predmet
def hmatnik():
    nova(1600, 420, 56); m = drevo('#7E3E1C'); m.node_tree.nodes['Mapping'].inputs['Scale'].default_value = (.1, 2.6, 2.6); m.node_tree.nodes['Bump'].inputs['Strength'].default_value = .08; o = hranol(-9, 9, -2.2, 2.2, 0, .5, m, .01); svetlo('SUN', (0, 0, 0), 2.6, '#FFE6C8', (40, -30, 0), angle=.1); svetlo('AREA', (-3, -7, 5), 260, '#FFE9D0', (52, 0, -20), size=5); obloha('#C9D3FA', .6); kamera((0, -10, 0), (0, 0, 0), orto=16); uloz(f'{KAM}/hmatnik.png')
@predmet
def prazec():
    nova(24, 420, 64, True); m = mat('#E9DFC8', zrno=0, lesk=.22).copy(); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1; bpy.ops.mesh.primitive_cylinder_add(radius=.09, depth=5, vertices=40); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(m); studio(1); kamera((0, -10, 0), (0, 0, 0), orto=4.2); uloz(f'{KAM}/prazec.png')
@predmet
def drevo_deska():
    nova(1200, 300, 48); m = drevo('#C98A55'); m.node_tree.nodes['Mapping'].inputs['Scale'].default_value = (.12, 3, 3); m.node_tree.nodes['Bump'].inputs['Strength'].default_value = .1; [hranol(-7, 7, -1.5 + i, -.5 + i, 0, .4, m, .03) for i in range(3)]; studio(.7); kamera((0, -10, 0), (0, 0, 0), orto=12); uloz(f'{KAM}/drevo.png')
@predmet
def papir_list():
    nova(1000, 700, 72); o = arch([(-8, -6), (8, -6), (8, 6), (-8, 6)], '#FBF1DC', zrno=1.5); svetlo('SUN', (0, 0, 0), 2.7, '#FFF2E0', (58, -38, 0), angle=.03); obloha('#DDE3FA', .8); kamera((0, -10, 0), (0, 0, 0), orto=6); uloz(f'{KAM}/papir.png')
@predmet
def zrno():
    nova(512, 512, 72); arch([(-8, -6), (8, -6), (8, 6), (-8, 6)], '#BDBDBD', zrno=1.6); svetlo('SUN', (0, 0, 0), 2.7, '#FFFFFF', (60, -40, 0), angle=.03); obloha('#FFFFFF', .7); kamera((0, -10, 0), (0, 0, 0), orto=3.4); uloz(f'{KAM}/zrno.png')
@predmet
def opona():
    random.seed(3); nova(1000, 900, 56); zaves(1, -3.6, 3.6, 0, -3.1, 3.6, n=15, stah=0)
    for i in range(15): x = -3.36 + i * .48; arch(ob([(-.25, .42), (.25, .42), (.24, .12), (0, 0), (-.24, .12)], 5), ['#F4B529', '#FFCB52'][i % 2], x, -.32 - (i % 2) * .08, -2.98, tl=.03)
    svetlo('SUN', (0, 0, 0), 3, '#FFE3C4', (46, -40, 0), angle=.05); svetlo('SPOT', (0, -9, 4), 900, '#FFD9A8', (66, 0, 0), spot_size=.9, spot_blend=.9); obloha('#8E9FF0', .4); kamera((0, -12, 0), (0, 0, 0), orto=6.6); uloz(f'{KAM}/opona.png')
@predmet
def kulisy():
    """Pozadí činností: papírový tunel z mraků s nocí uprostřed."""
    random.seed(8); nova(1600, 900, 44); nebe('#223A86', 8)
    for i, b in enumerate(['#2C4A9C', '#385CB2', '#4870C6']): arch(kruh(5 - i * 1.15, 100), b, .4, 7.7 - i * .35, 2)
    for _ in range(26): hvezda(R(-6, 6), R(5.4, 6.6), R(.4, 5), R(.05, .15), svit=1.8)
    for k, (b, y, r) in enumerate([('#4C6FD0', 5, .8), ('#3F57B4', 3.7, .86), ('#3B4199', 2.4, .92), ('#36307D', 1.1, .98), ('#2C2262', -.2, 1.05)]):
        n = 132; vn = []
        for i in range(n): a = i / n * math.tau; q = .9 + .13 * abs(math.sin(a * 6 + k * .9)) ** .7; z = (11.5 + y) / 11.5; vn.append((math.cos(a) * 4.3 * r * q * z, 1.75 + math.sin(a) * 2.25 * r * q * z))
        arch([[(-16, -11), (16, -11), (16, 14), (-16, 14)], vn], b, 0, y, tl=.03, obl=.01, hrana=smes(hexa(b), (1, 1, 1), .4))
    svetlo('POINT', (.4, 6.2, 2.2), 330, '#8FB4FF', shadow_soft_size=1.4); svetlo('AREA', (0, 1.6, 5.5), 90, '#FFCF9C', (0, 0, 0), size=3); den('#D5DEFF', 1.7, '#8EA6FF', .5); kamera((0, -11.5, 1.75), (0, 0, 1.75), 47, 1.4, 11.5); uloz(f'{KAM}/kulisy.png')
@predmet
def odmena():
    """Velká skládaná rozeta za kartou s hvězdami."""
    nova(1600, 900, 48); n = 26; v, f = [], []
    for i in range(2 * n): a = i * math.pi / n; q = .55 if i % 2 else 0; v += [(.6 * math.cos(a), -q * .2, .6 * math.sin(a)), (8 * math.cos(a), -q, 8 * math.sin(a))]
    f = [(2 * i, 2 * i + 1, (2 * i + 3) % (4 * n), (2 * i + 2) % (4 * n)) for i in range(2 * n)]; o = sit(v, f, ['#F7A928', '#F7A928', '#E5532F', '#E5532F']); random.seed(5)
    for _ in range(90): a = R(0, math.tau); r = R(2.2, 5.4); arch(V([[(-.07, -.1), (.07, -.1), (.07, .1), (-.07, .1)], kruh(.08, 18), [(0, .12), (.1, -.07), (-.1, -.07)]]), V(['#FFF6E3', '#12A19B', '#3E79DB', '#F57FB0', '#FFE28A']), r * math.cos(a), R(-2.2, -.9), r * math.sin(a), R(.8, 1.6), tl=.008, otoc=R(0, 6), svisle=R(-.8, .8))
    svetlo('SUN', (0, 0, 0), 3, '#FFE9C8', (48, -36, 0), angle=.05); svetlo('POINT', (0, -3, 0), 240, '#FFE0A0', shadow_soft_size=1); obloha('#B9A9F5', .45); kamera((0, -11, 0), (0, 0, 0), 45); uloz(f'{KAM}/odmena.png')
def lampion3(jm, b, b2, svit):
    nova(200, 250, 64, True); p = [(0, .98), (.3, .96), (.62, .72), (.8, .3), (.84, 0), (.8, -.3), (.62, -.72), (.3, -.96), (0, -.98)]; pulka([(a, c) for a, c in ob([(.02, .98), (.34, .94), (.64, .7), (.82, .3), (.85, 0), (.82, -.3), (.64, -.7), (.34, -.94), (.02, -.98)], 4)[:-4]], 0, 0, 0, 1, [b, b2], 22, tl=.004)
    if svit: arch(kruh(.55, 40, sz=1.3), '#FFE9A8', 0, .1, svit=5); svetlo('POINT', (0, -.0, 0), 60, '#FFC45A', shadow_soft_size=.3)
    for z in (1.0, -1.0): arch([(-.34, -.07), (.34, -.07), (.34, .07), (-.34, .07)], '#28304C', 0, -.1, z, tl=.2, hrana='#1A2138')
    studio(.55); kamera((0, -10, 0), (0, 0, 0), orto=2.35); uloz(f'{KAM}/{jm}.png')
@predmet
def lampion_ma(): lampion3('lampion', '#FF9A2E', '#FFB94A', 1)
@predmet
def lampion_ne(): lampion3('lampion0', '#7480A8', '#8B96BC', 0)
# Větev tréninku: šest míst pro listy (střídavě nahoru a dolů). Místa v procentech obrázku používá js/rutina.js.
MISTA_LISTU = [(-5.1, 1), (-3.1, -1), (-1.1, 1), (1.0, -1), (3.1, 1), (5.2, -1)]
kmen = lambda x: -.05 + .3 * math.sin(x * .62 + .6) + .035 * x
def pruh(body, sirky, b, y, tl=.09, obl=.035):
    L, P = [], []
    for i, (x, z) in enumerate(body):
        a, c = body[max(0, i - 1)], body[min(len(body) - 1, i + 1)]; d = math.hypot(c[0] - a[0], c[1] - a[1]); nx, nz = -(c[1] - a[1]) / d, (c[0] - a[0]) / d; w = sirky[i]; L.append((x + nx * w, z + nz * w)); P.append((x - nx * w, z - nz * w))
    arch(L + P[::-1], b, 0, y, tl=tl, obl=obl)
@predmet
def vetev():
    random.seed(4); nova(1400, 460, 56, True); n = 60; X = [-7.6 + 14.2 * i / n for i in range(n + 1)]
    for k, (b, y, m) in enumerate([('#5E3620', .1, 1.32), ('#8A5530', -.02, 1), ('#AD7343', -.14, .5)]): pruh([(x, kmen(x) + .05 * k) for x in X], [m * (.3 - .2 * i / n) * min(1, .1 + (n - i) / 7) * (1 + .12 * math.sin(i * 1.7) * (k == 0)) for i in range(n + 1)], b, y)
    for i, (x, s) in enumerate(MISTA_LISTU):
        for b, y, m in (('#5E3620', .06, 1.4), ('#9A6238', -.08, .85)): pruh([(x - .55 + .5 * t, kmen(x - .55) + s * (.95 * t ** .8)) for t in [j / 8 for j in range(9)]], [m * (.13 - .07 * j / 8) for j in range(9)], b, y, .06, .02)
        print('MISTO', i, round((x - .05 + 7) / 14 * 100, 1), round((2.3 - kmen(x - .55) - s * .95) / 4.6 * 100, 1))
    for x in (-6.3, -4.3, .1, 2.2, 4.5): arch(ob([(-.13, 0), (0, -.09), (.13, 0), (0, .09)], 5), '#C98F5C', x, -.24, kmen(x) + .08, tl=.03)
    studio(.65); kamera((0, -12, 0), (0, 0, 0), orto=14); uloz(f'{KAM}/vetev.png')
def list3(jm, b1, b2, zila, m=1, kvet=False, svit=0):
    """List složený z papíru: ohyb podél žíly, obě půlky mají jiný sklon."""
    nova(320, 380, 64, True); n = 44; sir = lambda t: m * .92 * math.sin(math.pi * t ** .82) ** .85 * (1 - .22 * t); v = []
    for t in [i / n for i in range(n + 1)]: z = m * (-1.35 + 2.75 * t); q = .032 * math.sin(t * 30) * math.sin(math.pi * t); v += [(-sir(t) - (q if 0 < t < 1 else 0), .16, z), (0, -.3 * math.sin(math.pi * t) - .02, z), (sir(t) + (q if 0 < t < 1 else 0), .3, z)]
    lem = [(x * 1.1, z * 1.05) for x, _, z in v[0::3]] + [(x * 1.1, z * 1.05) for x, _, z in v[2::3]][::-1]; arch(lem, '#FFF6DC', 0, .34, tl=.03)
    sit(v, [(3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3) for i in range(n)], [b1], lesk=.6, svit=svit); sit(v, [(3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4) for i in range(n)], [b2], lesk=.6, svit=svit)
    pruh([(0, m * (-1.75 + 3 * j / 20)) for j in range(21)], [.055 - .035 * j / 20 for j in range(21)], zila, -.36, .03, .012)
    for t in (.24, .42, .6):
        for s in (-1, 1): z = m * (-1.35 + 2.75 * t); pruh([(0, z), (s * sir(t) * .7, z + .42 * m)], [.028, .012], zila, -.27, .02, .006)
    if kvet:
        for k, (r, b, y) in enumerate([(.98, '#FF7FA8', -.5), (.66, '#FFB3C9', -.66)]):
            for u in range(5): arch(ob([(0, 0), (.42 * r, .45 * r), (.26 * r, .98 * r), (0, .86 * r), (-.26 * r, .98 * r), (-.42 * r, .45 * r)], 7), b, .12, y - .02 * u, .22, tl=.035, otoc=u * math.tau / 5 + k * .63, svisle=.1)
        arch(kruh(.24, 40), '#FFC21F', .12, -.86, .22, tl=.09, obl=.03)
    studio(.65); kamera((0, -10, 0), (0, 0, 0), orto=3.9); uloz(f'{KAM}/{jm}.png')
@predmet
def listy_treninku():
    list3('list0', '#A9B1CC', '#8F99BA', '#D5DAEA', .8); list3('list1', '#A9DB62', '#84C043', '#E6F7B8', .8); list3('list2', '#58B94A', '#36993A', '#C9EFA6', .95); list3('list3', '#3FAE4A', '#22863B', '#C9EFA6', 1.02, True, .05)
# Odměny za dohraný trénink: bonbony pro děti, pivo pro dospělé. Druhy se střídají.
def tocene(obrys, seg, barva, osa='z', materialy=(), r_uhel=lambda a, i: 1, hladke=True, zkrut=0):
    """Rotační těleso z obrysu [(poloměr, výška)]. barva(i, j) vybírá materiál plošky."""
    v, f, c = [], [], []
    for i, (r, h) in enumerate(obrys):
        for j in range(seg):
            a = (j - i * zkrut) * math.tau / seg; q = r * r_uhel(a, i); x, y = q * math.cos(a), q * math.sin(a); v.append((x, y, h) if osa == 'z' else (h, x, y))
    for i in range(len(obrys) - 1):
        for j in range(seg): k = (j + 1) % seg; f.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j)); c.append(barva(i, j))
    o = sit(v, f, ['#FFFFFF'], hladke=hladke); o.data.materials.clear(); [o.data.materials.append(m) for m in materialy]
    for p, k in zip(o.data.polygons, c): p.material_index = k
    return o
def bonbon3(jm, b1, b2, b3):
    nova(420, 320, 72, True); n = 40; seg = 72; m = [lak(b1, .22), lak(b2, .22)]
    tocene([(.86 * math.sin(math.pi * (.04 + .92 * i / n)) ** .8, -1.02 + 2.04 * i / n) for i in range(n + 1)], seg, lambda i, j: j // 9 % 2, 'x', m, zkrut=.9)
    for s in (-1, 1):
        tocene([(.17 + .62 * (i / 14) ** 1.15, s * (.93 + .82 * i / 14)) for i in range(15)], 96, lambda i, j: 1 if i > 11 else 0, 'x', [lak(b3, .35), lak('#FFF6E3', .35)], lambda a, i: 1 + .16 * math.sin(a * 12) * i / 14, False)
        tocene([(.2, s * .9), (.24, s * .95), (.2, s * 1.0)], 40, lambda i, j: 0, 'x', [lak(b2, .3)])
    for o in list(bpy.context.collection.objects): o.rotation_euler = (0, math.radians(-20), 0)
    studio(.75); kamera((0, -10, 1.6), (0, 0, 0), orto=4.0); uloz(f'{KAM}/{jm}.png')
def pivo3(jm, b, b2):
    random.seed(9); nova(360, 420, 72, True); seg = 96; sklo = lak('#E9F1F4', .12); pivo = lak(b, .14); hrana = lak(b2, .14)
    faseta = lambda a, i: 1 - .045 * abs(math.cos(a * 5)) ** 3
    tocene([(.02, -1.42), (.98, -1.42), (1.03, -1.36), (1.03, -1.2), (.97, -1.14)], seg, lambda i, j: 0, materialy=[sklo])
    tocene([(.96, -1.14), (.97, -1.0), (.95, -.4), (.95, .2), (.97, .72), (.98, .8)], seg, lambda i, j: 1 if (j * 10 // seg + 0) % 2 else 0, materialy=[pivo, hrana], r_uhel=faseta)
    tocene([(.99, .78), (1.02, .84), (1.02, 1.06), (.99, 1.1), (.93, 1.1)], seg, lambda i, j: 0, materialy=[sklo])
    pena = mat('#FFF8E8', zrno=.35, lesk=.7)
    def koule(x, y, z, r): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=r, location=(x, y, z)); o = bpy.context.object; o.data.materials.append(pena); [setattr(q, 'use_smooth', True) for q in o.data.polygons]
    for i in range(13): a = i * math.tau / 13; koule(.74 * math.cos(a), .74 * math.sin(a), 1.14 + R(-.03, .06), R(.27, .35))
    for i in range(6): a = i * math.tau / 6 + .3; koule(.36 * math.cos(a), .36 * math.sin(a), 1.32 + R(-.03, .05), R(.32, .38))
    koule(0, 0, 1.46, .36)
    for x, z, r in ((-.62, .92, .17), (-.6, .7, .13), (.1, .95, .16), (.42, .93, .13)): koule(x, -math.sqrt(max(.01, 1 - x * x)) + .06, z, r)
    for _ in range(26): a = R(-2.5, -.65); z = R(-.95, .55); bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=R(.018, .042), location=(.955 * math.cos(a), .955 * math.sin(a), z)); bpy.context.object.data.materials.append(pena)
    c = bpy.data.curves.new('ucho', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .135; c.bevel_resolution = 8; s = c.splines.new('BEZIER'); body = [(.9, .62), (1.55, .5), (1.62, -.35), (.9, -.82)]; s.bezier_points.add(3)
    for q, (x, z) in zip(s.bezier_points, body): q.co = (x, -.1, z); q.handle_left_type = q.handle_right_type = 'AUTO'
    c.materials.append(sklo); o = bpy.data.objects.new('ucho', c); bpy.context.collection.objects.link(o)
    studio(.8); kamera((0.28, -10, 2.6), (.28, 0, .12), orto=3.75); uloz(f'{KAM}/{jm}.png')
@predmet
def bonbony():
    bonbon3('bonbon1', '#E5432D', '#FFF6E3', '#E5432D'); bonbon3('bonbon2', '#2F9FD6', '#FFE28A', '#2F6FD6'); bonbon3('bonbon3', '#58B24A', '#FFF6E3', '#36993A'); bonbon3('bonbon4', '#F57FB0', '#FFC94A', '#9A5AD0')
@predmet
def piva(): pivo3('pivo1', '#F2A21C', '#FFBE3D'); pivo3('pivo2', '#B5561A', '#D0702A'); pivo3('pivo3', '#4A2415', '#653420')
@predmet
def logo():
    nova(1300, 620, 64, True); F = bpy.data.fonts.load(FONT); B = ['#E5432D', '#F4A51F', '#12A19B', '#3E79DB', '#E85B9A', '#58B24A', '#8D4FC2', '#F0872B']
    def radek(t, z, vel, k0):
        x = 0; pis = []
        for i, ch in enumerate(t):
            c = bpy.data.curves.new('p', 'FONT'); c.font = F; c.body = ch; c.size = vel; o = bpy.data.objects.new('p', c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); w = o.dimensions.x; pis.append((c, x, w)); bpy.data.objects.remove(o); x += w + vel * .035
        for i, (c, px, w) in enumerate(pis):
            for (posun, tl, y, b) in [(.085 * vel, .05, .12, '#FFF6E3'), (.0, .07, -.08, B[(i + k0) % 8])]:
                d = c.copy(); d.extrude = tl; d.offset = posun if posun else -.004; d.bevel_depth = .016; d.align_x = 'LEFT'; d.materials.clear(); d.materials.append(mat(b, zrno=.8)); o = bpy.data.objects.new('p', d); bpy.context.collection.objects.link(o); o.location = (px - x / 2, y - (.05 if i % 2 else 0), z + (.05 if i % 2 else -.04) * vel); o.rotation_euler = (math.pi / 2, (-1) ** i * .045, 0)
    radek('Papírová', .55, 1.75, 0); radek('kapela', -1.1, 1.9, 2); studio(.7); kamera((0, -14, .2), (0, 0, .2), orto=8.6); uloz(f'{KAM}/logo.png')
if __name__ == '__main__':
    for k, f in HOT.items():
        if not KDO or k in KDO: f(); print('HOTOVO', k, flush=True)
