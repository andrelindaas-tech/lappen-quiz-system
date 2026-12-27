// «Min fremgang» — lokalt fremgangsdashbord (MVP uten innlogging).
// Design fra Claude design («Min fremgang» variant 5), oversatt til sidens CSS-variabler.
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import Link from './InternalLink'
import { Helmet } from 'react-helmet-async'
import { BookOpen, Car, Zap, HelpCircle, Target, ClipboardCheck, TrendingUp } from 'lucide-react'
import { getStreak } from '../utils/streakStore'
import {
    getQuizResults,
    getTotals,
    getCountsByType,
    getReadArticleIds,
    getDisplayName,
    setDisplayName,
} from '../utils/progressStore'
import KlarMaaler from './KlarMaaler'
import TipsLinje from './TipsLinje'
import { FOKUS_OKT, getWrongAnswersCount } from '../utils/wrongAnswersStore'
import { trackEvent } from '../utils/analytics'
import { useCountUp } from '../hooks/useCountUp'
import { pensumArtikkelIds, temaFremgang } from '../data/temaliste'

// Fremgangen regnes bare av artiklene i de ti temaene i temalisten (pensum).
const TOTAL_ARTICLES = pensumArtikkelIds.length
const TEMALISTE_URL = '/laeringsressurser/temaliste-teoriproven-klasse-b/'

function typeIcon(name: string) {
    const n = name.toLowerCase()
    if (n.includes('full')) return <BookOpen size={18} strokeWidth={2} />
    if (n.includes('vikeplikt')) return <Car size={18} strokeWidth={2} />
    if (n.includes('ekspress') || n.includes('hurtig')) return <Zap size={18} strokeWidth={2} />
    if (n.includes('skilt')) return <HelpCircle size={18} strokeWidth={2} />
    if (n.includes('fokus')) return <Target size={18} strokeWidth={2} />
    return <ClipboardCheck size={18} strokeWidth={2} />
}

function formatDate(iso: string): string {
    try {
        return new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'long' }).format(new Date(iso))
    } catch {
        return ''
    }
}

const cardStyle: CSSProperties = {
    backgroundColor: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '18px',
    padding: '18px',
    boxShadow: 'var(--shadow-sm)',
}

export default function MinFremgang() {
    // LocalStorage må ikke leses i første render: den prerendrede siden har ingen
    // brukerdata, og klienten må starte med nøyaktig samme HTML for å hydrere trygt.
    const [name, setName] = useState('')
    const [nameInput, setNameInput] = useState('')
    const [fokusCount, setFokusCount] = useState(0)
    const [showAll, setShowAll] = useState(false)
    const [streak, setStreak] = useState({ count: 0, lastDate: '' })
    const [results, setResults] = useState<ReturnType<typeof getQuizResults>>([])
    const [totals, setTotals] = useState({ tests: 0, questions: 0 })
    const [byType, setByType] = useState<ReturnType<typeof getCountsByType>>([])
    const [readIds, setReadIds] = useState<Set<string>>(() => new Set())
    const articlesRead = pensumArtikkelIds.filter(id => readIds.has(id)).length
    const temaer = temaFremgang(readIds)
    const articleProgress = Math.min(100, Math.round((articlesRead / TOTAL_ARTICLES) * 100))

    // Levende tall og linjer (teller mykt opp ved åpning)
    const animStreak = useCountUp(streak.count)
    const animArticles = useCountUp(articlesRead)
    const animProgress = useCountUp(articleProgress, 900)
    const animTests = useCountUp(totals.tests)
    const animQuestions = useCountUp(totals.questions, 900)

    useEffect(() => {
        const storedName = getDisplayName()
        const storedStreak = getStreak()
        const storedResults = getQuizResults()
        const storedTotals = getTotals()
        const storedByType = getCountsByType()
        const storedReadIds = getReadArticleIds()

        setName(storedName)
        setStreak(storedStreak)
        setResults(storedResults)
        setTotals(storedTotals)
        setByType(storedByType)
        setReadIds(new Set(storedReadIds))
        setFokusCount(getWrongAnswersCount())

        trackEvent('progress_viewed', {
            tests_taken: storedTotals.tests,
            has_name: Boolean(storedName),
        })
    }, [])

    function saveName() {
        const trimmed = nameInput.trim()
        if (trimmed.length >= 1) {
            setDisplayName(trimmed)
            setName(trimmed)
        }
    }

    const visibleResults = showAll ? results.slice(0, 20) : results.slice(0, 4)

    return (
        <div className="container" style={{ maxWidth: '480px', margin: '0 auto', paddingBottom: 'var(--spacing-2xl)' }}>
            <Helmet>
                <title>Min fremgang | Teori-test.no</title>
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            {/* Ramme rundt hele dashbordet (jf. Claude design-mockup) */}
            <div style={{
                backgroundColor: 'var(--color-bg-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: '26px',
                padding: '8px 16px 20px',
                boxShadow: 'var(--shadow-lg)',
                marginTop: 'var(--spacing-lg)',
            }}>

            {/* Header */}
            <div style={{ padding: '16px 4px 14px' }}>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>
                    Min fremgang
                </h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-light)', margin: '3px 0 0' }}>
                    {name ? `Hei, ${name} 👋` : 'Hei! 👋'}
                </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
                <div style={cardStyle}>
                    <KlarMaaler results={results} />
                    <div style={{ marginTop: '16px' }}><TipsLinje sted="min_fremgang" /></div>
                </div>

                {/* Navn-prompt (kun til navn er satt) */}
                {!name && (
                    <div style={cardStyle}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '8px' }}>
                            Hva skal vi kalle deg?
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                type="text"
                                value={nameInput}
                                maxLength={24}
                                placeholder="Navn eller kallenavn"
                                onChange={(e) => setNameInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && saveName()}
                                style={{
                                    flex: 1,
                                    padding: '10px 12px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--color-border)',
                                    backgroundColor: 'var(--color-bg-secondary)',
                                    color: 'var(--color-text)',
                                    fontSize: '0.9rem',
                                }}
                            />
                            <button
                                type="button"
                                onClick={saveName}
                                style={{
                                    padding: '10px 16px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    backgroundColor: 'var(--color-primary)',
                                    color: '#fff',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                }}
                            >
                                Lagre
                            </button>
                        </div>
                    </div>
                )}

                {/* Streak-banner */}
                <div style={{
                    background: 'linear-gradient(135deg, rgba(45, 212, 191, 0.14) 0%, rgba(45, 212, 191, 0.05) 100%)',
                    border: '1px solid rgba(45, 212, 191, 0.28)',
                    borderRadius: '18px',
                    padding: '18px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                }}>
                    <div style={{
                        flex: 'none', width: '52px', height: '52px', borderRadius: '15px',
                        backgroundColor: 'rgba(45, 212, 191, 0.16)', color: 'var(--color-primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <TrendingUp size={24} strokeWidth={2.2} />
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '7px' }}>
                            <span style={{ fontSize: '2.1rem', fontWeight: 800, lineHeight: 1 }}>{animStreak}</span>
                            <span style={{ fontSize: '0.9rem', color: 'var(--color-text-light)' }}>
                                {streak.count === 1 ? 'dag på rad' : 'dager på rad'}
                            </span>
                        </div>
                        <span style={{ fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 600 }}>
                            {streak.count === 0 ? 'Fullfør en prøve i dag for å starte!' : 'Hold den gående! 🔥'}
                        </span>
                    </div>
                </div>

                {/* Fokusmodus — samme språk som kortet på forsiden, kortere */}
                <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <div style={{
                        flex: 'none', width: '44px', height: '44px', borderRadius: '13px',
                        backgroundColor: 'rgba(45, 212, 191, 0.16)', color: 'var(--color-primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <Target size={22} strokeWidth={2.2} />
                    </div>
                    <div style={{ flex: 1, minWidth: '180px' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '3px' }}>Fokusmodus</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-light)', lineHeight: 1.45 }}>
                            {fokusCount > 0
                                ? 'Øv på spørsmål du har svart feil på tidligere, så du får jobbet bort de svake punktene før prøvedagen.'
                                : 'Spørsmål du svarer feil på lagres her, så du kan øve bort de svake punktene før prøvedagen.'}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-light)', marginTop: '8px' }}>
                            Lagrede feilsvar:{' '}
                            <strong style={{ color: fokusCount > 0 ? 'var(--color-primary)' : 'inherit' }}>
                                {fokusCount} {fokusCount === 1 ? 'spørsmål' : 'spørsmål'}
                            </strong>{fokusCount > FOKUS_OKT && '. Du øver på ti om gangen.'}
                        </div>
                    </div>
                    {fokusCount > 0 && (
                        <Link
                            to="/quiz?mode=fokus"
                            onClick={() => trackEvent('progress_focus_click', { count: fokusCount })}
                            style={{
                                padding: '0.6rem 1.1rem', borderRadius: '10px', background: 'var(--color-primary)',
                                color: '#fff', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap',
                            }}
                        >
                            Start test ›
                        </Link>
                    )}
                </div>

                {/* Artikler + prøver totalt */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '13px' }}>
                    <Link to={TEMALISTE_URL} aria-label={`Artikler lest: ${articlesRead} av ${TOTAL_ARTICLES}. Åpne temalisten`} style={{ ...cardStyle, display: 'block', color: 'inherit', textDecoration: 'none' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-light)' }}>Artikler lest i pensum</span>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', margin: '5px 0 9px' }}>
                            <span style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1 }}>{animArticles}</span>
                            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>/ {TOTAL_ARTICLES}</span>
                        </div>
                        <div style={{ height: '6px', backgroundColor: 'var(--color-bg-secondary)', borderRadius: '100px', overflow: 'hidden' }}>
                            <div style={{ width: `${animProgress}%`, height: '100%', backgroundColor: 'var(--color-primary)', borderRadius: '100px' }} />
                        </div>
                        <span style={{ display: 'block', marginTop: '8px', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-primary)' }}>Se temalisten →</span>
                    </Link>
                    <div style={cardStyle}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-light)' }}>Prøver totalt</span>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', marginTop: '5px' }}>
                            <span style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1 }}>{animTests}</span>
                            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>tatt</span>
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-light)' }}>
                            {new Intl.NumberFormat('nb-NO').format(animQuestions)} spørsmål
                        </span>
                    </div>
                </div>

                {/* Fremgang per tema (samme utregning som i temalisten) */}
                <div style={cardStyle}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px', marginBottom: '12px' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>Lest per tema</div>
                        <Link to={TEMALISTE_URL} style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-primary)' }}>Åpne temalisten</Link>
                    </div>
                    <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {temaer.map((tema, i) => (
                            <li key={tema.title}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '0.85rem' }}>
                                    <span><span style={{ color: 'var(--color-text-light)', marginRight: '6px' }}>{i + 1}.</span>{tema.title}</span>
                                    <span style={{ flex: 'none', fontWeight: 600, color: tema.ferdig ? 'var(--color-primary)' : 'var(--color-text-light)' }}>
                                        {tema.ferdig ? 'Alle lest ✓' : `${tema.lest} av ${tema.totalt}`}
                                    </span>
                                </div>
                                <div style={{ height: '5px', marginTop: '5px', backgroundColor: 'var(--color-bg-secondary)', borderRadius: '100px', overflow: 'hidden' }}>
                                    <div style={{ width: `${Math.round((tema.lest / tema.totalt) * 100)}%`, height: '100%', backgroundColor: 'var(--color-primary)', borderRadius: '100px' }} />
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>

                {/* Prøver per type */}
                {byType.length > 0 && (
                    <div style={cardStyle}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '14px' }}>Prøver tatt per type</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {byType.map((t) => (
                                <div key={t.name} style={{ display: 'flex', alignItems: 'center', gap: '13px' }}>
                                    <div style={{
                                        flex: 'none', width: '36px', height: '36px', borderRadius: '10px',
                                        backgroundColor: 'rgba(45, 212, 191, 0.14)', color: 'var(--color-primary)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        {typeIcon(t.name)}
                                    </div>
                                    <span style={{ flex: 1, fontSize: '0.9rem', fontWeight: 600 }}>{t.name}</span>
                                    <span style={{ fontSize: '1rem', fontWeight: 800 }}>{t.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Siste resultater / tom tilstand */}
                {results.length > 0 ? (
                    <div style={cardStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                            <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>Siste resultater</div>
                            {results.length > 4 && (
                                <button
                                    type="button"
                                    onClick={() => setShowAll(!showAll)}
                                    style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                >
                                    {showAll ? 'Vis færre' : 'Se alle'}
                                </button>
                            )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
                            {visibleResults.map((r, i) => (
                                <div key={r.date + i} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <span style={{ flex: 1, fontSize: '0.9rem', fontWeight: 600 }}>
                                        {r.name} <span style={{ color: 'var(--color-text-light)', fontWeight: 500 }}>· {formatDate(r.date)}</span>
                                    </span>
                                    <span style={{ fontSize: '0.9rem', fontWeight: 800 }}>{r.correct}/{r.total}</span>
                                    <span style={{
                                        width: '9px', height: '9px', borderRadius: '50%',
                                        backgroundColor: r.passed ? 'var(--color-primary)' : '#e3a948',
                                    }} />
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div style={{ ...cardStyle, textAlign: 'center', padding: '28px 18px' }}>
                        <div style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '6px' }}>Ingen prøver ennå</div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--color-text-light)', margin: '0 0 14px' }}>
                            Ta din første øvingsprøve, så begynner oversikten å fylle seg.
                        </p>
                        <Link
                            to="/quiz?mode=hurtig"
                            style={{
                                display: 'inline-block', padding: '10px 22px', borderRadius: '10px',
                                backgroundColor: 'var(--color-primary)', color: '#fff',
                                textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem',
                            }}
                        >
                            Start en ekspresstest →
                        </Link>
                    </div>
                )}

                {/* Lokal lagring-notis */}
                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-light)', textAlign: 'center', lineHeight: 1.5, padding: '0 12px' }}>
                    Fremgangen lagres kun på denne enheten, og du trenger ingen konto.
                    Bytter du til en annen mobil eller PC, starter oversikten på nytt der.
                </p>
            </div>

            </div>
        </div>
    )
}
