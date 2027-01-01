// «Er du klar?» – regnes ut fra de siste fulle prøvene. Rene funksjoner, så reglene kan testes.
import { FULL_PROVE, FULL_TOTALT, svakesteTema } from './nesteSteg'
import type { QuizRecord } from './progressStore'

/** Grensene for måleren. Målet er det samme som på den ekte prøven. Endre det her. */
export const KLAR = {
    maksFeil: 7,          // målet på hver prøve
    nestenSnitt: 8,       // høyere snitt enn dette er «Ikke klar ennå»
    antallProver: 3,
    maksDager: 14,        // eldre prøver teller ikke
    gjentattAndel: .5,    // har eleven sett flere enn dette før, er resultatet usikkert
}

export type KlarStatus = 'start' | 'ikke' | 'nesten' | 'klar'
export interface KlarResultat {
    status: KlarStatus
    navn: string
    tekst: string
    /** Temaet eleven bør øve mest på */
    tema: { navn: string; to: string } | null
    varsel: string | null
    /** Eldste først */
    prover: { feil: number; dato: string }[]
}

const DAG = 24 * 60 * 60 * 1000
const tall = (n: number) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1 })

export function klarMaaler(results: QuizRecord[], naa = Date.now()): KlarResultat {
    const fulle = results.filter(r => r.name === FULL_PROVE && r.total === FULL_TOTALT)
    const gyldige = fulle.filter(r => naa - Date.parse(r.date) <= KLAR.maksDager * DAG)
    const siste = gyldige.slice(0, KLAR.antallProver)
    const prover = [...siste].reverse().map(r => ({ feil: r.total - r.correct, dato: r.date }))
    const mangler = KLAR.antallProver - siste.length

    if (mangler > 0) {
        const antall = ['', 'én', 'to', 'tre'][mangler] ?? String(mangler)
        return {
            status: 'start', navn: 'Kom i gang', tema: null, prover,
            tekst: `Ta ${antall} ${mangler === 1 ? 'full prøve' : 'fulle prøver'}${siste.length ? ' til' : ''}, så ser du hvordan du ligger an.`,
            varsel: fulle.length > gyldige.length ? `Prøver som er eldre enn ${KLAR.maksDager} dager, teller ikke.` : null,
        }
    }

    const snitt = prover.reduce((sum, p) => sum + p.feil, 0) / prover.length
    if (snitt > KLAR.nestenSnitt) {
        const tema = svakesteTema(results, 4)
        return {
            status: 'ikke', navn: 'Ikke klar ennå', varsel: null, prover, tema: tema && { navn: tema.navn, to: tema.to },
            tekst: `Du har ${tall(snitt)} feil i snitt. Målet er maks ${KLAR.maksFeil}.`,
        }
    }

    const naddMaalet = prover.every(p => p.feil <= KLAR.maksFeil)
    // Prøver fra før vi lagret dette, har ikke tallet og holdes utenfor.
    const kjent = siste.filter(r => r.settFor !== undefined)
    const settFor = kjent.reduce((sum, r) => sum + (r.settFor ?? 0), 0), totalt = kjent.reduce((sum, r) => sum + r.total, 0)
    const gjentatt = totalt > 0 && settFor / totalt > KLAR.gjentattAndel
    const klar = naddMaalet && !gjentatt
    return {
        status: klar ? 'klar' : 'nesten', navn: klar ? 'Du ligger godt an' : 'Nesten klar', tema: null, prover,
        tekst: klar ? `Du har hatt maks ${KLAR.maksFeil} feil på tre av øvingsprøvene våre på rad.`
            : naddMaalet ? `Du har hatt maks ${KLAR.maksFeil} feil på tre prøver på rad.`
                : `Du er nær! Målet er maks ${KLAR.maksFeil} feil på tre prøver på rad.`,
        varsel: gjentatt ? 'Du har sett mange av spørsmålene før. Ta en prøve med nye spørsmål for å være sikker.' : null,
    }
}
