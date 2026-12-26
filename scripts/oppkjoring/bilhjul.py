# Runde hjul og rene hjulbuer til trafikkbilene. Forenklingen gjør de detaljerte hjulene kantete og full av hull.
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def dreid(h, prof, m, n=38, glatt=50):
    bm = bmesh.new(); ringer = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), y, r * math.sin(2 * math.pi * i / n))) for i in range(n)] for y, r in prof]
    for a, b in zip(ringer, ringer[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    f = max(bm.faces, key=lambda q: q.calc_center_median().xz.length); c = f.calc_center_median()
    if f.normal.dot(Vector((c.x, 0, c.z))) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return h.ny(bm, m, m, glatt=glatt)

# Dekk med runde skuldre. y0 er innsiden og y1 utsiden, s er siden av bilen.
def dekk(h, s, y0, y1, R, felg):
    t = R - felg
    return dreid(h, [(s * y, r) for y, r in ((y0, felg), (y0, R - t * .3), (y0 + .03, R), (y1 - .035, R), (y1 - .012, R - t * .16), (y1, R - t * .45), (y1 - .004, felg + .006), (y1 - .014, felg - .004))], 'dekk')

# Felg med fem doble eiker
def felg(h, s, y1, r):
    d = [dreid(h, [(s * y, q) for y, q in ((y1 - .010, r + .003), (y1 - .002, r - .002), (y1 - .006, r - .013), (y1 - .030, r - .020), (y1 - .11, r - .026))], 'metall')]
    skive = lambda y, q, m, n: h.ror((0, s * (y - .01), 0), (0, s * y, 0), q, q, m, n)
    d += [skive(y1 - .10, r - .02, 'sort', 38), skive(y1 - .085, r * .58, 'metall', 32), skive(y1 - .075, r * .30, 'sort', 24)]
    for i in range(5):
        for v in (-.21, .21):
            a = 2 * math.pi * i / 5 + math.pi / 2; bm = bmesh.new(); P = []
            # Eikene går fra hver sin side av navet og litt ut fra hverandre mot kanten.
            for q, vink, b, y in ((.035, v * 1.6, .015, y1 - .030), (r * .55, v * .92, .0125, y1 - .022), (r - .012, v, .0135, y1 - .012)):
                c = Vector((q * math.cos(a + vink), 0, q * math.sin(a + vink))); t = Vector((-math.sin(a + vink), 0, math.cos(a + vink))) * b
                P.append([bm.verts.new(c + t * k + Vector((0, s * w, 0))) for k, w in ((-1, y), (1, y), (1.25, y - .035), (-1.25, y - .035))])
            for p, q in zip(P, P[1:]):
                for k in range(4): bm.faces.new((p[k], p[(k + 1) % 4], q[(k + 1) % 4], q[k]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); d.append(h.ny(bm, 'metall', 'metall', glatt=35))
    d.append(h.ror((0, s * (y1 - .06), 0), (0, s * (y1 - .020), 0), .052, .040, 'metall', 20, glatt=40))
    return d

# Mørk hjulbue med en smal kant som følger karosseriet. Rester inni åpningen fjernes først.
def hjulbue(h, obs, c, Ra, inn=.50, kant=.017):
    lakk = next(o for o in obs if o.name.endswith('__lakk'))
    tre = BVHTree.FromPolygons([v.co.copy() for v in lakk.data.vertices], [list(p.vertices) for p in lakk.data.polygons])
    vinkler = [math.radians(-24 + 228 * i / 44) for i in range(45)]; ut = []
    for s in (1, -1):
        Y = []
        for a in vinkler:
            y = None
            for q in (Ra + .012, Ra + .022, Ra + .035):
                t = tre.ray_cast(Vector((c.x + q * math.cos(a), s * 1.5, c.z + q * math.sin(a))), Vector((0, -s, 0)))
                if t[0] and abs(t[0].y) > .80: y = max(y or 0, abs(t[0].y))
            Y.append(y)
        kjent = [i for i, y in enumerate(Y) if y]; Y = [Y[min(kjent, key=lambda j: abs(j - i))] for i in range(len(Y))]
        Y = [sum(Y[max(0, i - 1):i + 2]) / len(Y[max(0, i - 1):i + 2]) for i in range(len(Y))]
        bm = bmesh.new(); rader = []
        # Buen slutter der karosseriet slutter.
        for a, y in list(zip(vinkler, Y))[min(kjent):max(kjent) + 1]:
            p = lambda r, w: bm.verts.new((c.x + r * math.cos(a), s * w, c.z + r * math.sin(a)))
            rader.append([p(Ra - .004, inn), p(Ra - .004, y + .004), p(Ra + kant, y + .0045), p(Ra + kant + .002, y - .012)])
        for a, b in zip(rader, rader[1:]):
            for k in range(3): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
        # Innerveggen, så du ikke ser inn i bilen
        midt = bm.verts.new((c.x, s * inn, c.z))
        for a, b in zip(rader, rader[1:]): bm.faces.new((a[0], b[0], midt))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ut.append(h.ny(bm, 'sort', 'sort', glatt=35))
    for o in obs:
        bm = bmesh.new(); bm.from_mesh(o.data); maks = Ra + (.045 if not o.name.endswith('__lakk') else .001)
        def rest(f):
            r = [math.hypot(v.co.x - c.x, v.co.z - c.z) for v in f.verts]; y = [abs(v.co.y) for v in f.verts]
            return min(y) > .3 and (max(r) < maks or o.name.endswith('__lakk') and max(y) < .86 and max(r) < Ra + .09)
        bort = [f for f in bm.faces if rest(f)]; bmesh.ops.delete(bm, geom=bort, context='FACES')
        # Taggete hjørner i lakken skyves ut til en jevn sirkel under kanten.
        if o.name.endswith('__lakk'):
            for v in bm.verts:
                r = math.hypot(v.co.x - c.x, v.co.z - c.z)
                if abs(v.co.y) > .8 and r < Ra + .003: v.co.x = c.x + (v.co.x - c.x) * (Ra + .003) / r; v.co.z = c.z + (v.co.z - c.z) * (Ra + .003) / r
        bm.to_mesh(o.data); bm.free(); print('   hjulbue', o.name, 'fjernet', len(bort))
    return ut
