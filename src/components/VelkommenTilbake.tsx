// «Velkommen tilbake» på forsiden for dem som har øvd før i samme nettleser.
// Et lite tillegg: resten av forsiden er lik for alle, også for søkemotorer.
import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import Link from './InternalLink'
import TipsLinje from './TipsLinje'
import { getDisplayName, getQuizResults, type QuizRecord } from '../utils/progressStore'
import { getWrongAnswersCount } from '../utils/wrongAnswersStore'
import { nesteValg, sistTekst } from '../utils/nesteSteg'
import { trackEvent } from '../utils/analytics'
import './VelkommenTilbake.css'

/** medTid: tidsbryteren på forsiden skal gjelde for alle knapper som starter en full prøve. */
export default function VelkommenTilbake({ medTid = false }: { medTid?: boolean }) {
    const [data, setData] = useState<{ navn: string; results: QuizRecord[]; fokus: number } | null>(null)

    // Leses etter hydrering, så den prerendrede siden er lik for alle.
    useEffect(() => {
        const results = getQuizResults()
        const fokus = getWrongAnswersCount()
        if (!results.length && !fokus) return
        setData({ navn: getDisplayName(), results, fokus })
        trackEvent('velkommen_tilbake_vist', { tests_taken: results.length, wrong_answers: fokus })
    }, [])

    if (!data) return null

    const ovdIdag = data.results[0] && new Date(data.results[0].date).toDateString() === new Date().toDateString()
    const sist = sistTekst(data.results, data.fokus), v = nesteValg(data.results, data.fokus)[0]
    return (
        <aside className="tt-velkommen" aria-label="Velkommen tilbake">
            <p>
                <strong>{ovdIdag ? 'Hei igjen' : 'Velkommen tilbake'}{data.navn ? `, ${data.navn}` : ''}!</strong> {sist}
            </p>
            <div className="tt-velkommen-valg">
                <Link to={v.id === 'full' && medTid ? `${v.to}&timer=true` : v.to}
                    onClick={() => trackEvent('neste_steg_valgt', { valg: v.id, plass: 1, sted: 'forside' })}>
                    {v.tittel} <ChevronRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/min-fremgang">Min fremgang <ChevronRight size={14} aria-hidden="true" /></Link>
            </div>
            <TipsLinje sted="forside" />
        </aside>
    )
}
