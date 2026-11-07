// /laeringsspill/stopplengde: stopplengdespillet med nivåer.
// Første opptegning viser alltid nivåoversikten med bare nivå 1 åpent, både på server og klient.
// Lagret fremdrift leses først i useEffect.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { konfetti as confetti } from '../utils/konfetti'
import { Lock, Star } from 'lucide-react'
import Link from './InternalLink'
import { NIVAER, type Niva } from '../data/stopplengdeNivaer'
import { createGameAnalytics } from '../utils/gameAnalytics'
import {
    BESTATT_ANDEL, erApen, erBestatt, lagreFremgang, leggTilReaksjonstid, lesFremgang, median, registrer, resultat, stjerner, tomFremgang,
    type NivaResultat, type StopplengdeFremgang,
} from '../utils/stopplengdeFremgang'
import NivaSpiller from './stopplengde/NivaSpiller'
import AnslagNiva from './stopplengde/AnslagNiva'
import ReaksjonNiva from './stopplengde/ReaksjonNiva'
import './stopplengde/Stopplengdespill.css'

export const SEO_TITTEL = 'Stopplengde-spill i 6 nivåer – test om du rekker å stoppe'
export const SEO_BESKRIVELSE = 'Lær stopplengde i seks nivåer: begreper, tommelfingerregler, fart og fysikk, det kjente glidebryterspillet og en test av reaksjonstiden din.'

/** Lenke som åpner det kjente glidebryterspillet (nivå 5) direkte. */
export const GLIDEBRYTER_PARAM = 'glidebryter'
export const GLIDEBRYTER_LENKE = `/laeringsspill/stopplengde/?spill=${GLIDEBRYTER_PARAM}`
const GLIDEBRYTER_NIVA = NIVAER.find(n => n.type === 'anslag')!.nr

function Stjerner({ antall }: { antall: number }) {
    return (
        <span className="sls-stjerner" role="img" aria-label={`${antall} av 3 stjerner`}>
            {[1, 2, 3].map(i => <Star key={i} size={18} aria-hidden="true" className={i <= antall ? 'is-på' : ''} />)}
        </span>
    )
}

type Visning = { type: 'oversikt' } | { type: 'spill'; nr: number; runde: number } | { type: 'resultat'; nr: number; r: NivaResultat; varApen: boolean }

export default function StoppingDistanceChallenge() {
    const [fremgang, setFremgang] = useState<StopplengdeFremgang>(tomFremgang)
    const [visning, setVisning] = useState<Visning>({ type: 'oversikt' })
    const analytics = useRef(createGameAnalytics('stopplengde'))
    const toppRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        setFremgang(lesFremgang())
        analytics.current.view(NIVAER.length)
        // ?spill=glidebryter åpner det kjente spillet med en gang. Leses først etter hydrering.
        try {
            if (new URLSearchParams(window.location.search).get('spill') === GLIDEBRYTER_PARAM) {
                analytics.current.start(NIVAER.length)
                analytics.current.levelStarted(GLIDEBRYTER_NIVA)
                setVisning({ type: 'spill', nr: GLIDEBRYTER_NIVA, runde: 1 })
            }
        } catch {
            // Uten tilgang til adressen vises nivåoversikten som vanlig.
        }
    }, [])

    const tilToppen = () => {
        if (typeof window === 'undefined') return
        requestAnimationFrame(() => toppRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
    }

    const startNiva = (nr: number) => {
        const niva = NIVAER.find(n => n.nr === nr)
        if (!niva || !erApen(fremgang, nr, niva.alltidApen)) return
        analytics.current.start(NIVAER.length)
        analytics.current.levelStarted(nr, niva.oppgaver.length || undefined)
        setVisning(v => ({ type: 'spill', nr, runde: (v.type === 'spill' ? v.runde : 0) + 1 }))
        tilToppen()
    }

    const ferdig = (nr: number, riktig: number, totalt: number) => {
        const r = { riktig, totalt }
        const nesteApenFor = erApen(fremgang, nr + 1, NIVAER.find(x => x.nr === nr + 1)?.alltidApen)
        setFremgang(f => {
            const ny = registrer(f, nr, r)
            lagreFremgang(ny)
            return ny
        })
        analytics.current.levelCompleted({ niva: nr, riktig, totalt })
        if (nr === NIVAER[NIVAER.length - 1].nr) analytics.current.complete({ score: riktig, total: totalt })
        setVisning({ type: 'resultat', nr, r, varApen: nesteApenFor })
        if (erBestatt(r)) {
            try {
                confetti({ particleCount: 80, spread: 65, origin: { y: 0.6 }, colors: ['#0d9488', '#2dd4bf', '#f59e0b'] })
            } catch {
                // Konfetti er pynt.
            }
        }
        tilToppen()
    }

    const lagreReaksjonstid = useCallback((sekunder: number) => {
        setFremgang(f => {
            const ny = leggTilReaksjonstid(f, sekunder)
            lagreFremgang(ny)
            return ny
        })
    }, [])

    const midtverdi = median(fremgang.reaksjonstider ?? [])

    const aktiv: Niva | undefined = visning.type !== 'oversikt' ? NIVAER.find(n => n.nr === visning.nr) : undefined
    const nesteNiva = visning.type === 'resultat' ? NIVAER.find(n => n.nr === visning.nr + 1) : undefined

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
                        name: 'Stopplengde-utfordringen',
                        url: 'https://teori-test.no/laeringsspill/stopplengde',
                        description: 'Læringsspill i seks nivåer om reaksjonslengde, bremselengde og stopplengde, med måling av reaksjonstid. Laget for teoriprøven klasse B.',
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
                            { '@type': 'ListItem', position: 1, name: 'Læringsspill', item: 'https://teori-test.no/laeringsspill' },
                            { '@type': 'ListItem', position: 2, name: 'Stopplengde-utfordringen' },
                        ],
                    })}
                </script>
            </Helmet>

            <nav className="sls-brodsmule" aria-label="Brødsmulesti">
                <Link to="/laeringsspill">Læringsspill</Link>
                <span aria-hidden="true">/</span>
                <span>Stopplengde-utfordringen</span>
            </nav>

            <header className="sls-hode">
                <p className="sls-eyebrow">Gratis læringsspill for klasse B</p>
                <h1>Stopplengde-utfordringen</h1>
                <p className="sls-intro">
                    Lær stopplengde i seks nivåer. Du starter med begrepene og ender med å teste om du rekker å stoppe selv.
                    Få minst {Math.round(BESTATT_ANDEL * 100)} prosent riktig for å åpne neste nivå. Det kjente spillet med glidebryteren er alltid åpent.
                </p>
            </header>

            {visning.type === 'oversikt' && (
                <aside className="sls-snarvei" aria-labelledby="sls-snarvei-tittel">
                    <img src="/images/renault5.png" alt="" width="140" height="80" decoding="async" className="sls-snarvei-bil" />
                    <div className="sls-snarvei-tekst">
                        <h2 id="sls-snarvei-tittel">Har du spilt før?</h2>
                        <p>Det kjente stopplengdespillet med glidebryteren ligger fortsatt her. Dra til stopplengden du tror passer, og se bilen bremse.</p>
                    </div>
                    <button type="button" className="sls-knapp sls-primar" onClick={() => startNiva(GLIDEBRYTER_NIVA)}>Spill med glidebryteren</button>
                </aside>
            )}

            {visning.type === 'oversikt' && (
                <ol className="sls-nivaer" aria-label="Nivåer">
                    {NIVAER.map(n => {
                        const apen = erApen(fremgang, n.nr, n.alltidApen)
                        const r = resultat(fremgang, n.nr)
                        return (
                            <li key={n.nr}>
                                <button type="button" className={`sls-niva${apen ? '' : ' is-last'}`} disabled={!apen} onClick={() => startNiva(n.nr)}>
                                    <span className="sls-niva-nr">Nivå {n.nr}</span>
                                    <span className="sls-niva-tittel">{n.tittel}</span>
                                    <span className="sls-niva-kort">{n.kort}</span>
                                    <span className="sls-niva-status">
                                        {apen ? (
                                            <>
                                                <Stjerner antall={stjerner(r)} />
                                                <span>{r ? `Beste: ${r.riktig} av ${r.totalt}` : n.type === 'anslag' ? '6 eller 10 oppgaver' : n.type === 'reaksjon' ? `${n.reaksjon?.forsok} forsøk` : `${n.oppgaver.length} oppgaver`}</span>
                                                {n.type === 'reaksjon' && midtverdi !== null && <span>Din reaksjonstid: ca. {midtverdi.toLocaleString('nb-NO', { maximumFractionDigits: 2 })} s</span>}
                                            </>
                                        ) : (
                                            <><Lock size={16} aria-hidden="true" /> Åpnes når nivå {n.nr - 1} er bestått</>
                                        )}
                                    </span>
                                </button>
                            </li>
                        )
                    })}
                </ol>
            )}

            {visning.type === 'spill' && aktiv && (
                aktiv.type === 'reaksjon' ? (
                    <ReaksjonNiva
                        key={`${aktiv.nr}-${visning.runde}`}
                        niva={aktiv}
                        antallNivaer={NIVAER.length}
                        analytics={analytics.current}
                        onReaksjonstid={lagreReaksjonstid}
                        onFerdig={(riktig, totalt) => ferdig(aktiv.nr, riktig, totalt)}
                        onAvbryt={() => setVisning({ type: 'oversikt' })}
                    />
                ) : aktiv.type === 'anslag' ? (
                    <div className="sls-anslag">
                        <div className="sls-topp">
                            <span className="sls-pille">Nivå {aktiv.nr} / {NIVAER.length}</span>
                            <span className="sls-pille sls-pille-lys">{aktiv.tittel}</span>
                            <button type="button" className="sls-knapp sls-knapp-liten" onClick={() => setVisning({ type: 'oversikt' })}>Til nivåene</button>
                        </div>
                        <AnslagNiva key={visning.runde} analytics={analytics.current} onFerdig={(riktig, totalt) => ferdig(aktiv.nr, riktig, totalt)} />
                    </div>
                ) : (
                    <NivaSpiller
                        key={`${aktiv.nr}-${visning.runde}`}
                        niva={aktiv}
                        antallNivaer={NIVAER.length}
                        onFerdig={(riktig, totalt) => ferdig(aktiv.nr, riktig, totalt)}
                        onAvbryt={() => setVisning({ type: 'oversikt' })}
                    />
                )
            )}

            {visning.type === 'resultat' && aktiv && (
                <section className="sls-kort sls-resultat" aria-live="polite">
                    <p className="sls-niva-navn">Nivå {aktiv.nr}: {aktiv.tittel}</p>
                    <h2>{erBestatt(visning.r) ? (visning.r.riktig === visning.r.totalt ? 'Alt riktig!' : 'Bestått!') : 'Nesten. Prøv igjen.'}</h2>
                    <Stjerner antall={stjerner(visning.r)} />
                    <p className="sls-resultat-tall">{visning.r.riktig} av {visning.r.totalt} {aktiv.type === 'reaksjon' ? 'stopp i tide' : 'riktige'}</p>
                    {aktiv.type === 'reaksjon' && midtverdi !== null && <p>Reaksjonstiden din er ca. {midtverdi.toLocaleString('nb-NO', { maximumFractionDigits: 2 })} s (midtverdien av forsøkene dine).</p>}
                    <p>
                        {erBestatt(visning.r)
                            ? nesteNiva
                                ? visning.varApen ? `Nivå ${nesteNiva.nr} er åpent.` : `Du har åpnet nivå ${nesteNiva.nr}: ${nesteNiva.tittel}${/[.?!]$/.test(nesteNiva.tittel) ? '' : '.'}`
                                : 'Du har klart alle nivåene. Spill dem gjerne igjen.'
                            : `Du trenger minst ${Math.ceil(visning.r.totalt * BESTATT_ANDEL - 1e-9)} riktige for å ${nesteNiva ? 'åpne neste nivå' : 'bestå nivået'}. Les forklaringene og prøv igjen.`}
                    </p>
                    <div className="sls-knapper">
                        {erBestatt(visning.r) && nesteNiva && (
                            <button type="button" className="sls-knapp sls-primar" onClick={() => startNiva(nesteNiva.nr)}>Gå til nivå {nesteNiva.nr}</button>
                        )}
                        <button type="button" className={`sls-knapp${erBestatt(visning.r) && nesteNiva ? '' : ' sls-primar'}`} onClick={() => startNiva(aktiv.nr)}>Spill nivået igjen</button>
                        <button type="button" className="sls-knapp" onClick={() => setVisning({ type: 'oversikt' })}>Til nivåene</button>
                    </div>
                </section>
            )}

            <section className="sls-laering" aria-labelledby="sls-laering-tittel">
                <h2 id="sls-laering-tittel">Dette trener du på</h2>
                <p>Skille reaksjonslengde fra bremselengde, regne med tommelfingerreglene og forstå hvorfor dobbel fart gir fire ganger så lang bremselengde.</p>
                <p>Teoriprøven bruker tommelfingerreglene: (fart ÷ 10) × 3 for reaksjonslengden og (fart ÷ 10) × (fart ÷ 10) ÷ 2 for bremselengden på tørr vei. Oppgir oppgaven en reaksjonstid, regner du fart ÷ 3,6 × sekunder.</p>
                <p>Les <Link to="/laeringsressurser/bremselengde/">guiden til bremselengde og stopplengde</Link> og <Link to="/laeringsressurser/reaksjonstid/">artikkelen om reaksjonstid</Link>. Test kunnskapen videre i <Link to="/quiz/fartsregler/">quizen om fartsregler</Link>.</p>
            </section>
        </div>
    )
}
