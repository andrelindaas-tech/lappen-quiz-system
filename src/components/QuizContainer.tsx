// Action Layer: Quiz Container (Main Orchestrator)
import { useState, useEffect, useRef } from 'react'
import NotFound from './NotFound'
import { useParams, useSearchParams } from 'react-router-dom'
import Link from './InternalLink'
import { Helmet } from 'react-helmet-async'
import { fetchDagensOkt, fetchRandomQuestions, fetchQuestionsByCategory, fetchQuestionsByIds } from '../services/questionService'
import { QuizEngine } from '../logic/quizEngine'
import type { Question } from '../services/supabase'
import type { QuizMode } from '../types/quiz.types'
import ProgressBar from './ProgressBar'
import QuestionCard from './QuestionCard'
import ResultScreen from './ResultScreen'
import ReviewMode from './ReviewMode'
import Timer from './Timer'
import { useImagePrefetch } from '../hooks/useImagePrefetch'
import { FOKUS_OKT, getWrongAnswers, getWrongAnswersCount, velgFokusOkt } from '../utils/wrongAnswersStore'
import { getKlare, ikkeFunnet, OKT, registrerSvar } from '../utils/repetisjon'
import { svakesteTema } from '../utils/nesteSteg'
import { logQuizAnswer } from "../services/supabase";
import { getSessionId } from "../utils/session";
import { trackEvent } from '../utils/analytics'
import { getQuizResults, getSeenQuestionIds, markQuestionSeen, recordQuizResult } from '../utils/progressStore'

interface QuizContainerProps {
    onReturnHome: () => void
    onQuizComplete: () => void
}

// Gyldige temaquiz-URL-er. Ruta godtok tidligere hvilken som helst streng, så Google
// rakk å indeksere /quiz/fareskilt, /quiz/underskilt, /quiz/forbudsskilt og
// /quiz/fart_og_plassering – alle på posisjon 35–64 med null klikk. Ukjente kategorier
// gir nå en ekte 404 med noindex i stedet for en tom side som svarer 200.
const GYLDIGE_QUIZ_KATEGORIER = ['vikeplikt', 'skilt', 'fartsregler', 'veimerking'] as const

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

type QuizSeoKey = 'root' | typeof GYLDIGE_QUIZ_KATEGORIER[number]

interface QuizSeoMetadata {
    title: string
    description: string
    heading: string
    intro?: string
}

const QUIZ_SEO: Record<QuizSeoKey, QuizSeoMetadata> = {
    root: {
        title: 'Gratis øvingsprøve klasse B – 45 spørsmål på 90 minutter',
        description: 'Ta en gratis øvingsprøve for klasse B med samme format som hos Statens vegvesen: 45 spørsmål, 90 minutter og maks 7 feil. Fasit og forklaring på hvert svar.',
        heading: 'Øvingsprøve for klasse B',
        intro: 'Du får 45 spørsmål og kan ha maks 7 feil. Etter hvert svar får du fasit og en forklaring.',
    },
    vikeplikt: {
        title: 'Vikeplikt-quiz – Øv til teoriprøven | Teori-test.no',
        description: 'Test kunnskapene dine om vikeplikt med 10 målrettede spørsmål. Gratis øving til teoriprøven for førerkort klasse B.',
        heading: 'Vikeplikt-quiz',
        intro: 'Test deg på 10 spørsmål om vikeplikt. Du får fasit og forklaring på hvert spørsmål.',
    },
    skilt: {
        title: 'Trafikkskilt-quiz – gratis skilttest med 10 spørsmål',
        description: 'Hvor godt kan du trafikkskiltene? Test deg med 10 tilfeldige spørsmål om skilt, med fasit og forklaringer. Gratis og uten registrering.',
        heading: 'Quiz om trafikkskilt',
        intro: 'Test deg på 10 spørsmål om norske trafikkskilt. Du får fasit og forklaring på hvert spørsmål.',
    },
    fartsregler: {
        title: 'Fartsregler-quiz – fart og plassering | Teori-test.no',
        description: 'Test deg på fartsgrenser, fartstilpasning, plassering, reaksjonstid og bremselengde. Gratis quiz for teoriprøven klasse B med fasit og forklaringer.',
        heading: 'Fartsregler-quiz: fart og plassering',
        intro: 'Test deg på 15 spørsmål om fart, plassering og bremselengde. Du får fasit og forklaring på hvert spørsmål.',
    },
    veimerking: {
        title: 'Veimerking-quiz – linjer og oppmerking | Teori-test.no',
        description: 'Test hva sperrelinje, varsellinje, vikelinje og annen vegoppmerking betyr. Gratis quiz for teoriprøven klasse B med fasit og forklaringer.',
        heading: 'Veimerking-quiz',
        intro: 'Test deg på 15 spørsmål om linjer og oppmerking. Du får fasit og forklaring på hvert spørsmål.',
    },
}

function QuizDocumentHead({ seo, canonicalUrl }: { seo: QuizSeoMetadata; canonicalUrl: string }) {
    return (
        <Helmet>
            <title>{seo.title}</title>
            <meta name="description" content={seo.description} />
            <link rel="canonical" href={canonicalUrl} />
        </Helmet>
    )
}

function QuizPageHeader({ seo, showIntro = false }: { seo: QuizSeoMetadata; showIntro?: boolean }) {
    return (
        <header className="quiz-page-header">
            <h1 className="quiz-page-heading">{seo.heading}</h1>
            {showIntro && seo.intro && <p className="quiz-page-intro">{seo.intro}</p>}
        </header>
    )
}


// Crawlbar tekst under quizen. Uten denne er quiz-sidene helt tomme for Google:
// /quiz/skilt rangerer på posisjon 7,7 med null tegn innhold, og de svakere
// quiz-sidene har ingenting å rangere på i det hele tatt. Vises likt for alle.
const QUIZ_INFO: Record<string, { tittel: string; tekst: string; lenker: { to: string; navn: string }[] }> = {
    skilt: {
        tittel: 'Om skilt-testen',
        tekst: 'Testen henter ti tilfeldige spørsmål om norske trafikkskilt – fareskilt, forbudsskilt, påbudsskilt og opplysningsskilt. Du får forklaring på hvert svar, og du kan ta testen så mange ganger du vil. Vil du lese deg opp først, finner du alle 250 skiltene med bilde og forklaring i skiltguiden.',
        lenker: [
            { to: '/trafikkskilt', navn: 'Skiltguiden – alle 250 skilt' },
            { to: '/trafikkskilt/skiltnummer', navn: 'Slå opp skilt på nummer' },
            { to: '/', navn: 'Gratis teoriprøve for bil – velg prøvetype' },
            { to: '/laeringsressurser/skilt/', navn: 'Trafikkskilt og skiltregler' },
        ],
    },
    vikeplikt: {
        tittel: 'Om vikeplikt-testen',
        tekst: 'Ti spørsmål om vikeplikt: høyreregelen, rundkjøring, gangfelt, buss fra holdeplass og vikepliktskiltene. Vikeplikt er et av temaene flest stryker på, så det er verdt å ta testen flere ganger.',
        // Spillet beholdes som lenke nummer to: GA4 viser 8m30s og 8,9 visninger
        // per bruker på det, klart høyest av alt innholdet.
        lenker: [
            { to: '/laeringsressurser/vikeplikt', navn: 'Vikeplikt – komplett guide' },
            { to: '/laeringsspill/vikeplikt', navn: 'Vikepliktspillet' },
        ],
    },
    fartsregler: {
        tittel: 'Om fartstesten',
        tekst: 'Spørsmål om fartsgrenser, plassering i kjørefelt, reaksjonstid og bremselengde. Regneoppgavene om stopplengde er blant de vanligste på teoriprøven.',
        // Bremselengde-siden dekker også reaksjonstid, så den lenken er droppet.
        lenker: [
            { to: '/laeringsressurser/fartsgrenser', navn: 'Fartsgrenser i Norge' },
            { to: '/laeringsressurser/bremselengde', navn: 'Bremselengde og stopplengde' },
        ],
    },
    veimerking: {
        tittel: 'Om veimerking-testen',
        tekst: 'Spørsmål om linjene i veibanen: sperrelinje, varsellinje, kombinert linje, kantlinje, vikelinje og sperreområde. Fargen og mønsteret avgjør hva du har lov til.',
        lenker: [
            { to: '/laeringsressurser/veimerking', navn: 'Veimerking forklart med bilder' },
            { to: '/laeringsspill/veimerking', navn: 'Veimerking-spillet' },
        ],
    },
}

function QuizReading({ kategori, completed = false }: { kategori?: string; completed?: boolean }) {
    if (kategori && !QUIZ_INFO[kategori.toLowerCase()]) return null
    if (completed) return <QuizInfo kategori={kategori} />
    return <details className="quiz-reading-disclosure">
        <summary>Om testen og videre lesing</summary>
        <QuizInfo kategori={kategori} />
    </details>
}

function QuizInfo({ kategori }: { kategori?: string }) {
    const info = kategori ? QUIZ_INFO[kategori.toLowerCase()] : undefined
    // V2 i SEO-revisjonen: /quiz/ er kjerneproduktet, men sendte bare «Laster spørsmål…»
    // til Google. Teksten under gir siden noe å rangere på (øvingsprøve klasse B,
    // 45 spørsmål) og bærer lenkene fra L8 videre til teoritentamen og faktasiden.
    if (!kategori) return (
        <section className="quiz-reading-links" aria-labelledby="om-ovingsproven" style={{ lineHeight: 1.65 }}>
            <h2 id="om-ovingsproven" style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 0.6rem' }}>Om øvingsprøven for klasse B</h2>
            <p style={{ margin: '0 0 0.8rem' }}>Teoriprøven for klasse B hos Statens vegvesen har 45 spørsmål, og du har 90 minutter på deg. Du består hvis du har maks 7 feil, altså minst 38 riktige svar. Den fulle prøven her bruker samme format, så du får øvd både på tempoet og på hvor mange feil du har råd til.</p>
            <p style={{ margin: '0 0 0.8rem' }}>Du kan øve på flere måter:</p>
            <ul style={{ margin: '0 0 0.8rem', paddingLeft: '1.25rem', listStyle: 'disc' }}>
                <li style={{ marginBottom: '0.25rem' }}><strong>Full prøve:</strong> 45 spørsmål og maks 7 feil, med valgfri tidtaker på 90 minutter.</li>
                <li style={{ marginBottom: '0.25rem' }}><strong>Ekspresstest:</strong> 10 tilfeldige spørsmål og maks 2 feil, når du bare har noen minutter.</li>
                <li style={{ marginBottom: '0.25rem' }}><strong>Tematester:</strong> 10 spørsmål om skilt eller vikeplikt.</li>
                <li style={{ marginBottom: '0.25rem' }}><strong>Feilsvarene dine:</strong> bare spørsmålene du har svart feil på tidligere, inntil ti om gangen.</li>
                <li style={{ marginBottom: '0.25rem' }}><strong>Øvingsøkt:</strong> 10 spørsmål med tidligere feilsvar, det svakeste temaet ditt og noen andre spørsmål. Du finner den i <Link to="/min-fremgang/">Min fremgang</Link>.</li>
            </ul>
            <p style={{ margin: '0 0 0.8rem' }}>Etter hvert svar får du fasit og en forklaring på hvorfor svaret er riktig eller feil. Etter testen får du en temaoversikt. Når du har besvart minst tre spørsmål i et tema og har feilsvar der, kan du få forslag til repetisjon. Prøvene er gratis, og du kan øve uten å lage konto.</p>
            <p style={{ margin: '0 0 0.8rem' }}>Vil du vite mer om formatet, kan du lese om <Link to="/laeringsressurser/teoritentamen/">gratis teoritentamen</Link> eller se <Link to="/laeringsressurser/teoriproven-bil/">pris, tid og krav for teoriprøven</Link> hos Statens vegvesen.</p>
        </section>
    )
    if (!info) return null
    return (
        <section style={{ maxWidth: '46rem', margin: '2.5rem auto 0', padding: '1.25rem 1.5rem', borderTop: '1px solid var(--color-border)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.6rem' }}>{info.tittel}</h2>
            <p style={{ color: 'var(--color-text-light)', lineHeight: 1.65, margin: '0 0 0.9rem' }}>{info.tekst}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem 1.1rem', fontSize: '0.95rem' }}>
                {info.lenker.map((l) => (
                    <Link key={l.to} to={l.to} style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'none' }}>
                        {l.navn}
                    </Link>
                ))}
            </div>
        </section>
    )
}

export default function QuizContainer({ onReturnHome, onQuizComplete }: QuizContainerProps) {
    const { category: rawCategory } = useParams()
    const publicCategory = rawCategory?.toLowerCase()
    const kjentKategori = !!publicCategory && GYLDIGE_QUIZ_KATEGORIER.includes(publicCategory as typeof GYLDIGE_QUIZ_KATEGORIER[number])
    const ukjentKategori = !!publicCategory && !kjentKategori
    // Den offentlige URL-en heter fartsregler, mens spørsmålsdatabasen fortsatt
    // bruker det interne kategorinavnet fart_og_plassering.
    const category = publicCategory === 'fartsregler' ? 'fart_og_plassering' : publicCategory
    const [searchParams] = useSearchParams()

    // Construct mode dynamically from URL params
    const modeParam = searchParams.get('mode')
    const timerParam = searchParams.get('timer') === 'true'

    // This runs on init to figure out what type of quiz we are taking based on URL
    const mode: QuizMode = (() => {
        if (category) {
            const isSkilt = category.toLowerCase() === 'skilt';
            const isVikeplikt = category.toLowerCase() === 'vikeplikt';
            
            return {
                name: isSkilt ? 'Skilttest' : (isVikeplikt ? 'Vikepliktstest' : `${category.charAt(0).toUpperCase() + category.slice(1)}-test`),
                questionCount: (isSkilt || isVikeplikt) ? 10 : 15,
                maxErrors: isSkilt ? 1 : (isVikeplikt ? 2 : 3),
                description: isSkilt ? '10 skilte spørsmål - Maks 1 feil' : (isVikeplikt ? '10 spørsmål – maks 2 feil' : `Øv på ${category} spørsmål`),
                category: category
            }
        } else if (modeParam === 'hurtig') {
            return {
                name: 'Ekspresstest',
                questionCount: 10,
                maxErrors: 2,
                description: '10 spørsmål - Maks 2 feil'
            }
        } else if (modeParam === 'fokus') {
            return {
                name: 'Feilsvar',
                questionCount: Math.min(FOKUS_OKT, getWrongAnswersCount()),
                maxErrors: 0,
                description: 'Øv på feil du har gjort',
                isFokusMode: true
            }
        }

        if (modeParam === 'okt') {
            return {
                name: OKT.navn,
                questionCount: OKT.antall,
                maxErrors: 2,
                description: 'Repetisjon og andre spørsmål',
                isDagensOkt: true
            }
        }

        // Direktebesøk på /quiz/ og lenker med mode=eksamen starter samme fullprøve.
        return {
            name: 'Full prøve',
            questionCount: 45,
            maxErrors: 7,
            description: '45 spørsmål - Maks 7 feil',
            timeLimitMinutes: 90,
            useTimer: timerParam,
            isExamMode: true
        }
    })()

    const [questions, setQuestions] = useState<Question[]>([])
    const [currentIndex, setCurrentIndex] = useState(0)
    const [engine] = useState(() => new QuizEngine(mode.maxErrors))
    const [showResults, setShowResults] = useState(false)
    const [showReview, setShowReview] = useState(false)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [startTime] = useState(() => Date.now())
    const [timeTaken, setTimeTaken] = useState<number>(0)
    const [showTimeWarning, setShowTimeWarning] = useState(false)
    const completionRecorded = useRef(false)
    const settFor = useRef(0)
    // Øvingsøkt: spørsmål som var feilsvar, og spørsmål som var rettet tidligere, da økten startet
    const foer = useRef({ feil: new Set<number>(), rettet: new Set<number>() })

    // 🚀 Prefetch next question's image for instant loading
    useImagePrefetch(questions, currentIndex, SUPABASE_URL)

    useEffect(() => {
        loadQuiz()
    }, [category, modeParam]) // Reload if URL params change

    async function loadQuiz() {
        try {
            completionRecorded.current = false
            setLoading(true)
            setError(null)
            console.log(`🚀 Starting ${mode.name}...`)

            let data: Question[]

            // Check if this is Fokus mode
            if (mode.isFokusMode) {
                // Bare de første: økten er kort, og databasen svarer på et begrenset antall om gangen.
                const wrongIds = getWrongAnswers().slice(0, 40)
                if (wrongIds.length === 0) {
                    setError('Du har ingen lagrede feilsvar å øve på nå.')
                    setLoading(false)
                    return
                }
                // Databasen svarer også med spørsmål som er slått av. De skal ikke vises.
                const funnet = (await fetchQuestionsByIds(wrongIds)).filter(q => (q as { is_active?: boolean }).is_active !== false)
                const { okt, mangler } = velgFokusOkt(wrongIds, funnet)
                mangler.forEach(id => ikkeFunnet(id))
                data = okt
                if (okt.length === 0) {
                    setError('Du har ingen lagrede feilsvar å øve på nå.')
                    setLoading(false)
                    return
                }
            } else if (mode.isDagensOkt) {
                const klare = getKlare()
                const { okt, mangler } = await fetchDagensOkt(klare, svakesteTema(getQuizResults())?.id, getSeenQuestionIds())
                mangler.forEach(id => ikkeFunnet(id))
                const feil = new Set(getWrongAnswers())
                foer.current = { feil, rettet: new Set(klare.filter(id => !feil.has(id))) }
                data = okt
            } else if (mode.category) {
                // Category filter (path param)
                data = await fetchQuestionsByCategory(mode.questionCount, mode.category)
            } else {
                // Random questions
                data = await fetchRandomQuestions(mode.questionCount, mode.isExamMode ? getSeenQuestionIds() : undefined)
            }

            const sett = getSeenQuestionIds()
            settFor.current = data.filter(q => sett.has(q.id)).length
            setQuestions(data)
            setLoading(false)

            // GA4: quiz started
            trackEvent('quiz_started', {
                quiz_name: mode.name,
                question_count: data.length,
            })

            console.log(`✅ ${mode.name} loaded successfully`)
        } catch (err) {
            console.error('❌ Failed to load quiz:', err)
            setError(err instanceof Error ? err.message : 'En ukjent feil oppstod')
            setLoading(false)
        }
    }

    function handleAnswer(answer: string) {
        if (completionRecorded.current || showResults) return
        const currentQuestion = questions[currentIndex]
        engine.recordAnswer(currentQuestion.id, answer)
        markQuestionSeen(currentQuestion.id)
        
        // Log answer to Supabase (fire-and-forget)
        logQuizAnswer({
            questionId: currentQuestion.id,
            topic: (currentQuestion as any).topic ?? currentQuestion.category ?? "ukjent",
            selectedAnswer: answer,
            correctAnswer: currentQuestion.correct_answer,
            isCorrect: answer === currentQuestion.correct_answer,
            sessionId: getSessionId(),
        });

        // Feilsvar lagres med en gang. Riktig svar på et gammelt feilsvar flytter det til repetisjon, også i vanlige prøver.
        registrerSvar(currentQuestion.id, answer === currentQuestion.correct_answer)

        if (currentIndex < questions.length - 1) {
            setCurrentIndex(prev => prev + 1)
        } else {
            completionRecorded.current = true
            const elapsed = Math.floor((Date.now() - startTime) / 1000)
            setTimeTaken(elapsed)

            // GA4: quiz completed (marker som key event i GA4-innstillingene)
            const finalResult = engine.calculateScore(questions)
            trackEvent('quiz_completed', {
                quiz_name: mode.name,
                question_count: questions.length,
                correct_count: finalResult.correctCount,
                passed: finalResult.passed,
                time_taken_seconds: elapsed,
            })
            trackEvent('test_completed', {
                test_type: publicCategory || (mode.isExamMode ? 'eksamen' : mode.isFokusMode ? 'fokus' : mode.isDagensOkt ? 'okt' : modeParam === 'hurtig' ? 'hurtig' : 'blandet'),
                score: finalResult.correctCount,
                question_count: questions.length,
                passed: finalResult.passed,
            })

            // «Min fremgang»: lagre resultatet lokalt
            recordQuizResult({
                name: mode.name,
                correct: finalResult.correctCount,
                total: questions.length,
                passed: finalResult.passed,
                temaer: finalResult.categoryBreakdown,
                ...mode.isExamMode && { ids: questions.map(q => q.id), settFor: settFor.current },
            })

            setShowResults(true)
            onQuizComplete()
        }
    }

    function handlePrevious() {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1)
        }
    }

    function handleRestart() {
        engine.reset()
        setCurrentIndex(0)
        setShowResults(false)
        setShowReview(false)
        loadQuiz()
    }

    function handleShowReview() {
        setShowReview(true)
    }

    function handleTimeUp() {
        // An expired, unfinished test does not count as test_completed.
        completionRecorded.current = true
        const elapsed = Math.floor((Date.now() - startTime) / 1000)
        setTimeTaken(elapsed)
        setShowResults(true)
    }

    function handleTimeWarning() {
        setShowTimeWarning(true)
        console.log('⏰ 5 minutes remaining!')
    }

    const seoKey: QuizSeoKey = kjentKategori
        ? publicCategory as typeof GYLDIGE_QUIZ_KATEGORIER[number]
        : 'root'
    const quizSeo = seoKey === 'root' && modeParam === 'hurtig' ? {
        title: 'Ekspresstest – 10 spørsmål | Teori-test.no',
        heading: 'Ekspresstest – 10 spørsmål',
        description: 'Ta en gratis ekspresstest med 10 spørsmål for klasse B. Maks 2 feil for å bestå øvingstesten. Du får fasit og forklaringer.',
    } : seoKey === 'root' && modeParam === 'okt' ? { ...QUIZ_SEO.root, heading: 'Øvingsøkt' } : seoKey === 'root' && modeParam === 'fokus' ? { ...QUIZ_SEO.root, heading: 'Øv på feilsvarene dine' } : QUIZ_SEO[seoKey]
    const canonicalUrl = `https://teori-test.no/quiz${publicCategory ? `/${publicCategory}` : ''}/`
    // Introen vises bare ved første spørsmål, så den ikke tar plass resten av quizen.
    const showRootIntro = !modeParam && currentIndex === 0 && !showResults

    if (ukjentKategori) return <NotFound />

    if (loading) {
        return (
            <div className="container">
                <QuizDocumentHead seo={quizSeo} canonicalUrl={canonicalUrl} />
                <QuizPageHeader seo={quizSeo} showIntro={showRootIntro} />
                <div className="loading" data-nosnippet="">
                    Laster spørsmål...
                </div>
                <QuizReading kategori={rawCategory} />
            </div>
        )
    }

    if (error) {
        return (
            <div className="container">
                <QuizDocumentHead seo={quizSeo} canonicalUrl={canonicalUrl} />
                <QuizPageHeader seo={quizSeo} showIntro={showRootIntro} />
                <div className="error">
                    <h2>Feil ved lasting av quiz</h2>
                    <p>{error}</p>
                    <button
                        className="button"
                        onClick={loadQuiz}
                        style={{ marginTop: 'var(--spacing-md)' }}
                    >
                        Prøv igjen
                    </button>
                </div>
            </div>
        )
    }

    if (showReview) {
        const incorrectAnswers = engine.getIncorrectAnswers(questions)
        return (
            <div className="container">
                <QuizDocumentHead seo={quizSeo} canonicalUrl={canonicalUrl} />
                <QuizPageHeader seo={quizSeo} showIntro={showRootIntro} />
                <ReviewMode incorrectAnswers={incorrectAnswers} onRestart={handleRestart} onBackToResults={() => setShowReview(false)} />
            </div>
        )
    }

    if (showResults) {
        const result = engine.calculateScore(questions)

        if (mode.useTimer && timeTaken > 0) {
            result.timeTaken = timeTaken
        }

        return (
            <div className="container">
                <QuizDocumentHead seo={quizSeo} canonicalUrl={canonicalUrl} />
                <QuizPageHeader seo={quizSeo} showIntro={showRootIntro} />
                <ResultScreen
                    result={result}
                    mode={mode}
                    fokusIgjen={mode.isFokusMode ? getWrongAnswersCount() : undefined}
                    okt={mode.isDagensOkt ? {
                        rettet: questions.filter(q => foer.current.feil.has(q.id) && engine.isAnswerCorrect(q.id, questions)).length,
                        husket: questions.filter(q => foer.current.rettet.has(q.id) && engine.isAnswerCorrect(q.id, questions)).length,
                    } : undefined}
                    onRestart={handleRestart}
                    onReview={handleShowReview}
                    onReturnHome={onReturnHome}
                />
                <QuizReading kategori={rawCategory} completed />
            </div>
        )
    }

    const currentQuestion = questions[currentIndex]
    const previousAnswer = engine.getAnswer(currentQuestion.id)

    return (
        <div className="container">
            <QuizDocumentHead seo={quizSeo} canonicalUrl={canonicalUrl} />
            <QuizPageHeader seo={quizSeo} showIntro={showRootIntro} />

            {mode.useTimer && mode.timeLimitMinutes && (
                <Timer
                    timeLimitMinutes={mode.timeLimitMinutes}
                    onTimeUp={handleTimeUp}
                    onTimeWarning={handleTimeWarning}
                />
            )}

            {showTimeWarning && (
                <div className="time-warning-notification">
                    ⏰ 5 minutter gjenstår!
                </div>
            )}

            <ProgressBar
                current={currentIndex + 1}
                total={questions.length}
            />

            <QuestionCard
                key={currentQuestion.id}
                question={currentQuestion}
                questionNumber={currentIndex + 1}
                totalQuestions={questions.length}
                onAnswer={handleAnswer}
                onPrevious={handlePrevious}
                previousAnswer={previousAnswer}
            />

            <QuizReading kategori={rawCategory} />
        </div>
    )
}
