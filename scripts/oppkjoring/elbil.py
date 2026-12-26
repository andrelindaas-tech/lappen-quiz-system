# Elbilen: en vanlig elektrisk SUV-kupé i ekte størrelse, 4,75 x 1,92 x 1,62 m, akselavstand 2,89 m.
# Formen er modellert for hånd etter mål lest av bilder. Ingen logo eller merkenavn.
# Karosseriet er ett kontrollnett som jevnes ut. Ruter, lykter og lister legges på flaten med strålekast.
import bpy, bmesh, math
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

FA, BA, R = 1.501, -1.389, .356  # foraksel, bakaksel, hjulradius

# Hver søyle går fra midten av bunnen, opp siden og inn til midten av taket. Første og siste søyle er midtlinjen foran og bak.
# Rader: bunn midt, bunnkant, terskel, nedre dør, midt, skulder, beltelinje, rute, takkant, tak, tak midt
NETT = [
    [(2.10, 0, .20), (2.27, 0, .225), (2.335, 0, .275), (2.362, 0, .40), (2.374, 0, .56), (2.372, 0, .68), (2.370, 0, .736), (2.350, 0, .760), (2.340, 0, .763), (2.335, 0, .769), (2.330, 0, .775)],
    [(2.050, 0, 0.200), (2.240, 0.34, 0.225), (2.305, 0.36, 0.275), (2.335, 0.37, 0.400), (2.348, 0.37, 0.560), (2.340, 0.365, 0.670), (2.312, 0.35, 0.754), (2.290, 0.29, 0.780), (2.265, 0.2, 0.806), (2.240, 0.1, 0.831), (2.215, 0, 0.846)],
    [(1.980, 0, 0.200), (2.130, 0.58, 0.225), (2.215, 0.615, 0.275), (2.250, 0.635, 0.400), (2.265, 0.64, 0.560), (2.245, 0.625, 0.680), (2.190, 0.59, 0.794), (2.150, 0.47, 0.843), (2.115, 0.33, 0.884), (2.085, 0.16, 0.916), (2.065, 0, 0.930)],
    [(1.880, 0, 0.200), (1.980, 0.72, 0.225), (2.060, 0.775, 0.275), (2.095, 0.805, 0.400), (2.105, 0.815, 0.560), (2.080, 0.8, 0.690), (2.010, 0.742, 0.853), (1.955, 0.585, 0.901), (1.920, 0.41, 0.942), (1.895, 0.2, 0.974), (1.880, 0, 0.986)],
    [(1.740, 0, 0.200), (1.800, 0.8, 0.225), (1.880, 0.865, 0.285), (1.895, 0.89, 0.420), (1.895, 0.903, 0.600), (1.870, 0.89, 0.740), (1.800, 0.822, 0.929), (1.760, 0.655, 0.966), (1.735, 0.46, 1.000), (1.715, 0.23, 1.029), (1.705, 0, 1.040)],
    [(1.500, 0, 0.200), (1.500, 0.83, 0.215), (1.500, 0.915, 0.305), (1.500, 0.935, 0.450), (1.500, 0.952, 0.660), (1.500, 0.938, 0.820), (1.500, 0.858, 0.993), (1.480, 0.7, 1.023), (1.465, 0.49, 1.053), (1.450, 0.25, 1.080), (1.445, 0, 1.090)],
    [(1.220, 0, 0.200), (1.220, 0.84, 0.205), (1.220, 0.918, 0.316), (1.220, 0.93, 0.460), (1.220, 0.95, 0.680), (1.220, 0.938, 0.860), (1.215, 0.868, 1.035), (1.215, 0.775, 1.051), (1.215, 0.665, 1.067), (1.270, 0.33, 1.108), (1.295, 0, 1.118)],
    [(0.950, 0, 0.200), (0.950, 0.84, 0.200), (0.950, 0.917, 0.316), (0.950, 0.925, 0.470), (0.950, 0.947, 0.690), (0.950, 0.938, 0.880), (0.960, 0.872, 1.052), (0.965, 0.795, 1.120), (0.975, 0.69, 1.195), (1.050, 0.34, 1.232), (1.080, 0, 1.243)],
    [(0.600, 0, 0.200), (0.600, 0.84, 0.200), (0.600, 0.915, 0.316), (0.600, 0.92, 0.480), (0.600, 0.944, 0.700), (0.600, 0.937, 0.900), (0.600, 0.876, 1.073), (0.600, 0.795, 1.245), (0.620, 0.655, 1.392), (0.700, 0.34, 1.430), (0.725, 0, 1.440)],
    [(0.22, 0, .20), (0.22, .84, .200), (0.220, .915, .316), (0.220, .918, .49), (0.220, .943, .71), (0.220, .936, .92), (0.220, .877, 1.102), (0.220, .788, 1.330), (0.225, .632, 1.525), (0.270, .34, 1.558), (0.285, 0, 1.566)],
    [(-.25, 0, .20), (-.25, .84, .200), (-.250, .915, .316), (-.250, .918, .50), (-.250, .943, .72), (-.250, .936, .94), (-.250, .878, 1.134), (-.250, .785, 1.360), (-.250, .622, 1.572), (-.250, .34, 1.614), (-.250, 0, 1.624)],
    [(-.68, 0, .20), (-.68, .84, .200), (-.680, .917, .316), (-.680, .922, .50), (-.680, .945, .73), (-.680, .937, .95), (-.680, .877, 1.163), (-.680, .785, 1.370), (-.680, .622, 1.558), (-.680, .34, 1.592), (-.680, 0, 1.601)],
    [(-1.08, 0, .20), (-1.08, .84, .205), (-1.080, .920, .316), (-1.080, .934, .48), (-1.080, .953, .73), (-1.080, .940, .96), (-1.080, .873, 1.186), (-1.080, .785, 1.345), (-1.085, .630, 1.497), (-1.100, .34, 1.534), (-1.105, 0, 1.543)],
    [(-1.42, 0, .20), (-1.42, .83, .215), (-1.420, .915, .312), (-1.420, .938, .47), (-1.420, .958, .72), (-1.420, .941, .96), (-1.430, .866, 1.190), (-1.445, .775, 1.310), (-1.455, .632, 1.418), (-1.470, .34, 1.455), (-1.475, 0, 1.464)],
    [(-1.72, 0, .22), (-1.72, .80, .245), (-1.740, .892, .330), (-1.745, .918, .48), (-1.745, .935, .70), (-1.745, .917, .95), (-1.760, .848, 1.172), (-1.775, .755, 1.265), (-1.790, .628, 1.342), (-1.810, .34, 1.375), (-1.815, 0, 1.383)],
    [(-1.92, 0, .24), (-1.96, .73, .270), (-2.015, .820, .355), (-2.030, .850, .50), (-2.030, .862, .68), (-1.995, .842, .94), (-1.975, .790, 1.152), (-1.985, .712, 1.215), (-2.000, .612, 1.268), (-2.020, .34, 1.303), (-2.030, 0, 1.312)],
    [(-2.03, 0, .24), (-2.13, .58, .270), (-2.215, .650, .355), (-2.250, .672, .50), (-2.262, .678, .67), (-2.180, .650, .93), (-2.120, .620, 1.130), (-2.128, .585, 1.180), (-2.150, .520, 1.228), (-2.165, .30, 1.258), (-2.170, 0, 1.268)],
    [(-2.10, 0, .24), (-2.22, .34, .270), (-2.300, .370, .355), (-2.338, .380, .50), (-2.352, .380, .665), (-2.262, .365, .925), (-2.192, .350, 1.130), (-2.205, .335, 1.185), (-2.228, .310, 1.236), (-2.234, .16, 1.254), (-2.236, 0, 1.260)],
    [(-2.12, 0, .24), (-2.245, 0, .270), (-2.325, 0, .355), (-2.362, 0, .50), (-2.375, 0, .665), (-2.285, 0, .925), (-2.215, 0, 1.130), (-2.228, 0, 1.190), (-2.250, 0, 1.244), (-2.251, 0, 1.249), (-2.252, 0, 1.254)],
]
SOYLER = [2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2]  # delinger mellom søylene
RADER = [1, 1, 2, 2, 2, 2, 3, 3, 2, 2]

def glatt_linje(p, deler):  # Catmull-Rom med avstand som parameter
    # Midtlinjen er et speil, så flaten går vannrett over den og får ingen knekk.
    p = [Vector(q) for q in p]; t = [0]; sp = lambda v: Vector((v.x, -v.y, v.z)); foran, bak = abs(p[0].y) < 1e-6 and abs(p[1].y) > 1e-6, abs(p[-1].y) < 1e-6 and abs(p[-2].y) > 1e-6
    for a, b in zip(p, p[1:]): t.append(t[-1] + max((b - a).length, 1e-6) ** .7)
    def m(i):
        if i == 0: return (p[1] - sp(p[1])) / (2 * (t[1] - t[0])) if foran else (p[1] - p[0]) / (t[1] - t[0])
        if i == len(p) - 1: return (sp(p[-2]) - p[-2]) / (2 * (t[-1] - t[-2])) if bak else (p[-1] - p[-2]) / (t[-1] - t[-2])
        a, b = (p[i] - p[i - 1]) / (t[i] - t[i - 1]), (p[i + 1] - p[i]) / (t[i + 1] - t[i])
        return (a * (t[i + 1] - t[i]) + b * (t[i] - t[i - 1])) / (t[i + 1] - t[i - 1])
    ut = []
    for i, n in enumerate(deler):
        h = t[i + 1] - t[i]
        for k in range(n):
            u = k / n; a, b = u * u, u * u * u
            ut.append(p[i] * (2 * b - 3 * a + 1) + m(i) * h * (b - 2 * a + u) + p[i + 1] * (3 * a - 2 * b) + m(i + 1) * h * (b - a))
    return ut + [p[-1]]

def karosseri(h):
    ned = [glatt_linje([s[r] for s in NETT], SOYLER) for r in range(len(RADER) + 1)]
    V = [glatt_linje([rad[k] for rad in ned], RADER) for k in range(sum(SOYLER) + 1)]
    bm = bmesh.new(); sort = bm.faces.layers.int.new('sort'); terskel = RADER[0] + RADER[1]
    for s in (1, -1):
        G = [[bm.verts.new((v.x, s * max(v.y, 0), v.z)) for v in linje] for linje in V]
        for a, b in zip(G, G[1:]):
            for j in range(len(a) - 1):
                q = (a[j], b[j], b[j + 1], a[j + 1]); f = bm.faces.new(q if s > 0 else q[::-1]); f[sort] = j < terskel
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0012); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('kropp'); me.materials.append(h.mat('lakk')); me.materials.append(h.mat('sort'))
    for f in bm.faces: f.material_index = f[sort]
    apen = sum(1 for e in bm.edges if not e.is_manifold); print('KROPP åpne kanter', apen, 'flater', len(bm.faces))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('kropp', me); bpy.context.scene.collection.objects.link(o)
    return o

# Flate stykker som følger karosseriet. Punktene er 3D, og retningen sier hvor flaten ses fra.
class Paa:
    def __init__(s, h, o):
        s.h = h; bm = bmesh.new(); bm.from_mesh(o.data); s.tre = BVHTree.FromBMesh(bm); s.hull = []; bm.free()
    def treff(s, p, d):
        t = s.tre.ray_cast(Vector(p) - d * 6, d); return (t[0], t[1]) if t[0] else (None, None)
    def flate(s, p, retning, m, ut=.005, rute=.11, speil=True, skjul=True):
        d = -Vector(retning).normalized(); u = Vector((-d.y, d.x, 0)); u = u.normalized() if u.length > .1 else Vector((1, 0, 0)); v = d.cross(u).normalized(); p = [Vector(q) for q in p]; deler = []
        for side in ((1, -1) if speil else (1,)):
            S = Matrix.Diagonal((1, side, 1)); bm = bmesh.new(); flat_ = [Vector((q.dot(u), q.dot(v), 0)) for q in p]; vs = [bm.verts.new(q) for q in flat_]
            for t in tessellate_polygon([flat_]): bm.faces.new([vs[i] for i in t])
            bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges)
            for k in (0, 1):
                a, b = min(q[k] for q in flat_), max(q[k] for q in flat_); n = int((b - a) / rute)
                for i in range(1, n + 1):
                    c = Vector((0, 0, 0)); c[k] = a + (b - a) * i / (n + 1); no = Vector((0, 0, 0)); no[k] = 1
                    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c, plane_no=no)
            bom = 0
            for q in bm.verts:
                w = u * q.co.x + v * q.co.y; t, n = s.treff(w, d)
                if t is None: bom += 1; t, n = p[0], -d
                if n.dot(d) > 0: n = -n
                q.co = S @ (t + n * ut)
            if bom: print('BOM', m, bom)
            bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update()
            for f in bm.faces:
                if f.normal.dot(S @ d) > 0: f.normal_flip()
            deler.append(s.h.ny(bm, m, m, glatt=60))
        if skjul: s.hull.append(([Vector((q.dot(u), q.dot(v))) for q in p], u, v, d, speil))
        return deler
    def strek(s, p, retning, m, b=.009, ut=.005, speil=True, lukket=False):  # smal list langs en linje
        d = -Vector(retning).normalized(); deler = []; p = [Vector(q) for q in p]; fine = []
        for a, c in zip(p, p[1:] + (p[:1] if lukket else [])):
            n = max(1, int((c - a).length / .09)); fine += [a.lerp(c, i / n) for i in range(n)]
        if not lukket: fine.append(p[-1])
        pkt = [s.treff(q, d) for q in fine]; pkt = [q for q in pkt if q[0]]
        for side in ((1, -1) if speil else (1,)):
            bm = bmesh.new(); par = []; S = Matrix.Diagonal((1, side, 1)); N = len(pkt)
            for i, (q, n) in enumerate(pkt):
                a, c = pkt[(i - 1) % N if lukket else max(0, i - 1)][0], pkt[(i + 1) % N if lukket else min(N - 1, i + 1)][0]; n = n if n.dot(d) < 0 else -n; t = (c - a).normalized().cross(n).normalized() * b / 2
                par.append((bm.verts.new(S @ (q + n * ut + t)), bm.verts.new(S @ (q + n * ut - t)), S @ n))
            for (a, c, n), (e, f, _) in list(zip(par, par[1:])) + ([(par[-1], par[0])] if lukket else []):
                fl = bm.faces.new((a, c, f, e)); fl.normal_update()
                if fl.normal.dot(n) < 0: fl.normal_flip()
            deler.append(s.h.ny(bm, m, m, glatt=60))
        return deler

def inne_i(p, x, y):
    ja = False
    for a, b in zip(p, p[1:] + p[:1]):
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: ja = not ja
    return ja

# Hjul med sju vridde blad i felgen, laget rundt (0, 0, 0). s = side.
def hjul(h, s):
    W0, W1 = s * .705, s * .945; d = []; n = 36
    def dreid(prof, m, glatt=45):
        bm = bmesh.new(); ringer = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), y, r * math.sin(2 * math.pi * i / n))) for i in range(n)] for y, r in prof]
        for a, b in zip(ringer, ringer[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        midt = Vector((0, (prof[0][0] + prof[-1][0]) / 2, 0)); f = max(bm.faces, key=lambda q: q.calc_center_median().xz.length)
        if f.normal.dot(f.calc_center_median() - midt) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        return h.ny(bm, m, m, glatt=glatt)
    d.append(dreid([(W0, .24), (W0, .325), (W0 + s * .025, R), (W1 - s * .03, R), (W1 - s * .004, .335), (W1, .30), (W1 - s * .006, .256)], 'dekk', 50))
    d.append(dreid([(W1 - s * .006, .262), (W1 - s * .001, .254), (W1 - s * .004, .244), (W1 - s * .030, .240)], 'metall', 50))
    skive = lambda y, r, m, k=n: h.ror((0, y - s * .012, 0), (0, y, 0), r, r, m, k)
    d += [skive(W1 - s * .034, .245, 'sort')]
    for i in range(7):
        a = 2 * math.pi * i / 7; bm = bmesh.new(); P = []
        for r, b0, b1, y in ((.040, -.45, .45, .010), (.100, -.10, .42, .012), (.170, .02, .56, .008), (.243, .06, .74, .010)):
            P.append([bm.verts.new((r * math.cos(a + s * q), W1 - s * y - s * (.012 if k else 0), r * math.sin(a + s * q))) for k, q in enumerate((b0, b1))])
        for p, q in zip(P, P[1:]):
            f = bm.faces.new((p[0], p[1], q[1], q[0])); f.normal_update()
            if f.normal.y * s < 0: f.normal_flip()
        d.append(h.ny(bm, 'metall', 'metall', glatt=30))
    d.append(h.ror((0, W1 - s * .03, 0), (0, W1 - s * .002, 0), .050, .044, 'metall', 14, glatt=40))
    return d

def lag(h, navn='elbil'):
    kropp = karosseri(h); paa = Paa(h, kropp); d = []; SIDE, TOPP, FRAM, BAK = (0, 1, 0), (0, 0, 1), (1, 0, 0), (-1, 0, 0)
    y = 1
    s = lambda *p: [(a, y, b) for a, b in p]
    # Sideruter. B-stolpen og listene er sorte.
    d += paa.flate(s((1.02, 1.062), (.80, 1.215), (.51, 1.385), (.30, 1.468), (.10, 1.518), (-.22, 1.540), (-.62, 1.528), (-.90, 1.500), (-1.20, 1.442), (-1.42, 1.386), (-1.545, 1.342), (-1.44, 1.287), (-1.25, 1.243), (-1.01, 1.210), (-.60, 1.170), (-.17, 1.140), (.30, 1.105), (.70, 1.078)), SIDE, 'glass', .008, .16)
    d += paa.flate(s((-.135, 1.146), (-.275, 1.157), (-.255, 1.532), (-.165, 1.530)), SIDE, 'sort', .013, .07, skjul=False)
    d += paa.strek(s((-1.045, 1.225), (-1.060, 1.470)), SIDE, 'sort', .022, .012)
    d += paa.strek(s((1.03, 1.055), (.70, 1.072), (.30, 1.098), (-.17, 1.133), (-.60, 1.163), (-1.01, 1.203), (-1.25, 1.236), (-1.44, 1.281), (-1.555, 1.342)), SIDE, 'sort', .020, .011)
    # Frontrute, glasstak og bakrute i ett
    kant = [(1.335, 0), (1.325, .22), (1.295, .42), (1.235, .60), (1.165, .672), (1.02, .645), (.70, .600), (.35, .566), (.10, .556), (-.30, .552), (-.80, .556), (-1.20, .566), (-1.60, .572), (-1.80, .570), (-1.905, .540), (-1.955, .44), (-1.975, .22), (-1.982, 0)]
    d += paa.flate([(a, b, 2) for a, b in kant] + [(a, -b, 2) for a, b in kant[-2:0:-1]], TOPP, 'glass', .007, .2, speil=False)
    # Skjermbuer og panserlinje
    for x in (FA, BA):
        v0 = math.radians(-9); ytre, indre = [], []
        for i in range(17): a = v0 + (math.pi - 2 * v0) * i / 16; ytre.append((x + .462 * math.cos(a), y, R + .462 * math.sin(a))); indre.append((x + .402 * math.cos(a), y, R + .402 * math.sin(a)))
        for i in range(16): d += paa.flate([ytre[i], ytre[i + 1], indre[i + 1], indre[i]], SIDE, 'sort', .009, .5, skjul=False)
    d += paa.strek([(1.21, .690, 2), (1.55, .668, 2), (1.85, .610, 2), (2.02, .52, 2), (2.13, .38, 2), (2.19, .20, 2), (2.205, 0, 2)], TOPP, 'sort', .008, .005)
    # Dører, håndtak og trekanten bak forhjulet
    d += paa.strek(s((1.036, 1.040), (1.032, .70), (1.007, .318)), SIDE, 'sort', .009, .007)
    d += paa.strek(s((-.205, 1.125), (-.170, .75), (-.120, .318)), SIDE, 'sort', .009, .007)
    d += paa.strek(s((-1.225, 1.215), (-1.185, 1.02), (-1.155, .80)), SIDE, 'sort', .009, .007)
    for a, b in (((.155, .962), (-.045, .985)), ((-.846, 1.022), (-1.046, 1.050))): d += paa.strek(s(a, b), SIDE, 'sort', .022, .007)
    d += paa.flate(s((1.225, .868), (1.075, .872), (1.165, .822)), SIDE, 'sort', .006, .5, skjul=False)
    n = lambda p, retn, m, **k: paa.flate(p, retn, m, **k)
    def blink(p, retn, ut, rute=.12):  # venstre og høyre blinklys har hvert sitt materiale
        a, b = paa.flate(p, retn, 'blink_v', ut, rute, skjul=False); b.data.materials[0] = h.mat('blink_h'); return [a, b]
    # Hovedlykter: mørkt hus, lyst glass øverst, blinklys nederst
    HL = (.62, .78, 0)
    d += n([(2.262, .555, .742), (2.215, .660, .722), (2.120, .775, .722), (2.000, .850, .752), (1.880, .885, .822), (1.745, .880, .932), (1.900, .815, .900), (2.060, .715, .848), (2.190, .600, .782)], HL, 'sort', ut=.004, rute=.10)
    d += n([(2.232, .588, .770), (2.170, .655, .776), (2.045, .765, .822), (1.900, .845, .872), (1.785, .872, .912), (1.905, .815, .889), (2.060, .715, .837), (2.180, .612, .781)], HL, 'frontlys', ut=.008, rute=.10, skjul=False)
    d += n([(2.120, .750, .738), (2.030, .815, .748), (1.975, .840, .800), (2.060, .770, .794)], HL, 'frontlys', ut=.008, rute=.10, skjul=False)
    d += blink([(1.960, .850, .762), (1.880, .872, .816), (1.840, .872, .862), (1.915, .848, .838), (1.950, .846, .805)], HL, .009)
    # Baklykter rundt hjørnet, spisse inn mot midten
    BL = (-.72, .70, 0)
    d += n([(-1.735, .905, 1.150), (-1.800, .900, 1.060), (-1.875, .895, 1.000), (-2.040, .820, .985), (-2.140, .690, .985), (-2.175, .600, 1.010), (-2.215, .470, 1.018), (-2.170, .560, 1.105), (-2.100, .660, 1.135), (-1.970, .800, 1.152)], BL, 'sort', ut=.004, rute=.10)
    d += n([(-1.850, .905, 1.112), (-1.895, .895, 1.036), (-2.035, .822, 1.034), (-2.130, .700, 1.034), (-2.190, .520, 1.030), (-2.155, .590, 1.080), (-2.090, .670, 1.104), (-1.965, .805, 1.120)], BL, 'baklys', ut=.008, rute=.10, skjul=False)
    d += blink([(-1.890, .895, 1.018), (-2.035, .822, 1.018), (-2.130, .700, 1.018), (-2.130, .700, .994), (-2.040, .820, .994), (-1.895, .895, 1.000)], BL, .009)
    # Front: luftinntak nederst, smale spalter i hjørnene og skilt
    d += paa.flate([(3, a, b) for a, b in ((-.56, .345), (-.50, .310), (.50, .310), (.56, .345), (.50, .405), (.30, .425), (-.30, .425), (-.50, .405))], FRAM, 'sort', .006, .09, speil=False)
    d += n([(2.235, .655, .492), (2.120, .800, .478), (2.030, .860, .468), (2.030, .860, .435), (2.120, .800, .440)], HL, 'sort', ut=.005, rute=.14, skjul=False)
    # Hekk: sort støtfanger, luke og skilt
    d += paa.flate([(-3, a, b) for a, b in ((-.58, .512), (-.60, .285), (-.30, .275), (.30, .275), (.60, .285), (.58, .512), (.40, .520), (-.40, .520))], BAK, 'sort', .006, .12, speil=False)
    d += paa.flate([(-2.300, .560, .513), (-2.205, .705, .512), (-2.105, .790, .400), (-2.160, .715, .330), (-2.260, .575, .285), (-2.290, .560, .285)], BL, 'sort', .011, .05)
    d += paa.strek([(-3, .520, 1.010), (-3, .585, .985), (-3, .575, .80), (-3, .545, .655), (-3, .44, .605), (-3, .20, .592), (-3, 0, .590)], BAK, 'sort', .009, .007)
    d += paa.strek([(-3, .47, 1.028), (-3, .25, 1.030), (-3, 0, 1.030)], BAK, 'sort', .011, .0055)
    for x, z, retn in ((3, .515, 1), (-3, .855, -1)):  # skiltet er plant og står like utenfor det som stikker lengst ut
        pkt = [paa.treff((x, a * .26, z + c * .055), Vector((-retn, 0, 0)))[0].x for a in (-1, 0, 1) for c in (-1, 0, 1)]; ned, opp = max(retn * q for q in pkt[::3]), max(retn * q for q in pkt[2::3])
        o = h.boks(-.006, .006, -.26, .26, -.055, .055, 'skilt', .004); o.matrix_world = Matrix.Translation((retn * ((ned + opp) / 2 + .010), 0, z)) @ Matrix.Rotation(math.atan2(opp - ned, .11) * retn, 4, 'Y'); d.append(o)
        d.append(h.boks(min(retn * min(ned, opp), retn * (min(ned, opp) - .05)), max(retn * min(ned, opp), retn * (min(ned, opp) - .05)), -.22, .22, z - .045, z + .045, 'sort'))
    # Speil: lakkert hus på sort fot
    for q in (1, -1):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
        for v in bm.verts:
            c = v.co * 2; e = Vector((c.x * math.sqrt(1 - c.y * c.y / 3 - c.z * c.z / 3 + c.y * c.y * c.z * c.z / 3), c.y * math.sqrt(1 - c.x * c.x / 3 - c.z * c.z / 3 + c.x * c.x * c.z * c.z / 3), c.z * math.sqrt(1 - c.y * c.y / 3 - c.x * c.x / 3 + c.y * c.y * c.x * c.x / 3))); e = c.lerp(e, .85)
            v.co = Vector((.765 + e.x * (.118 - .02 * e.y), q * (.975 + e.y * .088), 1.158 + e.z * (.068 - .024 * max(0, e.x)) + e.y * .006))
        if q < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        d.append(h.ny(bm, 'lakk', 'lakk', glatt=70))
        d.append(h.profil([(.86, 1.075), (.70, 1.078), (.70, 1.108), (.85, 1.108)], min(q * .85, q * 1.0), max(q * .85, q * 1.0), 'sort', .008, 1))
        d.append(h.flate([(.667, q * .905, 1.112), (.667, q * 1.048, 1.115), (.667, q * 1.050, 1.200), (.667, q * .905, 1.200)][::-q], 'sort'))
    # Karosseriflater som ligger helt under en rute eller lykt tas bort, og hjulbuene skjæres ut.
    kutter = []
    for x in (FA, BA):
        for q in (1, -1): kutter.append(h.ror((x, q * .60, R), (x, q * 1.2, R), .404, .404, 'sort', 32))
    bpy.context.view_layer.update()
    for c in kutter:
        m = kropp.modifiers.new('k', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'
    me = bpy.data.meshes.new_from_object(kropp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    for c in kutter: bpy.data.objects.remove(c, do_unlink=True)
    bm = bmesh.new(); bm.from_mesh(me); bort = []
    for f in bm.faces:
        for p, u, v, dr, speil in paa.hull:
            for q in ((1, -1) if speil else (1,)):
                S = Matrix.Diagonal((1, q, 1))
                if (S @ f.normal).dot(dr) < -.15 and all((S @ w.co).dot(dr) < .6 and (not speil or (w.co.y * q > 0)) and inne_i(p, (S @ w.co).dot(u), (S @ w.co).dot(v)) for w in f.verts): bort.append(f); break
            else: continue
            break
    bmesh.ops.delete(bm, geom=list(set(bort)), context='FACES')
    navnliste = [m.name for m in me.materials]
    for n_ in ('lakk', 'sort'):
        b2 = bm.copy(); bmesh.ops.delete(b2, geom=[f for f in b2.faces if navnliste[f.material_index].split('.')[0] != n_], context='FACES')
        for f in b2.faces: f.material_index = 0
        d.append(h.ny(b2, n_, n_, glatt=38))
    bm.free(); bpy.data.objects.remove(kropp, do_unlink=True)
    rot = h.samle(navn, d)
    for x, nn in ((FA, 'foran'), (BA, 'bak')):
        deler = hjul(h, 1) + hjul(h, -1)
        for o in deler: o.matrix_world = Matrix.Translation((x, 0, R)) @ o.matrix_world
        h.samle(f'{navn}_hjul_{nn}', deler, (x, 0, R), rot)
    return rot
