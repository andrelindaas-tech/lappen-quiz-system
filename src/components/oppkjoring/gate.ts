// Pynt på plassen foran butikkene i sentrum: små trær, benker, blomsterkasser og skilt over butikkene.
// Alt står i ro, og langt fra kryss, gangfelt og skilt, så det verken skjuler noe eller ligner en situasjon.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Hoyde } from './hoyde'
import type { Plass, Rektangel } from './landskap'
import { gangfelt, kryss, lommer, skilt } from './loype'
import { prat } from './liv'

type Sted = { slag: 'tre' | 'benk' | 'kasse', x: number, y: number, h: number }
const midt = 200, fraKant = 5.95   // meter fra midten av Storgata, rett innenfor fortauet
export function gatesteder(torg: Rektangel[], opptatt: { x: number, y: number }[] = []): Sted[] {
    const ut: Sted[] = [], unna = (x: number, y: number, liste: { x: number, y: number }[], d: number) => liste.every(q => Math.hypot(q.x - x, q.y - y) > d)
    for (const side of [1, -1]) {
        let nr = 0
        for (let x = -88 + (side > 0 ? 0 : 5); x < 390; x += 8.5) {
            const y = midt + side * fraKant
            if (!torg.some(q => x > q.x0 + 2 && x < q.x1 - 2 && y > q.y0 && y < q.y1)) continue
            if (!unna(x, y, kryss, 26) || !unna(x, y, gangfelt, 28) || !unna(x, y, skilt, 9) || !unna(x, y, opptatt, 2.6)) continue
            if (prat.some(([a, b]) => Math.hypot(a - x, b - y) < 4) || lommer.some(q => x > q.x0 - 14 && x < q.x1 + 6 && Math.sign(q.y0 + q.y1 - 2 * midt) === side)) continue
            ut.push({ slag: (['tre', 'benk', 'tre', 'kasse'] as const)[nr++ % 4], x, y, h: side > 0 ? 0 : Math.PI })
        }
    }
    return ut
}
// Trærne og plantene tegnes sammen med resten av landskapet.
export const gateplanter = (steder: Sted[]): Plass[] => steder.flatMap((q, i) => q.slag === 'tre' ? [{ modell: 'lauvtre', x: q.x, y: q.y, h: i * 1.7, skala: .56 + (i % 3) * .05, farge: [0x7aa344, 0x6b9a3f, 0x8aa848][i % 3] }]
    : q.slag === 'kasse' ? [-.72, -.42, -.12, .16, .45, .72].map((d, j) => ({ modell: 'busk', x: q.x + d, y: q.y + (j % 2 ? .1 : -.1), z: .56, h: i + j * 2, skala: j % 2 ? .24 : .28, farge: j % 2 ? [0xc0587f, 0xd8b03e, 0xcf6a55, 0x9478b8][(i + (j >> 1)) % 4] : 0x5a7f3a })) : [])

const boks = (b: number, h: number, d: number, x: number, y: number, z: number, farge: number) => {
    const g = new THREE.BoxGeometry(b, h, d).translate(x, y, z), n = g.attributes.position.count, c = new Float32Array(n * 3), f = new THREE.Color(farge)
    for (let i = 0; i < n; i++) f.toArray(c, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g
}
export function lagGate(scene: THREE.Scene, steder: Sted[], terreng: Hoyde) {
    const tre = 0x8a5f3a, jern = 0x2c3236, deler: THREE.BufferGeometry[] = []
    for (const q of steder) {
        const d = q.slag === 'benk' ? [boks(1.8, .05, .16, 0, .45, -.2, tre), boks(1.8, .05, .16, 0, .45, 0, tre), boks(1.8, .05, .16, 0, .45, .2, tre), boks(1.8, .14, .04, 0, .66, -.3, tre), boks(1.8, .14, .04, 0, .86, -.33, tre), ...[-.75, .75].flatMap(x => [boks(.06, .45, .5, x, .22, 0, jern), boks(.06, .5, .05, x, .68, -.33, jern)])]
            : q.slag === 'kasse' ? [boks(1.9, .5, .62, 0, .25, 0, 0x5b4a3c), boks(1.98, .06, .7, 0, .49, 0, 0x6d5a49)]
                : [boks(1.1, .05, 1.1, 0, .0, 0, 0x544a40), boks(1.2, .06, .06, 0, .02, .57, jern), boks(1.2, .06, .06, 0, .02, -.57, jern), boks(.06, .06, 1.2, .57, .02, 0, jern), boks(.06, .06, 1.2, -.57, .02, 0, jern)]
        // Benken har ryggen mot butikkene.
        deler.push(...d.map(g => g.rotateY(q.h).translate(q.x, terreng(q.x, q.y) + .13, -q.y)))
    }
    if (!deler.length) return
    const m = new THREE.Mesh(mergeGeometries(deler), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })); m.castShadow = m.receiveShadow = true; scene.add(m)
}

export const markisefarger = [0x1a8f86, 0xa8402f, 0x2f4f7a, 0x3f7a4a, 0xc79a3a, 0x7a3f56]
export const tallFor = (x: number, y: number) => { const v = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453); return v - Math.floor(v) }
const butikker = ['Bakeri', 'Kafé', 'Bøker', 'Blomster', 'Frisør', 'Optiker', 'Sykler', 'Leker', 'Klær', 'Gaver', 'Musikk', 'Sko', 'Interiør', 'Garn', 'Foto', 'Is og kaffe']
/** Skilt over butikkene. Alle ligger i ett bilde og én flate, så de tegnes på én gang. */
export function butikkskilt(scene: THREE.Scene, hus: Plass[], mork: boolean) {
    const l = document.createElement('canvas'); l.width = 1024; l.height = 1024
    const c = l.getContext('2d')!, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
    c.textAlign = 'center'; c.textBaseline = 'middle'
    butikker.forEach((navn, i) => {
        const x = i % 2 * 512, y = (i >> 1) * 128, mork = i % 3 !== 1
        c.fillStyle = mork ? ['#1f3a3a', '#2b3140', '#4a2a2a', '#2d3f2c'][i % 4] : '#f1ece0'; c.fillRect(x, y, 512, 128)
        c.fillStyle = mork ? '#f4efe2' : '#2a2f33'; c.font = `600 ${navn.length > 9 ? 66 : 78}px ${i % 2 ? 'Georgia, serif' : 'system-ui, sans-serif'}`; c.fillText(navn, x + 256, y + 68)
    })
    let sist = -1
    hus.forEach(p => {
        // Naboer får aldri samme skilt.
        let i = Math.floor(tallFor(p.x, p.y) * butikker.length); if (i === sist) i = (i + 5) % butikker.length; sist = i
        const h = p.h ?? 0, sx = Math.cos(h), sy = Math.sin(h), fx = Math.sin(h), fy = -Math.cos(h), b = 1.5, n = pos.length / 3, u = i % 2 / 2, v = 1 - (i >> 1) / 8
        for (const [a, z, du, dv] of [[-b, 4.12, 0, -.125], [b, 4.12, .5, -.125], [b, 4.87, .5, 0], [-b, 4.87, 0, 0]]) { pos.push(p.x + sx * a + fx * 5.66, (p.bunn ?? 0) + z, -(p.y + sy * a + fy * 5.66)); nor.push(fx, 0, -fy); uv.push(u + du, v + dv) }
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
    })
    if (!idx.length) return
    const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: mork ? .55 : .06 })))
}
