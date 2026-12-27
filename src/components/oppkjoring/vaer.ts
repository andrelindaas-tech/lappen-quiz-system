import * as THREE from 'three'
import type { ForeId } from './fore'
import type { Hoyde } from './hoyde'

// Lys, dis og nedbør for hvert føre. 
export type Stemning = {
    topp: number[], horisont: number[], skydekke: number, skyfarge: number[], sol: number, glod: number[]
    dis: [number, number, number], sollys: [number, number], himmellys: [number, number, number], omgivelse: number, eksponering: number, inne: number
}
export const stemninger: Record<ForeId, Stemning> = {
    sol: { topp: [.07, .25, .66], horisont: [.52, .71, .90], skydekke: 0, skyfarge: [1.12, 1.12, 1.12], sol: 1, glod: [0, 0, 0], dis: [0xbcd5ea, 190, 1400], sollys: [0xffe8c2, 4.9], himmellys: [0xcfe0f2, 0x7f8468, .92], omgivelse: .5, eksponering: .96, inne: 1 },
    regn: { topp: [.27, .31, .35], horisont: [.50, .55, .58], skydekke: 1, skyfarge: [.44, .48, .51], sol: 0, glod: [0, 0, 0], dis: [0xaeb8bd, 40, 620], sollys: [0xdfe6ec, .55], himmellys: [0xc4ced6, 0x6c7164, 1.5], omgivelse: .55, eksponering: .84, inne: .42 },
    skumring: { topp: [.018, .036, .095], horisont: [.13, .16, .25], skydekke: .1, skyfarge: [.075, .085, .135], sol: 0, glod: [.62, .25, .09], dis: [0x39435a, 60, 900], sollys: [0x9db4e0, .3], himmellys: [0x7489b4, 0x2b2d30, .62], omgivelse: .3, eksponering: 1, inne: .24 },
    vinter: { topp: [.42, .52, .62], horisont: [.74, .79, .83], skydekke: .8, skyfarge: [.76, .80, .83], sol: .15, glod: [0, 0, 0], dis: [0xdbe3e8, 60, 820], sollys: [0xfff4e6, 1.1], himmellys: [0xdde7f0, 0xb4bfc8, 1.25], omgivelse: .5, eksponering: .8, inne: .6 },
}

const prikk = (() => {
    let t: THREE.CanvasTexture | undefined
    return () => {
        if (t) return t
        const l = document.createElement('canvas'); l.width = l.height = 64
        const c = l.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = g; c.fillRect(0, 0, 64, 64)
        return t = new THREE.CanvasTexture(l)
    }
})()
// Lysskjær rundt lamper, og lyse flekker på bakken under dem
export function lysskjaer(punkter: number[], farge: number, storrelse: number, styrke: number) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(punkter, 3))
    return new THREE.Points(g, new THREE.PointsMaterial({ map: prikk(), color: farge, size: storrelse, opacity: styrke, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
}
export function lysflekker(liste: { x: number, z: number, h: number, l: number, b: number }[], farge: number, styrke: number, hoyde = .145, terreng?: Hoyde) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    // I bakkete terreng deles flekken i ruter, så den legger seg etter veien.
    const n = terreng ? 6 : 1
    for (const q of liste) {
        const forste = pos.length / 3
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
            const u = i / n, w = j / n, a = (u - .5) * q.l, b = (w - .5) * q.b, x = q.x + Math.cos(q.h) * a + Math.sin(q.h) * b, z = q.z - Math.sin(q.h) * a + Math.cos(q.h) * b
            pos.push(x, hoyde + (terreng ? terreng(x, -z) : 0), z); uv.push(u, w)
            if (i && j) { const d = forste + j * (n + 1) + i, b = d - n - 1; idx.push(b - 1, d, b, b - 1, d - 1, d) }
        }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: prikk(), side: THREE.DoubleSide, color: farge, opacity: styrke, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
}

// Regn og snø i en boks som følger kameraet. Dråpene står stille i forhold til verden,
// så de kommer mot ruta når du kjører, akkurat som i virkeligheten.
export function lagNedbor(slag: 'regn' | 'sno', enkel: boolean) {
    const regn = slag === 'regn', n = (regn ? 2600 : 3800) * (enkel ? .45 : 1) | 0, pos: number[] = [], ende: number[] = []
    for (let i = 0; i < n; i++) { const p = [Math.random(), Math.random(), Math.random()]; for (let k = 0; k < (regn ? 2 : 1); k++) { pos.push(...p); ende.push(k) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('ende', new THREE.Float32BufferAttribute(ende, 1))
    const u = { kam: { value: new THREE.Vector3() }, tid: { value: 0 }, bilfart: { value: new THREE.Vector3() }, piksler: { value: 800 } }
    const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: u,
        vertexShader: `attribute float ende; uniform vec3 kam, bilfart; uniform float tid, piksler; varying float a;
            void main(){
                vec3 B = ${regn ? 'vec3(30., 15., 30.)' : 'vec3(36., 16., 36.)'}, p = position * B;
                ${regn ? 'p.y -= tid * 9.; p.x += tid * .7;' : 'p.y -= tid * (.9 + position.x * .7); p.x += sin(tid * .8 + position.z * 40.) * .5; p.z += cos(tid * .6 + position.y * 40.) * .4;'}
                p = mod(p - kam + B * .5, B) - B * .5;
                float d = length(p); a = smoothstep(1.4, 3.2, d) * (1. - smoothstep(10., 15., d));
                ${regn ? 'p += ende * (vec3(.7, -9., 0.) - bilfart) * -.022;' : ''}
                vec4 v = viewMatrix * vec4(p + kam, 1.); gl_Position = projectionMatrix * v;
                ${regn ? '' : 'gl_PointSize = min(14., piksler * (.022 + position.y * .022) / max(.5, -v.z));'}
            }`,
        fragmentShader: regn ? 'varying float a; void main(){ gl_FragColor = vec4(.80, .85, .89, a * .46); }'
            : 'varying float a; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(1., 1., 1., a * .85 * (1. - smoothstep(.28, .5, r))); }',
    })
    const o = regn ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 20
    return { o, oppdater(kam: THREE.Vector3, tid: number, vx: number, vz: number, piksler: number) { u.kam.value.copy(kam); u.tid.value = tid % 900; u.bilfart.value.set(vx, 0, vz); u.piksler.value = piksler } }
}

// Frontruta med regndråper og to viskere. Et punkt er tørt rett etter at bladet har passert, og fylles gradvis igjen.
const runde = 2.1, slag = 1.15, utslag = 1.75, blader = [{ z: -.66, l: .86 }, { z: .08, l: .74 }]
export function lagFrontrute() {
    const scene = new THREE.Scene(), gruppe = new THREE.Group(), nede = new THREE.Vector3(1.14, .955, 0), oppe = new THREE.Vector3(.24, 1.5, 0)
    const y = oppe.clone().sub(nede), hoyde = y.length(); y.normalize()
    const x = new THREE.Vector3(0, 0, 1), feste = new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(nede)
    const u = { tid: { value: 0 } }
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, hoyde).translate(0, hoyde / 2, 0), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
        vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec2 p; uniform float tid;
            float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
            // Når ble dette punktet sist strøket av et blad?
            float sist(vec2 feste, float lengde){
                vec2 d = p - feste; float r = length(d), v = atan(d.y, d.x); if (r > lengde || r < .06 || v < .05 || v > ${utslag.toFixed(2)}) return -99.;
                float u1 = acos(clamp(1. - 2. * v / ${utslag.toFixed(2)}, -1., 1.)) / 6.2832, n = floor(tid / ${runde.toFixed(2)}), f = tid - n * ${runde.toFixed(2)}, a = u1 * ${slag.toFixed(2)}, b = (1. - u1) * ${slag.toFixed(2)};
                return n * ${runde.toFixed(2)} + (f > b ? b : f > a ? a : b - ${runde.toFixed(2)});
            }
            vec4 draape(float celle, float siden, float fro, float tett){
                vec2 c = floor(p / celle), f = p / celle - c; float r0 = h(c + fro * 7.3);
                if (r0 > .62 || r0 * tett > siden) return vec4(0.);
                vec2 m = vec2(h(c + 3.1 + fro), h(c + 8.7 + fro)) * .5 + .25; float r = .10 + .15 * h(c + 5.5 + fro);
                vec2 d = (f - m) / r; d.y *= .85; float l = length(d); if (l > 1.) return vec4(0.);
                float lys = smoothstep(.7, -.8, d.y); return vec4(mix(vec3(.17, .20, .22), vec3(.80, .85, .88), lys), (1. - smoothstep(.72, 1., l)) * .5);
            }
            void main(){
                float s = max(sist(vec2(${blader[0].z}, .02), ${blader[0].l}), sist(vec2(${blader[1].z}, .02), ${blader[1].l}));
                float siden = s < -50. ? 60. : tid - s, fro = s < -50. ? 0. : floor(s / ${(runde / 2).toFixed(3)} + .25);
                vec4 a = draape(.021, siden, fro, 7.), b = draape(.013, siden, fro + 2., 5.5); gl_FragColor = a.a > .02 ? a : b;
                if (gl_FragColor.a < .01) discard;
            }`,
    }))
    const armer = blader.map(b => { const m = new THREE.Mesh(new THREE.BoxGeometry(b.l, .014, .01).translate(b.l / 2, 0, 0), new THREE.MeshBasicMaterial({ color: 0x111417 })); m.position.set(b.z, .02, .008); m.renderOrder = 1; return m })
    gruppe.add(glass, ...armer); gruppe.matrixAutoUpdate = false; scene.add(gruppe)
    return {
        scene,
        oppdater(kupe: THREE.Matrix4, tid: number) {
            tid %= runde * 400
            gruppe.matrix.multiplyMatrices(kupe, feste); u.tid.value = tid
            const f = tid % runde / slag, v = f < 1 ? utslag * .5 * (1 - Math.cos(f * Math.PI * 2)) : 0
            for (const a of armer) a.rotation.z = Math.max(.03, v)
        },
    }
}
