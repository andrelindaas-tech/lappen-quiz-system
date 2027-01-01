import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ForeId } from './fore'
import { flatt, type Hoyde } from './hoyde'
import { veier } from './loype'
import type { Rektangel } from './landskap'

// Liv rundt veien: folk på fortauene og i hagene, vimpler, røyk fra pipene og fugler.
// Alt her er pynt. Ingen av dem går ut i veien eller står ved et gangfelt, så de kan ikke forveksles
// med noen du må slippe fram, og simuleringen kjenner ikke til dem.

export type Vind = { tid: { value: number }, styrke: { value: number } }
export const lagVind = (fore: ForeId): Vind => ({ tid: { value: 0 }, styrke: { value: { sol: .8, regn: 1.3, skumring: .6, vinter: .5 }[fore] } })
const iVind = (m: THREE.Material, vind: Vind, hode: string, kode: string) => {
    m.onBeforeCompile = s => {
        s.uniforms.tid = vind.tid; s.uniforms.styrke = vind.styrke
        s.vertexShader = s.vertexShader.replace('void main() {', `uniform float tid, styrke; ${hode}\nvoid main() {`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${kode}`)
    }
    m.customProgramCacheKey = () => hode + kode
    return m
}
// Trærne svaier litt. Vekten følger høyden over bakken, så stammen står fast nederst.
export const svai = <T extends THREE.Material>(m: T, vind: Vind) => iVind(m, vind, 'attribute float vai;', `
    if (vai > 0.) { float q = position.x * .11 + position.z * .13; transformed.x += vai * styrke * (.6 + sin(tid * 1.15 + q) + .35 * sin(tid * 2.7 + q * 2.3)); transformed.z += vai * styrke * .6 * sin(tid * .9 + q * 1.7); }`) as T

export type Hus = { modell: string, x: number, y: number, h?: number, bunn?: number }
type Ledd = { rot: THREE.Object3D, ledd: Record<string, THREE.Object3D> }
type Lager = (type: string, farge?: number) => Ledd

export const gaa = (f: Ledd, fase: number, utslag: number) => {
    for (const [n, s] of [['bein_v', 1], ['bein_h', -1], ['arm_v', -.7], ['arm_h', .7], ['fv', 1], ['fh', -1], ['bv', -1], ['bh', 1]] as const) if (f.ledd[n]) f.ledd[n].rotation.z = Math.sin(fase) * s * utslag
}

type Slag = 'alene' | 'par' | 'hund' | 'barn'
// Vei, fra, til, side (1 er nord eller øst) og hvem som går der. De siste er med bare på PC.
export const turer: [string, number, number, 1 | -1, Slag][] = [
    ['storgata', 24, 74, -1, 'alene'], ['storgata', 210, 288, 1, 'par'], ['storgata', 106, 150, -1, 'alene'], ['granveien', 125, 185, 1, 'alene'], ['granveien', 20, 95, -1, 'hund'], ['fjordveien', 220, 400, 1, 'alene'],
    ['fjordveien', 240, 330, -1, 'hund'], ['skoleveien', 625, 685, 1, 'barn'], ['skoleveien', 460, 540, -1, 'barn'], ['sjoveien', 230, 420, 1, 'alene'], ['storgata', -395, -368, -1, 'alene'], ['storgata', 110, 285, 1, 'alene'],
    ['storgata', -530, -455, -1, 'hund'], ['skoleveien', 228, 415, 1, 'par'], ['storgata', -238, -122, 1, 'alene'],
    ['elveveien', -50, 95, 1, 'par'], ['parkveien', -242, -120, -1, 'hund'], ['bjorkeveien', -62, -20, 1, 'alene'], ['storgata', 318, 380, -1, 'alene'],
]
// Folk som står og prater, og folk som venter i busskurene
export const prat: [number, number, number][] = [[52, 193.6, 0], [134, 206.4, .3], [262, 206.4, 0], [-300, 206.6, .2], [-96 + 9.5, 330, 1.4]]
const venter: [number, number, number][] = [[182.7, 190.75, Math.PI / 2], [-412.8, 209, -Math.PI / 2], [149.3, 449, -Math.PI / 2]]

const jakker = [0x2f5d73, 0xa03c33, 0xc9b07c, 0x3f6b46, 0x5a4a6b, 0xbfc3c0, 0x26303a, 0x8a4a5c]
const terning = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v) }

// Samler små deler med hver sin farge i én geometri.
const klump = () => {
    const deler: THREE.BufferGeometry[] = [], f = new THREE.Color()
    return {
        legg(g: THREE.BufferGeometry, farge: number, x = 0, y = 0, z = 0) {
            const q = (g.index ? g.toNonIndexed() : g).translate(x, y, z), n = q.attributes.position.count, c = new Float32Array(n * 3); q.deleteAttribute('uv'); f.set(farge)
            for (let i = 0; i < n; i++) f.toArray(c, i * 3)
            q.setAttribute('color', new THREE.BufferAttribute(c, 3)); deler.push(q)
        },
        ferdig: () => deler.length ? mergeGeometries(deler) : null,
    }
}
const stang = (a: [number, number, number], b: [number, number, number], r: number) => {
    const p = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(p), l = v.length()
    return new THREE.CylinderGeometry(r, r, l, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
}

export function lagLiv(scene: THREE.Scene, figur: Lager, hus: Hus[], fore: ForeId, vind: Vind, enkel: boolean, terreng: Hoyde = flatt, bakke: Hoyde = flatt, utsnitt?: Rektangel) {
    const inne = (x: number, y: number) => !utsnitt || x > utsnitt.x0 && x < utsnitt.x1 && y > utsnitt.y0 && y < utsnitt.y1
    const matt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })
    const del = (k: ReturnType<typeof klump>, skygge = true) => { const m = new THREE.Mesh(k.ferdig()!, matt); m.castShadow = skygge; m.receiveShadow = true; return m }
    const regn = fore === 'regn', sno = fore === 'vinter'
    let nr = 0
    const paraply = (f: Ledd) => {
        const k = klump(), farge = [0x1d2a38, 0x9c2f35, 0x2c6b62, 0x20242a, 0xc79a2e][nr % 5]
        k.legg(new THREE.ConeGeometry(.6, .26, 10, 1, true), farge, .06, 1.95, .08); k.legg(stang([.47, 1.14, .24], [.06, 2.04, .08], .011), 0x20242a)
        f.rot.add(del(k)); return true
    }

    // ---------- De som går ----------
    type Gaaer = { g: THREE.Group, folk: { f: Ledd, takt: number, fase: number, paraply: boolean }[], x: number, y: number, l: number, fra: number, til: number, vei: 1 | -1, fart: number, h: number, pause: number, langsX: boolean }
    const gaaere: Gaaer[] = turer.slice(0, enkel ? 13 : undefined).filter(([id, fra], i) => { const v = veier.find(q => q.id === id)!; return (!regn || i % 3 !== 2) && (v.a[1] === v.b[1] ? inne(fra, v.a[1]) : inne(v.a[0], fra)) }).map(([id, fra, til, side, slag], i) => {
        const v = veier.find(q => q.id === id)!, langsX = v.a[1] === v.b[1], tvers = side * (v.halv + (slag === 'par' ? 1.15 : .95 + terning(i, 1) * .5)), g = new THREE.Group(), folk: Gaaer['folk'] = []
        const ny = (type: string, farge: number, dx: number, dz: number, takt: number) => { const f = figur(type, farge); f.rot.position.set(dx, 0, dz); g.add(f.rot); folk.push({ f, takt, fase: terning(i, dz + 3) * 6, paraply: regn && type === 'voksen' && slag !== 'hund' && nr % 4 !== 3 && paraply(f) }); nr++ }
        ny(slag === 'barn' ? 'barn' : 'voksen', jakker[(i * 3 + 1) % 8], 0, slag === 'par' ? -.36 : 0, slag === 'barn' ? 5 : 3.9)
        if (slag === 'par') ny('voksen', jakker[(i * 5 + 4) % 8], .06, .36, 3.7)
        // Hunden går alltid i bånd. En løs hund ville vært noe du måtte bremse for.
        if (slag === 'hund') { ny('hund', [0x6b4a2c, 0x24211f, 0xb79a6c][i % 3], .95, .3, 8.5); const k = klump(); k.legg(stang([.1, .84, .24], [1.2, .6, .3], .008), 0x8e2a2a); g.add(del(k, false)) }
        scene.add(g)
        const vei = terning(i, 4) > .5 ? 1 : -1
        return { g, folk, x: v.a[0] + (langsX ? 0 : tvers), y: v.a[1] + (langsX ? tvers : 0), l: fra + terning(i, 5) * (til - fra), fra, til, vei, fart: slag === 'barn' ? 1.5 : 1.1 + terning(i, 6) * .35, h: (langsX ? 0 : Math.PI / 2) + (vei < 0 ? Math.PI : 0), pause: 0, langsX }
    })

    // ---------- De som står ----------
    type Staaer = { f: Ledd, h: number, fase: number, slag: 'prat' | 'jobb', redskap?: THREE.Object3D }
    const staaere: Staaer[] = [], sted = (f: Ledd, x: number, y: number, h: number, slag: Staaer['slag'], redskap?: THREE.Object3D) => { f.rot.position.set(x, bakke(x, y) + .05, -y); f.rot.rotation.y = h; staaere.push({ f, h, fase: terning(x, y) * 9, slag, redskap }); nr++ }
    for (const [i, [x, y, h]] of (regn ? [] : prat.slice(0, enkel ? 3 : undefined)).filter(([x, y]) => inne(x, y)).entries()) for (const s of [1, -1]) sted(figur('voksen', jakker[(i * 2 + (s > 0 ? 3 : 0)) % 8]), x - Math.cos(h) * .52 * s, y - Math.sin(h) * .52 * s, h + (s > 0 ? 0 : Math.PI), 'prat')
    for (const [i, [x, y, h]] of venter.filter(([x, y]) => inne(x, y)).entries()) sted(figur('voksen', jakker[(i * 3 + 2) % 8]), x, y, h, 'prat')

    // Hagen foran huset. 'fram' er mot veien, 'side' er langs den.
    const hage = (p: Hus, fram: number, side: number) => { const h = p.h ?? 0; return [p.x + Math.sin(h) * fram + Math.cos(h) * side, p.y - Math.cos(h) * fram + Math.sin(h) * side] as const }
    const boliger = hus.filter(p => p.modell.startsWith('hus'))
    const ting = klump(), duk: number[] = [], dukfarge: number[] = [], langs: number[] = [], fase: number[] = [], roykpunkt: [number, number, number][] = []
    boliger.forEach((p, i) => {
        // Raker i hagen, eller måker snø. Ikke når det regner eller er mørkt.
        if ((fore === 'sol' || sno) && i % (enkel ? 18 : 9) === 4) {
            const [x, y] = hage(p, 7, 2.4), f = figur('voksen', jakker[i % 8]), k = klump()
            k.legg(stang([.12, 1.34, 0], [.92, .1, 0], .014), 0x8a6a42)
            k.legg(sno ? new THREE.BoxGeometry(.34, .03, .42).rotateZ(-.25) : new THREE.BoxGeometry(.05, .07, .46), sno ? 0xb23a2e : 0x2f3338, sno ? 1.05 : .93, sno ? .07 : .06, 0)
            const redskap = del(k); f.rot.add(redskap); sted(f, x, y, (p.h ?? 0) + (i % 2 ? .4 : 2.6), 'jobb', redskap)
        }
        if (i % 7 === 1) {
            const [x, y] = hage(p, 5.2, i % 2 ? 4.4 : -4.4), z = -y, g = bakke(x, y)
            ting.legg(new THREE.CylinderGeometry(.035, .06, 7.6, 7), 0xe9ebea, x, g + 3.8, z); ting.legg(new THREE.SphereGeometry(.09, 8, 6), 0xc9a23a, x, g + 7.65, z)
            // Vimpel: rød, hvit, blå, hvit og rød, smalere mot spissen
            const f = new THREE.Color(), n = 14, L = 2.7
            for (const [a, b, farge] of [[0, .36, 0xb3202c], [.36, .43, 0xf2f2ee], [.43, .57, 0x1c2f63], [.57, .64, 0xf2f2ee], [.64, 1, 0xb3202c]] as const) for (let j = 0; j < n; j++) {
                const pkt = (u: number, w: number) => { duk.push(x + .05 + u * L, g + 7.3 - (.5 + (w - .5) * (1 - u * .93)) * .5, z); f.set(farge).toArray(dukfarge, dukfarge.length); langs.push(u); fase.push(i) }
                const u0 = j / n, u1 = (j + 1) / n
                for (const [u, w] of [[u0, a], [u0, b], [u1, b], [u0, a], [u1, b], [u1, a]]) pkt(u, w)
            }
        }
        if (sno && i % 6 === 2) {
            const [x, y] = hage(p, 6.6, -3), z = -y, g = bakke(x, y), kule = (r: number, h: number) => ting.legg(new THREE.SphereGeometry(r, 12, 9), 0xf3f6f8, x, g + h, z), a = p.h ?? 0, fx = Math.sin(a), fz = Math.cos(a)
            kule(.44, .36); kule(.31, .98); kule(.21, 1.43)
            ting.legg(new THREE.ConeGeometry(.035, .22, 6).rotateX(Math.PI / 2).rotateY(Math.atan2(fx, fz)), 0xd9702a, x + fx * .29, g + 1.43, z + fz * .29)
            for (const s of [-1, 1]) ting.legg(new THREE.SphereGeometry(.026, 6, 5), 0x15181b, x + fx * .19 + fz * .075 * s, g + 1.5, z + fz * .19 - fx * .075 * s)
            ting.legg(new THREE.CylinderGeometry(.15, .16, .2, 12), 0x2a2f36, x, g + 1.7, z); ting.legg(new THREE.CylinderGeometry(.25, .25, .025, 12), 0x2a2f36, x, g + 1.61, z)
        }
        const pipe = ({ hus_a: [-.8, 1.8, 7.2], hus_b: [-1, 0, 9.4] } as Record<string, number[]>)[p.modell]
        if (pipe && (sno ? i % 5 < 2 : fore === 'skumring' || regn ? i % 5 === 0 : false)) { const [x, y] = hage(p, pipe[0], pipe[1]); roykpunkt.push([x, (p.bunn ?? 0) + pipe[2], -y]) }
    })
    if (ting.ferdig()) scene.add(del(ting))
    if (duk.length) {
        const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', duk, 3], ['color', dukfarge, 3], ['langs', langs, 1], ['fase', fase, 1]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k))
        g.computeVertexNormals()
        const m = new THREE.Mesh(g, iVind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), vind, 'attribute float langs, fase;', `
            transformed.z += sin(langs * 7. - tid * 5. * (.6 + styrke * .5) + fase) * .17 * langs; transformed.y -= langs * langs * (1.5 - styrke * .8) + sin(langs * 5. - tid * 3.4 + fase) * .06 * langs; transformed.x -= langs * langs * (1.2 - styrke * .6);`))
        m.frustumCulled = false; scene.add(m)
    }

    // ---------- Røyk fra pipene ----------
    const bareForan: THREE.Object3D[] = [], piksler = { value: 800 }
    if (roykpunkt.length) {
        const pos: number[] = [], alder: number[] = []
        roykpunkt.forEach((p, i) => { for (let j = 0; j < 12; j++) { pos.push(...p); alder.push(j / 12 + terning(i, 9)) } })
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('alder', new THREE.Float32BufferAttribute(alder, 1))
        const o = new THREE.Points(g, new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, uniforms: { ...vind, piksler, farge: { value: new THREE.Color(fore === 'skumring' ? 0x7d8496 : sno ? 0x9aa3ac : 0xc4cacf) } },
            vertexShader: `attribute float alder; uniform float tid, styrke, piksler; varying float a;
                void main(){ float u = fract(alder + tid * .085); vec3 p = position + vec3(u * u * 5. * styrke + sin(u * 9. + alder * 30.) * .22 * u, u * 4.6, cos(u * 7. + alder * 20.) * .3 * u);
                    vec4 v = viewMatrix * vec4(p, 1.); float d = -v.z; a = smoothstep(0., .1, u) * (1. - u) * (1. - smoothstep(110., 220., d)); gl_Position = projectionMatrix * v; gl_PointSize = min(220., piksler * projectionMatrix[1][1] * (.35 + u * 1.5) / max(1., d)); }`,
            fragmentShader: `uniform vec3 farge; varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(farge, a * .5 * (1. - smoothstep(.1, 1., r))); if (gl_FragColor.a < .004) discard;
                #include <colorspace_fragment>
            }`,
        }))
        o.frustumCulled = false; o.renderOrder = 15; scene.add(o); bareForan.push(o)
    }

    // ---------- Fugler ----------
    if (fore === 'sol' || sno) {
        const pos: number[] = [], sentrum: number[] = [], data: number[] = [], col: number[] = [], f = new THREE.Color()
        for (const [k, [x, y, z]] of [[60, 262, 34], [335, 255, 30], [440, 520, 36], [130, 770, 32], [-165, 520, 30], [-340, 250, 34]].entries()) for (let i = 0; i < 5; i++) {
            const R = 14 + terning(k, i) * 16, fa = i * .33 + k, om = (k % 2 ? 1 : -1) * (.32 + terning(i, k) * .05), h = terreng(x, y) + z + terning(k + 7, i) * 5
            // To vinger med to ledd hver, og en kropp
            for (const t of [[0, .16, 0, -.14, .42, .02], [0, -.14, .42, -.1, .42, .02], [.42, .02, .42, -.1, .78, -.12], [0, .16, 0, -.14, -.42, .02], [0, -.14, -.42, -.1, -.42, .02], [-.42, .02, -.42, -.1, -.78, -.12], [-.05, .3, .05, .3, 0, -.36]]) for (let j = 0; j < 3; j++) { pos.push(t[j * 2], 0, t[j * 2 + 1]); sentrum.push(x + terning(i, 3) * 8, h, -y); data.push(R, fa, om); f.set(k % 3 === 2 ? 0x2a2c30 : 0x8d949a).toArray(col, col.length) }
        }
        const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['sentrum', sentrum], ['data', data], ['color', col]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3))
        const m = new THREE.Mesh(g, iVind(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), vind, 'attribute vec3 sentrum, data;', `
            { float v = data.y + tid * data.z, s = sign(data.z), slaa = smoothstep(-.2, .5, sin(tid * .5 + data.y * 3.)); vec3 fram = vec3(-sin(v), 0., cos(v)) * s, ut = vec3(cos(v), .32, sin(v));
              float vinge = abs(position.x) * (.12 + sin(tid * 9. + data.y * 11.) * .75 * slaa);
              transformed = sentrum + vec3(cos(v), 0., sin(v)) * data.x + ut * position.x + fram * position.z + vec3(0., vinge + sin(tid * .4 + data.y * 5.) * 1.4, 0.); }`))
        m.frustumCulled = false; scene.add(m)
    }

    const naer = (o: THREE.Object3D, bil: { x: number, y: number }, d: number) => o.visible = Math.hypot(o.position.x - bil.x, o.position.z + bil.y) < d
    return {
        // Røyken er beregnet for hovedbildet og er ikke med i speilene.
        iSpeil(paa: boolean) { for (const o of bareForan) o.visible = !paa },
        oppdater(bil: { x: number, y: number }, dt: number, tid: number, hoyde: number) {
            vind.tid.value = tid % 3000; piksler.value = hoyde * .5
            for (const g of gaaere) {
                if (g.pause > 0) { g.pause -= dt; if (g.pause <= 0) g.vei = -g.vei as 1 | -1 }
                else { g.l += g.vei * g.fart * dt; if (g.l > g.til && g.vei > 0 || g.l < g.fra && g.vei < 0) g.pause = 1.6 }
                const maal = (g.langsX ? 0 : Math.PI / 2) + (g.vei < 0 ? Math.PI : 0), d = Math.atan2(Math.sin(maal - g.h), Math.cos(maal - g.h)); g.h += d * Math.min(1, dt * 3)
                const x = g.langsX ? g.l : g.x, y = g.langsX ? g.y : g.l; g.g.position.set(x, terreng(x, y) + .13, -y); g.g.rotation.y = g.h
                if (naer(g.g, bil, 125)) for (const p of g.folk) { gaa(p.f, g.l * p.takt * g.vei + p.fase, g.pause > 0 ? 0 : .42); if (p.paraply) p.f.ledd.arm_h.rotation.z = 1.1 }
            }
            for (const s of staaere) if (naer(s.f.rot, bil, 110)) {
                const t = tid + s.fase, { arm_v, arm_h } = s.f.ledd
                if (s.slag === 'jobb') { const u = Math.sin(t * 2.1); arm_v.rotation.z = .74 + u * .16; arm_h.rotation.z = .62 + u * .16; s.redskap!.position.x = u * .09; s.f.rot.rotation.y = s.h + Math.sin(t * .23) * .5 }
                // Av og til løfter den ene en hånd mens de prater.
                else { const g = Math.max(0, Math.sin(t * .45)) ** 3; arm_h.rotation.z = g * (.75 + Math.sin(t * 3.4) * .18); arm_v.rotation.z = .05; s.f.rot.rotation.y = s.h + Math.sin(t * .6) * .09 }
            }
        },
    }
}
