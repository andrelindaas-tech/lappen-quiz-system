// «Velkommen tilbake» på forsiden for dem som har øvd før i samme nettleser.
// Et lite tillegg: resten av forsiden er lik for alle, også for søkemotorer.
import { useEffect, useState } from 'react'
import Link from './InternalLink'
import TipsLinje from './TipsLinje'
import { getDisplayName, getQuizResults, type QuizRecord } from '../utils/progressStore'
import { getWrongAnswersCount } from '../utils/wrongAnswersStore'
import { sistKort, sistTekst } from '../utils/nesteSteg'
import { trackEvent } from '../utils/analytics'
import './VelkommenTilbake.css'

export default function VelkommenTilbake() {
    const [data, setData] = useState<{ navn: string; results: QuizRecord[] } | null>(null)

    // Leses etter hydrering, så den prerendrede siden er lik for alle.
    useEffect(() => {
        const results = getQuizResults()
        const fokus = getWrongAnswersCount()
        if (!results.length && !fokus) return
        setData({ navn: getDisplayName(), results })
        trackEvent('velkommen_tilbake_vist', { tests_taken: results.length, wrong_answers: fokus })
    }, [])

    if (!data) return null

    const ovdIdag = data.results[0] && new Date(data.results[0].date).toDateString() === new Date().toDateString()
    const sist = sistTekst(data.results), kort = sistKort(data.results)
    return (
        <aside className="tt-velkommen" aria-label="Velkommen tilbake">
            <div className="tt-velkommen-topp">
                <div>
                    <p className="tt-velkommen-hei">{ovdIdag ? 'Hei igjen' : 'Velkommen tilbake'}{data.navn ? `, ${data.navn}` : ''}!</p>
                    {sist && <p className="tt-velkommen-pc">{sist}</p>}
                    <p className="tt-velkommen-mobil">
                        {kort && <span>{kort}</span>}
                        <Link to="/min-fremgang/" onClick={() => trackEvent('neste_steg_valgt', { valg: 'min_fremgang', plass: 2, sted: 'forside' })}>Min fremgang ›</Link>
                    </p>
                </div>
                <div className="tt-velkommen-valg">
                    <Link className="tt-velkommen-knapp" to="/quiz?mode=okt" onClick={() => trackEvent('neste_steg_valgt', { valg: 'okt', plass: 1, sted: 'forside' })}><span className="tt-velkommen-pc">Ta en kort økt</span><span className="tt-velkommen-mobil">Kort økt</span></Link>
                    <Link className="tt-velkommen-pc" to="/min-fremgang/" onClick={() => trackEvent('neste_steg_valgt', { valg: 'min_fremgang', plass: 2, sted: 'forside' })}>Se fremgangen</Link>
                </div>
            </div>
            <TipsLinje sted="forside" />
        </aside>
    )
}
