// Hva bør brukeren gjøre nå? Brukes av «Velkommen tilbake» på forsiden.
// Rene funksjoner uten lagring, slik at reglene kan testes.
import type { QuizRecord } from './progressStore'
import { FOKUS_OKT } from './wrongAnswersStore'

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

export interface Valg {
    id: 'fokus' | 'tema' | 'full' | 'ekspress'
    tittel: string
    tekst: string
    to: string
}

const erProve = (r: QuizRecord) => r.name !== 'Fokusmodus' && r.total > 0

/** De siste fulle prøvene, nyeste først. */
export function sisteFulle(results: QuizRecord[], antall = 3): QuizRecord[] {
    return results.filter(r => r.name === FULL_PROVE).slice(0, antall)
}

/** Temaet med lavest andel riktige i de fem siste testene. Krever minst fire svar og under 80 % riktig. */
export function svakesteTema(results: QuizRecord[]) {
    const sum = new Map<string, { correct: number; total: number }>()
    for (const r of results.filter(erProve).slice(0, 5)) {
        for (const [id, t] of Object.entries(r.temaer ?? {})) {
            if (!TEMA[id]) continue
            const s = sum.get(id) ?? { correct: 0, total: 0 }
            sum.set(id, { correct: s.correct + t.correct, total: s.total + t.total })
        }
    }
    const svake = [...sum].map(([id, s]) => ({ id, ...s, ...TEMA[id], andel: s.correct / s.total }))
        .filter(s => s.total >= 4 && s.andel < .8)
        .sort((a, b) => a.andel - b.andel || b.total - a.total)
    return svake[0] ?? null
}

const riktige = (n: number) => `${n} ${n === 1 ? 'riktig' : 'riktige'}`

/** Én setning om hvordan det gikk sist. */
export function sistTekst(results: QuizRecord[], fokusCount = 0): string | null {
    // Rettet eleven feilsvar sist, er det det vi skal løfte frem, ikke den gamle prøven.
    const fokus = results[0]?.name === 'Fokusmodus' && results[0].total > 0 ? results[0] : null
    if (fokus) {
        if (fokus.correct === 0) return 'Sist øvde du på feilsvarene dine. De ligger klare når du vil prøve igjen.'
        if (fokus.correct < fokus.total) return `Sist rettet du ${fokus.correct} av ${fokus.total} feilsvar.`
        if (fokusCount > 0) return `Bra jobbet! Du rettet ${fokus.total} feilsvar og har ${fokusCount} igjen.`
        const hva = fokus.total === 1 ? 'feilsvaret ditt' : `alle de ${fokus.total} feilsvarene dine`
        return `Bra jobbet! Du rettet ${hva}. Klar for en ${sisteFulle(results).length ? 'ny ' : ''}full prøve?`
    }
    const sist = results.find(erProve)
    if (!sist) return null
    const svar = `${sist.correct} av ${sist.total} riktige`
    if (sist.name !== FULL_PROVE) {
        const hva = ({ Ekspresstest: 'ekspresstesten', Skilttest: 'skilttesten', Vikepliktstest: 'vikepliktstesten' } as Record<string, string>)[sist.name] ?? 'testen'
        return `Sist fikk du ${svar} på ${hva}.`
    }
    if (sist.passed) return `Sist besto du en full øvingsprøve med ${svar}.`
    const forrige = sisteFulle(results)[1]
    const mangler = Math.max(1, FULL_KRAV - sist.correct)
    const bedre = forrige && sist.correct > forrige.correct ? `, ${sist.correct - forrige.correct} flere enn gangen før` : ''
    return `Sist fikk du ${svar} på en full prøve${bedre}. Du trenger ${riktige(mangler)} til for å bestå.`
}

/** Inntil tre valg. Det første er anbefalingen. */
export function nesteValg(results: QuizRecord[], fokusCount: number): Valg[] {
    const valg: Valg[] = []
    const tema = svakesteTema(results)
    const fulle = sisteFulle(results)

    if (fokusCount > 0) valg.push({
        id: 'fokus', to: '/quiz?mode=fokus',
        tittel: fokusCount === 1 ? 'Øv på feilsvaret ditt' : fokusCount > FOKUS_OKT ? `Øv på ${FOKUS_OKT} av feilsvarene dine` : `Øv på de ${fokusCount} feilsvarene dine`,
        tekst: `${fokusCount > FOKUS_OKT ? `Du har ${fokusCount} lagret. ` : ''}Når du svarer riktig, forsvinner spørsmålet fra listen.`,
    })
    if (tema) valg.push({
        id: 'tema', to: tema.to, tittel: tema.tittel,
        tekst: `Her hadde du ${tema.correct} av ${tema.total} riktige i de siste testene.`,
    })
    valg.push({
        id: 'full', to: '/quiz?mode=eksamen',
        tittel: fulle.length ? 'Ta en ny full prøve' : 'Ta din første fulle prøve',
        tekst: `${FULL_TOTALT} spørsmål. Du består med minst ${FULL_KRAV} riktige.`,
    })
    valg.push({
        id: 'ekspress', to: '/quiz?mode=hurtig', tittel: 'Ta en ekspresstest',
        tekst: '10 spørsmål når du har litt tid til overs.',
    })
    // Har brukeren nettopp øvd på feilsvarene, er det tid for å teste seg igjen. Er det flere igjen, kommer de først.
    if (results[0]?.name === 'Fokusmodus') {
        const plass = { fokus: 0, full: 1, tema: 2, ekspress: 3 }
        valg.sort((a, b) => plass[a.id] - plass[b.id])
    }
    return valg.slice(0, 3)
}
