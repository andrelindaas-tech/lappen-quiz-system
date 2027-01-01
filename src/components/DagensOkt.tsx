// «Neste økt» og «Dette har du lært» i Min fremgang.
import { useState } from 'react'
import { ChevronDown, Milestone } from 'lucide-react'
import Link from './InternalLink'
import { getKlare, getRepetisjon, OKT } from '../utils/repetisjon'
import { getWrongAnswersCount } from '../utils/wrongAnswersStore'
import { antallSvar, ferdigheter, svakesteTema, type Niva } from '../utils/nesteSteg'
import type { QuizRecord } from '../utils/progressStore'
import { trackEvent } from '../utils/analytics'
import './DagensOkt.css'

/** rettet: svart riktig én gang etter feil. husket: svart riktig igjen noen dager senere. */
export interface OktData { klare: number; feilsvar: number; rettet: number; husket: number }

/** Leses etter hydrering. */
export function hentOktData(): OktData {
    const r = getRepetisjon()
    return { klare: getKlare().length, feilsvar: getWrongAnswersCount(), rettet: Object.keys(r.koe).length, husket: r.laert.length }
}

/** Hva økten består av. Vi lover ikke usette spørsmål: vi vet bare hva som er besvart i denne nettleseren. */
export function innhold(klare: number, temaNavn?: string): { antall: number; tekst: string }[] {
    const rep = Math.min(klare, OKT.repetisjon), tema = temaNavn ? OKT.tema : 0
    return [
        { antall: rep, tekst: 'du har bommet på før' },
        { antall: tema, tekst: `om ${temaNavn}, ditt svakeste tema nå` },
        { antall: OKT.antall - rep - tema, tekst: 'blandet fra pensum' },
    ].filter(d => d.antall > 0)
}

export function DagensOkt({ data, results }: { data: OktData; results: QuizRecord[] }) {
    // Første gang vet vi ingenting om eleven. Da er det en vanlig ekspresstest, og det sier vi.
    const forste = !results.length && !data.klare
    const deler = innhold(data.klare, svakesteTema(results)?.navn), tilpasset = !forste && deler.length > 1
    return (
        <section className="okt" aria-labelledby="okt-tittel">
            <h2 id="okt-tittel">{forste ? 'Start her' : tilpasset ? 'Neste økt, tilpasset deg' : 'Neste økt'}</h2>
            <p className="okt-stor">{forste ? 'Ta en ekspresstest' : '10 spørsmål, cirka 5 minutter'}</p>
            {tilpasset
                ? <ul className="okt-deler">{deler.map(d => <li key={d.tekst}><strong>{d.antall}</strong> {d.tekst}</li>)}</ul>
                : <p className="okt-tekst">{forste ? '10 spørsmål, cirka 5 minutter. ' : 'En blanding fra pensum. '}Vi husker hva du bommer på, og tilpasser neste økt til deg.</p>}
            <Link className="okt-knapp" to={forste ? '/quiz?mode=hurtig' : '/quiz?mode=okt'}
                onClick={() => trackEvent('ovingsokt_valgt', { klare: data.klare, forste })}>
                {forste ? 'Start ekspresstest' : 'Start økten'}
            </Link>
            {data.feilsvar > 0 && <Link className="okt-lenke" to="/quiz?mode=fokus" onClick={() => trackEvent('progress_focus_click', { count: data.feilsvar })}>
                Øv bare på feilsvar ({data.feilsvar})
            </Link>}
        </section>
    )
}

const NIVA: Record<Niva, string> = { godt: 'Sitter godt', vei: 'På god vei', mer: 'Øv litt mer' }
const VIS = 3
/** De to sterkeste og det svakeste, så bildet er både oppmuntrende og ærlig. */
const utvalg = <T,>(temaer: T[]) => temaer.length > VIS ? [...temaer.slice(0, VIS - 1), temaer[temaer.length - 1]] : temaer

export function DetteHarDuLaert({ data, results }: { data: OktData; results: QuizRecord[] }) {
    const [alle, setAlle] = useState(false)
    const { rettet, husket } = data, svar = antallSvar(results)
    const temaer = ferdigheter(results), svakest = temaer.length ? svakesteTema(results) : null
    if (!svar && !rettet && !husket) return null
    return (
        <section className="okt okt-kort" aria-labelledby="laert-tittel">
            <div className="okt-topp">
                <h2 id="laert-tittel">{husket > 0 ? 'Dette har du lært' : 'Så langt'}</h2>
                <Milestone size={22} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <p className="okt-stor">{husket > 0 ? `Du husket ${husket} spørsmål du har bommet på før`
                : rettet > 0 ? `Du har rettet ${rettet} feilsvar` : `Du har svart på ${svar} spørsmål`}</p>
            {husket > 0 && rettet > 0 && <p className="okt-tekst">Du har også rettet {rettet === 1 ? 'ett annet' : `${rettet} andre`} feilsvar.</p>}
            {!temaer.length && <p className="okt-tekst">
                Når du har svart på nok spørsmål i et tema, ser du her hvor godt det sitter.
            </p>}
            {temaer.length > 0 && <ul className="okt-temaer">
                {(alle ? temaer : utvalg(temaer)).map(t => (
                    <li key={t.id} className={`er-${t.niva}`}>
                        <span>{t.navn}</span><span>{NIVA[t.niva]}</span>
                        <i aria-hidden="true"><b style={{ width: `${Math.max(4, Math.round(t.andel * 100))}%` }} /></i>
                    </li>
                ))}
            </ul>}
            {temaer.length > VIS && <button type="button" className="okt-lenke okt-vis" aria-expanded={alle} onClick={() => setAlle(!alle)}>
                {alle ? 'Vis færre' : `Vis alle ${temaer.length} temaer`} <ChevronDown size={16} aria-hidden="true" />
            </button>}
            {svakest && <p className="okt-tekst">Neste steg: <Link to={svakest.to}>{svakest.tittel.toLowerCase()}</Link>.</p>}
            {temaer.length > 0 && <p className="okt-note">Basert på de siste svarene dine her.</p>}
        </section>
    )
}
