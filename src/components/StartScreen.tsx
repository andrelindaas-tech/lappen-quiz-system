import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import Link from './InternalLink'
import { Helmet } from 'react-helmet-async'
import { ChevronDown, ChevronRight, RefreshCw, Check } from 'lucide-react'
import { clearWrongAnswers, FOKUS_OKT, getWrongAnswersCount } from '../utils/wrongAnswersStore'
import './StartScreenV2.css'
import HeroSignCollage from './HeroSignCollage'
import { forProvenArtikler } from './BeforeTheoryTest'
import MerEnnSporsmal from './MerEnnSporsmal'
import HjemskjermLinje from './HjemskjermLinje'
import VelkommenTilbake from './VelkommenTilbake'
import { Ikon, type IkonNavn } from './ForsideIkoner'
import { pensumArtikkelIds } from '../data/temaliste'

// Forsiden følger utkastet «teori-test-forside-A» (desember 2026), med rettelser som er avtalt med Andre.

interface FaqItem {
    question: string
    answer: ReactNode
    jsonLdAnswer?: string
}

// Tallene under hero. Tallene er sjekket mot bygget.
const PROOF = [
    { number: '45', text: 'spørsmål, som på prøven' },
    { number: '250', text: 'trafikkskilt forklart' },
    { number: '50+', text: 'guider til pensum' },
    { number: '6', text: 'læringsspill' },
]

// Eksempel på Min fremgang. Artikler teller mot artiklene i temalisten, som på Min fremgang-siden.
const demoProgress = {
    correct: 32,
    total: 45,
    tests: 4,
    questions: 110,
    articles: 14,
    totalArticles: pensumArtikkelIds.length,
    scores: [
        { label: 'Skilt', score: 64 },
        { label: 'Bremselengde', score: 70 },
        { label: 'Vikeplikt', score: 78 },
    ],
}

const coreTheoryTopics: { label: string; path: string; ikon: IkonNavn }[] = [
    { label: 'Vikeplikt og rundkjøring', path: '/laeringsressurser/vikeplikt', ikon: 'rundkjoring' },
    { label: 'Bremselengde og stopplengde', path: '/laeringsressurser/bremselengde', ikon: 'bremselengde' },
    { label: 'Myndighetspyramiden i trafikken', path: '/laeringsressurser/myndighetspyramiden', ikon: 'pyramide' },
    { label: 'Veimerking til teoriprøven', path: '/laeringsressurser/veimerking', ikon: 'veimerking' },
    { label: 'Trafikkskilt og skiltregler', path: '/laeringsressurser/skilt', ikon: 'skilt' },
    { label: 'Fartsgrenser og fartstilpasning', path: '/laeringsressurser/fartsgrenser', ikon: 'fart' },
    { label: 'Promille, rus og reaksjonsevne', path: '/laeringsressurser/promille', ikon: 'promille' },
    { label: 'Tilhenger, vekt og førerkortklasse', path: '/laeringsressurser/tilhenger', ikon: 'tilhenger' },
    { label: 'Sikkerhetskontroll av bilen', path: '/laeringsressurser/sikkerhetskontroll', ikon: 'sikkerhet' },
    { label: 'Glatt føre og vinterkjøring', path: '/laeringsressurser/glatt-fore', ikon: 'vinter' },
]

const faqItems: FaqItem[] = [
    {
        question: 'Er teoriprøven på Teori-test.no gratis?',
        answer: 'Ja. Du kan ta en teoriprøve gratis for bil klasse B med 45 spørsmål, fasit og forklaringer. Du trenger ikke registrere deg.',
    },
    {
        question: 'Er dette den ekte teoriprøven?',
        answer: 'Nei. Dette er en øvingsprøve laget for å ligne formatet på teoriprøven for klasse B, slik at du kan trene før den ekte prøven hos Statens vegvesen.',
    },
    {
        question: 'Hvor mange spørsmål er det på teoriprøven?',
        answer: 'Teoriprøven for bil (klasse B) hos Statens vegvesen har 45 spørsmål. Du må svare riktig på minst 38 for å bestå. Øvingsprøven vår bruker samme format med 45 spørsmål.',
    },
    {
        question: 'Hvor mange feil kan man ha på teoriprøven?',
        answer: 'Du kan ha maksimalt 7 feil på teoriprøven for klasse B. Det tilsvarer minst 38 riktige av 45 spørsmål, altså cirka 85 prosent.',
    },
    {
        question: 'Hvor lang tid har man på teoriprøven?',
        answer: 'Du har 90 minutter på den offisielle teoriprøven for klasse B. Trenger du mer tid, kan du be prøvevakten om ekstra tid. Hos oss kan du øve med valgfri 90-minutters nedtelling.',
    },
    {
        question: 'Finnes det en gratis teoriprøve-app jeg kan bruke?',
        answer: (
            <>
                <p>Du trenger ikke laste ned en egen app. Teori-test.no fungerer i nettleseren på mobil, nettbrett og PC.</p>
                <span className="tt-v2-faq-instruction"><strong>iPhone/Safari:</strong> Åpne teori-test.no, trykk Del-ikonet og velg «Legg til på Hjem-skjerm».</span>
                <span className="tt-v2-faq-instruction"><strong>Android/Chrome:</strong> Åpne teori-test.no, trykk menyen og velg «Legg til på startsiden» eller «Installer app».</span>
            </>
        ),
        jsonLdAnswer: 'Du trenger ikke laste ned en egen app. Teori-test.no fungerer i nettleseren på mobil, nettbrett og PC. For rask tilgang kan brukeren legge siden til på hjemskjermen.',
    },
]

export default function StartScreen() {
    const navigate = useNavigate()
    const [fokusCount, setFokusCount] = useState(0)
    const [useTimerForFull, setUseTimerForFull] = useState(false)
    const [activeFaq, setActiveFaq] = useState<number | null>(null)

    useEffect(() => {
        setFokusCount(getWrongAnswersCount())
    }, [])

    // Nettstedets navn for Google (vises over søkeresultatet). Bare på forsiden, slik Google anbefaler.
    const websiteJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Teori-test.no',
        alternateName: ['Teori-test', 'Teoritest', 'Teori test'],
        url: 'https://teori-test.no/',
        inLanguage: 'nb',
        publisher: { '@id': 'https://teori-test.no/#organization' },
    }

    // Organisasjon med logo, så Google kan vise riktig navn og ikon.
    const organizationJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': 'https://teori-test.no/#organization',
        name: 'Teori-test.no',
        url: 'https://teori-test.no/',
        logo: 'https://teori-test.no/logo.png',
    }

    const faqJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.jsonLdAnswer || (typeof item.answer === 'string'
                    ? item.answer
                    : 'Besøk Teori-test.no for detaljert informasjon.'),
            },
        })),
    }

    const startFullQuiz = () => {
        navigate(`/quiz?mode=eksamen${useTimerForFull ? '&timer=true' : ''}`)
    }

    const clearFokus = () => {
        if (!window.confirm('Er du sikker på at du vil nullstille alle lagrede feilsvar i fokusmodus?')) return
        clearWrongAnswers()
        setFokusCount(0)
    }

    return (
        <div className="tt-v2-start">
            <Helmet>
                <title>Gratis teoriprøve klasse B – 45 spørsmål og fasit | Teori-test.no</title>
                <meta name="description" content="Ta en gratis teoriprøve for bil (klasse B) med 45 spørsmål og fasit. Øv med over 850 oppgaver og forklaringer på alle svar. Ingen registrering." />
                <meta property="og:type" content="website" />
                <meta property="og:url" content="https://teori-test.no/" />
                <meta property="og:title" content="Gratis teoriprøve klasse B – 45 spørsmål og fasit | Teori-test.no" />
                <meta property="og:description" content="Ta en gratis teoriprøve for bil (klasse B) med 45 spørsmål og fasit. Øv med over 850 oppgaver og forklaringer på alle svar. Ingen registrering." />
                <meta property="og:image" content="https://teori-test.no/og-image.png" />
                <meta property="og:image:alt" content="Teori-test.no – gratis teoriprøve for klasse B" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content="Gratis teoriprøve klasse B – 45 spørsmål og fasit | Teori-test.no" />
                <meta name="twitter:description" content="Ta en gratis teoriprøve for bil (klasse B) med 45 spørsmål og fasit. Øv med over 850 oppgaver og forklaringer på alle svar. Ingen registrering." />
                <meta name="twitter:image" content="https://teori-test.no/og-image.png" />
                <meta name="twitter:image:alt" content="Teori-test.no – gratis teoriprøve for klasse B" />
                <script type="application/ld+json">{JSON.stringify(websiteJsonLd)}</script>
                <script type="application/ld+json">{JSON.stringify(organizationJsonLd)}</script>
                <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
            </Helmet>

            <div className="tt-v2-container"><VelkommenTilbake medTid={useTimerForFull} /></div>

            {/* Hero */}
            <section className="tt-v2-hero tt-v2-container">
                <div className="tt-v2-hero-copy">
                    <p className="tt-v2-eyebrow">Klasse B · Førerkort</p>
                    <h1>Gratis teoriprøve for bil – 45 spørsmål med fasit</h1>
                    <p className="tt-v2-lead">
                        Teori-test.no er laget for deg som snart skal ta teoriprøven for klasse B. Her kan du øve gratis med over 850 teorioppgaver og ta en full teoriprøve med 45 spørsmål. Oppgavene dekker alt fra fartsgrenser og vikeplikt til veimerking og trafikkskilt, med forklaring på alle spørsmål og egne illustrasjoner av norske trafikksituasjoner. Du finner også interaktive læringsartikler, filmer og simulatorer. Du trenger ikke å registrere deg, betale eller laste ned noe.
                    </p>
                    <div className="tt-v2-assurances" aria-label="Kort fakta">
                        <span>Ingen registrering</span>
                        <span>45 spørsmål</span>
                        <span>Klasse B-pensum</span>
                    </div>
                    <div className="tt-v2-hero-actions">
                        <button className="tt-v2-button tt-v2-button-primary tt-v2-button-stor" type="button" onClick={startFullQuiz}>
                            Start full prøve <ChevronRight size={14} aria-hidden="true" />
                        </button>
                        <a className="tt-v2-button tt-v2-button-tertiary tt-v2-button-stor" href="#prover">Se prøvetypene</a>
                    </div>
                    <HjemskjermLinje />
                </div>

                <HeroSignCollage />
            </section>

            <section className="tt-v2-proof" aria-label="Dette får du">
                <div className="tt-v2-container tt-v2-proof-grid">
                    {PROOF.map(p => (
                        <div className="tt-v2-proof-item" key={p.text}><strong><span className="tt-v2-proof-number">{p.number}</span> {p.text}</strong></div>
                    ))}
                </div>
            </section>

            {/* Velg prøvetype */}
            <section className="tt-v2-trials tt-v2-container" id="prover">
                <div className="tt-v2-section-heading">
                    <div><p className="tt-v2-eyebrow">Øvingsprøve</p><h2>Velg prøvetype</h2></div>
                    <p>Ta en full prøve eller en kort test. Du får en forklaring til hvert svar.</p>
                </div>

                <div className="tt-v2-prover">
                    <article className="tt-v2-provekort tt-v2-provekort-full">
                        <div className="tt-v2-provekort-tekst">
                            <div className="tt-v2-provekort-tittel"><h3>Full prøve</h3><span className="tt-v2-trial-badge">Samme format som prøven</span></div>
                            <p>Tilfeldige spørsmål fra hele pensum, med like mange spørsmål og samme feilgrense som på den ekte teoriprøven. Når du er ferdig, ser du hvordan du gjorde det i hvert tema. Slå på tidsbegrensningen når du vil øve med klokka gående.</p>
                            <div className="tt-v2-provekort-handling">
                                <button className="tt-v2-button tt-v2-button-primary" type="button" onClick={startFullQuiz}>
                                    Start full prøve <ChevronRight size={14} aria-hidden="true" />
                                </button>
                                <label className="tt-v2-time-toggle">
                                    <input
                                        type="checkbox"
                                        checked={useTimerForFull}
                                        onChange={(event) => setUseTimerForFull(event.target.checked)}
                                    />
                                    <span>Tidsbegrensning (90 min)</span>
                                </label>
                            </div>
                        </div>
                        <dl className="tt-v2-provekort-tall">
                            <div><dt>Spørsmål</dt><dd>45</dd></div>
                            <div><dt>Minutter</dt><dd>90</dd></div>
                            <div><dt>Feil maks</dt><dd>7</dd></div>
                        </dl>
                    </article>

                    <div className="tt-v2-provekort-rad">
                        <Provekort
                            visuell={<Skiltrad skilt={[
                                ['146-1-elg.webp', 'Skilt 146.1 Elg'],
                                ['370-stans-forbudt.webp', 'Skilt 370 Stans forbudt'],
                                ['362-80-fartsgrense.webp', 'Skilt 362 Fartsgrense 80'],
                            ]} />}
                            meta="10 spørsmål · maks 1 feil" tittel="Skilttest"
                            tekst="Kjenner du igjen skiltene, og vet du hva de betyr for deg som kjører? Her øver du på blant annet fareskilt, forbudsskilt, påbudsskilt og opplysningsskilt."
                            onStart={() => navigate('/quiz/skilt')} />
                        <Provekort
                            visuell={<span className="tt-v2-provekort-stort-tall">10<small>spørsmål</small></span>}
                            meta="ca. 15 minutter · maks 2 feil" tittel="Ekspresstest"
                            tekst="En kort prøve når du har litt tid til overs, for eksempel på bussen eller i en pause. Spørsmålene trekkes tilfeldig fra hele pensum, så du får øvd på litt av hvert."
                            onStart={() => navigate('/quiz?mode=hurtig')} />
                        <Provekort
                            visuell={<Skiltrad skilt={[
                                ['202-vikeplikt.webp', 'Skilt 202 Vikeplikt'],
                                ['206-forkjorsveg.webp', 'Skilt 206 Forkjørsveg'],
                            ]} />}
                            meta="10 spørsmål · maks 2 feil" tittel="Vikepliktstest"
                            tekst="Hvem skal kjøre først? Her øver du på situasjoner med høyreregelen, forkjørsvei, vikepliktskilt og rundkjøringer. Målet er at du skal kjenne igjen regelen når du møter situasjonen i trafikken."
                            onStart={() => navigate('/quiz/vikeplikt')} />
                    </div>
                </div>
            </section>

            {/* Oppgaver som ligner prøvedagen */}
            <section className="tt-v2-likeprove tt-v2-container" aria-labelledby="likeprove-title">
                <div className="tt-v2-likeprove-tekst">
                    <h2 id="likeprove-title">Oppgaver som ligner prøvedagen</h2>
                    <p>
                        Mange spørsmål på teoriprøven viser et bilde av en trafikksituasjon. Derfor lager vi egne illustrasjoner av situasjoner fra norske veier, med skilt og oppmerking slik du møter dem i virkeligheten. Da blir det lettere å se hvordan trafikkreglene fungerer i praksis. Oppgavene dekker alle temaene i pensum, fra vikeplikt og skilt til rundkjøringer og veimerking.
                    </p>
                    <p>
                        Vi gjennomgår hver enkelt oppgave og kontrollerer den mot gjeldende trafikkregler før publisering. Til hvert spørsmål får du en forklaring som hjelper deg å forstå regelen og hvordan du bruker den i trafikken.
                    </p>
                </div>
                <div className="tt-v2-likeprove-bilder">
                    <img
                        src="/images/oppgaver/rundkjoring-vikeplikt-inn.webp"
                        alt="Rød bil venter ved vikelinjen inn til en rundkjøring. En blå bil kjører i rundkjøringen, og en gul bil er lenger unna."
                        width={1200}
                        height={675}
                        loading="lazy"
                        decoding="async"
                    />
                    <img
                        src="/images/oppgaver/blindvei-hoyre.webp"
                        alt="Rød bil på vei mot et kryss med blindveiskilt. En hvit bil står i sideveien til høyre."
                        width={1200}
                        height={675}
                        loading="lazy"
                        decoding="async"
                    />
                </div>
            </section>

            {/* Min fremgang og Fokusmodus */}
            <section className="tt-v2-feature-stage tt-v2-container" id="fremgang" aria-label="Min fremgang og Fokusmodus">
                <article className="tt-v2-feature-card tt-v2-progress-card">
                    <div className="tt-v2-feature-copy">
                        <p className="tt-v2-eyebrow">Min fremgang</p>
                        <h2>Få oversikt over svake områder</h2>
                        <p>Etter full prøve ser du hvilke temaer du bør øve mer på – og hvor du står nå.</p>
                        <div className="tt-v2-feature-actions">
                            <Link className="tt-v2-button tt-v2-button-primary" to="/quiz/skilt">
                                Øv på skilt <ChevronRight size={14} aria-hidden="true" />
                            </Link>
                            <Link className="tt-v2-text-link" to="/min-fremgang">
                                Min fremgang <ChevronRight size={14} aria-hidden="true" />
                            </Link>
                        </div>
                    </div>

                    <div className="tt-v2-progress-visual" aria-label="Eksempel på fremgangsoversikt">
                        <div className="tt-v2-progress-meta">
                            <div>
                                <span className="tt-v2-progress-eksempel">Eksempel</span>
                                <span>Siste fulle prøve</span>
                            </div>
                            <strong>{demoProgress.correct} <small>/ {demoProgress.total} riktige</small></strong>
                        </div>
                        <p className="tt-v2-progress-feil">
                            {demoProgress.total - demoProgress.correct} feil – grensen for bestått er 7
                        </p>
                        <div className="tt-v2-bar-list">
                            <span className="tt-v2-bar-list-tittel">Temaer, svakest først</span>
                            {demoProgress.scores.map((item) => (
                                <div className="tt-v2-bar-row" key={item.label}>
                                    <div className="tt-v2-bar-head"><span>{item.label}</span><b>{item.score} %</b></div>
                                    <i><span style={{ width: `${item.score}%` }} /></i>
                                </div>
                            ))}
                        </div>
                        <dl className="tt-v2-progress-activity" aria-label="Aktivitet totalt">
                            <div><dt>Prøver</dt><dd><strong>{demoProgress.tests}</strong> totalt</dd></div>
                            <div><dt>Spørsmål</dt><dd><strong>{demoProgress.questions}</strong> svart på</dd></div>
                            <div><dt>Artikler</dt><dd><strong>{demoProgress.articles}</strong> / {demoProgress.totalArticles}</dd></div>
                        </dl>
                    </div>
                </article>

                <article className="tt-v2-feature-card tt-v2-focus-card">
                    <div className="tt-v2-focus-symbol" aria-hidden="true"><i /><i /><i /></div>
                    <p className="tt-v2-eyebrow">Fokusmodus</p>
                    <h2>Tren videre på spørsmålene du faktisk bommer på.</h2>
                    <p>Feilsvarene dine lagres anonymt i nettleseren din, slik at du kan luke ut de svake punktene før prøvedagen.</p>
                    {fokusCount > 0 && (
                        <p className="tt-v2-focus-count">Lagrede feilsvar: <strong>{fokusCount} spørsmål</strong>{fokusCount > FOKUS_OKT && '. Du øver på ti om gangen.'}</p>
                    )}
                    {fokusCount > 0 ? (
                        <div className="tt-v2-focus-actions">
                            <button className="tt-v2-button tt-v2-button-secondary" type="button" onClick={() => navigate('/quiz?mode=fokus')}>
                                Start test <ChevronRight size={14} aria-hidden="true" />
                            </button>
                            <button className="tt-v2-reset-button" type="button" onClick={clearFokus}>
                                <RefreshCw size={14} aria-hidden="true" /> Nullstill
                            </button>
                        </div>
                    ) : (
                        <p className="tt-v2-focus-tom">
                            Ta en prøve først, så samler vi feilsvarene dine her.{' '}
                            <Link className="tt-v2-text-link" to="/quiz?mode=hurtig">Start en ekspresstest <ChevronRight size={14} aria-hidden="true" /></Link>
                        </p>
                    )}
                </article>
            </section>

            {/* Temaer */}
            <section className="tt-v2-temaer" aria-labelledby="core-theory-topics-title">
                <div className="tt-v2-container">
                    <p className="tt-v2-eyebrow">Les deg opp på pensum</p>
                    <h2 id="core-theory-topics-title">Forstå reglene, ikke bare fasiten</h2>
                    <p className="tt-v2-temaer-ingress">
                        Artiklene våre dekker alle temaene på teoriprøven, fra fartsgrenser og vikeplikt til skilt, veimerking og sikkerhetskontroll. De vanskeligste temaene forklarer vi enkelt, med illustrasjoner, eksempler og korte filmer. Ta ett tema om gangen, så blir pensum mer overkommelig, og test deg selv rett etterpå mens det sitter.
                    </p>
                    <nav aria-label="Sentrale temaer for teoriprøven">
                        <ul className="tt-v2-temaer-liste">
                            {coreTheoryTopics.map((topic) => (
                                <li key={topic.path}>
                                    <Link to={topic.path}>
                                        <Ikon navn={topic.ikon} size={22} />
                                        <span>{topic.label}</span>
                                        <ChevronRight size={16} aria-hidden="true" className="tt-v2-temaer-pil" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                    <Link className="tt-v2-text-link tt-v2-temaer-alle" to="/laeringsressurser">
                        Se alle artiklene <ChevronRight size={14} aria-hidden="true" />
                    </Link>
                </div>
            </section>

            {/* Skiltguide */}
            <section className="tt-v2-container tt-v2-skiltseksjon" aria-labelledby="skiltguide-tittel">
                <article className="tt-v2-skiltkort">
                    <div className="tt-v2-skiltkort-tekst">
                        <p className="tt-v2-eyebrow">250 norske trafikkskilt</p>
                        <h2 id="skiltguide-tittel">Skiltguide og skilttester</h2>
                        <p>Alle skiltgruppene samlet, fra fareskilt til opplysningsskilt, med en forklaring på hvert enkelt skilt.</p>
                        <p className="tt-v2-hjelp-tittel">Slik hjelper det deg på teoriprøven:</p>
                        <ul className="tt-v2-prikkliste">
                            <li>Mange oppgaver spør hva et skilt betyr, eller hva du skal gjøre når du ser det.</li>
                            <li>For skiltene som oftest misforstås, har vi egne guider med vanlige feil og eksempler.</li>
                            <li>Test deg etterpå med skilttesten eller Skiltduellen.</li>
                        </ul>
                        <div className="tt-v2-skiltkort-lenker">
                            <Link className="tt-v2-button tt-v2-button-primary" to="/trafikkskilt/">
                                Åpne skiltguiden <ChevronRight size={14} aria-hidden="true" />
                            </Link>
                            <Link className="tt-v2-text-link" to="/quiz/skilt/">Skilttest <ChevronRight size={14} aria-hidden="true" /></Link>
                            <Link className="tt-v2-text-link" to="/laeringsspill/skiltduellen/">Skiltduellen <ChevronRight size={14} aria-hidden="true" /></Link>
                        </div>
                    </div>
                    <div className="tt-v2-skiltkort-bilde">
                        <div className="tt-v2-skiltkort-skilt">
                            <img src="/images/forside-skilt/142-barn.webp" alt="Skilt 142 Barn" width={84} height={84} loading="lazy" decoding="async" />
                            <img src="/images/forside-skilt/302-innkjoring-forbudt.webp" alt="Skilt 302 Innkjøring forbudt" width={84} height={84} loading="lazy" decoding="async" />
                            <img src="/images/forside-skilt/406-pabudt-rundkjoring.webp" alt="Skilt 406 Påbudt rundkjøring" width={84} height={84} loading="lazy" decoding="async" />
                            <img src="/images/forside-skilt/516-gangfelt.webp" alt="Skilt 516 Gangfelt" width={84} height={84} loading="lazy" decoding="async" />
                        </div>
                    </div>
                </article>
            </section>

            {/* Interaktiv læring */}
            <section className="tt-v2-interactive" aria-label="Interaktiv læring">
                <div className="tt-v2-container">
                    <div className="tt-v2-section-heading">
                        <div><p className="tt-v2-eyebrow">Mer enn spørsmål</p><h2>Interaktive guider og artikler</h2></div>
                        <p>Forstå reglene bak spørsmålene med visuelle eksempler, steg-for-steg-guider og korte forklaringer.</p>
                    </div>
                    <MerEnnSporsmal />
                </div>
            </section>

            {/* Fakta om prøven */}
            <section className="tt-v2-container tt-v2-fakta-seksjon" aria-label="Fakta om teoriprøven">
                <div className="tt-v2-fakta">
                    <div className="tt-v2-fakta-kort">
                        <p className="tt-v2-eyebrow">Kort fakta</p>
                        <h3>Teoriprøven for klasse B</h3>
                        <p className="tt-v2-fakta-tall">45 spørsmål · 90 minutter · maks 7 feil</p>
                        <p>Bestått prøve gjelder i 3 år. Stryker du, må du vente minst 2 uker før du kan ta prøven på nytt.</p>
                        <Link className="tt-v2-text-link" to="/laeringsressurser/teoriproven-bil/">
                            Alt om teoriprøven <ChevronRight size={14} aria-hidden="true" />
                        </Link>
                        <small>Regler kan endres. Sjekk alltid Statens vegvesen før du bestiller prøve.</small>
                    </div>
                    <div className="tt-v2-fakta-sjekk">
                        <h4>Dette må være på plass før prøven</h4>
                        <ul>
                            <li><span className="tt-v2-hake" aria-hidden="true"><Check size={12} strokeWidth={3} /></span><span>Søknaden om førerkort er godkjent på Din side hos Statens vegvesen. Har du svart ja på helsespørsmålene, trenger du syns- eller helseattest.</span></li>
                            <li><span className="tt-v2-hake" aria-hidden="true"><Check size={12} strokeWidth={3} /></span><span>All opplæring er gjennomført og registrert hos Statens vegvesen.</span></li>
                            <li><span className="tt-v2-hake" aria-hidden="true"><Check size={12} strokeWidth={3} /></span><span>Du er minst 17 og et halvt år, altså tidligst seks måneder før du fyller 18.</span></li>
                            <li><span className="tt-v2-hake" aria-hidden="true"><Check size={12} strokeWidth={3} /></span><span>Du har bestilt time og har med gyldig legitimasjon. Du betaler for bildet og teoriprøven på trafikkstasjonen.</span></li>
                        </ul>
                    </div>
                    <div className="tt-v2-fakta-les">
                        <h4>Les mer før prøvedagen</h4>
                        <ul>
                            {forProvenArtikler.map(([id, tittel]) => (
                                <li key={id}>
                                    <Link to={`/laeringsressurser/${id}/`}>{tittel} <ChevronRight size={14} aria-hidden="true" /></Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* Om innholdet */}
            <section className="tt-v2-om" aria-labelledby="om-innholdet">
                <div className="tt-v2-container tt-v2-om-grid">
                    <h2 id="om-innholdet">Om innholdet</h2>
                    <div>
                        <p>Oppgavene bygger på temaene i opplæringen for klasse B, og hvert svar har en forklaring. Vi viser når innholdet sist ble gjennomgått eller vesentlig oppdatert.</p>
                        <p>
                            Teori-test.no er en uavhengig læringsressurs og er ikke tilknyttet Statens vegvesen. Les mer om{' '}
                            <a href="https://www.vegvesen.no/forerkort/ta-forerkort/veien-til-forerkortet/personbil-b/?lang=nb" target="_blank" rel="noopener noreferrer">opplæring for klasse B hos Statens vegvesen</a>
                            {' '}og{' '}
                            <a href="https://lovdata.no/dokument/SF/forskrift/1986-03-21-747" target="_blank" rel="noopener noreferrer">trafikkreglene på Lovdata</a>.
                        </p>
                    </div>
                </div>
            </section>

            <section className="tt-v2-faq tt-v2-container" id="faq">
                <div className="tt-v2-faq-heading">
                    <div><p className="tt-v2-eyebrow">Om øvingsprøven</p><h2>Ofte stilte spørsmål</h2></div>
                    <p>Svar på vanlige spørsmål om teoriprøven, øvingen og hvordan Teori-test.no fungerer.</p>
                </div>
                <div className="tt-v2-faq-list">
                    {faqItems.map((faq, index) => {
                        const open = activeFaq === index
                        return (
                            <div className={`tt-v2-faq-item ${open ? 'is-open' : ''}`} key={faq.question}>
                                <button type="button" onClick={() => setActiveFaq(open ? null : index)} aria-expanded={open}>
                                    <span>{faq.question}</span>
                                    <ChevronDown size={18} aria-hidden="true" />
                                </button>
                                {open && <div className="tt-v2-faq-answer">{typeof faq.answer === 'string' ? <p>{faq.answer}</p> : faq.answer}</div>}
                            </div>
                        )
                    })}
                </div>
            </section>
        </div>
    )
}

interface ProvekortProps {
    /** Det visuelle feltet øverst i kortet: ekte skilt eller et stort tall. */
    visuell: ReactNode
    meta: string
    tittel: string
    tekst: string
    onStart: () => void
}

function Provekort({ visuell, meta, tittel, tekst, onStart }: ProvekortProps) {
    return (
        <article className="tt-v2-provekort">
            <div className="tt-v2-provekort-visuell">{visuell}</div>
            <div className="tt-v2-provekort-tekst">
                <h3>{tittel}</h3>
                <p>{tekst}</p>
                <span className="tt-v2-provekort-meta">{meta}</span>
                <button className="tt-v2-provekort-start" type="button" onClick={onStart}>
                    Start test <ChevronRight size={14} aria-hidden="true" />
                </button>
            </div>
        </article>
    )
}

/** Ekte skilt fra skiltguiden, side om side. Bildene i /images/forside-skilt har gjennomsiktig bakgrunn rundt skiltet. */
function Skiltrad({ skilt }: { skilt: [string, string][] }) {
    return (
        <span className="tt-v2-skiltrad">
            {skilt.map(([fil, alt]) => (
                <img key={fil} src={`/images/forside-skilt/${fil}`} alt={alt} width={64} height={64} loading="lazy" decoding="async" />
            ))}
        </span>
    )
}
