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
