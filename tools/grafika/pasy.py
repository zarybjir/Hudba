"""Běžící popředí miniher: pásy, které na sebe zleva i zprava navazují.  python pasy.py <složka> [jméno,…] [vzorků]
Šířka jednoho opakování je 12 jednotek (1600 px), všechno se kreslí třikrát vedle sebe, aby seděl i spoj."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from krajiny import *
KAM = sys.argv[1]; KDO = sys.argv[2].split(',') if len(sys.argv) > 2 else None; VZ = int(sys.argv[3]) if len(sys.argv) > 3 else 40
W = 12; HOT = {}
def pas(f): HOT[f.__name__] = f; return f
def vsude(fn):
    """Zavolá kreslení se stejnou náhodou pro tři sousední opakování."""
    st = random.getstate()
    for d in (-W, 0, W): random.setstate(st); fn(d)
def kraj(y, z, a, k, f, b, trs=0, dno=-4):
    """Oblý okraj papíru s celým počtem vln na jedno opakování."""
    fn = lambda x: z + a * math.sin(x * k * math.tau / W + f) + a * .45 * math.sin(x * (k * 2 + 1) * math.tau / W + f * 2)
    n = 90; st = [R(.05, .15) if trs and random.random() < trs else 0 for _ in range(n)]; t = [(-1.5 * W, dno)]
    for i in range(3 * n):
        x = -1.5 * W + i * W / n; h = st[i % n]; t.append((x, fn(x)))
        if h: t += [(x + .03, fn(x) + h), (x + .06, fn(x)), (x + .085, fn(x) + h * .7), (x + .11, fn(x))]
    arch(t + [(1.5 * W, dno)], b, 0, y); return fn
def slunko(o=.6, b='#FFF0D6', s=3.1, nebeB='#B9D0FF'): svetlo('SUN', (0, 0, 0), s, b, (48, -32, 0), angle=.05); obloha(nebeB, o)
@pas
def trava():
    f = kraj(.6, 1.0, .1, 1, .4, '#8CCB4E', .5); vsude(lambda d: [travina(x + d, .5, f(x) - .1, .5, ['#6DB23C', '#A8DE62']) for x in (-5.2, -2.1, .9, 4.4)])
    kraj(.3, .62, .03, 1, 1, '#C99A5B'); kraj(.24, .54, .03, 1, 1, '#EBCB8E'); vsude(lambda d: [arch(kruh(R(.05, .11), 14, sx=1.6), V(['#D9B26E', '#F6E2B4', '#C7A066']), R(-6, 6) + d, .2 - i * .03, R(-.3, .38), tl=.012) for i in range(26)])
    g = kraj(-.1, -.42, .1, 2, 2, '#5FAE3A', .6); vsude(lambda d: zahon(lambda x: g(x - d) + .02, -.1, 0, ['#fff']) or [kytka(x + d, -.2 - R(0, .1), g(x) - .1, R(.3, .46), V(['#E5432D', '#FFF6E3', '#F4B529', '#F57FB0', '#8E6FE0'])) for x in [R(-5.9, 5.9) for _ in range(15)]])
    kraj(-.5, -.98, .09, 3, .5, '#3F8F38', .7); slunko()
@pas
def snih():
    kraj(.6, 1.0, .1, 1, .6, '#C6D9F2'); kraj(.3, .66, .03, 1, 1, '#9FBCE2'); kraj(.24, .6, .03, 1, 1, '#F4F9FF'); vsude(lambda d: [arch(ob([(-.5, 0), (0, .05), (.5, 0), (0, -.05)], 6), '#C6D9F2', x + d, .18, z, tl=.01) for x, z in ((-4.6, .3), (-1.7, .1), (1.4, .32), (3.9, .02), (5.4, .26))])
    g = kraj(-.1, -.4, .12, 2, 2, '#DDE9FA'); vsude(lambda d: [smrk(x + d, -.2, g(x) - .12, v, '#1F6E6A', '#2C8A80', snih='#FFFFFF') for x, v in ((-5, .62), (-4.4, .42), (-.4, .5), (2.7, .66), (3.3, .44))]); kraj(-.6, -.98, .1, 3, .5, '#FFFFFF'); slunko(.75, '#FFF4E4', 2.5, '#BFD0FF')
@pas
def koleje():
    f = kraj(.6, 1.0, .1, 1, .4, '#8CCB4E', .5); vsude(lambda d: [travina(x + d, .5, f(x) - .1, .5, ['#6DB23C', '#A8DE62']) for x in (-4.4, -1.1, 2.6)]); kraj(.32, .5, .02, 1, 1, '#A99B88'); vsude(lambda d: [arch(kruh(R(.05, .1), 9, sx=1.3), V(['#C9BCA8', '#8F8270', '#DDD2C0']), R(-6, 6) + d, .26 - i * .004, R(-.25, .4), tl=.02) for i in range(90)])
    vsude(lambda d: [arch(obdel(.17, .24), '#8D5227', -6 + .5 + i + d, .1, .32, tl=.05) for i in range(12)]); arch(obdel(20, .055), '#5E6A87', 0, -.02, .58, tl=.05); arch(obdel(20, .02), '#D7DEEA', 0, -.1, .63, tl=.03)
    g = kraj(-.3, -.2, .09, 2, 2, '#5FAE3A', .6); vsude(lambda d: [kytka(x + d, -.4 - R(0, .1), g(x) - .1, R(.3, .44), V(['#FFF6E3', '#F4B529', '#F57FB0', '#5E98F2'])) for x in [R(-5.9, 5.9) for _ in range(11)]]); kraj(-.7, -.86, .09, 3, .5, '#3F8F38', .7); slunko()
def vlnky(y, z, b, n, h, pena, f=0):
    w = W / n; t = lambda dz: [(-1.5 * W, -4)] + [(-1.5 * W + (i + u) * w + f, z + dz + h * math.sin(u * math.pi) ** .8) for i in range(-1, 3 * n) for u in (0, .12, .25, .4, .5, .6, .75, .88)] + [(1.5 * W, -4)]; arch(t(.05), pena, 0, y + .05); arch(t(0), b, 0, y)
@pas
def voda():
    vlnky(.6, .95, '#57B9D6', 16, .13, '#E9FBFF'); vlnky(.3, .35, '#3FA3CC', 14, .15, '#E9FBFF', .3); vlnky(0, -.3, '#2F88BE', 12, .17, '#E9FBFF', .1); vlnky(-.3, -.95, '#256FA8', 11, .18, '#E9FBFF', .4); slunko(.7)
def hlava(x, y, z, v, b, druh):
    """Divák zezadu: hlava, uši a ramena."""
    b2 = smes(hexa(b), (1, .8, .75), .16); U = {'zajic': [[(-.24, .1), (-.34, .95), (-.16, 1.12), (-.03, .2)], [(.03, .2), (.13, 1.08), (.33, .98), (.25, .1)]], 'medved': [kruh(.19, 24, cx=-.36, cz=.36), kruh(.19, 24, cx=.36, cz=.36)], 'kocka': [[(-.46, .1), (-.44, .68), (-.08, .4)], [(.08, .4), (.44, .68), (.46, .1)]], 'mys': [kruh(.33, 28, cx=-.42, cz=.42), kruh(.33, 28, cx=.42, cz=.42)], 'sova': [[(-.5, .15), (-.56, .62), (-.14, .42)], [(.14, .42), (.56, .62), (.5, .15)]]}[druh]
    for u in U: arch(ob(u, 6) if len(u) < 8 else u, b2, x, y + .05, z, v, tl=.03, obl=.02)
    arch(ob([(-.72, -1.6), (-.62, -.6), (-.3, -.36), (.3, -.36), (.62, -.6), (.72, -1.6)], 6), smes(hexa(b), (0, 0, .02), .25), x, y + .03, z, v, tl=.05, obl=.03); arch(kruh(.5, 48, sz=.92), b, x, y - .02, z, v, tl=.06, obl=.035)
@pas
def publikum():
    """Hlavy diváků před pódiem, ve dvou řadách."""
    D = ['zajic', 'medved', 'kocka', 'mys', 'sova']
    for y, z, n, v, B in ((.5, .05, 9, .72, ['#6A58B4', '#5B4AA2', '#7A5CB8']), (0, -.55, 7, .9, ['#46398A', '#533F98', '#3D3180'])):
        vsude(lambda d: [hlava(-6 + (i + .5) * W / n + d, y - i * .02, z + .07 * math.sin(i * 2.1), v, B[i % 3], D[(i * 2 + n) % 5]) for i in range(n)])
    svetlo('SUN', (0, 0, 0), 2.9, '#FFD9A8', (34, -28, 0), angle=.08); obloha('#A9B4FF', .7)
@pas
def vlajky():
    """Girlanda papírových vlaječek."""
    B = ['#E5432D', '#F4B529', '#14A3A6', '#FFF6E3', '#8E6FE0', '#58B043']; k = lambda x: .72 - .34 * abs(math.sin(x * math.pi * 2 / W)) ** .9
    for i in range(3): n = 60; X = [-1.5 * W + i * W + j * W / n for j in range(n + 1)]; arch([(x, k(x) + .018) for x in X] + [(x, k(x) - .018) for x in X[::-1]], '#C9A26A', 0, .1, tl=.015)
    vsude(lambda d: [arch(ob([(-.3, 0), (.3, 0), (.02, -.78), (-.02, -.78)], 2), B[i % 6], x + d, -.05 - .02 * (i % 3), k(x) - .02, tl=.02, otoc=math.atan((k(x + .1) - k(x - .1)) / .2) + .06 * math.sin(i * 1.7), svisle=.18 * math.sin(i * 2.3)) for i in range(18) for x in [-6 + (i + .5) * W / 18]]); slunko(.7)
for jm, f in HOT.items():
    if KDO and jm not in KDO: continue
    random.seed(21); nova(1600, 400, VZ, True); f(); kamera((0, -12, 0), (0, 0, 0), orto=W); uloz(f'{KAM}/{jm}.png'); print('HOTOVO', jm, flush=True)
