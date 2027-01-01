# Modellene til området vest for byen i Oppkjøringen: tog, traktor, sauer, bom og litt til. De lastes bare på turene som går dit.
#   blender -b --factory-startup --python scripts/oppkjoring/vest.py -- <ut.glb> [forhåndsbilde.png]
#   Pakk etterpå: node scripts/oppkjoring/pakk.mjs <ut.glb> public/models/oppkjoring/vest.bin
# Hjelperne er de samme som i modeller.py. Alt ser mot +X, med origo på bakken. Venstre side er +Y.
import os, re, sys, math
arg = sys.argv[sys.argv.index('--') + 1:]
UT, BILDE = arg[0], arg[1] if len(arg) > 1 else None
kode = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'modeller.py'), encoding='utf-8').read()
felles = kode[:kode.index('# ---------- Førerplass ----------')].replace('hatch, vogn, ut = arg[:3]', '').replace('bilde = arg[3] if len(arg) > 3 else None', '')
exec(felles)
exec(kode[kode.index('def hjulpar('):kode.index('def buss()')])
FARGER.update({
    'tog_rod': (.52, .025, .03, .32), 'tog_lys': (.62, .64, .66, .35), 'tog_mork': (.035, .04, .05, .4), 'togvindu': (.02, .03, .04, .08), 'gulstripe': (.85, .5, .03, .5),
    'traktor': (.05, .30, .07, .35), 'felg_gul': (.85, .52, .03, .45), 'ull': (.74, .71, .64, .98), 'sauehode': (.10, .085, .075, .9), 'plast': (.80, .82, .80, .38),
    'betong': (.36, .36, .35, .92), 'tunnelmork': (.003, .003, .004, 1), 'bomhvit': (.85, .85, .83, .45), 'bomrod': (.70, .03, .02, .45), 'bomlys_a': (.30, .01, .01, .3), 'bomlys_b': (.30, .01, .01, .3), 'bomlys_hvit': (.22, .23, .24, .3), 'sand': (.62, .50, .31, 1), 'jord': (.06, .04, .025, 1), 'lauvmork': (.09, .19, .05, .95), 'blomst': (.65, .10, .25, .9),
})
def par(f): return [x for s in (1, -1) for x in f(s)]
def sbok(s, x0, x1, y0, y1, z0, z1, m, bevel=0, seg=1): return boks(x0, x1, min(s * y0, s * y1), max(s * y0, s * y1), z0, z1, m, bevel, seg)

def tog():
    W, d = 1.45, []
    for i in (-1, 0, 1):
        c = i * 17.0; a, b = c - 8.35, c + 8.35
        ende = i  # førerrom foran og bak
        x0, x1 = (a - (0 if ende >= 0 else -.0)), b
        if ende == 0:
            d += [boks(x0, x1, -W, W, .75, 3.75, 'tog_lys', .22, 3)]
        else:
            s = ende; p = [(c - s * 8.35, .75), (c + s * 7.9, .75), (c + s * 8.75, 1.15), (c + s * 8.6, 1.85), (c + s * 7.2, 3.35), (c + s * 6.3, 3.75), (c - s * 8.35, 3.75)]
            d += [profil(p, -W, W, 'tog_rod', .2, 3)]
            # Frontrute, lys og kobling
            d += [flate([(c + s * 8.52, -1.05, 1.98), (c + s * 8.52, 1.05, 1.98), (c + s * 7.42, .98, 3.18), (c + s * 7.42, -.98, 3.18)][::s], 'togvindu', .03)]
            for q in (1, -1): d += [boks(c + s * 8.55 - .12, c + s * 8.55 + .16, q * .92 - .22, q * .92 + .22, 1.28, 1.46, 'frontlys' if s > 0 else 'baklys', .03, 2)]
            d += [boks(c + s * 8.6 - .3, c + s * 8.6 + .45, -.16, .16, .62, .86, 'sort', .03), boks(c + s * 8.1 - .3, c + s * 8.1 + .3, -1.2, 1.2, .22, .72, 'sort', .06, 2)]
        lys = a + (3.2 if ende < 0 else .2), b - (3.2 if ende > 0 else .2)
        for s in (1, -1):
            d += [sbok(s, lys[0], lys[1], W - .02, W + .012, 1.85, 2.92, 'tog_mork', .02), sbok(s, a + .3, b - .3, W - .02, W + .010, .95, 1.10, 'gulstripe')]
            if ende: d += [sbok(s, lys[0] if ende > 0 else lys[0] + 0, lys[1], W - .03, W + .006, 1.12, 1.83, 'tog_lys')]
            else: d += [sbok(s, a + .3, b - .3, W - .03, W + .006, 1.12, 1.5, 'tog_rod')]
            x = lys[0] + .35
            while x + 1.35 < lys[1]:
                if abs(x + .7 - c - 3.6) > 1.25 and abs(x + .7 - c + 3.6) > 1.25: d += [sbok(s, x, x + 1.35, W, W + .02, 2.0, 2.78, 'togvindu', .05, 2)]
                x += 1.55
            for dx in (-3.6, 3.6): d += [sbok(s, c + dx - .72, c + dx + .72, W - .01, W + .03, .85, 2.98, 'tog_rod', .03), sbok(s, c + dx - .6, c + dx - .08, W, W + .045, 1.75, 2.8, 'togvindu', .04, 2), sbok(s, c + dx + .08, c + dx + .6, W, W + .045, 1.75, 2.8, 'togvindu', .04, 2)]
        d += [boks(c - 5.5, c - 2.2, -.95, .95, 3.72, 4.02, 'tog_mork', .06, 2), boks(c + 1.4, c + 4.6, -.95, .95, 3.72, 3.98, 'tog_mork', .06, 2)]
        for bx in (-5.6, 5.6):
            d += [boks(c + bx - 1.5, c + bx + 1.5, -1.05, 1.05, .42, .74, 'sort', .05)]
            for ax in (-.95, .95):
                for s in (1, -1): d += [ror((c + bx + ax, s * .66, .46), (c + bx + ax, s * .80, .46), .42, .42, 'metall', 18)]
        d += [boks(c - 3.4, c + 3.4, -1.2, 1.2, .42, .78, 'tog_mork', .05)]
    for k in (-8.5, 8.5): d += [boks(k - .28, k + .28, -1.2, 1.2, .9, 3.6, 'sort')]
    # Strømavtaker
    d += [ror((-1, -.5, 4.0), (.2, 0, 4.75), .03, .03, 'sort', 6), ror((-1, .5, 4.0), (.2, 0, 4.75), .03, .03, 'sort', 6), ror((.2, 0, 4.75), (-.7, 0, 5.4), .025, .025, 'sort', 6), boks(-.8, -.6, -.8, .8, 5.38, 5.43, 'sort')]
    samle('tog', d)

def hjul(x, s, y, R, w, felg):
    y0, y1 = s * (y - w / 2), s * (y + w / 2); d = [ror((x, y0, R), (x, y1, R), R, R, 'dekk', 26), ror((x, y0 - s * .005, R), (x, y1 + s * .012, R), R * .60, R * .56, felg, 20), ror((x, y1, R), (x, y1 + s * .05, R), R * .20, R * .16, 'metall', 10)]
    n = 20 if R > .6 else 16
    for i in range(n):  # grove knaster
        a = 2 * math.pi * i / n
        for h, da in ((0, 0), (1, math.pi / n)):
            k = boks(-.045, .045, 0, w * .56, -.02, .045, 'dekk'); k.data.transform(Matrix.Translation((x, (y - w / 2 if h == 0 else y - .06 * w) * s + (0 if s > 0 else -w * .56), R)) @ Matrix.Rotation(a + da, 4, 'Y') @ Matrix.Translation((0, 0, R)) @ Matrix.Rotation(.45 * (1 if h else -1) * s, 4, 'Z')); d.append(k)
    return d

def traktor():
    Rb, Rf = .86, .60; d = []
    # Panser med skrå nese, grill og luftespalter
    d += [profil([(.35, .95), (2.25, .95), (2.36, 1.1), (2.32, 1.52), (1.6, 1.72), (.35, 1.80)], -.42, .42, 'traktor', .09, 3), boks(2.28, 2.38, -.33, .33, 1.0, 1.46, 'sort', .04, 2)]
    for s in (1, -1):
        d += [sbok(s, .7, 1.95, .40, .435, 1.08, 1.42, 'sort', .02), boks(2.30, 2.40, s * .24 - .09, s * .24 + .09, 1.30, 1.42, 'frontlys', .02, 2)]
        # Skjermer over bakhjulene, med lys
        b = [(-1.72 + .0, 1.30), (-1.62, 1.62), (-1.25, 1.83), (-.72, 1.83), (-.38, 1.62), (-.34, 1.50), (-.70, 1.72), (-1.24, 1.72), (-1.54, 1.55), (-1.62, 1.30)]
        d += [profil(b, min(s * .62, s * 1.22), max(s * .62, s * 1.22), 'traktor', .02, 1)]
        d += [boks(-1.76, -1.68, s * 1.02 - .10, s * 1.02 + .10, 1.34, 1.46, 'baklys', .01), boks(-1.76, -1.68, s * .80 - .07, s * .80 + .07, 1.34, 1.46, 'blink_v' if s > 0 else 'blink_h', .01), boks(-.30, -.22, s * 1.14 - .06, s * 1.14 + .06, 1.62, 1.72, 'blink_v' if s > 0 else 'blink_h', .01)]
        # Stolper og ruter i førerhuset
        d += [ror((.30, s * .62, 1.55), (.12, s * .66, 2.62), .04, .04, 'sort', 6), ror((-1.12, s * .66, 1.75), (-1.02, s * .66, 2.62), .04, .04, 'sort', 6), ror((-.52, s * .70, 1.5), (-.50, s * .68, 2.62), .032, .032, 'sort', 6), sbok(s, -1.06, .18, .66, .675, 1.72, 2.60, 'glass')]
        d += [ror((.30, s * .60, 1.9), (.42, s * 1.12, 2.0), .015, .015, 'sort', 5), boks(.38, .44, s * 1.14 - .11, s * 1.14 + .11, 1.86, 2.2, 'sort', .02)]
        d += [sbok(s, -.35, .15, .52, .82, .55, .62, 'sort', .01), sbok(s, -.32, .12, .52, .80, .92, .98, 'sort', .01)]
    d += [flate([(.27, -.6, 1.82), (.27, .6, 1.82), (.13, .63, 2.6), (.13, -.63, 2.6)], 'glass', .01), flate([(-1.12, .62, 1.85), (-1.12, -.62, 1.85), (-1.03, -.63, 2.6), (-1.03, .63, 2.6)], 'glass', .01)]
    d += [boks(-1.22, .32, -.76, .76, 2.60, 2.76, 'hvit', .06, 3), boks(-1.05, .3, -.58, .58, .62, 1.55, 'sort', .05), boks(-.9, 2.1, -.28, .28, .48, 1.0, 'sort', .05), ror((-.35, 0, 2.76), (-.35, 0, 2.94), .055, .045, 'oransje', 10)]
    d += [ror((1.25, -.50, 1.2), (1.25, -.50, 2.35), .045, .04, 'sort', 10), boks(1.4, 1.62, -.85, .85, .5, .66, 'sort', .03)]
    # Fører, sete og ratt
    d += [boks(-.88, -.35, -.26, .26, 1.45, 1.58, 'sort', .05, 2), boks(-.92, -.78, -.26, .26, 1.55, 2.05, 'sort', .05, 2), kule((-.62, 0, 2.28), .125, 'hud', 2), kule((-.63, 0, 2.35), (.135, .13, .09), 'gronn', 2)] + kapsel((-.64, 0, 1.68), (-.62, 0, 2.02), .19, .17, 'jakke') + [ror((-.05, -.18, 1.86), (-.05, .18, 1.86), .02, .02, 'sort', 6)]
    # Trepunktsfeste med skilt for saktegående kjøretøy
    d += [boks(-1.75, -1.1, -.4, .4, .55, .72, 'sort', .03), flate([(-1.74, -.24, .98), (-1.74, .24, .98), (-1.74, 0, 1.38)][::-1], 'rod', .02), flate([(-1.765, -.15, 1.03), (-1.765, .15, 1.03), (-1.765, 0, 1.28)][::-1], 'oransje', .01)]
    node = samle('traktor', d)
    for navn, x, R, w, y in (('bak', -1.0, Rb, .52, .92), ('foran', 1.5, Rf, .40, .88)):
        samle('traktor_hjul_' + navn, hjul(x, 1, y, R, w, 'felg_gul') + hjul(x, -1, y, R, w, 'felg_gul'), (x, 0, R), node)

def sau():
    d = [kule((-.05, 0, .66), (.48, .27, .28), 'ull', 3, .07), kule((.36, 0, .80), (.17, .17, .20), 'ull', 2, .06), kule((-.50, 0, .72), (.10, .07, .12), 'ull', 2)]
    d += [kule((.60, 0, .90), (.17, .085, .10), 'sauehode', 2), kule((.47, 0, .97), (.10, .10, .08), 'ull', 2)] + [kule((.50, s * .13, .94), (.04, .09, .03), 'sauehode', 1) for s in (1, -1)]
    node = samle('sau', d)
    for n, x, s in (('fv', .26, 1), ('fh', .26, -1), ('bv', -.34, 1), ('bh', -.34, -1)):
        samle('sau_' + n, [ror((x, s * .13, .52), (x, s * .13, .02), .045, .032, 'sauehode', 7)], (x, s * .13, .52), node)

def bom():
    d = [boks(-.42, .42, -.42, .42, 0, .14, 'betong', .02), boks(-.17, .17, -.20, .20, .14, 1.12, 'stolpe', .03, 2), ror((-.02, -.36, .1), (-.02, -.36, 2.95), .05, .05, 'stolpe', 10)]
    d += [boks(-.12, .0, -.80, .08, 2.02, 2.42, 'sort', .05, 2), boks(-.12, .0, -.58, -.14, 1.66, 2.04, 'sort', .05, 2)]
    d += [ror((-.13, -.36, 1.85), (-.16, -.36, 1.85), .14, .14, 'bomlys_hvit', 18), ror((-.12, -.36, 1.99), (-.30, -.36, 1.97), .16, .16, 'sort', 14)]
    for y, n in ((-.58, 'a'), (-.14, 'b')): d += [ror((-.13, y, 2.22), (-.16, y, 2.22), .14, .14, 'bomlys_' + n, 18), ror((-.12, y, 2.36), (-.30, y, 2.34), .16, .16, 'sort', 14)]
    node = samle('bom', d); L = 3.9
    a = [boks(-.03, .03, .15 + i * L / 7, .15 + (i + 1) * L / 7, .96, 1.08, 'bomrod' if i % 2 == 0 else 'bomhvit') for i in range(7)] + [boks(-.05, .05, -.75, .15, .92, 1.12, 'stolpe', .01), boks(-.10, .10, -.95, -.6, .82, 1.2, 'sort', .03)]
    samle('bom_arm', a, (0, 0, 1.02), node)

def smaating():
    samle('rundball', [ror((0, -.6, .62), (0, .6, .62), .62, .62, 'plast', 22, bevel=.07)])
    # Tunnelportalen åpner seg mot sør. Den mørke flaten dekker åpningen, så toget forsvinner inn i den.
    b = [(-5.6, 0), (-5.6, 9.2), (5.6, 9.2), (5.6, 0), (2.9, 0), (2.9, 3.6)] + [(2.9 * math.cos(v), 3.6 + 2.6 * math.sin(v)) for v in [math.pi * k / 12 for k in range(1, 12)]] + [(-2.9, 3.6), (-2.9, 0)]
    samle('tunnel', [profil(b, -.6, .6, 'betong', .0), profil([(-5.9, 9.1), (-5.9, 9.6), (5.9, 9.6), (5.9, 9.1)], -.9, .8, 'betong', .04), boks(-3.1, 3.1, .1, .5, 0, 6.3, 'tunnelmork')] + [profil([(-.0 + s * 5.5, 0), (s * 5.5, 9.0), (s * 6.1, 9.0), (s * 6.1, 0)], .3, 9, 'betong') for s in (1, -1)] + [boks(s * 5.6 - .35, s * 5.6 + .35, -5.5, -.2, 0, 3.2, 'betong', .05) for s in (1, -1)])
    d = [boks(-1.3, 1.3, -.42, .42, 0, .52, 'tre', .03), boks(-1.22, 1.22, -.34, .34, .50, .55, 'jord')]
    for i in range(8): d += [kule((-1.05 + i * .30, (-.12 if i % 2 else .12), .72), (.22, .2, .22), 'lauvmork', 1, .2)]
    for i in range(7): d += [kule((-.95 + i * .32, (.14 if i % 2 else -.12), .92), .07, 'blomst' if i % 3 else 'gul', 1)]
    samle('plantekasse', d)
    samle('benk', [boks(-.9, .9, -.25 + i * .15, -.13 + i * .15, .42, .47, 'tre', .01) for i in range(3)] + [boks(-.9, .9, .24, .28, .56 + i * .15, .67 + i * .15, 'tre', .01) for i in range(2)] + [boks(x - .03, x + .03, -.24, .28, 0, .42, 'sort') for x in (-.7, .7)] + [boks(x - .03, x + .03, .25, .30, .3, .84, 'sort') for x in (-.7, .7)])
    samle('sandkasse', [boks(-1.4, 1.4, -1.1, 1.1, 0, .16, 'sand')] + [boks(-1.5, 1.5, y - .08, y + .08, 0, .28, 'tre', .02) for y in (-1.1, 1.1)] + [boks(x - .08, x + .08, -1.1, 1.1, 0, .28, 'tre', .02) for x in (-1.45, 1.45)] + [ror((.4, .3, .16), (.4, .3, .40), .11, .14, 'rod', 12), ror((-.5, -.3, .16), (-.5, -.3, .34), .12, .02, 'sand', 10)])

tog(); traktor(); sau(); bom(); smaating()
tot = 0
for r in ROT:
    n = 0
    for o in r.children_recursive:
        if o.type == 'MESH': o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    tot += n; print('MODELL', r.name, n)
print('TOTALT', tot)
bpy.ops.export_scene.gltf(filepath=UT, export_format='GLB', export_yup=True, export_apply=True, export_materials='EXPORT', export_texcoords=True, export_normals=True, export_animations=False, export_cameras=False, export_lights=False)
if BILDE:
    s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE_NEXT'; s.eevee.taa_render_samples = 16; s.render.resolution_x, s.render.resolution_y = 1200, 640; s.view_settings.view_transform = 'AgX'
    sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sol.data.energy = 3.5; sol.rotation_euler = (.7, .25, -.5); s.collection.objects.link(sol)
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; bg = next(n for n in s.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .7, .85, 1); bg.inputs[1].default_value = .8
    bpy.ops.mesh.primitive_plane_add(size=400); g = bpy.context.object; g.data.materials.append(mat('betong'))
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam
    def se(p, m, lens, fil): cam.location = p; cam.data.lens = lens; cam.rotation_euler = (Vector(m) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = fil; bpy.ops.render.render(write_still=True)
    plass = {'tog': (0, 40), 'traktor': (0, 0), 'sau': (4.2, -1), 'bom': (8, 0), 'rundball': (-5, 1), 'tunnel': (60, 40), 'plantekasse': (-8, -1), 'benk': (-11, -1), 'sandkasse': (-14, 0)}
    for r in ROT: r.location = (*plass[r.name], 0)
    stem = BILDE[:-4]
    se((7.5, -7.5, 2.8), (1.2, 0, 1.2), 34, stem + '_1.png'); se((-6, -6, 2.6), (-.5, 0, 1.2), 34, stem + '_2.png'); se((44, 18, 4.5), (8, 40, 2), 30, stem + '_3.png'); se((-9, -9, 3), (-9, 0, .6), 30, stem + '_4.png'); se((60, 12, 5), (60, 40, 4), 30, stem + '_5.png')
