// Kjørelinjer i et kart der x peker mot øst og y mot nord (meter).
export type Punkt = [number, number]
export type Stilling = { x: number, y: number, h: number }

const STEG = 0.5
// Buer deles i så korte stykker at de ikke merkes. Lange stykker gir en kantete sving.
const BUESTEG = .4

export class Bane {
    readonly x: number[] = []
    readonly y: number[] = []
    private readonly h: number[] = [] // retning i hvert punkt, uten sprang ved ±180°
    readonly lengde: number

    constructor(punkter: Punkt[], glatting = 3) {
        // Jevn avstand mellom punktene, deretter glatting så rattutslaget ikke hopper i overgangene.
        // Mer glatting gir lengre overganger, slik en rolig fører dreier rattet.
        let rest = 0
        for (let i = 1; i < punkter.length; i++) {
            const [ax, ay] = punkter[i - 1], [bx, by] = punkter[i]
            const d = Math.hypot(bx - ax, by - ay)
            let t = rest
            for (; t < d; t += STEG) {
                this.x.push(ax + (bx - ax) * t / d)
                this.y.push(ay + (by - ay) * t / d)
            }
            rest = t - d
        }
        for (let runde = 0; runde < glatting; runde++) {
            for (const akse of [this.x, this.y]) {
                const kopi = akse.slice()
                for (let i = 2; i < akse.length - 2; i++) akse[i] = (kopi[i - 2] + kopi[i - 1] + kopi[i] + kopi[i + 1] + kopi[i + 2]) / 5
            }
        }
        this.lengde = (this.x.length - 1) * STEG
        for (let i = 0; i < this.x.length; i++) {
            const j = Math.max(0, i - 1), k = Math.min(this.x.length - 1, i + 1), h = Math.atan2(this.y[k] - this.y[j], this.x[k] - this.x[j]), forrige = i ? this.h[i - 1] : h
            this.h.push(forrige + Math.atan2(Math.sin(h - forrige), Math.cos(h - forrige)))
        }
    }

    ved(s: number, avvik = 0): Stilling {
        const n = this.x.length - 1, f = Math.max(0, Math.min(n, s / STEG))
        // Myk kurve gjennom tre punkter. Da endrer også svingehastigheten seg jevnt. Med rette
        // stykker mellom punktene får bilen et lite rykk for hver halvmeter i svingene.
        const i = Math.max(1, Math.min(n - 1, Math.round(f))), t = f - i, a = (.5 - t) ** 2 / 2, b = .75 - t * t, c = (.5 + t) ** 2 / 2
        const myk = (l: number[]) => l[i - 1] * a + l[i] * b + l[i + 1] * c
        const vinkel = myk(this.h), h = Math.atan2(Math.sin(vinkel), Math.cos(vinkel))
        return { x: myk(this.x) + Math.sin(h) * avvik, y: myk(this.y) - Math.cos(h) * avvik, h }
    }

    // Nærmeste sted på linja. Positivt avvik er til høyre for kjøreretningen.
    naermest(x: number, y: number, rundt?: number, vindu = 15) {
        let fra = 0, til = this.x.length - 1
        if (rundt !== undefined) {
            fra = Math.max(0, Math.floor((rundt - vindu) / STEG))
            til = Math.min(til, Math.ceil((rundt + vindu) / STEG))
        }
        let best = fra, minst = Infinity
        for (let i = fra; i <= til; i++) {
            const d = (this.x[i] - x) ** 2 + (this.y[i] - y) ** 2
            if (d < minst) { minst = d; best = i }
        }
        const p = this.ved(best * STEG)
        const dx = x - p.x, dy = y - p.y
        return { s: best * STEG + dx * Math.cos(p.h) + dy * Math.sin(p.h), avvik: dx * Math.sin(p.h) - dy * Math.cos(p.h) }
    }

    // Høyeste fart trafikken holder her, med rolig nedbremsing før svingene. Regnes ut én gang per bane.
    private fart?: number[]
    maksFart(s: number) {
        if (!this.fart) {
            const f = this.x.map((_, i) => Math.sqrt(5.6 / Math.max(.002, Math.abs(this.krumning(i * STEG)))))
            for (let i = f.length - 2; i >= 0; i--) f[i] = Math.min(f[i], Math.sqrt(f[i + 1] ** 2 + 2 * 2.2 * STEG))
            this.fart = f
        }
        return this.fart[Math.max(0, Math.min(this.fart.length - 1, Math.round(s / STEG)))]
    }

    krumning(s: number) {
        const a = this.ved(s - 1.5).h, b = this.ved(s + 1.5).h
        return Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 3
    }
}

// Rette strekninger med avrundede hjørner. Tredje tall er radien i hjørnet.
export function avrundet(hjorner: [number, number, number?][]): Punkt[] {
    const ut: Punkt[] = []
    hjorner.forEach(([x, y, r], i) => {
        const a = hjorner[i - 1], b = hjorner[i + 1]
        if (!r || !a || !b) { ut.push([x, y]); return }
        const inn = Math.atan2(y - a[1], x - a[0]), utr = Math.atan2(b[1] - y, b[0] - x)
        const sving = Math.atan2(Math.sin(utr - inn), Math.cos(utr - inn))
        const t = r * Math.tan(Math.abs(sving) / 2), side = Math.sign(sving)
        const sx = x - Math.cos(inn) * t, sy = y - Math.sin(inn) * t
        const cx = sx - Math.sin(inn) * r * side, cy = sy + Math.cos(inn) * r * side
        const n = Math.max(12, Math.ceil(r * Math.abs(sving) / BUESTEG))
        for (let k = 0; k <= n; k++) {
            const h = inn + sving * k / n
            ut.push([cx + Math.sin(h) * r * side, cy - Math.cos(h) * r * side])
        }
    })
    return ut
}

export function bue(cx: number, cy: number, r: number, fraGrader: number, tilGrader: number): Punkt[] {
    const n = Math.max(4, Math.ceil(r * Math.abs(tilGrader - fraGrader) * Math.PI / 180 / BUESTEG))
    return Array.from({ length: n + 1 }, (_, i) => {
        const a = (fraGrader + (tilGrader - fraGrader) * i / n) * Math.PI / 180
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
    })
}
