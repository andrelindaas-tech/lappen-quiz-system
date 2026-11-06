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
}

export const tomFremgang = (): StopplengdeFremgang => ({ nivaer: {} })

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

/** Nivå 1 er alltid åpent. De andre åpnes når nivået før er bestått. */
export const erApen = (f: StopplengdeFremgang, nr: number): boolean => nr <= 1 || erBestatt(resultat(f, nr - 1))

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
        return { nivaer }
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
