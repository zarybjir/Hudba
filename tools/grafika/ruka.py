"""Ruka s klouby: model WebXR generic-hand (MIT, Amazon), polohovaný tak, aby prsty dosáhly na zadaná místa."""
import json, struct, math, os
import numpy as np
import bpy
from mathutils import Matrix
from scipy.optimize import least_squares
CESTA = os.environ.get('RUKY', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ruce'))
PRSTY = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']
def rot(a, u):
    a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(u) * K + (1 - math.cos(u)) * K @ K
class Ruka:
    """Jednotka je 10 cm. Kloub: osa -Z míří ke špičce, +Y je hřbet ruky."""
    def __init__(s, leva=True, m=10.0):
        d = open(f'{CESTA}/{"left" if leva else "right"}.glb', 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + n]); b = d[28 + n:]; s.leva = leva; s.briska = .045 # jak daleko od špičky se prst dotýká
        def acc(i):
            a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = {5126: 'f4', 5123: 'u2', 5121: 'u1', 5125: 'u4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
            o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0); w = np.dtype(t).itemsize * k
            if st and st != w: return np.array([np.frombuffer(b, t, k, o + j * st) for j in range(a['count'])]).reshape(-1, k)
            return np.frombuffer(b, t, a['count'] * k, o).reshape(-1, k)
        nd = [x for x in g['nodes'] if 'mesh' in x and 'skin' in x][0]; p = g['meshes'][nd['mesh']]['primitives'][0]; sk = g['skins'][nd['skin']]
        V = acc(p['attributes']['POSITION']).astype(float); F = acc(p['indices']).reshape(-1, 3); J = acc(p['attributes']['JOINTS_0']); W = acc(p['attributes']['WEIGHTS_0']).astype(float)
        jm = [g['nodes'][j]['name'] for j in sk['joints']]; IB = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); M = np.linalg.inv(IB)
        # Švy textury dělají zdvojené body, bez nich se síť dá zjemnit.
        kl = {}; mapa = []; ob = []
        for i, v in enumerate(np.round(V, 6)): k = tuple(v); (kl.__setitem__(k, len(ob)), ob.append(i)) if k not in kl else 0; mapa.append(kl[k])
        s.F = [tuple(t) for t in np.array(mapa)[F].tolist() if len(set(t)) == 3]; V = V[ob]; J = J[ob]; W = W[ob]; W /= W.sum(1, keepdims=True)
        s.V = V * m; s.W = np.zeros((len(V), len(jm))); [s.W.__setitem__((i, J[i, q]), s.W[i, J[i, q]] + W[i, q]) for i in range(len(V)) for q in range(4)]; s.jm = jm; s.K = {}
        for n, A in zip(jm, M): s.K[n] = (A[:3, 3] * m, A[:3, :3] / np.linalg.norm(A[:3, :3], axis=0))
        # Zápěstí do počátku, prsty míří do -Z, hřbet do +Y.
        pw, Ow = s.K['wrist']; s.V = (s.V - pw) @ Ow; s.K = {n: ((p - pw) @ Ow, Ow.T @ O) for n, (p, O) in s.K.items()}
        s.dily = {}
        for f in PRSTY: s.dily[f] = [f + '-metacarpal', f + '-phalanx-proximal', f + '-phalanx-distal', f + '-tip'] if f == 'thumb' else [f + '-phalanx-proximal', f + '-phalanx-intermediate', f + '-phalanx-distal', f + '-tip']
    def klouby(s, q):
        """q = 5×4: roztažení, ohyb 1, 2, 3 (rad). Vrací otočení a posun každého kloubu."""
        T = {n: (np.eye(3), np.zeros(3)) for n in s.jm}
        for f, (r, a, b, c) in zip(PRSTY, np.reshape(q, (5, 4))):
            R = np.eye(3); t = np.zeros(3)
            for i, (n, u) in enumerate(zip(s.dily[f], (a, b, c, 0))):
                p, O = s.K[n]; X, Y = O[:, 0], O[:, 1]; Q = rot(X, -u)
                if i == 0: Q = rot(Y, r) @ Q
                t = R @ (p - Q @ p) + t; R = R @ Q; T[n] = (R, t)
        return T
    def spicky(s, q, bliz=0.0):
        """Bříška prstů: kousek před špičkou na straně dlaně."""
        T = s.klouby(q); v = []
        for f in PRSTY:
            n = s.dily[f][3]; p, O = s.K[n]; R, t = T[n]; v.append(R @ (p - O[:, 1] * s.briska + O[:, 2] * .02) + t)
        return np.array(v)
    def body(s, q):
        T = s.klouby(q); v = np.zeros_like(s.V)
        for j, n in enumerate(s.jm): R, t = T[n]; v += s.W[:, j:j + 1] * (s.V @ R.T + t)
        return v
    def dosahni(s, cile, q0, poloha, volnost=(.25, .3), vaha=.06, smer=None):
        """Najde polohu ruky a ohyb prstů, aby špičky ležely na cílech {prst: bod}. poloha = (posun, otočení 3×3)."""
        q0 = np.array(q0, float).reshape(-1); P0, R0 = np.array(poloha[0], float), np.array(poloha[1], float); lo = np.tile([-.35, -.25, 0, 0], 5); hi = np.tile([.35, 1.5, 1.8, 1.2], 5); lo[:4] = [-.7, -.6, -.3, -.4]; hi[:4] = [.7, .9, .9, 1.1]
        def rozb(x): u = x[23:26]; a = np.linalg.norm(u); return x[:20], P0 + x[20:23], (rot(u, a) if a > 1e-9 else np.eye(3)) @ R0
        def chyba(x):
            q, P, R = rozb(x); S = s.spicky(q) @ R.T + P; e = [12 * (S[i] - np.array(c)) for i, c in cile.items()]
            if smer: T = s.klouby(q); e += [.7 * (R @ T[s.dily[PRSTY[i]][3]][0] @ -s.K[s.dily[PRSTY[i]][3]][1][:, 2] - np.array(c)) for i, c in smer.items()]
            return np.concatenate(e + [vaha * 4 * (q - q0), vaha * 2 * x[20:23] / volnost[0], vaha * 2 * x[23:26] / volnost[1]])
        x0 = np.concatenate([np.clip(q0, lo + 1e-3, hi - 1e-3), np.zeros(6)]); r = least_squares(chyba, x0, bounds=(np.concatenate([lo, [-9] * 6]), np.concatenate([hi, [9] * 6])))
        q, P, R = rozb(r.x); S = s.spicky(q) @ R.T + P; print('dosah', {i: round(float(np.linalg.norm(S[i] - np.array(c))) * 100, 1) for i, c in cile.items()}, 'mm'); return q, (P, R)
    def sit(s, q, poloha, material, jemnost=2):
        P, R = poloha; v = s.body(q) @ np.array(R).T + np.array(P); me = bpy.data.meshes.new('ruka'); me.from_pydata(v.tolist(), [], s.F); me.update(); me.materials.append(material)
        o = bpy.data.objects.new('ruka', me); bpy.context.collection.objects.link(o); [setattr(f, 'use_smooth', True) for f in me.polygons]
        u = o.modifiers.new('s', 'SUBSURF'); u.levels = u.render_levels = jemnost; return o
    def zapesti(s, poloha): P, R = poloha; p, O = s.K['wrist']; return np.array(R) @ p + P, np.array(R) @ O[:, 2]
def otoc(x=(1, 0, 0), y=(0, 1, 0)):
    """Otočení, které kloubní osy ruky (prsty, hřbet) položí do zadaných směrů: x = kam míří prsty, y = kam míří hřbet."""
    f = np.array(x, float); f /= np.linalg.norm(f); h = np.array(y, float); h -= f * (h @ f); h /= np.linalg.norm(h); return np.column_stack([np.cross(h, -f), h, -f])
