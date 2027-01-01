// Ett kort tips om noe nyttig på siden. Det byttes ut for hver visning.
import { useEffect, useRef, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import Link from './InternalLink'
import { nesteTips, type Tips } from '../data/tips'
import { getReadArticleIds } from '../utils/progressStore'
import { trackEvent } from '../utils/analytics'
import './TipsLinje.css'

const KEY = 'tt_tips'

function les(): { sist?: string; apnet: string[] } {
    try {
        const v = JSON.parse(localStorage.getItem(KEY) || '{}')
        return { sist: v?.sist, apnet: Array.isArray(v?.apnet) ? v.apnet : [] }
    } catch {
        return { apnet: [] }
    }
}

function lagre(v: { sist?: string; apnet: string[] }) {
    try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* privat modus */ }
}

export default function TipsLinje({ sted }: { sted: 'forside' | 'min_fremgang' | 'resultat' }) {
    const [tips, setTips] = useState<Tips | null>(null)
    const valgt = useRef(false)

    useEffect(() => {
        if (valgt.current) return
        valgt.current = true
        const v = les()
        const neste = nesteTips(v.sist, v.apnet, getReadArticleIds())
        if (!neste) return
        lagre({ ...v, sist: neste.id })
        setTips(neste)
    }, [])

    if (!tips) return null
    const apne = () => {
        const v = les()
        lagre({ ...v, apnet: [...new Set([...v.apnet, tips.id])] })
        trackEvent('tips_valgt', { tips: tips.id, sted })
    }
    return (
        <p className="tt-tips">
            <span className="tt-tips-merke"><Lightbulb size={16} aria-hidden="true" /> Tips</span>
            <strong>{tips.sporsmal}</strong> <span className="tt-tips-tekst">{tips.tekst} </span><Link to={tips.to} onClick={apne}>{tips.lenke}</Link>
        </p>
    )
}
