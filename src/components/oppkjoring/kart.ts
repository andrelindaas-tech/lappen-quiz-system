import { Bane, type Punkt } from './bane'
import { gangfelt, innkjorsler, kryss, lommer, skilt, veier, type Kryss, type Lomme, type Skilt, type Vei } from './loype'
import type { Plass, Rektangel } from './landskap'

// Byen er felles for alle turene. En tur kan legge til et område, for eksempel veiene vest for byen.
// Da lastes området bare på turene som bruker det, og de andre turene er som før.
export type Knute = [number, number, number]     // sted langs veien, høyde i meter, stigning
export type Linje = [x: number, y: number, h: number, bredde: number]
export type Moteplass = { vei: string, fra: number, til: number, side: 1 | -1, bredde: number }   // side 1 er høyre når du følger veien
export type Plasserer = { hus: (modell: string, x: number, y: number, h: number, radius: number, farger?: number[]) => void, legg: (...p: Plass[]) => void, ledig: (x: number, y: number, r?: number) => boolean, tilVei: (x: number, y: number) => number, r: () => number }
export type Omraade = {
    veier: Vei[]                                  // en vei med samme id som i byen erstatter den
    profil: Record<string, Knute[]>
    kryss: Kryss[], lommer: Lomme[], innkjorsler: typeof innkjorsler, skilt: Skilt[], moteplasser: Moteplass[]
    viker: Linje[], stopp: Linje[]                // vikelinjer og stopplinjer. h er kjøreretningen som skal vike
    aaser: { x: number, y: number, rx: number, ry: number, h: number }[]
    akrer: (Rektangel & { farge: number })[]
    midt: Punkt                                   // midten av landskapet, som fjellene står rundt
    utsnitt: Rektangel                            // hus og trær utenfor er for langt unna til å synes, og lastes ikke
    plasser: (p: Plasserer) => void
}
export type Kart = Pick<Omraade, 'veier' | 'profil' | 'kryss' | 'lommer' | 'innkjorsler' | 'skilt' | 'moteplasser' | 'viker' | 'stopp' | 'aaser' | 'akrer' | 'midt'> & { gangfelt: typeof gangfelt, omraade?: Omraade }

export const byen: Kart = { veier, kryss, lommer, skilt, gangfelt, innkjorsler, profil: {}, moteplasser: [], viker: [], stopp: [], aaser: [], akrer: [], midt: [0, 330] }
const laget = new WeakMap<Omraade, Kart>()
export function kartFor(o?: Omraade): Kart {
    if (!o) return byen
    let k = laget.get(o)
    if (!k) {
        const inne = (p: { x: number, y: number }) => p.x > o.utsnitt.x0 && p.x < o.utsnitt.x1 && p.y > o.utsnitt.y0 && p.y < o.utsnitt.y1
        laget.set(o, k = { ...byen, ...o, omraade: o, veier: [...veier.map(v => o.veier.find(w => w.id === v.id) ?? v), ...o.veier.filter(w => !veier.some(v => v.id === w.id))], kryss: [...kryss, ...o.kryss], lommer: [...lommer, ...o.lommer], innkjorsler: [...innkjorsler, ...o.innkjorsler], skilt: [...skilt.filter(inne), ...o.skilt] })
    }
    return k
}

// Midtlinja i en vei som svinger
const baner = new WeakMap<Vei, Bane>()
export function veibane(v: Vei) {
    let b = baner.get(v)
    if (!b) baner.set(v, b = new Bane(v.bue!, 3))
    return b
}
// Den samme linja i korte, rette stykker. Brukes til avstand og høyde, som regnes ut svært mange ganger.
export type Stykke = { x: number, y: number, dx: number, dy: number, l2: number, fra: number, lengde: number }
const delt = new WeakMap<Vei, Stykke[]>()
export function stykker(v: Vei): Stykke[] {
    let ut = delt.get(v)
    if (!ut) {
        const b = veibane(v), n = Math.ceil(b.lengde / 5), p = Array.from({ length: n + 1 }, (_, i) => b.ved(b.lengde * i / n))
        delt.set(v, ut = p.slice(1).map((q, i) => { const dx = q.x - p[i].x, dy = q.y - p[i].y; return { x: p[i].x, y: p[i].y, dx, dy, l2: dx * dx + dy * dy, fra: b.lengde * i / n, lengde: b.lengde / n } }))
    }
    return ut
}
// Kvadratet av avstanden til midtlinja, og hvor langs veien det nærmeste stedet er
export function naermestStykke(v: Vei, x: number, y: number): [number, number] {
    let minst = Infinity, sted = 0
    for (const s of stykker(v)) {
        const u = x - s.x, w = y - s.y, t = Math.max(0, Math.min(1, (u * s.dx + w * s.dy) / s.l2)), a = u - s.dx * t, b = w - s.dy * t, d = a * a + b * b
        if (d < minst) { minst = d; sted = s.fra + t * s.lengde }
    }
    return [minst, sted]
}
