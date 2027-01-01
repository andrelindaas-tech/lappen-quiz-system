// «Myk kjøring»: finner hard bremsing og hard gass ut fra farten GPS-en måler. Ingen posisjon lagres.
// Grensene er et utgangspunkt fra prototypen, og skal justeres etter testing i bil.
export const GRENSER = {
    brems: 3,            // m/s². Rolig bremsing er rundt 1–2, nødbrems på tørr vei 7–8.
    gass: 2.5,           // m/s²
    minFart: 15 / 3.6,   // under 15 km/t er GPS-farten for usikker
    vindu: [900, 2600],  // ms. Endringen måles over omtrent ett til to sekunder.
    hull: 5000,          // ms uten måling: begynn på nytt i stedet for å gjette
    pause: 3000,         // ms før en ny hendelse kan telles
    noyaktighet: 25,     // meter
}

export interface Fartspunkt { tid: number; fart: number }
/** min: minutter ut i turen. fra og til: km/t. feil: ledsageren sier at dette ikke stemte. */
export interface Hendelse { type: 'brems' | 'gass'; min: number; fra: number; til: number; feil?: boolean }

const kmt = (v: number) => Math.round(v * 3.6)

export function lagDetektor(start: number, meld: (h: Hendelse, ny: boolean) => void) {
    let raa: Fartspunkt[] = [], glatt: Fartspunkt[] = []
    let aktiv: Hendelse | null = null, sist = -Infinity
    return (p: Fartspunkt) => {
        const forrige = raa[raa.length - 1]
        if (forrige && p.tid <= forrige.tid) return
        if (forrige && p.tid - forrige.tid > GRENSER.hull) { raa = []; glatt = []; aktiv = null }
        raa = [...raa, p].slice(-3)
        if (raa.length < 3) return
        // Midterste av tre målinger, så ett enkelt feilutslag ikke teller.
        const nå = { tid: raa[1].tid, fart: raa.map(x => x.fart).sort((a, b) => a - b)[1] }
        glatt = [...glatt.filter(x => nå.tid - x.tid <= GRENSER.vindu[1]), nå]
        const fra = glatt.find(x => nå.tid - x.tid >= GRENSER.vindu[0])
        if (!fra) return
        const a = (nå.fart - fra.fart) / ((nå.tid - fra.tid) / 1000)
        if (aktiv) {
            // Følg hendelsen til den er over, så vi får med hele bremsingen.
            if (aktiv.type === 'brems' ? a < -1 && kmt(nå.fart) <= aktiv.til : a > 1 && kmt(nå.fart) >= aktiv.til) { aktiv.til = kmt(nå.fart); sist = nå.tid; meld(aktiv, false) }
            else aktiv = null
            return
        }
        if (nå.tid - sist < GRENSER.pause) return
        const type = a <= -GRENSER.brems && fra.fart >= GRENSER.minFart ? 'brems' : a >= GRENSER.gass && nå.fart >= GRENSER.minFart ? 'gass' : null
        if (!type) return
        aktiv = { type, min: Math.max(0, Math.floor((fra.tid - start) / 60_000)), fra: kmt(fra.fart), til: kmt(nå.fart) }
        sist = nå.tid
        meld(aktiv, true)
    }
}

export const antall = (h: Hendelse[], type: Hendelse['type']) => h.filter(x => x.type === type && !x.feil).length

/** Sammenligner harde bremsinger per mil. Korte turer sier for lite. */
export function motForrige(naa: { brems: number; km: number }, forrige?: { brems?: number; km: number }): 'færre' | 'flere' | 'like' | null {
    if (!forrige || forrige.brems === undefined || naa.km < 5 || forrige.km < 5) return null
    const a = naa.brems / naa.km, b = forrige.brems / forrige.km
    return Math.abs(a - b) < .02 ? 'like' : a < b ? 'færre' : 'flere'
}
