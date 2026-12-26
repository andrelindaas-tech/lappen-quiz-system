# Modellene til Oppkjøringen: førerplass, trafikanter, bygninger og trær.
#   blender -b --factory-startup --python scripts/oppkjoring/modeller.py -- <hatch.blend> <vogn.blend> <ut.glb> [forhåndsbilde.png]
#   De forenklede bilene ligger i prototypes/simulator-biler/. Pakk etterpå med pakk.mjs.
# Alle kjøretøy og folk ser mot +X, med origo på bakken. Venstre side er +Y.
import bpy, bmesh, math, os, random, sys, types
from mathutils import Matrix, Vector

arg = sys.argv[sys.argv.index('--') + 1:]
hatch, vogn, ut = arg[:3]
bilde = arg[3] if len(arg) > 3 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
rnd = random.Random(7)

FARGER = {
    'lakk': (.25, .6, .55, .3), 'dekk': (.018, .018, .02, .85), 'metall': (.55, .57, .6, .35), 'sort': (.02, .022, .026, .6),
    'interior': (.030, .032, .037, .78), 'interior_lys': (.088, .092, .100, .82), 'himling': (.20, .198, .19, .95), 'solskjerm': (.25, .245, .235, .95),
    'stolpe_inne': (.060, .062, .067, .9), 'svart': (.010, .011, .013, .32), 'aksent': (.05, .62, .52, .4), 'skjerm_midt': (.02, .05, .06, .25), 'glass': (.025, .04, .05, .1),
    'baklys': (.42, .01, .01, .35), 'blink_v': (.6, .24, .02, .4), 'blink_h': (.6, .24, .02, .4), 'frontlys': (.85, .88, .92, .3),
    'skilt': (.8, .8, .78, .6), 'panser': (.25, .6, .55, .28), 'skjerm': (.02, .05, .06, .25), 'speil_v': (.5, .55, .6, .1), 'speil_h': (.5, .55, .6, .1),
    'speil_m': (.5, .55, .6, .1), 'hud': (.72, .47, .34, .75), 'har': (.09, .05, .03, .9), 'jakke': (.8, .8, .8, .85), 'bukse': (.06, .075, .12, .9),
    'sko': (.03, .03, .03, .8), 'hvit': (.82, .82, .8, .6), 'hjelm': (.8, .8, .78, .4), 'elg': (.085, .05, .032, .95), 'elg_bein': (.3, .26, .21, .95),
    'gevir': (.36, .26, .16, .8), 'vegg': (.85, .85, .85, .85), 'list': (.85, .85, .82, .7), 'tak': (.07, .072, .08, .85), 'tak_rod': (.3, .085, .05, .85),
    'mur': (.36, .36, .35, .95), 'vindu': (.06, .1, .13, .08), 'dor': (.05, .14, .13, .5), 'butikk': (.09, .13, .15, .08), 'markise': (.02, .32, .29, .8),
    'stamme': (.12, .07, .04, .95), 'bjork': (.72, .7, .66, .9), 'gran': (.035, .1, .045, .95), 'lauv': (.17, .3, .07, .95), 'stolpe': (.25, .27, .28, .5),
    'rod': (.75, .03, .02, .5), 'gul': (.85, .45, .02, .5), 'gronn': (.02, .5, .12, .5), 'tre': (.33, .2, .1, .85), 'ball': (.8, .1, .05, .5),
    'blaalys': (.02, .10, .75, .25), 'ambgul': (.80, .58, .03, .35), 'ambgronn': (.02, .28, .10, .4), 'oransje': (.85, .20, .02, .6),
    'buss': (.02, .3, .27, .3), 'lampe': (.9, .88, .8, .4), 'refleks': (.65, .85, .05, .7), 'grus': (.3, .3, .29, .95),
}
MAT = {}
def mat(n):
    if n not in MAT:
        r, g, b, ru = FARGER[n]
        m = bpy.data.materials.new(n); m.use_nodes = True
        p = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
        p.inputs['Base Color'].default_value = (r, g, b, 1); p.inputs['Roughness'].default_value = ru
        p.inputs['Metallic'].default_value = .6 if n == 'metall' else 0
        MAT[n] = m
    return MAT[n]

def ny(bm, navn, m, bevel=0, seg=2, glatt=40):
    me = bpy.data.meshes.new('d_' + navn); bm.to_mesh(me); bm.free(); me.materials.append(mat(m))
    o = bpy.data.objects.new('d_' + navn, me); bpy.context.scene.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35)
    o['glatt'] = glatt
    return o

def boks(x0, x1, y0, y1, z0, z1, m, bevel=0, seg=1, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts)
    bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), verts=bm.verts)
    return ny(bm, m, m, bevel, seg, **k)

def ror(a, b, r0, r1, m, n=8, **k):
    a, b = Vector(a), Vector(b); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r0, radius2=r1, depth=(b - a).length)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=bm.verts)
    return ny(bm, m, m, **k)

def kule(c, r, m, n=2, stoy=0, **k):
    r = r if isinstance(r, tuple) else (r, r, r); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1)
    for v in bm.verts:
        f = 1 + rnd.uniform(-stoy, stoy); v.co = Vector((v.co.x * r[0] * f, v.co.y * r[1] * f, v.co.z * r[2] * f)) + Vector(c)
    return ny(bm, m, m, glatt=80 if not stoy else 25, **k)

def kapsel(a, b, r0, r1, m, n=8):
    return [ror(a, b, r0, r1, m, n, glatt=80), kule(a, r0, m, 1), kule(b, r1, m, 1)]

# Profil i XZ-planet ekstrudert i Y. topp = innskrenking over høyden 'fra'.
def profil(p, y0, y1, m, bevel=0, seg=2, **k):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y0, z)) for x, z in p])
    e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, y1 - y0, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return ny(bm, m, m, bevel, seg, **k)

def flate(p, m, tykk=0, **k):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new(v) for v in p]); f.normal_update()
    if tykk:
        n = f.normal * tykk; e = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=n, verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return ny(bm, m, m, **k)

def ring(c, akse, R, r, m, n=28, k=8):
    bm = bmesh.new(); akse = Vector(akse).normalized(); q = akse.to_track_quat('Z', 'Y'); V = []
    for i in range(n):
        a = 2 * math.pi * i / n; d = Vector((math.cos(a), math.sin(a), 0)); rad = []
        for j in range(k):
            b = 2 * math.pi * j / k; rad.append(bm.verts.new(Vector(c) + q @ (d * (R + r * math.cos(b)) + Vector((0, 0, r * math.sin(b))))))
        V.append(rad)
    for i in range(n):
        for j in range(k):
            bm.faces.new((V[i][j], V[(i + 1) % n][j], V[(i + 1) % n][(j + 1) % k], V[i][(j + 1) % k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return ny(bm, m, m, glatt=80)

# Slår sammen deler til ett objekt per material, under en node med gitt navn.
def flat(d):
    for x in d:
        if isinstance(x, (list, tuple)): yield from flat(x)
        elif x: yield x

ROT = []
def samle(navn, deler, pivot=(0, 0, 0), under=None):
    node = bpy.data.objects.new(navn, None); bpy.context.scene.collection.objects.link(node)
    grupper = {}; deler = list(flat(deler)); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); masker = []
    for o in deler:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(o.get('glatt', 40))); masker.append(me)
    for o, me in zip(deler, masker):
        t = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(t)
        grupper.setdefault(me.materials[0].name, []).append(t); bpy.data.objects.remove(o, do_unlink=True)
    for n, obs in grupper.items():
        for x in bpy.context.selected_objects: x.select_set(False)
        for x in obs: x.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; me = o.data
        me.transform(Matrix.Translation(-Vector(pivot)))
        # UV i meter etter dominerende retning, så teksturer får samme målestokk overalt.
        for l in list(me.uv_layers): me.uv_layers.remove(l)
        if n in ('vegg', 'tak', 'tak_rod', 'mur', 'interior', 'interior_lys', 'himling'):
            uv = me.uv_layers.new(name='UVMap')
            for f in me.polygons:
                a = f.normal
                for li in f.loop_indices:
                    c = me.vertices[me.loops[li].vertex_index].co
                    if n.startswith('tak'): uv.data[li].uv = (c.x if abs(a.y) > abs(a.x) else c.y, c.z * 1.4)
                    else: uv.data[li].uv = (c.y if abs(a.x) > abs(a.y) else c.x, c.z)
        o.name = me.name = navn + '__' + n; o.parent = node
    if under:
        node.parent = under; node.location = Vector(pivot)
    else: ROT.append(node)
    return node

# ---------- Førerplass ----------
def mykt(a, b, x):
    t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# Dashbordet er én flate trukket på tvers av bilen. Det løfter seg foran føreren og trekker seg unna passasjeren.
def dashprofil(y):
    h = .058 * (1 - mykt(.215, .36, abs(y - .37))); d = .05 * mykt(.16, -.26, y) + .02 * mykt(.60, .77, abs(y))
    top = [(1.09, .925), (.96, .948 + h * .35), (.82, .962 + h * .85), (.72, .966 + h), (.672, .962 + h), (.652, .953 + h), (.645, .941 + h), (.650, .931 + h), (.664, .926 + h)]
    felt = [(.664, .926 + h), (.690, .915 + h * .8), (.700, .802)]
    hylle = [(.700, .802), (.664, .797), (.622, .790), (.598, .779), (.588, .760), (.590, .735)]
    under = [(.590, .735), (.612, .690), (.665, .64), (.70, .56)]
    return [[(x + d, z) for x, z in p] for p in (top, felt, hylle, under)]

def loft(del_nr, m, y0=-.77, y1=.77, n=56, ut=0, **k):
    bm = bmesh.new(); V = [[bm.verts.new((x - ut, y0 + (y1 - y0) * i / n, z)) for x, z in dashprofil(y0 + (y1 - y0) * i / n)[del_nr]] for i in range(n + 1)]
    for a, b in zip(V, V[1:]):
        for j in range(len(a) - 1): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    return ny(bm, m, m, glatt=k.get('glatt', 60))

def platen(p, m, dybde, bevel=0, seg=2):  # flate med tykkelse bakover (+X)
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new(v) for v in p]); e = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(dybde, 0, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return ny(bm, m, m, bevel, seg)

# To luftdyser over hverandre, med lameller og en tynn list under
def luft(y0, y1, skra=0):
    d = []; dx = dashprofil((y0 + y1) / 2)[1][1][0] - .690
    for z0, z1 in ((.876, .916), (.822, .862)):
        x = .672 + dx; p = lambda u, z: (x + (z - .87) * -.12, y0 + (y1 - y0) * u + skra * (z - .87), z)
        d += [platen([p(0, z0), p(1, z0), p(1, z1), p(0, z1)], 'interior', .03, .005, 2)]
        i = .007; q = lambda u, z: (x - .002 + (z - .87) * -.12, y0 + i + (y1 - y0 - 2 * i) * u + skra * (z - .87), z)
        d += [platen([q(0, z0 + i), q(1, z0 + i), q(1, z1 - i), q(0, z1 - i)], 'svart', .006)]
        for z in (z0 + .0135, z0 + .0245): d += [boks(x - .009, x + .002, y0 + i, y1 - i, z, z + .003, 'interior_lys', .001)]
        d += [boks(x - .012, x - .001, (y0 + y1) / 2 - .006, (y0 + y1) / 2 + .006, z0 + .012, z1 - .010, 'metall', .002)]
    return d

# Sidespeil: ett helt hus med avrundede hjørner, der glasset ligger litt inne i rammen. Vendt mot føreren.
def sidespeil(s):
    n = 40; m = Matrix.Translation((.735, s * 1.02, 1.035)) @ Matrix.Rotation(math.radians(s * 17), 4, 'Z')
    def omriss(b, h, x, dz=0):  # litt lavere ytterst enn innerst
        r = []
        for i in range(n):
            a = 2 * math.pi * (i + .5) / n; c, q = math.cos(a), math.sin(a)
            y, z = b * math.copysign(abs(c) ** .5, c), h * math.copysign(abs(q) ** .5, q)
            r.append((x, s * y, z * (1 - .07 * y / b) + dz))
        return r
    def skall(snitt, mt, lokk):
        bm = bmesh.new(); V = [[bm.verts.new(v) for v in o] for o in snitt]
        for a, b in zip(V, V[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        if lokk: bm.faces.new(V[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return ny(bm, mt, mt, glatt=50)
    d = [skall([omriss(.124, .079, .004), omriss(.127, .082, .014), omriss(.126, .081, .04), omriss(.118, .074, .075), omriss(.100, .061, .105), omriss(.070, .041, .125), omriss(.030, .018, .133)], 'panser', True),
         skall([omriss(.1235, .0785, .006), omriss(.1225, .0775, -.002), omriss(.1175, .0725, -.002), omriss(.1150, .0700, .007)], 'svart', True)]
    glass = flate(omriss(.1155, .0705, .0035)[::s], 'speil_v' if s > 0 else 'speil_h'); d.append(glass)
    for o in d: o.matrix_world = m
    # Kort arm fra døra og inn i undersiden av huset
    d.append(ror((.800, s * .765, .945), (.800, s * .955, .985), .030, .021, 'svart', 14, glatt=70))
    return d

def forerplass():
    d = [loft(0, 'interior'), loft(1, 'interior_lys'), loft(2, 'interior'), loft(3, 'interior_lys')]
    # Tynn lyslist under kanten, og en dempet metallist på passasjersiden
    for y0, y1 in ((-.745, -.345),):
        x = dashprofil(-.5)[1][1][0] - .006
        d += [boks(x, x + .02, -.605, -.345, .862, .868, 'aksent', .001), boks(x + .003, x + .02, -.605, -.345, .812, .855, 'interior', .004), boks(x + .003, x + .02, -.605, -.345, .875, .912, 'interior', .004)]
    for a, b, s in ((.632, .742, .1), (.005, .118, -.1), (-.325, -.212, .1), (-.742, -.625, -.1)): d += luft(a, b, s)
    # Instrumentpanelet: bred, sekskantet ramme med skjerm, lent mot føreren
    def sekskant(b, h, x): return [(x + z * .30, .37 + y, .914 + z) for y, z in ((-b * .86, -h), (b * .86, -h), (b, 0), (b * .90, h), (-b * .90, h), (-b, 0))]
    d += [platen(sekskant(.238, .064, .658), 'svart', .03, .004, 2), platen(sekskant(.241, .0665, .664), 'interior_lys', .02, .003, 2), flate(sekskant(.226, .054, .6565)[::-1], 'skjerm')]
    # Stående midtskjerm, vendt litt mot føreren
    m = Matrix.Translation((.632, -.103, .842)) @ Matrix.Rotation(math.radians(-9), 4, 'Z') @ Matrix.Rotation(math.radians(13), 4, 'Y')
    for o in (boks(0, .016, -.088, .088, -.137, .137, 'svart', .006, 3), boks(.006, .03, -.080, .080, -.128, .128, 'interior', .004), flate([(-.0012, -.0805, -.1295), (-.0012, .0805, -.1295), (-.0012, .0805, .1295), (-.0012, -.0805, .1295)][::-1], 'skjerm_midt')):
        o.matrix_world = m; d.append(o)
    # Midtkonsoll med girvelger og koppholdere
    d += [profil([(-.32, .40), (-.32, .60), (.10, .60), (.36, .625), (.56, .70), (.64, .70), (.64, .40)], -.125, .125, 'interior', .02, 3), boks(-.28, .06, -.10, .10, .595, .625, 'interior_lys', .012, 3)]
    d += [boks(.20, .28, -.03, .03, .612, .655, 'svart', .014, 3), boks(.205, .275, -.026, .026, .652, .658, 'metall', .002), ring((.40, .055, .652), (-.1, 0, 1), .036, .004, 'metall', 20, 6), ring((.40, -.055, .652), (-.1, 0, 1), .036, .004, 'metall', 20, 6)]
    for s in (1, -1):
        # A-stolpe: bred nederst, med mørk innvendig kledning
        d += [ror((1.07, s * .805, .90), (.12, s * .583, 1.488), .045, .036, 'stolpe_inne', 14, glatt=80)]
        d += [ror((.10, s * .60, 1.435), (-.9, s * .60, 1.45), .036, .04, 'himling', 10, glatt=60)]
        # Dør: overkant, trekk, armlene, håndtak og høyttaler
        d += [profil([(1.05, .35), (1.05, .895), (.75, .92), (-.95, .952), (-.95, .35)], s * .755, s * .84, 'interior', .015), profil([(.70, .56), (.70, .86), (-.55, .875), (-.55, .56)], s * .742, s * .76, 'interior_lys', .008)]
        d += [profil([(.50, .62), (.44, .705), (-.34, .72), (-.40, .62)], s * .675, s * .76, 'interior', .02, 3), boks(.22, .40, min(s * .715, s * .74), max(s * .715, s * .74), .80, .825, 'metall', .006, 2)]
        d += [boks(.16, .34, min(s * .69, s * .74), max(s * .69, s * .74), .712, .722, 'svart', .003)]
        d += [profil([(-.22, .94), (-.36, .94), (-.42, 1.45), (-.32, 1.45)], s * .64, s * .80, 'stolpe_inne', .01)]
        d += [flate([(.98, s * .775, .90), (.72, s * .775, .925), (.72, s * .728, 1.10)], 'svart', .012)]
        d += sidespeil(s)
    # Tak med solskjermer
    d += [boks(-.9, .22, -.60, .60, 1.44, 1.47, 'himling', .01), boks(.10, .26, -.66, .66, 1.425, 1.47, 'himling', .015, 2)]
    for s in (1, -1): d += [boks(.02, .20, min(s * .11, s * .50), max(s * .11, s * .50), 1.417, 1.432, 'solskjerm', .007, 3)]
    # Innvendig speil med ramme, vendt mot føreren
    m = Matrix.Translation((.47, 0, 1.335)) @ Matrix.Rotation(math.radians(-16), 4, 'Z')
    def oval(b, h, x): return [(x, b * (abs(math.cos(a)) ** .42) * (1 if math.cos(a) > 0 else -1), h * (abs(math.sin(a)) ** .55) * (1 if math.sin(a) > 0 else -1)) for a in [2 * math.pi * (i + .5) / 28 for i in range(28)]]
    for o in (platen(oval(.135, .041, -.003), 'svart', .03, .004, 2), flate(oval(.128, .034, -.0055)[::-1], 'speil_m')):
        o.matrix_world = m; d.append(o)
    # Armen er festet bak overkanten av rammen, så den aldri går foran glasset.
    d += [ror((.492, 0, 1.384), (.29, 0, 1.445), .009, .013, 'svart', 12, glatt=80), boks(.22, .33, -.05, .05, 1.425, 1.455, 'svart', .012, 3)]
    # Panser
    bm = bmesh.new(); N, M = 9, 10; V = []
    for i in range(N):
        t = i / (N - 1); x = 1.02 + t * 1.02
        V.append([bm.verts.new((x - .16 * (u * u) * t, u * (.80 - .06 * t), .905 - .07 * t - .14 * t ** 4 - .055 * abs(u) ** 3 + .012 * (1 - min(1, abs(abs(u) - .62) * 5)))) for u in [2 * j / (M - 1) - 1 for j in range(M)]])
    for i in range(N - 1):
        for j in range(M - 1): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
    d += [ny(bm, 'panser', 'panser', glatt=80)]
    for y0, y1 in ((.62, -.02), (-.10, -.66)): d += [ror((1.045, y0, .922), (1.075, y1, .925), .009, .006, 'sort', 6)]
    # Seter
    for y in (.37, -.37):
        d += [boks(-.38, .14, y - .25, y + .25, .40, .54, 'interior_lys', .05, 3), profil([(-.30, .48), (-.44, 1.02), (-.56, 1.0), (-.44, .46)], y - .24, y + .24, 'interior_lys', .05, 3), boks(-.60, -.50, y - .13, y + .13, 1.05, 1.24, 'interior_lys', .04, 3)]
    samle('forerplass', d)
    # Ratt: lavt plassert så instrumentene er synlige over kransen. Pivot i navet, dreier om egen akse.
    akse = Vector((-math.cos(math.radians(24)), 0, math.sin(math.radians(24)))); c = Vector((.40, .37, .778)); q = akse.to_track_quat('Z', 'X')
    bm = bmesh.new(); V = []; n, k = 48, 10
    for i in range(n):  # flat nederst (+X i rattets egne akser), tykkere der hendene holder
        a = 2 * math.pi * i / n; R = .176; ned = math.cos(a); R = min(R, .146 / ned) if ned > .1 else R
        t = .0155 + .0025 * max(0, 1 - abs(abs(math.atan2(math.sin(a), -math.cos(a))) - math.radians(75)) / .5)
        V.append([bm.verts.new((math.cos(a) * (R + t * math.cos(b)), math.sin(a) * (R + t * math.cos(b)), t * .92 * math.sin(b))) for b in [2 * math.pi * j / k for j in range(k)]])
    for i in range(n):
        for j in range(k): bm.faces.new((V[i][j], V[(i + 1) % n][j], V[(i + 1) % n][(j + 1) % k], V[i][(j + 1) % k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    r = [ny(bm, 'interior', 'interior', glatt=80), boks(-.046, .060, -.070, .070, -.034, .010, 'interior', .022, 4), boks(-.012, .012, -.012, .012, .008, .012, 'metall', .005, 3)]
    for s in (1, -1):
        r += [boks(-.024, .020, min(s * .055, s * .168), max(s * .055, s * .168), -.016, .002, 'svart', .008, 3), boks(-.017, .012, min(s * .078, s * .122), max(s * .078, s * .122), .000, .005, 'interior_lys', .003, 2), boks(-.0035, -.0015, min(s * .080, s * .120), max(s * .080, s * .120), .004, .0062, 'metall')]
    r += [boks(.05, .142, -.030, .030, -.016, .000, 'svart', .008, 3), boks(.062, .134, -.018, .018, -.004, .003, 'metall', .003, 2)]
    ratt = samle('ratt', r); ratt.location = c; ratt.rotation_mode = 'QUATERNION'
    x = Vector((0, 0, -1)) - akse * Vector((0, 0, -1)).dot(akse); x.normalize(); y = akse.cross(x)
    ratt.rotation_quaternion = Matrix((x, y, akse)).transposed().to_quaternion()

def bakplass():
    # Det føreren ser over skulderen: baksete, bakdører, C-stolper, hattehylle og ramma rundt bakruta
    d = [boks(-1.28, -.74, -.62, .62, .36, .52, 'interior_lys', .05, 3), boks(-1.86, -1.40, -.68, .68, .895, .92, 'interior', .008)]
    for y0, y1 in ((-.63, -.215), (-.205, .205), (.215, .63)): d += [profil([(-1.14, .48), (-1.31, .985), (-1.44, .975), (-1.28, .46)], y0, y1, 'interior_lys', .04, 3)]
    for y in (.41, -.41): d += [boks(-1.43, -1.35, y - .115, y + .115, .985, 1.105, 'interior_lys', .035, 3)]
    for s in (1, -1):
        d += [profil([(-.93, .35), (-.93, .952), (-1.70, .972), (-1.70, .35)], s * .755, s * .84, 'interior', .015), profil([(-1.02, .60), (-1.02, .87), (-1.32, .885), (-1.32, .60)], s * .742, s * .76, 'interior_lys', .008)]
        # C-stolpen er bred. Den er en av grunnene til at du også må se i sidespeilet.
        d += [profil([(-1.24, .955), (-1.92, .955), (-1.66, 1.45), (-1.40, 1.45)], s * .635, s * .79, 'stolpe_inne', .015, 2)]
        d += [ror((-1.92, s * .665, .94), (-1.60, s * .575, 1.42), .045, .045, 'stolpe_inne', 12, glatt=80), ror((-.88, s * .60, 1.45), (-1.62, s * .59, 1.42), .04, .042, 'himling', 10, glatt=60)]
    d += [boks(-1.58, -.88, -.60, .60, 1.44, 1.47, 'himling', .01), boks(-1.68, -1.54, -.60, .60, 1.385, 1.455, 'stolpe_inne', .018, 3)]
    d += [boks(-2.02, -1.86, -.72, .72, .45, .945, 'interior', .03, 3)]
    # Høyt bremselys og varmetråder i ruta
    d += [boks(-1.70, -1.64, -.13, .13, 1.365, 1.39, 'svart', .008, 2)]
    for i in range(6):
        t = (i + 1) / 7; x = -1.915 + t * .29; z = .965 + t * .41; b = .62 - t * .07
        d += [boks(x - .0006, x + .0006, -b, b, z - .0008, z + .0008, 'svart')]
    samle('bakplass', d)

def menneske(navn, h=1.75, bukse='bukse', hjelm=False):
    k = h / 1.75; P = lambda x, y, z: (x * k, y * k, z * k); d = []
    bm = bmesh.new(); V = []
    for z, rx, ry in ((.86, .115, .165), (1.0, .105, .15), (1.2, .125, .185), (1.38, .115, .205), (1.46, .07, .11)):
        V.append([bm.verts.new(P(rx * math.cos(a), ry * math.sin(a), z)) for a in [i * math.pi / 6 for i in range(12)]])
    for a, b in zip(V, V[1:]):
        for i in range(12): bm.faces.new((a[i], a[(i + 1) % 12], b[(i + 1) % 12], b[i]))
    bm.faces.new(V[0][::-1]); bm.faces.new(V[-1])
    d += [ny(bm, 'jakke', 'jakke', glatt=70), ror(P(0, 0, 1.44), P(.01, 0, 1.55), .05 * k, .048 * k, 'hud'), kule(P(.018, 0, 1.635), (.098 * k, .078 * k, .118 * k), 'hud')]
    d += [kule(P(-.012, 0, 1.672), (.108 * k, .089 * k, .102 * k), 'hjelm' if hjelm else 'har', 2)]
    if hjelm: d[-1].scale = (1.12, 1.12, 1.0); d[-1].location.z = -.0
    rot = samle(navn, d)
    for s, n in ((1, 'v'), (-1, 'h')):
        samle(f'{navn}_bein_{n}', [kapsel(P(0, s * .082, .88), P(.015, s * .082, .48), .082 * k, .058 * k, bukse), kapsel(P(.015, s * .082, .48), P(-.01, s * .082, .09), .057 * k, .042 * k, bukse), boks(-.085 * k, .17 * k, (s * .082 - .045) * k, (s * .082 + .045) * k, 0, .085 * k, 'sko', .02 * k, 2)], P(0, s * .082, .9), rot)
        samle(f'{navn}_arm_{n}', [kapsel(P(0, s * .21, 1.38), P(-.01, s * .245, 1.1), .052 * k, .043 * k, 'jakke'), kapsel(P(-.01, s * .245, 1.1), P(.06, s * .24, .86), .042 * k, .033 * k, 'jakke'), kule(P(.075, s * .24, .82), .042 * k, 'hud', 1)], P(0, s * .21, 1.38), rot)
    return rot

def sensor():
    d = [kapsel((-.22, 0, .60), (-.32, 0, 1.0), .13, .155, 'jakke', 12), ror((-.33, 0, 1.08), (-.32, 0, 1.2), .05, .048, 'hud'), kule((-.295, 0, 1.285), (.10, .08, .12), 'hud', 3), kule((-.328, 0, 1.325), (.108, .09, .105), 'har', 3)]
    # Ører, nese og briller, så ansiktet leses fra førersetet
    d += [kapsel((-.205, 0, 1.30), (-.182, 0, 1.262), .012, .017, 'hud', 8)]
    for s in (1, -1): d += [kule((-.292, s * .082, 1.275), (.021, .012, .033), 'hud', 2), ring((-.197, s * .036, 1.302), (1, 0, 0), .026, .0035, 'sort', 16, 5), ror((-.20, s * .061, 1.305), (-.29, s * .084, 1.305), .003, .003, 'sort', 5)]
    d += [ror((-.194, -.011, 1.306), (-.194, .011, 1.306), .003, .003, 'sort', 5)]
    for s in (1, -1):
        d += [kapsel((-.22, s * .10, .60), (.24, s * .11, .62), .085, .065, 'bukse'), kapsel((.24, s * .11, .62), (.40, s * .11, .22), .06, .05, 'bukse'), kapsel((-.32, s * .20, 1.03), (-.16, s * .24, .78), .052, .045, 'jakke'), kapsel((-.16, s * .24, .78), (.10, s * .09, .80), .042, .034, 'jakke'), kule((.12, s * .08, .81), .042, 'hud', 1)]
    b = boks(-.13, .13, -.10, .10, -.006, .006, 'sort', .004); p = boks(-.12, .11, -.09, .09, .006, .010, 'hvit')
    for o in (b, p): o.matrix_world = Matrix.Translation((.15, 0, .81)) @ Matrix.Rotation(math.radians(-28), 4, 'Y')
    d += [b, p]
    for o in flat(d): o.matrix_world = Matrix.Translation((0, -.37, 0)) @ o.matrix_world
    samle('sensor', d)

def syklist():
    d = []
    F, B, K, S, G = (.53, 0, .34), (-.53, 0, .34), (-.05, 0, .30), (-.2, 0, .86), (.36, 0, .88)
    for a, b, r in ((B, K, .016), (B, S, .013), (K, S, .019), (K, G, .021), (S, G, .019), (G, F, .017), (G, (.30, 0, 1.03), .015), (S, (-.23, 0, .95), .015)): d += [ror(a, b, r, r, 'lakk', 6, glatt=60)]
    d += [ror((.31, -.27, 1.03), (.31, .27, 1.03), .014, .014, 'sort', 6), boks(-.36, -.10, -.07, .07, .94, .985, 'sort', .02, 2), ror((-.05, -.10, .30), (-.05, .10, .30), .035, .035, 'metall', 8), boks(-.62, -.58, -.03, .03, .72, .78, 'baklys', .008), boks(.40, .44, -.03, .03, .88, .95, 'frontlys', .008)]
    # Fører, lent framover
    d += [kapsel((-.22, 0, 1.02), (.06, 0, 1.42), .13, .15, 'refleks', 10), ror((.09, 0, 1.47), (.13, 0, 1.56), .05, .045, 'hud'), kule((.165, 0, 1.635), (.10, .08, .115), 'hud'), kule((.145, 0, 1.69), (.135, .10, .085), 'hjelm')]
    for s in (1, -1): d += [kapsel((.07, s * .17, 1.40), (.17, s * .25, 1.17), .048, .04, 'refleks'), kapsel((.17, s * .25, 1.17), (.31, s * .23, 1.06), .038, .032, 'refleks'), kule((.32, s * .23, 1.055), .04, 'hud', 1)]
    rot = samle('syklist', d)
    for p, n in ((F, 'foran'), (B, 'bak')):
        h = [ring(p, (0, 1, 0), .325, .017, 'dekk', 24, 6), ring(p, (0, 1, 0), .305, .009, 'metall', 24, 4), ror((p[0], -.04, p[2]), (p[0], .04, p[2]), .022, .022, 'metall', 6)]
        for i in range(8): a = i * math.pi / 8 * 2; h += [ror(p, (p[0] + .3 * math.cos(a), 0, p[2] + .3 * math.sin(a)), .003, .003, 'metall', 3)]
        samle(f'syklist_hjul_{n}', h, p, rot)
    for s, n, dz in ((1, 'v', .17), (-1, 'h', -.17)):
        hofte = Vector((-.2, s * .09, .98)); fot = Vector((-.05 + .02, s * .13, .32 - dz)); kne = (hofte + fot) / 2 + Vector((.23, 0, .10 if dz < 0 else .03))
        samle(f'syklist_bein_{n}', [kapsel(hofte, kne, .08, .057, 'bukse'), kapsel(kne, fot + Vector((-.03, 0, .06)), .055, .04, 'bukse'), boks(fot.x - .08, fot.x + .15, fot.y - .04, fot.y + .04, fot.z - .02, fot.z + .06, 'sko', .02, 2)], hofte, rot)

# Hjulene er egne ledd, ett per aksel, så de kan rulle. Hullene i felgen gjør at det synes.
def hjulpar(navn, rot, W, R, felg, inn, hull):
    for x, n in ((navn[1], 'foran'), (navn[2], 'bak')):
        d = []
        for s in (1, -1):
            d += [ror((x, s * (W - inn), R), (x, s * (W + .013), R), R, R, 'dekk', 24, glatt=40), ror((x, s * (W - .02), R), (x, s * (W + .024), R), felg, felg * .92, 'metall', 18, glatt=40)]
            d += [ror((x, s * (W + .02), R), (x, s * (W + .045), R), felg * .26, felg * .2, 'metall', 10, glatt=40)]
            for i in range(hull): a = 2 * math.pi * i / hull; p = (x + felg * .62 * math.cos(a), R + felg * .62 * math.sin(a)); d += [ror((p[0], s * W, p[1]), (p[0], s * (W + .028), p[1]), felg * .2, felg * .2, 'sort', 8)]
        samle(f'{navn[0]}_hjul_{n}', d, (x, 0, R), rot)

def buss():
    L, W = 6.0, 1.26; d = [boks(-L, L, -W, W, .36, 3.0, 'buss', .13, 4), boks(-L + .3, L - .4, -W + .1, W - .1, 2.98, 3.14, 'hvit', .06, 2), boks(-L + .1, L - .1, -W + .02, W - .02, .25, .5, 'sort', .03)]
    for s in (1, -1):
        d += [boks(-L + .35, L - .55, min(s * (W - .03), s * (W + .012)), max(s * (W - .03), s * (W + .012)), 1.32, 2.55, 'vindu', .02), boks(-L + .1, L - .1, min(s * W, s * (W + .008)), max(s * W, s * (W + .008)), .92, 1.04, 'hvit')]
        for x in [-4.3 + 1.72 * i for i in range(6)]: d += [boks(x - .035, x + .035, min(s * W, s * (W + .02)), max(s * W, s * (W + .02)), 1.32, 2.55, 'sort')]
        n = 'blink_v' if s > 0 else 'blink_h'
        d += [boks(L - .04, L + .02, s * 1.03 - .1, s * 1.03 + .1, .92, 1.02, n, .01), boks(-L - .02, -L + .04, s * 1.06 - .07, s * 1.06 + .07, 1.12, 1.32, n, .01), boks(2.9, 3.05, min(s * W, s * (W + .02)), max(s * W, s * (W + .02)), 1.12, 1.2, n)]
        d += [boks(L - .04, L + .02, s * .92 - .19, s * .92 + .19, .70, .88, 'frontlys', .03, 2), boks(-L - .02, -L + .04, s * 1.06 - .07, s * 1.06 + .07, .80, 1.08, 'baklys', .01), boks(L - .1, L + .28, s * 1.38 - .06, s * 1.38 + .06, 1.75, 2.25, 'sort', .03, 2)]
    for x in (4.75, .55): d += [boks(x - .62, x + .62, -W - .025, -W, .42, 2.55, 'vindu', .02), boks(x - .015, x + .015, -W - .035, -W, .42, 2.55, 'sort')]
    d += [boks(L - .03, L + .015, -W + .10, W - .10, 1.30, 2.62, 'vindu', .05, 3), boks(L - .03, L + .025, -.8, .8, 2.66, 2.9, 'sort', .02), boks(-L - .015, -L + .03, -.95, .95, 1.75, 2.6, 'vindu', .05, 3), boks(L, L + .03, -.27, .27, .50, .61, 'skilt'), boks(-L - .03, -L, -.27, .27, .62, .73, 'skilt')]
    hjulpar(('buss', 3.6, -3.1), samle('buss', d), W, .5, .29, .30, 8)

# Varebilen og ambulansen har samme karosseri.
def kassebil(navn, m):
    L, W = 2.75, .98
    side = [(-L, .42), (-L, 2.12), (-L + .12, 2.24), (1.05, 2.24), (1.32, 2.14), (1.98, 1.28), (2.62, 1.06), (L, .86), (L, .42)]
    d = [profil(side, -W, W, m, .07, 3), boks(-L + .05, L - .02, -W + .03, W - .03, .28, .5, 'sort', .04, 2)]
    d += [flate([(1.36, -.80, 2.09), (1.97, -.86, 1.305), (1.97, .86, 1.305), (1.36, .80, 2.09)], 'vindu', .012)]
    for s in (1, -1):
        d += [profil([(.62, 1.34), (.62, 2.0), (1.16, 2.0), (1.70, 1.34)], min(s * (W - .02), s * (W + .012)), max(s * (W - .02), s * (W + .012)), 'vindu', .02)]
        d += [boks(L - .10, L + .015, s * .74 - .17, s * .74 + .17, .74, .92, 'frontlys', .03, 2), boks(-L - .015, -L + .04, s * .88 - .07, s * .88 + .07, .95, 1.42, 'baklys', .01)]
        n = 'blink_v' if s > 0 else 'blink_h'
        d += [boks(L - .12, L + .012, s * .93 - .04, s * .93 + .04, .74, .9, n, .01), boks(-L - .016, -L + .04, s * .88 - .07, s * .88 + .07, 1.44, 1.56, n, .01), boks(1.62, 1.80, s * 1.12 - .10, s * 1.12 + .10, 1.30, 1.58, 'sort', .03, 2)]
    d += [boks(L - .03, L + .02, -.52, .52, .62, .84, 'sort', .02), boks(L, L + .03, -.26, .26, .46, .57, 'skilt'), boks(-L - .03, -L, -.26, .26, .62, .73, 'skilt'), boks(-L - .012, -L, -.012, .012, .55, 2.1, 'sort')]
    if navn == 'ambulanse':
        for s in (1, -1):
            a, b = min(s * W, s * (W + .008)), max(s * W, s * (W + .008))
            for i in range(9): d += [boks(-2.6 + i * .5, -2.35 + i * .5, a, b, .98 + .22 * (i % 2), 1.20 + .22 * (i % 2), 'ambgronn'), boks(-2.35 + i * .5, -2.1 + i * .5, a, b, .98 + .22 * (i % 2), 1.20 + .22 * (i % 2), 'hvit')]
            d += [boks(-1.7, .3, a, b, 1.55, 1.98, 'hvit', .03)]
            d += [boks(-L - .012, -L + .02, s * .55 - .3, s * .55 + .3, 1.55, 2.0, 'vindu', .02), boks(2.60, 2.70, s * .30 - .07, s * .30 + .07, .90, .97, 'blaalys', .01)]
            d += [boks(.88, 1.10, s * .52 - .30, s * .52 + .30, 2.24, 2.40, 'blaalys', .04, 2), boks(-2.62, -2.44, s * .70 - .16, s * .70 + .16, 2.24, 2.38, 'blaalys', .04, 2)]
        d += [boks(.86, 1.12, -.22, .22, 2.24, 2.36, 'sort', .03)]
    else:
        for s in (1, -1): d += [boks(-L - .012, -L + .02, s * .45 - .32, s * .45 + .32, 1.45, 1.95, 'vindu', .02)]
    hjulpar((navn, 1.82, -1.72), samle(navn, d), W, .35, .215, .24, 6)

def elg():
    d = [kule((0, 0, 1.45), (.78, .29, .37), 'elg', 3), kule((.48, 0, 1.62), (.40, .25, .38), 'elg', 2), kule((-.55, 0, 1.45), (.34, .27, .34), 'elg', 2), kapsel((.62, 0, 1.68), (1.08, 0, 1.86), .22, .145, 'elg', 10), kapsel((1.08, 0, 1.88), (1.52, 0, 1.63), .125, .095, 'elg', 10), kule((1.60, 0, 1.585), (.15, .095, .105), 'elg', 2), kapsel((1.12, 0, 1.74), (1.08, 0, 1.48), .05, .03, 'elg', 6), kule((-.88, 0, 1.55), (.05, .04, .09), 'elg', 1)]
    for s in (1, -1):
        d += [kule((1.0, s * .17, 2.04), (.05, .11, .045), 'elg', 1), ror((1.08, s * .08, 2.0), (1.03, s * .36, 2.08), .032, .035, 'gevir', 6)]
        b = [(1.13, s * .34, 2.05), (1.17, s * .60, 2.20), (1.02, s * .74, 2.38), (.84, s * .72, 2.40), (.78, s * .52, 2.24), (.90, s * .34, 2.07)]
        d += [flate(b, 'gevir', .03)]
        for p, q in (((1.17, s * .58, 2.18), (1.36, s * .66, 2.30)), ((1.14, s * .66, 2.28), (1.22, s * .86, 2.46)), ((1.02, s * .74, 2.36), (1.02, s * .90, 2.56)), ((.86, s * .72, 2.38), (.80, s * .84, 2.57)), ((1.13, s * .40, 2.08), (1.36, s * .42, 2.20))): d += [ror(p, q, .028, .008, 'gevir', 5)]
    rot = samle('elg', d)
    for x, n in ((.46, 'f'), (-.55, 'b')):
        for s, m in ((1, 'v'), (-1, 'h')):
            samle(f'elg_{n}{m}', [kapsel((x, s * .15, 1.32), (x + (.03 if n == 'f' else -.10), s * .15, .74), .13 if n == 'f' else .15, .062, 'elg', 8), kapsel((x + (.03 if n == 'f' else -.10), s * .15, .74), (x, s * .15, .09), .058, .036, 'elg_bein', 8), ror((x + .02, s * .15, 0), (x + .01, s * .15, .11), .058, .042, 'sort', 8)], (x, s * .15, 1.32), rot)

# Hund i bånd. Pelsen har materialet 'jakke', for det er det siden kan farge.
def hund():
    d = [kapsel((-.22, 0, .47), (.22, 0, .47), .115, .135, 'jakke', 10), kapsel((.27, 0, .52), (.40, 0, .67), .085, .068, 'jakke'), kule((.44, 0, .71), (.095, .075, .08), 'jakke'), kapsel((.49, 0, .695), (.59, 0, .675), .046, .034, 'jakke'), kule((.625, 0, .685), .018, 'sort', 1)]
    d += [kapsel((-.31, 0, .52), (-.46, 0, .69), .034, .018, 'jakke', 6), ror((.315, 0, .565), (.335, 0, .59), .087, .085, 'rod', 10)]
    for s in (1, -1): d += [kule((.405, s * .07, .735), (.028, .016, .062), 'jakke', 1)]
    rot = samle('hund', d)
    for x, n in ((.2, 'f'), (-.23, 'b')):
        for s, m in ((1, 'v'), (-1, 'h')):
            samle(f'hund_{n}{m}', [kapsel((x, s * .075, .44), (x - (.03 if n == 'b' else 0), s * .075, .22), .058, .032, 'jakke'), kapsel((x - (.03 if n == 'b' else 0), s * .075, .22), (x, s * .075, .035), .03, .026, 'jakke')], (x, s * .075, .45), rot)

# ---------- Bygninger. Fronten vender mot -Y ----------
def vindu(x, y, z, b, h, n, spr=True):  # n: (0,-1),(0,1),(1,0),(-1,0)
    nx, ny_ = n; d = []
    def bx(u0, u1, z0, z1, t0, t1, m):
        if nx: a = sorted((x + nx * t0, x + nx * t1)); return boks(a[0], a[1], y + u0, y + u1, z0, z1, m)
        a = sorted((y + ny_ * t0, y + ny_ * t1)); return boks(x + u0, x + u1, a[0], a[1], z0, z1, m)
    d += [bx(-b / 2, b / 2, z, z + h, -.02, .025, 'vindu')]
    for u0, u1, z0, z1 in ((-b / 2 - .1, -b / 2, z - .1, z + h + .1), (b / 2, b / 2 + .1, z - .1, z + h + .1), (-b / 2, b / 2, z + h, z + h + .1), (-b / 2 - .05, b / 2 + .05, z - .12, z)): d += [bx(u0, u1, z0, z1, 0, .06, 'list')]
    if spr: d += [bx(-.025, .025, z, z + h, .02, .045, 'list'), bx(-b / 2, b / 2, z + h * .62, z + h * .62 + .045, .02, .045, 'list')]
    return d

def saltak(x0, x1, y0, y1, z, topp, m, ut=.45, t=.16):
    ym = (y0 + y1) / 2; k = (topp - z) / (ym - y0)
    a = [(y0 - ut, z - ut * k), (ym, topp), (y1 + ut, z - ut * k), (y1 + ut, z - ut * k + t), (ym, topp + t * 1.2), (y0 - ut, z - ut * k + t)]
    bm = bmesh.new(); V0 = [bm.verts.new((x0 - .4, y, zz)) for y, zz in a]; V1 = [bm.verts.new((x1 + .4, y, zz)) for y, zz in a]
    for q in ((0, 1, 4, 5), (1, 2, 3, 4)): bm.faces.new([V0[i] for i in q]); bm.faces.new([V1[i] for i in q[::-1]])
    for i in range(6): bm.faces.new((V0[i], V0[(i + 1) % 6], V1[(i + 1) % 6], V1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    tak = ny(bm, m, m, glatt=10); d = [tak]
    for x in (x0, x1):
        d += [flate([(x, y0, z), (x, y1, z), (x, ym, topp)][:: 1 if x == x1 else -1], 'vegg')]
        for s in (0, 1):
            ya, yb = (y0 - ut, ym) if s == 0 else (y1 + ut, ym); xx = x - .43 if x == x0 else x + .40
            d += [flate([(xx, ya, z - ut * k - .04), (xx, yb, topp - .04), (xx, yb, topp + .2), (xx, ya, z - ut * k + .2)], 'list', .03)]
    return d

def hus_a():
    X, Y, H = 5, 3.9, 3.4; d = [boks(-X - .06, X + .06, -Y - .06, Y + .06, 0, .5, 'mur'), boks(-X, X, -Y, Y, .5, H, 'vegg')] + saltak(-X, X, -Y, Y, H, 6.6, 'tak')
    for x in (-X, X):
        for y in (-Y, Y): d += [boks(x - .09, x + .09, y - .09, y + .09, .5, H, 'list')]
    for x in (-3.3, 2.3, 3.9): d += vindu(x, -Y, 1.25, 1.15, 1.35, (0, -1))
    for x in (-3, 0, 3): d += vindu(x, Y, 1.25, 1.15, 1.35, (0, 1))
    for s in (1, -1): d += vindu(s * X, 0, 3.7, 1.2, 1.3, (s, 0)) + vindu(s * X, -1.9, 1.25, 1.1, 1.3, (s, 0)) + vindu(s * X, 1.9, 1.25, 1.1, 1.3, (s, 0))
    d += [boks(-.75, .35, -Y - .06, -Y, .5, 2.7, 'dor'), boks(-.88, -.75, -Y - .08, -Y, .5, 2.8, 'list'), boks(.35, .48, -Y - .08, -Y, .5, 2.8, 'list'), boks(-1.5, 1.1, -Y - 1.5, -Y, 0, .45, 'mur'), boks(-1.1, .7, -Y - 1.9, -Y - 1.5, 0, .22, 'mur')]
    d += [boks(-1.6, 1.2, -Y - 1.6, -Y + .1, 2.95, 3.08, 'tak'), boks(1.5, 2.1, .5, 1.1, 5.2, 7.2, 'mur')]
    for x in (-1.45, 1.05): d += [boks(x - .06, x + .06, -Y - 1.48, -Y - 1.36, .45, 2.95, 'list')]
    samle('hus_a', d)

def hus_b():
    X, Y, H = 4.4, 4.4, 5.9; d = [boks(-X - .06, X + .06, -Y - .06, Y + .06, 0, .6, 'mur'), boks(-X, X, -Y, Y, .6, H, 'vegg')] + saltak(-X, X, -Y, Y, H, 8.6, 'tak_rod')
    for x in (-X, X):
        for y in (-Y, Y): d += [boks(x - .09, x + .09, y - .09, y + .09, .6, H, 'list')]
    d += [boks(-X - .03, X + .03, -Y - .03, Y + .03, 3.2, 3.36, 'list')]
    for z in (1.3, 3.95):
        for x in (-2.9, 0, 2.9):
            if not (z < 2 and x == 0): d += vindu(x, -Y, z, 1.1, 1.4, (0, -1))
            d += vindu(x, Y, z, 1.1, 1.4, (0, 1))
        for s in (1, -1):
            for y in (-2.2, 2.2): d += vindu(s * X, y, z, 1.1, 1.4, (s, 0))
    d += [boks(-.55, .55, -Y - .06, -Y, .6, 2.8, 'dor'), boks(-1.3, 1.3, -Y - 1.4, -Y, 0, .5, 'mur'), boks(-1.4, 1.4, -Y - 1.5, -Y, 3.0, 3.14, 'tak_rod'), boks(-.3, .3, .7, 1.3, 7.4, 9.4, 'mur')]
    for x in (-1.2, 1.2): d += [boks(x - .06, x + .06, -Y - 1.36, -Y - 1.24, .5, 3.0, 'list')]
    samle('hus_b', d)

def hus_c():
    d = [boks(-5.5, 5.5, -4, 4, 0, 3.2, 'mur'), boks(-6, 3, -4.6, 3.6, 3.2, 6.2, 'vegg'), boks(-6.15, 3.15, -4.75, 3.75, 6.2, 6.42, 'sort'), boks(3, 5.6, -4.1, 4.1, 3.2, 3.36, 'sort')]
    for x0, x1, z0, z1, y in ((-5.2, -1.2, 3.9, 5.7, -4.6), (-.4, 2.3, 4.4, 5.7, -4.6), (-4.6, -1.6, .6, 2.6, -4), (2.6, 5.0, .15, 2.6, -4)): d += [boks(x0, x1, y - .05, y, z0, z1, 'vindu')] + [boks(x, x + .06, y - .08, y, z0, z1, 'sort') for x in (x0 - .06, (x0 + x1) / 2, x1)]
    d += [boks(-.6, .5, -4.06, -4, .1, 2.5, 'dor'), boks(3.1, 3.16, -4, 4, 3.36, 4.3, 'glass'), boks(3.1, 5.55, -4.05, -4, 3.36, 4.3, 'glass')]
    for y in (-1.5, 1.5): d += vindu(-6, y, 4.0, 1.4, 1.5, (-1, 0), False) + vindu(5.5, y, 1.0, 1.4, 1.4, (1, 0), False)
    samle('hus_c', d)

def bygard(navn, B, etg, mk):
    Y, H = 5.5, 3.9 + 3.1 * etg; X = B / 2; d = [boks(-X, X, -Y, Y, 3.9, H, 'vegg'), boks(-X, X, -Y, Y, 0, 3.9, 'mur'), boks(-X - .15, X + .15, -Y - .15, Y + .15, 3.72, 3.95, 'list'), boks(-X - .25, X + .25, -Y - .25, Y + .25, H, H + .3, 'list')] + saltak(-X, X, -Y, Y, H + .3, H + 2.9, mk, .3)
    n = int(B // 3); w = B / n
    for i in range(n):
        x = -X + w * (i + .5)
        for e in range(etg): d += vindu(x, -Y, 4.75 + 3.1 * e, 1.25, 1.75, (0, -1)) + vindu(x, Y, 4.75 + 3.1 * e, 1.25, 1.75, (0, 1), False)
        if i == n // 2: d += [boks(x - .6, x + .6, -Y - .05, -Y, .1, 2.7, 'dor'), boks(x - .6, x + .6, -Y - .05, -Y, 2.75, 3.3, 'butikk')]
        else: d += [boks(x - w / 2 + .3, x + w / 2 - .3, -Y - .05, -Y, .65, 3.1, 'butikk'), boks(x - .03, x + .03, -Y - .08, -Y, .65, 3.1, 'list')]
        if i % 3 == 0: d += [flate([(x - w / 2 + .2, -Y - .05, 3.55), (x - w / 2 + .2, -Y - 1.15, 2.95), (x + w / 2 - .2, -Y - 1.15, 2.95), (x + w / 2 - .2, -Y - .05, 3.55)], 'markise', .05)]
    for s in (1, -1):
        for e in range(etg):
            for y in (-2.6, 2.6): d += vindu(s * X, y, 4.75 + 3.1 * e, 1.2, 1.7, (s, 0), False)
    samle(navn, d)

def skole():
    d = [boks(-17, 17, -5, 5, 0, .5, 'mur'), boks(-17, 17, -5, 5, .5, 7, 'vegg'), boks(-17.4, 17.4, -5.4, 5.4, 7, 7.35, 'tak'), boks(-3, 3, -7.2, -5, 3.3, 3.55, 'tak'), boks(-2, 2, -5.08, -5, .1, 3, 'butikk')]
    for x in (-2.7, 2.7): d += [boks(x - .1, x + .1, -7, -6.8, 0, 3.3, 'list')]
    for z in (1.2, 4.4):
        for i in range(11):
            x = -15 + 3 * i
            if not (z < 2 and abs(x) < 3): d += vindu(x, -5, z, 2.0, 1.7, (0, -1), False)
            d += vindu(x, 5, z, 2.0, 1.7, (0, 1), False)
    samle('skole', d)

def lave():
    d = [boks(-9, 9, -5, 5, 0, .8, 'mur'), boks(-9, 9, -5, 5, .8, 5, 'vegg')] + saltak(-9, 9, -5, 5, 5, 9, 'tak')
    d += [boks(-1.8, 1.8, -5.06, -5, .5, 4.2, 'tre')] + [boks(-1.9 + 1.85 * i, -1.75 + 1.85 * i, -5.1, -5, .5, 4.3, 'list') for i in range(3)] + [boks(-1.9, 1.95, -5.1, -5, 4.2, 4.35, 'list')]
    for x in (-6.5, -4, 4, 6.5): d += vindu(x, -5, 1.7, .9, .9, (0, -1))
    samle('lave', d)

# ---------- Trær og gateutstyr ----------
def gran():
    d = [ror((0, 0, 0), (0, 0, 1.6), .17, .13, 'stamme', 6)]
    for i in range(6):
        z = 1.0 + i * 1.12; r = 1.75 * (1 - i / 6.6); bm = bmesh.new(); n = 11; t = bm.verts.new((rnd.uniform(-.04, .04), 0, z + 1.95 - i * .06)); V = []
        for j in range(n * 2):
            a = math.pi * j / n + i * .4; f = r * (1 if j % 2 == 0 else .74) * rnd.uniform(.9, 1.08); V.append(bm.verts.new((f * math.cos(a), f * math.sin(a), z - (.18 if j % 2 == 0 else -.05) * r)))
        for j in range(n * 2): bm.faces.new((V[j], V[(j + 1) % (2 * n)], t))
        c = bm.verts.new((0, 0, z + .35))
        for j in range(n * 2): bm.faces.new((V[(j + 1) % (2 * n)], V[j], c))
        d += [ny(bm, 'gran', 'gran', glatt=25)]
    samle('gran', d)

def lauvtre():
    d = [ror((0, 0, 0), (.08, .03, 3.2), .14, .08, 'bjork', 7, glatt=60), ror((.05, .02, 2.2), (.75, .3, 3.6), .06, .03, 'bjork', 5), ror((.05, .02, 2.5), (-.7, -.2, 3.9), .055, .03, 'bjork', 5)]
    for c, r in (((0, 0, 4.7), 1.35), ((.8, .35, 4.0), 1.0), ((-.8, -.25, 4.1), 1.05), ((.15, -.75, 3.75), .9), ((-.1, .8, 4.0), .9), ((.05, .05, 5.7), .85)): d += [kule(c, (r, r, r * .92), 'lauv', 2, .09)]
    samle('lauvtre', d)

def utstyr():
    samle('busk', [kule((0, 0, .5), (.8, .7, .6), 'lauv', 2, .1), kule((.6, .2, .4), (.5, .5, .45), 'lauv', 2, .1)])
    samle('hekk', [boks(-1, 1, -.35, .35, 0, 1.25, 'lauv', .12, 2)])
    samle('stein', [kule((0, 0, .2), (.7, .5, .45), 'mur', 1, .18)])
    samle('lykt', [ror((0, 0, 0), (0, 0, 6.2), .085, .05, 'stolpe', 8, glatt=60), ror((0, 0, 6.15), (1.3, 0, 6.5), .04, .03, 'stolpe', 6), boks(1.0, 1.75, -.12, .12, 6.44, 6.56, 'stolpe', .03, 2), boks(1.08, 1.68, -.09, .09, 6.415, 6.44, 'lampe')])
    samle('skiltstolpe', [ror((0, 0, 0), (0, 0, 3.0), .032, .032, 'stolpe', 8, glatt=60)])
    d = [ror((0, 0, 0), (0, 0, 3.6), .06, .055, 'stolpe', 8, glatt=60), boks(-.13, .13, -.17, .17, 2.45, 3.45, 'sort', .03, 2), boks(-.17, -.13, -.28, .28, 2.33, 3.57, 'sort', .05, 2)]
    for z in (3.27, 2.95, 2.63): d += [boks(-.36, -.17, -.12, .12, z + .115, z + .135, 'sort')]
    tl = samle('trafikklys', d)
    for z, n in ((3.27, 'rod'), (2.95, 'gul'), (2.63, 'gronn')): samle('trafikklys_' + n, [ror((-.172, 0, z), (-.182, 0, z), .108, .10, n, 18)], (0, 0, 0), tl)
    samle('busskur', [boks(-2, 2, .55, .62, .1, 2.2, 'glass'), boks(-2, -1.94, -.5, .6, .1, 2.2, 'glass'), boks(-2.2, 2.2, -.8, .75, 2.3, 2.42, 'sort', .03), boks(-1.3, 1.3, .1, .45, .5, .56, 'tre', .01)] + [boks(x - .04, x + .04, y - .04, y + .04, 0, 2.3, 'stolpe') for x in (-2, 2) for y in (-.5, .6)] + [boks(x - .03, x + .03, .2, .35, 0, .5, 'stolpe') for x in (-1, 1)])
    samle('kjegle', [boks(-.19, .19, -.19, .19, 0, .04, 'oransje', .01), ror((0, 0, .03), (0, 0, .30), .135, .098, 'oransje', 14, glatt=60), ror((0, 0, .30), (0, 0, .46), .100, .070, 'hvit', 14, glatt=60), ror((0, 0, .46), (0, 0, .72), .069, .025, 'oransje', 14, glatt=60)])
    samle('sperring', [boks(-.025, .025, -1.3 + i * .325, -.975 + i * .325, z, z + .2, 'rod' if (i + j) % 2 else 'hvit') for i in range(8) for j, z in enumerate((.86, .48))] + [boks(-.05, .05, y - .03, y + .03, 0, 1.12, 'stolpe') for y in (-1.1, 1.1)] + [boks(-.35, .35, y - .04, y + .04, 0, .07, 'sort') for y in (-1.1, 1.1)] + [ror((0, y, 1.12), (0, y, 1.3), .08, .08, 'gul', 10) for y in (-1.1, 1.1)])
    samle('ball', [kule((0, 0, .14), .14, 'ball', 2)])
    samle('kum', [ror((0, 0, .0), (0, 0, .006), .33, .33, 'sort', 18)])
    samle('postkasser', [boks(-.75, .75, -.05, .05, .95, 1.05, 'tre'), boks(-.7, -.6, -.05, .05, 0, 1, 'tre'), boks(.6, .7, -.05, .05, 0, 1, 'tre')] + [boks(-.68 + .36 * i, -.36 + .36 * i, -.22, .16, 1.05, 1.35, c, .02, 2) for i, c in enumerate(('dor', 'rod', 'sort', 'buss'))])
    samle('gjerde', [boks(-1.5, 1.5, -.02, .02, z, z + .12, 'list') for z in (.35, .75)] + [boks(-1.5 + .25 * i, -1.41 + .25 * i, -.045, -.02, .1, 1.0, 'list') for i in range(12)] + [boks(-1.5, -1.4, -.02, .06, 0, 1.05, 'list')])

forerplass(); bakplass(); sensor(); menneske('voksen'); menneske('barn', 1.22); syklist(); buss(); elg(); hund(); kassebil('ambulanse', 'ambgul'); kassebil('varebil', 'lakk')
hus_a(); hus_b(); hus_c(); bygard('gard_a', 15, 2, 'tak'); bygard('gard_b', 12, 3, 'tak_rod'); skole(); lave(); gran(); lauvtre(); utstyr()

# Punktene i de sammenhengende delene som når bakken, altså dekkene og ikke hjulbuene.
def paa_bakken(me):
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); sett, ut = set(), []
    for v in bm.verts:
        if v in sett: continue
        kant, del_ = [v], []; sett.add(v)
        while kant:
            w = kant.pop(); del_.append(w.co.copy())
            for e in w.link_edges:
                q = e.other_vert(w)
                if q not in sett: sett.add(q); kant.append(q)
        if min(q.z for q in del_) < .03: ut += del_
    bm.free()
    return ut

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import bilhjul
hjelp = types.SimpleNamespace(mat=mat, ny=ny, boks=boks, ror=ror, profil=profil, flate=flate, samle=samle)
for fil, navn in ((hatch, 'hatch'), (vogn, 'vogn')):
    with bpy.data.libraries.load(fil) as (a, b): b.objects = [n for n in a.objects if n.startswith('del_')]
    node = bpy.data.objects.new(navn, None); bpy.context.scene.collection.objects.link(node); ROT.append(node)
    obs = [o for o in b.objects if o]
    zmin = min(v.co.z for o in obs for v in o.data.vertices); xs = [v.co.x for o in obs for v in o.data.vertices]; xm = (min(xs) + max(xs)) / 2
    print('BIL', navn, 'lengde', round(max(xs) - min(xs), 2), 'z', round(zmin, 3))
    for o in obs:
        bpy.context.scene.collection.objects.link(o); n = o.name.split('.')[0].replace('del_', '')
        o.data.transform(Matrix.Translation((-xm, 0, -zmin))); o.data.materials.clear(); o.data.materials.append(mat(n)); o.name = f'{navn}__{n}'; o.parent = node
        for l in list(o.data.uv_layers): o.data.uv_layers.remove(l)
    # Hjulene skilles ut som egne ledd, ett per aksel.
    dekk = next(o for o in obs if o.name == navn + '__dekk')
    slitebane = paa_bakken(dekk.data)
    for tegn, n in ((1, 'foran'), (-1, 'bak')):
        p = [v for v in slitebane if v.x * tegn > 0]; x0, x1, z0, z1 = min(v.x for v in p), max(v.x for v in p), min(v.z for v in p), max(v.z for v in p)
        c = Vector(((x0 + x1) / 2, 0, (z0 + z1) / 2)); R = c.z; print('HJUL', navn, n, [round(q, 3) for q in c], round(R, 3))
        ledd = bpy.data.objects.new(f'{navn}_hjul_{n}', None); bpy.context.scene.collection.objects.link(ledd); ledd.parent = node; ledd.location = c
        for o in obs:
            stoff = o.name.split('__')[1]
            if stoff not in ('dekk', 'metall', 'sort', 'svart'): continue
            def i_hjul(f): return all(math.hypot(v.co.x - c.x, v.co.z - c.z) < R + .012 and abs(v.co.y) > .55 for v in f.verts)
            antall = []
            ny_me = o.data.copy()
            for me, behold in ((ny_me, True), (o.data, False)):
                bm = bmesh.new(); bm.from_mesh(me); bort = [f for f in bm.faces if i_hjul(f) != behold]; antall.append(len(bort)); bmesh.ops.delete(bm, geom=bort, context='FACES'); bm.to_mesh(me); bm.free()
            if not ny_me.polygons: continue
            if navn == 'vogn' or stoff == 'dekk': continue   # erstattes av runde hjul under
            ny_me.transform(Matrix.Translation(-c))
            d = bpy.data.objects.new(f'{navn}_hjul_{n}__{stoff}', ny_me); bpy.context.scene.collection.objects.link(d); d.parent = ledd
            print('  ', stoff, 'i hjulet', antall[1], 'igjen', len(o.data.polygons))
        levende = [o for o in obs if o.data.polygons]
        if navn == 'vogn':
            # Hjulene var litt store for bilen. Nå er det jevn luft mellom dekk og hjulbue.
            r2 = .374; ledd.location = (c.x, 0, r2)
            hjul = [bilhjul.dekk(hjelp, sd, .69, .920, r2, .288) for sd in (1, -1)] + [bilhjul.felg(hjelp, sd, .914, .288) for sd in (1, -1)]
            bue = bilhjul.hjulbue(hjelp, levende, c, .423)
        else: hjul, bue = [bilhjul.dekk(hjelp, sd, .672, .987, R, .292) for sd in (1, -1)], []
        for deler, under in ((hjul, ledd), (bue, node)):
            if not deler: continue
            t = samle('_t', deler, (0, 0, 0)); ROT.remove(t)
            for k in list(t.children): k.name = f'{under.name}__{k.data.materials[0].name}' + ('_ny' if under is ledd else '_bue_' + n); k.parent = under
            bpy.data.objects.remove(t, do_unlink=True)
    for o in obs:
        if not o.data.polygons: bpy.data.objects.remove(o, do_unlink=True)

# Elbilen er modellert i egen fil og bruker hjelperne herfra.
import elbil
elbil.lag(hjelp)

tot = 0
for r in ROT:
    n = 0
    for o in r.children_recursive:
        if o.type == 'MESH': o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    tot += n; print('MODELL', r.name, n)
print('TOTALT', tot)
bpy.ops.export_scene.gltf(filepath=ut, export_format='GLB', export_yup=True, export_apply=True, export_materials='EXPORT', export_texcoords=True, export_normals=True, export_animations=False, export_cameras=False, export_lights=False)

if bilde:
    s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE_NEXT'; s.eevee.taa_render_samples = 16; s.render.resolution_x, s.render.resolution_y = 1400, 800; s.view_settings.view_transform = 'AgX'
    sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sol.data.energy = 3.5; sol.rotation_euler = (.7, .25, -.5); s.collection.objects.link(sol)
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; bg = next(n for n in s.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .7, .85, 1); bg.inputs[1].default_value = .7
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam
    def se(p, m, lens, fil): cam.location = p; cam.data.lens = lens; cam.data.clip_start = .02; cam.rotation_euler = (Vector(m) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = fil; bpy.ops.render.render(write_still=True)
    plass = {'hus_a': (0, 30), 'hus_b': (14, 30), 'hus_c': (28, 30), 'gard_a': (45, 32), 'gard_b': (62, 32), 'skole': (92, 36), 'lave': (-20, 32), 'gran': (-6, 14), 'lauvtre': (-1, 14), 'busk': (3, 14), 'hekk': (6, 14), 'lykt': (9, 14), 'trafikklys': (11, 10), 'busskur': (16, 14), 'postkasser': (21, 14), 'gjerde': (24, 14), 'voksen': (28, 9), 'barn': (30, 9), 'syklist': (32, 9), 'elg': (36, 10), 'buss': (46, 13), 'ambulanse': (22, 9), 'varebil': (15, 9), 'kjegle': (19, 5), 'sperring': (20.5, 5), 'hatch': (56, 9), 'vogn': (62, 9), 'ball': (31, 8), 'stein': (26, 12), 'skiltstolpe': (12, 14), 'kum': (13, 9)}
    ratt = bpy.data.objects['ratt']; inne = [bpy.data.objects[n] for n in ('forerplass', 'bakplass', 'ratt', 'sensor')]
    for r in ROT:
        if r.name in plass: r.location = (*plass[r.name], 0)
    stem = bilde[:-4]
    for r in ('voksen', 'barn', 'syklist', 'elg', 'buss', 'hatch', 'vogn', 'ambulanse', 'varebil'): bpy.data.objects[r].rotation_euler.z = -1.1
    se((16, -1.5, 2.3), (19, 9, 1.0), 26, stem + '_6.png')
    se((8, -14, 9), (8, 30, 2), 28, stem + '_1.png'); se((48, -10, 6), (50, 30, 3), 26, stem + '_2.png'); se((32, 2, 1.9), (33, 10, 1.1), 28, stem + '_3.png')
    for r in ROT:
        if r.name in plass: r.location.x += 500
    se((-.12, .37, 1.27), (1.2, .30, 1.12), 17, stem + '_4.png'); se((-.12, .37, 1.27), (.75, -.75, 1.0), 19, stem + '_5.png')
