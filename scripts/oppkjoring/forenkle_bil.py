# Forenkler de detaljerte bilmodellene til trafikkbiler i simulatoren.
# blender -b --factory-startup <kilde.blend> --python forenkle_bil.py -- <utfil uten .blend> <trekanter i lakken>
# Brukt: hatch = prototypes/mint-hatch-v2/studio/mint-hatch.blend med 6500, vogn = prototypes/stasjonsvogn/kilde/vogn.blend med 9000
# 1) Alt som ikke kan ses utenfra fjernes. 2) Hver del forenkles for seg. 3) Glattheten (normalene) hentes fra originalen.
import bpy, bmesh, sys, time, math, collections
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
out, lakk = sys.argv[-2], int(sys.argv[-1])
t = time.time(); dg = bpy.context.evaluated_depsgraph_get()
def cat(m, n):
    m = m.lower(); n = n.lower()
    if 'graphite alloy' in m or m.startswith('02'): return 'sort'
    if 'indicator' in m+n: return 'blink'
    if ('plate' in m or 'registration' in m) and 'light' not in m: return 'skilt'
    if 'glass' in m and 'mirror' not in m: return 'glass'
    if any(k in m for k in('tyre',)): return 'dekk'
    if 'alloy' in m and 'recessed' not in m or 'disc' in m: return 'metall'
    if any(k in m+n for k in('brake','tail','ruby','red refl','rear fog')): return 'baklys'
    if any(k in m+n for k in('amber','turn','repeater')): return 'blink'
    if any(k in m+n for k in('low /','high /','daytime','projector','front fog','drl','reverse','optic')) and 'optical' not in m: return 'frontlys'
    if 'seat' in m or 'cabin' in m: return 'interior'
    if m.startswith('01') or 'paint' in m or 'mint' in m: return 'lakk'
    return 'sort'
BUDSJETT = {'lakk': lakk, 'sort': 3000, 'metall': 3000, 'dekk': 2600, 'glass': 700, 'baklys': 700, 'blink': 300, 'frontlys': 600, 'skilt': 120}
FARGE = {'lakk': (.25, .6, .55), 'dekk': (.02, .02, .022), 'metall': (.6, .62, .65), 'sort': (.03, .032, .036), 'glass': (.03, .045, .055), 'baklys': (.5, .02, .02), 'blink': (.9, .4, .05), 'frontlys': (.85, .88, .92), 'skilt': (.8, .8, .78)}

deler = []  # (gruppe, navn, mesh)
for o in list(bpy.data.objects):
    if o.type not in ('MESH', 'CURVE') or o.hide_render or max(o.dimensions) > 6 or 'lettering' in o.name.lower(): continue
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0: me.flip_normals()
    navn = [q.name if q else '' for q in me.materials] or ['']
    # En del kan ha flere materialer, for eksempel mørk innside i hjulbuene. Da deles den.
    for i, m in enumerate(navn):
        c = cat(m, o.name if len(navn) == 1 else '')
        if c == 'interior': continue  # rutene er tette i simulatoren
        k = me.copy(); bm = bmesh.new(); bm.from_mesh(k)
        if len(navn) > 1: bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != i], context='FACES')
        bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(k); bm.free()
        if k.polygons: k.materials.clear(); deler.append((c, o.name, k)); print('DELT', o.name, repr(m), c, len(k.polygons)) if len(navn) > 1 else None
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

# ---------- 1) Synlig utenfra? ----------
P, F = [], []
for _, _, me in deler:
    n = len(P); P += [v.co.copy() for v in me.vertices]; F += [[n + i for i in p.vertices] for p in me.polygons]
tre = BVHTree.FromPolygons(P, F)
RETN = [Vector((math.sqrt(1 - z * z) * math.cos(i * 2.39996), math.sqrt(1 - z * z) * math.sin(i * 2.39996), z)) for i in range(48) for z in [-.22 + 1.2 * (i + .5) / 48]]
def synlig(pkt, n):
    for q in pkt:
        for r in RETN:
            d = r.dot(n)
            if abs(d) > .06 and tre.ray_cast(q + n * (.0006 if d > 0 else -.0006), r)[0] is None: return True
    return False
for i, (c, navn, me) in enumerate(deler):
    bm = bmesh.new(); bm.from_mesh(me); bort = []
    for f in bm.faces:
        m = f.calc_center_median(); pkt = [m] + ([m.lerp(v.co, .85) for v in f.verts] + [m.lerp(v.co, .45) for v in f.verts] if f.calc_area() > .0004 else [])
        if not synlig(pkt, f.normal): bort.append(f)
    bmesh.ops.delete(bm, geom=bort, context='FACES'); s = bpy.data.meshes.new(navn); bm.to_mesh(s); bm.free()
    deler[i] = (c, navn, me, s)
def tri(me): me.calc_loop_triangles(); return len(me.loop_triangles)
print('TID synlighet', round(time.time() - t, 1))

# Hvert hjørne får normalen fra originalflatene like ved, men bare fra flater som peker omtrent samme vei.
# Ellers blander den smale fasen langs en skjøt seg inn, og en plan dør ser krøllete ut.
def normaler(me, kilde):
    P_ = [v.co.copy() for v in kilde.vertices]; pol = [list(p.vertices) for p in kilde.polygons]
    tre_ = BVHTree.FromPolygons(P_, pol); hj = [n.vector.copy() for n in kilde.corner_normals]; start = [p.loop_start for p in kilde.polygons]; areal = [min(p.area, .002) for p in kilde.polygons]
    fn = [p.normal.copy() for p in kilde.polygons]; ut = [None] * len(me.loops)
    for p in me.polygons:
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co; sumv = Vector()
            for _, _, i, d in tre_.find_nearest_range(v, .012):
                if fn[i].dot(p.normal) < .8: continue
                k = min(range(len(pol[i])), key=lambda k: (P_[pol[i][k]] - v).length_squared); sumv += hj[start[i] + k] * areal[i] / (d + .002)
            ut[li] = (sumv.normalized() if sumv.length > 1e-9 else p.normal).copy()
    me.shade_smooth(); me.normals_split_custom_set(ut)

# ---------- 2) og 3) ----------
sum_ = collections.Counter()
for c, _, _, s in deler: sum_[c] += tri(s)
grupper = collections.defaultdict(list)
for c, navn, kilde, me in deler:
    if not me.polygons: continue
    ob = bpy.data.objects.new(navn, me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    q = me.attributes.get('custom_normal')
    if q: me.attributes.remove(q)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0006); bm.to_mesh(me); bm.free()
    antall = tri(me); r = min(1, max(BUDSJETT[c] / max(1, sum_[c]), 36 / antall))
    if r < 1:
        d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = r; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    normaler(ob.data, kilde)
    grupper[c].append(ob)
ferdig = []
for c, obs in grupper.items():
    for x in bpy.context.selected_objects: x.select_set(False)
    for ob in obs: ob.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; ob.data.transform(Matrix.Rotation(math.radians(90), 4, 'Z'))
    mat = bpy.data.materials.new('m_' + c); mat.use_nodes = True; b = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*FARGE[c], 1)
    ob.data.materials.clear(); ob.data.materials.append(mat); ob.name = ob.data.name = 'del_' + c; ferdig.append(ob); print('DEL', c, sum_[c], '->', tri(ob.data))
b = bpy.data.objects.get('del_blink')
if b:
    for side, sg in (('v', 1), ('h', -1)):
        k = b.copy(); k.data = b.data.copy(); k.name = k.data.name = 'del_blink_' + side; bpy.context.scene.collection.objects.link(k)
        bm = bmesh.new(); bm.from_mesh(k.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y * sg < 0], context='FACES'); bm.to_mesh(k.data); bm.free(); ferdig.append(k)
    ferdig.remove(b); bpy.data.objects.remove(b, do_unlink=True)
print('SUM', sum(tri(o.data) for o in ferdig), 'tid', round(time.time() - t, 1))
bpy.ops.wm.save_as_mainfile(filepath=out + '.blend')
