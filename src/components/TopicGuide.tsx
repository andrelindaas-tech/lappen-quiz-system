import { useEffect, useRef, useState } from 'react'
import Link from './InternalLink'
import { getReadArticleIds } from '../utils/progressStore'
import { temaGrupper as groups } from '../data/temaliste'
import './TopicGuide.css'

const interactiveArticles: Record<string, string> = {
    'bilens-lys': 'Interaktiv 3D-modell',
    'rygging-og-vending': 'Interaktive situasjoner',
    'rundkjoring': 'Interaktiv øvelse',
    'buss-fra-holdeplass': 'Situasjonsoppgaver',
    'stans-og-parkering': 'Situasjonsoppgaver',
    'bremselengde': 'Kalkulator',
    'reaksjonstid': 'Reaksjonstest',
    'sikkerhetskontroll': 'Interaktiv gjennomgang',
    'varsellamper-i-bilen': 'Interaktiv øvelse',
    'vognkort-vekter': 'Interaktivt vognkort',
    'barn-i-bil-og-sikring': 'Situasjonsoppgaver',
    'veimerking': 'Interaktiv guide'
}
const featured: Record<string, { href: string; title: string; description: string; kind: string }> = {
    'Vikeplikt og kryss': { href: '/laeringsspill/vikeplikt/', title: 'Hvem kjører først?', description: 'Velg rekkefølgen i krysset og øv på å bruke vikepliktsreglene.', kind: 'Situasjonsspill' },
    'Trafikkskilt': { href: '/laeringsspill/skiltduellen/', title: 'Kjenner du igjen skiltet?', description: 'Test skiltkunnskapene dine i Skiltduellen.', kind: 'Skiltspill' },
    'Bremselengde og reaksjonstid': { href: '/laeringsspill/stopplengde/', title: 'Rekker du å stoppe?', description: 'Prøv stopplengdeutfordringen og utforsk avstanden bilen trenger.', kind: 'Interaktiv utfordring' },
    'Veimerking': { href: '/laeringsspill/veimerking/', title: 'Forstår du linjene på veien?', description: 'Øv på å kjenne igjen og tolke veimerking.', kind: 'Læringsspill' },
    'Kjøretøy og teknisk': { href: '/laeringsressurser/tilhengerkalkulator/', title: 'Hvilken førerkortklasse trenger du?', description: 'Legg inn tillatte totalvekter for bil og tilhenger og se hvilken førerkortklasse vektene krever.', kind: 'Kalkulator' }
}

// Husker hvilke temaer leseren hadde åpne (bare i denne nettleseren).
const OPEN_KEY = 'temaliste-apne-temaer'
const readOpen = (): string[] | null => {
    try {
        const raw = window.localStorage.getItem(OPEN_KEY)
        const parsed = raw ? JSON.parse(raw) : null
        return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : null
    } catch { return null }
}

export default function TopicGuide() {
    const root = useRef<HTMLDivElement>(null)
    const restored = useRef(false)
    // Artikler leseren har åpnet før. Leses etter hydrering, så prerendret HTML er lik for alle.
    const [read, setRead] = useState<Set<string>>(() => new Set())
    const saveOpen = () => {
        if (!restored.current || !root.current) return
        const open = [...root.current.querySelectorAll('details')].filter(d => d.open).map(d => d.dataset.topic || '')
        try { window.localStorage.setItem(OPEN_KEY, JSON.stringify(open)) } catch { /* privat modus o.l. */ }
    }
    useEffect(() => {
        const open = readOpen()
        if (open && root.current) root.current.querySelectorAll('details').forEach(d => { d.open = open.includes(d.dataset.topic || '') })
        restored.current = true
        setRead(new Set(getReadArticleIds()))
    }, [])
    const toggleAll = (open: boolean) => { root.current?.querySelectorAll('details').forEach(section => { section.open = open }); saveOpen() }
    return <div className="topic-guide" ref={root}>
        <div className="topic-guide-tools"><button type="button" onClick={() => toggleAll(true)}>Vis alle</button><button type="button" onClick={() => toggleAll(false)}>Lukk alle</button></div>
        {groups.map((group, index) => {
            const feature = featured[group.title]
            const count = group.items.filter(([id]) => interactiveArticles[id]).length + (feature ? 1 : 0)
            const readCount = group.items.filter(([id]) => read.has(id)).length
            const allRead = readCount === group.items.length
            return <details key={group.title} data-topic={group.title} open={index === 0} onToggle={saveOpen}>
                <summary><span className="topic-guide-number" aria-hidden="true">{index + 1}</span><span className="topic-guide-label"><strong>{group.title}</strong><span>{group.goal}</span><small>{group.items.length} undertemaer{count > 0 && <span className="topic-guide-count"> · {count} {count === 1 ? 'interaktiv ressurs' : 'interaktive ressurser'}</span>}{readCount > 0 && <span className={`topic-guide-progress${allRead ? ' is-done' : ''}`}> · {allRead ? 'alle lest ✓' : `${readCount} av ${group.items.length} lest`}</span>}</small></span><span className="topic-guide-toggle" aria-hidden="true" /></summary>
                {feature && <div className="topic-guide-feature"><p className="topic-guide-feature-label">Lær ved å prøve <span>· {feature.kind}</span></p><Link to={feature.href}><strong>{feature.title}</strong><span>{feature.description}</span><span className="topic-guide-try">{feature.kind === 'Kalkulator' ? 'Prøv kalkulatoren' : 'Prøv øvelsen'} <span aria-hidden="true">→</span></span></Link></div>}
                <ul>{group.items.map(([id, title, goal]) => <li key={id} className={read.has(id) ? 'is-read' : undefined}><Link to={`/laeringsressurser/${id}/`}><span><strong>{title}</strong>{read.has(id) && <span className="topic-guide-badge topic-guide-read">✓ Lest</span>}{interactiveArticles[id] && <span className="topic-guide-badge">{interactiveArticles[id]}</span>}<span>{goal}</span></span><span aria-hidden="true">→</span></Link></li>)}</ul>
                {group.practice && group.practice[0] !== feature?.href && <Link className="topic-guide-practice" to={group.practice[0]}>{group.practice[1]} <span aria-hidden="true">→</span></Link>}
            </details>
        })}
    </div>
}
