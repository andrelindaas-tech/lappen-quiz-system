// Repetisjon: et feilsvar som er rettet, kommer igjen én gang etter noen dager. Eleven får ingen datoer eller krav.
// Feilsvarene ligger i wrongAnswersStore. Her ligger de som er rettet, men som skal spørres om igjen.
import { addWrongAnswer, getWrongAnswers, moveWrongAnswerLast, removeWrongAnswer } from './wrongAnswersStore'

const KEY = 'tt_repetisjon'
/** Minste antall dager før et rettet feilsvar kan komme igjen. Flere tall gir flere runder. */
export const DAGER = [3]
export const OKT = { navn: 'Øvingsøkt', antall: 10, repetisjon: 5, tema: 3 }

export interface Repetisjon {
    /** id → antall riktige på rad, og dagen spørsmålet er klart (ÅÅÅÅ-MM-DD) */
    koe: Record<string, { trinn: number; klar: string }>
    laert: number[]
}

export const dag = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const omDager = (naa: Date, dager: number) => dag(new Date(naa.getFullYear(), naa.getMonth(), naa.getDate() + dager, 12))

/** Hva skjer med spørsmålet etter et svar? «feil»: ligger i feilsvarene fra før. */
export function etterSvar(r: Repetisjon, id: number, riktig: boolean, feil: boolean, naa: Date): Repetisjon {
    const { [id]: plass, ...resten } = r.koe
    if (!riktig) return { koe: resten, laert: r.laert.filter(l => l !== id) }
    if (feil) return { ...r, koe: { ...resten, [id]: { trinn: 1, klar: omDager(naa, DAGER[0]) } } }
    // Riktig før tiden teller ikke. Poenget er å huske det etter noen dager.
    if (!plass || plass.klar > dag(naa)) return r
    if (plass.trinn >= DAGER.length) return { koe: resten, laert: [...new Set([...r.laert, id])] }
    return { ...r, koe: { ...resten, [id]: { trinn: plass.trinn + 1, klar: omDager(naa, DAGER[plass.trinn]) } } }
}

/** Spørsmålene som er klare nå: de som har ventet lengst først, så feilsvarene. */
export function klareNaa(r: Repetisjon, feilsvar: number[], naa: Date): number[] {
    const iDag = dag(naa)
    const klare = Object.entries(r.koe).filter(([, p]) => p.klar <= iDag).sort((a, b) => a[1].klar.localeCompare(b[1].klar))
    return [...new Set([...klare.map(([id]) => Number(id)), ...feilsvar])]
}

/** Setter sammen økten: repetisjon, svakeste tema og resten. Ingen spørsmål kommer to ganger. */
export function velgOkt<T extends { id: number }>(repetisjon: T[], tema: T[], andre: T[]): T[] {
    const valgt = new Map<number, T>()
    const ta = (fra: T[], maks: number) => {
        let n = 0
        for (const q of fra) {
            if (n >= maks || valgt.size >= OKT.antall) return
            if (!valgt.has(q.id)) { valgt.set(q.id, q); n++ }
        }
    }
    ta(repetisjon, OKT.repetisjon)
    ta(tema, OKT.tema)
    ta(andre, OKT.antall)
    ta([...repetisjon, ...tema], OKT.antall)
    return [...valgt.values()]
}

// --- Lagring på enheten ---

export function getRepetisjon(): Repetisjon {
    try {
        const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
        const koe = Object.fromEntries(Object.entries(v?.koe ?? {}).filter(([, p]) =>
            typeof (p as { klar?: unknown })?.klar === 'string' && typeof (p as { trinn?: unknown })?.trinn === 'number')) as Repetisjon['koe']
        return { koe, laert: Array.isArray(v?.laert) ? v.laert : [] }
    } catch {
        return { koe: {}, laert: [] }
    }
}

function lagre(r: Repetisjon) {
    try { localStorage.setItem(KEY, JSON.stringify(r)) } catch { /* privat modus */ }
}

/** Kalles for hvert svar, i alle prøver. */
export function registrerSvar(id: number, riktig: boolean, naa = new Date()) {
    const feil = getWrongAnswers().includes(id)
    lagre(etterSvar(getRepetisjon(), id, riktig, feil, naa))
    if (!riktig) { if (feil) moveWrongAnswerLast(id); else addWrongAnswer(id) }
    else if (feil) removeWrongAnswer(id)
}

export const getKlare = (naa = new Date()) => klareNaa(getRepetisjon(), getWrongAnswers(), naa)

const IKKE_FUNNET = 'tt_ikke_funnet'
/**
 * Databasen ga ikke ut spørsmålet: det er slått av, eller svaret ble aldri registrert hos oss.
 * Det legges bakerst, og glemmes først etter tre forsøk, i tilfelle det bare var en feil på nettet.
 */
export function ikkeFunnet(id: number, naa = new Date()) {
    let antall: Record<string, number> = {}
    try { antall = JSON.parse(localStorage.getItem(IKKE_FUNNET) ?? '{}') ?? {} } catch { /* begynn på nytt */ }
    const n = (antall[id] ?? 0) + 1
    const r = getRepetisjon()
    if (n >= 3) {
        delete antall[id]; delete r.koe[id]
        removeWrongAnswer(id)
    } else {
        antall[id] = n
        if (r.koe[id]) r.koe[id].klar = omDager(naa, DAGER[0])
        if (getWrongAnswers().includes(id)) moveWrongAnswerLast(id)
    }
    lagre(r)
    try { localStorage.setItem(IKKE_FUNNET, JSON.stringify(antall)) } catch { /* privat modus */ }
}

/** «Nullstill» på forsiden: det som er lært, beholdes. */
export function tomRepetisjon() {
    lagre({ ...getRepetisjon(), koe: {} })
}
