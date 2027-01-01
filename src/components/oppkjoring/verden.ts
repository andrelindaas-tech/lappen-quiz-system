import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { lagInstrumenter } from './instrumenter'
import { gaa, lagLiv, lagVind } from './liv'
import { lagLandskap, tilfeldig, type Ekstra, type Modeller } from './landskap'
import type { ForeId } from './fore'
import { bilskygge } from './detaljer'
import { flatt, helning, hoydeFor } from './hoyde'
import { hentModeller } from './modeller'
import type { Bane } from './bane'
import type { Rygging } from './rygging'
import type { Aktor, Bil, Blikk, Bomtilstand, Lystilstand } from './simulering'
import { kartFor } from './kart'
import { lagFrontrute, lagNedbor, lysflekker, lysskjaer, stemninger, type Stemning } from './vaer'

export type Visning = 'forer' | 'bak'
// Det tegningen trenger, enten du kjører en tur eller øver på rygging
export type Scene = { bil: Bil, aktorer: Aktor[], lys: { ov: Lystilstand, ns: Lystilstand }, tur: { rute: Bane }, bom?: Bomtilstand }
const oye = new THREE.Vector3(-.16, 1.25, -.37)
const sol = new THREE.Vector3(-.52, .62, .58).normalize()

function lagHimmel(st: Stemning) {
    return new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false, /* alltid bakerst, også i speil med kort sikt */ uniforms: { sol: { value: sol }, topp: { value: st.topp }, horisont: { value: st.horisont }, skyfarge: { value: st.skyfarge }, glod: { value: st.glod }, dekke: { value: st.skydekke }, styrke: { value: st.sol } },
        vertexShader: 'varying vec3 r; void main(){ r = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }',
        // Høye, tynne skyer og lys mot horisonten
        fragmentShader: `varying vec3 r; uniform vec3 sol, topp, horisont, skyfarge, glod; uniform float dekke, styrke;
            float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
            float f(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 5; i++){ s += a*n(p); p = p*2.03 + 7.; a *= .5; } return s; }
            void main(){ vec3 d = normalize(r); float y = max(d.y, 0.);
                vec3 c = mix(horisont, topp, pow(y, .62));
                vec2 q = d.xz / (y + .16); float s = smoothstep(.50 - dekke * .55, .70 - dekke * .04, f(q * vec2(1.1, 1.9)));
                c = mix(c, skyfarge * (1. - .16 * smoothstep(.45, 1., s)), s * (.90 - .12 * dekke) * smoothstep(.02, .20, y));   // tykke skyer er litt mørkere i midten
                c += glod * pow(1. - y, 5.) * (.25 + .75 * pow(max(dot(normalize(d.xz + 1e-5), normalize(sol.xz)), 0.), 2.));
                c += styrke * vec3(1.,.86,.62) * (pow(max(dot(d, sol), 0.), 350.) * 1.6 + pow(max(dot(d, sol), 0.), 9.) * .13);
                gl_FragColor = vec4(c, 1.);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`,
    }))
}

function narvLerret() {
    const l = document.createElement('canvas'); l.width = l.height = 128
    const c = l.getContext('2d')!, r = tilfeldig(31); c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 1500; i++) { const v = 90 + r() * 90, x = r() * 128, y = r() * 128, s = 1.2 + r() * 2.6; c.fillStyle = `rgb(${v},${v},${v})`; for (const dx of [0, -128]) for (const dy of [0, -128]) { c.beginPath(); c.ellipse(x + dx, y + dy, s, s * .7, r() * 3, 0, 7); c.fill() } }
    return l
}

type Figur = { rot: THREE.Object3D, lakk?: THREE.MeshStandardMaterial, baklys?: THREE.MeshStandardMaterial, blaa?: THREE.MeshStandardMaterial, blink: Partial<Record<'v' | 'h', THREE.MeshStandardMaterial>>, ledd: Record<string, THREE.Object3D>, hjul: [THREE.Object3D, number][], forrige?: [number, number] }

export async function lagVerden(lerret: HTMLCanvasElement, valg: { enkel: boolean, fore?: ForeId, ekstra?: Ekstra, oving?: boolean, avbrutt?: () => boolean }) {
    const omraade = valg.ekstra?.omraade, pakker = await Promise.all((['modeller', ...valg.ekstra?.modeller ? [valg.ekstra.modeller] : []] as const).map(async fil => new GLTFLoader().parseAsync(await hentModeller(fil), '')))
    // Før grafikkonteksten lages: et avbrutt forsøk må ikke rive ned lerretet for det neste.
    if (valg.avbrutt?.()) return null
    const modeller: Modeller = new Map(pakker.flatMap(p => p.scene.children.map(o => [o.name, o] as const)))
    for (const p of pakker) p.scene.updateMatrixWorld(true)

    const fore = valg.fore ?? 'sol', st = stemninger[fore], mork = fore === 'skumring'
    const renderer = new THREE.WebGLRenderer({ canvas: lerret, antialias: true, powerPreference: 'high-performance' })
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = st.eksponering
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false
    const full = Math.min(devicePixelRatio, valg.enkel ? 1.4 : 1.75)
    let opplosning = full

    const scene = new THREE.Scene(), inne = new THREE.Scene()
    scene.fog = new THREE.Fog(...st.dis)
    const himmel = lagHimmel(st); himmel.renderOrder = 10; scene.add(himmel) // sist, så bare synlig himmel regnes ut
    const pm = new THREE.PMREMGenerator(renderer), hs = new THREE.Scene(); hs.add(lagHimmel(st))
    const omgivelse = pm.fromScene(hs, 0, 1, 2000).texture; pm.dispose()
    for (const s of [scene, inne]) { s.environment = omgivelse; s.environmentIntensity = st.omgivelse }
    const lys = new THREE.DirectionalLight(...st.sollys), S = valg.enkel ? 1024 : 2048
    lys.castShadow = true; lys.shadow.mapSize.set(S, S); lys.shadow.bias = -.0004; lys.shadow.normalBias = .06
    Object.assign(lys.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 260 })
    scene.add(lys, lys.target, new THREE.HemisphereLight(...st.himmellys))
    const inneLys = new THREE.DirectionalLight(0xfff0d8, (valg.enkel ? 1.5 : 3) * st.inne)
    inneLys.castShadow = !valg.enkel; inneLys.shadow.mapSize.set(1024, 1024); inneLys.shadow.bias = -.0015; inneLys.shadow.normalBias = .004
    Object.assign(inneLys.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: .5, far: 6 })
    inne.add(inneLys, inneLys.target, new THREE.HemisphereLight(0xdfeaf4, 0x6b665d, 1.35 * (st.inne + 1) / 2 * (mork ? .45 : 1)))

    // Ryggeøvelsene er på flat mark. Turene går i bakkete terreng.
    const terreng = valg.oving ? flatt : hoydeFor(omraade)
    const vind = lagVind(fore), { alle: hus, bakke } = lagLandskap(scene, modeller, valg.enkel, valg.ekstra, fore, vind, terreng)
    // Nærlyset ditt. Det står litt høyere enn på en ekte bil, ellers treffer det veien for flatt til å synes.
    const naerlys = mork ? new THREE.SpotLight(0xfff0d6, 70, 90, .6, 1, .9) : null
    if (naerlys) scene.add(naerlys, naerlys.target)
    const nedbor = fore === 'regn' || fore === 'vinter' ? lagNedbor(fore === 'regn' ? 'regn' : 'sno', valg.enkel) : null, frontrute = fore === 'regn' ? lagFrontrute() : null
    if (nedbor) scene.add(nedbor.o)

    // ---------- Figurer ----------
    function figur(type: string, farge?: number): Figur {
        const rot = modeller.get(type)!.clone(true), f: Figur = { rot, blink: {}, ledd: {}, hjul: [] }, egne = new Map<string, THREE.MeshStandardMaterial>()
        rot.traverse(o => {
            const m = o as THREE.Mesh
            if (!m.isMesh) { if (o.name.startsWith(type + '_')) f.ledd[o.name.slice(type.length + 1)] = o; return }
            m.castShadow = true; m.receiveShadow = true
            const mat = m.material as THREE.MeshStandardMaterial, n = mat.name
            if (!['lakk', 'jakke', 'baklys', 'blink_v', 'blink_h', 'blaalys', 'har', 'bukse', ...fore === 'sol' ? [] : ['frontlys']].includes(n)) return
            if (!egne.has(n)) egne.set(n, mat.clone())
            const e = egne.get(n)!; m.material = e
            if ((n === 'lakk' || n === 'jakke') && farge !== undefined) { e.color.set(farge); f.lakk = e }
            if (n === 'frontlys') { e.emissive.set(0xfff3df); e.emissiveIntensity = mork ? 3 : 1.4
                // Ryggelysene bak har samme materiale. Bare de foran skal lyse.
                if (type === 'hatch' || type === 'vogn') e.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vForan;\nvoid main() {\nvForan = position.x;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vForan;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= step(0., vForan);') } }
            if (n === 'baklys') { f.baklys = e; e.emissive.set(0xff1206) }
            if (n === 'blaalys') { f.blaa = e; e.emissive.set(0x1450ff) }
            if (n === 'blink_v') { f.blink.v = e; e.emissive.set(0xff7a00) }
            if (n === 'blink_h') { f.blink.h = e; e.emissive.set(0xff7a00) }
        })
        // I mørket ser du lysene lenge før du ser bilen.
        const L = { hatch: 4.1, vogn: 4.9, elbil: 4.75, buss: 12, ambulanse: 5.5, varebil: 5.5, syklist: 1, traktor: 4.2, tog: 51 }[type]
        if (mork && L) {
            const sykkel = type === 'syklist', b = sykkel ? [0] : [-.66, .66], hoy = sykkel ? .92 : .72
            rot.add(lysskjaer(b.flatMap(z => [L / 2 + .06, hoy, z]), 0xfff0d6, sykkel ? .5 : 1.5, .9), lysskjaer(b.flatMap(z => [-L / 2 - .06, hoy + .1, z]), 0xff2a1a, sykkel ? .35 : .7, .7))
            if (!sykkel) rot.add(lysflekker([{ x: L / 2 + 7.5, z: 0, h: 0, l: 16, b: 5.5 }], 0xffe6c0, .34, .05))
        }
        if (L && type !== 'syklist' && type !== 'tog') rot.add(bilskygge(L, type === 'buss' ? 2.55 : 1.9))
        // Navet sitter like høyt over bakken som hjulet er stort.
        for (const n of ['hjul_foran', 'hjul_bak']) if (f.ledd[n]) f.hjul.push([f.ledd[n], f.ledd[n].position.y])
        scene.add(rot)
        return f
    }
    const baklys = fore === 'sol' ? .25 : mork ? 1 : .6
    const figurer = new Map<number, Figur>()
    const lager = new Map<string, Figur[]>()
    const hentFigur = (a: Aktor) => {
        let f = figurer.get(a.id)
        if (!f) {
            f = lager.get(a.type)?.pop() ?? figur(a.type)
            if (f.lakk || a.type === 'hatch' || a.type === 'vogn' || a.type === 'elbil' || a.type === 'varebil' || a.type === 'voksen' || a.type === 'barn' || a.type === 'syklist') f.rot.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && (m.name === 'lakk' || m.name === 'jakke')) m.color.set(a.farge) })
            f.rot.visible = true; figurer.set(a.id, f)
        }
        return f
    }
    // Hjulene ruller like langt som bilen flytter seg, også bakover. Per bilde er vinkelen begrenset,
    // for går hjulet et halvt eikemellomrom eller mer, ser det ut som det snurrer feil vei.
    const rull = (f: Figur, x: number, y: number, h: number) => {
        const [x0, y0] = f.forrige ?? [x, y], vei = (x - x0) * Math.cos(h) + (y - y0) * Math.sin(h)
        f.forrige = [x, y]
        for (const [o, radius] of f.hjul) o.rotation.z -= Math.max(-.42, Math.min(.42, vei / radius))
    }

    const liv = lagLiv(scene, figur, hus, fore, vind, valg.enkel, terreng, bakke, omraade?.utsnitt)

    // Trafikklys
    const lysfarge = { rod: [0xff2a1a, 0x3a0b08], gul: [0xffb01a, 0x3a2806], gronn: [0x1fe07a, 0x06301a] } as const
    const lysstolper = ([[391.6, 195.5, 0, 'ov'], [408.4, 204.5, Math.PI, 'ov'], [404.5, 191.6, Math.PI / 2, 'ns'], [395.5, 208.4, -Math.PI / 2, 'ns'], [409.4, 195.4, 0, 'ov']] as const).map(([x, y, h, akse]) => {
        const o = modeller.get('trafikklys')!.clone(true), lamper = {} as Record<keyof typeof lysfarge, THREE.MeshBasicMaterial>
        o.traverse(m => { const mesh = m as THREE.Mesh; if (!mesh.isMesh) return; mesh.castShadow = true; const n = (mesh.material as THREE.Material).name as keyof typeof lysfarge; if (n in lysfarge) mesh.material = lamper[n] = new THREE.MeshBasicMaterial({ toneMapped: false }) })
        o.position.set(x, terreng(x, y) + .1, -y); o.rotation.y = h; scene.add(o)
        return { lamper, akse }
    })

    // Bommene ved en planovergang. To røde lamper blinker annenhver gang når det kommer tog. Ellers blinker den hvite.
    const bommer = (valg.ekstra?.bommer ?? []).map(({ x, y, h }) => {
        const o = modeller.get('bom')!.clone(true), lamper: THREE.MeshStandardMaterial[] = []; let arm: THREE.Object3D | undefined
        o.traverse(m => { if (m.name === 'bom_arm') arm = m; const mesh = m as THREE.Mesh; if (!mesh.isMesh) return; mesh.castShadow = true; const n = (mesh.material as THREE.Material).name; if (n.startsWith('bomlys')) { const l = (mesh.material as THREE.MeshStandardMaterial).clone(), hvit = n === 'bomlys_hvit'; l.emissive.set(hvit ? 0xffffff : 0xff0a04); mesh.material = lamper[hvit ? 2 : n === 'bomlys_a' ? 0 : 1] = l } })
        o.position.set(x, terreng(x, y), -y); o.rotation.y = h; scene.add(o)
        return { arm: arm!, lamper }
    })

    // ---------- Førerplassen ----------
    const kupe = new THREE.Group(), ratt = modeller.get('ratt')!, rattGrunn = ratt.quaternion.clone()
    const bakplass = modeller.get('bakplass')!
    kupe.add(modeller.get('forerplass')!, bakplass, ratt, modeller.get('sensor')!); inne.add(kupe)
    const rt = (b: number, h: number) => new THREE.WebGLRenderTarget(b, h, { samples: valg.enkel ? 0 : 2, type: THREE.HalfFloatType })
    const k = valg.enkel ? .6 : 1
    type Speil = Exclude<Blikk, 'b'>
    const speil: Record<Speil, { mal: THREE.WebGLRenderTarget, kamera: THREE.PerspectiveCamera, pos: THREE.Vector3, vri: number }> = {
        m: { mal: rt(512 * k, 128 * k), kamera: new THREE.PerspectiveCamera(13, 4, .5, 300), pos: new THREE.Vector3(-1.8, 1.32, 0), vri: 0 },
        v: { mal: rt(400 * k, 244 * k), kamera: new THREE.PerspectiveCamera(25, 1.64, .3, 170), pos: new THREE.Vector3(.7, 1.05, -1.02), vri: -.2 },
        h: { mal: rt(400 * k, 244 * k), kamera: new THREE.PerspectiveCamera(27, 1.64, .3, 170), pos: new THREE.Vector3(.7, 1.05, 1.02), vri: .24 },
    }
    const instrumenter = lagInstrumenter(kartFor(omraade)), [panelTex, midtTex] = [instrumenter.panel, instrumenter.midt].map(l => { const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t })
    // Fin struktur i plast og stoff, så flatene ikke ser helt glatte ut på kloss hold
    const narv = new THREE.CanvasTexture(narvLerret()); narv.wrapS = narv.wrapT = THREE.RepeatWrapping; narv.repeat.set(9, 9); narv.anisotropy = 4
    const egenLakk = 0x3aa79d
    kupe.traverse(o => {
        const m = o as THREE.Mesh; if (!m.isMesh) return
        const mat = m.material as THREE.MeshStandardMaterial, n = mat.name
        if (n.startsWith('speil_') || n.startsWith('skjerm')) {
            const P = m.geometry.attributes.position, uv = new Float32Array(P.count * 2), v = new THREE.Vector3(), pkt: THREE.Vector3[] = []
            m.updateWorldMatrix(true, false)
            for (let i = 0; i < P.count; i++) pkt.push(v.fromBufferAttribute(P, i).applyMatrix4(m.matrix).clone())
            const uvFor = (liste: number[], u0: number, u1: number, snu: boolean) => {
                const z = liste.map(i => pkt[i].z), y = liste.map(i => pkt[i].y), z0 = Math.min(...z), z1 = Math.max(...z), y0 = Math.min(...y), y1 = Math.max(...y)
                for (const i of liste) { const u = (pkt[i].z - z0) / (z1 - z0); uv[i * 2] = u0 + (u1 - u0) * (snu ? 1 - u : u); uv[i * 2 + 1] = (pkt[i].y - y0) / (y1 - y0) }
            }
            const alle = pkt.map((_, i) => i)
            uvFor(alle, 0, 1, n.startsWith('speil_'))
            m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
            m.material = new THREE.MeshBasicMaterial({ map: n === 'skjerm' ? panelTex : n === 'skjerm_midt' ? midtTex : speil[n.slice(6) as Speil].mal.texture, side: THREE.DoubleSide, toneMapped: n.startsWith('speil_') })
        } else if (n === 'panser') { m.material = mat.clone(); (m.material as THREE.MeshStandardMaterial).color.set(egenLakk) }
        else if (n === 'jakke') { m.material = mat.clone(); (m.material as THREE.MeshStandardMaterial).color.set(0x31465c) }
        else if (n === 'aksent') { mat.emissive.set(0x1fb8a4); mat.emissiveIntensity = .9 }
        else if (n === 'interior' || n === 'interior_lys' || n === 'himling') { mat.bumpMap = narv; mat.bumpScale = n === 'himling' ? .5 : 1.1; mat.envMapIntensity = .7 }
        // Sola skinner inn gjennom rutene og flytter seg over dashbordet når bilen svinger.
        if (!valg.enkel && !n.startsWith('skjerm') && !n.startsWith('speil_')) { m.receiveShadow = true; m.castShadow = n !== 'panser' }
    })
    const egen = figur('hatch', egenLakk); egen.rot.visible = false

    // ---------- Kamera ----------
    const kamera = new THREE.PerspectiveCamera(62, 1, .25, 2200), innekamera = new THREE.PerspectiveCamera(62, 1, .03, 8)
    let vaertid = 0, bredde = 0, hoyde = 0, gir = 0, nikk = 0, bildenr = 0, snitt = 16, pause = 0, forSenking = 0, forrigeOpplosning = full, tilpass = true, nyStorrelse = false, synsfelt = 56
    const bakPos = new THREE.Vector3(); let bakKlar = false
    function storrelse() {
        bredde = lerret.clientWidth || 1; hoyde = lerret.clientHeight || 1
        renderer.setPixelRatio(opplosning); renderer.setSize(bredde, hoyde, false)
        const a = bredde / hoyde
        synsfelt = a > 1.5 ? 56 : a > 1 ? 62 : 78
        for (const c of [kamera, innekamera]) { c.aspect = a; c.fov = synsfelt; c.updateProjectionMatrix() }
    }
    storrelse()
    if (valg.oving) for (const n of ['v', 'h'] as const) { speil[n].kamera.fov += 9; speil[n].kamera.updateProjectionMatrix() }
    const gl = renderer.getContext()

    // Skyggekartet følger bilen i hele teksler sett fra sola. Ellers kryper skyggekantene når bilen svinger.
    const solX = new THREE.Vector3(0, 1, 0).cross(sol).normalize(), solY = sol.clone().cross(solX), maal = new THREE.Vector3(), teksel = 124 / S
    function flyttSol(x: number, z: number) {
        maal.set(x, terreng(x, -z), z)
        const a = Math.round(maal.dot(solX) / teksel) * teksel, b = Math.round(maal.dot(solY) / teksel) * teksel, c = maal.dot(sol)
        lys.target.position.set(0, 0, 0).addScaledVector(solX, a).addScaledVector(solY, b).addScaledVector(sol, c)
        lys.position.copy(lys.target.position).addScaledVector(sol, 130)
    }

    const inneskygge = { h: 99, ratt: 0 }
    const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), rett = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3(), tipp = new THREE.Quaternion(), tippAndre = new THREE.Quaternion()
    // Vrir noe som står rett, så det står vinkelrett på veien.
    const etterBakken = (q: THREE.Quaternion, x: number, y: number) => { const [gx, gy] = helning(x, y, terreng); return q.setFromUnitVectors(rett, normal.set(-gx, 1, gy).normalize()) }
    function tegn(sim: Scene, dt: number, tilstand: { blikk: Blikk | null, visning: Visning, tid: number, grense: number | null, rygging?: Rygging }) {
        const { bil } = sim, paa = tilstand.tid % .74 < .4
        // Lerretet tømmes når størrelsen endres, så det må skje før bildet tegnes. Ellers blinker det.
        if (nyStorrelse) { nyStorrelse = false; storrelse() }
        // Trafikanter
        const sett_ = new Set<number>()
        for (const a of sim.aktorer) {
            if (a.slutt || Math.abs(a.x - bil.x) + Math.abs(a.y - bil.y) > 480) continue
            sett_.add(a.id)
            const f = hentFigur(a)
            f.rot.position.set(a.x, terreng(a.x, a.y) + (a.z ?? (a.type === 'voksen' || a.type === 'barn' ? (Math.abs(a.y - 200) < 3.25 || a.type === 'barn' && Math.abs(a.x + 100) < 4.75 ? .02 : .13) : .02)), -a.y); f.rot.rotation.set(0, a.h, 0)
            if (a.lengde > 1) f.rot.quaternion.premultiply(etterBakken(tippAndre, a.x, a.y))
            rull(f, a.x, a.y, a.h)
            if (f.baklys) f.baklys.emissiveIntensity = a.bremser ? 2.6 : baklys
            for (const s of ['v', 'h'] as const) if (f.blink[s]) f.blink[s]!.emissiveIntensity = (a.blink === s || a.blink === 'n') && paa ? 3.2 : 0
            if (f.blaa) f.blaa.emissiveIntensity = tilstand.tid % .32 < .12 ? 9 : tilstand.tid % .32 < .2 ? .4 : 4
            if (a.type === 'voksen' || a.type === 'barn') gaa(f, a.s * (a.type === 'barn' ? 5 : 3.9), a.v > .1 ? (a.type === 'barn' ? .75 : .45) : 0)
            if (a.type === 'sau') gaa(f, a.s * 6.5, a.v > .1 ? .38 : 0)
            if (a.type === 'elg') gaa(f, a.s * 2.6, a.v > .1 ? .32 : 0)
            if (a.type === 'syklist') for (const [n, d] of [['bein_v', 0], ['bein_h', Math.PI]] as const) if (f.ledd[n]) f.ledd[n].rotation.z = Math.sin(a.s * 1.1 + d) * .16
            if (a.type === 'ball') f.rot.rotation.set(0, 0, 0)
        }
        for (const [id, f] of figurer) if (!sett_.has(id)) { f.rot.visible = false; f.forrige = undefined; figurer.delete(id); const type = f.rot.name; lager.set(type, [...(lager.get(type) ?? []), f]) }
        for (const s of lysstolper) { const n = sim.lys[s.akse]; for (const [f, [lyser, mork]] of Object.entries(lysfarge) as [keyof typeof lysfarge, readonly [number, number]][]) s.lamper[f].color.set(n === f || (n === 'rodgul' && f !== 'gronn') ? lyser : mork) }

        for (const b of bommer) { b.arm.rotation.x = (1 - (sim.bom?.nede ?? 0)) * 1.45; b.lamper.forEach((l, i) => { l.emissiveIntensity = i === 2 ? !sim.bom?.blinker && tilstand.tid % 1.5 < .75 ? 1.8 : 0 : sim.bom?.blinker && tilstand.tid % 1 < .5 === (i === 0) ? 1.6 : 0 }) }

        // Bilen og kameraet
        const forer = tilstand.visning === 'forer', dump = Math.sin((1 - bil.dump) * Math.PI * 2) * bil.dump
        const oving = tilstand.rygging, gm = Math.min(1, dt * 9), b = tilstand.blikk, maalGir = b === 'v' ? oving ? .86 : 1.12 : b === 'h' ? oving ? -1.02 : -1.2 : b === 'm' ? -.42 : b === 'b' ? -2.98 : bil.ratt * -.12, maalNikk = b === 'm' ? .07 : b === 'b' ? -.12 : b ? -.08 : -.065
        gir += (maalGir - gir) * gm; nikk += (maalNikk - nikk) * gm
        const grunn = terreng(bil.x, bil.y); etterBakken(tipp, bil.x, bil.y)
        kupe.position.set(bil.x, grunn + dump * .06, -bil.y)
        kupe.rotation.set(0, bil.h, dump * .02 + bil.aks * .0028, 'YXZ'); kupe.quaternion.premultiply(tipp)
        ratt.quaternion.copy(rattGrunn).multiply(q.setFromAxisAngle(v.set(0, 1, 0), -bil.ratt * 2.3))
        egen.rot.position.copy(kupe.position); egen.rot.rotation.copy(kupe.rotation); egen.rot.visible = !forer
        rull(egen, bil.x, bil.y, bil.h)
        if (egen.baklys) egen.baklys.emissiveIntensity = bil.bremser ? 2.6 : baklys
        for (const s of ['v', 'h'] as const) if (egen.blink[s]) egen.blink[s]!.emissiveIntensity = bil.blink === s && paa ? 3.2 : 0
        kupe.updateMatrixWorld(true)
        if (forer) {
            // Når du snur deg, lener du deg inn mot midten av bilen.
            const snudd = Math.max(0, Math.min(1, (-gir - 1.3) / 1.5))
            v.copy(oye); if (b === 'h') v.z += .1; if (b === 'v') v.x += .04
            v.x += snudd * .1; v.z += snudd * .2; bakplass.visible = gir < -1 || gir > 1
            kamera.position.copy(v.applyMatrix4(kupe.matrixWorld)); e.set(nikk - bil.aks * .0035 + dump * .012, bil.h + gir - Math.PI / 2, 0); kamera.quaternion.setFromEuler(e).premultiply(tipp); bakKlar = false
        } else {
            const bakGir = bil.h + (b === 'v' ? -.9 : b === 'h' ? .9 : 0)
            v.set(bil.x - Math.cos(bakGir) * 7.2, grunn + 2.9, -bil.y + Math.sin(bakGir) * 7.2)
            if (!bakKlar) { bakPos.copy(v); bakKlar = true } else bakPos.lerp(v, Math.min(1, dt * 7))
            kamera.position.copy(bakPos); kamera.lookAt(bil.x + Math.cos(bil.h) * 4, grunn + 1.1, -bil.y - Math.sin(bil.h) * 4)
        }
        // Når du rygger, samler du blikket om sidespeilet.
        if (oving) {
            const til = synsfelt * (b === 'v' || b === 'h' ? .74 : 1)
            if (Math.abs(til - kamera.fov) > .05) for (const c of [kamera, innekamera]) { c.fov += (til - c.fov) * gm; c.updateProjectionMatrix() }
        }
        himmel.position.copy(kamera.position)
        const cx = Math.cos(bil.h), cz = -Math.sin(bil.h)
        if (naerlys) { naerlys.position.set(bil.x + cx * 1.6, grunn + 2.1, -bil.y + cz * 1.6); naerlys.target.position.set(bil.x + cx * 24, terreng(bil.x + cx * 24, bil.y - cz * 24) - .4, -bil.y + cz * 24) }
        if (dt > 0) vaertid += dt
        liv.oppdater(bil, dt, vaertid, hoyde * opplosning)
        nedbor?.oppdater(kamera.position, vaertid, cx * bil.v, cz * bil.v, hoyde * opplosning)

        bildenr++
        let speilNaa = false
        if (forer) {
            // Ett speil per bilde: det føreren ser i, ellers det innvendige.
            const n: Speil = bildenr < 7 ? (['m', 'v', 'h'] as const)[(bildenr - 1) % 3] : (b === 'v' || b === 'h') && bildenr % 4 ? b : bildenr % (valg.enkel ? 4 : 2) === 1 ? 'v' : 'm', s = speil[n]
            if (b || !valg.enkel || bildenr % 2 || bildenr < 4) {
                speilNaa = true
                s.kamera.position.copy(s.pos).applyMatrix4(kupe.matrixWorld); e.set(n === 'm' ? -.015 : oving ? -.2 : -.05, bil.h + Math.PI / 2 + s.vri, 0); s.kamera.quaternion.setFromEuler(e).premultiply(tipp)
                renderer.shadowMap.autoUpdate = false
                himmel.position.copy(s.kamera.position)
                // Siden av din egen bil synes innerst i sidespeilet, akkurat som i en ekte bil.
                egen.rot.visible = n !== 'm'; liv.iSpeil(true); if (nedbor) nedbor.o.visible = false
                renderer.setRenderTarget(s.mal); renderer.clear(); renderer.render(scene, s.kamera); renderer.setRenderTarget(null)
                egen.rot.visible = false; liv.iSpeil(false); if (nedbor) nedbor.o.visible = true
                himmel.position.copy(kamera.position)
            }
            const d = { rute: sim.tur.rute, v: bil.v, x: bil.x, y: bil.y, h: bil.h, s: bil.s, blink: bil.blink, blinkPaa: paa, grense: tilstand.grense, tid: tilstand.tid, gir: oving?.gir ?? 'D' }
            if (instrumenter.tegnPanel(d)) panelTex.needsUpdate = true
            if (oving ? instrumenter.tegnSensorer(oving, tilstand.tid) : instrumenter.tegnKart(d)) midtTex.needsUpdate = true
        }
        // Skyggene tegnes annethvert bilde når et speil også skal tegnes, så ingen bilder blir mye tyngre enn andre.
        const nyeSkygger = !speilNaa || bildenr < 4 || bildenr % 2 === 1
        if (nyeSkygger) flyttSol(bil.x + Math.cos(bil.h) * 32, -bil.y - Math.sin(bil.h) * 32)
        renderer.shadowMap.autoUpdate = nyeSkygger
        renderer.clear()
        if (forer) {
            // Kupeen først, klemt helt foran i dybdebufferet. Da slipper vi å tegne byen bak dashbordet.
            innekamera.position.copy(kamera.position); innekamera.quaternion.copy(kamera.quaternion)
            inneLys.target.position.copy(kupe.position).setY(kupe.position.y + .9); inneLys.position.copy(inneLys.target.position).addScaledVector(sol, 3)
            // Skyggen i kupeen endrer seg bare når bilen svinger eller rattet dreies. Ellers er det nok å flytte den med bilen.
            const ny = bildenr < 7 || Math.abs(bil.h - inneskygge.h) > .012 || Math.abs(bil.ratt - inneskygge.ratt) > .04
            if (ny) { inneskygge.h = bil.h; inneskygge.ratt = bil.ratt }
            else { inneLys.updateMatrixWorld(); inneLys.target.updateMatrixWorld(); inneLys.shadow.updateMatrices(inneLys) }
            renderer.shadowMap.autoUpdate = ny
            gl.depthRange(0, .02); renderer.render(inne, innekamera); gl.depthRange(0, 1)
            renderer.shadowMap.autoUpdate = nyeSkygger
        }
        renderer.render(scene, kamera)
        if (forer && frontrute) { frontrute.oppdater(kupe.matrixWorld, vaertid); gl.depthRange(0, .02); renderer.render(frontrute.scene, innekamera); gl.depthRange(0, 1) }

        // Senk oppløsningen hvis enheten ikke holder følge. Hjelper det ikke, er det nettleseren som
        // begrenser bildefrekvensen (strømsparing), og da får spilleren den skarpe versjonen tilbake.
        if (dt > 0 && dt < .2) snitt += (dt * 1000 - snitt) * .04
        if (tilpass && ++pause > 110 && (snitt > 19.5 || forSenking)) {
            pause = 0
            if (forSenking && snitt > forSenking * .93) { opplosning = forrigeOpplosning; tilpass = false } else if (snitt > 19.5 && opplosning > .7) { forSenking = snitt; forrigeOpplosning = opplosning; opplosning = Math.max(.7, opplosning * .8) } else forSenking = 0
            nyStorrelse = true
        }
    }
    const info = () => ({ ...renderer.info.render, minne: renderer.info.memory.geometries, opplosning, snitt: Math.round(snitt) })
    return {
        tegn, storrelse, info,
        nullstill() { for (const f of figurer.values()) f.rot.visible = false; for (const [, f] of figurer) { const t = f.rot.name; lager.set(t, [...(lager.get(t) ?? []), f]) } figurer.clear(); bakKlar = false },
        fjern() {
            for (const s of [scene, inne, ...frontrute ? [frontrute.scene] : []]) s.traverse(o => { const m = o as THREE.Mesh; if (!m.geometry) return; m.geometry.dispose(); for (const x of Array.isArray(m.material) ? m.material : [m.material]) { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose() } })
            for (const s of Object.values(speil)) s.mal.dispose()
            omgivelse.dispose(); renderer.dispose(); renderer.forceContextLoss()
        },
    }
}
export type Verden = NonNullable<Awaited<ReturnType<typeof lagVerden>>>
