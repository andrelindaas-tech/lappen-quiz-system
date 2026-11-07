// Regnestykket bak nivå 6. Reaksjonslengden regnes nøyaktig med den målte tiden (fart ÷ 3,6 × sekunder),
// og bremselengden med tommelfingerregelen for tørr vei.
import { stopplengde } from '../../lib/stopplengde'

export interface Forsok {
    fart: number
    /** Målt reaksjonstid i sekunder. */
    reaksjonstidS: number
    /** Eleven rakk ikke å trykke før bilen nådde sperringen. */
    ikkeBremset?: boolean
}

export function vurderForsok(fart: number, reaksjonstidS: number, hindringM: number) {
    const l = stopplengde(fart, { reaksjonstidS })
    return { ...l, iTide: l.stopp <= hindringM, margin: hindringM - l.stopp }
}

/** Samme reaksjonstid i alle fartene, så eleven ser hva farten betyr. */
export const sammenlign = (reaksjonstidS: number, farter: number[], hindringM: number) =>
    farter.map(fart => ({ fart, ...vurderForsok(fart, reaksjonstidS, hindringM) }))

/** Hvor mange sekunder bilen bruker på å nå sperringen i jevn fart. */
export const tidTilHindring = (fart: number, hindringM: number) => hindringM / (fart / 3.6)

/** Ventetid før sperringen dukker opp, så eleven ikke kan gjette tidspunktet. */
export const ventetid = (minMs: number, maksMs: number, rand: () => number = Math.random) => minMs + rand() * (maksMs - minMs)

/** Poeng i nivået: forsøk der bilen stopper før sperringen. */
export const poeng = (forsok: Forsok[], hindringM: number) =>
    forsok.filter(f => !f.ikkeBremset && vurderForsok(f.fart, f.reaksjonstidS, hindringM).iTide).length
