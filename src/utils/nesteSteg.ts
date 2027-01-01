// Hva bør brukeren gjøre nå? Brukes av «Velkommen tilbake» på forsiden.
// Rene funksjoner uten lagring, slik at reglene kan testes.
import type { QuizRecord } from './progressStore'

export const FULL_PROVE = 'Full prøve'
export const FULL_KRAV = 38
export const FULL_TOTALT = 45

const TEMALISTE = '/laeringsressurser/temaliste-teoriproven-klasse-b/'

/** Kategoriene i spørsmålsbanken, og hvor man kan øve på dem. */
const TEMA: Record<string, { navn: string; tittel: string; to: string }> = {
    vikeplikt: { navn: 'vikeplikt', tittel: 'Øv på vikeplikt', to: '/quiz/vikeplikt' },
    skilt: { navn: 'trafikkskilt', tittel: 'Øv på trafikkskilt', to: '/quiz/skilt' },
    fart_og_plassering: { navn: 'fart og plassering', tittel: 'Øv på fart og plassering', to: '/quiz/fartsregler' },
    veimerking: { navn: 'veimerking', tittel: 'Øv på veimerking', to: '/quiz/veimerking' },
    parkering: { navn: 'parkering og stans', tittel: 'Øv på parkering og stans', to: '/laeringsspill/parkering/' },
    bremselengde: { navn: 'bremselengde', tittel: 'Les om bremselengde', to: '/laeringsressurser/bremselengde/' },
    kjoretoy: { navn: 'kjøretøy og teknisk', tittel: 'Les om kjøretøy og teknisk', to: TEMALISTE },
    trafikanter: { navn: 'trafikanter og samspill', tittel: 'Les om trafikanter og samspill', to: TEMALISTE },
    sikkerhet: { navn: 'sikkerhet og førstehjelp', tittel: 'Les om sikkerhet og førstehjelp', to: TEMALISTE },
    lover: { navn: 'lover og ansvar', tittel: 'Les om lover og ansvar', to: TEMALISTE },
}

const erProve = (r: QuizRecord) => r.name !== 'Feilsvar' && r.total > 0

/** De siste fulle prøvene, nyeste først. */
export function sisteFulle(results: QuizRecord[], antall = 3): QuizRecord[] {
    return results.filter(r => r.name === FULL_PROVE).slice(0, antall)
}

/** Så mange svar må eleven ha i et tema før vi foreslår det. Én ekspresstest er for lite. */
export const NOK_I_TEMA = 8

/** Svarene per tema, nyeste først og rundt 30 per tema, så gamle feil ikke henger ved. Alt om temaer bygger på denne. */
function perTema(results: QuizRecord[]) {
    const sum = new Map<string, { correct: number; total: number }>()
    for (const r of results.filter(erProve)) {
        for (const [id, t] of Object.entries(r.temaer ?? {})) {
            const s = sum.get(id) ?? { correct: 0, total: 0 }
            if (!TEMA[id] || s.total >= 30) continue
            sum.set(id, { correct: s.correct + t.correct, total: s.total + t.total })
        }
    }
    return [...sum].map(([id, s]) => ({ id, ...s, ...TEMA[id], andel: s.correct / s.total }))
}

/** Temaet med lavest andel riktige, hvis den er under 80 %. */
export function svakesteTema(results: QuizRecord[], minst = NOK_I_TEMA) {
    const svake = perTema(results).filter(s => s.total >= minst && s.andel < .8)
        .sort((a, b) => a.andel - b.andel || b.total - a.total)
    return svake[0] ?? null
}

export type Niva = 'godt' | 'vei' | 'mer'
export interface Ferdighet { id: string; navn: string; andel: number; niva: Niva }

export const antallSvar = (results: QuizRecord[]) => results.filter(erProve).reduce((sum, r) => sum + r.total, 0)

/** Hvor godt temaene sitter, sterkeste først. */
export function ferdigheter(results: QuizRecord[]): Ferdighet[] {
    return perTema(results).filter(s => s.total >= NOK_I_TEMA).sort((a, b) => a.total - b.total).map(s => {
        const { id, navn, andel } = s
        // Få svar er for lite til å si at et tema sitter.
        const niva: Niva = andel >= .85 && s.total >= 15 ? 'godt' : andel >= .7 ? 'vei' : 'mer'
        return { id, navn: navn[0].toUpperCase() + navn.slice(1), andel, niva }
    }).sort((a, b) => ['godt', 'vei', 'mer'].indexOf(a.niva) - ['godt', 'vei', 'mer'].indexOf(b.niva) || b.andel - a.andel)
}

/** Kort om hvordan det gikk sist. Neste steg står i linjen under, så teksten her skal ikke spørre om noe. */
export function sistTekst(results: QuizRecord[]): string | null {
    if (results[0]?.name === 'Feilsvar' && results[0].total > 0) {
        const n = results[0].correct
        return n > 0 ? `Sist rettet du ${n} feilsvar. Bra jobbet!` : 'Sist øvde du på feilsvarene dine.'
    }
    const sist = results.find(erProve)
    if (!sist) return null
    const svar = `${sist.correct} av ${sist.total}`
    if (sist.name !== FULL_PROVE) {
        const hva = ({ Øvingsøkt: 'i en kort økt', Ekspresstest: 'på ekspresstesten', Skilttest: 'på skilttesten', Vikepliktstest: 'på vikepliktstesten' } as Record<string, string>)[sist.name] ?? 'på testen'
        return `Sist fikk du ${svar} riktige ${hva}.`
    }
    if (sist.passed) return `Sist besto du en full øvingsprøve med ${svar} riktige. Bra jobbet!`
    const forrige = sisteFulle(results)[1], mangler = Math.max(1, FULL_KRAV - sist.correct)
    const bedre = forrige && sist.correct > forrige.correct ? `, ${sist.correct - forrige.correct} flere enn gangen før` : ''
    return `Sist fikk du ${svar} riktige på en full prøve${bedre}. ${mangler <= 3
        ? `Bare ${mangler} til, så hadde du bestått.`
        : 'Les noen artikler og øv litt til, så kommer du nærmere.'}`
}

/** Kortversjonen på mobil. */
export function sistKort(results: QuizRecord[]): string | null {
    if (results[0]?.name === 'Feilsvar' && results[0].correct > 0) return `${results[0].correct} feilsvar rettet`
    const sist = results.find(erProve)
    return sist ? `Sist: ${sist.correct} av ${sist.total}` : null
}
