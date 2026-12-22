// Felles toppliste for læringsspillene. Snakker med funksjonene i supabase/migrations/toppliste.sql.
// Alt feiler stille: uten nett eller database kan spillene spilles som før, bare uten toppliste.
import { supabase } from './supabase'

export type TopplisteSpill = 'brems' | 'lynrunde'
export type TopplistePeriode = 'uke' | 'alle'

export interface TopplisteRad {
    plass: number
    kallenavn: string
    resultat: number
    erMeg: boolean
}

export type SendSvar = 'ok' | 'ugyldig_navn' | 'ugyldig_resultat' | 'for_mange' | 'feil'

const ENHET_KEY = 'teori-test.toppliste.enhet.v1'

/** Tilfeldig id for denne nettleseren. Bare en hash av den lagres i databasen. */
export function enhetsId(): string {
    try {
        const lagret = window.localStorage.getItem(ENHET_KEY)
        if (lagret && /^[0-9a-f-]{16,64}$/i.test(lagret)) return lagret
        const ny = typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
        window.localStorage.setItem(ENHET_KEY, ny)
        return ny
    } catch {
        // Uten lagring får hver økt en ny id. Det gjør bare at grensen per enhet blir svakere.
        return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
    }
}

/** Samme regel som i databasen, så spilleren får beskjed før innsending. */
export const KALLENAVN_MONSTER = /^[A-Za-zÆØÅæøåÄÖÜäöüÉé0-9 _-]{2,16}$/

export function ryddKallenavn(navn: string): string {
    return navn.trim().replace(/\s+/g, ' ')
}

// Supabase-typene kjenner ikke de nye funksjonene før typene genereres på nytt.
type Rpc = (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>
const rpc: Rpc = (fn, args) => (supabase.rpc as unknown as Rpc)(fn, args)

export async function sendResultat(spill: TopplisteSpill, kallenavn: string, resultat: number): Promise<SendSvar> {
    try {
        const { data, error } = await rpc('send_spill_resultat', {
            p_spill: spill,
            p_kallenavn: ryddKallenavn(kallenavn),
            p_resultat: resultat,
            p_enhet: enhetsId(),
        })
        if (error) return 'feil'
        return (['ok', 'ugyldig_navn', 'ugyldig_resultat', 'for_mange'] as const).includes(data as SendSvar & 'ok')
            ? data as SendSvar
            : 'feil'
    } catch {
        return 'feil'
    }
}

export async function hentToppliste(spill: TopplisteSpill, periode: TopplistePeriode): Promise<TopplisteRad[] | null> {
    try {
        const { data, error } = await rpc('hent_toppliste', { p_spill: spill, p_periode: periode, p_enhet: enhetsId() })
        if (error || !Array.isArray(data)) return null
        return data.map((r: { plass: number; kallenavn: string; resultat: number | string; er_meg: boolean }) => ({
            plass: Number(r.plass),
            kallenavn: String(r.kallenavn),
            resultat: Number(r.resultat),
            erMeg: Boolean(r.er_meg),
        }))
    } catch {
        return null
    }
}
