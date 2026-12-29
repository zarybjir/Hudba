"""Obrázky k výkladu jako 3D scény.  python vyklad.py <složka> <jméno,jméno,…> [náhled]
Každá scéna uloží obraz 1280×720 a místa pro popisky (v souřadnicích 640×360)."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modely import *
TYRKYS, MERUNKA, SVETR = '#8FCFC9', '#F6C795', '#E5533C'
S = {}
Z = json.load(open(os.environ.get('ZADANI', 'zadani.json')))
PISMENA = lambda m: Z['barvy'][str(m)]
def scena(f): S[f.__name__] = f; return f
def hrac(naklon=17, posun=(1.55, -.35, 1.0)):
    d = Drzeni(posun=(posun[0] + 1.0, posun[1] + .3, posun[2]), naklon=naklon); zl, sl = d.leva({}, podpira=True, rukav_=False, sm=(-.1, -.93, .36), volnost=(.2, .16)); zp, sp = d.prava(rukav_=False, f=(-.88, .2 + (naklon - 17) * .012, -.2))
    trup((0, -1.1, 0), SVETR); hlava((0, 2.05, .1), otoceni=.12, sklon=.06)
    d.loket = Vector((-2.5, zp[1] - .7, 1.05)); paze((-1.22, .1, 0), (-2.42, zp[1] - .62, .75), zp, sp, '#D9452F'); paze((1.22, .1, 0), Vector(zl) + Vector((sl[0] + .12, sl[1] - .3, sl[2] * .55)).normalized() * 1.45, zl, sl, '#D9452F'); return d
@scena
def drzeni():
    d = hrac(); pozadi(TYRKYS, -1.6); osvetli(); pohled((.3, .5, 0), 10.6, persp=16)
    return {'loket': bod(tuple(d.loket)), 'predlokti': bod(d((2.9, -.6, .5))), 'telo': bod(d((3.6, .3, 0))), 'krk': bod(d((1.0, -.15, 0))), 'hlava': bod(d((-.6, -.3, 0)))}
@scena
def krk():
    d = hrac(naklon=24, posun=(1.5, -.55, 1.0)); pozadi(TYRKYS, -1.6); osvetli(); pohled((.3, .5, 0), 10.6, persp=16)
    return {'hlava': bod(d((-.95, 0, 0))), 'rameno': bod((-1.3, .45, .4)), 'zapesti': bod(tuple(d.L[2][0])), 'krk': bod(d((.2, -.2, 0))), 'telo': bod(d((1.75, -.2, 0)))}
@scena
def palec():
    d = Drzeni(naklon=0); z, sm = d.prava(rukav_=False); paze(Vector(z) + Vector(sm) * 3 + Vector((0, .3, 0)), Vector(z) + Vector(sm) * 1.6, z, sm, SVETR); pozadi(TYRKYS, -1.1); osvetli(); pohled((-2.0, .06, 0), 4.7)
    return {'odkud': bod(d(struna(0, 1.95))), 'kam': bod(d(struna(3, 1.95))), 'misto': bod(d((1.95, .6, 0)))}
def detail(chyty, stred=(-.2, -.14), sirka=3.1, **k):
    d = Drzeni(struny=None); d.leva(chyty, **k); pozadi(TYRKYS, -1.1); osvetli(); pohled((*stred, 0), sirka); v = {'prst%d' % p: bod(d(stisk(*c))) for p, c in chyty.items()}
    v.update({'pr%d' % n: bod(d(((prazec(n) + prazec(n - 1)) / 2, -.3, 0))) for n in range(1, 9)}); v.update({'st%d' % i: bod(d(struna(i, -.03))) for i in range(4)}); return v
def chyty(a):
    v = {}
    for t in Z['uke'][a]:
        if t['p'] and (t['prst'] not in v or t['s'] < v[t['prst']][0]): v[t['prst']] = (t['s'], t['p'])
    return v
@scena
def akordObr(a): karta(.18, 1.17, -.86, .58, .95); return detail(chyty(a), smer={1: (.1, -1, -.12)} if a == 'Bb' else None)
def karta(x0, x1, y0, y1, z): return kvadr(x0, x1, y0, y1, z, z + .04, mat('#FFFBF0', zrno=.5, skvrny=.2), .07, .015)
@scena
def triakordy():
    pozadi(TYRKYS, -.3); osvetli(); pohled((0, 0, 0), 6.4); [karta(x - .88, x + .88, -1.5, 1.5, -.18) for x in (-1.9, 0, 1.9)]; return {}
def pul(a): return detail(chyty(a), stred=(-.42, -.2), sirka=3.0)
S['vymena1'] = lambda: pul('C')
S['vymena2'] = lambda: pul('Am')
@scena
def hmat(t): s, p = {'D4': (1, 2), 'G4': (2, 3), 'E5': (3, 7)}[t]; f = 3 if p > 2 else p; return detail({f: (s, p)}, stred=(-.62 if p < 5 else -.95, -.1), sirka=2.9 if p < 5 else 3.6, palec=1.5 if p < 5 else 5.2)
S['prazec'] = lambda: detail({2: (2, 2)}, stred=(-.42, .02), sirka=1.35, volne=.12)
@scena
def struny():
    d = Drzeni(struny=[PISMENA(m) for m in Z['struny']]); pozadi(TYRKYS, -1.1); osvetli(); pohled((-1.75, 0, 0), 4.4); return {'st%d' % i: bod(d(struna(i, .75))) for i in range(4)}
@scena
def koliky():
    d = Drzeni(naklon=0); L = Ruka(False); k = d((-.755, -.5, -.09)); m = np.array(k)
    q, p = L.dosahni({0: m + (-.02, .0, .1), 1: m + (.02, .06, -.1), 2: m + (.03, .3, -.35), 3: m + (.05, .3, -.45), 4: m + (.08, .3, -.5)}, [[0, .1, .2, .2]] + [[0, .7, .9, .4]] * 4, (m + np.array((.55, 1.15, .15)), otoc((-.35, -.93, -.1), (.6, -.2, .75))), volnost=(.5, .6)); L.sit(q, p, KUZE()); nehty(L, q, p); z, sm = L.zapesti(p); rukav(z, sm, SVETR)
    pozadi(TYRKYS, -1.1); osvetli(); pohled((.35, .28, 0), 3.3); return {'kolik': bod(k), 'kolik2': bod(d((-.36, .47, -.09)))}
@scena
def pima():
    d = Drzeni(naklon=0); x = 2.25; c = {0: (x - .16, struna(1, x)[1] - .03, .1), 1: (x + .02, struna(2, x)[1] + .015, .085), 2: (x + .12, struna(3, x)[1] + .015, .085), 3: (x + .34, struna(3, x)[1] + .2, .2), 4: (x + .55, struna(3, x)[1] + .2, .24)}
    z, sm = d.prava(cile=c, f=(-.35, .85, -.4), zap=(2.75, -.72, .75), rukav_=False, q0=[[0, .1, .15, .1]] + [[0, .7, .7, .3]] * 4); paze(Vector(z) + Vector(sm) * 3, Vector(z) + Vector(sm) * 1.5, z, sm, SVETR); pozadi(TYRKYS, -1.1); osvetli(); pohled((-2.15, -.02, .1), 3.3, persp=9, zdvih=-34)
    v = {n: bod(d.spicka(d.R, i)) for i, n in ((0, 'p'), (1, 'i'), (2, 'm'))}; v.update({'st%d' % i: bod(d(struna(i, 1.25))) for i in range(4)}); return v

# ── Kytara ──
def ky(f, m=1):
    def g(*a):
        nastroj(KYTARA, m)
        try: return f(*a)
        finally: nastroj(UKULELE)
    return g
def hracK(naklon=20, posun=(1.62, -.55, 1.15)):
    d = Drzeni(posun=(posun[0] + 1.0, posun[1] + .3, posun[2]), naklon=naklon); zl, sl = d.leva({}, podpira=True, rukav_=False, sm=(-.1, -.93, .36), volnost=(.2, .16)); X = NAS['m'] * 4.95; zp, sp = d.prava(rukav_=False, x=X, cile={0: tuple(struna(1, X) + Vector((0, -.02, .06)))}, zap=(X + .8, -.75, .62), f=(-.88, .2 + (naklon - 17) * .012, -.2))
    trup((0, -1.1, 0), SVETR); hlava((0, 2.05, .1), otoceni=.12, sklon=.06); kal = mat('#2F5FA8', zrno=.9, skvrny=.4)
    trubka([(-.75, -2.75, -.2), (-1.35, -2.75, .7), (-1.75, -2.8, 1.75), (-1.8, -3.1, 2.1), (-1.8, -4.6, 2.0)], .62, kal, [1.1, 1.05, .98, .92, .8]); trubka([(.75, -2.8, -.2), (1.25, -2.95, .7), (1.6, -3.05, 1.7), (1.65, -3.3, 2.0), (1.65, -4.8, 1.9)], .62, kal, [1.1, 1.05, .98, .92, .8])
    d.loket = Vector((-2.75, zp[1] - .35, .9)); paze((-1.22, .1, 0), (-2.7, zp[1] - .25, .7), zp, sp, '#D9452F'); paze((1.22, .1, 0), Vector(zl) + Vector((sl[0] + .12, sl[1] - .3, sl[2] * .55)).normalized() * 1.45, zl, sl, '#D9452F'); return d
def kyDrzeni():
    d = hracK(); pozadi(TYRKYS, -1.6); osvetli(); pohled((.45, .1, 0), 11.6, persp=16); return {'loket': bod(tuple(d.loket)), 'krk': bod(d((1.0, -.2, 0))), 'telo': bod(d((3.6, .3, 0))), 'hlava': bod(d((-.6, -.3, 0))), 'stehno': bod((-1.75, -2.75, 2.2))}
def kyKrk():
    d = hracK(naklon=27, posun=(1.55, -.7, 1.15)); pozadi(TYRKYS, -1.6); osvetli(); pohled((.45, .1, 0), 11.6, persp=16); return {'hlava': bod(d((-1.1, 0, 0))), 'rameno': bod((-1.3, .45, .4)), 'zapesti': bod(tuple(d.L[2][0])), 'krk': bod(d((.2, -.2, 0))), 'telo': bod(d((1.75, -.2, 0)))}
S['kyDrzeni'], S['kyKrk'] = ky(kyDrzeni, .68), ky(kyKrk, .68)
def kyPalec():
    X = 4.95; d = Drzeni(naklon=0); z, sm = d.prava(rukav_=False, x=X, cile={0: tuple(struna(0, X) + Vector((0, -.03, .07)))}, zap=(X + .8, -.95, .62)); paze(Vector(z) + Vector(sm) * 3 + Vector((0, .3, 0)), Vector(z) + Vector(sm) * 1.6, z, sm, SVETR); pozadi(TYRKYS, -1.4); osvetli(); pohled((-X - .1, .06, 0), 5.4); return {'odkud': bod(d(struna(0, X))), 'kam': bod(d(struna(5, X))), 'misto': bod(d((X, .8, 0)))}
S['kyPalec'] = ky(kyPalec)
def detailK(chyty, stred=None, sirka=3.6, prazcu=5, **k):
    d = Drzeni(struny=None); d.leva(chyty, **k); pozadi(TYRKYS, -1.1); osvetli(); x = prazec(2.2); pohled((*(stred or (-x + .42, -.12)), 0), sirka); v = {'prst%d' % p: bod(d(stisk(*c))) for p, c in chyty.items()}
    v.update({'pr%d' % n: bod(d(((prazec(n) + prazec(n - 1)) / 2, -.36, 0))) for n in range(1, 9)}); v.update({'st%d' % i: bod(d(struna(i, -.03))) for i in range(6)}); return v
def chytyK(a):
    v = {}
    for t in Z['kytara'][a]:
        if t['p'] > 0 and (t['prst'] not in v or t['s'] < v[t['prst']][0]): v[t['prst']] = (t['s'], t['p'])
    return v
def akordKy(a): c = chytyK(a); x = 1.13; karta(x - .62, x + .52, -.98, .7, .95); return detailK(c, stred=(-.1, -.14), palec=max(1.2, min(p for s, p in c.values()) + .3))
S['akordKy'] = ky(akordKy)
def hmatKy(t): s, p, f = {'C4': (4, 1, 1), 'D4': (4, 3, 3), 'G4': (5, 3, 3), 'C3': (1, 3, 3), 'A4': (5, 5, 3)}[t]; x = prazec(p); return detailK({f: (s, p)}, stred=(-x * .75 - .1, -.08), sirka=3.3 if p < 5 else 3.9, palec=1.4 if p < 5 else 3.8)
S['hmatKy'] = ky(hmatKy)
S['kyPrazec'] = ky(lambda: detailK({2: (3, 2)}, stred=(-prazec(2) - .02, .02), sirka=1.75, volne=.12))
S['kyVymena1'], S['kyVymena2'] = (ky(lambda a=a: detailK(chytyK(a), stred=(-.55, -.2), sirka=3.5)) for a in ('Em', 'Am'))
def kyStruny():
    d = Drzeni(struny=[PISMENA(m) for m in Z['strunyK']]); pozadi(TYRKYS, -1.4); osvetli(); pohled((-4.2, 0, 0), 5.6); return {'st%d' % i: bod(d(struna(i, 2.55))) for i in range(6)}
S['kyStruny'] = ky(kyStruny)
def kyKoliky():
    d = Drzeni(naklon=0); L = Ruka(False); k = d((-1.375, -.6, -.12)); m = np.array(k)
    q, p = L.dosahni({0: m + (-.02, .0, .11), 1: m + (.02, .06, -.11), 2: m + (.03, .3, -.36), 3: m + (.05, .3, -.46), 4: m + (.08, .3, -.5)}, [[0, .1, .2, .2]] + [[0, .7, .9, .4]] * 4, (m + np.array((.55, 1.15, .15)), otoc((-.35, -.93, -.1), (.6, -.2, .75))), volnost=(.5, .6)); L.sit(q, p, KUZE()); nehty(L, q, p); z, sm = L.zapesti(p); rukav(z, sm, SVETR)
    pozadi(TYRKYS, -1.1); osvetli(); pohled((.75, .3, 0), 4.0); return {'kolik': bod(k), 'kolik2': bod(d((-.5, .57, -.1)))}
S['kyKoliky'] = ky(kyKoliky)
def kyPima():
    d = Drzeni(naklon=0); x = 4.95; y = lambda i, q=x: struna(i, q)[1]; c = {0: (x - .2, y(1) - .03, .13), 1: (x + .0, y(3) + .015, .115), 2: (x + .1, y(4) + .015, .115), 3: (x + .2, y(5) + .015, .115), 4: (x + .46, y(5) + .16, .26)}
    z, sm = d.prava(cile=c, f=(-.35, .85, -.4), zap=(x + .55, -.78, .8), rukav_=False, q0=[[0, .1, .15, .1]] + [[0, .7, .7, .3]] * 4); paze(Vector(z) + Vector(sm) * 3, Vector(z) + Vector(sm) * 1.5, z, sm, SVETR); pozadi(TYRKYS, -1.4); osvetli(); pohled((-x + .1, -.02, .1), 3.7, persp=9, zdvih=-34)
    v = {n: bod(d.spicka(d.R, i)) for i, n in ((0, 'p'), (1, 'i'), (2, 'm'), (3, 'a'))}; v.update({'st%d' % i: bod(d(struna(i, x - 1.25))) for i in range(6)}); return v
S['kyPima'] = ky(kyPima)
def kyTab():
    pozadi(TYRKYS, -.7); osvetli(); pohled((0, 0, 0), 5.0, persp=14, zdvih=-22); v = {}; deska(obdelnik(-3.2, 3.2, -1.12, 1.12, .06), -.4, -.12, drevo('#4A2A1C', '#28140C', 5, .3), .04); Y = lambda i: .875 - i * .35
    for i in range(6): valec((-3.2, Y(i), -.04), (3.2, Y(i), -.04), (.04, .035, .031, .027, .023, .02)[i], hmota(PISMENA(Z['strunyK'][i]), .35, .3)); v['st%d' % i] = bod((-2.0, Y(i), 0))
    kvadr(-1.55, -1.47, -1.14, 1.14, -.1, .07, hmota('#FFF6DA', .4, svit=.6), .02)
    for j, (x, i, m, n) in enumerate(((-1.51, 4, 60, 1), (-.45, 5, 64, 0), (.55, 5, 67, 3), (1.6, 3, 55, 0))): kvadr(x - .25, x + .25, Y(i) - .16, Y(i) + .16, 0, .16, hmota(PISMENA(m), .32, .5), .07, .04); v['t%d' % j] = [*bod((x, Y(i), .17)), n]
    return v
S['kyTab'] = kyTab
S['kyTriakordy'] = S['triakordy']

# ── Klavír ──
C3, SV = 48, dict(sila=2.9, odkud=(-.75, .25, 1.2), mekko=.12)
def klav(od, do, sirka, stred=None, zdvih=-36, barvy={}, stisk=(), hrac=False):
    klaviatura(od, do, barvy, stisk); pozadi(MERUNKA, -.9); osvetli(**SV); w = (bile(do) - bile(od) + 1) * BILA; c = stred or (w / 2, .62, 0); pohled(c, sirka, persp=12, zdvih=zdvih); return lambda m, y=.18: bod(klavesa_bod(m, od, y))
def popis(f, noty, **k): return {str(m): f(m, **k) for m in noty}
def prstova(v): return {'p%d' % i: bod(p) for i, p in v.items()}
@scena
def cerne():
    b = {m: '#E5432D' if m % 12 in (1, 3) else '#3E79DB' for m in range(60, 84) if cerna(m)}; f = klav(60, 83, 4.1, barvy=b); return {'x': 0, 'd1': bod(klavesa_bod(61, 60) + Vector((.13, .5, 0))), 't1': bod(klavesa_bod(68, 60) + Vector((0, .5, 0))), 'd2': bod(klavesa_bod(73, 60) + Vector((.13, .5, 0))), 't2': bod(klavesa_bod(80, 60) + Vector((0, .5, 0)))}
@scena
def najdiC():
    f = klav(60, 76, 3.2, barvy={**{m: '#7E8AB4' for m in (61, 63, 73, 75)}, 60: '#E5432D', 72: '#E5432D'}); return popis(f, (60, 72))
@scena
def vyskaK(): klav(36, 83, 7.6, zdvih=-30); w = 28 * BILA; return {'l': bod((.2, .3, 0)), 'p': bod((w - .2, .3, 0))}
@scena
def padani():
    f = klav(60, 71, 4.2, stred=(.82, 1.5, .5), zdvih=-42, barvy={64: '#F4C326'}, stisk=(64,)); v = popis(f, (60, 64, 67, 69))
    for m, z, d in ((60, 1.15, .5), (64, .12, .5), (67, .75, .75), (69, 1.5, .4)):
        b = klavesa_bod(m, 60, .42); kvadr(b.x - .1, b.x + .1, b.y + z * .55, b.y + z * .55 + d, z * .8 + .04, z * .8 + .16, hmota(PISMENA(m), .35, .4), .05, .03); v['b%d' % m] = bod((b.x, b.y + z * .55 + d / 2, z * .8 + .16))
    return v
def ruce(od, do, sirka, prava={}, leva={}, zdvih=-17, stred=None, **k):
    hra = {**{m: 1 for m in prava.values()}, **{m: 1 for m in leva.values()}}; f = klav(od, do, sirka, stred, zdvih, {m: PISMENA(m) for m in hra}, tuple(hra)); v = popis(f, hra)
    if prava: v.update({'P%d' % i: bod(p) for i, p in ruka_na_klavesach(od, prava, **k).items()})
    if leva: v.update({'L%d' % i: bod(p) for i, p in ruka_na_klavesach(od, leva, True, **k).items()})
    return v
@scena
def petprstu(): return ruce(57, 71, 2.9, {1: 60, 2: 62, 3: 64, 4: 65, 5: 67}, stred=(1.18, .5, 0))
@scena
def levaruka(): return ruce(45, 59, 2.9, leva={5: 48, 4: 50, 3: 52, 2: 53, 1: 55}, stred=(1.18, .5, 0))
@scena
def oberuce(): return ruce(45, 71, 4.6, {1: 60, 2: 62, 3: 64, 4: 65, 5: 67}, {5: 48, 4: 50, 3: 52, 2: 53, 1: 55}, stred=(1.95, .4, 0))
@scena
def akordK(a):
    A = Z['klavir'][a]; od = 57 if a != 'G7' else 57; return ruce(od, 74, 3.3, dict(zip(A['prsty'], A['tony'])), stred=(1.45, .5, 0))
@scena
def rozlozeny(): return ruce(57, 71, 2.9, {1: 60, 3: 64, 5: 67}, stred=(1.18, .5, 0))
@scena
def palecpod():
    f = klav(57, 72, 2.7, (1.05, .5, 0), -17, {65: PISMENA(65), 64: PISMENA(64)}, (64,)); v = ruka_na_klavesach(57, {1: 65, 3: 64, 2: 62}, vyska=.55, stisk=True); return {**popis(f, (60, 62, 64, 65, 67)), **prstova(v)}
def posuvka(bila_, cerna_):
    f = klav(60, 71, 2.5, ({65: .95, 71: 1.35}[bila_], .72, 0), -40, {bila_: PISMENA(bila_), cerna_: PISMENA(cerna_)}); return {'b': f(bila_), 'c': bod(klavesa_bod(cerna_, 60))}
@scena
def krizek(): return posuvka(65, 66)
@scena
def becko(): return posuvka(71, 70)
@scena
def legato(): return ruce(57, 71, 2.9, {1: 60, 2: 62, 3: 64}, stred=(1.18, .5, 0))
@scena
def staccato():
    f = klav(57, 71, 2.9, (1.18, .5, 0), -17, {m: PISMENA(m) for m in (60, 62, 64)}); v = ruka_na_klavesach(57, {1: 60, 2: 62, 3: 64}, stisk=False, zved=.42); return {**popis(f, (60, 62, 64)), **prstova(v)}
@scena
def ruka():
    klaviatura(55, 69); v = ruka_na_klavesach(55, {1: 60, 2: 62, 3: 64, 4: 65, 5: 67}, vyska=.5); x = klavesa_x(63, 55); m = hmota('#4F86E0', .2, .8); koule((x - .06, .12, .2), .26, m); pozadi(MERUNKA, -.9); osvetli(3, (-.5, .3, 1.1)); pohled((x - .1, .12, .12), 2.5, persp=9, zdvih=0, bok=-72, nahoru=(0, 0, 1)); return {'micek': bod((x - .06, .12, .2)), 'zapesti': bod((x, -.62, .5)), **prstova(v)}
@scena
def sezeni():
    pozadi(MERUNKA, -2.2); cer = hmota('#23283F', .25, .7); P = lambda x0, x1, y0, y1, z0, z1, m=cer, r=.06: kvadr(x0, x1, y0, y1, z0, z1, m, r)
    P(2.5, 4.2, -2.6, 2.3, -1.6, 1.6, drevo('#8A5230', '#5A2F18', 5, .4, 1), .08); P(1.35, 2.6, -.75, -.42, -1.5, 1.5, drevo('#8A5230', '#5A2F18', 5, .4)); [P(1.45, 1.65, -2.6, -.7, z, z + .2, drevo('#8A5230', '#5A2F18', 5, .4, 1)) for z in (-1.4, 1.15)]
    P(1.42, 2.45, -.42, -.3, -1.35, 1.35, hmota('#FBF8F1', .3, .6), .02); P(2.35, 2.42, .3, 1.5, -.7, .7, hmota('#FFFDF6', .8), .02); P(2.2, 2.5, .22, .3, -.8, .8, cer, .02)
    P(-1.75, .05, -1.95, -1.6, -.75, .75, hmota('#2B8C88', .7), .12); [P(x, x + .16, -2.6, -1.9, z, z + .16, drevo('#8A5230', '#5A2F18', 5, .4, 1), .02) for x in (-1.55, -.3) for z in (-.65, .5)]
    kal = mat('#2F5FA8', zrno=.9, skvrny=.4); o = trup((-.95, -.45, 0), SVETR, (.78, 1.3, .82)); hlava((-.8, 1.72, 0), otoceni=1.25, m=.82, sklon=.02)
    for z in (-.42, .42): trubka([(-.9, -1.42, z), (.2, -1.38, z), (.78, -1.38, z), (.86, -1.6, z), (.84, -2.35, z)], .33, kal, [1.15, 1.05, .98, .9, .78]); koule((1.02, -2.42, z), .3, hmota('#FFFFFF', .5, .2), (1.45, .62, .85))
    for leva, z in ((True, -.5), (False, .5)):
        R = Ruka(leva); t = [(1.62 + (.0, .14, .18, .14, .02)[i], -.27, z + (i - 2) * .16 * (1 if not leva else -1)) for i in range(5)]; q, p = R.dosahni(dict(enumerate(t)), [[0, .15, .2, .15]] + [[0, .55, .65, .35]] * 4, ((.55, .12, z), otoc((1, -.02, 0), (0, 1, 0))), volnost=(.25, .2)); R.sit(q, p, KUZE()); w, sm = R.zapesti(p); paze((-.85, .5, z * 1.7), (-.4, -.12, z * 2.1), w, sm, '#D9452F', .3)
    osvetli(3, (-.35, .8, 1.3)); pohled((1.0, -.12, 0), 9.6, persp=18, zdvih=6, bok=8); return {'zada0': bod((-1.95, -1.4, .4)), 'zada1': bod((-1.95, 1.0, .4)), 'loket': bod((-.4, -.25, 1.2)), 'nohy': bod((1.0, -2.6, .6)), 'klavesy': bod((1.9, -.3, .5))}
# ── Ruce s čísly prstů ──
def obe(leva, x, m=1.0, y=-.85):
    R = Ruka(leva); q = np.array([[-.12, 0, 0, 0], [-.12 if leva else .12, .02, .05, .03], [0, .02, .05, .03], [.1 if leva else -.1, .02, .05, .03], [.2 if leva else -.2, .02, .05, .03]]).reshape(-1); p = (np.array((x, y, .4)), otoc((0, 1, 0), (0, 0, 1))); R.sit(q, p, KUZE(), 3); nehty(R, q, p); w, sm = R.zapesti(p); rukav(w, sm, SVETR, 2.0, .4); T = R.klouby(q); v = {}
    for i in range(5):
        for n, k in (('s', 3), ('k', 0 if i else 1)): A, t = T[R.dily[PRSTY[i]][k]]; v[f'{n}{i + 1}'] = bod(p[1] @ (A @ R.K[R.dily[PRSTY[i]][k]][0] + t) + p[0])
    return v
@scena
def prstyL(): pozadi(TYRKYS, -.35); osvetli(); pohled((0, .12, 0), 3.9); return obe(True, -.12)
@scena
def prstyP(): pozadi(MERUNKA, -.35); osvetli(); pohled((0, .12, 0), 4.1); return {**{'L' + k: v for k, v in obe(True, -.92).items()}, **{'P' + k: v for k, v in obe(False, .92).items()}}
def dlan(leva): bpy.context.scene.render.film_transparent = True; bpy.context.scene.render.image_settings.color_mode = 'RGBA'; osvetli(); pohled((0, .22, 0), 4.6); return obe(leva, 0)
@scena
def dlanL(): return dlan(True)
@scena
def dlanP(): return dlan(False)
# ── Noty a pojmy ──
def scenka(barva, sirka=6.4, z=-.35, zdvih=8, bok=0, stred=(0, 0, 0)): pozadi(barva, z); osvetli(); pohled(stred, sirka, persp=16, zdvih=zdvih, bok=bok)
MODRA, FIALOVA, ZLUTA = '#A9CDEB', '#C9B6E8', '#FBDD8C'
def disk(x, y, b, r=.46, h=.22): m = hmota(b, .3, .5); o = deska([(r * math.cos(i / 72 * math.tau), r * math.sin(i / 72 * math.tau)) for i in range(72)], -.2, -.2 + h, m, .07); o.location.x += x; o.location.y += y; return o
def srdce(x, y, m, b):
    """Koule podél obrysu srdce, spojené v jednu hladkou hmotu."""
    K = []
    for i in range(60): u = i / 60 * math.tau; K += [(.8 * k * 16 * math.sin(u) ** 3 / 17, .8 * k * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u)) / 17 + .02, .2 * (.6 + .4 * min(1, (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u) + 17) / 11)) + .16 * (1 - k)) for k in (1, .7, .35)]
    O = [koule((a, c, 0), r, hmota(b, .22, .8), (1, 1, 1.3)) for a, c, r in K]; [setattr(o, 'select_set', None) if False else o.select_set(True) for o in O]; bpy.context.view_layer.objects.active = O[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .035; q.use_smooth_shade = True; q = o.modifiers.new('h', 'SMOOTH'); q.iterations = 14; q.factor = .5; o.scale = (m, m, m); o.location = (x, y, 0); return o
@scena
def doba(): scenka(MODRA, 6.4); srdce(-2.05, .05, .82, '#E5432D'); [disk(-.55 + i * .98, 0, '#E5432D' if not i else '#14A3A6', .43) for i in range(4)]; return {'d%d' % (i + 1): bod((-.55 + i * .98, 0, .05)) for i in range(4)}
@scena
def pomlka():
    scenka(MODRA, 6.0); [disk(-1.95 + i * 1.3, .1, '#E5432D' if not i else '#14A3A6', .52) for i in range(4) if i != 2]; bpy.ops.mesh.primitive_torus_add(major_radius=.46, minor_radius=.06, major_segments=64, minor_segments=20, location=(.65, .1, -.2)); o = bpy.context.object; o.data.materials.append(hmota('#F7F3E8', .5)); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; return {'d%d' % (i + 1): bod((-1.95 + i * 1.3, .1, .05)) for i in range(4)}
@scena
def delky():
    scenka(FIALOVA, 6.4); v = {}
    for i, (d, x, b) in enumerate(((1, -2.15, '#E5432D'), (2, -.75, '#F28A1E'), (4, 1.45, '#58B043'))): nota3((x - .05, .05, .1), d, '#23283F', 1.05); w = d * .27; [kvadr(x - w + j * .54 + .02, x - w + (j + 1) * .54 - .02, -.85, -.55, -.35, -.12, hmota(b, .35, .4), .06, .04) for j in range(d)]; v['n%d' % d] = bod((x, -.7, -.1))
    return v
@scena
def osminky():
    scenka(FIALOVA, 5.6); m = hmota('#23283F', .3, .5); nota3((-1.75, -.25, .1), 1, '#23283F', 1.25); [nota3((x, -.25, .1), 1, '#23283F', 1.25) for x in (.55, 1.6)]; kvadr(.77, 1.89, .98, 1.18, .05, .17, m, .02, .02); [kvadr(-.75, -.2, y, y + .1, -.3, -.15, hmota('#F7F3E8', .5), .04, .03) for y in (-.02, .18)]; return {'a': bod((-1.75, -.25, .15)), 'b': bod((.55, -.25, .15)), 'c': bod((1.6, -.25, .15))}
@scena
def vyska():
    scenka(MODRA, 6.0, zdvih=0); v = {}; kvadr(-2.35, 2.35, 1.15, 1.4, -.3, .1, drevo('#A8622F', '#6E3A18', 6, .4), .08); kvadr(-2.35, 2.35, -1.4, -1.15, -.3, .1, drevo('#A8622F', '#6E3A18', 6, .4), .08)
    for i, m in enumerate((60, 64, 67, 69)): x = -1.65 + i * 1.1; valec((x, -1.2, -.06), (x, 1.2, -.06), (.13, .09, .055, .03)[i], hmota('#F3E3BE', .3, .4)); y = -.75 + i * .5; koule((x, y, .06), .33, hmota(PISMENA(m), .28, .6)); v['n%d' % i] = bod((x, y, .35))
    return v
def oblicej(x, b, usmev):
    koule((x, 0, 0), 1.02, hmota(b, .3, .5), (1, 1, .8)); t = hmota('#1B1A24', .15, .8)
    for s in (-1, 1): koule((x + s * .34, .2, .74), .125, t, (.9, 1.2, .5)); koule((x + s * .34 + .04, .27, .8), .035, hmota('#FFFFFF', .2, svit=1)); o = koule((x + s * .62, -.12, .6), .17, hmota('#F08A72' if usmev else '#6F86D8', .6), (1, .7, .25)); o.rotation_euler = (0, s * .6, 0); trubka([(x + s * .2, .5 + (.0 if usmev else .06), .72), (x + s * .35, .57 if usmev else .54, .68), (x + s * .5, .5 if usmev else .42, .62)], .035, t)
    k = 1 if usmev else -1; trubka([(x + a, -.36 - (.02 if usmev else .1) + k * c, .78 - abs(a) * .12) for a, c in ((-.38, .1), (-.2, -.12), (.2, -.12), (.38, .1))], .05, t)
    if not usmev: koule((x + .52, -.12, .72), .09, hmota('#DDF0FF', .1, 1), (.8, 1.25, .5))
@scena
def durmoll(): scenka(ZLUTA, 5.6); pul = objekt(bpy.data.meshes.new('p'), mat('#9FB6EA', zrno=.6, skvrny=.35)); pul.data.from_pydata([(0, -9, -.33), (9, -9, -.33), (9, 9, -.33), (0, 9, -.33)], [], [(0, 1, 2, 3)]); oblicej(-1.35, '#FFC93C', True); oblicej(1.35, '#7E9BEC', False); return {'dur': bod((-1.35, -1.28, 0)), 'moll': bod((1.35, -1.28, 0))}
@scena
def zpev(): scenka(ZLUTA, 6.4, z=-1.4, stred=(.3, .1, 0)); trup((-1.1, -2.35, -.1), SVETR, (1.2, 1.4, .8)); hlava((-1.1, .25, 0), otoceni=.45, pusa='zpev'); nota3((.75, .0, .2), 1, '#E5432D', .95); nota3((1.65, .55, .1), .5, '#3E79DB', .85, True); nota3((2.5, -.15, .2), 1, '#58B043', .95); return {}
@scena
def ucho():
    scenka(ZLUTA, 6.0, z=-1.4, stred=(-.1, .15, 0)); trup((.5, -2.35, -.1), SVETR, (1.2, 1.4, .8)); hlava((.5, .25, 0), otoceni=-.3, sklon=0)
    for i in range(3): r = .5 + i * .33; trubka([(-.95 - r * math.cos(u), .2 + r * math.sin(u), .1) for u in (-.75, -.4, 0, .4, .75)], .06, hmota(('#E5432D', '#F28A1E', '#F4C326')[i], .4, .3))
    nota3((-2.35, .35, .2), 1, '#3E79DB', .9); R = Ruka(False); q = np.array([[0, .1, .1, .1]] + [[0, .35, .35, .2]] * 4).reshape(-1); return {}
@scena
def houpani():
    scenka('#BFE6F2', 6.4, z=-1.2, zdvih=6); v = {}
    for k, (y, b, z) in enumerate(((-.35, '#5CB8D6', -.5), (-.75, '#2F93BD', .0), (-1.25, '#1F6F9E', .45))): t = [(x / 20, y + .24 * math.cos((x / 20 + (0, .35, -.3)[k] + 1.42) * math.tau / 2.84)) for x in range(-90, 91)]; deska(t + [(4.5, -4), (-4.5, -4)], z - .15, z + .15, mat(b, zrno=.8, skvrny=.4), .05)
    c = Skupina(); P = c.pridej; h = hladce([(-1.0, .1), (-.75, -.35), (-.2, -.48), (.5, -.46), (.95, -.1), (1.12, .16), (.4, .06), (-.4, .05)], 6); P(deska(h, -.22, .22, hmota('#E5432D', .35, .5), .1)); P(valec((0, 0, 0), (0, 1.75, 0), .045, drevo('#A8622F', '#6E3A18', 6))); P(deska(hladce([(.1, .25), (.95, .3), (.62, .85), (.1, 1.7)], 8), -.04, .04, mat('#FFFBF0'), .02)); P(deska(hladce([(-.1, .3), (-.6, .33), (-.4, .75), (-.1, 1.35)], 8), -.04, .04, mat('#F4C326'), .02)); c.umisti(Matrix.Translation((0, .12, -.25)) @ Matrix.Rotation(.08, 4, 'Z'))
    for i in range(6): x = -2.05 + i * .82; y = -.72 + .24 * math.cos((x - .3 + 1.42) * math.tau / 2.84) - .32; koule((x, y, .72), .3 if i % 3 == 0 else .23, hmota('#E5432D' if i % 3 == 0 else '#FFF6E0', .3, .5)); v['d%d' % (i + 1)] = bod((x, y, 1.0))
    return v
@scena
def dynamika():
    scenka(FIALOVA, 6.4); v = {}
    for i in range(7): h = .3 + i * .28; b = ('#3E79DB', '#14A3A6', '#58B043', '#A8C63A', '#F4C326', '#F28A1E', '#E5432D')[i]; x = -1.95 + i * .65; kvadr(x - .24, x + .24, -h / 2, h / 2, -.3, .15, hmota(b, .3, .5), min(.2, h / 2 - .03), .07)
    return {'p': bod((-1.95, .55, 0)), 'f': bod((1.95, 1.35, 0))}
@scena
def schody():
    scenka(MODRA, 6.6, zdvih=14, bok=-16, stred=(0, -.08, 0)); v = {}
    for i, m in enumerate((60, 62, 64, 65, 67, 69, 71, 72)): x = -2.45 + i * .7; y = -1.05 + i * .29; kvadr(x - .345, x + .345, -1.6, y, -.6, .55, hmota(PISMENA(m), .35, .4), .03, .03); v[str(m)] = bod((x, y - .27, .56))
    return v
def sipky(rada, sirka):
    scenka(TYRKYS, sirka, zdvih=6); v = {}
    for i, (x, dolu, t) in enumerate(rada):
        if dolu is not None: sipka3((x, .75, 0) if dolu else (x, -.65, 0), (x, -.75, 0) if dolu else (x, .85, 0), '#E5432D' if dolu else '#3E79DB', .13)
        v['s%d' % i] = bod((x, -1.12, 0))
    return v
@scena
def dolunahoru(): return sipky([(-1.65 + i * 1.1, i % 2 == 0, '') for i in range(4)], 5.6)
@scena
def ostrovni(): return sipky([(-2.2 + p * .88, d, '') for p, d in ((0, True), (1, True), (1.5, False), (2, None), (2.5, False), (3, True), (3.5, False), (4, None), (4.5, None), (5, None))][:7], 5.6) if False else sipky([(-2.1 + p * .7 * 1.0, d, '') for p, d in ((0, True), (1.5, True), (2.4, False), (3.3, None), (4.2, False), (5.1, True), (6.0, False))], 5.8)
@scena
def tab():
    pozadi(TYRKYS, -.7); osvetli(); pohled((0, 0, 0), 5.0, persp=14, zdvih=-22); v = {}; deska(obdelnik(-3.2, 3.2, -.95, .95, .06), -.4, -.12, drevo('#5B3522', '#321A10', 5, .3), .04)
    for i in range(4): y = .63 - i * .42; valec((-3.2, y, -.04), (3.2, y, -.04), (.026, .034, .03, .022)[i], hmota(PISMENA(Z['struny'][i]), .35, .3)); v['st%d' % i] = bod((-2.0, y, 0))
    kvadr(-1.55, -1.47, -.98, .98, -.1, .07, hmota('#FFF6DA', .4, svit=.6), .02)
    for x, i, m, n in ((-1.51, 1, 62, 2), (-.45, 2, 64, 0), (.55, 2, 67, 3), (1.6, 3, 69, 0)): y = .63 - i * .42; kvadr(x - .27, x + .27, y - .19, y + .19, 0, .16, hmota(PISMENA(m), .32, .5), .08, .04); v['t%d' % (['-1.51', '-0.45', '0.55', '1.6'].index(str(x)))] = [*bod((x, y, .17)), n]
    return v
@scena
def pedal():
    pohled((0, -.25, 0), 5.2, persp=12, zdvih=22); pozadi('#C98F5E', -1.3); osvetli(3, (-.5, .7, 1.2)); cer = hmota('#23283F', .22, .8); kvadr(-3.4, 3.4, .55, 3.4, -1.2, .1, cer, .05, .04); zl = hmota('#F2C14E', .22, kov=1.0); v = {}
    for i, x in enumerate((-1.25, 0, 1.25)): o = kvadr(x - .2, x + .2, -.75, .75, -.12, .02, zl, .19, .05); o.rotation_euler = (math.radians(-10 if i < 2 else -2), 0, 0); v['p%d' % i] = bod((x, -.95, .1))
    m = hmota('#FFFFFF', .5, .2); b = koule((1.25, -1.15, .32), 1, hmota('#2F6FC4', .55, .2), (.36, .95, .3)); koule((1.25, -.35, .3), 1, m, (.33, .34, .25)); trubka([(1.25, -1.6, .45), (1.27, -1.9, .9), (1.3, -2.4, 1.6)], .3, mat('#2F5FA8', zrno=.9)); [trubka([(1.02, -.75 - k * .24, .57), (1.25, -.75 - k * .24, .67), (1.48, -.75 - k * .24, .57)], .035, m) for k in range(3)]
    return v
@scena
def list_():
    pozadi(TYRKYS, -.3); osvetli(); kvadr(-2.75, 2.75, -1.32, 1.32, -.28, -.2, mat('#FFFBF0', zrno=.6, skvrny=.25), .06, .02); pohled((0, 0, 0), 6.4); return {}
S['list'] = S.pop('list_')
VSE = [f'{a}' for a in S if a not in ('akordObr', 'akordK', 'hmat', 'akordKy', 'hmatKy')] + ['akordObr:' + a for a in ('Am', 'Bb', 'C', 'C7', 'D', 'Dm', 'E7', 'F', 'G7')] + ['akordK:' + a for a in ('Am', 'C', 'F', 'G7')] + ['hmat:' + a for a in ('D4', 'E5', 'G4')] + ['akordKy:' + a for a in ('Em', 'Am', 'D', 'A7', 'G', 'C', 'D7', 'E', 'E7', 'F')] + ['hmatKy:' + a for a in ('C4', 'D4', 'G4', 'C3', 'A4')]
if __name__ == '__main__':
    kam = sys.argv[1]; nahled = len(sys.argv) > 3
    CO = sys.argv[2].split(',') if '/' not in sys.argv[2] else VSE[int(sys.argv[2].split('/')[0])::int(sys.argv[2].split('/')[1])]
    for j in CO:
        if not nahled and os.path.exists(f"{kam}/{j.replace(':', '-')}.png"): continue
        nova(640 if nahled else 1280, 360 if nahled else 720, 16 if nahled else 26); a = S[j.split(':')[0]](*j.split(':')[1:]); n = j.replace(':', '-'); json.dump(a or {}, open(f'{kam}/{n}.json', 'w')); uloz(f'{kam}/{n}.png'); print('HOTOVO', j, flush=True)
