"""Papírová dílna v Blenderu: archy s bílým jádrem, záhyby, světlo a kamera. Používají ji krajiny i loutky."""
import bpy, math, random
from mathutils import Matrix, Vector

def hexa(h, k=1.0):
    h = h.lstrip('#'); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) * k for c in v)
def smes(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))

def nova(sirka, vyska, vzorku=64, pruhledne=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; MAT.clear()
    s.render.engine = 'CYCLES'; s.cycles.samples = vzorku; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
    s.render.resolution_x, s.render.resolution_y = sirka, vyska; s.render.film_transparent = pruhledne
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.image_settings.color_mode = 'RGBA' if pruhledne else 'RGB'
    return s

MAT = {}
def mat(barva, svit=0.0, zrno=1.0, prusvit=0.0, lesk=.92, skvrny=1.0):
    """Papír: vlákna, jemné zvlnění a skvrny v barvě."""
    b = hexa(barva) if isinstance(barva, str) else tuple(barva); klic = (b, svit, zrno, prusvit, lesk, skvrny)
    if klic in MAT: return MAT[klic]
    m = bpy.data.materials.new('papir'); m.use_nodes = True; t = m.node_tree; n = t.nodes; p = n['Principled BSDF']; l = t.links.new
    p.inputs['Roughness'].default_value = lesk; p.inputs['Specular IOR Level'].default_value = .25
    k = n.new('ShaderNodeTexCoord'); vl = n.new('ShaderNodeTexNoise'); vl.inputs['Scale'].default_value = 38; vl.inputs['Detail'].default_value = 9; vl.inputs['Roughness'].default_value = .72
    sk = n.new('ShaderNodeTexNoise'); sk.inputs['Scale'].default_value = 1.7; sk.inputs['Detail'].default_value = 4
    l(k.outputs['Object'], vl.inputs['Vector']); l(k.outputs['Object'], sk.inputs['Vector'])
    r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value = 1 - .16 * skvrny; r.inputs['To Max'].default_value = 1 + .13 * skvrny
    l(sk.outputs[0], r.inputs[0]); hs = n.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value = (*b, 1); l(r.outputs[0], hs.inputs['Value']); l(hs.outputs[0], p.inputs['Base Color'])
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .34 * zrno; bu.inputs['Distance'].default_value = .012; l(vl.outputs[0], bu.inputs['Height']); l(bu.outputs[0], p.inputs['Normal'])
    if svit: p.inputs['Emission Color'].default_value = (*b, 1); p.inputs['Emission Strength'].default_value = svit
    if prusvit:
        tr = n.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = (*b, 1); mx = n.new('ShaderNodeMixShader'); mx.inputs[0].default_value = prusvit
        l(p.outputs[0], mx.inputs[1]); l(tr.outputs[0], mx.inputs[2]); l(mx.outputs[0], n['Material Output'].inputs['Surface'])
    MAT[klic] = m; return m

def arch(tvary, barva, x=0, y=0, z=0, m=1.0, tl=.016, otoc=0, svisle=0, hrana='#FFF9EC', obl=.007, **k):
    """Vystřižený arch. tvary = jeden obrys nebo seznam obrysů [(x, z)…]; hrana ukazuje jádro papíru."""
    if not isinstance(tvary[0][0], (tuple, list)): tvary = [tvary]
    c = bpy.data.curves.new('arch', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = tl; c.bevel_depth = obl; c.bevel_resolution = 1
    for t in tvary:
        s = c.splines.new('POLY'); s.points.add(len(t) - 1); s.use_cyclic_u = True
        for q, (a, b) in zip(s.points, t): q.co = (a * m, b * m, 0, 1)
    o = bpy.data.objects.new('arch', c); bpy.context.collection.objects.link(o)
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(svisle, 4, 'Z') @ Matrix.Rotation(-otoc, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new('arch', me); q.matrix_world = o.matrix_world.copy()
    bpy.context.collection.objects.link(q); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(mat(barva, **k)); me.materials.append(mat(hrana, zrno=.5))
    for f in me.polygons: f.material_index = 0 if abs(f.normal.z) > .5 else 1
    return q

def kruh(r, n=56, sx=1, sz=1, cx=0, cz=0): return [(cx + r * sx * math.cos(i / n * math.tau), cz + r * sz * math.sin(i / n * math.tau)) for i in range(n)]
def hladce(b, n=8):
    """Uzavřená křivka Catmull–Rom přes body."""
    v = []; N = len(b)
    for i in range(N):
        p0, p1, p2, p3 = b[i - 1], b[i], b[(i + 1) % N], b[(i + 2) % N]
        for j in range(n):
            t = j / n; v.append(tuple(.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    return v
def svetlo(typ, kde, sila, barva, smer=(0, 0, 0), **k):
    l = bpy.data.lights.new('s', typ); l.energy = sila; l.color = hexa(barva); [setattr(l, a, b) for a, b in k.items()]
    o = bpy.data.objects.new('s', l); o.location = kde; o.rotation_euler = [math.radians(a) for a in smer]; bpy.context.collection.objects.link(o); return o
def obloha(barva, sila):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*hexa(barva), 1); b.inputs[1].default_value = sila
def kamera(kde, cil, ohnisko=45, clona=None, ostri=None, orto=None):
    c = bpy.data.cameras.new('k'); o = bpy.data.objects.new('k', c); o.location = kde; o.rotation_euler = (Vector(cil) - Vector(kde)).to_track_quat('-Z', 'Y').to_euler(); c.lens = ohnisko
    if orto: c.type = 'ORTHO'; c.ortho_scale = orto
    if clona: c.dof.use_dof = True; c.dof.aperture_fstop = clona; c.dof.focus_distance = ostri
    bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; return o
def uloz(cesta): bpy.context.scene.render.filepath = cesta; bpy.ops.render.render(write_still=True)
