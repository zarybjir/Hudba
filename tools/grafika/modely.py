"""Skutečné modely k výkladu: ukulele, klaviatura, materiály. Jednotka je 10 cm."""
from papir import *
from ruka import *
def hmota(barva, drsnost=.5, lak=0.0, kov=0.0, sss=0.0, svit=0.0):
    k = ('h', barva, drsnost, lak, kov, sss, svit)
    if k in MAT: return MAT[k]
    m = bpy.data.materials.new('hmota'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; b = (*hexa(barva), 1); p.inputs['Base Color'].default_value = b; p.inputs['Roughness'].default_value = drsnost; p.inputs['Metallic'].default_value = kov; p.inputs['Coat Weight'].default_value = lak; p.inputs['Coat Roughness'].default_value = .12
    if sss: p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Radius'].default_value = (.12, .045, .02); p.inputs['Subsurface Scale'].default_value = .6
    if svit: p.inputs['Emission Color'].default_value = b; p.inputs['Emission Strength'].default_value = svit
    MAT[k] = m; return m
def drevo(svetla, tmava, hustota=9.0, lak=.35, osa=0):
    """Léta dřeva natažená podél osy."""
    k = ('d', svetla, tmava, hustota, lak, osa)
    if k in MAT: return MAT[k]
    m = bpy.data.materials.new('drevo'); m.use_nodes = True; t = m.node_tree; n = t.nodes; l = t.links.new; p = n['Principled BSDF']; c = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = tuple(.35 if i == osa else hustota for i in range(3)); l(c.outputs['Object'], mp.inputs[0])
    a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 1.0; a.inputs['Detail'].default_value = 6; a.inputs['Distortion'].default_value = .6; l(mp.outputs[0], a.inputs['Vector'])
    f = n.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 7; f.inputs['Detail'].default_value = 3; l(mp.outputs[0], f.inputs['Vector']); x = n.new('ShaderNodeMix'); x.inputs[0].default_value = .3; l(a.outputs[0], x.inputs[2]); l(f.outputs[0], x.inputs[3])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[0].color = (*hexa(tmava), 1); r.color_ramp.elements[1].position = .64; r.color_ramp.elements[1].color = (*hexa(svetla), 1); l(x.outputs[0], r.inputs[0]); l(r.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .5; p.inputs['Coat Weight'].default_value = lak; p.inputs['Coat Roughness'].default_value = .2; MAT[k] = m; return m
KUZE = lambda: hmota('#EDB28C', .52, sss=.22)
class Skupina(list):
    def pridej(s, o): s.append(o); return o
    def umisti(s, M):
        bpy.context.view_layer.update()
        for o in s: o.matrix_world = M @ o.matrix_world
        return s
def objekt(me, m, hladka=False):
    me.materials.append(m); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o)
    if hladka: [setattr(f, 'use_smooth', True) for f in me.polygons]
    return o
def deska(obrys, z0, z1, m, obl=.02, diry=(), dovnitr=True):
    """Obrys v rovině XY vytažený od z0 do z1 se zaoblenou hranou."""
    c = bpy.data.curves.new('d', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(1e-4, (z1 - z0) / 2 - obl); c.bevel_depth = obl; c.bevel_resolution = 3; c.offset = -obl if dovnitr else 0
    for t in (obrys, *diry):
        s = c.splines.new('POLY'); s.points.add(len(t) - 1); s.use_cyclic_u = True
        for q, (a, b) in zip(s.points, t): q.co = (a, b, 0, 1)
    o = bpy.data.objects.new('d', c); bpy.context.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear(); q = objekt(me, m); q.location.z = (z0 + z1) / 2
    for f in me.polygons: f.use_smooth = abs(f.normal.z) < .999
    return q
def valec(a, b, r, m, r2=None, n=24):
    a, b = Vector(a), Vector(b); d = b - a; bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length); o = bpy.context.object; o.data.materials.append(m); o.matrix_world = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); [setattr(f, 'use_smooth', len(f.vertices) == 4) for f in o.data.polygons]; return o
def koule(c, r, m, tvar=(1, 1, 1), seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg * 3 // 5, radius=1, location=c); o = bpy.context.object; o.scale = tuple(r * v for v in tvar); o.data.materials.append(m); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; return o
def trubka(body, r, m, polomery=None):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 10; c.use_fill_caps = True; s = c.splines.new('NURBS'); s.points.add(len(body) - 1); s.use_endpoint_u = True; s.order_u = 3; c.resolution_u = 16
    for i, (q, b) in enumerate(zip(s.points, body)): q.co = (*b, 1); q.radius = polomery[i] if polomery else 1
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def obdelnik(x0, x1, y0, y1, r=0.0):
    if not r: return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    return [(cx + r * math.cos(u + i * math.pi / 12), cy + r * math.sin(u + i * math.pi / 12)) for cx, cy, u in ((x1 - r, y0 + r, -math.pi / 2), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, math.pi / 2), (x0 + r, y0 + r, math.pi)) for i in range(7)]

# ── Ukulele: nultý pražec v počátku, +X ke kobylce, +Y ke struně A, +Z z přední desky ──
# NAS: míry nástroje, se kterým scéna pracuje. n = počet strun, roz = rozteč u nultého pražce a u kobylky, m = zmenšení (dětská kytara).
MENZURA = 3.46
UKULELE = dict(jm='uke', menzura=MENZURA, n=4, roz=(.097, .137), vys=(.062, .035), krk=.178, hloubka=.2, m=1)
KYTARA = dict(jm='kytara', menzura=6.3, n=6, roz=(.0745, .105), vys=(.066, .05), krk=.232, hloubka=.215, m=1)
NAS = dict(UKULELE)
def nastroj(jaky, m=1): NAS.update(jaky); NAS.update(m=m); return NAS
prazec = lambda n: NAS['m'] * NAS['menzura'] * (1 - 2 ** (-n / 12))
def struna(i, x):
    """Místo na struně i (0 = nejblíž k očím) ve vzdálenosti x od nultého pražce."""
    m = NAS['m']; u = x / (NAS['menzura'] * m); return Vector((x, m * (i - (NAS['n'] - 1) / 2) * (NAS['roz'][0] + (NAS['roz'][1] - NAS['roz'][0]) * u), m * (NAS['vys'][0] + NAS['vys'][1] * u)))
def stisk(i, n): return struna(i, prazec(n) - min(.07, (prazec(n) - prazec(n - 1)) * .34)) + Vector((0, 0, -.02))
def ukulele(telo=('#E9A85C', '#B96F2C'), kolicky='#F6EEDC', struny=None):
    g = Skupina(); P = g.pridej; hneda = drevo('#8A5230', '#5A2F18', 12, .3); hmat = drevo('#5B3522', '#321A10', 16, .25); kov = hmota('#D8DCE2', .25, kov=1.0); bila = hmota('#FBF4E2', .35, .3); vrch = drevo(*telo, 11, .5)
    pul = [(1.72, 0), (1.73, .3), (1.84, .52), (2.1, .625), (2.38, .58), (2.63, .5), (2.9, .58), (3.2, .78), (3.52, .87), (3.85, .8), (4.08, .55), (4.17, .25), (4.18, 0)]
    o = hladce(pul + [(x, -y) for x, y in pul[-2:0:-1]], 10); dira = [(2.33 + .265 * math.cos(-i / 64 * math.tau), .265 * math.sin(-i / 64 * math.tau)) for i in range(64)]
    P(deska(o, -.62, -.1, drevo('#A8622F', '#6E3A18', 10, .5), .05)); P(deska([(2.93 + (x - 2.93) * 1.012, y * 1.02) for x, y in o], -.1, -.055, bila, .012)); P(deska(o, -.06, -.02, vrch, .012, [dira])); P(deska([(2.33 + .28 * math.cos(i / 48 * math.tau), .28 * math.sin(i / 48 * math.tau)) for i in range(48)], -.056, -.05, hmota('#24120A', .9), .001))
    for r, b, t in ((.31, '#5A2F18', .012), (.345, '#1F9A97', .016), (.38, '#5A2F18', .012)):
        bpy.ops.mesh.primitive_torus_add(location=(2.33, 0, -.021), major_radius=r, minor_radius=t, major_segments=72); q = bpy.context.object; q.scale.z = .35; q.data.materials.append(hmota(b, .4, .3)); P(q)
    # krk: zaoblený zespodu
    v, f = [], []; N = 14
    for x, w, h in ((-.06, .178, .2), (.3, .186, .2), (1.55, .215, .22), (1.72, .23, .34), (1.86, .235, .5)):
        for i in range(N + 1): u = math.pi * i / N; v.append((x, w * math.cos(u), .0 - h * math.sin(u) ** .8))
    for k in range(4):
        for i in range(N): a = k * (N + 1) + i; f.append((a, a + 1, a + N + 2, a + N + 1))
        f.append((k * (N + 1), (k + 1) * (N + 1), (k + 1) * (N + 1) + N, k * (N + 1) + N))
    me = bpy.data.meshes.new('krk'); me.from_pydata(v, [], f); q = P(objekt(me, hneda, True)); [setattr(p, 'use_smooth', len(p.vertices) == 4 and p.index % (N + 1) != N) for p in me.polygons]
    P(deska([(0, -.178), (2.06, -.222), (2.06, .222), (0, .178)], -.005, .03, hmat, .006))
    for n in range(1, 16):
        x = prazec(n)
        if x < 2.05: w = .178 + .044 * x / 2.06 - .004; P(valec((x, -w, .03), (x, w, .03), .0125, kov))
    for n, ys in ((5, (0,)), (7, (0,)), (10, (0,)), (12, (-.09, .09))):
        for y in ys: P(valec(((prazec(n) + prazec(n - 1)) / 2, y, .026), ((prazec(n) + prazec(n - 1)) / 2, y, .0315), .028, bila))
    P(deska(obdelnik(-.055, 0, -.18, .18), -.02, .062, bila, .008))
    # hlava, mírně sklopená
    H = Skupina(); hl = hladce([(-.05, .165), (-.16, .2), (-.3, .285), (-.6, .29), (-.92, .3), (-1.04, .2), (-1.0, .07), (-1.03, 0), (-1.0, -.07), (-1.04, -.2), (-.92, -.3), (-.6, -.29), (-.3, -.285), (-.16, -.2), (-.05, -.165)], 8); H.pridej(deska(hl, -.15, -.02, hneda, .025)); H.pridej(deska([(x * .97 - .015, y * .93) for x, y in hl], -.03, -.008, vrch, .008))
    for x, y in KOLIKY:
        s = 1 if y > 0 else -1; H.pridej(valec((x, y, -.03), (x, y, .012), .062, kov)); H.pridej(valec((x, y, 0), (x, y, .13), .028, kov)); H.pridej(valec((x, s * .2, -.085), (x, s * .4, -.085), .02, kov)); H.pridej(koule((x, s * .465, -.085), .1, hmota(kolicky, .3, .5), (.95, .8, .5)))
    S = Matrix.Rotation(math.radians(-7), 4, 'Y'); H.umisti(S); g.extend(H)
    nit = hmota('#FFFDF4', .3, .2)
    for i, (kx, ky) in enumerate(((-.36, -.16), (-.74, -.16), (-.74, .16), (-.36, .16))):
        k = S @ Vector((kx, ky + (.028 if ky < 0 else -.028), .085)); r = (.0105, .014, .0125, .0095)[i]; nit = hmota(struny[i], .35, .3) if struny else nit; r *= 1.5 if struny else 1; P(valec(struna(i, 0) - Vector((0, 0, 0)), struna(i, MENZURA), r, nit, n=12)); P(valec(k, struna(i, 0), r, nit, n=12)); P(valec(struna(i, MENZURA), struna(i, MENZURA) + Vector((.13, 0, -.07)), r, nit, n=12))
    P(deska(obdelnik(3.36, 3.6, -.33, .33, .04), -.03, .045, hneda, .02)); P(deska(obdelnik(3.445, 3.475, -.24, .24), .03, .095, bila, .008)); return g
KOLIKY = ((-.36, -.16), (-.74, -.16), (-.74, .16), (-.36, .16))
KOLIKY6 = ((-.5, -.2), (-.93, -.215), (-1.36, -.23), (-1.36, .23), (-.93, .215), (-.5, .2))
def kytara(telo=('#E8B36A', '#C07F38'), struny=None):
    """Akustická kytara ve stejných osách jako ukulele. Tělo začíná u 14. pražce, otvor je u 21."""
    g = Skupina(); P = g.pridej; m = NAS['m']; NAS['m'] = 1; M = NAS['menzura']; hneda = drevo('#7C4526', '#4C2413', 9, .35); hmat = drevo('#4A2A1C', '#28140C', 14, .25); kov = hmota('#D8DCE2', .25, kov=1.0); bila = hmota('#FBF4E2', .35, .3); vrch = drevo(*telo, 10, .55); tm = hmota('#2A1710', .35, .5)
    x0 = 3.5; pul = [(x0, 0), (x0 + .01, .5), (x0 + .16, .98), (x0 + .55, 1.33), (x0 + 1.05, 1.36), (x0 + 1.55, 1.2), (x0 + 1.95, 1.13), (x0 + 2.4, 1.24), (x0 + 2.95, 1.6), (x0 + 3.5, 1.82), (x0 + 4.05, 1.78), (x0 + 4.55, 1.42), (x0 + 4.82, .85), (x0 + 4.9, .4), (x0 + 4.91, 0)]
    o = hladce(pul + [(x, -y) for x, y in pul[-2:0:-1]], 10); HX, HR = 4.72, .5; dira = [(HX + HR * math.cos(-i / 72 * math.tau), HR * math.sin(-i / 72 * math.tau)) for i in range(72)]; sx = x0 + 2.45
    P(deska(o, -1.02, -.1, drevo('#8A4A26', '#532813', 8, .5), .06)); P(deska([(sx + (x - sx) * 1.008, y * 1.012) for x, y in o], -.1, -.055, bila, .014)); P(deska([(sx + (x - sx) * .996, y * .994) for x, y in o], -.06, -.02, vrch, .014, [dira])); P(deska([(HX + (HR + .02) * math.cos(i / 48 * math.tau), (HR + .02) * math.sin(i / 48 * math.tau)) for i in range(48)], -.056, -.05, hmota('#1C0D07', .9), .001))
    for r, b, t in ((HR + .06, '#4C2413', .014), (HR + .115, '#1F9A97', .024), (HR + .17, '#F3E3BE', .012), (HR + .2, '#4C2413', .012)):
        bpy.ops.mesh.primitive_torus_add(location=(HX, 0, -.021), major_radius=r, minor_radius=t, major_segments=96); q = bpy.context.object; q.scale.z = .35; q.data.materials.append(hmota(b, .4, .3)); P(q)
    # chránítko pod otvorem, na straně tenkých strun
    P(deska(hladce([(HX + .05, .62), (HX + .45, .52), (HX + .72, .42), (HX + 1.02, .62), (HX + 1.12, 1.0), (HX + .82, 1.2), (HX + .35, 1.05)], 8), -.021, -.012, hmota('#5A2314', .22, .8), .004))
    v, f = [], []; N = 14
    for x, w, h in ((-.08, .23, .21), (.4, .236, .215), (3.0, .275, .24), (3.3, .285, .36), (x0 + .06, .29, .8)):
        for i in range(N + 1): u = math.pi * i / N; v.append((x, w * math.cos(u), -h * math.sin(u) ** .8))
    for k in range(4):
        for i in range(N): a = k * (N + 1) + i; f.append((a, a + 1, a + N + 2, a + N + 1))
        f.append((k * (N + 1), (k + 1) * (N + 1), (k + 1) * (N + 1) + N, k * (N + 1) + N))
    me = bpy.data.meshes.new('krk'); me.from_pydata(v, [], f); q = P(objekt(me, hneda, True)); [setattr(p, 'use_smooth', len(p.vertices) == 4 and p.index % (N + 1) != N) for p in me.polygons]
    HK = HX - HR - .04; sir = lambda x: .232 + .058 * x / HK; P(deska([(0, -.232), (HK, -.29), (HK, .29), (0, .232)], -.012, .03, hmat, .006))
    for n in range(1, 20):
        x = prazec(n)
        if x < HK - .03: P(valec((x, -sir(x) + .004, .03), (x, sir(x) - .004, .03), .0135, kov))
    for n, ys in ((3, (0,)), (5, (0,)), (7, (0,)), (9, (0,)), (12, (-.12, .12)), (15, (0,))):
        for y in ys: x = (prazec(n) + prazec(n - 1)) / 2; P(valec((x, y, .026), (x, y, .0315), .032, bila))
    P(deska(obdelnik(-.06, 0, -.234, .234), -.02, .068, bila, .008))
    H = Skupina(); hl = hladce([(-.05, .215), (-.18, .25), (-.34, .335), (-.9, .35), (-1.5, .38), (-1.72, .33), (-1.7, .16), (-1.76, 0), (-1.7, -.16), (-1.72, -.33), (-1.5, -.38), (-.9, -.35), (-.34, -.335), (-.18, -.25), (-.05, -.215)], 8); H.pridej(deska(hl, -.17, -.02, hneda, .025)); H.pridej(deska([(x * .98 - .015, y * .94) for x, y in hl], -.03, -.006, tm, .008))
    for x, y in KOLIKY6:
        s = 1 if y > 0 else -1; H.pridej(valec((x, y, -.03), (x, y, .012), .062, kov)); H.pridej(valec((x, y, 0), (x, y, .13), .03, kov)); H.pridej(valec((x, s * .25, -.1), (x, s * .5, -.1), .022, kov)); H.pridej(koule((x, s * .57, -.1), .11, hmota('#F6EEDC', .3, .5), (.95, .8, .5)))
    S = Matrix.Rotation(math.radians(-9), 4, 'Y'); H.umisti(S); g.extend(H); bronz = hmota('#D9A45C', .3, .3, kov=.55); ocel = hmota('#F4F4F0', .25, .3, kov=.35)
    for i, (kx, ky) in enumerate(KOLIKY6):
        k = S @ Vector((kx, ky + (.03 if ky < 0 else -.03), .085)); r = (.0165, .0145, .0125, .0108, .0092, .008)[i]; nit = hmota(struny[i], .35, .3) if struny else bronz if i < 3 else ocel; r *= 1.35 if struny else 1.1; P(valec(struna(i, 0), struna(i, M), r, nit, n=12)); P(valec(k, struna(i, 0), r, nit, n=12)); P(valec(struna(i, M), struna(i, M) + Vector((.14, 0, -.09)), r, nit, n=12)); P(koule(tuple(struna(i, M) + Vector((.16, 0, -.07))), .032, bila, (1, 1, .8), 16))
    P(deska(hladce([(M - .1, -.78), (M + .14, -.8), (M + .24, -.5), (M + .3, 0), (M + .24, .5), (M + .14, .8), (M - .1, .78), (M - .12, 0)], 6), -.03, .05, hneda, .02)); P(deska(obdelnik(M - .02, M + .015, -.32, .32), .04, .115, bila, .008))
    NAS['m'] = m; return g.umisti(Matrix.Scale(m, 4)) if m != 1 else g

# ── Klaviatura: +X vpravo, +Y od hráče, +Z nahoru; horní plocha bílých v nule ──
BILA = .235; DELKA = 1.5; bile = lambda m: (m // 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][m % 12]; cerna = lambda m: m % 12 in (1, 3, 6, 8, 10)
def klavesa_x(m, od): return (bile(m) - bile(od) + (1 if cerna(m) else .5)) * BILA + ({1: -.022, 3: .022, 6: -.028, 8: 0, 10: .028}[m % 12] if cerna(m) else 0)
def klavesa_bod(m, od, hl=.32): return Vector((klavesa_x(m, od), DELKA - .95 + .3 if cerna(m) else hl, .115 if cerna(m) else 0))
def klaviatura(od, do, barvy={}, stisknute=(), skrin='#23283F', vyska=.5):
    g = Skupina(); P = g.pridej; W = (bile(do) - bile(od) + 1) * BILA
    for m in range(od, do + 1):
        x = klavesa_x(m, od); b = barvy.get(m)
        if cerna(m):
            y0 = DELKA - .95; h = .05 if m in stisknute else .12; r = .062
            v = [(x + a * r * k, y, z) for y, z, k in ((y0, -.1, 1), (y0 + .02, h - .015, .86), (y0 + .07, h, .8), (DELKA, h, .8), (DELKA, -.1, 1)) for a in (-1, 1)]; me = bpy.data.meshes.new('c'); me.from_pydata(v, [], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (6, 7, 9, 8), (0, 2, 4, 6, 8), (1, 9, 7, 5, 3)]); o = P(objekt(me, hmota(b or '#181A24', .3, .7))); q = o.modifiers.new('b', 'BEVEL'); q.width = .014; q.segments = 3
        else:
            sous = [(m + d, (m + d) % 12) for d in (-1, 1)]; l = x - BILA / 2 + .006; p = x + BILA / 2 - .006; y1 = DELKA - .95 - .012
            L = klavesa_x(m - 1, od) + .068 if cerna(m - 1) and m > od else l; R = klavesa_x(m + 1, od) - .068 if cerna(m + 1) and m < do else p
            o = P(deska([(l, 0), (p, 0), (p, y1), (R, y1), (R, DELKA), (L, DELKA), (L, y1), (l, y1)], -.2, 0, hmota(b or '#FBF8F1', .28, .6), .012))
            if m in stisknute: o.matrix_world = Matrix.Translation((0, DELKA, 0)) @ Matrix.Rotation(math.radians(2.6), 4, 'X') @ Matrix.Translation((0, -DELKA, 0)) @ o.matrix_world
    lak = hmota(skrin, .22, .8); P(deska(obdelnik(-.03, W + .03, -.1, DELKA + .5), -.42, -.24, lak, .02)); [P(deska(obdelnik(a, b, -.1, DELKA + .5, .05), -.42, .16, lak, .03)) for a, b in ((-.3, -.02), (W + .02, W + .3))]
    P(deska(obdelnik(-.02, W + .02, DELKA + .005, DELKA + .05), -.2, .06, hmota('#C9372C', .95), .01)); P(deska(obdelnik(-.02, W + .02, DELKA + .05, DELKA + .5), -.2, .16 + vyska * 0, lak, .03)); return g
def pozadi(barva, z=-1.2, y=None, svisle=False, r=40):
    """Hladký papírový podklad."""
    me = bpy.data.meshes.new('p'); me.from_pydata([(-r, -r, 0), (r, -r, 0), (r, r, 0), (-r, r, 0)], [], [(0, 1, 2, 3)]); o = objekt(me, mat(barva, zrno=.6, skvrny=.35)); o.location.z = z; return o
def nehty(R, q, poloha, prsty=(0, 1, 2, 3, 4)):
    """Nehty: ploché čočky na hřbetu posledního článku."""
    T = R.klouby(q); P, U = poloha; m = hmota('#F7D3BE', .28, .5)
    for i in prsty:
        f = PRSTY[i]; n = R.dily[f][3]; p, O = R.K[n]; A, t = T[n]; s = (.058, .05, .053, .05, .043)[i]; c = p + O[:, 1] * (.062 if i else .07) * (s / .053) + O[:, 2] * .012; w = U @ (A @ c + t) + P; B = U @ A @ O; o = koule((0, 0, 0), 1, m); o.matrix_world = Matrix.Translation(w.tolist()) @ Matrix(B.tolist()).to_4x4() @ Matrix.Rotation(math.radians(8), 4, 'X') @ Matrix.Diagonal((s, .018, s * 1.25, 1))
def rukav(P, smer, barva, delka=1.6, r=.42):
    P = Vector(P); s = Vector(smer); m = mat(barva, zrno=.8); a = P + s * .12; o = trubka([a, a + s * .3, a + s * delka], r, m, [.82, .9, 1.05]); bpy.ops.mesh.primitive_torus_add(major_radius=r * .84, minor_radius=.075, major_segments=48, minor_segments=16); q = bpy.context.object; q.matrix_world = Matrix.Translation(a) @ s.to_track_quat('Z', 'Y').to_matrix().to_4x4(); q.scale.z = 1.5; q.data.materials.append(m); [setattr(f, 'use_smooth', True) for f in q.data.polygons]; return o

# ── Pohled diváka: +X vpravo, +Y nahoru, +Z k divákovi ──
def pohled(stred, sirka, persp=0.0, zdvih=0.0, bok=0.0, nahoru=(0, 1, 0)):
    """Kamera pro obraz 16:9. persp = vzdálenost, nula je rovnoběžný průmět."""
    c = bpy.data.cameras.new('k'); o = bpy.data.objects.new('k', c); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; D = persp or 14; S = Vector(stred); a, b = math.radians(zdvih), math.radians(bok)
    o.location = S + D * Vector((math.sin(b) * math.cos(a), math.sin(a), math.cos(b) * math.cos(a))); d = (S - o.location).normalized(); x = d.cross(Vector(nahoru)).normalized(); y = x.cross(d); o.rotation_euler = Matrix((x, y, -d)).transposed().to_euler(); c.clip_end = 200
    if persp: c.sensor_width = 36; c.lens = 36 * D / sirka
    else: c.type = 'ORTHO'; c.ortho_scale = sirka
    return o
def osvetli(sila=3.1, odkud=(-.55, .9, 1.25), mekko=.14, dopln=.75):
    o = svetlo('SUN', (0, 0, 0), sila, '#FFF0DC', angle=mekko); o.rotation_euler = Vector(odkud).to_track_quat('Z', 'Y').to_euler(); obloha('#E8ECFF', dopln)
    q = svetlo('AREA', (5, 3, 8), 260, '#CFDDFF', size=6); q.rotation_euler = Vector((5, 3, 8)).to_track_quat('Z', 'Y').to_euler()
def bod(p):
    from bpy_extras.object_utils import world_to_camera_view as w
    bpy.context.view_layer.update(); v = w(bpy.context.scene, bpy.context.scene.camera, Vector(p)); return [round(v.x * 640, 1), round((1 - v.y) * 360, 1)]
def M4(R, t): m = Matrix([list(map(float, r)) for r in np.array(R)]).to_4x4(); m.translation = Vector([float(v) for v in t]); return m
class Drzeni:
    """Nástroj v pohledu diváka: hlava vpravo, první struna nahoře. naklon = o kolik stupňů míří krk vzhůru."""
    def __init__(s, posun=(0, 0, 0), naklon=0.0, **k): s.g = (kytara if NAS['jm'] == 'kytara' else ukulele)(**k); s.M = Matrix.Translation(posun) @ Matrix.Rotation(math.radians(180 + naklon), 4, 'Z'); s.g.umisti(s.M)
    def __call__(s, p): return s.M @ Vector(p)
    def leva(s, chyty, palec=1.5, barva='#E5533C', sm=(0, -.72, .69), rukav_=True, volnost=(.6, .12), smer=None, volne=0.0, podpira=False, klouby=(.45, -.08), palec_y=-.19, dopad=(0, -.5, -.87)):
        """chyty = {prst: (struna, pražec)}; prst 1 = ukazováček. Volné prsty se vznášejí nad strunami."""
        L = Ruka(True); L.briska = -.005; P = prazec; w = NAS['krk'] * NAS['m'] - .178; palec_y -= w; klouby = (klouby[0] + w * .5, klouby[1]); prum = sum(P(c[1]) - .06 for c in chyty.values()) / max(1, len(chyty)) if chyty else P(2); ps = sum(p for p in chyty) / max(1, len(chyty)) if chyty else 2.5
        c = {0: (P(palec), -.2 - w, -.13) if podpira else (P(palec), palec_y, -.15)}
        for p, v in chyty.items():
            st = sorted(q for q, w in chyty.items() if w[1] == v[1]); b = stisk(*v); b.x += (st.index(p) - (len(st) - 1) / 2) * (.05 if len(st) > 2 else .035) - (.03 if len(st) > 1 else 0); c[p] = tuple(b)
        for p in range(1, 5):
            if podpira: c[p] = (P(2) + (p - 2.5) * .17, .06 + w + .012 * abs(p - 2), .15)
            elif p not in chyty: c[p] = (prum + (p - ps) * .2, .16 + .03 * p + volne, .34)
        smer = {**{p: (0, -.8, -.6) if podpira else dopad for p in (range(1, 5) if podpira else chyty)}, **(smer or {})} # špička dopadá na strunu kolmo
        f = np.array(sm, float); h = np.array([0, -f[2], f[1]]) * -1; q, p = L.dosahni(c, [[0, .2, .3, .2]] + [[0, .75, 1.0, .55]] * 4, ((prum + (2.5 - ps) * .2 - .02, (.36 + w if podpira else klouby[0]) - .95 * f[1], (-.16 if podpira else klouby[1]) - .95 * f[2]), otoc(f, h)), volnost=volnost, smer=smer)
        m = np.array(s.M); p = (m[:3, :3] @ p[0] + m[:3, 3], m[:3, :3] @ p[1]); L.sit(q, p, KUZE()); nehty(L, q, p); z, sm = L.zapesti(p); s.L = (L, q, p)
        if rukav_: d = Vector((sm[0] * .6, -.79, -.61)); ohyb('zápěstí', sm, d); rukav(Vector(z) + Vector((0, .1, 0)), d.normalized(), barva, 2.0, .44)
        return z, sm
    def prava(s, x=1.95, y=None, barva='#E5533C', rukav_=True, cile=None, f=(-.8, .5, -.2), q0=None, zap=(2.75, -.75, .62)):
        R = Ruka(False); y = struna(0, x)[1] if y is None else y; c = cile or {0: (x, y - .02, .11)}; q0 = q0 or [[0, .1, .15, .1]] + [[0, .55, .85, .5]] * 4
        q, p = R.dosahni(c, q0, (zap, otoc(f, (0, -.15, 1))), volnost=(.4, .3)); m = np.array(s.M); p = (m[:3, :3] @ p[0] + m[:3, 3], m[:3, :3] @ p[1]); R.sit(q, p, KUZE()); nehty(R, q, p); z, sm = R.zapesti(p); s.R = (R, q, p)
        if rukav_: rukav(z, sm, barva)
        return z, sm
    def spicka(s, ruka, i): R, q, p = ruka; return np.array(p[1]) @ R.spicky(q)[i] + p[0]
def hlava(c, vlasy='#5B321D', m=1.0, otoceni=0.0, sklon=0.0, pusa='usmev'):
    """Hlava jako vinylová figurka."""
    g = Skupina(); P = g.pridej; k = KUZE(); v = hmota(vlasy, .55, .15); t = hmota('#1B1A24', .15, .8)
    P(koule((0, 0, 0), 1, k, (1.08, 1.12, 1.0))); [P(koule((s * 1.06, -.08, -.05), .24, k, (.55, 1, .8))) for s in (-1, 1)]
    P(koule((0, .2, -.14), 1.14, v, (1.03, 1.0, 1.0), 128)); bpy.context.view_layer.update()
    # Obličej se z vlasů vyřízne elipsoidem.
    vl = g[-1]; rez = koule((0, -.42, .95), 1, k, (.98, 1.02, .98), 128); b = vl.modifiers.new('r', 'BOOLEAN'); b.object = rez; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(vl.evaluated_get(bpy.context.evaluated_depsgraph_get())); vl.modifiers.clear(); vl.data = me; bpy.data.objects.remove(rez); [setattr(f, 'use_smooth', True) for f in me.polygons]
    for x, y, r, u in ((-.52, .78, .42, .5), (-.05, .86, .46, .15), (.42, .8, .42, -.35), (.74, .6, .3, -.7), (-.82, .52, .28, .9)): o = P(koule((x, y, .66), r, v, (1.15, .5, .62))); o.rotation_euler = (.5, 0, u)
    P(koule((.12, 1.32, -.1), .22, v, (.8, 1.1, .8)))
    for s in (-1, 1):
        P(koule((s * .37, .02, .945), .118, t, (.86, 1.15, .5))); P(koule((s * .37 + .035, .07, 1.0), .032, hmota('#FFFFFF', .2, svit=1.0))); o = P(koule((s * .62, -.26, .8), .17, hmota('#F0907A', .7), (1, .72, .22))); o.rotation_euler = (.25, s * .62, 0)
        P(trubka([(s * .26, .27, .985), (s * .38, .32, .96), (s * .5, .28, .9)], .024, v))
    P(koule((0, -.14, 1.0), .085, k, (1, .8, .9)))
    if pusa == 'usmev': P(trubka([(-.2, -.36, .965), (-.09, -.45, .97), (.09, -.45, .97), (.2, -.36, .965)], .027, hmota('#A8493A', .5)))
    else: P(koule((0, -.47, .9), .17, hmota('#7A2A25', .6), (.85, 1.1, .45))); P(koule((0, -.57, .93), .1, hmota('#E57A70', .5), (.9, .55, .4)))
    return g.umisti(Matrix.Translation(c) @ Matrix.Rotation(otoceni, 4, 'Y') @ Matrix.Rotation(sklon, 4, 'X') @ Matrix.Scale(m, 4))
def ohyb(co, a, b): print('OHYB', co, round(math.degrees(Vector(a).angle(Vector(b)))), '°')
def slij(casti, velikost=.035):
    """Spojí díly do jedné hladké plochy bez viditelných švů."""
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in casti]; bpy.context.view_layer.objects.active = casti[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object
    q = o.modifiers.new('v', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = velikost; q.use_smooth_shade = True; q = o.modifiers.new('h', 'SMOOTH'); q.factor = .5; q.iterations = 14; return o
def paze(rameno, loket, zap, sm, barva, r=.4):
    """Rukáv od ramene přes loket k zápěstí s lemem."""
    a, b, c = Vector(rameno), Vector(loket), Vector(zap); s = Vector(sm); m = mat(barva, zrno=.9, skvrny=.4); k = c + s * .1; ohyb('zápěstí', s, b - c); d = [trubka([a, a.lerp(b, .35), b.lerp(a, .32), b, b.lerp(k, .38), b.lerp(k, .7), k + s * .22, k], r, m, [1.15, 1.08, 1.02, 1.0, .95, .84, .74, .72]), koule(tuple(b * .5 + (b.lerp(a, .32) + b.lerp(k, .38)) * .25), r * 1.04, m), koule(tuple(a), r * 1.16, m)]; o = slij(d)
    bpy.ops.mesh.primitive_torus_add(major_radius=r * .7, minor_radius=.075, major_segments=48, minor_segments=16); q = bpy.context.object; q.matrix_world = Matrix.Translation(k) @ s.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Diagonal((1, 1, 1.5, 1)); q.data.materials.append(m); [setattr(f, 'use_smooth', True) for f in q.data.polygons]; return o
def trup(c, barva, m=(1.35, 1.95, .82)):
    v = mat(barva, zrno=.9, skvrny=.4); o = koule(c, 1, v, m); bpy.ops.mesh.primitive_torus_add(major_radius=.5, minor_radius=.13, major_segments=48, minor_segments=16, location=(c[0], c[1] + m[1] * .93, c[2])); q = bpy.context.object; q.rotation_euler = (math.pi / 2 - .15, 0, 0); q.data.materials.append(v); [setattr(f, 'use_smooth', True) for f in q.data.polygons]; valec((c[0], c[1] + m[1] * .8, c[2]), (c[0], c[1] + m[1] + .5, c[2]), .4, KUZE()); return o

def zebro(o, m=.01): q = o.modifiers.new('b', 'BEVEL'); q.width = m; q.segments = 3; return o
def kvadr(x0, x1, y0, y1, z0, z1, m, r=.06, obl=.025): return deska(obdelnik(x0, x1, y0, y1, r), z0, z1, m, obl)
def nota3(c, doba, barva, m=1.0, praporek=False, noha=True):
    """Prostorová nota: hlavička v bodě c."""
    g = Skupina(); P = g.pridej; b = hmota(barva, .3, .5)
    if doba >= 2:
        bpy.ops.mesh.primitive_torus_add(major_radius=.17, minor_radius=.05, major_segments=48, minor_segments=20); o = bpy.context.object; o.data.materials.append(b); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; o.matrix_world = Matrix.Rotation(math.radians(22), 4, 'Z') @ Matrix.Diagonal((1.12, .82, 1.1, 1)); P(o)
    else: o = P(koule((0, 0, 0), .21, b, (1.12, .8, .5))); o.rotation_euler = (0, 0, math.radians(22))
    if doba < 4 and noha: P(valec((.2, .06, 0), (.2, 1.08, 0), .032, b))
    if praporek: P(trubka([(.2, 1.07, 0), (.24, .85, .02), (.5, .72, .03), (.44, .42, .02)], .045, b, [1.3, 1.1, .8, .25]))
    return g.umisti(Matrix.Translation(c) @ Matrix.Scale(m, 4))
def sipka3(a, b, barva, r=.09):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); m = hmota(barva, .3, .5); s = d.cross(Vector((0, 0, 1))); k = r * 2.7; t = [(-r, 0), (r, 0), (r, (b - a).length - k * 1.5), (k, (b - a).length - k * 1.5), (0, (b - a).length), (-k, (b - a).length - k * 1.5), (-r, (b - a).length - k * 1.5)]
    o = deska(t, -.07, .07, m, .035); o.matrix_world = Matrix.Translation(a) @ Matrix((s, d, Vector((0, 0, 1)))).transposed().to_4x4(); return o

def ruka_na_klavesach(od, hra, leva=False, barva='#E5533C', stisk=True, zved=0.0, vyska=.42, posun=0.0, **k):
    """hra = {prst 1–5: nota}. Volné prsty se vznášejí mezi hrajícími."""
    R = Ruka(leva); yy = (.42, .78, .86, .8, .62); P = sorted(hra); z = 1 if not leva else -1; c = {}; kx = lambda m: klavesa_x(m, od)
    for p in range(1, 6):
        if p in hra: b = klavesa_bod(hra[p], od, yy[p - 1]); c[p - 1] = (b.x, b.y, b.z + .035 + zved - (.0 if not stisk else .02))
        else:
            a = max([q for q in P if q < p], default=None); d = min([q for q in P if q > p], default=None); x = kx(hra[a]) + (kx(hra[d]) - kx(hra[a])) * (p - a) / (d - a) if a and d else kx(hra[a]) + z * BILA * (p - a) if a else kx(hra[d]) - z * BILA * (d - p); c[p - 1] = (x, yy[p - 1] - .02, .2 + zved)
    x = c[2][0] * .75 + (c[0][0] + c[4][0]) / 8 + posun; q, pl = R.dosahni(c, [[0, .15, .2, .15]] + [[0, .55, .65, .35]] * 4, ((x, -.56, vyska + zved), otoc((0, .985, .1), (0, -.1, 1))), volnost=(.3, .3), **k); R.sit(q, pl, KUZE()); nehty(R, q, pl); w, sm = R.zapesti(pl); rukav(w, sm, barva, 2.2)
    T = R.klouby(q); v = {}
    for i in range(5): A, t = T[R.dily[PRSTY[i]][3]]; p0, O = R.K[R.dily[PRSTY[i]][3]]; v[i + 1] = pl[1] @ (A @ (p0 + O[:, 1] * .09 + O[:, 2] * .05) + t) + pl[0]
    return v
