import * as THREE from 'three'
import type { Punkt } from './bane'
import type { ForeId } from './fore'
import type { Modellfil } from './modeller'
import { fartshump, hjorne, kryss, lommer, svingen, veier, type Skilt, type Vei } from './loype'
import { byen, kartFor, naermestStykke, veibane, type Kart, type Omraade } from './kart'
import { armer, armpunkt, haug, oyTil, rundkjoring, tilRundkjoring, trafikkoy, veikant } from './rundkjoring'
import { butikkskilt, gateplanter, gatesteder, lagGate, markisefarger, tallFor } from './gate'
import { lagVind, svai, type Vind } from './liv'
import { helning, hoyde, lagBakke, ruter, type Hoyde } from './hoyde'
import { bakkeskygger, gresstuster, medDetaljer, rutekart } from './detaljer'
import { lysflekker, lysskjaer, stemninger } from './vaer'

// Alt som står stille: vei, hus, trær og skilt. Kartets y (nord) blir -z i three.js.
export type Modeller = Map<string, THREE.Object3D>
type Farge = [number, number, number]

export const tilfeldig = (fro: number) => () => { fro = (fro * 1664525 + 1013904223) >>> 0; return fro / 4294967296 }

function lerret(b: number, h: number, tegn: (c: CanvasRenderingContext2D) => void) {
    const l = document.createElement('canvas'); l.width = b; l.height = h
    tegn(l.getContext('2d')!)
    return l
}
function tekstur(l: HTMLCanvasElement, gjenta = true) {
    const t = new THREE.CanvasTexture(l)
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    if (gjenta) t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
}
function korn(b: number, grunn: number, spredning: number, flekker = 0, styrke = .1) {
    const r = tilfeldig(b + grunn)
    return tekstur(lerret(b, b, c => {
        const bilde = c.createImageData(b, b)
        for (let i = 0; i < bilde.data.length; i += 4) { const v = grunn + (r() - .5) * spredning; bilde.data[i] = bilde.data[i + 1] = bilde.data[i + 2] = v; bilde.data[i + 3] = 255 }
        c.putImageData(bilde, 0, 0)
        for (let i = 0; i < flekker; i++) {
            const x = r() * b, y = r() * b, s = b * (.06 + r() * .16)
            for (const dx of [-b, 0, b]) for (const dy of [-b, 0, b]) {
                const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s)
                g.addColorStop(0, i % 2 ? `rgba(255,255,255,${styrke * .9})` : `rgba(0,0,0,${styrke})`); g.addColorStop(1, 'rgba(0,0,0,0)')
                c.fillStyle = g; c.fillRect(0, 0, b, b)
            }
        }
    }))
}

// Samler flater og modeller per rute i et rutenett, så kameraet bare tegner det som er i nærheten.
const DEL = 5
class Samler {
    pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = []
    flate(p: [number, number][], hoyde: number, f: Farge = [1, 1, 1], skala = .25) {
        // Lange firkanter deles opp, så de kan følge bakkene.
        if (p.length === 4) for (const i of [0, 1]) {
            const [a, b, c, d] = [0, 1, 2, 3].map(k => p[(i + k) % 4]), n = Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(d[0] - c[0], d[1] - c[1])) / DEL)
            if (n < 2) continue
            const pkt = (q: [number, number], r: [number, number], t: number): [number, number] => [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]
            for (let k = 0; k < n; k++) this.flate([pkt(a, b, k / n), pkt(a, b, (k + 1) / n), pkt(d, c, (k + 1) / n), pkt(d, c, k / n)], hoyde, f, skala)
            return
        }
        const n = this.pos.length / 3
        for (const [x, y] of p) { this.pos.push(x, hoyde, -y); this.nor.push(0, 1, 0); this.uv.push(x * skala, y * skala); this.col.push(...f) }
        for (let i = 1; i < p.length - 1; i++) this.idx.push(n, n + i, n + i + 1)
    }
    vegg(a: [number, number], b: [number, number], lav: number, hoy: number, f: Farge) {
        const n = this.pos.length / 3, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, deler = Math.ceil(l / DEL)
        if (deler > 1) { for (let k = 0; k < deler; k++) this.vegg([a[0] + dx * k / deler, a[1] + dy * k / deler], [a[0] + dx * (k + 1) / deler, a[1] + dy * (k + 1) / deler], lav, hoy, f); return }
        for (const [p, h] of [[a, lav], [b, lav], [b, hoy], [a, hoy]] as const) { this.pos.push(p[0], h, -p[1]); this.nor.push(dy / l, 0, dx / l); this.uv.push(0, 0); this.col.push(...f) }
        this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
    // Kloss med topp og sider. Punktene går mot klokka.
    kloss(p: [number, number][], hoy: number, f: Farge, kant: Farge = f) {
        this.flate(p, hoy, f)
        p.forEach((a, i) => this.vegg(a, p[(i + 1) % p.length], -.25, hoy, kant))
    }
    geometri(h: Hoyde) {
        // Løfter alt opp på terrenget. Flater som vender opp, får også lys etter hvor bratt det er.
        const { pos, nor } = this
        for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i], y = -pos[i + 2]; pos[i + 1] += h(x, y)
            if (nor[i + 1] > .99) { const [gx, gy] = helning(x, y, h), l = Math.hypot(gx, gy, 1); nor[i] = -gx / l; nor[i + 1] = 1 / l; nor[i + 2] = gy / l }
        }
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
        g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
        g.setIndex(this.idx)
        return g
    }
}

const rekt = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[Math.min(x0, x1), Math.min(y0, y1)], [Math.max(x0, x1), Math.min(y0, y1)], [Math.max(x0, x1), Math.max(y0, y1)], [Math.min(x0, x1), Math.max(y0, y1)]]
const buePunkter = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] })

const fortauB = 2.2, fortauH = .13
const langsX = (v: Vei) => v.a[1] === v.b[1]

function lagVeier(scene: THREE.Scene, ekstra: Ekstra, fore: ForeId, terreng: Hoyde, { veier, kryss, lommer, gangfelt, innkjorsler, moteplasser, viker, stopp }: Kart) {
    const spor = new Samler(), sno = fore === 'vinter', vaatt = fore === 'regn'
    const asfalt = new Samler(), maling = new Samler(), fortau = new Samler(), gress = new Samler()
    const hvit: Farge = [.8, .8, .78], gul: Farge = [.78, .46, .03], kant: Farge = [.42, .42, .41], rod: Farge = [.34, .125, .10]
    // Koordinater langs og på tvers av en vei
    const p = (v: Vei, l: number, t: number): [number, number] => langsX(v) ? [l, v.a[1] + t] : [v.a[0] + t, l]
    const strek = (s: Samler, v: Vei, l0: number, l1: number, t0: number, t1: number, h: number, f: Farge) => { const a = p(v, l0, t0), b = p(v, l1, t1); s.flate(rekt(a[0], a[1], b[0], b[1]), h, f) }
    // Der sideveier møter veien på en gitt side, brytes fortau og linjer.
    const brudd = (v: Vei, side: number): [number, number][] => {
        const ut: [number, number][] = []
        for (const k of kryss) {
            const paVeien = langsX(v) ? k.y === v.a[1] && k.x >= v.a[0] - 1 && k.x <= v.b[0] + 1 : k.x === v.a[0] && k.y >= v.a[1] - 1 && k.y <= v.b[1] + 1
            if (!paVeien) continue
            const arm = langsX(v) ? (side > 0 ? k.n : k.s) : (side > 0 ? k.o : k.v), midt = langsX(v) ? k.x : k.y
            if (arm) ut.push([midt - arm - hjorne, midt + arm + hjorne])
        }
        return ut
    }
    const biter = (fra: number, til: number, hull: [number, number][]) => {
        const ut: [number, number][] = []; let l = fra
        for (const [a, b] of [...hull].sort((x, y) => x[0] - y[0])) { if (a > l) ut.push([l, Math.min(a, til)]); l = Math.max(l, b) }
        if (l < til) ut.push([l, til])
        return ut
    }
    // Asfalt i et rutenett på langs av veien, der hvert punkt er litt lysere eller mørkere.
    const kjorebane = (L: number[], halv: number, ved: (l: number, t: number) => Punkt, slitt: (l: number) => number) => {
        const halve = halv < 2.5 ? [[.4, 1.02], [.8, .72], [1.2, .95], [halv - .3, .9], [halv, .66]] : [[.45, 1.04], [.87, .75], [1.29, 1.02], [1.65, .95], [2.01, 1.02], [2.43, .75], [2.85, 1], [halv - .25, .97], [halv, .74]], T = [...halve.map(([t, f]) => [-t, f]).reverse(), ...halve], n = T.length, forste = asfalt.pos.length / 3
        const [a, b, c] = [ved(L[0], -halv), ved(L[1], -halv), ved(L[0], halv)], mot = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
        L.forEach((l, j) => T.forEach(([t, f], i) => {
            const [x, y] = ved(l, t), s = 1 + (f - 1) * slitt(l), m = forste + j * n + i
            asfalt.pos.push(x, .02, -y); asfalt.nor.push(0, 1, 0); asfalt.uv.push(x / 4, y / 4); asfalt.col.push(s, s, s)
            if (i && j) { const q = [m - n - 1, m - 1, m, m - n]; if (!mot) q.reverse(); asfalt.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) }
        }))
    }
    // Vei som svinger. t er meter til høyre for midtlinja.
    const jord: Farge = [.27, .245, .21]
    const felt = (v: Vei) => {
        const b = veibane(v), q = (l: number, t: number): Punkt => { const s = b.ved(l, t); return [s.x, s.y] }
        const stripe = (l0: number, l1: number, t0: number, t1: number, tegn: (p: Punkt[]) => void, steg = 2.5) => { const n = Math.max(1, Math.ceil((l1 - l0) / steg)); for (let i = 0; i < n; i++) { const a = l0 + (l1 - l0) * i / n, c = l0 + (l1 - l0) * (i + 1) / n; tegn([q(a, t1), q(c, t1), q(c, t0), q(a, t0)]) } }
        return { L: b.lengde, q, stripe }
    }
    function tegnBue(v: Vei) {
        const { L, q, stripe } = felt(v), n = Math.ceil(L / 2.5), [f0, f1] = v.fri ?? [0, 0]
        kjorebane(Array.from({ length: n + 1 }, (_, i) => L * i / n), v.halv, q, l => sno ? 0 : Math.max(0, Math.min(1, (l - 8) / 6, (L - 8 - l) / 6)))
        if (sno) for (const m of v.halv < 2.5 ? [0] : [-1.65, 1.65]) for (const t of [-.78, .78]) stripe(0, L, m + t - .26, m + t + .26, p => spor.flate(p, .026, [1, 1, 1]))
        if (v.midt) for (let l = f0 + 1; l + 3 < L - f1; l += 9) stripe(l, l + 3, -.06, .06, p => maling.flate(p, .034, gul))
        for (const s of [1, -1]) {
            const b = v.fortau ? fortauB : .9, [t0, t1] = s > 0 ? [v.halv, v.halv + b] : [-v.halv - b, -v.halv]
            if (v.fortau) stripe(f0, L - f1, t0, t1, p => fortau.kloss(p, fortauH, [1, 1, 1], kant)); else stripe(0, L, t0, t1, p => gress.flate(p, .012, jord))
        }
        // Møteplassene: en utvidelse med skrå ender
        for (const m of moteplasser) if (m.vei === v.id) { const s = m.side, ut = (l: number) => s * (v.halv + m.bredde * Math.max(0, Math.min(1, (l - m.fra) / 7, (m.til - l) / 7)))
            for (let l = m.fra; l < m.til; l += 1.75) { const p: Punkt[] = [q(l, s * v.halv), q(l + 1.75, s * v.halv), q(l + 1.75, ut(l + 1.75)), q(l, ut(l))]; asfalt.flate(s > 0 ? p.reverse() : p, .019, [.8, .8, .8])
                const k: Punkt[] = [q(l, ut(l)), q(l + 1.75, ut(l + 1.75)), q(l + 1.75, ut(l + 1.75) + s * .9), q(l, ut(l) + s * .9)]; gress.flate(s > 0 ? k.reverse() : k, .014, jord) } }
    }
    // Jernbanen: pukk, sviller og skinner. I planovergangen ligger skinnene i veidekket.
    function tegnBane(v: Vei) {
        const x = v.a[0], over = veier.filter(w => langsX(w) && !w.bue && w !== v && w.a[0] < x && w.b[0] > x && w.a[1] > v.a[1] && w.a[1] < v.b[1]), iVei = (y: number) => over.some(w => Math.abs(w.a[1] - y) < w.halv + .7)
        const deler = biter(v.a[1], v.b[1], over.map(w => [w.a[1] - w.halv - .7, w.a[1] + w.halv + .7]))
        for (const [a, b] of deler) { gress.flate(rekt(x - 2, a, x + 2, b), .05, sno ? [.8, .84, .88] : [.30, .285, .265]); for (let y = a + .3; y < b - .2; y += .65) if (!iVei(y)) fortau.kloss(rekt(x - 1.25, y, x + 1.25, y + .24), .11, [.42, .38, .34]) }
        for (const s of [-.72, .72]) for (let y = v.a[1]; y < v.b[1]; y += 10) { const m = iVei(y + 5) || iVei(y) || iVei(y + 10); fortau.kloss(rekt(x + s - .035, y, x + s + .035, Math.min(v.b[1], y + 10)), m ? .045 : .19, [.52, .47, .43], [.3, .24, .2]) }
        for (const w of over) for (const [a, b] of [[-2, -.8], [-.64, .64], [.8, 2]]) asfalt.flate(rekt(x + a, w.a[1] - w.halv - .5, x + b, w.a[1] + w.halv + .5), .03, [.55, .55, .56])
    }
    for (const v of veier) {
        if (v.slag === 'bane') { tegnBane(v); continue }
        if (v.bue) { tegnBue(v); continue }
        const fra = langsX(v) ? v.a[0] : v.a[1], til = langsX(v) ? v.b[0] : v.b[1]
        // Gatetunet har belegningsstein i hele bredden og ingen fortau.
        if (v.slag === 'tun') { fortau.flate(rekt(...p(v, fra, -v.halv - 1.4), ...p(v, til - 3.25, v.halv + 1.4)), .022, [.80, .70, .63]); for (const l of [fra, til - 4.2]) fortau.flate(rekt(...p(v, l, -v.halv - 1.4), ...p(v, l + .9, v.halv + 1.4)), .028, [1.05, 1.03, 1]); asfalt.flate(rekt(...p(v, til - 3.3, -v.halv), ...p(v, til, v.halv)), .02); continue }
        // Hjulspor i snøen, to i hvert kjørefelt
        if (sno) for (let l = fra; l < til; l += 40) for (const felt of [-1.65, 1.65]) for (const t of [-.78, .78]) strek(spor, v, l, Math.min(til, l + 40), felt + t - .26, felt + t + .26, .026, [1, 1, 1])
        const ender: [number, number][] = kryss.filter(k => (langsX(v) ? k.y === v.a[1] : k.x === v.a[0])).map(k => { const m = langsX(v) ? k.x : k.y, h = langsX(v) ? Math.max(k.n, k.s) : Math.max(k.o, k.v); return [m - h - 1, m + h + 1] })
        // Hjulsporene er mørkere og kantene slitte. I kryssene ligger to veier oppå hverandre, så der er asfalten jevn.
        const jevnt = [...ender, ...(langsX(v) ? v.a[1] === rundkjoring.y : v.a[0] === rundkjoring.x) ? [[(langsX(v) ? rundkjoring.x : rundkjoring.y) - 48, (langsX(v) ? rundkjoring.x : rundkjoring.y) + 48] as [number, number]] : []]
        const L = [...new Set([...Array.from({ length: Math.ceil((til - fra) / DEL) }, (_, i) => fra + i * DEL), til, ...jevnt.flat().filter(l => l > fra && l < til)])].sort((a, b) => a - b)
        kjorebane(L, v.halv, (l, t) => p(v, l, t), l => sno ? 0 : Math.max(0, Math.min(1, ...jevnt.map(([a, b]) => Math.max(a - l, l - b) / 6))))
        const krysser = gangfelt.filter(g => g.langsX === langsX(v) && (g.langsX ? g.y === v.a[1] : g.x === v.a[0])).map(g => { const m = g.langsX ? g.x : g.y; return [m - 3, m + 3] as [number, number] })
        const innkjorsel = (side: number) => innkjorsler.filter(q => q.vei === v.id && q.side === side)
        if (v.midt) {
            const [strekL, luke] = v.midt === 'varsel' ? [9, 3] : [3, 6]
            for (const [a, b] of biter(fra, til, [...ender, ...krysser])) for (let l = a + 1; l + 1 < b; l += strekL + luke) strek(maling, v, l, Math.min(b, l + strekL), -.06, .06, .034, gul)
        }
        for (const side of [1, -1]) {
            const hull = brudd(v, side)
            if (v.kant) for (const [a, b] of biter(fra, til, hull)) { strek(maling, v, a, b, side * (v.halv - .3), side * (v.halv - .2), .034, hvit); strek(gress, v, a, b, side * v.halv, side * (v.halv + 1), .012, [.27, .245, .21]) }
            if (v.sykkel) {
                for (const [a, b] of biter(fra, til, [...ender, ...krysser])) strek(maling, v, a, b, side * 3.3, side * v.halv, .028, rod)
                for (const [a, b] of biter(fra, til, [...ender, ...krysser])) for (let l = a; l < b; l += 2) strek(maling, v, l, Math.min(b, l + 1), side * 3.25, side * 3.37, .036, hvit)
            }
            if (v.fortau === true || v.fortau === side) {
                const lomme = lommer.filter(q => langsX(v) ? Math.abs((side > 0 ? q.y0 : q.y1) - (v.a[1] + side * v.halv)) < .1 : Math.abs((side > 0 ? q.x0 : q.x1) - (v.a[0] + side * v.halv)) < .1)
                    .map(q => (langsX(v) ? [q.x0, q.x1] : [q.y0, q.y1]) as [number, number])
                for (const q of innkjorsel(side)) strek(asfalt, v, q.fra, q.til, side * v.halv, side * (v.halv + q.dybde), .02, [.9, .9, .9])
                for (const [a, b] of biter(fra, til, [...hull, ...lomme, ...innkjorsel(side).map(q => [q.fra, q.til] as [number, number])])) for (let l = a; l < b; l += 40) {
                    const c = p(v, l, side * v.halv), d = p(v, Math.min(b, l + 40), side * (v.halv + fortauB)); fortau.kloss(rekt(c[0], c[1], d[0], d[1]), fortauH, [1, 1, 1], kant)
                }
            }
        }
    }
    for (const q of lommer) {
        asfalt.flate(rekt(q.x0, q.y0, q.x1, q.y1), .02)
        if (q.x1 - q.x0 > q.y1 - q.y0) { const s = q.y0 > 200 ? 1 : -1, y = s > 0 ? q.y1 : q.y0; fortau.kloss(rekt(q.x0, y, q.x1, y + s * fortauB), fortauH, [1, 1, 1], kant) }
        else fortau.kloss(rekt(q.x1, q.y0, q.x1 + fortauB, q.y1), fortauH, [1, 1, 1], kant)
    }
    // Parkeringsplasser og annet en øvelse legger til
    for (const q of ekstra.flater ?? []) for (let x = q.x0; x < q.x1; x += 40) asfalt.flate(rekt(x, q.y0, Math.min(q.x1, x + 40), q.y1), .02)
    for (const q of ekstra.striper ?? []) maling.flate(rekt(q.x0, q.y0, q.x1, q.y1), .036, hvit)
    for (const q of ekstra.fortau ?? []) fortau.kloss(rekt(q.x0, q.y0, q.x1, q.y1), fortauH, [1, 1, 1], kant)
    // Avrundede hjørner
    const medFortau = (x: number, y: number, retning: 'x' | 'y', fortegn: number) => veier.some(v => v.fortau && !v.bue && (retning === 'x' ? langsX(v) && v.a[1] === y && (fortegn > 0 ? v.b[0] > x + 1 : v.a[0] < x - 1) : !langsX(v) && v.a[0] === x && (fortegn > 0 ? v.b[1] > y + 1 : v.a[1] < y - 1)))
    for (const k of kryss) for (const [sx, sy, ax, ay] of [[1, 1, k.o, k.n], [-1, 1, k.v, k.n], [-1, -1, k.v, k.s], [1, -1, k.o, k.s]]) {
        if (!ax || !ay) continue
        const hx = k.x + sx * ay, hy = k.y + sy * ax, cx = hx + sx * hjorne, cy = hy + sy * hjorne
        const a0 = Math.atan2(-sy, 0), a1 = Math.atan2(0, -sx), diff = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0))
        const b = buePunkter(cx, cy, hjorne, a0, a0 + diff, 10), b2 = buePunkter(cx, cy, hjorne - fortauB, a0, a0 + diff, 10)
        for (let i = 0; i < 10; i++) {
            const trekant: [number, number][] = [[hx, hy], b[i], b[i + 1]]
            asfalt.flate(diff > 0 ? trekant.reverse() as [number, number][] : trekant, .02)
            if (medFortau(k.x, k.y, 'x', sx) && medFortau(k.x, k.y, 'y', sy)) {
                const q: [number, number][] = [b[i], b[i + 1], b2[i + 1], b2[i]]
                fortau.kloss(diff < 0 ? q.reverse() as [number, number][] : q, fortauH, [1, 1, 1], kant)
            }
        }
    }
    // Den lange svingen på landeveien
    const n = 40
    kjorebane(Array.from({ length: n + 1 }, (_, i) => Math.PI / 2 * i / n), svingen.halv, (a, t) => [svingen.x + Math.cos(a) * (svingen.r + t), svingen.y + Math.sin(a) * (svingen.r + t)], () => sno ? 0 : 1)
    // Heller fra fortauet og inn til butikkene i sentrum
    for (const q of torg) fortau.kloss(rekt(q.x0, q.y0, q.x1, q.y1), fortauH - .01, [.93, .91, .88], kant)
    for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 * i / n, b = Math.PI / 2 * (i + 1) / n
        const ring = (s: Samler, r0: number, r1: number, h: number, f: Farge) => s.flate([...buePunkter(svingen.x, svingen.y, r0, a, b, 1).reverse(), ...buePunkter(svingen.x, svingen.y, r1, a, b, 1)] as [number, number][], h, f)
        if (sno) for (const t of [-2.43, -.87, .87, 2.43]) ring(spor, svingen.r + t - .26, svingen.r + t + .26, .026, [1, 1, 1])
        ring(gress, svingen.r - svingen.halv - 1, svingen.r - svingen.halv, .012, [.27, .245, .21]); ring(gress, svingen.r + svingen.halv, svingen.r + svingen.halv + 1, .012, [.27, .245, .21])
        ring(maling, svingen.r + svingen.halv - .3, svingen.r + svingen.halv - .2, .034, hvit); ring(maling, svingen.r - svingen.halv + .2, svingen.r - svingen.halv + .3, .034, hvit)
        if (i % 4 !== 3) ring(maling, svingen.r - .06, svingen.r + .06, .034, gul)
    }
    // Rundkjøringen
    const R = rundkjoring, granitt: Farge = [.8, .8, .79], brostein: Farge = [.56, .53, .5]
    // Stripe langs en linje. Med høyde blir den en kloss med synlige sider.
    const langsLinje = (l: Punkt[], fra: (i: number) => number, til: (i: number) => number, tegn: (q: Punkt[]) => void) => {
        const ut = l.map((_, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / d, (a[0] - b[0]) / d] })
        const ved = (i: number, r: number): Punkt => [l[i][0] + ut[i][0] * r, l[i][1] + ut[i][1] * r]
        for (let i = 0; i < l.length - 1; i++) tegn([ved(i, fra(i)), ved(i, til(i)), ved(i + 1, til(i + 1)), ved(i + 1, fra(i + 1))])
    }
    armer.forEach((arm, i) => {
        // Hver kvart går fra én arm til den neste, mot klokka.
        const neste = armer[(i + 1) % 4], kantlinje = [...veikant(arm, 1), ...veikant(neste, -1).reverse().slice(1)], n = kantlinje.length
        asfalt.flate([[R.x, R.y], armpunkt(arm, R.arm, 0), ...kantlinje, armpunkt(neste, R.arm, 0)], .02)
        if (arm === 's' || arm === 'v') langsLinje(kantlinje, () => 0, () => fortauB, q => fortau.kloss(q, fortauH, [1, 1, 1], kant))
        else {
            // Kantstein bare der veien svinger, og grus der landeveien begynner
            langsLinje(kantlinje.slice(8, n - 8), () => 0, () => .22, q => fortau.kloss(q, .11, granitt, kant))
            for (const [linje, a] of [[kantlinje.slice(0, 10), arm], [kantlinje.slice(-10).reverse(), neste]] as const) if (a === 'n') {
                const f = a === arm ? 1 : -1, snu = (q: Punkt[]) => f > 0 ? q : q.reverse()
                langsLinje(linje, () => 0, k => f * (1 - k / 9), q => gress.flate(snu(q), .012, [.27, .245, .21]))
                langsLinje(linje, () => -.3 * f, () => -.2 * f, q => maling.flate(snu(q), .034, hvit))
            }
        }
        // Trafikkøy med kantstein og steinlegging. Midtlinja deler seg rundt den.
        fortau.kloss(trafikkoy(arm), fortauH, granitt, kant); fortau.flate(trafikkoy(arm, .16), fortauH + .006, brostein, 1)
        for (const s of [1, -1]) {
            const q = [armpunkt(arm, oyTil - .5, s * .5), armpunkt(arm, R.arm, s * .1), armpunkt(arm, R.arm, s * .2), armpunkt(arm, oyTil - .5, s * .6)]
            maling.flate(s > 0 ? q : q.reverse(), .034, gul)
        }
        // Vikelinja følger ringen, med spissene mot dem som skal vike.
        for (let t = 1.5; t < 6; t += .75) {
            const p = (r: number, t: number) => armpunkt(arm, Math.sqrt(r * r - t * t), t)
            maling.flate([p(15.3, t), p(15.9, t + .25), p(15.3, t + .5)], .036, hvit)
        }
    })
    if (sno) for (const r of [11 - .78, 11 + .78]) { const a = buePunkter(R.x, R.y, r - .26, 0, Math.PI * 2, 48), b = buePunkter(R.x, R.y, r + .26, 0, Math.PI * 2, 48); for (let i = 0; i < 48; i++) spor.flate([a[i], b[i], b[i + 1], a[i + 1]], .026) }
    // Midten: lav steinkant som lange biler kan kjøre over, og en grønn haug innenfor.
    const ring = (r: number, n = 48) => buePunkter(R.x, R.y, r, 0, Math.PI * 2, n).slice(0, -1)
    fortau.kloss(ring(R.stein), .05, granitt, kant); fortau.flate(ring(R.stein - .25), .056, brostein, 1)
    fortau.kloss(ring(R.oy), .22, granitt, kant)
    const trinn = 7, rundt = 36, forste = gress.pos.length / 3
    for (let j = 0; j <= trinn; j++) for (let i = 0; i <= rundt; i++) {
        const r = (R.oy - .25) * (1 - j / trinn), a = i / rundt * Math.PI * 2, helning = (haug(Math.max(0, r - .05)) - haug(r + .05)) * 10, l = Math.hypot(1, helning), f = .92 + .12 * Math.sin((i % rundt) * 12.9 + j * 78.2)
        gress.pos.push(R.x + Math.cos(a) * r, haug(r) + .03, -R.y - Math.sin(a) * r); gress.nor.push(Math.cos(a) * helning / l, 1 / l, -Math.sin(a) * helning / l); gress.uv.push(0, 0); gress.col.push(.2 * f, .34 * f, .09 * f)
        if (j < trinn && i < rundt) { const m = forste + j * (rundt + 1) + i, o = m + rundt + 1; gress.idx.push(m, m + 1, o, m + 1, o + 1, o) }
    }
    // Vikelinjer, stopplinjer og gangfelt. h = kjøreretningen som skal vike.
    const paTvers = (x: number, y: number, h: number, langs: number, tvers: number): [number, number] => [x + Math.cos(h) * langs + Math.sin(h) * tvers, y + Math.sin(h) * langs - Math.cos(h) * tvers]
    const vikelinje = (x: number, y: number, h: number, bredde: number) => { for (let t = .35; t < bredde - .2; t += .75) maling.flate([paTvers(x, y, h, 0, t), paTvers(x, y, h, -.6, t + .25), paTvers(x, y, h, 0, t + .5)].reverse() as [number, number][], .036, hvit) }
    const stopplinje = (x: number, y: number, h: number, bredde: number) => maling.flate([paTvers(x, y, h, -.5, .15), paTvers(x, y, h, -.5, bredde - .15), paTvers(x, y, h, 0, bredde - .15), paTvers(x, y, h, 0, .15)], .036, hvit)
    const N = Math.PI / 2, S = -N, V = Math.PI
    vikelinje(0, 195.4, N, 3.1); vikelinje(300, 195.4, N, 3.1); vikelinje(-100, 204.6, S, 4.6); vikelinje(-100, 695.2, N, 4.6)
    for (const q of viker) vikelinje(...q)
    for (const q of stopp) stopplinje(...q)
    stopplinje(-260, 204.9, S, 3.1); stopplinje(389.2, 200, 0, 3.1); stopplinje(410.8, 200, V, 3.1); stopplinje(400, 189.2, N, 3.1); stopplinje(400, 210.8, S, 3.1)
    for (const g of gangfelt) for (let t = -g.halv + .3; t < g.halv - .3; t += 1) maling.flate(g.langsX ? rekt(g.x - 1.5, g.y + t, g.x + 1.5, g.y + t + .5) : rekt(g.x + t, g.y - 1.5, g.x + t + .5, g.y + 1.5), .036, hvit)
    // Fartsdump med sjakkfelt
    for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, h = (x: number) => .02 + Math.sin(x * Math.PI) * .09, y0 = fartshump.y - 1.6 + a * 3.2, y1 = fartshump.y - 1.6 + b * 3.2
        const m = asfalt.pos.length / 3
        for (const [x, y, z] of [[-3.1, y0, h(a)], [3.1, y0, h(a)], [3.1, y1, h(b)], [-3.1, y1, h(b)]]) { asfalt.pos.push(x, z, -y); asfalt.nor.push(0, 1, 0); asfalt.uv.push(x / 4, y / 4); asfalt.col.push(.8, .8, .8) }
        asfalt.idx.push(m, m + 1, m + 2, m, m + 2, m + 3)
        if (i < 2) for (let k = i; k < 12; k += 2) { const n0 = maling.pos.length / 3; for (const [x, y, z] of [[-3 + k * .5, y0, h(a) + .02], [-2.5 + k * .5, y0, h(a) + .02], [-2.5 + k * .5, y1, h(b) + .02], [-3 + k * .5, y1, h(b) + .02]]) { maling.pos.push(x, z, -y); maling.nor.push(0, 1, 0); maling.uv.push(0, 0); maling.col.push(...hvit) } maling.idx.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3) }
    }
    const asfaltTex = korn(256, 150, 60, 14, .04); asfaltTex.repeat.set(1, 1)
    const legg = (s: Samler, m: THREE.Material) => { const mesh = new THREE.Mesh(s.geometri(terreng), m); mesh.receiveShadow = true; scene.add(mesh); return mesh }
    // Våt asfalt er mørk og blank, med ujevne flekker av vann. På snø er veien grå, og oppmerkingen er nesten borte.
    const vann = vaatt ? korn(256, 90, 30, 26, .5) : null; if (vann) { vann.colorSpace = THREE.NoColorSpace; vann.repeat.set(.35, .35) }
    legg(asfalt, medDetaljer(new THREE.MeshStandardMaterial({ map: asfaltTex, color: sno ? new THREE.Color(1.15, 1.22, 1.3) : vaatt ? 0x55585c : 0x8b8b8a, roughness: vaatt ? .75 : .95, roughnessMap: vann, envMapIntensity: vaatt ? 1.7 : 1, vertexColors: true }), sno ? 'snoasfalt' : 'asfalt'))
    if (sno) legg(spor, new THREE.MeshStandardMaterial({ map: asfaltTex, color: 0x6d747a, roughness: .7, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
    if (sno) for (let i = 0; i < gress.col.length; i += 3) { gress.col[i] = .80; gress.col[i + 1] = .84; gress.col[i + 2] = .88 }
    const m = legg(maling, new THREE.MeshStandardMaterial({ roughness: vaatt ? .4 : .8, transparent: sno, opacity: sno ? .38 : 1, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1
    const heller = tekstur(lerret(128, 128, c => { c.fillStyle = '#a9a8a4'; c.fillRect(0, 0, 128, 128); const r = tilfeldig(4); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 160 + r() * 16; c.fillStyle = `rgb(${v},${v},${v - 4})`; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30) } }))
    legg(fortau, new THREE.MeshStandardMaterial({ map: heller, color: sno ? new THREE.Color(1.75, 1.85, 1.95) : vaatt ? 0xb4b7ba : 0xffffff, roughness: vaatt ? .5 : .95, vertexColors: true }))
    legg(gress, new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
}

// Plassen foran butikkene langs Storgata. Den brytes av sideveiene, og går bak busslommen.
export const torg: Rektangel[] = (() => {
    const v = veier.find(q => q.id === 'storgata')!, y = v.a[1], ut: Rektangel[] = []
    for (const side of [1, -1]) for (const [fra, til] of [[-92, -7], [15, 392]]) {
        const hull = kryss.filter(k => k.y === y && (side > 0 ? k.n : k.s)).map(k => { const b = (side > 0 ? k.n : k.s)! + hjorne; return [k.x - b, k.x + b] }), lomme = lommer.filter(q => q.x1 - q.x0 > q.y1 - q.y0 && (side > 0 ? q.y0 > y && q.y0 < y + 5 : q.y1 < y && q.y1 > y - 5))
        const kutt = [...new Set([fra, til, ...hull.flat(), ...lomme.flatMap(q => [q.x0, q.x1])])].filter(x => x >= fra && x <= til).sort((a, b) => a - b)
        for (let i = 1; i < kutt.length; i++) {
            const x0 = kutt[i - 1], x1 = kutt[i], m = (x0 + x1) / 2; if (hull.some(([a, b]) => m > a && m < b)) continue
            const l = lomme.find(q => m > q.x0 && m < q.x1), inn = (l ? l.y1 - l.y0 : 0) + v.halv + fortauB, ytter = v.halv + 7.4
            if (ytter > inn + .5) ut.push(side > 0 ? { x0, x1, y0: y + inn, y1: y + ytter } : { x0, x1, y0: y - ytter, y1: y - inn })
        }
    }
    return ut
})()

// Avstand fra et punkt til nærmeste veikant. Regnes ut over hundre tusen ganger, og Math.hypot er treg.
const lengde = (a: number, b: number) => Math.sqrt(a * a + b * b)
const lagTilVei = ({ veier, lommer, moteplasser }: Kart) => (x: number, y: number) => {
    let minst = Infinity
    for (const v of veier) {
        if (v.bue) { const [d2, l] = naermestStykke(v, x, y); minst = Math.min(minst, Math.sqrt(d2) - v.halv - Math.max(0, ...moteplasser.map(m => m.vei === v.id && l > m.fra && l < m.til ? m.bredde : 0))); continue }
        const [ax, ay] = v.a, [bx, by] = v.b, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
        minst = Math.min(minst, lengde(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) - v.halv)
    }
    if (x > svingen.x && y > svingen.y) minst = Math.min(minst, Math.abs(lengde(x - svingen.x, y - svingen.y) - svingen.r) - svingen.halv)
    // Rundkjøringen når under 50 meter ut fra midten, så langt unna kan den ikke være nærmest.
    if (lengde(x - rundkjoring.x, y - rundkjoring.y) - 50 < minst) minst = Math.min(minst, tilRundkjoring(x, y))
    for (const q of lommer) minst = Math.min(minst, lengde(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.y0 - y, 0, y - q.y1)))
    return minst
}
export const tilVei = lagTilVei(byen)
const avstander = new WeakMap<Omraade, typeof tilVei>()
export function tilVeiFor(o?: Omraade) {
    if (!o) return tilVei
    let f = avstander.get(o)
    if (!f) avstander.set(o, f = lagTilVei(kartFor(o)))
    return f
}

export type Plass = { modell: string, x: number, y: number, z?: number, h?: number, skala?: number, farge?: number, bunn?: number }

// Det en tur legger til i landskapet, for eksempel et veiarbeid.
export type Rektangel = { x0: number, y0: number, x1: number, y1: number }
export type Ekstra = { skilt: Skilt[], ting: Plass[], flater?: Rektangel[], striper?: Rektangel[], fortau?: Rektangel[], rydd?: [number, number, number][], omraade?: Omraade, modeller?: Modellfil, bommer?: { x: number, y: number, h: number }[] }
function plasser(ekstra: Ekstra, { veier, kryss, skilt, innkjorsler, omraade }: Kart, tilVei: (x: number, y: number) => number): Plass[] {
    const ut: Plass[] = [], r = tilfeldig(42), opptatt: [number, number, number][] = [...ekstra.rydd ?? [], [-134, 606, 24], ...innkjorsler.map((q): [number, number, number] => { const v = veier.find(x => x.id === q.vei)!; return [v.a[0] + q.side * (v.halv + 7), (q.fra + q.til) / 2, 5.5] })]
    const velg = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
    const veggfarger = [0xf1ede2, 0xe9d9a8, 0xa33b2a, 0xdfe3e2, 0x7f9a8c, 0xc98b3c, 0x5f7f94, 0xf3f1ea, 0xb5533c]
    const byfarger = [0xe8dcc0, 0xc9a78a, 0xb9c4bd, 0xd9b36c, 0xb8695a, 0xe6e2d8, 0x9fb0b8]
    const hus = (modell: string, x: number, y: number, h: number, radius: number, farger = veggfarger) => {
        if (opptatt.some(([a, b, c]) => Math.hypot(a - x, b - y) < c + radius) || tilVei(x, y) < radius * .62) return
        opptatt.push([x, y, radius]); ut.push({ modell, x, y, h, farge: velg(farger) })
    }
    // Hus på begge sider av en vei. Fronten til modellen vender mot sør når h = 0.
    const rad = (id: string, fra: number, til: number, steg: number, inn: number, modeller: string[], radius: number, farger = veggfarger) => {
        const v = veier.find(q => q.id === id)!, x = langsX(v)
        for (const side of [1, -1]) for (let l = fra + (side > 0 ? 0 : steg * .3); l < til; l += steg) {
            const d = v.halv + inn + r() * 1.5, h = x ? (side > 0 ? 0 : Math.PI) : (side > 0 ? -Math.PI / 2 : Math.PI / 2)
            if (x) hus(velg(modeller), l, v.a[1] + side * d, h, radius, farger); else hus(velg(modeller), v.a[0] + side * d, l, h, radius, farger)
        }
    }
    const bolig = ['hus_a', 'hus_b', 'hus_c', 'hus_a']
    rad('storgata', 24, 386, 17.5, 9.6, ['gard_a', 'gard_b', 'gard_a'], 7.6, byfarger); rad('storgata', -84, -14, 17.5, 9.6, ['gard_a', 'gard_b'], 7.6, byfarger)
    rad('granveien', -80, 182, 21, 11, bolig, 7); rad('bjorkeveien', -110, 112, 21, 11, bolig, 7); rad('fjordveien', 226, 408, 23, 12, bolig, 7.2)
    rad('storgata', -590, -112, 24, 12, bolig, 7.4); rad('sjoveien', 222, 540, 23, 11, bolig, 7); rad('parkveien', -246, -114, 22, 11, bolig, 7)
    rad('skoleveien', 224, 540, 23, 12, bolig, 7); rad('storgata', 420, 600, 24, 11, bolig, 7.4); rad('fjordveien', 60, 180, 23, 11, bolig, 7.2); rad('elveveien', -58, 100, 26, 12, bolig, 7.2); rad('industriveien', 60, 180, 24, 12, ['hus_c', 'gard_a'], 8, byfarger)
    ut.push({ modell: 'skole', x: -134, y: 606, h: Math.PI / 2, farge: 0xe4c9a0 })
    for (const [x, y, h] of [[230, 742, 0], [-20, 668, Math.PI], [-240, 740, 0], [455, 545, -Math.PI / 2]]) hus('lave', x, y, h, 11, [0x8e2a20])
    hus('hus_b', 196, 744, 0, 7, [0xf3f1ea]); hus('hus_a', -52, 664, Math.PI, 7, [0xf3f1ea]); hus('hus_b', -205, 738, 0, 7, [0xe9d9a8])
    const iInnkjorsel = (x: number, y: number) => innkjorsler.some(q => { const v = veier.find(w => w.id === q.vei)!; return Math.sign(x - v.a[0]) === q.side && Math.abs(x - v.a[0]) < 20 && y > q.fra - 2 && y < q.til + 2 })
    // Biler parkert ved husene, og hekker mot veien
    const boliger = ut.filter(p => p.modell.startsWith('hus'))
    boliger.forEach((p, i) => {
        const h = p.h ?? 0, fram = [Math.sin(h), -Math.cos(h)], side = [Math.cos(h), Math.sin(h)]
        if (i % 6 === 0) { const x = p.x + side[0] * 8 + fram[0] * 2, y = p.y + side[1] * 8 + fram[1] * 2; if (tilVei(x, y) > 5 && !opptatt.some(([a, b, c]) => Math.hypot(a - x, b - y) < c * .7)) { ut.push({ modell: i % 12 ? 'hatch' : 'elbil', x, y, h: h - Math.PI / 2, farge: velg([0xd8dadb, 0x26303a, 0x7d1f1f, 0x3d5a70]) }); opptatt.push([x, y, 3]) } }
        if (i % 2 === 0) for (const k of [-5, -3, 3, 5]) {
            for (let d = 4; d < 14; d += .5) { const x = p.x + side[0] * k + fram[0] * d, y = p.y + side[1] * k + fram[1] * d, v = tilVei(x, y); if (v < 3.1) { if (v > 2.6 && !iInnkjorsel(x, y)) ut.push(i % 4 ? { modell: 'hekk', x, y, h, farge: 0x5d8a3c } : { modell: 'gjerde', x, y, h: h + Math.PI, skala: .75 }); break } }
        }
    })
    // Gatelys
    for (const v of veier) if (v.fortau && !v.bue) {
        const x = langsX(v), fra = x ? v.a[0] : v.a[1], til = x ? v.b[0] : v.b[1]
        for (let l = fra + 16, i = 0; l < til; l += 34, i++) {
            const s = i % 2 ? 1 : -1, d = v.halv + 2.45, px = x ? l : v.a[0] + s * d, py = x ? v.a[1] + s * d : l
            if (!iInnkjorsel(px, py) && tilVei(px, py) > 2.2 && tilVei(px, py) < 2.8) ut.push({ modell: 'lykt', x: px, y: py, h: x ? -s * Math.PI / 2 : s > 0 ? Math.PI : 0 })
        }
    }
    ut.push({ modell: 'busskur', x: 184, y: 190.4, h: Math.PI }, { modell: 'busskur', x: -414, y: 209.4, h: 0 }, { modell: 'busskur', x: 148, y: 449.4, h: 0 }, { modell: 'postkasser', x: 7.6, y: 24, h: Math.PI / 2 }, { modell: 'postkasser', x: -264.4 - 3, y: 330, h: -Math.PI / 2 })
    for (const [x, y] of [[0, 32], [101, 201], [240, 199], [401, 300], [-101, 500], [-200, 440.4], [-259, 300], [-320, 199]]) ut.push({ modell: 'kum', x, y })
    // Beplantning på rundkjøringen, og lys mellom armene
    const pynt = (modell: string, r0: number, grader: number, skala: number, farge?: number) => { const a = grader * Math.PI / 180, R = rundkjoring; ut.push({ modell, x: R.x + Math.cos(a) * r0, y: R.y + Math.sin(a) * r0, z: haug(r0) - .05, h: a * 3, skala, farge }) }
    pynt('lauvtre', .3, 80, .8, 0x7aa344)
    for (const [r0, g, s] of [[1.9, 250, 1.15], [2.5, 285, .75], [2.2, 30, .95], [2.3, 150, .85]]) pynt('stein', r0, g, s)
    for (let i = 0; i < 9; i++) pynt('busk', 3.5 + (i % 2) * .5, i * 40 + 12, .5 + (i % 3) * .08, [0x4f7a35, 0xa8557e, 0x6a9440, 0xd2a93c][i % 4])
    // Trær og busker på hjørnene. Lave mot vest, så sikten til venstre er fri.
    for (const [g, r0, modell, s, farge] of [[36, 27, 'lauvtre', 1.05, 0x93ab45], [48, 30, 'gran', .8, 0x356642], [56, 26, 'busk', 1.1, 0x6a9440], [-36, 28, 'lauvtre', 1.15, 0x7aa344], [-46, 25, 'busk', 1.2, 0x4f7a35], [-52, 29, 'lauvtre', .95, 0xb89a3a], [128, 28, 'lauvtre', 1, 0x7aa344], [140, 25.5, 'busk', 1, 0x6a9440], [146, 30, 'lauvtre', 1.1, 0x5f8f3a], [222, 27, 'busk', 1, 0x7d9c48], [230, 29, 'busk', .8, 0x4f7a35], [216, 30, 'stein', 1.4, undefined]] as const)
        ut.push({ modell, x: rundkjoring.x + Math.cos(g * Math.PI / 180) * r0, y: rundkjoring.y + Math.sin(g * Math.PI / 180) * r0, h: g, skala: s, farge })
    for (const g of [45, 135, 225, 315]) { const a = g * Math.PI / 180; ut.push({ modell: 'lykt', x: rundkjoring.x + Math.cos(a) * 17.7, y: rundkjoring.y + Math.sin(a) * 17.7, h: a + Math.PI }) }
    // Skog og hager
    const elgsti = (x: number, y: number) => Math.abs(x - 120) < 4 && y > 670 && y < 716
    for (let i = 0; i < 5200; i++) {
        const x = -640 + r() * 1290, y = -110 + r() * 940, v = tilVei(x, y)
        const skog = y > 480 && x > -80 || y > 712 || x > 430 || x < -430 || y < 20 && Math.abs(x) > 60 || (x > 30 && x < 370 && y > 240) || (x < -120 && y > 560) || (x > -80 && x < 380 && y > 225 && y < 460)
        const naer = v < 9
        if (v < (skog ? 5.4 : 4.4) || elgsti(x, y) || (!skog && r() > .22) || (skog && v > 95 && r() > .3)) continue
        if (opptatt.some(([a, b, c]) => lengde(a - x, b - y) < c * .95 + 1.2)) continue
        // Fri sikt ved kryssene
        if (kryss.some(k => Math.hypot(k.x - x, k.y - y) < 21) || Math.hypot(400 - x, 440 - y) < 32) continue
        const gran = skog ? r() < .74 : r() < .25
        if (naer && r() < .3) ut.push({ modell: 'busk', x, y, h: r() * 6, skala: .7 + r() * .7, farge: velg([0x6a9440, 0x4f7a35, 0x7d9c48]) })
        else ut.push({ modell: gran ? 'gran' : 'lauvtre', x, y, h: r() * 6, skala: (gran ? 1.0 : .85) + r() * .75, farge: gran ? velg([0x2c5a3a, 0x356642, 0x274f37]) : velg([0x7aa344, 0x5f8f3a, 0x93ab45, 0xb89a3a]) })
        if (skog && r() < .1) ut.push({ modell: 'stein', x: x + 2, y: y + 1, h: r() * 6, skala: .6 + r() * 1.4 })
    }
    if (omraade) {
        const u = omraade.utsnitt, nye: Plass[] = [], borte = (p: Plass) => p.x > u.x0 && p.x < u.x1 && p.y > u.y0 && p.y < u.y1
        omraade.plasser({ hus, legg: (...p) => nye.push(...p), tilVei, r, ledig: (x, y, m = 1.2) => !opptatt.some(([a, b, c]) => lengde(a - x, b - y) < c * .95 + m) })
        ut.push(...nye); ut.splice(0, ut.length, ...ut.filter(borte))
    }
    for (const s of [...skilt, ...ekstra.skilt]) if (s.z === undefined || s.z < 2) ut.push({ modell: 'skiltstolpe', x: s.x + Math.cos(s.h) * .05, y: s.y + Math.sin(s.h) * .05, skala: s.z && s.z < 1.5 ? .5 : 1 })
    ut.push(...gateplanter(gatesteder(torg, ut.filter(p => p.modell === 'lykt' || p.modell === 'busskur'))).filter(p => !omraade || p.x < omraade.utsnitt.x1), ...ekstra.ting)
    return ut
}

const speilende = new Set(['vindu', 'butikk', 'glass'])
const fargbare = new Set(['vegg', 'lauv', 'gran', 'lakk'])

function plasserModeller(scene: THREE.Scene, modeller: Modeller, enkel: boolean, ekstra: Ekstra, fore: ForeId, vind: Vind, terreng: Hoyde, bakke: Hoyde, kart: Kart) {
    const tilVei = tilVeiFor(kart.omraade)
    const sno = fore === 'vinter', mork = fore === 'skumring', hvit = new THREE.Color(.86, .90, .94), lykter: THREE.Matrix4[] = []
    type Bunt = { pos: Float32Array[], nor: Float32Array[], uv: Float32Array[], col: Float32Array[], vai: Float32Array[], bunn: Float32Array[], rute: Float32Array[], idx: number[], n: number }
    const bunter = new Map<string, Bunt>(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4(), T = new THREE.Matrix4()
    const deler = new Map<string, THREE.Mesh[]>()
    for (const [navn, o] of modeller) { o.updateMatrixWorld(true); const m: THREE.Mesh[] = []; o.traverse(x => { if ((x as THREE.Mesh).isMesh) m.push(x as THREE.Mesh) }); deler.set(navn, m) }
    const rute_ = 75, farge = new THREE.Color(), tint = new THREE.Color()
    // På mobil: færre trær langt fra veien
    let nr = 0
    const alle = plasser(ekstra, kart, tilVei)
    for (const p of alle) {
        if (enkel && (p.modell === 'gran' || p.modell === 'lauvtre' || p.modell === 'stein') && ++nr % 3 && tilVei(p.x, p.y) > 30) continue
        const s = p.skala ?? 1
        // Hus står i vater, litt gravd inn på den øvre siden. Alt annet følger helningen på bakken.
        const grunn = tilVei(p.x, p.y) < 2.8 ? terreng : bakke, hus = /^(hus_|gard_|skole|lave|busskur)/.test(p.modell)
        let bunn = grunn(p.x, p.y), gx = 0, gy = 0
        if (hus) { const r = p.modell === 'skole' ? 11 : p.modell === 'busskur' ? 1.5 : 4.5, rundt = [-r, r].flatMap(a => [-r, r].map(b => bakke(p.x + a, p.y + b))); bunn = Math.min(bunn, bunn * .3 + Math.min(...rundt) * .7) }
        else if (p.modell !== 'gran' && p.modell !== 'lauvtre') [gx, gy] = helning(p.x, p.y, grunn)
        p.bunn = bunn
        T.makeRotationY(p.h ?? 0).scale(v.set(s, s, s)).setPosition(p.x, bunn + (p.z ?? (p.modell === 'kum' ? .022 : 0)), -p.y)
        if (mork && p.modell === 'lykt') lykter.push(T.clone())
        const bebodd = mork && /^(hus|gard|lave|skole)/.test(p.modell) && Math.abs(Math.sin(p.x * 12.9 + p.y * 78.2)) > .38
        for (const m of deler.get(p.modell) ?? []) {
            const mat = m.material as THREE.MeshStandardMaterial, type = mork && (mat.name === 'lampe' || mat.name === 'butikk' || bebodd && mat.name === 'vindu') ? mat.name === 'lampe' ? 'lampe' : 'opplyst' : speilende.has(mat.name) ? 'glass' : mat.name === 'vegg' ? 'vegg' : mat.name.startsWith('tak') ? 'tak' : 'matt'
            const nokkel = `${type}|${Math.floor(p.x / rute_)}|${Math.floor(p.y / rute_)}`
            let b = bunter.get(nokkel); if (!b) bunter.set(nokkel, b = { pos: [], nor: [], uv: [], col: [], vai: [], bunn: [], rute: [], idx: [], n: 0 })
            M.multiplyMatrices(T, m.matrixWorld); nm.getNormalMatrix(M)
            const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count
            const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3)
            farge.copy(mat.color); if (p.farge !== undefined && fargbare.has(mat.name)) farge.copy(tint.set(p.farge))
            if (mat.name === 'markise') farge.set(markisefarger[Math.floor(tallFor(p.x, p.y) * markisefarger.length)])
            // Løvtrærne har rim i stedet for blader om vinteren.
            if (sno && mat.name === 'lauv') farge.set(0xa9b3b8)
            if (mat.name === 'mur' && p.modell !== 'stein') farge.multiplyScalar(1.15)
            for (let i = 0; i < n; i++) {
                v.fromBufferAttribute(P, i).applyMatrix4(M); v.y += gx * (v.x - p.x) - gy * (v.z + p.y); v.toArray(pos, i * 3)
                v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); v.toArray(nor, i * 3)
                if (U) { uv[i * 2] = U.getX(i); uv[i * 2 + 1] = U.getY(i) }
                farge.toArray(col, i * 3)
                // Snøen legger seg på alt som vender opp.
                if (sno && nor[i * 3 + 1] > .35 && type !== 'glass') tint.copy(farge).lerp(hvit, Math.min(1, (nor[i * 3 + 1] - .25) * 2.2)).toArray(col, i * 3)
            }
            if (type === 'matt') { const w = new Float32Array(n), svaier = p.modell === 'gran' || p.modell === 'lauvtre'; if (svaier) for (let i = 0; i < n; i++) w[i] = Math.max(0, pos[i * 3 + 1] - bunn - .8) ** 1.4 * .0045; else if (p.modell === 'busk' || p.modell === 'hekk') w.fill(-1); b.vai.push(w) }
            if (type === 'matt' || type === 'vegg') b.bunn.push(new Float32Array(n).fill(bunn))
            if (type === 'glass' || type === 'opplyst') {
                // Samme hustype skal ikke ha de samme gardinene overalt.
                const kart = rutekart(g).slice(), eget = Math.abs(Math.sin(p.x * 3.7 + p.y * 9.1)), butikk = mat.name !== 'vindu'
                for (let i = 2; i < kart.length; i += 3) { const k = (kart[i] + eget) % 1; kart[i] = mat.name === 'glass' ? -.00001 : butikk ? -k - .001 : k }
                b.rute.push(kart)
            }
            const I = g.index!; for (let i = 0; i < I.count; i++) b.idx.push(I.getX(i) + b.n)
            b.pos.push(pos); b.nor.push(nor); b.uv.push(uv); b.col.push(col); b.n += n
        }
    }
    const bord = tekstur(lerret(128, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) { c.fillStyle = `rgba(0,0,0,${.02 + (i * 37 % 5) * .012})`; c.fillRect(0, i * 16, 128, 16); c.fillStyle = 'rgba(0,0,0,.30)'; c.fillRect(0, i * 16, 128, 2) } }))
    const stein = tekstur(lerret(128, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); const r = tilfeldig(9); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = `rgba(0,0,0,${r() * .16})`; c.fillRect(j * 32, i * 32, 32, 32); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(j * 32, i * 32, 2, 32) } for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, i * 32, 128, 4) } }))
    const mat: Record<string, THREE.MeshStandardMaterial> = {
        matt: medDetaljer(svai(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 }), vind), 'matt'),
        vegg: medDetaljer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, map: bord }), 'vegg'),
        tak: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, map: stein }),
        opplyst: medDetaljer(new THREE.MeshStandardMaterial({ color: 0x6b5a3c, emissive: 0xffb765, emissiveIntensity: .85, roughness: .4 }), 'opplyst'),
        lampe: new THREE.MeshStandardMaterial({ emissive: 0xffdfae, emissiveIntensity: 5 }),
        glass: medDetaljer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .3, envMapIntensity: 1.5 }), 'glass'),
    }
    const svaiskygge = svai(new THREE.MeshDepthMaterial(), vind)
    const slaa = (a: Float32Array[], n: number) => { const ut = new Float32Array(n); let i = 0; for (const x of a) { ut.set(x, i); i += x.length } return ut }
    for (const [nokkel, b] of bunter) {
        const type = nokkel.split('|')[0], g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(slaa(b.pos, b.n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(slaa(b.nor, b.n * 3), 3))
        g.setAttribute('color', new THREE.BufferAttribute(slaa(b.col, b.n * 3), 3)); if (type === 'vegg' || type === 'tak') g.setAttribute('uv', new THREE.BufferAttribute(slaa(b.uv, b.n * 2), 2))
        if (b.rute.length) g.setAttribute('rute', new THREE.BufferAttribute(slaa(b.rute, b.n * 3), 3))
        if (b.bunn.length) g.setAttribute('bunn', new THREE.BufferAttribute(slaa(b.bunn, b.n), 1))
        g.setIndex(b.idx)
        const mesh = new THREE.Mesh(g, mat[type]); if (type === 'matt') { g.setAttribute('vai', new THREE.BufferAttribute(slaa(b.vai, b.n), 1)); mesh.customDepthMaterial = svaiskygge }
        mesh.castShadow = type !== 'glass' && type !== 'opplyst' && type !== 'lampe'; mesh.receiveShadow = true
        scene.add(mesh)
    }
    const fot: Record<string, [number, number, number]> = { hus_a: [6.6, 5.6, .55], hus_b: [6, 6, .55], hus_c: [7, 6, .55], gard_a: [9.2, 7.2, .5], gard_b: [7.6, 7.2, .5], skole: [19, 7, .5], lave: [8, 6, .5], gran: [2.1, 2.1, .5], lauvtre: [2.1, 2.1, .38], busk: [1.2, 1.1, .5], hekk: [1.3, .8, .5] }
    bakkeskygger(scene, alle.flatMap(p => { const f = fot[p.modell], s = p.skala ?? 1; return f && !p.z ? [{ x: p.x, y: p.y, h: p.h ?? 0, l: f[0] * s, b: f[1] * s, styrke: f[2] }] : [] }), bakke)
    if (lykter.length) {
        const hoder = lykter.map(m => v.set(1.38, 6.35, 0).applyMatrix4(m).clone())
        scene.add(lysskjaer(hoder.flatMap(h => [h.x, h.y, h.z]), 0xffd9a0, 3.6, .8), lysflekker(hoder.map(h => ({ x: h.x, z: h.z, h: 0, l: 27, b: 27 })), 0xffcf8f, .85, .145, terreng))
    }
    return alle
}

function lagSkilt(scene: THREE.Scene, liste: Skilt[], fore: ForeId, terreng: Hoyde) {
    const former: Record<Skilt['form'], (c: CanvasRenderingContext2D, b: number, h: number) => void> = {
        rund: (c, b, h) => c.ellipse(b / 2, h / 2, b / 2 - 2, h / 2 - 2, 0, 0, 7),
        firkant: (c, b, h) => c.roundRect(2, 2, b - 4, h - 4, b * .04),
        rute: (c, b, h) => { c.moveTo(b / 2, 2); c.lineTo(b - 2, h / 2); c.lineTo(b / 2, h - 2); c.lineTo(2, h / 2); c.closePath() },
        atte: (c, b, h) => { for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; c.lineTo(b / 2 + Math.cos(a) * b * .495, h / 2 + Math.sin(a) * h * .495) } c.closePath() },
        kors: (c, b, h) => { for (const [x, d] of [[0, 1], [b, -1]]) { c.moveTo(x, h * .158); c.lineTo(x + d * b * .061, 0); c.lineTo(x + d * b, h * .842); c.lineTo(x + d * b * .939, h); c.closePath() } },
        trekant: (c, b, h) => { const r = b * .05; c.moveTo(b / 2, 0); c.arcTo(b, h, 0, h, r); c.arcTo(0, h, b / 2, 0, r); c.arcTo(b / 2, 0, b, h, r); c.closePath() },
        'trekant-ned': (c, b, h) => { const r = b * .05; c.moveTo(b / 2, h); c.arcTo(0, 0, b, 0, r); c.arcTo(b, 0, b / 2, h, r); c.arcTo(b / 2, h, 0, 0, r); c.closePath() },
    }
    const grupper = new Map<string, Skilt[]>()
    for (const s of liste) grupper.set(s.bilde, [...(grupper.get(s.bilde) ?? []), s])
    for (const [bilde, liste] of grupper) {
        const img = new Image()
        img.onload = () => {
            const b = 256, h = Math.round(256 * img.height / img.width), s0 = liste[0]
            const tegn = (fyll: (c: CanvasRenderingContext2D) => void) => tekstur(lerret(b, h, c => { c.beginPath(); former[s0.form](c, b, h); c.clip(); fyll(c) }), false)
            const foran = new THREE.MeshStandardMaterial({ map: tegn(c => c.drawImage(img, 0, 0, b, h)), alphaTest: .5, roughness: .55, emissive: 0xffffff, emissiveIntensity: fore === 'skumring' ? .3 : .12 })
            foran.emissiveMap = foran.map
            const bak = new THREE.MeshStandardMaterial({ map: tegn(c => { c.fillStyle = '#8b9196'; c.fillRect(0, 0, b, h) }), alphaTest: .5, roughness: .6, side: THREE.BackSide })
            const g = new THREE.PlaneGeometry(s0.b, s0.b * h / b)
            for (const s of liste) for (const [m, d] of [[foran, 0], [bak, .012]] as const) {
                const mesh = new THREE.Mesh(g, m); mesh.position.set(s.x + Math.cos(s.h) * d, terreng(s.x, s.y) + (s.z ?? 2.45), -s.y - Math.sin(s.h) * d); mesh.rotation.y = s.h - Math.PI / 2; mesh.castShadow = d === 0; scene.add(mesh)
            }
        }
        img.src = bilde
    }
}

function lagTerreng(scene: THREE.Scene, fore: ForeId, bakkehoyde: Hoyde, { midt: [midtX], akrer }: Kart) {
    const vinter = fore === 'vinter'
    // Tett rutenett der veiene går, og noen få store ruter ut mot fjellene
    const ytre = [40, 90, 170, 280, 420, 640], akse = (fra: number, n: number) => { const til = fra + (n - 1) * ruter.steg; return [...ytre.map(d => fra - d).reverse(), ...Array.from({ length: n }, (_, i) => fra + i * ruter.steg), ...ytre.map(d => til + d)] }
    const X = akse(ruter.x0 + midtX, ruter.nx), Y = akse(ruter.y0, ruter.ny), rutepunkt: number[] = [], flis: number[] = [], trekant: number[] = [], biter = new Map<string, number[]>(), g = new THREE.BufferGeometry()
    Y.forEach((y, j) => X.forEach((x, i) => {
        rutepunkt.push(x, bakkehoyde(x, y), -y); flis.push(x / 2600, y / 2600)
        if (i && j) { const d = j * X.length + i, c = d - 1, b = d - X.length, a = b - 1, nokkel = `${Math.floor(x / 400)}|${Math.floor(y / 400)}`; trekant.push(a, b, d, a, d, c); let bit = biter.get(nokkel); if (!bit) biter.set(nokkel, bit = []); bit.push(a, b, d, a, d, c) }
    }))
    g.setAttribute('position', new THREE.Float32BufferAttribute(rutepunkt, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(flis, 2)); g.setIndex(trekant); g.computeVertexNormals()
    const farger: number[] = [], P = g.attributes.position, r = tilfeldig(3), f = new THREE.Color()
    for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = -P.getZ(i), aker = y > 712 && y < 900 && x > -400 && x < 260 && Math.floor(x / 90) % 2 === 0
        const eng = akrer.find(q => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1)
        f.set(vinter ? 0xf4f8fc : eng ? eng.farge : aker ? 0xbfae62 : 0x7f9f55).multiplyScalar(.86 + r() * (vinter ? .08 : .2) + Math.sin(x / 70) * Math.cos(y / 55) * .07); farger.push(f.r, f.g, f.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(farger, 3))
    const t = korn(256, 215, 60, 10, .06); t.repeat.set(420, 420)
    const jord = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 1 }), mat = vinter ? jord : medDetaljer(jord, 'gress')
    // Punktene er felles, men hver bit tegnes for seg, så det bak bilen slipper å bli regnet ut.
    for (const idx of biter.values()) {
        const bit = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv', 'color']) bit.setAttribute(n, g.getAttribute(n))
        bit.setIndex(idx); bit.boundingSphere = new THREE.Sphere().setFromPoints(idx.map(i => new THREE.Vector3().fromBufferAttribute(P, i)))
        const bakke = new THREE.Mesh(bit, mat); bakke.receiveShadow = true; scene.add(bakke)
    }

    // Fjell i tre lag. Jo lenger unna, jo mer tar de fargen til himmelen. Lengst nede ligger disen tettest.
    const st = stemninger[fore], himmel = new THREE.Color(...st.horisont).lerp(new THREE.Color(...st.topp), .38), dis = new THREE.Color(st.dis[0]), lyst = { sol: 1, regn: .5, skumring: .07, vinter: .95 }[fore], ekstra = { sol: 0, regn: .5, skumring: .2, vinter: .3 }[fore]
    const stoy = (a: number, k: number) => Math.sin(a * 3 + k) * .5 + Math.sin(a * 7 + k * 2.3) * .3 + Math.sin(a * 17 + k * 1.7) * .16 + Math.sin(a * 41 + k) * .08
    const pos: number[] = [], col: number[] = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), sola = new THREE.Vector3(-.52, .62, .58).normalize(), berg = new THREE.Color(0x6d7a80), snofarge = new THREE.Color(0xe6eef5)
    for (const [R, dybde, hoy, var_, snogrense, tett, k] of [[1240, 330, 250, 165, 262, .46, 1], [1010, 240, 112, 80, 260, .50, 4.1], [850, 150, 40, 30, 999, .34, 7.7]] as const) {
        const n = 260, ringer = 7, pkt = (i: number, j: number, ut: THREE.Vector3) => {
            const a = (i % n) / n * Math.PI * 2, u = j / ringer, r = R + u * dybde
            return ut.set(Math.cos(a) * r, Math.max(-3, u ** 1.15 * Math.max(8, hoy + var_ * stoy(a, k)) + hoy * .07 * stoy(a * 3, j * .8 + k) * Math.sin(u * Math.PI)) - 3, Math.sin(a) * r - 330)
        }
        for (let j = 0; j < ringer; j++) for (let i = 0; i < n; i++) for (const [q, w, e] of [[[i, j], [i, j + 1], [i + 1, j]], [[i + 1, j], [i, j + 1], [i + 1, j + 1]]]) {
            pkt(q[0], q[1], A); pkt(w[0], w[1], B); pkt(e[0], e[1], C); N.crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize(); if (N.y < 0) N.negate()
            const sol_ = Math.max(0, N.dot(sola))
            for (const p of [A, B, C]) {
                // Skog nederst, så fjell, og snø på toppene med en myk og ujevn grense
                const v = Math.atan2(p.z + 330, p.x), sno = THREE.MathUtils.smoothstep(p.y, (vinter ? 30 : snogrense) - 26 + 26 * stoy(v * 1.7, 2), (vinter ? 30 : snogrense) + 26 + 26 * stoy(v * 1.7, 2)), fj = THREE.MathUtils.smoothstep(p.y, 60, 130)
                f.set(vinter ? 0x7f9092 : 0x3a5c44).lerp(berg, fj).lerp(snofarge, sno).multiplyScalar(lyst); f.r *= .34 + .82 * sol_; f.g *= .40 + .76 * sol_; f.b *= .50 + .66 * sol_   // skyggesiden er blålig
                const lav = Math.max(0, 1 - p.y / (hoy * .55)), t = Math.min(1, tett + ekstra + lav * .3), c = f.clone().lerp(himmel.clone().lerp(dis, lav), t)
                pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b)
            }
        }
    }
    const fjell = new THREE.BufferGeometry(); fjell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fjell.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    const ring = new THREE.Mesh(fjell, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); ring.position.x = midtX; scene.add(ring)
}

// Gress langs veiene, utenfor fortau, innkjørsler, hus og parkeringsplasser
function lagGress(scene: THREE.Scene, alle: Plass[], ekstra: Ekstra, enkel: boolean, bakke: Hoyde, { veier, kryss, lommer, innkjorsler, omraade }: Kart) {
    const tilVei = tilVeiFor(omraade), u = omraade?.utsnitt
    const steder: [number, number][] = [], steg = enkel ? 1.1 : .6, hus = alle.filter(p => /^(hus|gard|skole|lave)/.test(p.modell)), flater = [...ekstra.flater ?? [], ...ekstra.fortau ?? []]
    // Husene sortert i ruter på 15 meter, så hvert strå bare sjekkes mot dem i nærheten
    const ved = new Map<number, Plass[]>(), rute = (x: number, y: number) => Math.floor(x / 15) * 1000 + Math.floor(y / 15)
    for (const p of hus) for (const dx of [-15, 0, 15]) for (const dy of [-15, 0, 15]) { const k = rute(p.x + dx, p.y + dy); ved.set(k, [...ved.get(k) ?? [], p]) }
    for (const v of veier) { const x = langsX(v), fra = x ? v.a[0] : v.a[1], til = x ? v.b[0] : v.b[1]
        if (v.slag) continue
        if (v.bue) { const b = veibane(v); for (const side of [1, -1]) for (let l = 0; l < b.lengde; l += steg) for (let d = 0; d < 6; d += .6 + d * .25) { const q = b.ved(l, side * (v.halv + (v.fortau ? 2.6 : 1.1) + d)); steder.push([q.x, q.y]) } continue }
        for (const side of [1, -1]) { const inn = v.halv + (v.fortau === true || v.fortau === side ? 2.6 : 1.3)
            for (let l = fra; l < til; l += steg) for (let d = 0; d < 6; d += .6 + d * .25) steder.push(x ? [l, v.a[1] + side * (inn + d)] : [v.a[0] + side * (inn + d), l]) } }
    const medFortau = veier.filter(v => v.fortau && !v.bue), buefortau = veier.filter(v => v.fortau && v.bue)
    if (u) steder.splice(0, steder.length, ...steder.filter(([x, y]) => x > u.x0 && x < u.x1 && y > u.y0 && y < u.y1))
    // De runde hjørnene i kryssene. Fortauet følger buen, så der vokser det bare gress innenfor den.
    const hjorner = kryss.flatMap(k => ([[1, 1, k.o, k.n], [-1, 1, k.v, k.n], [-1, -1, k.v, k.s], [1, -1, k.o, k.s]] as const).flatMap(([sx, sy, ax, ay]) => ax && ay ? [{ sx, sy, x: k.x + sx * (ay + hjorne), y: k.y + sy * (ax + hjorne) }] : []))
    const paHjorne = (x: number, y: number) => hjorner.some(q => { const dx = (q.x - x) * q.sx, dy = (q.y - y) * q.sy; return dx > 0 && dy > 0 && dx < hjorne + .5 && dy < hjorne + .5 && lengde(dx, dy) > hjorne - fortauB - .3 })
    gresstuster(scene, steder, (x, y) => tilVei(x, y) > (medFortau.some(v => langsX(v) ? Math.abs(y - v.a[1]) < v.halv + 2.4 && x > v.a[0] - 3 && x < v.b[0] + 3 : Math.abs(x - v.a[0]) < v.halv + 2.4 && y > v.a[1] - 3 && y < v.b[1] + 3) || buefortau.some(v => naermestStykke(v, x, y)[0] < (v.halv + 2.5) ** 2) || Math.hypot(x - rundkjoring.x, y - rundkjoring.y) < 34 ? 2.4 : 1.1)
        && !paHjorne(x, y)
        && !torg.some(q => x > q.x0 - .2 && x < q.x1 + .2 && y > q.y0 - .2 && y < q.y1 + .2)
        && !lommer.some(q => x > q.x0 - 2.5 && x < q.x1 + 2.5 && y > q.y0 - 2.5 && y < q.y1 + 2.5)
        && !innkjorsler.some(q => { const v = veier.find(w => w.id === q.vei)!; return Math.sign(x - v.a[0]) === q.side && Math.abs(x - v.a[0]) < v.halv + q.dybde + .3 && y > q.fra - .3 && y < q.til + .3 })
        && !flater.some(q => x > q.x0 - .3 && x < q.x1 + .3 && y > q.y0 - .3 && y < q.y1 + .3)
        && !ved.get(rute(x, y))?.some(p => lengde(p.x - x, p.y - y) < 7.2), bakke)
}

export function lagLandskap(scene: THREE.Scene, modeller: Modeller, enkel: boolean, ekstra: Ekstra = { skilt: [], ting: [] }, fore: ForeId = 'sol', vind = lagVind(fore), terreng: Hoyde = hoyde) {
    const kart = kartFor(ekstra.omraade), bakke = lagBakke(terreng, kart.midt[0]), u = ekstra.omraade?.utsnitt
    lagTerreng(scene, fore, bakke, kart); lagVeier(scene, ekstra, fore, terreng, kart); const alle = plasserModeller(scene, modeller, enkel, ekstra, fore, vind, terreng, bakke, kart); lagGate(scene, gatesteder(torg, alle.filter(p => p.modell === 'lykt' || p.modell === 'busskur')).filter(q => !u || q.x < u.x1), terreng); butikkskilt(scene, alle.filter(p => p.modell.startsWith('gard')), fore === 'skumring'); lagSkilt(scene, [...kart.skilt, ...ekstra.skilt], fore, terreng)
    if (fore !== 'vinter') lagGress(scene, alle, ekstra, enkel, bakke, kart)
    return { alle, bakke }
}
