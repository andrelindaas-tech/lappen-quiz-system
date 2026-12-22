// Nivå 6: Rekker du å stoppe? Bilen kjører, en sperring dukker opp, og eleven trykker «Brems».
// Spillet måler reaksjonstiden, regner ut stopplengden og viser om bilen stopper i tide.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import Link from '../InternalLink'
import type { Niva } from '../../data/stopplengdeNivaer'
import { meterTekst } from '../../lib/stopplengde'
import type { createGameAnalytics } from '../../utils/gameAnalytics'
import StoppVei, { Bil, Sperring, VEIMAL } from './StoppVei'
import { poeng, sammenlign, tidTilHindring, ventetid, vurderForsok, type Forsok } from './reaksjonLogikk'

type Fase = 'klar' | 'venter' | 'fare' | 'forTidlig' | 'resultat'

interface Props {
    niva: Niva
    antallNivaer: number
    analytics: ReturnType<typeof createGameAnalytics>
    onReaksjonstid: (sekunder: number) => void
    onFerdig: (riktig: number, totalt: number) => void
    onAvbryt: () => void
    /** Tekst i den første pillen. Standard: «Nivå x / y». */
    etikett?: string
    /** Teksten på avbryt-knappen. Standard: «Til nivåene». */
    tilbakeTekst?: string
}

const { W, H, X0, X1, VEI_TOPP, VEI_BUNN, BAKKE, BIL_SKALA, BIL_LENGDE } = VEIMAL
const sek = (s: number) => s.toLocaleString('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function KjoreScene({ fart, hindringM, kjortEtterFare, visHindring, tidMs }: {
    fart: number; hindringM: number; kjortEtterFare: number; visHindring: boolean; tidMs: number
}) {
    const id = useId().replace(/:/g, '')
    const maks = hindringM * 1.5
    const x = (m: number) => X0 + (m / maks) * (X1 - X0)
    const kjort = (tidMs / 1000) * (fart / 3.6)
    const forskyvning = kjort % 10
    const stikker = Array.from({ length: Math.ceil(maks / 10) + 4 }, (_, i) => i * 10 - 20 - forskyvning)
    const hindringPos = Math.max(0, hindringM - kjortEtterFare)
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="slv-kjoring" aria-hidden="true">
            <defs>
                <linearGradient id={`${id}-himmel`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" className="slv-himmel-topp" />
                    <stop offset="1" className="slv-himmel-bunn" />
                </linearGradient>
                <linearGradient id={`${id}-lakk`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" className="slv-lakk-lys" />
                    <stop offset="1" className="slv-lakk-mork" />
                </linearGradient>
            </defs>
            <rect x="0" y="0" width={W} height={VEI_TOPP} fill={`url(#${id}-himmel)`} />
            <path className="slv-as-bak" d={`M0 128 C 90 96 170 104 250 122 S 420 100 500 112 S 600 104 ${W} 116 L ${W} ${VEI_TOPP} L 0 ${VEI_TOPP} Z`} />
            <path className="slv-as" d={`M0 142 C 120 124 210 132 320 144 S 520 126 ${W} 138 L ${W} ${VEI_TOPP} L 0 ${VEI_TOPP} Z`} />
            <rect x="0" y={VEI_TOPP - 8} width={W} height="8" className="slv-gress" />
            {stikker.map((m, i) => (
                <g key={i} transform={`translate(${x(m)} ${VEI_TOPP - 2})`}>
                    <rect x="-1.5" y="-26" width="3" height="26" className="slv-stikk" />
                    <rect x="-1.5" y="-26" width="3" height="5" className="slv-stikk-topp" />
                </g>
            ))}
            <rect x="0" y={VEI_TOPP} width={W} height={VEI_BUNN - VEI_TOPP} className="slv-vei" />
            <line x1="0" y1={VEI_TOPP + 2} x2={W} y2={VEI_TOPP + 2} className="slv-kantlinje" />
            <line x1="0" y1={VEI_BUNN - 2} x2={W} y2={VEI_BUNN - 2} className="slv-kantlinje" />
            {visHindring && (
                <g transform={`translate(${x(hindringPos)} ${BAKKE + 2})`} className="slv-dukker-opp">
                    <Sperring />
                </g>
            )}
            <g transform={`translate(${x(0) - BIL_LENGDE} ${BAKKE}) scale(${BIL_SKALA})`}>
                <Bil hjulVinkel={kjort * 160} bremser={false} lakk={`url(#${id}-lakk)`} />
            </g>
            <text x={W - 12} y="24" textAnchor="end" className="slv-fartsmaler">{fart} km/t</text>
        </svg>
    )
}

export default function ReaksjonNiva({ niva, antallNivaer, analytics, onReaksjonstid, onFerdig, onAvbryt, etikett, tilbakeTekst = 'Til nivåene' }: Props) {
    const oppsett = niva.reaksjon!
    const [fart, setFart] = useState(oppsett.startfart)
    const [fase, setFase] = useState<Fase>('klar')
    const [forsok, setForsok] = useState<Forsok[]>([])
    const [tidMs, setTidMs] = useState(0)
    const [kjortEtterFare, setKjortEtterFare] = useState(0)

    const start = useRef(0)
    const fareTid = useRef<number | null>(null)
    const venteTimer = useRef<number | null>(null)
    const grenseTimer = useRef<number | null>(null)
    const grense = useRef(0)
    const raf = useRef<number | null>(null)
    const faseRef = useRef<Fase>('klar')
    const knapp = useRef<HTMLButtonElement>(null)
    faseRef.current = fase

    const stopp = () => {
        if (venteTimer.current !== null) window.clearTimeout(venteTimer.current)
        if (grenseTimer.current !== null) window.clearTimeout(grenseTimer.current)
        grenseTimer.current = null
        if (raf.current !== null) cancelAnimationFrame(raf.current)
        venteTimer.current = null
        raf.current = null
    }
    useEffect(() => stopp, [])

    const avslutt = useCallback((f: Forsok) => {
        stopp()
        setForsok(liste => [...liste, f])
        setFase('resultat')
        if (!f.ikkeBremset) {
            onReaksjonstid(f.reaksjonstidS)
            analytics.reactionTime({ niva: niva.nr, sekunder: f.reaksjonstidS })
        }
    }, [analytics, niva.nr, onReaksjonstid])

    const kjor = () => {
        stopp()
        fareTid.current = null
        setKjortEtterFare(0)
        setTidMs(0)
        setFase('venter')
        start.current = performance.now()
        grense.current = Math.min(oppsett.maksReaksjonS, tidTilHindring(fart, oppsett.hindringM))
        // Animasjonen går i requestAnimationFrame. Tidsgrensen ligger i en egen timer, så forsøket
        // avsluttes også om nettleseren pauser animasjonen.
        const tick = (now: number) => {
            setTidMs(now - start.current)
            if (faseRef.current === 'fare' && fareTid.current !== null) {
                setKjortEtterFare(Math.min(grense.current, Math.max(0, now - fareTid.current) / 1000) * (fart / 3.6))
            }
            raf.current = requestAnimationFrame(tick)
        }
        raf.current = requestAnimationFrame(tick)
        venteTimer.current = window.setTimeout(() => setFase('fare'), ventetid(oppsett.ventMinMs, oppsett.ventMaksMs))
    }

    const brems = useCallback(() => {
        const naa = performance.now()
        if (faseRef.current === 'venter') {
            stopp()
            setFase('forTidlig')
            return
        }
        if (faseRef.current !== 'fare' || fareTid.current === null) return
        // Avrundes til hundredeler én gang, så tekst, bilde og tabell viser de samme tallene.
        avslutt({ fart, reaksjonstidS: Math.max(0.01, Math.round((naa - fareTid.current) / 10) / 100) })
    }, [avslutt, fart])

    // Tiden måles fra sperringen legges inn på siden, rett før den tegnes på skjermen.
    // Nivået vises først etter et klikk, så komponenten blir aldri prerendret.
    useLayoutEffect(() => {
        if (fase !== 'fare') return
        fareTid.current = performance.now()
        grenseTimer.current = window.setTimeout(() => {
            if (faseRef.current === 'fare') avslutt({ fart, reaksjonstidS: grense.current, ikkeBremset: true })
        }, grense.current * 1000)
    }, [fase, avslutt, fart])

    // Brems-knappen får fokus når turen starter, så tastaturbrukere kan trykke med en gang.
    useEffect(() => {
        if (fase === 'venter') knapp.current?.focus({ preventScroll: true })
    }, [fase])

    // Mellomrom eller Enter bremser også når knappen ikke har fokus.
    useEffect(() => {
        if (fase !== 'venter' && fase !== 'fare') return
        const onKey = (e: KeyboardEvent) => {
            if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return
            e.preventDefault()
            brems()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [fase, brems])

    const siste = forsok[forsok.length - 1]
    const ferdig = forsok.length >= oppsett.forsok
    const riktig = poeng(forsok, oppsett.hindringM)
    const vurdering = siste && vurderForsok(siste.fart, siste.reaksjonstidS, oppsett.hindringM)
    const kjorer = fase === 'venter' || fase === 'fare'

    return (
        <section className="sls-spiller" aria-labelledby="sls-oppgave">
            <div className="sls-topp">
                <span className="sls-pille">{etikett ?? `Nivå ${niva.nr} / ${antallNivaer}`}</span>
                <span className="sls-pille sls-pille-lys">Forsøk {Math.min(forsok.length + (fase === 'resultat' ? 0 : 1), oppsett.forsok)} av {oppsett.forsok}</span>
                <span className="sls-poeng">{riktig} stopp i tide</span>
            </div>
            <div className="sls-framdrift" aria-hidden="true"><span style={{ width: `${(forsok.length / oppsett.forsok) * 100}%` }} /></div>

            <div className="sls-kort">
                <p className="sls-niva-navn">{niva.tittel}</p>
                <h2 id="sls-oppgave" className="sls-sporsmal">
                    {fase === 'resultat' ? 'Slik gikk det' : `En sperring dukker opp ${oppsett.hindringM} m foran bilen. Trykk Brems så fort du ser den.`}
                </h2>

                {fase === 'klar' && (
                    <div className="sls-fartsvalg" role="group" aria-label="Velg fart">
                        <span className="sls-fartsvalg-tittel">Fart</span>
                        {oppsett.farter.map(v => (
                            <button key={v} type="button" className="sls-chip" aria-pressed={v === fart} onClick={() => setFart(v)}>{v} km/t</button>
                        ))}
                    </div>
                )}

                {fase !== 'resultat' && (
                    <div className="slv sls-kjorescene">
                        <KjoreScene fart={fart} hindringM={oppsett.hindringM} kjortEtterFare={kjortEtterFare} visHindring={fase === 'fare'} tidMs={tidMs} />
                        <p className="slv-resultat" aria-live="assertive">
                            {fase === 'klar' && 'Trykk Kjør. Hold fingeren klar over Brems.'}
                            {fase === 'venter' && 'Kjør … følg med på veien.'}
                            {fase === 'fare' && 'Brems!'}
                            {fase === 'forTidlig' && 'For tidlig! Vent til sperringen dukker opp. Forsøket teller ikke.'}
                        </p>
                    </div>
                )}

                {fase !== 'resultat' && (
                    <div className="sls-knapper">
                        {kjorer ? (
                            <button
                                ref={knapp}
                                type="button"
                                className={`sls-knapp sls-brems${fase === 'fare' ? ' is-fare' : ''}`}
                                onPointerDown={e => { e.preventDefault(); brems() }}
                                onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') e.preventDefault() }}
                            >
                                Brems
                            </button>
                        ) : (
                            <button type="button" className="sls-knapp sls-primar sls-kjor" onClick={kjor}>{fase === 'forTidlig' ? 'Prøv igjen' : 'Kjør'}</button>
                        )}
                        {!kjorer && <button type="button" className="sls-knapp" onClick={onAvbryt}>{tilbakeTekst}</button>}
                    </div>
                )}

                {fase === 'resultat' && siste && vurdering && (
                    <>
                        <div className={`sls-svar${vurdering.iTide && !siste.ikkeBremset ? ' is-riktig' : ' is-feil'}`} aria-live="polite">
                            <p className="sls-svar-tittel">
                                {siste.ikkeBremset ? 'Du rakk ikke å bremse.' : vurdering.iTide ? `Stoppet i tide, ${meterTekst(vurdering.margin)} m før sperringen.` : 'Bilen rekker ikke å stoppe.'}
                            </p>
                            {!siste.ikkeBremset && (
                                <p>
                                    Reaksjonstiden din var <strong>{sek(siste.reaksjonstidS)} s</strong>. I {siste.fart} km/t kjørte bilen {meterTekst(vurdering.reaksjon)} m før du bremset.
                                    Bremselengden er {meterTekst(vurdering.brems)} m, så stopplengden blir {meterTekst(vurdering.stopp)} m.
                                </p>
                            )}
                            {(siste.ikkeBremset || !vurdering.iTide) && (
                                <p><Link to="/laeringsressurser/reaksjonstid/">Les om reaksjonstid</Link></p>
                            )}
                        </div>

                        {!siste.ikkeBremset && (
                            <StoppVei scene={{ fart: siste.fart, reaksjonstidS: siste.reaksjonstidS, hindringM: oppsett.hindringM }} spillKey={forsok.length} />
                        )}

                        {!siste.ikkeBremset && (
                            <div className="sls-sammenligning">
                                <p className="sls-sammenligning-tittel">Med samme reaksjonstid i andre farter</p>
                                <table>
                                    <thead><tr><th scope="col">Fart</th><th scope="col">Stopplengde</th><th scope="col">Stopper før {oppsett.hindringM} m?</th></tr></thead>
                                    <tbody>
                                        {sammenlign(siste.reaksjonstidS, oppsett.farter, oppsett.hindringM).map(r => (
                                            <tr key={r.fart} className={r.fart === siste.fart ? 'is-valgt' : undefined}>
                                                <td>{r.fart} km/t</td>
                                                <td>{meterTekst(r.stopp)} m</td>
                                                <td className={r.iTide ? 'is-ja' : 'is-nei'}>{r.iTide ? 'Ja' : 'Nei'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {!ferdig && (
                            <div className="sls-fartsvalg" role="group" aria-label="Velg fart for neste forsøk">
                                <span className="sls-fartsvalg-tittel">Fart neste gang</span>
                                {oppsett.farter.map(v => (
                                    <button key={v} type="button" className="sls-chip" aria-pressed={v === fart} onClick={() => setFart(v)}>{v} km/t</button>
                                ))}
                            </div>
                        )}

                        <div className="sls-knapper">
                            {ferdig ? (
                                <button type="button" className="sls-knapp sls-primar" onClick={() => onFerdig(riktig, oppsett.forsok)}>Se resultatet</button>
                            ) : (
                                <button type="button" className="sls-knapp sls-primar sls-kjor" onClick={kjor}>Neste forsøk</button>
                            )}
                            <button type="button" className="sls-knapp" onClick={onAvbryt}>{tilbakeTekst}</button>
                        </div>
                    </>
                )}

                <p className="sls-hjelp sls-notis">
                    På skjermen vet du at noe skal skje. I trafikken må du også oppdage faren, og da er reaksjonstiden ofte rundt 1 sekund eller mer.
                    Målingen kan også påvirkes av skjermen og enheten. Reaksjonstidene lagres bare i denne nettleseren.
                </p>
            </div>
        </section>
    )
}
