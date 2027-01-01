// Action Layer: Result Screen Component
import { useEffect } from 'react'
import CategoryResult from './CategoryResult'
import TipsLinje from './TipsLinje'
import KlarMaaler from './KlarMaaler'
import { getQuizResults } from '../utils/progressStore'
import confetti from 'canvas-confetti'
import { useCountUp } from '../hooks/useCountUp'
import type { QuizResult } from '../logic/quizEngine'
import type { QuizMode } from '../types/quiz.types'

interface ResultScreenProps {
    result: QuizResult
    questionIds?: number[]
    preview?: boolean
    mode: QuizMode
    /** Antall feilsvar som fortsatt er lagret etter en økt med feilsvar */
    fokusIgjen?: number
    /** Bare etter dagens økt */
    okt?: { rettet: number; husket: number }
    onRestart: () => void
    onReview: () => void
    onReturnHome: () => void
}

export default function ResultScreen({ result, mode, fokusIgjen = result.errors, okt, onRestart, onReview, onReturnHome }: ResultScreenProps) {
    const isFokusCleared = Boolean(mode.isFokusMode) && result.passed && result.errors === 0 && fokusIgjen === 0

    // Celebrate only the concrete achievement of clearing all saved Fokus questions.
    useEffect(() => {
        if (isFokusCleared) {
            // Celebrate!
            const duration = 3000
            const end = Date.now() + duration

            const frame = () => {
                confetti({
                    particleCount: 3,
                    angle: 60,
                    spread: 55,
                    origin: { x: 0 },
                    colors: ['#2dd4bf', '#f59e0b', '#38bdf8']
                })
                confetti({
                    particleCount: 3,
                    angle: 120,
                    spread: 55,
                    origin: { x: 1 },
                    colors: ['#2dd4bf', '#f59e0b', '#38bdf8']
                })

                if (Date.now() < end) {
                    requestAnimationFrame(frame)
                }
            }

            frame()
        }
    }, [isFokusCleared])

    // Ubesvarte teller som feil, men bare feilsvarene lagres.
    const lagredeFeil = result.errors - (result.unanswered ?? 0)
    const requiredCorrect = Math.max(0, result.totalCount - result.maxErrors)
    const thresholdPercent = result.totalCount ? requiredCorrect / result.totalCount * 100 : 0
    const errorReference = result.errors === 1 ? 'det ene feilsvaret' : `de ${result.errors} feilsvarene`
    const resultSummary = okt
        ? `Du svarte riktig på ${result.correctCount} av ${result.totalCount} spørsmål.${okt.husket ? ` Du husket ${okt.husket} du har rettet tidligere.` : ''}`
        : isFokusCleared
        ? 'Du svarte riktig på alle spørsmålene og har ingen feilsvar igjen.'
        : result.unanswered
            ? `Du svarte riktig på ${result.correctCount} av ${result.totalCount} spørsmål. ${result.unanswered} ble ikke besvart. Se gjennom feil og ubesvarte før du øver videre.`
        : result.errors === 0
            ? `Du svarte riktig på alle ${result.totalCount} spørsmål i denne testen.`
            : `Du svarte riktig på ${result.correctCount} av ${result.totalCount} spørsmål. Se gjennom ${errorReference}${mode.isFokusMode ? '.' : `, og ta en ny ${mode.name === 'Ekspresstest' ? 'ekspresstest' : 'test'}.`}`

    const seFeilForst = result.errors > 0 && (!result.passed || Boolean(okt))
    // Bare markøren animeres; resultatet skal være riktig fra første visning.
    const animPercentage = useCountUp(result.percentage)

    return (
        <div className="result-screen">
            <h2 className="result-status">
                {okt ? 'Økten er ferdig' : mode.isFokusMode ? 'Resultat' : result.passed ? 'Bestått på denne øvingstesten' : 'Ikke bestått på denne øvingstesten'}
            </h2>

            {!okt && !mode.isFokusMode && <p className="result-mode-name">{mode.name}</p>}
            {!mode.isFokusMode && !okt && <p>{result.errors} feil · Maks {result.maxErrors} feil</p>}

            <p style={{ color: 'var(--color-text-light)', marginBottom: 'var(--spacing-xl)' }}>
                {resultSummary}
            </p>
            {okt && okt.rettet > 0 && <p style={{ margin: '-1rem 0 var(--spacing-xl)' }}>
                <strong>Du rettet {okt.rettet} feilsvar.</strong> {okt.rettet === 1 ? 'Det kan komme igjen i en senere økt, så du ser om du husker det.' : 'De kan komme igjen i en senere økt, så du ser om du husker dem.'}
            </p>}

            <div className="score-bar-container" style={{ margin: 'var(--spacing-lg) 0 var(--spacing-xl) 0', width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1rem', fontWeight: 600 }}>
                    <span style={{ color: 'var(--color-text)' }}>Riktige svar: {result.correctCount} av {result.totalCount}</span>
                    <span style={{ color: 'var(--color-primary)' }}>{result.percentage}%</span>
                </div>
                <div style={{ position: 'relative', width: '100%', height: '14px', background: 'linear-gradient(to right, #E24B4A 0%, #EF9F27 40%, #97C459 70%, #1D9E75 100%)', borderRadius: '7px' }}>
                    {!mode.isFokusMode && !okt && <div aria-hidden="true" style={{ position: 'absolute', left: `${thresholdPercent}%`, top: '-4px', height: '22px', borderLeft: '2px dashed var(--color-text)' }} />}
                    <div style={{ position: 'absolute', left: `${animPercentage}%`, transform: 'translateX(-50%)', top: '-3px', width: '3px', height: '20px', backgroundColor: 'var(--color-text)', borderRadius: '1.5px', border: '1px solid var(--color-bg)', boxShadow: 'var(--shadow-sm)' }} />
                </div>
                {mode.isFokusMode && <span style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>{fokusIgjen} feilsvar igjen</span>}
            </div>

            {/* Neste steg står øverst, der eleven ser det med en gang. */}
            <div className="result-actions">
                {seFeilForst && <button className="button" onClick={onReview}>{result.unanswered ? 'Se feil og ubesvarte' : 'Se feilsvarene'} ({result.errors})</button>}
                {/* Når alle feilsvar er rettet, er det ingenting igjen å øve på. */}
                {isFokusCleared ? <a className="button" href="/quiz/?mode=eksamen">Ta en full prøve</a> : <button
                    className={seFeilForst ? 'button button-secondary' : 'button'}
                    onClick={onRestart}
                >
                    {okt ? 'Ta en økt til' : mode.isFokusMode ? 'Fortsett med feilsvarene' : mode.isExamMode ? 'Ta en ny prøve' : 'Ta testen på nytt'}
                </button>}

                {okt && <a className="button button-secondary" style={{ textDecoration: 'none' }} href="/min-fremgang/">Se Min fremgang</a>}

                {!seFeilForst && result.errors > 0 && (
                    <button
                        className="button button-secondary"
                        onClick={onReview}
                    >
                        {result.unanswered ? 'Se feil og ubesvarte' : 'Se feilsvarene'} ({result.errors})
                    </button>
                )}
            </div>

            {/* Etter en full prøve står forbeholdet i måleren. */}
            {!mode.isExamMode && !okt && <p className="category-result-note">Bestått her er ingen garanti for å bestå teoriprøven hos Statens vegvesen.</p>}

            {Boolean(result.unanswered) && <p>{result.unanswered} spørsmål ble ikke besvart. De teller som feil i totalscoren.</p>}
            {result.timeTaken !== undefined && <div className="result-details">
                    <div className="result-stat">
                        <span className="result-stat-label">Tid brukt:</span>
                        <span className="result-stat-value">
                            {Math.floor(result.timeTaken / 60)}m {result.timeTaken % 60}s
                            {mode.timeLimitMinutes && ` / ${mode.timeLimitMinutes}m`}
                        </span>
                    </div>
            </div>}

            {mode.isExamMode && <div className="klar-ramme"><KlarMaaler results={getQuizResults()} knapp={false} /></div>}

            <CategoryResult breakdown={result.categoryBreakdown} unanswered={result.unanswered} onReview={onReview} />

            {/* Neste steg: spill + Min fremgang (synliggjør retention-flatene der motivasjonen er høyest) */}
            <div style={{ margin: 'var(--spacing-xl) 0', padding: 'var(--spacing-md) var(--spacing-lg)', borderRadius: '12px', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', textAlign: 'left' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--color-text)' }}>Hva nå?</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-light)', margin: '0 0 0.35rem 0' }}>
                    {okt ? (result.errors > 0 ? 'Feilsvarene er lagret, og kommer igjen i en senere økt.' : 'Bra jobbet! Ta en økt til, eller prøv en full prøve.')
                        : isFokusCleared ? 'Alle feilsvarene er rettet. De kan dukke opp igjen senere, så du ser om du husker dem.'
                        : mode.isFokusMode && result.errors === 0 ? `Bra jobbet! Du har ${fokusIgjen} feilsvar igjen. Ta flere nå, eller fortsett i morgen.`
                        : lagredeFeil > 0 ? 'Feilsvarene dine er lagret. Prøv dem igjen i morgen, og se hva du husker.'
                        : result.errors > 0 ? 'Se gjennom spørsmålene du ikke svarte på, og ta en ny test.' : 'Ta en ny test med andre spørsmål, eller velg et annet tema for å øve bredere.'}
                </p>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-light)', margin: 0 }}>
                    Se utviklingen din over tid i{' '}
                    <a href="/min-fremgang/" style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'none' }}>Min fremgang</a>
                    {' '}— lagres kun lokalt på din enhet.
                </p>
                <div style={{ marginTop: '0.75rem' }}><TipsLinje sted="resultat" /></div>
            </div>

            <div className="result-actions">
                <button
                    className="button button-secondary"
                    onClick={onReturnHome}
                >
                    Tilbake til start
                </button>
            </div>
        </div>
    )
}
