"""Krajiny jako rozkládací papírová kniha.  python krajiny.py <jméno|vse> <složka> [šířka] [vzorky]"""
import sys, os, math, random, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papir import *
import bpy
R = random.uniform; V = random.choice
def ob(p, n=7): return hladce(p, n)
def pulka(p, x, y, z, v, barvy, n=6, kr=None, tl=.008):
    """Rozkládací těleso: n půlek obrysu kolem svislé osy."""
    kr = R(0, 1) if kr is None else kr
    for i in range(n): arch(p, barvy[i % len(barvy)], x, y, z, v, tl=tl, svisle=kr + i * math.tau / n, obl=.004)
def smrk(x, y, z, v, b, b2, snih=None):
    p = [(0, 0), (.05, 0), (.05, .16)]
    for k in range(5): w, q = .47 - .082 * k, .14 + k * .165; p += [(w, q), (w * .86, q + .035), (w * .42, q + .19)]
    pulka(p + [(0, 1.08)], x, y, z, v, [b, b2])
    if snih:
        for i in range(6): 
            for k in range(1, 5): w, q = .47 - .082 * k, .14 + k * .165; arch([(w * .3, q + .1), (w * .95, q + .02), (w * .42, q + .19), (.02, q + .24)], snih, x, y, z, v * 1.01, tl=.011, svisle=.4 + i * math.tau / 6, obl=.004)
def listnac(x, y, z, v, b, b2, km='#7A4A2B', vys=.55):
    pulka([(0, 0), (.09, 0), (.05, .2), (.05, vys + .2), (0, vys + .2)], x, y, z, v, [km], 5)
    p = [(0, vys)] + [(a, vys + c) for a, c in ob([(.02, 0), (.3, .02), (.46, .2), (.42, .42), (.44, .6), (.26, .8), (.02, .92)], 5)[:-6]] + [(0, vys + .92)]
    q = []
    for i, (a, c) in enumerate(p): q.append((a, c)); 
    for i in range(1, len(p) - 2, 2): a, c = p[i]; q[i] = (a * 1.09, c)
    pulka(q, x, y, z, v, [b, b2], 9)
def briza(x, y, z, v, b=('#A8D85A', '#7CC04C')):
    arch([(-.07, 0), (.07, 0), (.045, 2.7), (-.045, 2.7)], '#FBF8EE', x, y, z, v, tl=.03)
    for i in range(13): h = .15 + i * .19 + R(-.05, .05); s = V((-1, 1)); arch([(s * .06, h), (s * -.015, h + .025), (s * .06, h + .06)], '#2B3148', x, y - .04, z, v, tl=.005)
    for i in range(20): a = R(0, math.tau); r = R(.15, .8); arch(ob([(0, 0), (.13, .16), (0, .4), (-.13, .16)], 4), V(b), x + math.cos(a) * r * .75 * v, y - R(-.25, .35), z + (2.45 + math.sin(a) * r * .8) * v, v * R(.8, 1.4), tl=.006, otoc=R(0, 6.28), svisle=R(-.5, .5))
def houba(x, y, z, v, b, svit=0):
    arch(ob([(-.17, 0), (.17, 0), (.12, .3), (.13, .62), (-.13, .62), (-.12, .3)]), '#FFF3DC', x, y, z, v)
    for k, (m, d) in enumerate([(1, 0), (.93, .05), (.8, .1)]): arch([(p[0] * m, p[1] * m + .02 * k) for p in ob([(-.55, .56), (-.3, .52), (0, .5), (.3, .52), (.55, .56), (.5, .84), (.28, 1.06), (0, 1.12), (-.28, 1.06), (-.5, .84)])], smes(hexa(b), (1, .9, .7), .07 * k), x, y - .05 - d, z + (1 - m) * .5 * v, v)
    for a, c, r in [(-.27, .78, .085), (.03, .92, .1), (.28, .74, .075), (-.05, .67, .055), (.12, .7, .035)]: arch(kruh(r, 28), '#FFF9EC', x + a * v, y - .2, z + c * v, v)
    if svit: arch(ob([(-.055, .0), (.055, .0), (.055, .2), (0, .27), (-.055, .2)]), '#8A4B25', x, y - .06, z, v); okno(x, y - .07, z + .4 * v, .05 * v)
def okno(x, y, z, r, b='#FFD671'): arch(kruh(r, 24), b, x, y, z, 1, svit=5); svetlo('POINT', (x, y - .3, z), 4, '#FFB347', shadow_soft_size=.06)
def kopec(y, z, a, b, f, trs=0, vl=1, sklon=0):
    fn = lambda x: z + sklon * x + a * math.sin(x * .55 * vl + f) + a * .4 * math.sin(x * 1.3 * vl + f * 2); t = [(-13, -5)]; x = -13
    while x < 13:
        t.append((x, fn(x)))
        if trs and random.random() < trs: h = R(.05, .16); t += [(x + .03, fn(x) + h), (x + .06, fn(x)), (x + .09, fn(x) + h * .7), (x + .12, fn(x))]
        x += .16
    arch(t + [(13, -5)], b, 0, y); return fn
def vlna(y, z, b, f=0, w=.62, h=.17, pena='#F4FFFD'):
    def t(dz, dh=0):
        p = [(-13, -5), (-13, z + dz)]; x = -13 + f
        while x < 13: p += [(x + w * u, z + dz + (h + dh) * math.sin(u * math.pi) ** .8 + .06 * math.sin(x + f)) for u in (0, .12, .25, .4, .5, .6, .75, .88)]; x += w
        return p + [(13, z + dz), (13, -5)]
    arch(t(.035), pena, 0, y + .06); arch(t(0), b, 0, y)
def nebe(b, y=9.5): arch([(-20, -8), (20, -8), (20, 14), (-20, 14)], b, 0, y)
def slunce(x, z, r, prst, jadro, sila=420, y=9.2, svit=2.2):
    for i, b in enumerate(prst): arch(kruh(r * (1 + .62 * (len(prst) - i)), 100), b, x, y - i * .22, z)
    arch(kruh(r, 90), jadro, x, y - len(prst) * .22 - .3, z, svit=svit); svetlo('POINT', (x, y - len(prst) * .22 - 1.1, z), sila, jadro, shadow_soft_size=.7)
def paprsky(x, z, b, y=8.9, n=18, r=11): 
    for i in range(n): a = i * math.tau / n; arch([(math.cos(a) * 1.5, math.sin(a) * 1.5), (math.cos(a - .07) * r, math.sin(a - .07) * r), (math.cos(a + .07) * r, math.sin(a + .07) * r)], b, x, y, z, tl=.01)
def mrak(x, y, z, m, b=('#DDECF6', '#EFF7FB', '#FFFFFF')):
    for k in range(3): arch(ob([(-1.3, 0), (-1.35, .35), (-.85, .5), (-.6, .95), (0, 1), (.4, .75), (.85, .8), (1.1, .42), (1.45, .3), (1.3, 0)]), b[k], x + k * .3 * m, y - k * .16, z - k * .16 * m, m * (1 - .22 * k))
    arch([(-.008, .8), (.008, .8), (.008, 9), (-.008, 9)], '#F5EBD8', x, y + .05, z, 1, tl=.004)
def hvezda(x, y, z, r, b='#FFE28A', nit=True, svit=1.4):
    arch([(r * (1 if i % 2 == 0 else .45) * math.sin(i * math.pi / 5), r * (1 if i % 2 == 0 else .45) * math.cos(i * math.pi / 5)) for i in range(10)], b, x, y, z, svit=svit, otoc=R(-.3, .3))
    if nit: arch([(-.006, 0), (.006, 0), (.006, 9), (-.006, 9)], '#C9CDE8', x, y + .03, z, tl=.003)
def kytka(x, y, z, q, b, sr='#F5A822'):
    arch([(-.025, 0), (.025, 0), (.02, .95), (-.02, .95)], '#1F7F52', x, y, z, q, tl=.006)
    for s in (-1, 1): arch(ob([(0, .2), (s * .2, .42), (s * .34, .7), (s * .1, .5)], 4), '#2F9A5E', x, y - .01, z, q, tl=.005)
    for u in range(6): arch(ob([(0, 0), (.09, .12), (0, .3), (-.09, .12)], 4), b, x, y - .04 - .008 * u, z + q, .6, tl=.005, otoc=u * math.tau / 6, svisle=.2 - .08 * u)
    arch(kruh(.055, 16), sr, x, y - .13, z + q, .9, tl=.012)
def zahon(fn, y, n, barvy, od=-5.4, do=5.4, q=(.2, .42)):
    for _ in range(n): x = R(od, do); kytka(x, y - R(.1, .3), fn(x) - .08, R(*q), V(barvy))
def travina(x, y, z, v, barvy):
    for i in range(7): arch(ob([(-.05, 0), (.05, 0), (.09, .5), (.02, 1.05), (-.02, .5)], 5), V(barvy), x + (i - 3) * .06 * v, y - i * .012, z, v * R(.6, 1.1), tl=.006, otoc=(i - 3) * .2 + R(-.1, .1))
def listy(barvy, v=1.0, z=-1.5, k=9, dx=4.6):
    """Rozostřené listí po stranách v popředí."""
    for s in (-1, 1):
        for i in range(k): arch(ob([(0, 0), (.22, .5), (.2, 1.1), (0, 1.8), (-.2, 1.1), (-.22, .5)]), barvy[i % len(barvy)], s * (dx + R(-.2, .5)), -3 - i * .05, z + R(0, .6), v * R(.8, 1.25), otoc=-s * R(-.5, .9), svisle=R(-.4, .4))
def palma(x, y, z, v, sm=1):
    k = [(.32 * sm * (i / 10) ** 1.8, i * .2) for i in range(11)]
    for i in range(10): a, c = k[i], k[i + 1]; w = .085 - .003 * i; arch([(a[0] - w, a[1]), (a[0] + w, a[1]), (c[0] + w * 1.3, c[1] + .04), (c[0] - w * 1.3, c[1] + .04)], ['#B9783F', '#9C6030'][i % 2], x, y - i * .012, z, v, tl=.03)
    for i in range(11):
        a = -.25 + i * (math.pi + .5) / 10; L = R(1.0, 1.3); h, d = [], []
        for u in range(9): t = u / 8; px, pz = math.cos(a) * L * t, math.sin(a) * L * t * .75 - .62 * t * t + .1; w = .02 + .16 * math.sin(math.pi * min(1, t * .9 + .1)); h += [(px, pz + w), (px + .02 * (1 if math.cos(a) > 0 else -1), pz + w * .5)]; d += [(px, pz - w)]
        arch(h + d[::-1], ['#1F8F5A', '#3FB467', '#2BA35F'][i % 3], x + k[-1][0] * v, y - .15 - (i % 5) * .06, z + 2.02 * v, v, tl=.006, svisle=R(-.45, .45))
    for a, c in ((-.08, -.05), (.09, -.07), (0, -.14)): arch(kruh(.09, 24), '#6D3F1F', x + (k[-1][0] + a) * v, y - .5, z + (2.02 + c) * v, v, tl=.03)
def chatka(x, y, z, v, b, b2='#FFF6E3', svit=1):
    arch([(-.5, 0), (.5, 0), (.5, .75), (0, 1.25), (-.5, .75)], b2, x, y, z, v, tl=.05)
    for i in range(5): arch([(-.5 + i * .2, 0), (-.42 + i * .2, 0), (-.42 + i * .2, .74), (-.5 + i * .2, .74)], b, x, y - .07, z, v, tl=.008)
    for s in (-1, 1): arch([(0, 1.42), (s * .68, .7), (s * .68, .58), (0, 1.27)], b, x, y - .16, z, v, tl=.16)
    arch([(-.16, 0), (.16, 0), (.16, .5), (-.16, .5)], '#7A4526', x, y - .1, z, v, tl=.015)
    if svit: okno(x, y - .1, z + .92 * v, .1 * v)
def lod(x, y, z, v, b, p1, p2):
    arch([(-.05, 0), (.03, 0), (.02, 2), (-.03, 2)], '#8A5230', x, y, z, v, tl=.03)
    arch(ob([(.08, .35), (.95, .38), (.62, 1.1), (.08, 1.9)], 6), p1, x, y - .06, z, v, svisle=.25); arch(ob([(-.1, .4), (-.7, .42), (-.45, 1), (-.1, 1.65)], 6), p2, x, y - .06, z, v, svisle=-.25)
    arch([(0, 2), (.4, 2.1), (0, 2.22)], '#F4B529', x, y, z, v); arch(ob([(-1, .3), (0, .24), (1.1, .34), (.75, -.1), (-.65, -.1)], 6), b, x, y - .15, z, v, tl=.09); arch([(-.86, .16), (.9, .16), (.86, .08), (-.8, .08)], '#FFF9EC', x, y - .27, z, v, tl=.008)
def kamen(x, y, z, v, b='#8D93A8'):
    for k in range(3): arch([(-.6 + .1 * k, 0), (-.52 + .1 * k, .3 - .04 * k), (-.2, .52 - .1 * k), (.22, .46 - .08 * k), (.56 - .12 * k, .22), (.62 - .1 * k, 0)], smes(hexa(b), (1, 1, 1), .1 * k), x, y - k * .07, z, v, tl=.02)
def ryba(x, y, z, v, b, b2, s=1):
    q = lambda p: [(a * s, c) for a, c in p]
    arch(q([(.3, 0), (.72, .3), (.62, 0), (.72, -.3)]), b2, x, y + .02, z, v); arch(q(ob([(-.55, 0), (-.2, .32), (.2, .24), (.42, .03), (.42, -.03), (.2, -.24), (-.2, -.32)])), b, x, y - .02, z, v, tl=.03)
    for a in (-.12, .1): arch(q(ob([(a, .27), (a + .1, .24), (a + .14, 0), (a + .1, -.24), (a, -.27), (a + .05, 0)], 4)), b2, x, y - .07, z, v, tl=.006)
    arch(q(kruh(.06, 20, cx=-.34, cz=.06)), '#FFFFFF', x, y - .08, z, v); arch(q(kruh(.032, 16, cx=-.35, cz=.06)), '#1a2138', x, y - .11, z, v)
def koral(x, y, z, v, b):
    def vet(px, pz, a, d, w, h):
        kx, kz = px + math.cos(a) * d, pz + math.sin(a) * d; n = (-math.sin(a) * w, math.cos(a) * w); arch([(px + n[0], pz + n[1]), (px - n[0], pz - n[1])] + [(kx + math.cos(a - 1.57 + i * .52) * w * .85, kz + math.sin(a - 1.57 + i * .52) * w * .85) for i in range(7)], b if h % 2 else smes(hexa(b), (1, .85, .7), .16), x, y - h * .05, z, v, tl=.025)
        if h < 4:
            for s in (-1, 1): vet(kx, kz, a + s * R(.3, .62), d * .74, w * .74, h + 1)
    vet(0, 0, 1.57 + R(-.1, .1), .5, .085, 0)
def rasa(x, y, z, v, b):
    for k in range(4): f = R(0, 6); L = [(.1 * math.sin(i * .7 + f) , i * .19) for i in range(12)]; arch([(a - .07 * (1 - i / 13), c) for i, (a, c) in enumerate(L)] + [(a + .07 * (1 - i / 13), c) for i, (a, c) in enumerate(L)][::-1], V(b), x + (k - 1.5) * .17 * v, y - k * .06, z, v * R(.6, 1.1), tl=.007, svisle=R(-.5, .5))
def hora(x, y, z, v, b, snih='#FFFFFF'):
    arch([(-1.5, 0), (-.72, .95), (-.5, .85), (0, 1.75), (.36, 1.2), (.55, 1.32), (1.5, 0)], b, x, y, z, v, tl=.03); arch([(0, 1.75), (.36, 1.2), (.55, 1.32), (1.5, 0), (.2, 0), (.12, .7), (-.06, 1.1)], smes(hexa(b), (0, .02, .12), .3), x, y - .05, z, v, tl=.012)
    arch([(0, 1.79), (-.36, 1.12), (-.2, 1.2), (-.08, 1.02), (.06, 1.22), (.2, 1.04), (.36, 1.2)], snih, x, y - .1, z, v, tl=.014)
def lampiony(x1, z1, x2, z2, y, n, prov=.6, sv=6):
    f = lambda t: (x1 + (x2 - x1) * t, z1 + (z2 - z1) * t - prov * 4 * t * (1 - t)); L = [f(i / 40) for i in range(41)]; arch([(a, c + .012) for a, c in L] + [(a, c - .012) for a, c in L][::-1], '#2B3148', 0, y, tl=.006)
    for i in range(1, n): a, c = f(i / n); b = ['#F2503A', '#FFC23D', '#F57FB0', '#58C27A', '#57B8E8'][i % 5]; pulka([(0, -.02), (.05, -.03), (.14, -.12), (.16, -.24), (.13, -.36), (.05, -.44), (0, -.45)], a, y - .05, c, 1, [b], 8, tl=.005); arch(kruh(.075, 16), '#FFE3A0', a, y - .05, c - .24, svit=7); svetlo('POINT', (a, y - .4, c - .24), sv, b, shadow_soft_size=.12)
def zaves(s, x0, x1, y, zd, zh, b=('#C6202E', '#9E1526', '#DB3A3A'), n=9, stah=0):
    """Skládaný papírový závěs, stah 0..1 ho sváže ke straně."""
    for i in range(n):
        a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; L, P = [], []
        for j in range(17): t = j / 16; q = 1 - stah * math.exp(-((t - .62) / .2) ** 2) * .72 - stah * .12 * (t > .62); L.append((x0 + (a - x0) * q, zh + (zd - zh) * t)); P.append((x0 + (c - x0) * q, zh + (zd - zh) * t))
        o = arch(L + P[::-1], b[i % 3], 0, y - (i % 2) * .16 - (.05 if i % 3 == 0 else 0), tl=.05, obl=.03, hrana=b[i % 3])
def drevo(barva='#B97A48'):
    b = hexa(barva); m = bpy.data.materials.new('drevo'); m.use_nodes = True; t = m.node_tree; n = t.nodes; l = t.links.new; p = n['Principled BSDF']; p.inputs['Roughness'].default_value = .42
    k = n.new('ShaderNodeTexCoord'); o = n.new('ShaderNodeObjectInfo'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (9, .5, 9); ad = n.new('ShaderNodeVectorMath'); l(k.outputs['Object'], ad.inputs[0]); l(o.outputs['Random'], ad.inputs[1]); l(ad.outputs[0], mp.inputs['Vector'])
    z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 2.2; z.inputs['Detail'].default_value = 8; z.inputs['Distortion'].default_value = 1.3; l(mp.outputs[0], z.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7
    r.color_ramp.elements[0].color = (*smes(b, (0, 0, 0), .55), 1); r.color_ramp.elements[1].color = (*smes(b, (1, .8, .5), .18), 1); l(z.outputs[0], r.inputs[0]); h = n.new('ShaderNodeHueSaturation'); mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .75; mr.inputs['To Max'].default_value = 1.2; l(o.outputs['Random'], mr.inputs[0]); l(mr.outputs[0], h.inputs['Value']); l(r.outputs[0], h.inputs['Color']); l(h.outputs[0], p.inputs['Base Color'])
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .25; bu.inputs['Distance'].default_value = .02; l(z.outputs[0], bu.inputs['Height']); l(bu.outputs[0], p.inputs['Normal']); return m
def prkna(x0, x1, y0, y1, z, n, m):
    for i in range(n):
        w = (x1 - x0) / n; bpy.ops.mesh.primitive_cube_add(size=1, location=(x0 + w * (i + .5), (y0 + y1) / 2, z)); o = bpy.context.object; o.scale = (w - .025, y1 - y0, .12); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        q = o.modifiers.new('b', 'BEVEL'); q.width = .015; q.segments = 2; o.data.materials.append(m)
def den(slun='#FFF0D6', s=3.2, stin='#B9D0FF', o=.5, uhel=(48, -32, 0)): svetlo('SUN', (0, 0, 0), s, slun, uhel, angle=.045); svetlo('AREA', (-5, -7, 7), 300, stin, (48, 0, -30), size=6); obloha(stin, o)
def les(fn, y, b, n, x0=-7, x1=7, v=(1.1, 1.9), sv='#FFFFFF', mez=0, druh=smrk, **k):
    for i in range(n):
        x = x0 + (x1 - x0) * (i + R(.1, .9)) / n
        if abs(x) >= mez: druh(x, y - R(.2, .5), fn(x) - .1, R(*v), smes(hexa(b), hexa('#0E3F4A'), .2), smes(hexa(b), hexa(sv), .16), **k)

def plaz():
    nebe('#7FD0EA'); slunce(4.1, 4.6, .95, ['#97DBEE', '#B4E6F0', '#D3F0EE'], '#FFE58A', 260); mrak(-4.6, 7.6, 4.7, 1.2); mrak(.3, 7.9, 5.3, .8); mrak(6.9, 6.8, 3.3, .7)
    arch(ob([(3, -1), (3.4, 1.3), (4.4, 1.9), (5.6, 2.7), (7.4, 2.9), (9.5, 3.4), (10, -1)], 5), '#E98B6A', 0, 6.6); arch(ob([(4.6, -1), (5, 1), (6, 1.5), (7.6, 1.9), (10, 2.1), (10, -1)], 5), '#D66C50', 0, 6.2)
    for i, (b, y, z) in enumerate([('#1B8FB4', 6, 1.05), ('#27A6C0', 5.2, .85), ('#41BDCB', 4.4, .62), ('#6BD3D3', 3.6, .36)]): vlna(y, z, b, i * .23)
    lod(-1.4, 4.8, 1.0, .8, '#E5432D', '#FFF9EC', '#FFC93C'); lod(1.5, 5.6, 1.15, .5, '#28508A', '#F9A9C4', '#FFF9EC')
    f = kopec(2.4, .12, .16, '#FBE3AE', 1); chatka(1.7, 2.2, f(1.7) - .1, 1.05, '#E5432D'); chatka(2.9, 2.1, f(2.9) - .1, 1.1, '#1E9FB5'); chatka(4.15, 2.0, f(4.1) - .1, 1.15, '#F4A51F')
    f = kopec(1, -.32, .16, '#F5CF8C', 3); palma(-3.6, .8, f(-3.6) - .1, 1.45, -1); palma(-2.7, .6, f(-2.7) - .1, 1.1, 1); kamen(4.1, .5, f(4.1) - .1, .9, '#C08E6E'); f = kopec(-.6, -.85, .12, '#EDBB72', 5)
    for x, b in ((-.9, '#F2503A'), (.6, '#1E9FB5')):
        arch([(-.02, 0), (.02, 0), (.02, 1.1), (-.02, 1.1)], '#FFF9EC', x, .5, -.55); pulka([(0, 1.25), (.62, .82), (.56, .8), (.5, .85), (0, 1.16)], x, .45, -.55, 1, [b, '#FFF9EC'], 12)
    for x, b in ((-2, '#F2503A'), (2.3, '#F57FB0'), (.2, '#FFF3DC')): hvezda(x, -.85, f(x) + .12, .17, b, False, 0)
    listy(['#1F8F5A', '#2BA35F', '#157A5B'], 1.0, -1.9); den()
def molo():
    nebe('#F79A72'); slunce(-1.6, 3.1, 1.15, ['#F9AE7C', '#FBC289', '#FDD79B'], '#FFF2B8'); mrak(3.6, 7.6, 4.7, 1.2, ('#F9C3A4', '#FCD8BE', '#FFEBD8')); mrak(-6, 7.4, 4.5, .9, ('#F9C3A4', '#FCD8BE', '#FFEBD8'))
    kopec(7, 1.7, .3, '#D57F8D', 1); kopec(6.4, 1.3, .3, '#A8658F', 3)
    for i, (b, y, z) in enumerate([('#5C5C9E', 5.8, 1.0), ('#40679F', 5, .8), ('#2F7FA8', 4.2, .55), ('#2C98AE', 3.2, .22), ('#43B0B7', 2.2, -.1)]): vlna(y, z, b, i * .27, pena='#FFE3C4')
    lod(2.4, 3.8, .7, 1.25, '#28508A', '#FFF9EC', '#F2503A'); lod(-.2, 4.7, .95, .7, '#A92A19', '#F9A9C4', '#FFC93C'); lod(-3.9, 3.6, .55, .9, '#1D7C74', '#FFC93C', '#FFF9EC')
    m = drevo('#C98A55'); prkna(-7, 7, -.6, 1.4, -.55, 30, m)
    for x in (-4.4, -2.3, -.2, 1.9, 4): 
        for z in (0, .5, 1): arch(kruh(.12, 6, sz=1.6), '#8A5230', x, -.4, -.9 + z * .35, tl=.1, hrana='#6B3E22')
        arch(ob([(-.17, .1), (.17, .1), (.14, .22), (-.14, .22)], 3), '#FFC93C', x, -.5, -.2, svit=0)
    for x in (-4.4, 4): arch([(-.04, 0), (.04, 0), (.03, 2.4), (-.03, 2.4)], '#3A2A3C', x, -.3, -.3, tl=.04); okno(x, -.4, 2.2, .14)
    lampiony(-4.4, 2.1, 4, 2.1, -.35, 9, .42); den('#FFD0A0', 2.6, '#B3A6F0', .5, (60, -20, 0))
def majak():
    nebe('#58B9E2'); 
    for i, (b, z) in enumerate([('#72C6E8', 5.2), ('#93D4EE', 3.9), ('#B7E3F3', 2.8)]): kopec(9.2 - i * .3, z, .3, b, i * 2)
    mrak(-4.4, 7.7, 4.6, 1.25); mrak(4.9, 7.9, 4.9, 1); mrak(-1.2, 8, 5.6, .7)
    for i, (b, y, z) in enumerate([('#135F94', 6.6, 1.3), ('#1A78A8', 5.7, 1.1), ('#2590BA', 4.8, .85), ('#3BA9C8', 3.9, .58)]): vlna(y, z, b, i * .23)
    lod(-3.1, 5.2, 1.2, .85, '#E5432D', '#FFF9EC', '#FFC93C')
    for k, (b, d) in enumerate([('#7A5F58', 0), ('#94766A', .35), ('#AE9079', .7)]): arch([(.2 + d, -2), (.35 + d, .6 - d * .4), (.8 + d, 1.05 - d * .4), (1.4 + d, 1.35 - d * .4), (3.2, 1.45 - d * .4), (5, 1.15 - d * .4), (9, 1 - d * .4), (9, -2)], b, 0, 4 - k * .3, tl=.06)
    arch(ob([(.3, 1), (.9, 1.35), (2, 1.62), (3.4, 1.65), (5, 1.35), (9, 1.2), (9, .9), (3, 1.2), (1, .85)], 5), '#6CB65A', 0, 3.2, tl=.05)
    X, Z, y = 2.2, 1.4, 3.1
    for i in range(6): a, c = .52 - i * .045, .52 - (i + 1) * .045; arch([(-a, i * .42), (a, i * .42), (c, (i + 1) * .42), (-c, (i + 1) * .42)], ['#FFF9EC', '#E5432D'][i % 2], X, y - i * .01, Z, tl=.06)
    arch([(-.42, 2.5), (.42, 2.5), (.42, 2.62), (-.42, 2.62)], '#28304C', X, y - .1, Z, tl=.12); arch([(-.2, 2.62), (.2, 2.62), (.2, 2.98), (-.2, 2.98)], '#FFE08A', X, y - .05, Z, svit=6); arch([(-.34, 2.98), (.34, 2.98), (0, 3.34)], '#C6202E', X, y - .1, Z, tl=.12); svetlo('POINT', (X, y - .7, Z + 2.8), 40, '#FFD06B')
    for i in (1, 3): okno(X, y - .1, Z + i * .42 + .2, .07)
    chatka(3.9, 2.9, 1.35, .75, '#C6202E'); f = kopec(1.4, -.1, .3, '#4FA65B', 2, .3); zahon(f, 1.3, 14, ['#FFF9EC', '#F57FB0', '#FFC93C']); f = kopec(-.4, -.75, .16, '#74C063', 4, .3); zahon(f, -.5, 20, ['#FFF9EC', '#F2503A', '#FFC93C', '#7FC8F0']); listy(['#1F7F5A', '#2A9660', '#176B57']); den()
def koraly():
    nebe('#0E6E9E')
    for i, (b, r) in enumerate([('#1583B0', 8.5), ('#1F9AC0', 6.4), ('#39B4CF', 4.5), ('#6CCFDC', 2.8)]): arch([(a + R(-.12, .12), c) for a, c in kruh(r, 60, sz=.8)], b, .6, 9.1 - i * .35, 6.2)
    for i in range(7): x = -4 + i * 1.35; arch([(x, 8), (x + .35, 8), (x * 1.9 + .9, -2), (x * 1.9 - .2, -2)], '#BDF3F2', 0, 7.2 - i * .2, tl=.003, svit=.25, prusvit=.85)
    kopec(6.4, 1.5, .5, '#17608C', 1); kopec(5.2, 1.0, .4, '#1B7699', 3)
    for i in range(9): rasa(-6 + i * 1.5, 4.6, .3, R(1.1, 1.7), ['#1A7F86', '#1E9489', '#15697C'])
    f = kopec(3.4, .4, .3, '#2A8AA0', 5); 
    for x, b, v in ((-3.9, '#F0597A', 1.15), (-2.1, '#FF8A3D', .8), (2.5, '#B860D0', 1.15), (4.2, '#F2503A', 1), (.6, '#F57FB0', .55)): koral(x, 3 + R(-.3, .3), f(x) - .1, v, b)
    for a in ((-1.7, 4.6, 3.1, .85, '#FF9A2E', '#FFF3DC', 1), (1.1, 4.2, 2.4, .7, '#FFD23F', '#2C5FC0', -1), (3.1, 5, 3.7, .75, '#F2503A', '#FFC93C', 1), (-3.7, 5, 4.0, .6, '#7FD8F0', '#3A7BD5', -1), (.2, 5.4, 4.1, .5, '#F57FB0', '#FFF3DC', 1), (4.4, 3.6, 2.3, .6, '#FFD23F', '#2C5FC0', 1), (-.6, 3.2, 1.3, .5, '#58C27A', '#FFF3DC', -1)): ryba(*a)
    f = kopec(1.2, -.2, .22, '#E9C98C', 2); 
    for x in (-4.4, 3.7, 4.7): rasa(x, .8, f(x) - .1, 1.1, ['#2FAF7A', '#58C27A', '#1E8F72'])
    kamen(-2.6, .9, f(-2.6) - .1, 1, '#5E7FA0'); koral(1.8, .7, f(1.8) - .1, .75, '#FF7A59'); koral(-1.2, .6, f(-1.2) - .1, .5, '#C46BE0'); f = kopec(-.5, -.8, .14, '#F3DAA4', 4); hvezda(.4, -.8, f(.4) + .1, .2, '#F2503A', False, 0); hvezda(-2.4, -.8, f(-2.4) + .1, .15, '#FFC93C', False, 0)
    for _ in range(46): x, y = R(-5, 5), R(-1, 5); arch(kruh(R(.025, .075), 18), '#D9FBFF', x, y, R(.4, 4.4), prusvit=.4, svit=.2)
    listy(['#0F5A63', '#137074', '#0D4A5C'], 1.3, -1.7); den('#D9FFF4', 2.7, '#7FD0FF', .55, (38, -20, 0))
def ostrov():
    nebe('#F9B95C'); slunce(-3.4, 4.1, 1, ['#FBC771', '#FCD58A', '#FDE2A6'], '#FFF6CE', 300); mrak(3.8, 7.6, 5, 1.1, ('#FBD9A8', '#FDE9C8', '#FFF7E6')); mrak(-.2, 7.9, 5.6, .7, ('#FBD9A8', '#FDE9C8', '#FFF7E6'))
    for i, (b, d) in enumerate([('#7B4B6A', 0), ('#93566B', .5), ('#AD6A6A', 1.1)]): arch([(-2.7 + d, 0), (-1.1 + d * .75, 2.4 - d * .5), (-.55 + d * .4, 3.5 - d * .8), (-.3, 3.4 - d * .8), (0, 3.52 - d * .8), (.3, 3.38 - d * .8), (.6 - d * .3, 3.5 - d * .8), (1.5 - d * .6, 2 - d * .4), (3.4 - d, 0)], b, 1, 7 - i * .3, .6, tl=.04)
    arch(ob([(.45, 3.5), (.7, 3.2), (.6, 2.5), (.85, 1.8), (1.05, 2.5), (1.2, 3.1), (1.45, 3.45)], 5), '#FF5A1F', 0, 6.2, .6, svit=.45); svetlo('POINT', (1, 6, 4.4), 90, '#FF7A3D')
    for k in range(4): arch(ob([(-.6, 0), (-.7, .35), (-.2, .62), (.35, .6), (.72, .3), (.6, 0)], 5), smes(hexa('#8C6C7C'), (1, .9, .85), .2 * k), 1.1 + k * .42, 6.7 - k * .1, 4.3 + k * .5, 1 - .12 * k)
    for i, (b, y, z) in enumerate([('#17809B', 5.8, 1.1), ('#1F9BAC', 5, .88), ('#36B5B8', 4.2, .6)]): vlna(y, z, b, i * .23)
    f = kopec(3.4, .55, .3, '#2B9A62', 1, .2); [palma(x, 3.1, f(x) - .1, v, s) for x, v, s in ((-1.8, .95, 1), (-.9, .75, -1), (2.7, .9, -1), (.9, .65, 1))]; listnac(4, 3.1, f(4) - .1, 1.3, '#1F8A58', '#46B46A')
    f = kopec(1.8, 0, .25, '#48B368', 3, .3); palma(-4, 1.6, f(-4) - .1, 1.5, 1); palma(3.8, 1.4, f(3.8) - .1, 1.35, -1); chatka(-1.9, 1.5, f(-1.9) - .1, .95, '#C98A2E'); chatka(1.5, 1.5, f(1.5) - .1, .8, '#D9672E')
    f = kopec(.2, -.55, .18, '#7CC95F', 5, .3); zahon(f, .1, 26, ['#F2503A', '#F57FB0', '#FFC93C', '#FFF9EC'], q=(.22, .5)); f = kopec(-1, -.95, .12, '#A3D860', 2, .3); listy(['#1F8F5A', '#0F6E55', '#2BA35F'], 1.35, -1.7); den('#FFE6BA', 3.1, '#C3C0FF')
def nocplaz():
    nebe('#141D4C')
    for i, b in enumerate(['#1B2660', '#243378', '#2F4391']): arch(kruh(5.4 - i * 1.25, 100), b, 2.5, 9.2 - i * .25, 4)
    arch(kruh(1.05, 90), '#FFF3CF', 2.5, 8.2, 4, svit=1.7); [arch(kruh(r, 30), '#EBDDB2', 2.5 + a, 8.12, 4 + c, svit=1.2) for a, c, r in ((-.4, .3, .2), (.35, -.2, .27), (-.1, -.5, .13), (.3, .5, .1))]; svetlo('POINT', (2.5, 7, 4), 420, '#BFD0FF', shadow_soft_size=.7)
    for _ in range(26): hvezda(R(-6.5, 6.5), R(6.6, 8), R(3, 6.2), R(.06, .16), svit=2.4)
    kopec(7, 1.7, .4, '#232E6B', 1)
    for i, (b, y, z) in enumerate([('#1D3A7E', 6.2, 1.2), ('#20508F', 5.3, .95), ('#22689C', 4.4, .7), ('#2B82A8', 3.5, .42)]): vlna(y, z, b, i * .23, pena='#CFE6FF')
    lod(-1.7, 4.8, 1, .8, '#8E3A5E', '#FFE9C4', '#F2A65A'); f = kopec(2.4, .05, .2, '#C9A98F', 1); palma(-3.7, 2, f(-3.7) - .1, 1.6, 1); palma(3.9, 1.9, f(3.9) - .1, 1.5, -1); chatka(2.3, 2.1, f(2.3) - .1, 1.05, '#8E5BC2'); chatka(-2.1, 2.1, f(-2.1) - .1, .95, '#D9672E')
    f = kopec(.7, -.45, .14, '#D9B48C', 3)
    for i in range(5): arch([(-.42, -.05), (.42, -.05), (.42, .05), (-.42, .05)], '#7A4A2B', .1, .5 - i * .05, f(0) + .1, otoc=(i - 2) * .45, tl=.03)
    for k, (b, m) in enumerate((('#E8301A', 1), ('#FF7A14', .75), ('#FFC21F', .5))): arch(ob([(-.36, 0), (-.42, .4), (-.2, .62), (-.16, .95), (.05, .68), (.2, 1.15), (.4, .5), (.34, 0)], 5), b, .1, .2 - k * .06, f(0) + .16, m, svit=.2)
    svetlo('POINT', (.1, -.55, .3), 48, '#FF9A45', shadow_soft_size=.25); lampiony(-3.3, 3.2, 3.5, 3.1, 1.2, 9, .45, 9); kopec(-.9, -.95, .12, '#A98C86', 5); listy(['#12355A', '#174A60', '#0F2B50'], 1.3, -1.8); den('#9FB4FF', 1.0, '#5C74D8', .42)
def louka():
    nebe('#86D3F0'); slunce(-3.3, 4.6, .95, ['#A0DDF2', '#BFE8F2', '#E2F3E8'], '#FFE27A', 260); mrak(2, 7.7, 5, 1.2); mrak(5.8, 7.4, 4.2, .8); mrak(-6.4, 7.5, 3.8, .7)
    kopec(8, 2.3, .4, '#A9DCC0', 1); f = kopec(6.8, 1.75, .4, '#85CD9A', 3); les(f, 6.7, '#5FB488', 9, druh=listnac, v=(.6, .9)); f = kopec(5.6, 1.35, .35, '#8FD07A', 5)
    X, y, z = 2.7, 5.2, f(2.7) - .1; pulka([(0, 0), (.5, 0), (.34, 1.7), (0, 1.7)], X, y, z, 1, ['#FFF9EC', '#F2E3C8'], 10); pulka([(0, 1.7), (.46, 1.65), (.1, 2.2), (0, 2.25)], X, y, z, 1, ['#D8432F', '#F05F45'], 10); arch([(-.12, 0), (.12, 0), (.12, .45), (0, .55), (-.12, .45)], '#7A4526', X, y - .55, z)
    for i in range(4): arch([(-.04, 0), (.05, 0), (.05, .3), (.3, .3), (.24, 1.5), (.05, 1.5), (-.04, 1.5)], '#FFF3DC', X, y - .7, z + 1.72, otoc=.35 + i * math.pi / 2); 
    arch(kruh(.1, 24), '#F4B529', X, y - .8, z + 1.72); chatka(-1.6, 5, f(-1.6) - .1, .85, '#D8432F'); f = kopec(4.2, .85, .3, '#6CC26A', 2, .25); les(f, 4.1, '#3F9E5C', 7, druh=listnac, v=(1.1, 1.6), mez=2.4, sv='#D8F07A')
    f = kopec(2.6, .3, .26, '#4FB05F', 4, .3); zahon(f, 2.5, 34, ['#F2503A', '#FFC93C', '#FFF9EC', '#F57FB0']); f = kopec(1, -.22, .2, '#7ACB5C', 1, .3); zahon(f, .9, 34, ['#7F8CF5', '#FFF9EC', '#F2503A', '#FFC93C'], q=(.25, .55)); f = kopec(-.7, -.85, .14, '#A6DC62', 3, .35); zahon(f, -.8, 26, ['#F57FB0', '#FFC93C', '#F2503A', '#B06BE0'], q=(.2, .4))
    for x, yy, zz, b in ((-.9, 1, 2.1, '#F57FB0'), (1.2, .6, 1.3, '#FFC93C'), (-2.6, .4, 1.5, '#7F8CF5')):
        for s in (-1, 1): arch(ob([(0, 0), (s * .16, .2), (s * .3, .16), (s * .24, 0), (s * .26, -.14), (s * .1, -.12)], 5), b, x, yy, zz, svisle=-s * .7, tl=.006)
        arch(kruh(.03, 20, sz=4.6), '#28304C', x, yy - .04, zz + .02, tl=.015); [arch([(0, .12), (s * .1, .27), (s * .115, .26), (.012, .11)], '#28304C', x, yy - .04, zz, tl=.004) for s in (-1, 1)]
    listy(['#2B9A52', '#1F8450', '#54B45A']); den()
def haj():
    nebe('#C9EBC4'); slunce(1.2, 3.8, 1.1, ['#D5F0C4', '#E3F4C4', '#F1F8CC'], '#FFFBD8', 380); 
    for i, (b, y, z) in enumerate([('#B4DFB0', 7.6, 1.6), ('#97D09B', 6.4, 1.2)]):
        f = kopec(y, z, .3, b, i * 2)
        for k in range(12): x = -7.5 + k * 1.35 + R(-.3, .3); arch([(-.09, 0), (.09, 0), (.06, 6), (-.06, 6)], ['#DCEFD0', '#EEF6E2'][i], x, y - .3, f(x) - .1, tl=.02)
    f = kopec(5, .85, .3, '#74BE7F', 4, .2); [briza(x, 4.8, f(x) - .1, R(1.25, 1.55), ('#B6DE62', '#8FCB55', '#D2EA7A')) for x in (-5, -3.4, -1.9, 2.4, 3.7, 5.2)]; f = kopec(3.4, .4, .26, '#4FA76A', 2, .3); chatka(.5, 3.2, f(.5) - .1, .9, '#2F8F6B'); [briza(x, 3.1, f(x) - .1, R(1.4, 1.7), ('#9AD250', '#6BB844', '#C6E56A')) for x in (-4.3, -2.6, 3, 4.6)]
    f = kopec(1.7, -.05, .22, '#369A5E', 5, .35); [houba(x, 1.5, f(x) - .08, v, b) for x, v, b in ((-1.7, .5, '#E8452E'), (-1.35, .35, '#E8452E'), (2.1, .55, '#F0872B'))]; briza(-4, 1.4, f(-4) - .1, 1.75, ('#A8DC4E', '#79C043')); briza(3.9, 1.3, f(3.9) - .1, 1.7, ('#A8DC4E', '#79C043')); zahon(f, 1.5, 24, ['#FFF9EC', '#8E9BFF', '#FFF9EC'])
    f = kopec(0, -.6, .16, '#58B65E', 1, .4); zahon(f, -.1, 28, ['#FFF9EC', '#FFC93C', '#8E9BFF']); kopec(-1.1, -.98, .12, '#86CF62', 3, .4); listy(['#1F7F52', '#2F9A5E', '#176B4F'], 1.2, -1.6); den('#FFF6C8', 3.1, '#BFE6FF')
def houby():
    nebe('#F7B27A'); slunce(1.6, 3.4, 1.3, ['#F9BD83', '#FBCB8F', '#FDDB9E'], '#FFF0B8'); W = ('#FFE9D2', '#FFF3E4', '#FFFDF7'); mrak(-5.2, 7.3, 4.6, 1.1, W); mrak(6.4, 7.5, 5, .9, W); mrak(-1.6, 7.7, 5.4, .7, W)
    for i, (b, y, z, a) in enumerate([('#E9A27C', 6, 2.1, .5), ('#C98078', 4.9, 1.65, .4), ('#8E6B7E', 3.8, 1.15, .34), ('#4F6F7C', 2.8, .7, .3), ('#2F7A74', 1.6, .3, .22), ('#2E9468', .3, -.2, .18), ('#5DB564', -1, -.75, .12)]):
        f = kopec(y, z, a, b, i * 1.9 + .6, .3 if i > 3 else 0)
        if i < 5: les(f, y, b, [9, 9, 9, 8, 7][i], v=(1.1 + i * .08, 1.8 + i * .1), mez=2.7 if i > 3 else 0, sv='#5A3B5C' if i < 3 else '#8ED08A')
        if i == 4: houba(-1.7, y - .5, f(-1.7) - .1, 1.75, '#E8452E', 1); houba(1.5, y - .4, f(1.5) - .1, 1.35, '#F0872B', 1)
        if i == 5: houba(.1, y - .5, f(.1) - .1, .95, '#D63A5E', 1); houba(3.2, y - .5, f(3.2) - .15, 1.9, '#8D4FC2', 1); houba(-3.8, y - .4, f(-3.8) - .1, 1.2, '#F4B529', 1); zahon(f, y - .1, 16, ['#FFF4DF', '#F7698C', '#7FC8F0'])
        if i == 6: zahon(f, y - .1, 24, ['#FFF4DF', '#F7698C', '#FFC93C', '#7FC8F0'])
    listy(['#1B5E57', '#236F5C', '#174B50']); den('#FFE1BC', 3, '#AFC9FF', .45, (50, -32, 0))
def podzim():
    nebe('#F6C66E'); slunce(-2.4, 3.6, 1.15, ['#F8D07C', '#FADB90', '#FCE7AC'], '#FFF8D4', 360); W = ('#F6D9B2', '#FBE9CC', '#FFF8EA'); mrak(3.4, 7.6, 5, 1.1, W); mrak(-6.2, 7.5, 5.2, .8, W)
    B = ['#E8842E', '#D8502E', '#F2B233', '#B53A34', '#E3A02A']
    for i, (b, y, z, a, n, v) in enumerate([('#EBA25A', 7, 1.9, .4, 10, (.9, 1.3)), ('#D47A48', 5.6, 1.4, .35, 9, (1.2, 1.7)), ('#A85A48', 4.2, .9, .3, 8, (1.5, 2)), ('#7D4A4A', 2.8, .4, .26, 7, (1.7, 2.3))]):
        f = kopec(y, z, a, b, i * 2.1)
        for k in range(n):
            x = -7 + 14 * (k + R(.2, .8)) / n
            if i > 2 and abs(x) < 2.4: continue
            c = V(B); listnac(x, y - .4, f(x) - .1, R(*v), smes(hexa(c), hexa(b), .35 - i * .1), smes(hexa(c), hexa('#FFE08A'), .22), '#5E3A2B')
    chatka(.9, 2.3, f(.9) - .1, 1.15, '#A83A2E'); f = kopec(1.3, -.12, .2, '#C98A3A', 1, .3); smrk(-3.8, 1.1, f(-3.8) - .1, 2.2, '#3F6B4A', '#5E8A54'); smrk(3.7, 1, f(3.7) - .1, 2.4, '#3F6B4A', '#5E8A54'); [houba(x, .9, f(x) - .08, v, '#A8552E') for x, v in ((-1.6, .6), (-1.2, .42), (2.3, .5))]
    for x, v in ((-2.4, .5), (1.5, .42)):
        for i in range(5): arch(kruh(.3, 26, sx=.5), ['#F0872B', '#D9672E'][i % 2], x + (i - 2) * .2 * v * 1.4, .7 - (2 - abs(i - 2)) * .05, f(x) + .25 * v, v * 1.5)
    f = kopec(-.5, -.8, .14, '#E0A548', 3, .3)
    for _ in range(70): arch(ob([(0, -.13), (.09, 0), (0, .15), (-.09, 0)], 4), V(B), R(-5, 5), R(-1, 4), R(-.7, 4.2), R(.7, 1.3), tl=.004, otoc=R(0, 6), svisle=R(-1, 1))
    listy(['#8E3A2E', '#B5562E', '#6E2F33']); den('#FFE3B0', 3.1, '#C9B9F5')
def hory():
    nebe('#6FA9E0'); slunce(3.4, 4.7, .85, ['#86B9E8', '#A3CCEF', '#C6E0F5'], '#FFF6D8', 260); [mrak(*a) for a in ((-5, 7.8, 4.9, 1), (.4, 7.9, 5.6, .8))]
    for x, y, z, v, b in ((-4.6, 7.4, .6, 2, '#7C94C8'), (-.9, 7, .5, 2.35, '#6C84BE'), (3.2, 7.3, .5, 2.05, '#8098CC'), (6.2, 6.8, .3, 1.8, '#6C84BE'), (1.3, 6.2, .2, 1.65, '#5570AE'), (-3.1, 6, .2, 1.6, '#5570AE')): hora(x, y, z, v, b)
    f = kopec(5, 1.1, .3, '#C9DDF5', 1); les(f, 4.9, '#4A7F92', 10, v=(1, 1.5), snih='#FFFFFF'); f = kopec(3.4, .55, .3, '#DDEAFA', 3); les(f, 3.3, '#2F6B78', 8, v=(1.4, 2), mez=2.2, snih='#FFFFFF')
    chatka(-.9, 2.9, f(-.9) - .1, 1.2, '#B5402E', '#D9A066'); arch(ob([(-.75, .72), (0, 1.5), (.75, .72), (.66, .62), (.4, .85), (0, 1.3), (-.4, .85), (-.66, .62)], 4), '#FFFFFF', -.9, 2.55, f(-.9) - .06, 1.2, tl=.1); okno(-1.25, 2.75, f(-.9) + .35, .09); okno(-.55, 2.75, f(-.9) + .35, .09)
    f = kopec(1.7, 0, .22, '#EDF4FD', 5); smrk(-3.8, 1.5, f(-3.8) - .1, 2.5, '#1F5B62', '#2F7A74', '#FFFFFF'); smrk(3.7, 1.4, f(3.7) - .1, 2.7, '#1F5B62', '#2F7A74', '#FFFFFF'); x, z = 1.4, f(1.4)
    for r, h in ((.36, .3), (.27, .82), (.19, 1.22)): arch(kruh(r, 40), '#FFFFFF', x, 1.3 - h * .1, z + h, tl=.08)
    arch([(0, 1.2), (.32, 1.16), (0, 1.13)], '#F0872B', x, 1.08, z, tl=.02); [arch(kruh(.03, 12), '#28304C', x + a, 1.06, z + c) for a, c in ((-.07, 1.29), (.07, 1.29), (0, .95), (0, .8), (0, .65))]; arch([(-.25, 1.02), (.25, 1.02), (.25, 1.1), (-.25, 1.1)], '#E5432D', x, 1.12, z, tl=.08); arch([(-.24, 1.38), (.24, 1.38), (.14, 1.42), (.12, 1.65), (-.12, 1.65), (-.14, 1.42)], '#28304C', x, 1.12, z, tl=.07)
    kopec(0, -.6, .16, '#F8FBFF', 2); kopec(-1.1, -.98, .1, '#FFFFFF', 4)
    for _ in range(90): arch([(.075 * (1 if i % 2 == 0 else .35) * math.cos(i * math.pi / 6), .075 * (1 if i % 2 == 0 else .35) * math.sin(i * math.pi / 6)) for i in range(12)], '#FFFFFF', R(-5.5, 5.5), R(-2, 5.5), R(-.6, 5), R(.5, 1.2), tl=.004, svit=.25)
    listy(['#174E5C', '#1F6470', '#123F52']); den('#FFF0DC', 2.7, '#A9C6FF', .5)
def divadlo():
    nebe('#1A2258')
    for i, b in enumerate(['#232E6E', '#2E3C86', '#3C4E9E']): kopec(9.2 - i * .3, 5.2 - i * 1.1, .4, b, i * 2)
    for _ in range(22): hvezda(R(-6.5, 6.5), R(7, 8), R(3, 6.2), R(.07, .17), svit=2.2)
    arch(kruh(.8, 80), '#FFF3CF', -4, 8, 4.6, svit=1.7); f = kopec(6.6, 1.3, .3, '#2B3A7E', 1)
    for k in range(12): x = -7.5 + k * 1.3; h = R(1, 2); arch([(-.5, 0), (.5, 0), (.5, h), (0, h + .5), (-.5, h)], V(['#33448C', '#3D4F9A', '#2F3E82']), x, 6.3 - R(0, .4), f(x) - .1, tl=.04); [okno(x + a, 5.8, f(x) + h * c, .07) for a, c in V((((-.2, .5),), ((.2, .7),), ((-.2, .75), (.2, .4))))]
    f = kopec(5, .7, .15, '#27506E', 2); y, z = 4.2, .55; arch([(-2.5, 0), (2.5, 0), (2.5, 2.1), (-2.5, 2.1)], '#F6DDAE', 0, y, z, tl=.12); arch([(-2.8, 2.05), (2.8, 2.05), (0, 3.25)], '#D8432F', 0, y - .1, z, tl=.2); arch([(-2.2, 2.17), (2.2, 2.17), (0, 3.08)], '#F6C54A', 0, y - .35, z, tl=.02); arch([(-1.95, 2.24), (1.95, 2.24), (0, 3)], '#C6202E', 0, y - .4, z, tl=.02); hvezda(0, y - .46, z + 2.55, .26, '#FFE28A', False, 2.5)
    for x in (-2.2, -1.25, 1.25, 2.2): arch([(-.17, 0), (.17, 0), (.17, .1), (.12, .16), (.12, 1.85), (.17, 1.92), (.17, 2.05), (-.17, 2.05), (-.17, 1.92), (-.12, 1.85), (-.12, .16), (-.17, .1)], '#FFF6E3', x, y - .3, z, tl=.08)
    arch(ob([(-.75, 0), (.75, 0), (.75, 1), (0, 1.7), (-.75, 1)], 6), '#FFCB6B', 0, y - .14, z, svit=2.4); zaves(-1, -.8, -.1, y - .24, z, z + 1.65, n=5, stah=.8); zaves(1, .8, .1, y - .24, z, z + 1.65, n=5, stah=.8); svetlo('POINT', (0, y - 1, z + .8), 70, '#FFB95C', shadow_soft_size=.3); [okno(x, y - .15, z + 1.2, .17) for x in (-1.72, 1.72)]
    for i in range(3): arch([(-1.4 - i * .25, -.16 * i - .02), (1.4 + i * .25, -.16 * i - .02), (1.4 + i * .25, -.16 * i - .18), (-1.4 - i * .25, -.16 * i - .18)], ['#E9D3B0', '#D9BF98', '#C9AC84'][i], 0, y - .5 - i * .25, z, tl=.12)
    f = kopec(2.7, .05, .16, '#1F6B62', 4, .3); [listnac(x, 2.5, f(x) - .1, v, '#1F6B5E', '#3A8F70', '#4A3040') for x, v in ((-3.6, 1.9), (3.6, 2), (-4.9, 1.5), (5, 1.6))]; lampiony(-3.4, 2.7, 3.4, 2.7, 2, 11, .5, 8); f = kopec(1, -.4, .14, '#2E8A66', 1, .3); zahon(f, .9, 26, ['#F57FB0', '#FFC93C', '#FFF9EC']); kopec(-.8, -.88, .1, '#46A66C', 3, .3); listy(['#123F52', '#174E5C', '#0F3350']); den('#B9C4FF', 1.3, '#6F86E8', .5)
def jeviste():
    nebe('#18235A', 9)
    for i, b in enumerate(['#202E70', '#2A3C88', '#3850A2', '#4C68B8']): arch(kruh(5.2 - i * 1.05, 100), b, 0, 8.7 - i * .3, 3.2, svit=.12)
    for i in range(21): x = -6.3 + i * .63 + R(-.18, .18); hvezda(x, R(6, 8), R(3.3, 5.2) if abs(x) < 2.2 else R(2.3, 4.8), R(.08, .2), svit=2.2)
    [arch(kruh(r, 40), '#5B79C8', a, 7.4, c, tl=.01, svit=.1) for a, c, r in ((-.9, 3.6, .3), (.7, 2.7, .42), (.2, 4.1, .2), (-.4, 2.5, .17))]
    for i, (b, y, z) in enumerate([('#2B3F86', 7, 1.6), ('#24557F', 6, 1.2), ('#1F6B78', 5, .85)]): f = kopec(y, z, .3, b, i * 2); les(f, y, b, 9 - i, v=(.7, 1.1), mez=1.8, sv='#8FA6E8')
    mrak(-3.7, 6.4, 3.7, .8, ('#4C5EA8', '#6478BE', '#8194D2')); mrak(3.5, 6.6, 4.1, .7, ('#4C5EA8', '#6478BE', '#8194D2')); prkna(-7, 7, -4.5, 4.6, -.14, 21, drevo('#C58248')); arch([(-9, -.6), (9, -.6), (9, -.1), (-9, -.1)], '#2A1712', 0, 4.4); prkna(-9, 9, -4.6, 4.7, -.28, 1, mat('#1E100C'))
    for i in range(15): x = -4.55 + i * .65; arch(ob([(-.2, 0), (.2, 0), (.17, .17), (0, .23), (-.17, .17)], 5), '#F4B529', x, -2.4, -.09, tl=.03); svetlo('POINT', (x, -2.1, .12), 2.6, '#FFC56B', shadow_soft_size=.05)
    zaves(-1, -5.6, -2.55, .6, -.1, 6, n=9, stah=.75); zaves(1, 5.6, 2.55, .6, -.1, 6, n=9, stah=.75)
    for s in (-1, 1): arch(kruh(.12, 24), '#F4B529', s * 4.7, .2, 2.25, tl=.1); arch([(-.9, -.07), (.9, -.07), (.9, .07), (-.9, .07)], '#F4B529', s * 5, .22, 2.25, otoc=s * .25, tl=.08)
    for i in range(12): x = -5.5 + i; arch(ob([(-.52, 1.2), (.52, 1.2), (.5, .3), (.25, .06), (0, 0), (-.25, .06), (-.5, .3)], 6), ['#C6202E', '#B01B2A'][i % 2], x, .1 - (i % 2) * .1, 3.55, tl=.05, hrana='#F4B529')
    svetlo('SPOT', (-3, -4, 8), 900, '#FFE3B0', (27, 0, -28), spot_size=.62, spot_blend=.5, shadow_soft_size=.15); svetlo('SPOT', (3, -4, 8), 900, '#FFD3C4', (27, 0, 28), spot_size=.62, spot_blend=.5, shadow_soft_size=.15); svetlo('POINT', (0, 5.8, 3), 130, '#7F9BFF', shadow_soft_size=1); svetlo('AREA', (0, -8, 6), 420, '#FFDDB8', (52, 0, 0), size=5); den('#DCE0FF', 1.5, '#A5B4FF', .75)

def plot(fn, y, b='#FFF6E3', od=-6, do=6, mez=0, v=1):
    """Dřevěný plot podle terénu."""
    x = od
    while x < do:
        if abs(x) >= mez: arch([(-.055, 0), (.055, 0), (.055, .42), (0, .5), (-.055, .42)], b, x, y, fn(x) - .06, v, tl=.02)
        if abs(x) >= mez and abs(x + .24 * v) >= mez:
            for h in (.14, .32): a, c = fn(x) - .06 + h * v, fn(x + .24 * v) - .06 + h * v; arch([(x - .02, a - .03), (x + .24 * v + .02, c - .03), (x + .24 * v + .02, c + .03), (x - .02, a + .03)], smes(hexa(b), (.4, .25, .1), .12), 0, y + .03, 0, tl=.012)
        x += .24 * v
def dum(x, y, z, v, st, strecha, patra=1, okna=2, svit=0, snih=None, sir=.62):
    """Městský domek se štítem a okenicemi."""
    h = .55 + patra * .5; arch([(-sir, 0), (sir, 0), (sir, h), (0, h + .62), (-sir, h)], st, x, y, z, v, tl=.1)
    for s in (-1, 1): arch([(0, h + .8), (s * (sir + .17), h + .02), (s * (sir + .17), h - .11), (0, h + .64)], strecha, x, y - .13, z, v, tl=.2)
    if snih:
        for s in (-1, 1): arch(ob([(0, h + .92), (s * (sir + .2), h + .1), (s * (sir + .17), h - .01), (0, h + .76)], 3), snih, x, y - .2, z, v, tl=.2)
    arch(ob([(-.13, 0), (.13, 0), (.13, .34), (0, .46), (-.13, .34)], 4), '#7A4526', x, y - .12, z, v, tl=.02); arch(kruh(.1, 24), '#FFE9B0' if not svit else '#FFD671', x, y - .13, z + (h + .26) * v, v, svit=svit)
    for p in range(patra + 1):
        for k in range(okna):
            a = (k - (okna - 1) / 2) * sir * 1.25 / max(1, okna - 1) if okna > 1 else 0; c = .32 + p * .5
            if p == 0 and abs(a) < .25: continue
            if c + .2 > h: continue
            arch(obdel(.11, .15), '#FFD671' if svit else '#9FDCF0', x + a * v, y - .13, z + (c + .05) * v, v, tl=.015, svit=svit)
            for s in (-1, 1): arch(obdel(.045, .16), strecha, x + (a + s * .165) * v, y - .14, z + (c + .05) * v, v, tl=.012)
            if svit: svetlo('POINT', (x + a * v, y - .5, z + (c + .05) * v), 3, '#FFB347', shadow_soft_size=.06)
def obdel(a, b): return [(-a, -b), (a, -b), (a, b), (-a, b)]
def kostel(x, y, z, v, st, st2, strecha, svit=0, snih=None):
    arch([(-.2, 0), (1.35, 0), (1.35, .95), (-.2, .95)], st2, x, y, z, v, tl=.1); arch([(-.2, .9), (1.5, .9), (1.2, 1.55), (-.2, 1.55)], strecha, x, y - .06, z, v, tl=.16)
    if snih: arch(ob([(-.2, 1.42), (1.27, 1.42), (1.2, 1.62), (-.2, 1.62)], 3), snih, x, y - .16, z, v, tl=.12)
    for a in (.35, .72, 1.09): arch(ob([(-.07, .3), (.07, .3), (.07, .62), (0, .74), (-.07, .62)], 4), '#FFD671' if svit else '#8CCFE8', x + a * v, y - .07, z, v, svit=svit)
    arch([(-.38, 0), (.3, 0), (.3, 1.95), (-.38, 1.95)], st, x, y - .15, z, v, tl=.14); arch([(-.48, 1.93), (.4, 1.93), (-.04, 3.1)], strecha, x, y - .2, z, v, tl=.2); arch(kruh(.17, 40), '#FFF9EC', x - .04 * v, y - .31, z + 1.55 * v, v); arch([(-.012, 0), (.012, 0), (.012, .13), (-.012, .13)], '#28304C', x - .04 * v, y - .34, z + 1.55 * v, v); arch([(0, -.012), (.09, -.012), (.09, .012), (0, .012)], '#28304C', x - .04 * v, y - .34, z + 1.55 * v, v)
    arch(ob([(-.12, 0), (.12, 0), (.12, .36), (0, .5), (-.12, .36)], 4), '#7A4526', x - .04 * v, y - .3, z, v); arch(kruh(.06, 20), '#F4B529', x - .04 * v, y - .2, z + 3.13 * v, v, tl=.05)
def statek():
    nebe('#FBD08A'); slunce(-2.7, 3.7, 1.15, ['#FCD99B', '#FDE4B2', '#FFEFCB'], '#FFFBE2', 380); W = ('#FCE3C2', '#FFF0DB', '#FFFAF0'); mrak(3.6, 7.6, 5, 1.1, W); mrak(-6.3, 7.4, 5, .8, W); mrak(6.6, 7.7, 3.7, .7, W)
    f = kopec(7.6, 2, .4, '#C5D98C', 1); les(f, 7.5, '#8DB878', 9, druh=listnac, v=(.5, .8)); f = kopec(6.3, 1.5, .34, '#E9C75E', 3)
    for i in range(26): x = -7 + i * .55; arch([(-.05, -.5), (.05, -.5), (.03, .02), (-.03, .02)], '#D9AF45', x, 6.2, f(x), tl=.01, otoc=x * .04)
    f = kopec(4.9, 1.0, .26, '#9CC95B', 5)
    X, y, z, r = 1.7, 4.4, f(1.7) - .12, '#C8382C'
    for i in range(3): arch([(2.0, 0), (2.62, 0), (2.62, 2.3), (2.0, 2.3)] if not i else [(2.0, .6 * i), (2.62, .6 * i), (2.62, .6 * i + .07), (2.0, .6 * i + .07)], '#E8EEF2' if not i else '#B7C4CE', X, y + .2 - i * .04, z, tl=.06)
    arch(ob([(1.96, 2.28), (2.66, 2.28), (2.6, 2.6), (2.31, 2.78), (2.02, 2.6)], 5), '#8FA3B2', X, y + .1, z, tl=.09)
    arch([(-1.25, 0), (1.25, 0), (1.25, 1.35), (.85, 2.1), (0, 2.6), (-.85, 2.1), (-1.25, 1.35)], r, X, y, z, tl=.14)
    for i in range(9): arch([(-.012, 0), (.012, 0), (.012, 1.35 + (1.25 - abs(-1.1 + i * .275)) * .8), (-.012, 1.35 + (1.25 - abs(-1.1 + i * .275)) * .8)], '#9E2A24', X - 1.1 + i * .275, y - .15, z, tl=.004)
    for s in (-1, 1): arch([(0, 2.76), (s * .95, 2.2), (s * 1.42, 1.32), (s * 1.3, 1.2), (s * .86, 2.03), (0, 2.55)], '#6B4334', X, y - .2, z, tl=.2)
    arch([(-.62, 0), (.62, 0), (.62, 1.06), (-.62, 1.06)], '#FFF6E3', X, y - .17, z, tl=.03); arch([(-.55, 0), (.55, 0), (.55, .99), (-.55, .99)], '#A83027', X, y - .2, z, tl=.03)
    for s in (-1, 1): arch([(s * .02, .04), (s * .09, .04), (s * .53, .95), (s * .46, .95)], '#FFF6E3', X, y - .24, z, tl=.012); arch([(s * .02, .95), (s * .09, .95), (s * .53, .04), (s * .46, .04)], '#FFF6E3', X, y - .25, z, tl=.012)
    arch(kruh(.27, 30), '#FFF6E3', X, y - .17, z + 1.65, tl=.03); okno(X, y - .22, z + 1.65, .19)
    chatka(-2.3, 4.3, f(-2.3) - .1, 1.15, '#D9803A'); listnac(-3.9, 4.2, f(-3.9) - .1, 2, '#5FAE4E', '#8CCB57'); listnac(5, 4, f(5) - .1, 1.8, '#5FAE4E', '#8CCB57')
    f = kopec(2.9, .28, .22, '#7FBF52', 2, .25); plot(f, 2.7, mez=1.4)
    for x, v in ((-3.2, .62), (-2.45, .5), (3.3, .66)):
        for k, (r2, b) in enumerate(((1, '#D9A53C'), (.74, '#EBC05A'), (.48, '#D9A53C'), (.22, '#F3D37C'))): arch(kruh(.62 * r2, 50), b, x, 2.3 - k * .07, f(x) + .5 * v, v, tl=.05 if k else .22)
    f = kopec(1.1, -.2, .18, '#9BD05A', 4, .3); zahon(f, 1, 22, ['#F2503A', '#FFF9EC', '#7F8CF5'])
    for i in range(9): x = -4.7 + i * 1.17 + R(-.2, .2); (abs(x) > 1.6) and [arch(ob([(-.12, 0), (.12, 0), (.16, .3), (0, .56), (-.16, .3)], 5), '#F5B92E', x, .6, f(x) + .62, .9, tl=.02), arch(kruh(.3, 40), '#F5B92E', x, .62, f(x) + .85, tl=.02), [arch(ob([(0, .16), (.075, .28), (0, .44), (-.075, .28)], 4), V(['#FFC93C', '#F7A928']), x, .6 - u * .004, f(x) + .85, tl=.006, otoc=u * math.tau / 13) for u in range(13)], arch(kruh(.17, 30), '#6B4334', x, .52, f(x) + .85, tl=.04), arch([(-.03, -.3), (.03, -.3), (.03, .7), (-.03, .7)], '#3F8F4A', x, .66, f(x), tl=.01)]
    kopec(-.7, -.85, .13, '#B9DE68', 1, .35); listy(['#4E9A45', '#3B8450', '#7FBF52']); den('#FFE9C0', 3.1, '#C9D8FF')
def leknin(x, y, z, v, kvet=None):
    arch(ob([(-.42, 0), (-.2, .13), (.12, .14), (.42, .02), (.2, -.12), (-.18, -.13)], 6), V(['#3FA35C', '#2F9152', '#58B862']), x, y, z, v, tl=.02)
    if kvet:
        for u in range(7): arch(ob([(0, 0), (.09, .16), (0, .34), (-.09, .16)], 4), kvet, x, y - .04 - .006 * abs(u - 3), z + .05 * v, v, tl=.008, otoc=(u - 3) * .42)
        arch(kruh(.07, 16), '#FFC93C', x, y - .1, z + .13 * v, v)
def rakos(x, y, z, v):
    for k in range(5): h = R(.8, 1.35); q = R(-.12, .12); arch([(-.014, 0), (.014, 0), (.014 + q, h), (-.01 + q, h)], '#3F8F4A', x + (k - 2) * .12 * v, y - k * .02, z, v, tl=.006); arch(ob([(-.045 + q, h), (.045 + q, h), (.045 + q, h + .26), (q, h + .31), (-.045 + q, h + .26)], 4), '#7A4526', x + (k - 2) * .12 * v, y - k * .02 - .01, z, v, tl=.03)
    travina(x, y - .1, z, v * .9, ['#3F8F4A', '#58B862', '#7CCB5A'])
def kachna(x, y, z, v, b, hl, s=1):
    q = lambda p: ob([(a * s, c) for a, c in p], 5); arch(q([(-.42, .02), (-.5, .26), (-.2, .2), (.12, .2), (.34, .1), (.28, -.1), (-.3, -.1)]), b, x, y, z, v, tl=.06); arch(q([(-.3, .02), (-.1, .16), (.14, .1), (.02, -.03)]), smes(hexa(b), (0, 0, 0), .16), x, y - .07, z, v, tl=.02); arch(kruh(.15, 30), hl, x + s * .26 * v, y - .03, z + .33 * v, v, tl=.05); arch(q([(.36, .37), (.55, .31), (.37, .26)]), '#F5A822', x, y - .02, z, v, tl=.03); arch(kruh(.022, 14), '#1a2138', x + s * .31 * v, y - .1, z + .37 * v, v)
def rybnik():
    nebe('#A6E0E8'); slunce(2.6, 4.2, 1, ['#B9E7E6', '#D0EFE2', '#E8F6DC'], '#FFF4B8', 300); mrak(-3.8, 7.6, 4.8, 1.2); mrak(5.9, 7.6, 5.1, .8)
    f = kopec(8, 2.1, .4, '#9FD8C0', 1); les(f, 7.9, '#76BFA0', 10, druh=listnac, v=(.6, .9)); f = kopec(6.7, 1.6, .3, '#74C48C', 4); les(f, 6.6, '#4FA878', 9, v=(.7, 1.1), mez=1.5); f = kopec(5.6, 1.2, .2, '#8ED07A', 2, .2); chatka(-1.9, 5.4, f(-1.9) - .1, 1, '#2F7FB5'); [listnac(x, 5.3, f(x) - .1, v, '#4FA65B', '#8CCB57') for x, v in ((-3.5, 1.7), (3.3, 1.6), (4.8, 2), (-5.2, 2))]
    for i, (b, y, z) in enumerate([('#4FB3C9', 5, .98), ('#3FA3C0', 4.2, .72), ('#5FC0CF', 3.4, .45), ('#46AFC6', 2.6, .16), ('#6CCBD4', 1.8, -.14)]): vlna(y, z, b, i * .31, .9, .05, '#C9F1EE')
    # vrba nad vodou
    x, y, z = -4.4, 2.9, .2; arch(ob([(-.3, 0), (.34, 0), (.18, 1), (.42, 2.1), (.12, 2.2), (-.1, 1.2)], 5), '#7A5236', x, y, z, 1.25, tl=.1)
    for i in range(26): a = -1.9 + i * .155; h = 2.95 - .22 * a * a; L = R(1.1, 2.3); arch(ob([(-.07, 0), (.07, 0), (.12, -L * .5), (.02, -L), (-.08, -L * .5)], 4), V(['#7CC04C', '#A8D85A', '#5FAE4E', '#94CE54']), x + .3 + a * 1.05, y - .12 - (i % 4) * .1, z + h * 1.1, tl=.008, otoc=a * .05)
    m = drevo('#B98152'); [arch(obdel(.05, .55), '#7A4F32', 2.3 + k * .62, 1.6 + (k % 2) * .5, -.25, tl=.06) for k in range(5)]; prkna(2.05, 5.6, 1.45, 2.4, .27, 10, m)
    kachna(-.7, 2.4, .42, .8, '#FFF9EC', '#FFF9EC'); kachna(.75, 3.2, .66, .62, '#B98A5A', '#2F8F6B', -1); [kachna(-1.75 - i * .42, 2.3, .35, .4, '#FFD95E', '#FFD95E') for i in range(3)]
    for a, yy, zz, v, k in ((1.35, 2.4, .22, .8, '#F57FB0'), (.3, 1.7, -.02, 1, '#FFF9EC'), (-1.5, 1.65, -.04, 1.05, '#F57FB0'), (1.7, 1.6, -.06, .9, None), (-.6, 1.72, -.03, .75, None), (-2.6, 2.4, .2, .8, None)): leknin(a, yy, zz, v, k)
    f = kopec(.7, -.5, .16, '#5DB564', 1, .35); [rakos(x, .8, f(x) - .1, v) for x, v in ((-4.1, 1.5), (-3.3, 1.2), (3.2, 1.25), (4.1, 1.55), (-2.4, .85))]; zahon(f, .55, 18, ['#FFC93C', '#FFF9EC', '#8E9BFF']); kopec(-.8, -.92, .12, '#8CD062', 3, .35); listy(['#1F7F5A', '#2F9A5E', '#3FA35C']); den('#FFF6DC', 3.1, '#BFE6FF')
def zima():
    nebe('#2C3A7E'); [arch(kruh(6.4 - i * 1.25, 90), b, -2.6, 9.2 - i * .2, 3.8, svit=.1) for i, b in enumerate(['#364690', '#4254A2', '#5266B4', '#667CC6'])]; arch(kruh(.85, 90), '#FFF4CF', -2.6, 7.9, 4.1, svit=2.4); svetlo('POINT', (-2.6, 6.6, 4.1), 260, '#D6DEFF', shadow_soft_size=.6)
    for i in range(30): hvezda(R(-6.5, 6.5), R(7, 8), R(3.2, 5.8), R(.05, .13), '#FFFBE6', False, 2.4)
    for x, y, z, v, b in ((3.7, 7.2, .8, 2, '#5468AE'), (.6, 7, .7, 1.7, '#4A5CA2'), (-5.3, 6.9, .6, 1.8, '#4A5CA2')): hora(x, y, z, v, b, '#D5DEFA')
    f = kopec(6, 1.45, .26, '#9FB2E6', 1); les(f, 5.9, '#40589C', 12, v=(.8, 1.2), sv='#8FA6E8', snih='#E3EAFF'); f = kopec(4.6, .85, .16, '#BCCBF2', 3)
    kostel(.55, 4.4, f(.6) - .1, .92, '#F2E3D2', '#DCC6BC', '#A83A46', 5, '#F4F7FF'); dum(-1.65, 4.2, f(-1.65) - .12, .86, '#E89A5A', '#7A3A3A', 1, 2, 5, '#F4F7FF'); dum(-3.05, 4, f(-3) - .1, .95, '#5F9FC8', '#3F3A62', 1, 2, 5, '#F4F7FF'); dum(3.05, 4.1, f(3) - .1, .9, '#D9695A', '#5E3440', 1, 2, 5, '#F4F7FF'); dum(4.55, 3.9, f(4.5) - .1, 1, '#8FBF7A', '#4A4668', 1, 2, 5, '#F4F7FF')
    lampiony(-4.6, 2.5, -.6, 2.9, 3.2, 9, .35, 5); lampiony(-.6, 2.9, 4.8, 2.5, 3.2, 11, .4, 5); f = kopec(2.9, .2, .14, '#D5DFFA', 2)
    arch(ob([(-2.9, .2), (-1.2, .36), (1.4, .34), (3, .16), (1.8, -.06), (-1.7, -.04)], 7), '#8CC4E8', 0, 2.6, 0, tl=.03); arch(ob([(-2.3, .2), (-.9, .29), (.2, .27), (-.7, .18)], 6), '#C6E6F7', 0, 2.55, 0, tl=.01); arch(ob([(.6, .08), (1.8, .15), (2.4, .1), (1.4, .02)], 6), '#C6E6F7', 0, 2.55, 0, tl=.01)
    x, z = 3.05, .15
    for r, h in ((.4, .34), (.3, .92), (.21, 1.36)): arch(kruh(r, 40), '#F8FAFF', x, 1.9 - h * .1, z + h, tl=.1)
    arch([(0, 1.35), (.34, 1.3), (0, 1.27)], '#F0872B', x, 1.62, z, tl=.02); [arch(kruh(.032, 12), '#28304C', x + a, 1.6, z + c) for a, c in ((-.08, 1.44), (.08, 1.44), (0, 1.05), (0, .9), (0, .74))]; arch([(-.28, 1.13), (.28, 1.13), (.28, 1.22), (-.28, 1.22)], '#2F9A97', x, 1.66, z, tl=.09); arch([(-.27, 1.52), (.27, 1.52), (.16, 1.57), (.14, 1.82), (-.14, 1.82), (-.16, 1.57)], '#28304C', x, 1.66, z, tl=.08)
    f = kopec(1.5, -.4, .14, '#E6ECFD', 5); smrk(-3.9, 1.3, f(-3.9) - .1, 2.4, '#235A72', '#2F7486', '#F4F7FF'); smrk(-2.9, 1.1, f(-2.9) - .1, 1.4, '#235A72', '#2F7486', '#F4F7FF'); smrk(4.3, 1.2, f(4.3) - .1, 2.6, '#235A72', '#2F7486', '#F4F7FF'); kopec(-.2, -.85, .12, '#F4F7FF', 2); kopec(-1.2, -1.05, .1, '#FFFFFF', 4)
    for _ in range(100): arch(kruh(R(.018, .045), 10), '#FFFFFF', R(-5.5, 5.5), R(-2, 5), R(-.6, 5.2), tl=.004, svit=.5)
    listy(['#1B2E62', '#24407A', '#17264F']); den('#C6D2FF', 1.7, '#8FA2F5', .6)
def vesnice():
    nebe('#7CC8EE'); slunce(-3.6, 4.7, .85, ['#93D2EF', '#B0DFF0', '#D3EDEB'], '#FFE98A', 260); mrak(1.4, 7.7, 5.3, 1.1); mrak(5.8, 7.5, 4.5, .9); mrak(-6.6, 7.6, 3.7, .7)
    f = kopec(8, 2.3, .5, '#A5DDB8', 1); les(f, 7.9, '#7CC49A', 10, v=(.4, .7)); f = kopec(6.8, 1.8, .4, '#87CF86', 3); [arch(ob([(-1, 0), (-.7, .32), (.4, .42), (1.1, .1), (.6, -.1)], 5), b, x, 6.6, f(x) - .35, 1.1, tl=.02) for x, b in ((-4.4, '#E9CB62'), (-2.2, '#B5DE6E'), (3.6, '#E9CB62'), (5.4, '#C6E67A'))]
    f = kopec(5.4, 1.25, .2, '#6FC06C', 5); D = [(-4.6, .9, '#F5B24E', '#B5402E', 1), (-3.3, .95, '#7FC3E0', '#3F5E9A', 1), (3.1, .95, '#F28A8A', '#8E3A4A', 1), (4.4, 1, '#B7D77A', '#A8552E', 1), (-5.9, .9, '#FFF1D6', '#2F8F7A', 1), (5.7, .9, '#FFF1D6', '#B5402E', 1)]; [dum(x, 5.1 - (i % 2) * .2, f(x) - .12, v, a, b, p) for i, (x, v, a, b, p) in enumerate(D)]
    kostel(-.3, 5.1, f(0) - .1, 1.05, '#FFF6E3', '#F7E3C4', '#C8382C'); f = kopec(3.9, .62, .16, '#8AD06A', 2, .2); [dum(x, 3.6, f(x) - .12, v, a, b, 1) for x, v, a, b in ((-2.35, .95, '#F7D46A', '#C8502E'), (2.25, .92, '#9FA8EC', '#4A4A8E'))]; [listnac(x, 3.5, f(x) - .1, v, '#3F9E5C', '#8CCB57') for x, v in ((-3.9, 1.35), (3.85, 1.45), (-5.2, 1.6), (5.2, 1.6))]
    # cesta k náměstí
    arch(ob([(-.28, .74), (.28, .74), (.5, .3), (.25, -.1), (1.5, -1), (-1.2, -1), (-.6, -.1), (-.12, .3)], 7), '#F1DDB4', 0, 3.3, 0, tl=.02)
    f = kopec(2.2, .02, .16, '#6CC26A', 4, .3); plot(f, 2, mez=1.35); arch(ob([(-.8, -.2), (.9, -.2), (.55, .1), (.18, .24), (-.35, .24), (-.62, .08)], 6), '#F1DDB4', 0, 1.95, .02, tl=.05)
    arch(kruh(.42, 40, sx=1, sz=.42), '#B9C2CE', 0, 2.3, .52, tl=.24); arch(kruh(.34, 40, sx=1, sz=.42), '#6CC8E0', 0, 2, .56, tl=.03); [arch(ob([(0, 0), (s * .12, .42), (s * .3, .5), (s * .36, .1), (s * .28, .38), (s * .13, .34)], 4), '#D3F2FA', 0, 1.95, .56, tl=.01) for s in (-1, 1)]
    f = kopec(.8, -.42, .16, '#8FD35E', 1, .3); zahon(f, .7, 34, ['#F2503A', '#FFC93C', '#FFF9EC', '#B06BE0', '#F57FB0'], q=(.25, .5)); kopec(-.8, -.92, .12, '#B2E26A', 3, .35); listy(['#2B9A52', '#1F8450', '#54B45A']); den()
def vez(x, y, z, v, s, h, st, strecha=None, prapor=None):
    """Hradní věž: s je poloviční šířka, h výška."""
    pulka([(0, 0), (s, 0), (s * .94, h), (0, h)], x, y, z, v, [st, smes(hexa(st), (.3, .3, .5), .12)], 10); w = s * 1.22; pulka([(0, h), (w, h + .06), (w, h + .3), (0, h + .3)], x, y - .02, z, v, [smes(hexa(st), (1, 1, 1), .2)], 10)
    for i in range(5): a = -w + i * w / 2; arch(obdel(.055, .09), smes(hexa(st), (1, 1, 1), .25), x + a * v * .94, y - .06 - (w - abs(a)) * v, z + (h + .37) * v, v, tl=.05)
    if strecha: pulka([(0, h + .28), (w * 1.02, h + .3), (.04, h + 1.35), (0, h + 1.38)], x, y - .03, z, v, [strecha, smes(hexa(strecha), (0, 0, .1), .2)], 10)
    if prapor: q = h + (1.36 if strecha else .3); arch([(-.012, q - .05), (.012, q - .05), (.012, q + .55), (-.012, q + .55)], '#7A4526', x, y - .05, z, v); arch(ob([(.01, q + .54), (.25, q + .5), (.52, q + .42), (.3, q + .36), (.01, q + .26)], 4), prapor, x, y - .07, z, v, tl=.012, svisle=.2)
    for c in (h * .45, h * .78): okno(x, y - s * v - .05, z + c * v, .055 * v)
def hrad():
    nebe('#F2A7B8'); slunce(3.1, 3.7, 1.05, ['#F5B4BE', '#F8C6C4', '#FBDACB'], '#FFF3C8', 360); W = ('#F6C3CE', '#FAD9DE', '#FFF1F0'); mrak(-4.6, 7.6, 4.8, 1.2, W); mrak(6.3, 7.7, 5, .8, W); mrak(-.2, 7.9, 5.7, .7, W); mrak(5.2, 7.2, 2.6, .8, W)
    for x, y, z, v, b in ((-5, 7.3, .8, 1.7, '#B98BB8'), (4.8, 7.2, .7, 1.8, '#B98BB8')): hora(x, y, z, v, b, '#FBE3E6')
    f = kopec(6.4, 1.3, .35, '#A98AB5', 2); les(f, 6.3, '#7F6FA6', 10, v=(.7, 1.1), sv='#D8A6C8')
    # skála pod hradem
    for k, (b, d) in enumerate((('#6E5E8E', 0), ('#8272A2', .3), ('#9786B4', .62))): arch([(-3.2 + d, -1), (-2.6 + d * .8, .75 - d * .3), (-2.1 + d * .6, 1.2 - d * .45), (-1.5, 1.55 - d * .6), (1.4, 1.6 - d * .6), (2 - d * .6, 1.15 - d * .45), (2.7 - d * .8, .7 - d * .3), (3.3 - d, -1)], b, -.1, 5.4 - k * .18, 0, tl=.07)
    y, z, st = 5, 1.42, '#EFE3EE'; arch([(-1.5, 0), (1.4, 0), (1.4, 1), (-1.5, 1)], st, 0, y, z, tl=.12); [arch(obdel(.085, .09), '#FBF4F8', -1.42 + i * .255, y - .05, z + 1.07, tl=.09) for i in range(12)]
    arch([(-.62, .9), (.58, .9), (.58, 2), (-.62, 2)], '#E3D3E4', 0, y + .3, z, tl=.1); [arch(obdel(.08, .09), '#FBF4F8', -.55 + i * .215, y + .22, z + 2.08, tl=.08) for i in range(6)]
    vez(-1.55, y - .05, z - .1, 1, .36, 1.75, st, '#C8383E', '#FFC93C'); vez(1.45, y - .05, z - .1, 1, .36, 1.5, st, '#C8383E', '#58B8D0'); vez(-.55, y + .35, z, 1, .28, 2.6, '#E8DAEA', '#7E4AA8', '#F2503A'); vez(.62, y + .3, z, 1, .24, 2.15, '#E8DAEA', '#7E4AA8')
    arch(ob([(-.36, 0), (.36, 0), (.36, .5), (0, .82), (-.36, .5)], 5), '#FBF4F8', 0, y - .1, z, tl=.05); arch(ob([(-.27, 0), (.27, 0), (.27, .46), (0, .72), (-.27, .46)], 5), '#5E3A2B', 0, y - .15, z, tl=.03); [arch([(-.012, 0), (.012, 0), (.012, .6), (-.012, .6)], '#2B2338', a, y - .19, z, tl=.01) for a in (-.16, 0, .16)]; okno(-.05, y + .1, z + 1.5, .13)
    # cesta serpentinou k bráně
    arch(ob([(-.22, 1.45), (.24, 1.45), (.8, 1.1), (.4, .85), (-.5, .62), (-.25, .4), (1.2, 0), (-.6, 0), (-1, .4), (-1.15, .7), (.1, 1), (.3, 1.12)], 6), '#F3DCC0', 0, 4.75, 0, tl=.02)
    f = kopec(4, .5, .2, '#5FA88A', 1, .2); les(f, 3.9, '#3F8478', 9, v=(1, 1.6), mez=1.5, sv='#B9D88A'); f = kopec(2.7, .1, .18, '#6DBB78', 4, .3); [listnac(x, 2.5, f(x) - .1, v, b, c) for x, v, b, c in ((-3.8, 1.7, '#D9688A', '#F29AB0'), (3.8, 1.8, '#D9688A', '#F29AB0'), (-5.1, 1.5, '#8E5AB0', '#B98BD0'), (5.2, 1.5, '#8E5AB0', '#B98BD0'))]
    # most přes potok
    arch(ob([(-6, -.3), (-2, -.12), (0, -.2), (2.4, -.1), (6, -.3), (6, -.7), (-6, -.7)], 7), '#7FC8E8', 0, 1.9, 0, tl=.04); arch(ob([(-1, -.42), (-.8, -.06), (0, .14), (.8, -.06), (1, -.42), (.55, -.42), (.36, -.18), (0, -.08), (-.36, -.18), (-.55, -.42)], 5), '#CDBBD2', 0, 1.6, 0, tl=.3)
    f = kopec(.7, -.55, .14, '#8AD07A', 1, .3); zahon(f, .6, 30, ['#F57FB0', '#FFF9EC', '#B06BE0', '#FFC93C'], q=(.25, .48)); kopec(-.8, -.95, .12, '#B2E08A', 3, .35); listy(['#7E3F78', '#9A5490', '#5F2F66']); den('#FFE6D2', 3, '#C9B9FF')
def stan(x, y, z, v, b, b2, svit=0):
    arch([(-1, 0), (1, 0), (0, 1.35)], b, x, y, z, v, tl=.1)
    for i in range(3): a = .25 + i * .27; arch([(-a - .06, 0), (-a + .04, 0), (0, 1.35 * (1 - .02)), (0, 1.35)], b2, x, y - .12, z, v, tl=.01); arch([(a + .06, 0), (a - .04, 0), (0, 1.35 * (1 - .02)), (0, 1.35)], b2, x, y - .12, z, v, tl=.01)
    arch([(-.34, 0), (.34, 0), (0, 1.02)], '#FFC46B' if svit else '#3A2A3E', x, y - .15, z, v, tl=.01, svit=svit); [arch(ob([(s * .02, 1.03), (s * .36, 0), (s * .52, .02), (s * .3, .5)], 4), b2, x, y - .2, z, v, tl=.02) for s in (-1, 1)]; arch([(-.02, 1.3), (.02, 1.3), (.02, 1.55), (-.02, 1.55)], '#7A4526', x, y - .1, z, v); arch([(.02, 1.55), (.26, 1.47), (.02, 1.38)], '#FFC93C', x, y - .12, z, v)
    if svit: svetlo('POINT', (x, y - .7, z + .35 * v), 16, '#FFB347', shadow_soft_size=.15)
def tabor():
    nebe('#141F52'); [arch(kruh(6 - i * 1.15, 90), b, 2.7, 9.2 - i * .2, 3.9, svit=.1) for i, b in enumerate(['#1C2A66', '#26367A', '#32458E', '#4258A4'])]; arch(kruh(.72, 80), '#FFF0C2', 2.7, 8, 4.25, svit=2.6); arch(kruh(.62, 80), '#4258A4', 3, 7.85, 4.42, svit=.1)
    for i in range(44): hvezda(R(-6.8, 6.8), R(7, 8), R(2.7, 5.9), R(.04, .13), '#FFFBE6', False, 2.6)
    arch([(-.02, 0), (1.5, .04), (1.5, .07), (-.02, .1)], '#FFFBE6', -3.7, 7.4, 4.9, otoc=-.45, svit=2, tl=.01); hvezda(-3.7, 7.35, 4.95, .17, '#FFF6CF', False, 4)
    for x, y, z, v, b in ((-4.4, 7.2, .8, 1.8, '#25366E'), (-.6, 7.1, .7, 1.5, '#2C3F7C'), (5.2, 7, .7, 1.6, '#25366E')): hora(x, y, z, v, b, '#7C92CE')
    f = kopec(6.2, 1.25, .2, '#1D3A62', 1); les(f, 6.1, '#1F4468', 14, v=(.8, 1.2), sv='#4F7CA8'); [vlna(y, z, b, i * .3, .9, .04, '#8FB8E8') for i, (b, y, z) in enumerate([('#2F5C9A', 5.4, 1), ('#28508C', 4.7, .78)])]; arch(ob([(-.5, .02), (0, .12), (.5, 0), (.1, -.1)], 5), '#FFF0C2', 2.5, 4.5, .92, svit=.8, tl=.01)
    f = kopec(4, .58, .18, '#22596A', 3, .2); les(f, 3.9, '#1C4C62', 10, v=(1.5, 2.3), mez=2.9, sv='#4F8C9A'); stan(-2.35, 3.4, f(-2.35) - .08, 1.15, '#E2622E', '#F7C15A', 3.2); stan(2.45, 3.4, f(2.45) - .08, 1.05, '#2F8FA0', '#BDEBE0', 3.2); lampiony(-3.7, 2.55, 0, 2.95, 3, 9, .3, 5); lampiony(0, 2.95, 3.8, 2.5, 3, 9, .3, 5)
    f = kopec(2.3, .05, .1, '#2C6E66', 2, .3); y, z = 1.7, .02
    for a, r in ((-.5, .3), (.5, -.3), (0, .1)): arch(obdel(.62, .085), '#7A4A2C', a * .25, y - .1 - abs(a) * .1, z + .16, otoc=r, tl=.09); [arch(kruh(.085, 20), '#E0B07A', a * .25 + s * .62 * math.cos(r), y - .2 - abs(a) * .1, z + .16 - s * .62 * math.sin(r), tl=.03) for s in (-1, 1)]
    P = [(0, -.02), (.36, .1), (.42, .42), (.24, .62), (.26, .88), (.06, .74), (-.02, 1.22), (-.2, .82), (-.32, .66), (-.42, .36), (-.34, .08)]
    for k, (m, b, sv) in enumerate(((1, '#F2502A', 3), (.76, '#FF8C2E', 4.5), (.52, '#FFC23D', 6.5), (.28, '#FFF1B0', 9))): arch(ob([(a * m, c * m) for a, c in P], 5), b, 0, y - .3 - k * .06, z + .2, 1.15, svit=sv, tl=.012)
    svetlo('POINT', (0, y - .7, z + .8), 150, '#FF9A3D', shadow_soft_size=.35); svetlo('POINT', (0, y + .4, z + .9), 60, '#FF8A3D', shadow_soft_size=.3)
    for i in range(9): a = math.pi * i / 8; kamen(math.cos(a) * .95, y - .1 - math.sin(a) * .55, z - .06 - .16 * math.sin(a), .24 + .05 * (i % 3), '#7A7488')
    for i in range(26): hvezda(R(-.8, .8), y - R(0, .5), z + R(1.4, 3.2), R(.018, .04), '#FFB34D', False, 8)
    for x, r in ((-2, .1), (2, -.12)): arch(obdel(.6, .15), '#8A5834', x, 1.35, f(x) + .1, otoc=r, tl=.13); arch(kruh(.15, 24), '#E0B07A', x - (.6 if x > 0 else -.6), 1.2, f(x) + .1 + (.06 if 1 else 0), tl=.03)
    f = kopec(.4, -.6, .14, '#2F8268', 1, .35); zahon(f, .3, 20, ['#8E9BFF', '#FFF9EC', '#F57FB0']); smrk(-4, .6, f(-4) - .1, 2.5, '#184A56', '#226270'); smrk(4.1, .5, f(4.1) - .1, 2.6, '#184A56', '#226270'); [arch(kruh(.035, 12), '#E8FF8A', R(-4, 4), R(0, 3), R(-.2, 2.2), svit=9, tl=.004) for _ in range(22)]; kopec(-.9, -.98, .1, '#3E9A72', 3, .35); listy(['#0F2F4A', '#143A56', '#0C2540']); den('#AEBBFF', 1.05, '#6F86E8', .45)

VSE = [plaz, molo, majak, koraly, ostrov, nocplaz, louka, haj, houby, podzim, hory, divadlo, jeviste, statek, rybnik, zima, vesnice, hrad, tabor]
if __name__ == '__main__':
    kdo, kam = sys.argv[1:3]; w = int(sys.argv[3]) if len(sys.argv) > 3 else 1600; vz = int(sys.argv[4]) if len(sys.argv) > 4 else 56
    for i, f in enumerate(VSE):
        if kdo != 'vse' and f.__name__ not in kdo.split(','): continue
        random.seed(11 + i); nova(w, round(w * 9 / 16), vz); f(); kamera((0, -11.5, 2.1), (0, 0, 1.75), 47, 1.1, 12.5); t = time.time(); uloz(f'{kam}/{f.__name__}.png'); print('HOTOVO', f.__name__, round(time.time() - t), 's', flush=True)
