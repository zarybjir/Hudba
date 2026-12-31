"""Papírové ovládání: vystřižené archy na tlačítka a karty, stuha nadpisu a ikony.  python ui.py <složka> [jméno,…] [vzorky]
Archy se v CSS roztahují jako border-image: 480 × 320 px, výřez 100 px, 30 px kolem je na stín a spodní list."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from podium import *
from podium import pap, list_, RUCNI
KAM = sys.argv[1]; KDO = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else None; VZ = int(sys.argv[3]) if len(sys.argv) > 3 else 48
TM = '#2B2A4A'

def strih(w, h, r, seed, a=.012, zub=.4):
    """Ručně vystřižený obdélník: každý roh jinak kulatý, hrany lehce zvlněné, sem tam zalomení od nůžek."""
    q = random.Random(seed); o = []
    for cx, cz, u0 in ((w, h, 0), (-w, h, 1), (-w, -h, 2), (w, -h, 3)):
        rr = r * q.uniform(.75, 1.25); sx, sz = (1 if cx > 0 else -1), (1 if cz > 0 else -1)
        o += [(cx - sx * rr + rr * math.cos((u0 + i / 6) * math.pi / 2), cz - sz * rr + rr * math.sin((u0 + i / 6) * math.pi / 2)) for i in range(7)]
    v = []; N = len(o)
    for i in range(N):
        (x0, z0), (x1, z1) = o[i], o[(i + 1) % N]; d = math.hypot(x1 - x0, z1 - z0); k = max(1, int(d / .28)); v.append((x0, z0))
        for j in range(1, k): t = j / k; v.append((x0 + (x1 - x0) * t - (z1 - z0) / d * q.uniform(-a, a), z0 + (z1 - z0) * t + (x1 - x0) / d * q.uniform(-a, a)))
    return v
def svetla(): svetlo('SUN', (0, 0, 0), 3.0, '#FFF1DE', (46, -34, 0), angle=.06); obloha('#FFF4E6', .72)

# ── archy ── jednotka je 100 px, obraz 4,8 × 3,2, tlačítko zabírá 4,2 × 2,6
ARCHY = {'list': ('#FFFAEE', '#D3BC8E', '#FFFFFF'), 'karton': ('#EFD8A4', '#B99A62', '#FFF6E0'), 'rudy': ('#E8412E', '#9C2318', '#FFE3D2'), 'tyrkys': ('#12A19B', '#0A605F', '#DDF7EE'), 'modry': ('#3B79D6', '#234C93', '#E0ECFF'), 'fialovy': ('#8250C4', '#4E2C84', '#F0E2FF'), 'tmavy': ('#28305F', '#141A3C', '#AFC0F4'), 'zlaty': ('#FFC93F', '#C4861A', '#FFF8DC')}
def arch_ui(jm):
    b, spod, hr = ARCHY[jm]; s = sum(map(ord, jm)); list_(spod, strih(2.075, 1.285, .3, s + 9), .012, .1, -.055, hrana=smes(hexa(spod), hexa(hr), .4), tl=.02); list_(hr, strih(2.09, 1.275, .3, s), 0, .04, .02, tl=.014, hrana=hr, m=rucni(hr, .2, 0, .2)); list_(b, strih(2.045, 1.23, .28, s), 0, 0, .02, hrana=smes(hexa(b), hexa(hr), .5), tl=.012, obl=.005, m=rucni(b, .3, 0, .3))
def stuha():
    """Stuha nadpisu: přeložené konce s výstřihem."""
    for s in (-1, 1): list_('#B4231C', [(s * 1.5, -.62), (s * 2.32, -.62), (s * 2.06, -.2), (s * 2.32, .22), (s * 1.5, .22)], 0, .1, -.12, hrana='#FFD9C6'); list_('#741210', [(s * 1.5, -.62), (s * 1.86, -.44), (s * 1.86, -.2), (s * 1.5, -.2)], 0, .05, -.12)
    list_('#E8412E', strih(1.88, .56, .05, 4, .01), 0, 0, .06, hrana='#FFE3D2', tl=.02, obl=.013); [list_('#FFC93F', [(-1.86, z - .022), (1.86, z - .022), (1.86, z + .022), (-1.86, z + .022)], 0, -.04, .06, tl=.004, obl=.002, hrana='#FFC93F') for z in (-.44, .44)]
def kolo(b, spod, hr):
    """Kulaté tlačítko: vroubkovaná rozeta."""
    f = lambda r, n: [((r + .035 * math.cos(n * a)) * math.cos(a), (r + .035 * math.cos(n * a)) * math.sin(a)) for a in [i * math.tau / 220 for i in range(220)]]
    list_(spod, f(1.0, 16), .015, .1, -.06, hrana=smes(hexa(spod), hexa(hr), .4), tl=.02); list_(hr, f(1.0, 16), 0, .04, .02, hrana=hr, m=rucni(hr, .2, 0, .2)); list_(b, f(.955, 16), 0, 0, .02, hrana=hr, tl=.012, obl=.005, m=rucni(b, .3, 0, .3)); list_(smes(hexa(b), (1, 1, 1), .1), kruh(.8, 80), 0, -.03, .02, hrana=hr, tl=.006, obl=.004, m=rucni(smes(hexa(b), (1, 1, 1), .1), .2, 0, .2))

# ── ikony ── kreslí se do čtverce ±1
IK = {}
def ik(f): IK[f.__name__[3:]] = f; return f
def tah(b, body, w, y, **k):
    """Proužek papíru podél lomené čáry."""
    L, P = [], []
    for i, (x, z) in enumerate(body): a = body[max(0, i - 1)]; c = body[min(len(body) - 1, i + 1)]; d = math.hypot(c[0] - a[0], c[1] - a[1]) or 1; nx, nz = -(c[1] - a[1]) / d * w / 2, (c[0] - a[0]) / d * w / 2; L.append((x + nx, z + nz)); P.append((x - nx, z - nz))
    list_(b, L + P[::-1], 0, y, **k)
def zv(t, m): return [zv(q, m) if isinstance(q[0], (tuple, list)) else (q[0] * m, q[1] * m) for q in t]
def nota(x, z, m, b, y=0, praporek=True):
    if praporek: list_(b, zv(ob([(.17, 1.0), (.3, .98), (.36, .78), (.62, .56), (.56, .2), (.5, .42), (.3, .56)], 5), m), x, y + .02, z)
    list_(b, zv([(.17, 0), (.3, 0), (.3, 1.02), (.17, 1.02)], m), x, y, z); list_(b, zv(kruh(.3, 36, sz=.76), m), x, y - .03, z, otoc=-.35)
def tuzka(x, z, m, o, y=0):
    list_('#FFC93F', zv([(-.13, -.45), (.13, -.45), (.13, .55), (-.13, .55)], m), x, y, z, otoc=o)
    for i, (b, t) in enumerate((('#F3DDB4', [(-.13, -.45), (.13, -.45), (0, -.82)]), (TM, [(-.05, -.68), (.05, -.68), (0, -.82)]), ('#F27FA6', [(-.13, .55), (.13, .55), (.13, .78), (-.13, .78)]))): list_(b, zv(t, m), x, y - .02 * i, z, otoc=o)
@ik
def ik_zpevnik():
    list_('#C62A22', strih(.92, .62, .08, 3), 0, .1, -.08); [list_('#FFF6E2', ob([(0, -.6), (s * .45, -.52), (s * .84, -.6), (s * .84, .52), (s * .45, .62), (0, .5)], 4), 0, 0 - .02 * (s > 0), 0) for s in (-1, 1)]; [list_('#12A19B', [(-.68, z), (-.2, z + .02), (-.2, z + .09), (-.68, z + .07)], 0, -.05, tl=.004, obl=.002) for z in (.24, .02, -.2, -.42)]; nota(.36, -.28, .62, TM, -.08)
@ik
def ik_minihry():
    list_('#8250C4', ob([(-.55, .52), (0, .42), (.55, .52), (.86, .2), (.95, -.45), (.68, -.62), (.38, -.22), (-.38, -.22), (-.68, -.62), (-.95, -.45), (-.86, .2)], 6), 0, 0); list_('#FFF6E2', [(-.62, .1), (-.5, .1), (-.5, -.02), (-.38, -.02), (-.38, .1), (-.26, .1), (-.26, .22), (-.38, .22), (-.38, .34), (-.5, .34), (-.5, .22), (-.62, .22)], .02, -.05); [list_(b, kruh(.09, 24), x, -.05, z) for b, x, z in (('#FFC93F', .44, .32), ('#E8412E', .6, .15), ('#12A19B', .28, .15), ('#7CC04C', .44, -.01))]
@ik
def ik_kapela():
    list_('#E8412E', [(-.72, .2), (.72, .2), (.62, -.68), (-.62, -.68)], 0, .02); [list_('#FFC93F', t, 0, -.02, tl=.006) for t in ([(-.7, .16), (-.58, .16), (-.32, -.6), (-.44, -.6)], [(-.44, -.6), (-.32, -.6), (-.06, .16), (-.18, .16)], [(-.18, .16), (-.06, .16), (.18, -.6), (.06, -.6)], [(.06, -.6), (.18, -.6), (.44, .16), (.32, .16)], [(.32, .16), (.44, .16), (.62, -.5), (.56, -.6)])]; list_('#FFF6E2', kruh(.76, 48, sz=.3), 0, -.05, .22); list_('#F0AE35', strih(.66, .06, .03, 4), 0, -.05, -.66); [(tah('#C98A4C', [(s * .9, .92), (s * .16, .3)], .09, -.1), list_('#FFE2A0', kruh(.1, 24), s * .16, -.12, .3)) for s in (-1, 1)]
@ik
def ik_dilna():
    tah('#8FA3C8', [(-.58, -.66), (.36, .32)], .24, .04); list_('#8FA3C8', ob([(.16, .3), (.3, .12), (.62, .14), (.86, .42), (.66, .4), (.46, .52), (.5, .74), (.72, .9), (.34, .88), (.12, .62)], 5), 0, .03); list_('#FFF6E2', kruh(.07, 20), -.5, 0, -.58); tuzka(.02, -.02, 1.0, -.8 + math.pi / 2, -.05)
@ik
def ik_vystrihovanky():
    list_('#FFF6E2', strih(.8, .74, .06, 8), .06, .08, .02, otoc=.08); list_('#FFC93F', [(.44 * (1 if i % 2 == 0 else .48) * math.sin(i * math.pi / 5), .44 * (1 if i % 2 == 0 else .48) * math.cos(i * math.pi / 5)) for i in range(10)], .34, .02, .22, otoc=.2)
    [tah('#B7C2DA', [(x0, .72), (x1, -.12)], .13, -.05 - .02 * i) for i, (x0, x1) in enumerate(((-.02, -.46), (-.66, -.24)))]; [list_('#E8412E', [kruh(.26, 36, sz=1.1), kruh(.14, 28, sz=1.15)], x, -.1, -.4) for x in (-.62, -.08)]; list_('#FFC93F', kruh(.05, 16), -.35, -.13, .1)
@ik
def ik_pokrok():
    [list_(b, strih(.17, h / 2, .03, i), -.63 + i * .42, 0, -.75 + h / 2) for i, (b, h) in enumerate((('#12A19B', .5), ('#7CC04C', .8), ('#FFC93F', 1.1), ('#E8412E', .82)))]; list_('#FFE28A', [(.36 * (1 if i % 2 == 0 else .46) * math.sin(i * math.pi / 5), .36 * (1 if i % 2 == 0 else .46) * math.cos(i * math.pi / 5)) for i in range(10)], .24, -.06, .62); list_('#B98A52', strih(.92, .05, .02, 5), 0, -.03, -.78)
@ik
def ik_ladicka():
    list_('#B7C2DA', [(-.36, .86), (-.2, .86), (-.2, .1), (-.1, -.06), (.1, -.06), (.2, .1), (.2, .86), (.36, .86), (.36, .06), (.22, -.2), (.08, -.24), (.08, -.86), (-.08, -.86), (-.08, -.24), (-.22, -.2), (-.36, .06)], 0, 0); [list_('#FFC93F', [(s * (r * math.cos(a) + .1), .5 + r * math.sin(a)) for a in [-.7 + i * .14 for i in range(11)]] + [(s * ((r - .1) * math.cos(a) + .1), .5 + (r - .1) * math.sin(a)) for a in [.7 - i * .14 for i in range(11)]], 0, -.02) for s in (-1, 1) for r in (.55, .82)]
@ik
def ik_metronom():
    list_('#B06A32', [(-.62, -.72), (.62, -.72), (.3, .8), (-.3, .8)], 0, .03); list_('#F3DDB4', [(-.44, -.36), (.44, -.36), (.22, .66), (-.22, .66)], 0, 0); [list_(TM, [(-.12, z), (.12, z), (.12, z + .04), (-.12, z + .04)], 0, -.02, tl=.004, obl=.002) for z in (-.1, .1, .3, .48)]; tah('#E8412E', [(0, -.4), (.46, .82)], .08, -.05); list_('#FFC93F', obdel(.14, .1), .3, -.09, .4, otoc=.36); list_('#7A4526', strih(.7, .09, .03, 6), 0, -.04, -.74)
@ik
def ik_akord():
    list_('#7A4526', strih(.68, .82, .06, 5), 0, .03); list_('#FFF6E2', strih(.64, .06, .02, 3), 0, 0, .76); [list_('#D7DEEA', [(-.62, z - .02), (.62, z - .02), (.62, z + .02), (-.62, z + .02)], 0, 0, tl=.006, obl=.003) for z in (.32, -.1, -.52)]; [list_('#FFE9B8', [(x - .016, -.8), (x + .016, -.8), (x + .016, .78), (x - .016, .78)], 0, -.02, tl=.004, obl=.002) for x in (-.48, -.16, .16, .48)]; [list_(b, kruh(.17, 28), x, -.06, z) for b, x, z in (('#E8412E', -.16, .52), ('#12A19B', .16, .1), ('#FFC93F', .48, -.32))]
@ik
def ik_volne():
    nota(-.12, -.42, 1.15, '#3B79D6', 0); [list_(b, obdel(.09, .07), x, -.05, z, otoc=o) for b, x, z, o in (('#E8412E', -.72, .5, .4), ('#FFC93F', -.62, .02, -.5), ('#7CC04C', .72, -.3, .7), ('#F57FB0', .74, .72, .2), ('#12A19B', -.36, .82, 1), ('#FFC93F', .36, -.62, .5), ('#8250C4', .84, .2, -.3))]
@ik
def ik_rucne(): nota(-.36, -.4, 1.05, TM, .03); tuzka(.36, -.02, 1.0, .5, -.04)
@ik
def ik_poslech():
    list_('#5E6A97', [(.52 * math.cos(a), .52 * math.sin(a) + .02) for a in [math.pi + i * math.pi / 16 for i in range(17)]] + [(.4 * math.cos(a), .4 * math.sin(a) + .02) for a in [math.tau - i * math.pi / 16 for i in range(17)]], 0, .04); list_('#5E6A97', [(-.06, -.78), (.06, -.78), (.06, -.42), (-.06, -.42)], 0, .03); list_('#5E6A97', strih(.34, .06, .03, 3), 0, 0, -.8); list_('#E8412E', ob([(-.3, 0), (0, -.32), (.3, 0), (.3, .52), (0, .86), (-.3, .52)], 7), 0, 0); [list_('#FFE3D2', [(-.2, z), (.2, z), (.2, z + .05), (-.2, z + .05)], 0, -.04, tl=.004, obl=.002) for z in (.14, .32, .5)]
@ik
def ik_film():
    list_(TM, strih(.8, .46, .05, 4), 0, 0, -.22); list_('#FFF6E2', [(-.8, .06), (.8, .06), (.8, .2), (-.8, .2)], 0, -.03, .04, tl=.01); hl = [(-.8, -.1), (.8, -.1), (.8, .1), (-.8, .1)]; list_(TM, hl, -.02, -.03, .5, otoc=-.16); [list_('#FFF6E2', [(-.72 + i * .4, -.1), (-.55 + i * .4, -.1), (-.45 + i * .4, .1), (-.62 + i * .4, .1)], -.02, -.06, .5, otoc=-.16, tl=.006) for i in range(4)]; list_('#FFC93F', [(-.16, -.2), (.24, 0), (-.16, .2)], 0, -.05, -.26)
@ik
def ik_noty():
    list_('#FFF6E2', strih(.66, .84, .04, 7), .02, .02, 0, otoc=.06); [list_('#B9A67E', [(-.52, z), (.52, z), (.52, z + .03), (-.52, z + .03)], .02, -.01, tl=.003, obl=.002, otoc=.06) for z in (.5, .36, .22, .08, -.34, -.48, -.62)]; nota(-.3, .14, .52, '#E8412E', -.05); nota(.14, .24, .52, '#12A19B', -.05); nota(-.06, -.56, .5, '#8250C4', -.05)
@ik
def ik_snek():
    list_('#F3C98C', ob([(-.86, -.62), (.5, -.62), (.8, -.4), (.92, .12), (.78, .34), (.56, .2), (.5, -.2), (.2, -.34), (-.6, -.4)], 5), 0, .02); [tah('#F3C98C', [(.74, .24), (x, .66)], .06, .03) for x in (.62, .92)]; [list_(TM, kruh(.06, 16), x, 0, .68) for x in (.62, .92)]; [list_(b, kruh(r, 48), -.14 + dx, -.03 * i, .06 + dz) for i, (r, b, dx, dz) in enumerate(((.62, '#12A19B', 0, 0), (.44, '#7FD6C4', .05, -.05), (.27, '#12A19B', .08, -.08), (.12, '#FFF6E2', .1, -.09)))]
@ik
def ik_spolu(): nota(-.5, -.5, 1.1, '#FFC93F', 0, False); nota(.22, -.4, 1.1, '#F57FB0', -.02, False); list_('#FFF6E2', [(-.32, .56), (.56, .68), (.56, .46), (-.32, .34)], 0, -.07)
@ik
def ik_ucho():
    list_('#3A4478', [(.72 * math.cos(a), .76 * math.sin(a)) for a in [i * math.pi / 20 for i in range(21)]] + [(.56 * math.cos(a), .6 * math.sin(a)) for a in [math.pi - i * math.pi / 20 for i in range(21)]], 0, .03, .04); [(list_('#E8412E', strih(.2, .34, .1, 3 + s), s * .62, -.02, -.24), list_('#FFC93F', strih(.1, .22, .06, 6), s * .44, -.05, -.24)) for s in (-1, 1)]; nota(-.08, -.5, .62, '#FFF6E2', -.03)
@ik
def ik_nastaveni():
    n = 9; g = []
    for i in range(n): a = i * math.tau / n; g += [(r * math.cos(a + d), r * math.sin(a + d)) for r, d in ((.62, -.23), (.86, -.15), (.86, .15), (.62, .23))]
    list_('#6F7FB4', [g, kruh(.26, 32)], 0, 0); list_('#B7C2DA', [kruh(.5, 48), kruh(.26, 32)], 0, -.04)
@ik
def ik_kniha(): list_('#12A19B', strih(.62, .8, .06, 2), .06, .04); list_('#FFF6E2', strih(.58, .74, .03, 5), .1, 0, 0); list_('#1DB7AC', strih(.62, .8, .06, 8), -.04, -.04, .02); hvezda(-.02, -.1, .16, .34, '#FFE28A', False, .3); [list_('#FFF6E2', [(-.4, z), (.32, z), (.32, z + .06), (-.4, z + .06)], 0, -.08, tl=.004, obl=.002) for z in (-.4, -.56)]

if __name__ == '__main__':
    VSE = {f'a-{k}': (lambda k=k: arch_ui(k), 480, 320, 4.8) for k in ARCHY}; VSE['a-stuha'] = (stuha, 480, 160, 4.8)
    for jm, b in (('list', ARCHY['list']), ('tyrkys', ARCHY['tyrkys']), ('rudy', ARCHY['rudy'])): VSE[f'k-{jm}'] = (lambda b=b: kolo(*b), 256, 256, 2.45)
    for k, f in IK.items(): VSE[f'i-{k}'] = (f, 200, 200, 2.25)
    for jm, (f, w, h, sir) in VSE.items():
        if KDO and jm not in KDO and jm[0] not in KDO: continue
        random.seed(8); RUCNI.clear(); nova(w * 2, h * 2, VZ, True); f(); svetla(); kamera((0, -12, 0), (0, 0, 0), orto=sir); bpy.context.scene.cycles.denoising_prefilter = 'ACCURATE'; uloz(f'{KAM}/{jm}.png'); print('HOTOVO', jm, flush=True)
