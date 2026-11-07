// Fremdrift i stopplengdespillet. Rene funksjoner; lagres bare i nettleseren.

export const STOPPLENGDE_KEY = 'tt-stopplengde-v1'
/** Neste nivå åpnes når minst denne andelen er riktig. */
export const BESTATT_ANDEL = 0.8

export interface NivaResultat {
    riktig: number
    totalt: number
}

export interface StopplengdeFremgang {
    /** Beste resultat per nivå, nøkkel er nivånummeret. */
    nivaer: Record<string, NivaResultat>
    /** De siste målte reaksjonstidene i sekunder fra nivå 6, nyeste sist. */
    reaksjonstider?: number[]
}

export const tomFremgang = (): StopplengdeFremgang => ({ nivaer: {} })

export const MAKS_LAGREDE_TIDER = 20

export function leggTilReaksjonstid(f: StopplengdeFremgang, sekunder: number): StopplengdeFremgang {
    const tider = [...(f.reaksjonstider ?? []), Math.round(sekunder * 100) / 100].slice(-MAKS_LAGREDE_TIDER)
    return { ...f, reaksjonstider: tider }
}

/** Midtverdien er mer robust enn gjennomsnittet når ett forsøk var uoppmerksomt. */
export function median(tall: number[]): number | null {
    if (tall.length === 0) return null
    const s = [...tall].sort((a, b) => a - b)
    const m = Math.floor(s.length / 2)
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

const andel = ({ riktig, totalt }: NivaResultat) => (totalt > 0 ? riktig / totalt : 0)

export const erBestatt = (r: NivaResultat | undefined): boolean => !!r && andel(r) >= BESTATT_ANDEL - 1e-9

/** 3 stjerner for alt riktig, 2 for bestått (80 %), 1 for minst halvparten. */
export function stjerner(r: NivaResultat | undefined): 0 | 1 | 2 | 3 {
    if (!r || r.totalt === 0) return 0
    if (r.riktig >= r.totalt) return 3
    if (erBestatt(r)) return 2
    if (andel(r) >= 0.5) return 1
    return 0
}

export const resultat = (f: StopplengdeFremgang, nr: number): NivaResultat | undefined => f.nivaer[String(nr)]

/** Nivå 1 og nivåer merket «alltid åpen» er åpne fra start. De andre åpnes når nivået før er bestått. */
export const erApen = (f: StopplengdeFremgang, nr: number, alltidApen = false): boolean =>
    nr <= 1 || alltidApen || erBestatt(resultat(f, nr - 1))

/** Lagrer resultatet hvis det er bedre enn det beste fra før. */
export function registrer(f: StopplengdeFremgang, nr: number, r: NivaResultat): StopplengdeFremgang {
    const gammel = resultat(f, nr)
    if (gammel && andel(gammel) >= andel(r)) return f
    return { ...f, nivaer: { ...f.nivaer, [String(nr)]: { riktig: r.riktig, totalt: r.totalt } } }
}

/** Godtar komma og punktum. Svaret er riktig hvis det ligger innenfor marginen. */
export function lesTall(tekst: string): number | null {
    const renset = tekst.trim().replace(/\s/g, '').replace(',', '.').replace(/m$/i, '')
    if (!/^\d+(\.\d+)?$/.test(renset)) return null
    return Number(renset)
}

export const erRiktigTall = (svar: number | null, fasit: number, margin: number): boolean =>
    svar !== null && Math.abs(svar - fasit) <= margin + 1e-9

type Lager = Pick<Storage, 'getItem' | 'setItem'>

const lager = (): Lager | null => {
    try {
        return typeof window === 'undefined' ? null : window.localStorage
    } catch {
        return null
    }
}

export function lesFremgang(storage: Lager | null = lager()): StopplengdeFremgang {
    try {
        const raw = storage?.getItem(STOPPLENGDE_KEY)
        if (!raw) return tomFremgang()
        const data = JSON.parse(raw)
        const nivaer: Record<string, NivaResultat> = {}
        if (data?.nivaer && typeof data.nivaer === 'object') {
            for (const [nr, r] of Object.entries(data.nivaer as Record<string, NivaResultat>)) {
                if (Number.isInteger(r?.riktig) && Number.isInteger(r?.totalt) && r.totalt > 0 && r.riktig >= 0 && r.riktig <= r.totalt) {
                    nivaer[nr] = { riktig: r.riktig, totalt: r.totalt }
                }
            }
        }
        const tider = Array.isArray(data?.reaksjonstider)
            ? data.reaksjonstider.filter((x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= 10).slice(-MAKS_LAGREDE_TIDER)
            : []
        return tider.length ? { nivaer, reaksjonstider: tider } : { nivaer }
    } catch {
        return tomFremgang()
    }
}

export function lagreFremgang(f: StopplengdeFremgang, storage: Lager | null = lager()): void {
    try {
        storage?.setItem(STOPPLENGDE_KEY, JSON.stringify(f))
    } catch {
        // Blokkert eller full lagring: spillet virker, men husker ikke fremdriften.
    }
}
