import * as THREE from 'three'
import type { Hoyde } from './hoyde'

// Finere overflater uten filer å laste ned: én liten støytekstur lages i nettleseren og brukes i skyggeleggingen.

// Myk støy som kan gjentas uten synlige skjøter. Rød er store flekker, grønn er små.
const stoy = (() => {
    let t: THREE.DataTexture | undefined
    return () => {
        if (t) return t
        const n = 256, d = new Uint8Array(n * n * 4)
        const tall = (x: number, y: number, k: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v) }
        const lag = (x: number, y: number, r: number, k: number) => {
            const u = x / n * r, w = y / n * r, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (s: number, m: number) => tall((i + s) % r, (j + m) % r, k)
            return (h(0, 0) * (1 - p) + h(1, 0) * p) * (1 - q) + (h(0, 1) * (1 - p) + h(1, 1) * p) * q
        }
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            const stor = lag(x, y, 5, 1) * .5 + lag(x, y, 11, 2) * .3 + lag(x, y, 23, 3) * .2, liten = lag(x, y, 37, 4) * .5 + lag(x, y, 83, 5) * .5
            d.set([stor * 255, liten * 255, 0, 255], (y * n + x) * 4)
        }
        t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true
        return t
    }
})()

// Gardiner, rullegardiner og butikkhyller. vR = plassen i ruta (0–1, 0–1) og et tall som er eget for hver rute. Butikker har minus.
const rute = `float hjem = step(0., vR.z), nr = abs(vR.z), kant = abs(vR.x - .5) * 2., fjern = smoothstep(.03, .12, fwidth(vR.x));
        float bredde = mix(.42, .78, fract(nr * 7.3)), fold = 1. - .22 * (1. - fjern) * (.5 + .5 * sin(vR.x * 64. + nr * 40.));
        float gardin = hjem * step(.3, nr) * smoothstep(bredde - .03, bredde + .03, kant), rull = hjem * step(.8, fract(nr * 13.7)) * smoothstep(-.01, .01, vR.y - mix(.45, .75, fract(nr * 5.1)));
        float stoff = max(gardin, rull), vare = step(vR.y, .16 + .30 * fract(sin(floor(vR.x * 7. + nr * 9.) * 91.7 + nr * 50.) * 437.5)) * (1. - hjem) * step(.0001, nr) * step(.3, fract(nr * 9.7));`

const kode = {
    // Slitasje, sprekker og lapper der veien er gravd opp
    asfalt: `vec3 s1 = texture2D(stoy, vV.xz * .021).rgb, s2 = texture2D(stoy, vV.zx * .13).rgb;
        diffuseColor.rgb *= .84 + .32 * s1.r; diffuseColor.rgb *= .88 + .24 * s2.g;
        vec2 c = vV.xz / 11., id = floor(c), h = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))) * 43758.5453), d = abs((fract(c) - .3 - h * .4) * 11.) - (.7 + h.yx * 1.7);
        float u = max(d.x, d.y), px = fwidth(u) + .012, lapp = step(.62, fract(h.x * 17.3 + h.y * 5.7));
        diffuseColor.rgb *= 1. - lapp * (.20 * (1. - smoothstep(0., px, u)) + .30 * (1. - smoothstep(.02, .02 + px, abs(u))));
        float n = texture2D(stoy, vV.zx * .047 + .37).r, w = fwidth(n);
        diffuseColor.rgb *= 1. - .30 * (1. - smoothstep(.001, .003 + w, abs(n - .5))) * smoothstep(.54, .64, s1.r) * smoothstep(.35, .6, s2.r) * (1. - smoothstep(.006, .03, w));`,
    // Asfalt under snø
    snoasfalt: `vec3 s1 = texture2D(stoy, vV.xz * .021).rgb, s2 = texture2D(stoy, vV.zx * .13).rgb;
        diffuseColor.rgb *= .80 + .40 * s1.r; diffuseColor.rgb *= .90 + .20 * s2.g;
        diffuseColor.rgb *= 1. - .22 * smoothstep(.60, .63, s1.r) * step(.5, s2.r);`,
    // Gress i flere grønntoner, med tørre flekker og korte strå
    gress: `vec3 s1 = texture2D(stoy, vV.xz * .008).rgb, s2 = texture2D(stoy, vV.zx * .06).rgb, s3 = texture2D(stoy, vV.xz * .45).rgb;
        diffuseColor.rgb *= mix(vec3(.66, .74, .60), vec3(1.16, 1.10, .92), smoothstep(.3, .7, s1.r * .6 + s2.r * .4));
        diffuseColor.rgb *= .74 + .52 * s3.g;`,
    // Mørkt rom bak glasset, og stoff eller varer nærmest ruta
    glass: `${rute} diffuseColor.rgb *= .62 + .6 * vR.y;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.50, .47, .42), vec3(.36, .42, .46), step(.6, fract(nr * 3.1))) * fold, stoff * .85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .22, .17) + vec3(.09, .07, .06) * sin(vec3(0., 1.2, 2.2) + floor(vR.x * 7. + nr * 9.) * 2.4), vare * .6);`,
    opplyst: '',
    // Mørkere nederst mot bakken, og ujevn farge på flatene
    vegg: `diffuseColor.rgb *= mix(.62, 1., smoothstep(-.1, 1.5, vV.y));
        diffuseColor.rgb *= .93 + .14 * texture2D(stoy, vec2(vV.x + vV.z, vV.y) * .05).r;`,
    // Løv og barnåler: lyst på toppen, mørkt under og inne i krona
    matt: `diffuseColor.rgb *= mix(.68, 1., smoothstep(-.1, .9, vV.y));
        if (vL > .5) { float s = texture2D(stoy, vec2(vV.x + vV.y * .6, vV.z - vV.y * .8) * .30).g; diffuseColor.rgb *= (.60 + .80 * s) * mix(.62, 1.14, smoothstep(-.7, .8, vN)); }`,
}
export function medDetaljer<T extends THREE.Material>(m: T, slag: keyof typeof kode): T {
    const forst = m.onBeforeCompile.bind(m), nokkel = m.customProgramCacheKey.bind(m), lauv = slag === 'matt', ruter = slag === 'glass' || slag === 'opplyst', reist = lauv || slag === 'vegg'   // målt fra bakken der huset eller treet står
    m.onBeforeCompile = (s, r) => {
        forst(s, r)
        s.uniforms.stoy = { value: stoy() }
        s.vertexShader = s.vertexShader.replace('void main() {', `${reist ? 'attribute float bunn;' : ''} ${ruter ? 'attribute vec3 rute; varying vec3 vR;' : ''} varying vec3 vV; ${lauv ? 'varying float vL, vN;' : ''}\nvoid main() {`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>\nvV = position; ${ruter ? 'vR = rute;' : ''} ${reist ? 'vV.y -= bunn;' : ''} ${lauv ? 'vL = abs(vai) > 0. ? 1. : 0.; vN = normal.y;' : ''}`)
        s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D stoy; varying vec3 vV; ${ruter ? 'varying vec3 vR;' : ''} ${lauv ? 'varying float vL, vN;' : ''}\nvoid main() {`)
            .replace('#include <color_fragment>', `#include <color_fragment>\n{ ${kode[slag]} }`)
        // Lys i vinduene om kvelden: sterkest midt i ruta, og dempet bak gardinene
        if (slag === 'opplyst') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            { ${rute} totalEmissiveRadiance *= (.5 + .7 * fract(nr * 23.1)) * (.62 + .5 * vR.y) * mix(vec3(1.), vec3(.72, .50, .34) * fold, stoff) * mix(vec3(1.), vec3(.42, .34, .30), vare); }`)
    }
    m.customProgramCacheKey = () => nokkel() + slag
    return m
}

// Hvor på vindusruta hvert punkt sitter. En modell har mange ruter i samme flate, så punktene samles etter hva som henger sammen.
const husket = new WeakMap<THREE.BufferGeometry, Float32Array>()
export function rutekart(g: THREE.BufferGeometry) {
    const ferdig = husket.get(g); if (ferdig) return ferdig
    const P = g.attributes.position, I = g.index!, n = P.count, far = Array.from({ length: n }, (_, i) => i), rot = (i: number): number => far[i] === i ? i : far[i] = rot(far[i])
    const samme = new Map<string, number>()
    for (let i = 0; i < n; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(x => Math.round(x * 500)).join(); const j = samme.get(k); if (j === undefined) samme.set(k, i); else far[rot(i)] = rot(j) }
    for (let i = 0; i < I.count; i += 3) { far[rot(I.getX(i + 1))] = rot(I.getX(i)); far[rot(I.getX(i + 2))] = rot(I.getX(i)) }
    const boks = new Map<number, THREE.Box3>(), v = new THREE.Vector3(), ut = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const k = rot(i); if (!boks.has(k)) boks.set(k, new THREE.Box3()); boks.get(k)!.expandByPoint(v.fromBufferAttribute(P, i)) }
    for (let i = 0; i < n; i++) {
        const b = boks.get(rot(i))!, sx = b.max.x - b.min.x, sz = b.max.z - b.min.z, sy = b.max.y - b.min.y || 1, x = sx > sz ? (P.getX(i) - b.min.x) / sx : (P.getZ(i) - b.min.z) / (sz || 1)
        const tall = Math.sin((b.min.x + b.max.x) * 12.9 + (b.min.y + b.max.y) * 37.7 + (b.min.z + b.max.z) * 78.2) * 43758.5
        ut.set([x, (P.getY(i) - b.min.y) / sy, tall - Math.floor(tall)], i * 3)
    }
    husket.set(g, ut)
    return ut
}

// Myk skygge under en bil. Holder bilen på veien også når sola er borte.
let bilmat: THREE.ShaderMaterial | undefined
export function bilskygge(lengde: number, bredde: number) {
    bilmat ??= new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
        vertexShader: 'varying vec2 k; void main(){ k = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'varying vec2 k; void main(){ vec2 a = 1. - smoothstep(vec2(.62, .5), vec2(1.), abs(k)); gl_FragColor = vec4(.01, .012, .016, a.x * a.y * .62); }',
    })
    const m = new THREE.Mesh(new THREE.PlaneGeometry(lengde + .9, bredde + .8).rotateX(-Math.PI / 2), bilmat); m.position.y = .03; m.renderOrder = 2
    return m
}

// Myk skygge på bakken under trær og langs husvegger. Synes også der skyggekartet slutter.
export function bakkeskygger(scene: THREE.Scene, liste: { x: number, y: number, h: number, l: number, b: number, styrke: number }[], bakke: Hoyde) {
    const ruter = new Map<string, typeof liste>()
    for (const q of liste) { const k = `${Math.floor(q.x / 150)}|${Math.floor(q.y / 150)}`; ruter.set(k, [...ruter.get(k) ?? [], q]) }
    const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
        vertexShader: 'attribute vec3 kant; varying vec3 k; void main(){ k = kant; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'varying vec3 k; void main(){ vec2 a = 1. - smoothstep(vec2(.55), vec2(1.), abs(k.xy)); gl_FragColor = vec4(.03, .05, .03, a.x * a.y * k.z); }',
    })
    for (const r of ruter.values()) {
        const pos: number[] = [], kant: number[] = [], idx: number[] = []
        for (const q of r) {
            // Store skygger deles i ruter, så de følger bakken.
            const n = Math.max(1, Math.ceil(q.l / 2.5)), m = Math.max(1, Math.ceil(q.b / 2.5)), forste = pos.length / 3
            for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
                const u = i / n * 2 - 1, w = j / m * 2 - 1, a = u * q.l, b = w * q.b, x = q.x + Math.cos(q.h) * a - Math.sin(q.h) * b, y = q.y + Math.sin(q.h) * a + Math.cos(q.h) * b
                pos.push(x, bakke(x, y) + .045, -y); kant.push(u, w, q.styrke)
                if (i && j) { const d = forste + j * (n + 1) + i, b = d - n - 1; idx.push(b - 1, b, d, b - 1, d, d - 1) }
            }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('kant', new THREE.Float32BufferAttribute(kant, 3)); g.setIndex(idx)
        scene.add(new THREE.Mesh(g, mat))
    }
}

// Gresstuster i veikanten. De krymper med avstanden, så bare de nærmeste synes. «Ledig» avgjør hvor de kan stå.
export function gresstuster(scene: THREE.Scene, steder: [number, number][], ledig: (x: number, y: number) => boolean, bakke: Hoyde) {
    const ruter = new Map<string, { pos: number[], fot: number[], col: number[] }>()
    let fro = 7; const r = () => { fro = (fro * 1664525 + 1013904223) >>> 0; return fro / 4294967296 }
    for (const [x0, y0] of steder) {
        const x = x0 + (r() - .5) * 1.2, y = y0 + (r() - .5) * 1.2
        if (!ledig(x, y)) continue
        const k = `${Math.floor(x / 60)}|${Math.floor(y / 60)}`; let b = ruter.get(k); if (!b) ruter.set(k, b = { pos: [], fot: [], col: [] })
        const z = bakke(x, y), hoy = .16 + r() * .26, tone = .75 + r() * .5, torr = r() < .18
        for (let i = 0; i < 5; i++) {
            const a = r() * 6.3, d = r() * .13, fx = x + Math.cos(a) * d, fz = -y + Math.sin(a) * d, v = r() * 6.3, bx = Math.cos(v) * .022, bz = Math.sin(v) * .022, h = hoy * (.6 + r() * .5), lx = (r() - .5) * h * .8, lz = (r() - .5) * h * .8
            b.pos.push(fx - bx, z, fz - bz, fx + bx, z, fz + bz, fx + lx, z + h, fz + lz)
            for (let j = 0; j < 3; j++) { b.fot.push(fx, z, fz); const l = (j === 2 ? 1.25 : .62) * tone; b.col.push(...(torr ? [.40 * l, .34 * l, .13 * l] : [.21 * l, .34 * l, .09 * l])) }
        }
        // Noen få blomster, mest i klynger
        if (r() < (Math.sin(x * .21) * Math.cos(y * .17) > .35 ? .30 : .03)) {
            const f = [[.95, .93, .86], [.92, .68, .08], [.52, .30, .72]][Math.floor((Math.sin(x * .05 + y * .07) * .5 + .5) * 2.99)], topp = z + hoy * .9
            for (let i = 0; i < 2; i++) {
                const fx = x + (r() - .5) * .3, fz = -y + (r() - .5) * .3, a = r() * 6.3, k = .05
                for (const v of [0, 1.57]) { b.pos.push(fx + Math.cos(a + v) * k, topp, fz + Math.sin(a + v) * k, fx - Math.cos(a + v) * k, topp, fz - Math.sin(a + v) * k, fx, topp - k * 1.5, fz); for (let j = 0; j < 3; j++) { b.fot.push(fx, z, fz); b.col.push(...f) } }
            }
        }
    }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    mat.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 fot;\nvoid main() {')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float m = 1. - smoothstep(28., 55., distance(fot.xz, cameraPosition.xz)); transformed = mix(fot, transformed, m); }')
    }
    for (const b of ruter.values()) {
        const g = new THREE.BufferGeometry(), n = b.pos.length / 3, nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('fot', new THREE.Float32BufferAttribute(b.fot, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3))
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m)
    }
}
