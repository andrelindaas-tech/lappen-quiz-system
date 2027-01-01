import Link from './InternalLink'
import { KLAR, klarMaaler } from '../utils/klarMaaler'
import type { QuizRecord } from '../utils/progressStore'
import './KlarMaaler.css'

const dato = (iso: string) => new Date(iso).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })

// Før første prøve viser grafen et eksempel: færre feil for hver gang.
const EKSEMPEL = [92, 66, 34]

/** knapp: på resultatsiden finnes knappen fra før, så der skal den ikke vises to ganger. */
export default function KlarMaaler({ results, knapp = true }: { results: QuizRecord[]; knapp?: boolean }) {
    const { status, navn, tekst, tema, varsel, prover } = klarMaaler(results)
    // Grafen følger den høyeste søylen, men stopper på 15, så én dårlig prøve ikke gjør de andre bittesmå.
    const tom = prover.length === 0
    const topp = tom ? 15 : Math.min(15, Math.max(10, ...prover.map(p => p.feil)))
    return (
        <section className={`klar klar--${status}`} aria-labelledby="klar-tittel">
            <h2 id="klar-tittel">Er du klar for prøven?</h2>
            <p className="klar-status">{navn}</p>
            <p className="klar-tekst">{tekst}{tema && <> Øv mest på <Link to={tema.to}>{tema.navn}</Link>.</>}</p>
            {varsel && <p className="klar-varsel">{varsel}</p>}

            <div className="klar-graf">
                <div className="klar-maal" style={{ bottom: `${KLAR.maksFeil / topp * 100}%` }} />
                <ol aria-label="Antall feil på de siste fulle prøvene">
                    {Array.from({ length: KLAR.antallProver }, (_, i) => {
                        const p = prover[i]
                        if (!p) return <li key={i} className="is-tom" aria-label="Ikke tatt ennå"><span style={{ height: `${tom ? EKSEMPEL[i] : 40}%` }} /></li>
                        return (
                            <li key={i} aria-label={`${dato(p.dato)}: ${p.feil} feil`}>
                                <span className={`klar-soyle${p.feil <= KLAR.maksFeil ? ' is-innenfor' : ''}`} style={{ height: `${Math.max(2, Math.min(p.feil, topp) / topp * 100)}%` }} />
                            </li>
                        )
                    })}
                </ol>
            </div>
            <div className="klar-datoer" aria-hidden="true">
                {Array.from({ length: KLAR.antallProver }, (_, i) => <span key={i}>{prover[i] ? <><strong>{prover[i].feil} feil</strong>{dato(prover[i].dato)}</> : `Prøve ${i + 1}`}</span>)}
            </div>

            <p className="klar-forklaring"><span aria-hidden="true" />Målet: maks {KLAR.maksFeil} feil, som på den ekte prøven</p>
            {tom && <p className="klar-tomtekst">Her ser du resultatene dine når du har tatt en prøve.</p>}

            {knapp && <Link className="klar-knapp" to="/quiz?mode=eksamen">{prover.length ? 'Ta en ny full prøve' : 'Ta en full prøve'} (45 spørsmål)</Link>}
            <p className="klar-note">Måleren er en veiledning og ingen garanti.</p>
        </section>
    )
}
