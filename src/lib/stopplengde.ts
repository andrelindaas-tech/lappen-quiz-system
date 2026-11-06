// Felles regnemåte for reaksjonslengde, bremselengde og stopplengde.
// Tommelfingerreglene er de samme som i artikkelen om bremselengde (/laeringsressurser/bremselengde/).
// Teoriprøven bruker tommelfingerreglene. Den nøyaktige reaksjonslengden (fart / 3,6 × sekunder)
// brukes når oppgaven oppgir en reaksjonstid.

/** Tommelfingerregel for reaksjonslengde: (fart / 10) × 3 meter. Tilsvarer omtrent 1 sekund. */
export const reaksjonslengdeTommel = (fartKmt: number): number => (fartKmt / 10) * 3

/** Nøyaktig reaksjonslengde: fart i m/s ganger reaksjonstid i sekunder. */
export const reaksjonslengdeNoyaktig = (fartKmt: number, reaksjonstidS = 1): number => (fartKmt / 3.6) * reaksjonstidS

/** Tommelfingerregel for bremselengde på tørr vei: (fart / 10)² / 2 meter. */
export const bremselengdeTorr = (fartKmt: number): number => (fartKmt / 10) ** 2 / 2

/**
 * Bremselengde med en førefaktor (1 = tørr asfalt). Faktoren gjelder bare bremsingen,
 * ikke reaksjonslengden. Artikkelen sier at faktoren skal hentes fra oppgaven.
 */
export const bremselengde = (fartKmt: number, faktor = 1): number => bremselengdeTorr(fartKmt) * faktor

export interface Stopplengde {
    reaksjon: number
    brems: number
    stopp: number
}

/** Stopplengde med tommelfingerregler. Oppgir du reaksjonstid, regnes reaksjonslengden nøyaktig. */
export function stopplengde(fartKmt: number, { faktor = 1, reaksjonstidS }: { faktor?: number; reaksjonstidS?: number } = {}): Stopplengde {
    const reaksjon = reaksjonstidS === undefined ? reaksjonslengdeTommel(fartKmt) : reaksjonslengdeNoyaktig(fartKmt, reaksjonstidS)
    const brems = bremselengde(fartKmt, faktor)
    return { reaksjon, brems, stopp: reaksjon + brems }
}

/** Hvor mange ganger lengre bremselengden blir når farten endres. Bremselengden følger farten i andre. */
export const bremseforhold = (fraKmt: number, tilKmt: number): number => (tilKmt / fraKmt) ** 2

/**
 * Førefaktorene som anslagsspillet har brukt siden starten. De er eksempler på hvor mye lengre
 * bremselengden kan bli. Artikkelen om bremselengde gir ingen faste faktorer, og andre sider på nettstedet
 * bruker ×10 for is. Nye oppgaver skal derfor alltid oppgi faktoren i teksten.
 */
export const ANSLAG_FOREFAKTOR = {
    'Tørr asfalt': 1,
    'Våt asfalt': 2,
    'Vått vinterføre': 4,
    Is: 9,
} as const

/** Avrunding til hele meter eller én desimal, slik tallene vises i spill og artikler. */
export const rund = (meter: number, desimaler = 0): number => {
    const f = 10 ** desimaler
    return Math.round(meter * f) / f
}

/** Norsk tallvisning, for eksempel 27,5. */
export const meterTekst = (meter: number, desimaler = 1): string =>
    rund(meter, desimaler).toLocaleString('nb-NO', { maximumFractionDigits: desimaler })
