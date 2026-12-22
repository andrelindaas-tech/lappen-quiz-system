// /laeringsspill/stopplengde: fire korte spill om stopplengde med rekord og felles toppliste.
// Første opptegning viser alltid spilloversikten uten rekorder, både på server og klient.
// Lagrede rekorder og topplisten leses først i nettleseren.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { ChevronDown, Gauge, Hand, SlidersHorizontal, Zap } from 'lucide-react'
import { konfetti as confetti } from '../utils/konfetti'
import Link from './InternalLink'
import { NIVAER } from '../data/stopplengdeNivaer'
import { meterTekst, reaksjonslengdeNoyaktig } from '../lib/stopplengde'
import { createGameAnalytics } from '../utils/gameAnalytics'
import {
    lagreFremgang, leggTilReaksjonstid, lesFremgang, median, oppdaterRekord, tomFremgang,
    type StopplengdeFremgang,
} from '../utils/stopplengdeFremgang'
import AnslagNiva from './stopplengde/AnslagNiva'
import ReaksjonNiva from './stopplengde/ReaksjonNiva'
import Lynrunde, { LYN_ANTALL, LYN_MAKS_BONUS, LYN_SEKUNDER } from './stopplengde/Lynrunde'
import Toppliste from './stopplengde/Toppliste'
import FartOgBremselengde from './stopplengde/FartOgBremselengde'
import './stopplengde/Stopplengdespill.css'

export const SEO_TITTEL = 'Stopplengde-spill: rekker du å stoppe? Test reaksjonstiden'
export const SEO_BESKRIVELSE = 'Fire korte spill om stopplengde: test reaksjonstiden, gjett stopplengden, regn ut bremselengden i ny fart og ta en lynrunde. Med toppliste og forklaringer.'

/** Lenke som åpner det kjente glidebryterspillet direkte. */
export const GLIDEBRYTER_PARAM = 'glidebryter'
export const GLIDEBRYTER_LENKE = `/laeringsspill/stopplengde/?spill=${GLIDEBRYTER_PARAM}`

const REAKSJON = NIVAER.find(n => n.type === 'reaksjon')!
/** Farten som brukes for å vise hva reaksjonstiden betyr på veien. */
const EKSEMPELFART = 80
/** Minst så mange gyldige forsøk før en runde Brems! kan sendes til topplisten. */
const MIN_GYLDIGE_FORSOK = 3

type SpillId = 'brems' | 'gjett' | 'lyn' | 'fart'
const SPILLNR: Record<SpillId, number> = { brems: 1, gjett: 2, lyn: 3, fart: 4 }

type Visning =
    | { type: 'oversikt' }
    | { type: 'brems'; runde: number }
    | { type: 'gjett'; runde: number }
    | { type: 'fart'; runde: number }
    | { type: 'lyn'; runde: number; resultat?: { poeng: number; riktige: number; nyRekord: boolean } }
    | { type: 'bremsResultat'; median: number | null; iTide: number; totalt: number; nyRekord: boolean }
    | { type: 'gjettResultat'; riktig: number; totalt: number; nyRekord: boolean }
    | { type: 'fartResultat'; riktig: number; totalt: number; nyRekord: boolean }

export const formaterSekunder = (s: number) => `${s.toLocaleString('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`
export const formaterPoeng = (p: number) => `${Math.round(p)} p`

/** Topplisten godtar median reaksjonstid mellom 0,15 og 1,5 sekunder (samme grense som i databasen). */
export const kanSendesBrems = (s: number | null, gyldige: number) => s !== null && gyldige >= MIN_GYLDIGE_FORSOK && s >= 0.15 && s <= 1.5

export default function StoppingDistanceChallenge() {
    const [fremgang, setFremgang] = useState<StopplengdeFremgang>(tomFremgang)
    const [visning, setVisning] = useState<Visning>({ type: 'oversikt' })
    const analytics = useRef(createGameAnalytics('stopplengde'))
    const toppRef = useRef<HTMLDivElement>(null)
    /** Reaksjonstidene i runden som pågår i Brems!. */
    const rundeTider = useRef<number[]>([])

    useEffect(() => {
        setFremgang(lesFremgang())
        analytics.current.view(4)
        // ?spill=glidebryter åpner det kjente spillet med en gang. Leses først etter hydrering.
        try {
            if (new URLSearchParams(window.location.search).get('spill') === GLIDEBRYTER_PARAM) {
                analytics.current.start(3)
                analytics.current.levelStarted(SPILLNR.gjett)
                setVisning({ type: 'gjett', runde: 1 })
            }
        } catch {
            // Uten tilgang til adressen vises oversikten som vanlig.
        }
    }, [])

    const tilToppen = () => {
        if (typeof window === 'undefined') return
        requestAnimationFrame(() => toppRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
    }

    const start = (spill: SpillId) => {
        analytics.current.start(4)
        analytics.current.levelStarted(SPILLNR[spill])
        rundeTider.current = []
        setVisning(v => {
            const runde = ('runde' in v ? v.runde : 0) + 1
            return { type: spill, runde }
        })
        tilToppen()
    }

    const tilOversikt = () => {
        setVisning({ type: 'oversikt' })
        tilToppen()
    }

    /** Lagrer rekorden og returnerer om det ble ny rekord. */
    const rekord = (oppdater: (f: StopplengdeFremgang) => { fremgang: StopplengdeFremgang; nyRekord: boolean }) => {
        const r = oppdater(fremgang)
        if (r.nyRekord) {
            setFremgang(r.fremgang)
            lagreFremgang(r.fremgang)
            try {
                confetti({ particleCount: 80, spread: 65, origin: { y: 0.6 }, colors: ['#0d9488', '#2dd4bf', '#f59e0b'] })
            } catch {
                // Konfetti er pynt.
            }
        }
        return r.nyRekord
    }

    const lagreReaksjonstid = useCallback((sekunder: number) => {
        rundeTider.current = [...rundeTider.current, sekunder]
        setFremgang(f => {
            const ny = leggTilReaksjonstid(f, sekunder)
            lagreFremgang(ny)
            return ny
        })
    }, [])

    const bremsFerdig = (iTide: number, totalt: number) => {
        const m = median(rundeTider.current)
        const gyldig = kanSendesBrems(m, rundeTider.current.length)
        const nyRekord = gyldig && m !== null ? rekord(f => oppdaterRekord(f, 'brems', Math.round(m * 100) / 100)) : false
        analytics.current.levelCompleted({ niva: SPILLNR.brems, riktig: iTide, totalt })
        analytics.current.complete({ score: iTide, total: totalt })
        setVisning({ type: 'bremsResultat', median: gyldig ? Math.round(m! * 100) / 100 : null, iTide, totalt, nyRekord })
        tilToppen()
    }

    const gjettFerdig = (riktig: number, totalt: number) => {
        const nyRekord = riktig > 0 && rekord(f => oppdaterRekord(f, 'gjett', { riktig, totalt }))
        analytics.current.levelCompleted({ niva: SPILLNR.gjett, riktig, totalt })
        setVisning({ type: 'gjettResultat', riktig, totalt, nyRekord })
        tilToppen()
    }

    const fartFerdig = (riktig: number, totalt: number) => {
        // 0 riktige er ingen rekord å feire.
        const nyRekord = riktig > 0 && rekord(f => oppdaterRekord(f, 'fart', { riktig, totalt }))
        analytics.current.levelCompleted({ niva: SPILLNR.fart, riktig, totalt })
        setVisning({ type: 'fartResultat', riktig, totalt, nyRekord })
        tilToppen()
    }

    const lynFerdig = (poeng: number, riktige: number) => {
        const nyRekord = rekord(f => oppdaterRekord(f, 'lynrunde', poeng))
        analytics.current.levelCompleted({ niva: SPILLNR.lyn, riktig: riktige, totalt: LYN_ANTALL })
        analytics.current.complete({ score: poeng, total: LYN_ANTALL * 10 + LYN_MAKS_BONUS })
        setVisning(v => (v.type === 'lyn' ? { ...v, resultat: { poeng, riktige, nyRekord } } : v))
        tilToppen()
    }

    const r = fremgang.rekorder ?? {}
    const kort: { id: SpillId; tittel: string; tekst: string; ikon: typeof Hand; rekord: string | null; topp?: boolean }[] = [
        { id: 'brems', tittel: 'Brems!', tekst: 'En sperring dukker opp. Trykk Brems så fort du kan.', ikon: Hand, rekord: r.brems !== undefined ? formaterSekunder(r.brems) : null, topp: true },
        { id: 'gjett', tittel: 'Gjett stopplengden', tekst: 'Det kjente spillet: dra glidebryteren dit du tror bilen stopper.', ikon: SlidersHorizontal, rekord: r.gjett ? `${r.gjett.riktig} av ${r.gjett.totalt}` : null },
        { id: 'fart', tittel: 'Fart og bremselengde', tekst: 'Hva skjer med bremselengden når farten endres? Fra lette til middels oppgaver.', ikon: Gauge, rekord: r.fart ? `${r.fart.riktig} av ${r.fart.totalt}` : null },
        { id: 'lyn', tittel: 'Lynrunde', tekst: `${LYN_ANTALL} spørsmål på ${LYN_SEKUNDER} sekunder.`, ikon: Zap, rekord: r.lynrunde !== undefined ? formaterPoeng(r.lynrunde) : null, topp: true },
    ]

    return (
        <div className="sls" ref={toppRef}>
            <Helmet>
                <title>{SEO_TITTEL}</title>
                <meta name="description" content={SEO_BESKRIVELSE} />
                <meta property="og:title" content={SEO_TITTEL} />
                <meta property="og:description" content={SEO_BESKRIVELSE} />
                <script type="application/ld+json">
                    {JSON.stringify({
                        '@context': 'https://schema.org',
                        '@type': 'VideoGame',
                        name: 'Rekker du å stoppe? Stopplengde-spill',
                        url: 'https://teori-test.no/laeringsspill/stopplengde/',
                        description: 'Fire korte læringsspill om reaksjonslengde, bremselengde og stopplengde: reaksjonstest, glidebryterspill, regneoppgaver med fart og bremselengde og lynrunde. Laget for teoriprøven klasse B.',
                        genre: 'Educational',
                        gamePlatform: 'Web browser',
                        applicationCategory: 'Game',
                        isAccessibleForFree: true,
                        inLanguage: 'nb',
                    })}
                </script>
                <script type="application/ld+json">
                    {JSON.stringify({
                        '@context': 'https://schema.org',
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                            { '@type': 'ListItem', position: 1, name: 'Læringsspill', item: 'https://teori-test.no/laeringsspill/' },
                            { '@type': 'ListItem', position: 2, name: 'Stopplengde-spill' },
                        ],
                    })}
                </script>
            </Helmet>

            <nav className="sls-brodsmule" aria-label="Brødsmulesti">
                <Link to="/laeringsspill/">Læringsspill</Link>
                <span aria-hidden="true">/</span>
                <span>Stopplengde</span>
            </nav>

            <header className="sls-hode">
                <p className="sls-eyebrow">Gratis læringsspill for klasse B</p>
                <h1>Rekker du å stoppe?</h1>
                <p className="sls-intro">Fire korte spill om stopplengde. Velg ett og slå rekorden din.</p>
            </header>

            {visning.type === 'oversikt' && (
                <ul className="sls-spillkort" aria-label="Spill">
                    {kort.map(k => (
                        <li key={k.id}>
                            <button type="button" className={`sls-spill sls-spill-${k.id}`} onClick={() => start(k.id)}>
                                <span className="sls-spill-ikon" aria-hidden="true"><k.ikon size={24} /></span>
                                <span className="sls-spill-tekst">
                                    <span className="sls-spill-tittel">{k.tittel}</span>
                                    <span className="sls-spill-kort">{k.tekst}</span>
                                    {k.topp && <span className="sls-spill-merke">Med toppliste</span>}
                                </span>
                                <span className="sls-spill-rekord">
                                    <span>Din rekord</span>
                                    <strong>{k.rekord ?? '–'}</strong>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {visning.type === 'brems' && (
                <ReaksjonNiva
                    key={visning.runde}
                    niva={REAKSJON}
                    antallNivaer={0}
                    etikett="Brems!"
                    tilbakeTekst="Til spillene"
                    analytics={analytics.current}
                    onReaksjonstid={lagreReaksjonstid}
                    onFerdig={bremsFerdig}
                    onAvbryt={tilOversikt}
                />
            )}

            {visning.type === 'gjett' && (
                <div className="sls-anslag">
                    <div className="sls-topp">
                        <span className="sls-pille">Gjett stopplengden</span>
                        <button type="button" className="sls-knapp sls-knapp-liten" onClick={tilOversikt}>Til spillene</button>
                    </div>
                    <AnslagNiva key={visning.runde} analytics={analytics.current} onFerdig={gjettFerdig} />
                </div>
            )}

            {visning.type === 'fart' && (
                <FartOgBremselengde key={visning.runde} onFerdig={fartFerdig} onAvbryt={tilOversikt} />
            )}

            {visning.type === 'fartResultat' && (
                <section className="sls-kort sls-resultat" aria-live="polite">
                    <p className="sls-niva-navn">Fart og bremselengde</p>
                    <p className="sls-resultat-stort">{visning.riktig} av {visning.totalt}</p>
                    <p className="sls-resultat-etikett">riktige svar</p>
                    {visning.nyRekord && <p className="sls-rekord-merke">Ny rekord!</p>}
                    <p className="sls-laerepunkt">Bremselengden følger farten i andre: dobbel fart gir fire ganger så lang bremselengde. Reaksjonslengden følger farten rett fram.</p>
                    <div className="sls-knapper">
                        <button type="button" className="sls-knapp sls-primar" onClick={() => start('fart')}>Prøv igjen</button>
                        <button type="button" className="sls-knapp" onClick={() => start('lyn')}>Neste spill</button>
                        <button type="button" className="sls-knapp" onClick={tilOversikt}>Til spillene</button>
                    </div>
                </section>
            )}

            {visning.type === 'bremsResultat' && (
                <section className="sls-kort sls-resultat" aria-live="polite">
                    <p className="sls-niva-navn">Brems!</p>
                    {visning.median !== null ? (
                        <>
                            <p className="sls-resultat-etikett">Reaksjonstiden din (midtverdien)</p>
                            <p className="sls-resultat-stort">{formaterSekunder(visning.median)}</p>
                            {visning.nyRekord && <p className="sls-rekord-merke">Ny rekord!</p>}
                            <p className="sls-resultat-etikett">I {EKSEMPELFART} km/t rullet bilen</p>
                            <p className="sls-resultat-middels">{meterTekst(reaksjonslengdeNoyaktig(EKSEMPELFART, visning.median))} meter</p>
                            <p className="sls-resultat-etikett">før du rakk å bremse</p>
                            <p className="sls-laerepunkt">
                                Det er reaksjonslengden. Teoriprøven regner med omtrent 1 sekund: ({EKSEMPELFART} ÷ 10) × 3 = {(EKSEMPELFART / 10) * 3} meter.
                                I trafikken må du også oppdage faren, så reaksjonstiden blir lengre enn på skjermen.
                            </p>
                        </>
                    ) : (
                        <p>Du bremset ikke i tide i nok av forsøkene til at vi kan regne ut reaksjonstiden din. Prøv en runde til.</p>
                    )}
                    <p className="sls-resultat-tall">{visning.iTide} av {visning.totalt} stopp i tide</p>
                    <div className="sls-knapper">
                        <button type="button" className="sls-knapp sls-primar" onClick={() => start('brems')}>Prøv igjen</button>
                        <button type="button" className="sls-knapp" onClick={() => start('lyn')}>Neste spill</button>
                        <button type="button" className="sls-knapp" onClick={tilOversikt}>Til spillene</button>
                    </div>
                    <Toppliste spill="brems" resultat={visning.median ?? undefined} formater={formaterSekunder} />
                </section>
            )}

            {visning.type === 'gjettResultat' && (
                <section className="sls-kort sls-resultat" aria-live="polite">
                    <p className="sls-niva-navn">Gjett stopplengden</p>
                    <p className="sls-resultat-stort">{visning.riktig} av {visning.totalt}</p>
                    <p className="sls-resultat-etikett">riktige anslag</p>
                    {visning.nyRekord && <p className="sls-rekord-merke">Ny rekord!</p>}
                    <p className="sls-laerepunkt">Dobbel fart gir fire ganger så lang bremselengde. Derfor bommer mange mest i høy fart.</p>
                    <div className="sls-knapper">
                        <button type="button" className="sls-knapp sls-primar" onClick={() => start('gjett')}>Prøv igjen</button>
                        <button type="button" className="sls-knapp" onClick={() => start('brems')}>Neste spill</button>
                        <button type="button" className="sls-knapp" onClick={tilOversikt}>Til spillene</button>
                    </div>
                </section>
            )}

            {visning.type === 'lyn' && (
                <>
                    {visning.resultat && (
                        <section className="sls-kort sls-resultat" aria-live="polite">
                            <p className="sls-niva-navn">Lynrunde</p>
                            <p className="sls-resultat-stort">{formaterPoeng(visning.resultat.poeng)}</p>
                            <p className="sls-resultat-etikett">{visning.resultat.riktige} av {LYN_ANTALL} riktige{visning.resultat.poeng > visning.resultat.riktige * 10 ? ', pluss poeng for tiden du hadde igjen' : ''}</p>
                            {visning.resultat.nyRekord && <p className="sls-rekord-merke">Ny rekord!</p>}
                            <div className="sls-knapper">
                                <button type="button" className="sls-knapp sls-primar" onClick={() => start('lyn')}>Prøv igjen</button>
                                <button type="button" className="sls-knapp" onClick={() => start('gjett')}>Neste spill</button>
                                <button type="button" className="sls-knapp" onClick={tilOversikt}>Til spillene</button>
                            </div>
                            <Toppliste spill="lynrunde" resultat={visning.resultat.poeng} formater={formaterPoeng} />
                        </section>
                    )}
                    <Lynrunde key={visning.runde} onFerdig={lynFerdig} onAvbryt={tilOversikt} />
                </>
            )}

            {visning.type === 'oversikt' && (
                <section className="sls-toppliste-oversikt" aria-label="Topplister">
                    <Toppliste spill="brems" formater={formaterSekunder} tittel="Raskest i Brems!" />
                    <Toppliste spill="lynrunde" formater={formaterPoeng} tittel="Flest poeng i Lynrunden" />
                </section>
            )}

            <details className="sls-laering">
                <summary>Slik regner du stopplengde <ChevronDown size={18} aria-hidden="true" /></summary>
                <p>Stopplengden er reaksjonslengden pluss bremselengden.</p>
                <ul>
                    <li><strong>Reaksjonslengde:</strong> (fart ÷ 10) × 3. I 80 km/t blir det 24 meter.</li>
                    <li><strong>Bremselengde på tørr vei:</strong> (fart ÷ 10) × (fart ÷ 10) ÷ 2. I 80 km/t blir det 32 meter.</li>
                    <li><strong>Oppgir oppgaven en reaksjonstid,</strong> regner du fart ÷ 3,6 × sekunder.</li>
                    <li><strong>Dobbel fart gir fire ganger så lang bremselengde,</strong> fordi bremselengden følger farten i andre.</li>
                </ul>
                <p>Les <Link to="/laeringsressurser/bremselengde/">guiden til bremselengde og stopplengde</Link> og <Link to="/laeringsressurser/reaksjonstid/">artikkelen om reaksjonstid</Link>. Test kunnskapen videre i <Link to="/quiz/fartsregler/">quizen om fartsregler</Link>.</p>
            </details>
        </div>
    )
}
