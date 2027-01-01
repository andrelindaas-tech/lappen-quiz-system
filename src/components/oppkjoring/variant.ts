import type { ForeId } from './fore'
import type { Tur } from './simulering'

// Hvert sted på en tur har flere mulige utfall. Det første er standard, og «tomt» betyr at ingenting skjer.
// Tallet er hvor mye ros en trygg fører får der.
// bak = en bil som følger etter deg. Den er der i tillegg til det som skjer på stedene.
export type Steder = Record<string, { navn: string, utfall: Record<string, [string, number]>, bak?: true }>
export type Utfall = Record<string, string>
export type Variant = { utfall: Utfall, fro: number, fore?: ForeId }   // fro styrer biltyper, farger og luker. 0 = standard

export const standard = (steder: Steder): Utfall => Object.fromEntries(Object.entries(steder).map(([id, s]) => [id, Object.keys(s.utfall)[0]]))
export const antallBra = (tur: Tur, utfall: Utfall) => tur.antallBra + Object.entries(tur.steder).reduce((sum, [id, s]) => sum + (s.utfall[utfall[id]] ?? Object.values(s.utfall)[0])[1] - Object.values(s.utfall)[0][1], 0)

// Tilfeldige tall fra et frø, så samme variant kan kjøres helt likt igjen.
export function tall(fro: number) {
    let a = fro >>> 0
    return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}

// Utfall der du ikke må reagere på noen: ingen kommer, lyset er grønt, eller bussen blir stående.
const rolige = new Set(['tomt', 'gront', 'star'])
export const erRolig = (utfall: string) => rolige.has(utfall)

// Trekker en ny variant. Noen steder er rolige, men aldri to på rad og aldri så mange at turen blir stille.
// Stedene står i den rekkefølgen du kommer til dem. Minst en tredel av dem er annerledes enn sist.
export function trekkVariant(steder: Steder, forrige?: Utfall, r: () => number = Math.random): Variant {
    const id = Object.keys(steder), endret = Math.ceil(id.length / 3)
    let utfall: Utfall = {}
    for (let i = 0; i < 500; i++) {
        utfall = Object.fromEntries(id.map(s => { const u = Object.keys(steder[s].utfall); return [s, u[Math.floor(r() * u.length)]] }))
        const ro = id.filter(s => !steder[s].bak).map(s => erRolig(utfall[s])), antall = ro.filter(Boolean).length
        if (antall >= 2 && antall <= ro.length * .4 && !ro.some((x, j) => x && ro[j + 1]) && (!forrige || id.filter(s => utfall[s] !== forrige[s]).length >= endret)) break
    }
    return { utfall, fro: 1 + Math.floor(r() * 1e9) }
}
