import { useCallback, useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type PointerEvent as Peker, type ReactNode } from 'react'
import { Helmet } from 'react-helmet-async'
import { ArrowLeft, ArrowRight, ArrowUp, CarFront, Check, CircleAlert, CircleParking, Eye, Flag, Pause, Play, RotateCcw, RotateCw, Shuffle, Volume2, VolumeX } from 'lucide-react'
import Link from '../InternalLink'
import { createGameAnalytics } from '../../utils/gameAnalytics'
import { autopilot, hoppTil } from './autopilot'
import { holdTab, trykk, useHeltBilde, useMobil, useUtenMarkering } from './betjening'
import { alvornavn, temanavn } from './felles'
import { forer, forerekke, trekkFore, type ForeId } from './fore'
import { byggSnart, hentFiler, kast, leverBy, taBy } from './forhand'
import Kontroll from './Kontroll'
import { trekkSporsmal } from './kontrollsporsmal'
import { lagLyd } from './lyd'
import { bestattGrense, lagSimulering, resultat, vekt, type Blikk, type Melding, type Observasjon, type Side, type Simulering } from './simulering'
import RyggeOvelse, { klarteOvelser } from './RyggeOvelse'
import { erForbi, gikkBra, kjorTilFor } from './omigjen'
import { ovelser, ovelserekke, type OvelseId, type Hjelp } from './rygging'
import { nesteTur, rekkefolge, turer, type TurId } from './turer'
import { antallBra, standard, trekkVariant, type Steder, type Utfall, type Variant } from './variant'
import type { Verden, Visning } from './verden'
import './oppkjoring.css'

type Steg = 'start' | 'rygging' | 'kontroll' | 'kjoring' | 'omigjen' | 'resultat'
type Modus = 'oving' | 'prove'
type Rapport = { observasjoner: Observasjon[], bra: string[], tid: number, kontroll: boolean | null }
type Beskjed = { id: number, slag: 'tips' | 'feil' | 'bra', tekst: string }

const lagring = 'tt-oppkjoring-v1', sporsmalslagring = 'tt-oppkjoring-kontroll-v1', turlagring = 'tt-oppkjoring-turer-v1', variantlagring = 'tt-oppkjoring-varianter-v1'
const piler: Record<Extract<Melding, { type: 'instruks' }>['pil'], ReactNode> = {
    rett: <ArrowUp aria-hidden="true" />, hoyre: <ArrowRight aria-hidden="true" />, venstre: <ArrowLeft aria-hidden="true" />, rundt: <RotateCw aria-hidden="true" />, stans: <CircleParking aria-hidden="true" />,
}
const lesLagret = (): { forsok: number, bestatt: number } => { try { return { forsok: 0, bestatt: 0, ...JSON.parse(localStorage.getItem(lagring) ?? '{}') } } catch { return { forsok: 0, bestatt: 0 } } }
function nesteSporsmal() {
    let brukt: number[] = []
    try { const l = JSON.parse(localStorage.getItem(sporsmalslagring) ?? '[]'); if (Array.isArray(l)) brukt = l } catch { /* begynner på nytt */ }
    const t = trekkSporsmal(brukt)
    try { localStorage.setItem(sporsmalslagring, JSON.stringify(t.brukt)) } catch { /* privat nettlesing */ }
    return t.valgt
}
const kjorteTurer = (): string[] => { try { const l = JSON.parse(localStorage.getItem(turlagring) ?? '[]'); return Array.isArray(l) ? l : [] } catch { return [] } }
// Trekker hva som skjer på turen, og husker det, så neste variant blir en annen.
function nyVariant(tur: TurId): Variant {
    let siste: Partial<Record<TurId, Utfall>> = {}
    try { siste = JSON.parse(localStorage.getItem(variantlagring) ?? '{}') ?? {} } catch { /* begynner på nytt */ }
    const v = trekkVariant(turer[tur].steder, siste[tur])
    try { localStorage.setItem(variantlagring, JSON.stringify({ ...siste, [tur]: v.utfall })) } catch { /* privat nettlesing */ }
    return v
}
// Bare under utvikling: ?auto kjører løypa selv, &tur=<id> velger tur, &til=<meter> hopper fram, &variant=elg:venstre,buss:tomt velger hva som skjer, og &fore=regn|skumring|vinter velger føret.
const utvikling = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null

export default function Oppkjoring() {
    const [steg, setSteg] = useState<Steg>('start')
    const [modus, setModus] = useState<Modus>('oving')
    const [styrehjelp, setStyrehjelp] = useState(true)
    const [forevalg, setForevalg] = useState<ForeId | 'tilfeldig'>('sol')
    const [tur, setTur] = useState<TurId>('sentrum')
    const [ovelse, setOvelse] = useState<OvelseId>('hoyre')
    const [hjelp, setHjelp] = useState<Hjelp>('styr')
    const [klarte, setKlarte] = useState<string[]>([])
    const [testing, setTesting] = useState(false)
    const [hopp, setHopp] = useState<number | null>(null)   // testmodus: instruksen turen starter ved
    const [variant, setVariant] = useState<Variant>()
    const [valgte, setValgte] = useState<Utfall>({})         // testmodus: utfall som ikke skal trekkes
    const [rapport, setRapport] = useState<Rapport | null>(null)
    const [omigjen, setOmigjen] = useState<{ o: Observasjon, nr: number } | null>(null)   // situasjonen som prøves på nytt
    const [klart, setKlart] = useState<Observasjon[]>([])     // situasjoner som gikk bra på nytt forsøk
    const visFunn = (o: Observasjon) => { ga('resultat'); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(funnId(o))?.scrollIntoView({ block: 'center', behavior: 'instant' }))) }
    const [sporsmal, setSporsmal] = useState(0)
    const [kontroll, setKontroll] = useState<boolean | null>(null)
    const [kontrollnr, setKontrollnr] = useState(0)
    const nyKontroll = () => { setSporsmal(nesteSporsmal()); setKontrollnr(n => n + 1) }
    const [lagret, setLagret] = useState({ forsok: 0, bestatt: 0 })
    const [maaling] = useState(() => createGameAnalytics('oppkjoring'))
    const topp = useRef<HTMLDivElement>(null), tilPause = useRef<() => boolean>(), rydder = useRef(false)
    useEffect(() => { setTesting(import.meta.env.DEV || new URLSearchParams(location.search).has('test')); maaling.view(); setLagret(lesLagret()); setTur(rekkefolge.find(t => t === utvikling?.get('tur')) ?? nesteTur(kjorteTurer())); setKlarte(klarteOvelser()); const o = ovelserekke.find(x => x === utvikling?.get('ovelse')); if (o) { setOvelse(o); setHjelp(utvikling?.has('prove') ? 'ingen' : utvikling?.get('hjelp') === 'tips' ? 'tips' : 'styr'); setSteg('rygging') } else if (utvikling?.has('auto')) { const v = utvikling.get('variant'); setVariant({ utfall: v ? Object.fromEntries(v.split(',').map(x => x.split(':'))) : {}, fro: Number(utvikling.get('fro') ?? 0), fore: forerekke.find(f => f === utvikling?.get('fore')) }); setSteg('kjoring') } }, [maaling])

    // Tilbakeknappen gir pause mens du kjører, og går ellers til startsiden. Uten dette mister du turen ved et uhell.
    useEffect(() => {
        const vaar = () => !!history.state?.ttSimulator, merk = () => history.pushState({ ...history.state, ttSimulator: true }, '')
        if (steg !== 'start') { if (!vaar()) merk() } else if (vaar() && !rydder.current) { rydder.current = true; history.back() }
        const tilbake = () => { rydder.current = false; if (steg === 'start') return; if (tilPause.current?.()) merk(); else { setKlarte(klarteOvelser()); ga(steg === 'omigjen' ? 'resultat' : 'start') } }
        addEventListener('popstate', tilbake)
        return () => removeEventListener('popstate', tilbake)
    }, [steg])

    // Mens du svarer på sikkerhetskontrollen, gjør vi bilen klar.
    useEffect(() => { if (steg === 'kontroll') hentFiler(); else if (steg !== 'kjoring' && steg !== 'omigjen') kast() }, [steg])
    useEffect(() => kast, [])

    const ga = (s: Steg) => { setSteg(s); requestAnimationFrame(() => topp.current?.scrollIntoView({ block: 'start', behavior: 'instant' })) }
    const nesteFore = () => forevalg === 'tilfeldig' ? trekkFore(variant?.fore) : forevalg
    // Uten behold trekkes det en ny variant. Med behold skjer det samme som sist.
    const begynn = (t: TurId, behold = false) => { if (!behold || !variant) setVariant({ ...nyVariant(t), fore: nesteFore() }); setTur(t); setHopp(null); nyKontroll(); setKontroll(null); ga('kontroll') }
    const ferdig = useCallback((r: Omit<Rapport, 'kontroll'>) => {
        setKlart([])
        if (hopp !== null) { setRapport({ ...r, kontroll: null }); ga('resultat'); return } // en testkjøring teller ikke
        const besto = resultat(r.observasjoner).bestatt, ny = { forsok: lesLagret().forsok + 1, bestatt: lesLagret().bestatt + Number(besto) }
        try { localStorage.setItem(lagring, JSON.stringify(ny)) } catch { /* privat nettlesing */ }
        try { localStorage.setItem(turlagring, JSON.stringify([...kjorteTurer(), tur].slice(-9))) } catch { /* privat nettlesing */ }
        maaling.complete({ score: r.bra.length, total: antallBra(turer[tur], variant?.utfall ?? standard(turer[tur].steder)) })
        setLagret(ny); setRapport({ ...r, kontroll }); ga('resultat')
    }, [maaling, kontroll, tur, hopp, variant])

    if (steg === 'kjoring') return <Kjoring tur={tur} variant={variant} hopp={hopp} modus={modus} styrehjelp={styrehjelp} tilPause={tilPause} ferdig={ferdig} avbryt={() => ga('start')} />

    if (steg === 'omigjen' && omigjen) return <Kjoring key={omigjen.nr} tur={tur} variant={variant} hopp={null} modus="oving" styrehjelp={styrehjelp} tilPause={tilPause} ferdig={() => { /* teller ikke som en tur */ }} avbryt={() => visFunn(omigjen.o)}
        omigjen={{ o: omigjen.o, klarte: () => setKlart(k => k.includes(omigjen.o) ? k : [...k, omigjen.o]), igjen: () => setOmigjen({ o: omigjen.o, nr: omigjen.nr + 1 }) }} />

    if (steg === 'rygging') return <RyggeOvelse start={ovelse} hjelp={hjelp} tilPause={tilPause} tilbake={() => { setKlarte(klarteOvelser()); ga('start') }} />

    return <div className="ok" ref={topp}>
        <Helmet>
            <title>Oppkjøring på nett: øv i simulator før førerprøven</title>
            <meta name="description" content="Øv til oppkjøringen i en gratis kjøresimulator. Følg beskjedene fra sensor, håndter vikeplikt, lyskryss og rundkjøring, og få en vurdering etterpå." />
            <meta property="og:title" content="Oppkjøring på nett: øv i simulator før førerprøven" />
            <meta property="og:description" content="Øv til oppkjøringen i en gratis kjøresimulator. Følg beskjedene fra sensor, håndter vikeplikt, lyskryss og rundkjøring, og få en vurdering etterpå." />
        </Helmet>
        {steg === 'start' && <>
            <section className="ok-topp">
                <img src="/images/oppkjoring/forerplass.webp" alt="Utsikt fra førerplassen i simulatoren. En fotgjenger krysser gangfeltet foran bilen." width={1280} height={720} />
                <div className="ok-topp-tekst">
                    <h1>Oppkjøring i simulator</h1>
                    <p>Velg en tur, og kjør mens sensor sier hvor du skal. Etterpå får du en vurdering.</p>
                </div>
            </section>
            <fieldset className="ok-turer ok-fire">
                <legend>Hvilken tur vil du kjøre?</legend>
                {rekkefolge.map(t => <Valg key={t} navn="tur" valgt={tur === t} velg={() => { setTur(t); setValgte({}) }} tittel={turer[t].navn} merke={turer[t].vanskelig ? 'Litt vanskeligere' : undefined} tekst={turer[t].tekst} />)}
            </fieldset>
            <details className="ok-mer ok-innstillinger">
                <summary><span>Innstillinger<small>{[modus === 'oving' ? 'Øvingstur' : 'Prøve', forevalg === 'tilfeldig' ? 'Tilfeldig vær' : forer[forevalg].navn, styrehjelp ? 'Med styrehjelp' : 'Styr selv'].join(' · ')}</small></span></summary>
                <Rad navn="modus" tittel="Hvordan vil du kjøre?" valgt={modus} velg={setModus} valg={[
                    ['oving', 'Øvingstur', 'Du får tips før situasjonene og tilbakemelding underveis.'],
                    ['prove', 'Prøve', 'Sensor gir bare veibeskrivelse. Vurderingen får du til slutt.'],
                ]} />
                <Rad navn="styring" tittel="Hvem holder i rattet?" valgt={styrehjelp ? 'hjelp' : 'selv'} velg={v => setStyrehjelp(v === 'hjelp')} valg={[
                    ['hjelp', 'Med styrehjelp', 'Bilen følger veien. Du tar deg av fart, blinklys, speil og vikeplikt. Passer best på mobil.'],
                    ['selv', 'Styr selv', 'Du styrer også rattet. Passer best med tastatur.'],
                ]} />
                <Rad navn="fore" tittel="Hvilket vær vil du kjøre i?" valgt={forevalg} velg={setForevalg} valg={[
                    ...forerekke.map(f => [f, forer[f].navn, forer[f].tekst] as const),
                    ['tilfeldig', 'Overrask meg', 'Været er aldri det samme to ganger på rad.'],
                ]} />
            </details>
            <div className="ok-start">
                <button className="ok-knapp" onClick={() => begynn(tur)}><Play size={19} aria-hidden="true" />Møt sensor</button>
                <span>Omtrent fem minutter.{lagret.forsok > 0 ? ` Du har kjørt ${lagret.forsok} ${lagret.forsok === 1 ? 'gang' : 'ganger'} og bestått ${lagret.bestatt}.` : <span className="ok-pc"> Gi gass med <kbd>↑</kbd> og brems med <kbd>↓</kbd>.</span>}</span>
            </div>
            <section className="ok-rygg" aria-labelledby="ok-rygg">
                <h2 id="ok-rygg">Øv på å rygge på plass</h2>
                <Rad navn="hjelp" tittel="Hvor mye hjelp vil du ha?" valgt={hjelp} velg={setHjelp} valg={[
                    ['styr', 'Bilen styrer', 'Begynn her. Du tar deg av gir, fart og blikk, og ser når rattet dreies.'],
                    ['tips', 'Du styrer med hjelp', 'Et grønt merke viser hvor rattet bør stå. Bilen stanser før du treffer noe.'],
                    ['ingen', 'Uten hjelp', 'Ingen råd og ingen oversikt. Vurderingen får du til slutt.'],
                ]} />
                <div className="ok-ovelser">{ovelserekke.map(o => <button key={o} onClick={() => { setOvelse(o); ga('rygging') }}><CircleParking size={20} aria-hidden="true" />{ovelser[o].navn}{klarte.includes(o) && <Check size={19} aria-label="Klart" />}</button>)}</div>
            </section>
            <details className="ok-mer ok-taster">
                <summary>Slik kjører du</summary>
                <dl>
                    <div><dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Gass og brems</dd></div>
                    <div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Ratt, når du styrer selv</dd></div>
                    <div><dt><kbd>Q</kbd> <kbd>E</kbd></dt><dd>Blinklys til venstre og høyre</dd></div>
                    <div><dt><kbd>A</kbd> <kbd>D</kbd></dt><dd>Se til venstre og høyre, med sidespeil og blindsone</dd></div>
                    <div><dt><kbd>S</kbd></dt><dd>Se i innvendig speil</dd></div>
                    <div><dt><kbd>C</kbd> <kbd>P</kbd></dt><dd>Bytt kamera og ta pause</dd></div>
                </dl>
                <p>Når du øver på rygging, blir rattet og blikket der du setter dem. <kbd>W</kbd> ser bakover, <kbd>F</kbd> retter opp rattet, <kbd>R</kbd> skifter mellom revers og D, og <kbd>Enter</kbd> avslutter.</p>
                <p>På mobil bruker du knappene på skjermen. Innvendig speil har ingen egen knapp der, så det blir ikke vurdert. Lyd og kamera finner du i pausemenyen. Snu gjerne telefonen på siden, så ser du mer av veien.</p>
            </details>
            <details className="ok-mer ok-om">
                <summary>Hva simulatoren kan lære deg</summary>
                <p>Turene trener deg i å se situasjoner tidlig: høyreregelen, vikepliktskilt, gangfelt, lyskryss, rundkjøring, buss fra holdeplass, syklister, veiarbeid, utrykningskjøretøy og stans på lovlig sted. Du får ikke trent på clutch, giring eller følelsen av bilen, så dette erstatter ikke øvelseskjøring.</p>
                <p>Den ekte prøven varer mye lenger, og der gjør sensor en helhetsvurdering. Les mer i <Link to="/laeringsressurser/oppkjoring/">guiden til oppkjøring klasse B</Link>, og øv på <Link to="/laeringsressurser/sikkerhetskontroll/">spørsmålene til sikkerhetskontrollen</Link>.</p>
            </details>
            {testing && <details className="ok-mer ok-test">
                <summary>Testmodus</summary>
                <p>Start midt i turen «{turer[tur].navn}» med innstillingene over. Autopiloten kjører fram for deg, og turen teller ikke i statistikken.</p>
                <Utfallsvelger steder={turer[tur].steder} valgte={valgte} velg={setValgte} />
                <div>{[...turer[tur].instrukser.keys()].slice(1).reverse().map(i => <button key={i} onClick={() => { const v = trekkVariant(turer[tur].steder); setVariant({ ...v, fore: nesteFore(), utfall: { ...v.utfall, ...valgte } }); setHopp(i); setKontroll(null); ga('kjoring') }}>{i + 1}. {turer[tur].instrukser[i].kort}</button>)}</div>
            </details>}
        </>}

        {steg === 'kontroll' && <Kontroll key={kontrollnr} nr={sporsmal} svart={riktig => { setKontroll(riktig); byggSnart({ tur, ekstra: turer[tur].ekstra, variant }) }} videre={() => { maaling.start(); ga('kjoring') }} nyOppgave={() => { nyKontroll(); ga('kontroll') }} />}

        {steg === 'resultat' && rapport && <Resultat rapport={rapport} tur={tur} fore={variant?.fore ?? 'sol'} modus={modus} klart={klart} provPaaNytt={o => { setOmigjen({ o, nr: 0 }); ga('omigjen') }} samme={hopp === null ? undefined : () => ga('kjoring')} igjen={(t, behold) => { maaling.replay({ score: rapport.bra.length, total: antallBra(turer[tur], variant?.utfall ?? standard(turer[tur].steder)) }); begynn(t, behold) }} tilStart={() => ga('start')} />}
    </div>
}

function Valg({ navn, valgt, velg, tittel, tekst, merke }: { navn: string, valgt: boolean, velg: () => void, tittel: string, tekst: string, merke?: string }) {
    return <label className={'ok-alternativ' + (valgt ? ' valgt' : '')}><input type="radio" name={navn} checked={valgt} onChange={velg} /><span><strong>{tittel}</strong>{merke && <em>{merke}</em>}<small>{tekst}</small></span></label>
}

// Valg på én linje. Bare forklaringen til det som er valgt, vises.
function Rad<T extends string>({ navn, tittel, valg, valgt, velg }: { navn: string, tittel: string, valg: (readonly [id: T, navn: string, tekst: string])[], valgt: T, velg: (v: T) => void }) {
    return <fieldset className="ok-linje">
        <legend>{tittel}</legend>
        <div>{valg.map(([id, n]) => <label key={id} className={id === valgt ? 'valgt' : ''}><input type="radio" name={navn} checked={id === valgt} onChange={() => velg(id)} />{n}</label>)}</div>
        <p aria-live="polite">{valg.find(v => v[0] === valgt)?.[2]}</p>
    </fieldset>
}

// ---------- Selve kjøringen ----------
type Omigjen = { o: Observasjon, klarte: () => void, igjen: () => void }
function Kjoring({ tur, variant, hopp, modus, styrehjelp, tilPause, ferdig, avbryt, omigjen }: { omigjen?: Omigjen, tur: TurId, variant?: Variant, hopp: number | null, modus: Modus, styrehjelp: boolean, tilPause: MutableRefObject<(() => boolean) | undefined>, ferdig: (r: Omit<Rapport, 'kontroll'>) => void, avbryt: () => void }) {
    const ramme = useRef<HTMLDivElement>(null), lerret = useRef<HTMLCanvasElement>(), fartsvisning = useRef<HTMLSpanElement>(null), verden = useRef<Verden>(), lyd = useRef<ReturnType<typeof lagLyd>>()
    useUtenMarkering()
    useHeltBilde()
    const mobil = useMobil(), sim = useRef<Simulering>()
    if (!sim.current) sim.current = lagSimulering({ styrehjelp, utenSpeil: mobil, tur, variant })
    const inn = useRef({ gass: 0, brems: 0, venstre: 0, hoyre: 0, ratt: null as number | null })
    const blikk = useRef<{ b: Blikk | null, siden: number, holdt: boolean }>({ b: null, siden: 0, holdt: false })
    const [lastet, setLastet] = useState<'laster' | 'klar' | 'feil'>('laster')
    const [forsok, setForsok] = useState(0)
    const [pause, setPause] = useState(hopp !== null)
    // Når en situasjon prøves på nytt: først en kort innledning, så kjøring, og til slutt om det gikk bra.
    const [del, setDel] = useState<'inn' | 'kjor' | 'bra' | 'igjen'>(omigjen ? 'inn' : 'kjor')
    const [visning, setVisning] = useState<Visning>('forer')
    const [stille, setStille] = useState(false)
    const [blink, setBlink] = useState<Side | null>(null)
    const [ser, setSer] = useState<Blikk | null>(null)
    const [grense, setGrense] = useState(turer[tur].soner[0].grense)
    const [instruks, setInstruks] = useState<Extract<Melding, { type: 'instruks' }> | null>(null)
    const [beskjed, setBeskjed] = useState<Beskjed | null>(null)
    const [inngrep, setInngrep] = useState<Observasjon | null>(null)
    const levende = useRef({ pause, visning, modus, ferdig, del, omigjen }); levende.current = { pause, visning, modus, ferdig, del, omigjen }

    useEffect(() => {
        document.body.classList.add('ok-laas')
        return () => document.body.classList.remove('ok-laas')
    }, [])
    useEffect(() => {
        // Byen kan være bygget allerede, mens du svarte på sikkerhetskontrollen.
        const by = taBy({ tur, ekstra: turer[tur].ekstra, variant }), { flate } = by
        let borte = false, odelagt = false
        const feilet = () => { odelagt = true; if (!borte) setLastet('feil') }, tapt = () => { if (!borte && verden.current) feilet() }
        lerret.current = flate; ramme.current!.replaceChildren(flate)
        flate.addEventListener('webglcontextlost', tapt)
        by.verden.then(async v => {
            if (!v || borte) return
            verden.current = v; v.nullstill(); v.storrelse()
            if (hopp !== null) await hoppTil(sim.current!, hopp, () => borte)
            const { omigjen: om } = levende.current, sist = () => sim.current!.tur.instrukser.filter(x => x.s <= sim.current!.bil.s).pop()
            if (om) { await kjorTilFor(sim.current!, om.o, () => borte); const x = sist(); if (x && !borte) setInstruks({ type: 'instruks', ...x }) }
            if (!borte) setLastet('klar')
        }).catch(feil => { console.error(feil); feilet() })
        return () => { borte = true; flate.removeEventListener('webglcontextlost', tapt); verden.current = undefined; leverBy(by, odelagt) }
    }, [forsok, tur, hopp, variant?.fore])
    useEffect(() => {
        try { lyd.current = lagLyd() } catch { /* uten lyd */ }
        return () => { lyd.current?.lukk(); lyd.current = undefined }
    }, [])
    useEffect(() => { lyd.current?.stille(stille) }, [stille])
    useEffect(() => {
        tilPause.current = () => { if (lastet !== 'klar' || levende.current.pause || levende.current.del !== 'kjor') return false; setPause(true); return true }
        return () => { tilPause.current = undefined }
    }, [lastet, tilPause])

    const seg = useCallback((b: Blikk | null) => {
        if (b) { sim.current!.se(b); blikk.current = { b, siden: performance.now(), holdt: true }; setSer(b) } else blikk.current.holdt = false
    }, [])
    const gibli = useCallback((s: Side) => { sim.current!.blink(s); setBlink(sim.current!.bil.blink) }, [])

    // Hovedløkka
    useEffect(() => {
        if (lastet !== 'klar') return
        const s = sim.current!, w = verden.current!
        let ramme = 0, forrige = performance.now(), id = 0, sistBlink: Side | null = null, sistGrense = 0, slutt = false, bort: ReturnType<typeof setTimeout> | undefined
        const auto = utvikling?.has('auto'), til = Number(utvikling?.get('til') ?? 0)
        const vis = (slag: Beskjed['slag'], tekst: string, ms: number) => { clearTimeout(bort); setBeskjed({ id: ++id, slag, tekst }); bort = setTimeout(() => setBeskjed(null), ms) }
        const ta = (m: Melding) => {
            const oving = levende.current.modus === 'oving'
            if (m.type === 'instruks') { setInstruks(m); lyd.current?.si(m.tekst) }
            if (m.type === 'tips' && oving) vis('tips', m.tekst, 7000)
            if (m.type === 'observasjon' && oving) { vis('feil', m.observasjon.tittel + '.', 5500); lyd.current?.varsel(m.observasjon.alvor !== 'merknad') }
            if (m.type === 'bra' && oving) { vis('bra', m.tekst, 3500); lyd.current?.bra() }
            if (m.type === 'inngrep') { if (!levende.current.omigjen) setInngrep(m.observasjon); lyd.current?.varsel(true) }
            if (m.type === 'ferdig' && !slutt) { slutt = true; setTimeout(() => levende.current.ferdig({ observasjoner: s.observasjoner, bra: s.bra, tid: s.t }), 900) }
        }
        if (auto && til) while (s.bil.s < til && !s.ferdig) { s.steg(autopilot(s), 1 / 60).forEach(m => { if (m.type === 'instruks') setInstruks(m) }); if (s.inngrep) s.fortsett() }
        if (import.meta.env.DEV) Object.assign(window, { oppkjoring: { sim: s, verden: w } })
        const bilde = (naa: number) => {
            const dt = Math.min(.1, (naa - forrige) / 1000); forrige = naa
            const { visning: vsn, omigjen: om } = levende.current, p = levende.current.pause || levende.current.del !== 'kjor', i = inn.current
            if (!p && !s.inngrep) {
                // Stegene deler opp akkurat den tiden som har gått, så bevegelsen følger skjermen uten rykk.
                const antall = Math.max(1, Math.ceil(dt * 60 - .2))
                for (let n = 0; n < antall && dt > 0 && !s.inngrep; n++) s.steg(auto ? autopilot(s) : { gass: i.gass, brems: i.brems, ratt: i.ratt ?? i.hoyre - i.venstre }, dt / antall).forEach(ta)
                if (om && (s.inngrep || erForbi(s, om.o))) { const bra = gikkBra(s, om.o); levende.current.del = bra ? 'bra' : 'igjen'; setDel(levende.current.del); if (bra) om.klarte() }
            }
            const b = blikk.current
            if (b.b) { if (b.holdt) s.se(b.b); else if (naa - b.siden > 750) { b.b = null; setSer(null) } }
            if (s.bil.blink !== sistBlink) { sistBlink = s.bil.blink; setBlink(sistBlink) }
            const g = s.opplegg.uskiltet?.() ? 0 : s.grenseVed(s.bil.s); if (g !== sistGrense) { sistGrense = g; setGrense(g) }
            if (fartsvisning.current) fartsvisning.current.textContent = String(Math.round(s.bil.v * 3.6))
            const tid = naa / 1000
            if (p || s.inngrep) lyd.current?.pause(); else lyd.current?.kjor(s.bil.v, s.pedal.gass, s.pedal.brems, !!s.bil.blink, tid % .74 < .4)
            lyd.current?.regn(!p && !s.inngrep && s.fore.id === 'regn')
            lyd.current?.klokke(!p && !s.inngrep && s.bom?.blinker ? s.opplegg.tilBom?.() ?? 60 : null)
            lyd.current?.sirene(p || s.inngrep ? null : s.opplegg.sirene?.() ?? null)
            w.tegn(s, p ? 0 : dt, { blikk: b.b, visning: vsn, tid, grense: levende.current.modus === 'oving' && g ? g : null })
            ramme = requestAnimationFrame(bilde)
        }
        ramme = requestAnimationFrame(bilde)
        const obs = new ResizeObserver(() => w.storrelse()); obs.observe(lerret.current!)
        const skjult = () => { if (document.hidden) { lyd.current?.pause(); if (levende.current.del === 'kjor') setPause(true) } }
        document.addEventListener('visibilitychange', skjult)
        return () => { cancelAnimationFrame(ramme); lyd.current?.pause(); obs.disconnect(); clearTimeout(bort); document.removeEventListener('visibilitychange', skjult) }
    }, [lastet])

    // Tastatur
    useEffect(() => {
        const taster: Record<string, 'gass' | 'brems' | 'venstre' | 'hoyre'> = { ArrowUp: 'gass', ArrowDown: 'brems', ArrowLeft: 'venstre', ArrowRight: 'hoyre', Space: 'brems' }
        const blikktast: Record<string, Blikk> = { KeyA: 'v', KeyD: 'h', KeyS: 'm' }
        const ned = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return
            if (e.code === 'Tab') { holdTab(e); return }
            const knapp = e.target instanceof HTMLElement && e.target.closest('button,a')
            if (taster[e.code] && !(e.code === 'Space' && (knapp && levende.current.pause || sim.current!.inngrep))) { e.preventDefault(); inn.current[taster[e.code]] = 1 }
            if (e.repeat) return
            if (blikktast[e.code]) seg(blikktast[e.code])
            if (e.code === 'KeyQ') gibli('v')
            if (e.code === 'KeyE') gibli('h')
            if (e.code === 'KeyC') setVisning(v => v === 'forer' ? 'bak' : 'forer')
            if ((e.code === 'KeyP' || e.code === 'Escape') && !sim.current!.inngrep && levende.current.del === 'kjor') setPause(p => !p)
        }
        const opp = (e: KeyboardEvent) => { if (taster[e.code]) inn.current[taster[e.code]] = 0; if (blikktast[e.code]) seg(null) }
        const slipp = () => { Object.assign(inn.current, { gass: 0, brems: 0, venstre: 0, hoyre: 0, ratt: null }); seg(null) }
        addEventListener('keydown', ned); addEventListener('keyup', opp); addEventListener('blur', slipp)
        return () => { removeEventListener('keydown', ned); removeEventListener('keyup', opp); removeEventListener('blur', slipp) }
    }, [seg, gibli])

    const hold = (paa: () => void, av: () => void) => ({
        onPointerDown: (e: Peker<HTMLButtonElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); paa() },
        onPointerUp: av, onPointerCancel: av, onLostPointerCapture: av, onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    })
    const rattFlate = (e: Peker<HTMLDivElement>) => {
        const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1
        const u = Math.max(-1, Math.min(1, x * 1.15)); inn.current.ratt = Math.sign(u) * Math.abs(u) ** 1.4; e.currentTarget.style.setProperty('--ratt', String(u))
    }
    const slippRatt = (e: Peker<HTMLDivElement>) => { inn.current.ratt = null; e.currentTarget.style.setProperty('--ratt', '0') }
    const fortsett = () => { sim.current!.fortsett(); setInngrep(null); Object.assign(inn.current, { gass: 0, brems: 0 }) }

    return <div className={'ok-kjoring' + (styrehjelp ? '' : ' fri') + (visning === 'forer' ? ' inne' : '')}>
        <Helmet><title>Oppkjøring på nett: øv i simulator før førerprøven</title></Helmet>
        <h1 className="ok-skjult">Oppkjøring i simulator</h1>
        <div className="ok-flate" ref={ramme} />
        {lastet === 'klar' && <>
            <div className="ok-overst">
                <div className="ok-instruks" aria-live="polite">{instruks && <span key={instruks.tekst}>{piler[instruks.pil]}<b>{instruks.kort}</b></span>}</div>
                <div className="ok-verktoy">
                    {!mobil && <button onClick={() => setStille(!stille)} aria-label={stille ? 'Slå på lyd' : 'Slå av lyd'}>{stille ? <VolumeX /> : <Volume2 />}</button>}
                    {!mobil && <button onClick={() => setVisning(visning === 'forer' ? 'bak' : 'forer')} aria-label={visning === 'forer' ? 'Se bilen bakfra' : 'Se fra førerplassen'}><CarFront /></button>}
                    <button onClick={() => setPause(true)} aria-label="Pause"><Pause /></button>
                </div>
                <div className="ok-beskjed" aria-live="polite">{beskjed && !inngrep && <p key={beskjed.id} className={beskjed.slag}>{beskjed.slag === 'bra' ? <Check aria-hidden="true" /> : beskjed.slag === 'feil' ? <CircleAlert aria-hidden="true" /> : <Eye aria-hidden="true" />}<span>{beskjed.tekst}</span></p>}</div>
            </div>
            <div className="ok-nede">
                <div className="ok-hender">
                    {!styrehjelp && <div className="ok-ratt" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); rattFlate(e) }} onPointerMove={e => { if (e.buttons || e.pressure) rattFlate(e) }} onPointerUp={slippRatt} onPointerCancel={slippRatt} aria-hidden="true"><i /></div>}
                    <div className="ok-knapper">
                        <button className={'ok-blink' + (blink === 'v' ? ' paa' : '')} aria-pressed={blink === 'v'} {...trykk(() => gibli('v'))} aria-label="Blink til venstre"><ArrowLeft /><small>Blink</small><kbd>Q</kbd></button>
                        <button className={ser === 'v' ? 'paa' : ''} {...hold(() => seg('v'), () => seg(null))} aria-label="Se til venstre"><Eye /><small>Venstre</small><kbd>A</kbd></button>
                        {!mobil && <button className={ser === 'm' ? 'paa' : ''} {...hold(() => seg('m'), () => seg(null))} aria-label="Se i speilet"><Eye /><small>Speil</small><kbd>S</kbd></button>}
                        <button className={ser === 'h' ? 'paa' : ''} {...hold(() => seg('h'), () => seg(null))} aria-label="Se til høyre"><Eye /><small>Høyre</small><kbd>D</kbd></button>
                        <button className={'ok-blink' + (blink === 'h' ? ' paa' : '')} aria-pressed={blink === 'h'} {...trykk(() => gibli('h'))} aria-label="Blink til høyre"><ArrowRight /><small>Blink</small><kbd>E</kbd></button>
                    </div>
                </div>
                <div className="ok-fart">{modus === 'oving' && grense > 0 && <em aria-label={`Fartsgrense ${grense}`}>{grense}</em>}<span ref={fartsvisning}>0</span><small>km/t</small></div>
                <div className="ok-pedaler">
                    <button className="brems" {...hold(() => { inn.current.brems = 1 }, () => { inn.current.brems = 0 })}>Brems</button>
                    <button className="gass" {...hold(() => { inn.current.gass = 1 }, () => { inn.current.gass = 0 })}>Gass</button>
                </div>
            </div>
        </>}
        {lastet !== 'klar' && <div className="ok-dekke"><div role="status"><h2>{lastet === 'laster' ? 'Gjør bilen klar …' : '3D-bildet stoppet'}</h2><p>{lastet === 'laster' ? omigjen ? 'Vi kjører fram til stedet du skal øve på.' : hopp === null ? 'Sensor finner fram papirene.' : 'Autopiloten kjører fram til stedet du valgte.' : 'Prøv igjen. Hjelper det ikke, må du bruke en nettleser som støtter 3D-grafikk (WebGL).'}</p>{lastet === 'feil' && <div className="ok-rad"><button className="ok-knapp" onClick={() => { setLastet('laster'); setForsok(n => n + 1) }}>Prøv igjen</button><button className="ok-knapp lys" onClick={avbryt}>Tilbake</button></div>}</div></div>}
        {inngrep && <div className="ok-dekke"><div role="alertdialog" aria-labelledby="ok-inngrep"><small className="ok-merke">Sensor bremset</small><h2 id="ok-inngrep">{inngrep.tittel}</h2><p>{inngrep.forklaring}</p><p className="ok-dempet">På en ekte prøve kan dette være nok til å ikke bestå. Her kan du kjøre videre og øve på resten.</p><button className="ok-knapp" autoFocus onClick={fortsett}><Play size={19} aria-hidden="true" />Kjør videre</button></div></div>}
        {omigjen && del !== 'kjor' && lastet === 'klar' && <div className="ok-dekke"><div role="dialog" aria-labelledby="ok-omigjen">
            {del === 'inn' ? <><h2 id="ok-omigjen">Prøv på nytt</h2><p><strong>Sist: {omigjen.o.tittel}.</strong> {omigjen.o.forklaring}</p><p className="ok-dempet">{sim.current!.bil.v > 1 ? 'Bilen er allerede i fart når du overtar.' : 'Bilen står stille når du begynner.'}</p></>
                : del === 'bra' ? <><h2 id="ok-omigjen">Denne gangen gikk det bra</h2><p>Du løste situasjonen. Kjør den gjerne en gang til, eller gå tilbake og øv på neste punkt.</p></>
                    : <Feilet sist={omigjen.o} sim={sim.current!} />}
            <div className="ok-rad">{del === 'inn' ? <button key="inn" className="ok-knapp" autoFocus onClick={() => setDel('kjor')}><Play size={19} aria-hidden="true" />Kjør</button> : del === 'igjen' ? <button key="igjen" className="ok-knapp" autoFocus onClick={omigjen.igjen}><RotateCcw size={19} aria-hidden="true" />Prøv igjen</button> : <button key="bra" className="ok-knapp" autoFocus onClick={avbryt}>Til vurderingen</button>}
                {del === 'bra' ? <button className="ok-knapp lys" onClick={omigjen.igjen}>En gang til</button> : <button className="ok-knapp lys" onClick={avbryt}>Til vurderingen</button>}</div>
        </div></div>}
        {pause && !inngrep && lastet === 'klar' && <div className="ok-dekke"><div role="dialog" aria-label="Pause"><h2>Pause</h2><p>Bilen og trafikken står stille til du fortsetter.</p>{mobil && <div className="ok-innstillinger"><button onClick={() => setStille(!stille)}>Lyd<b>{stille ? 'Av' : 'På'}</b></button><button onClick={() => setVisning(visning === 'forer' ? 'bak' : 'forer')}>Kamera<b>{visning === 'forer' ? 'Førerplass' : 'Bakfra'}</b></button></div>}<div className="ok-rad"><button className="ok-knapp" autoFocus onClick={() => setPause(false)}><Play size={19} aria-hidden="true" />Fortsett</button><button className="ok-knapp lys" onClick={avbryt}>{omigjen ? 'Til vurderingen' : 'Avslutt turen'}</button></div></div></div>}
    </div>
}

// Det gikk ikke denne gangen heller. Viser det som skjedde nå, som kan være noe annet enn sist.
function Feilet({ sist, sim }: { sist: Observasjon, sim: Simulering }) {
    const o = sim.inngrep ?? sim.observasjoner.find(x => x.id === sist.id) ?? sim.observasjoner[0] ?? sist
    return <><h2 id="ok-omigjen">{o.tittel}</h2><p>{o.forklaring}</p></>
}

// Testmodus: velg hva som skal skje på hvert sted. Resten trekkes som vanlig.
function Utfallsvelger({ steder, valgte, velg }: { steder: Steder, valgte: Utfall, velg: (u: Utfall) => void }) {
    return <details className="ok-utfall"><summary>Velg hva som skal skje{Object.keys(valgte).length > 0 && ` (${Object.keys(valgte).length} valgt)`}</summary>
        <div>{Object.entries(steder).map(([id, s]) => <label key={id}>{s.navn}<select value={valgte[id] ?? ''} onChange={e => { const { [id]: _, ...resten } = valgte; velg(e.target.value ? { ...resten, [id]: e.target.value } : resten) }}>
            <option value="">Tilfeldig</option>{Object.entries(s.utfall).map(([u, [navn]]) => <option key={u} value={u}>{navn}</option>)}
        </select></label>)}</div>
    </details>
}

// ---------- Resultat ----------
const funnId = (o: Observasjon) => `ok-funn-${o.id}-${Math.round(o.t)}`
function Resultat({ rapport, tur, fore, modus, klart, provPaaNytt, samme, igjen, tilStart }: { rapport: Rapport, tur: TurId, fore: ForeId, modus: Modus, klart: Observasjon[], provPaaNytt: (o: Observasjon) => void, samme?: () => void, igjen: (t: TurId, behold?: boolean) => void, tilStart: () => void }) {
    const { observasjoner, bra, tid } = rapport, r = resultat(observasjoner)
    const liste = [...observasjoner].sort((a, b) => vekt[b.alvor] - vekt[a.alvor] || a.s - b.s)
    const braliste = bra.length > 0 && <><h2>Dette gjorde du bra</h2><ul className="ok-bra">{bra.map(b => <li key={b}><Check size={18} aria-hidden="true" />{b}</li>)}</ul></>
    const neste = nesteTur([...kjorteTurer(), tur])
    const min = Math.floor(Math.round(tid) / 60), sek = Math.round(tid) % 60
    return <section className="ok-resultat">
        <header className={r.bestatt ? 'bestatt' : 'ikke'}>
            {r.bestatt ? <Flag aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
            <div><small>{turer[tur].navn} · {forer[fore].navn}</small><h1>{r.bestatt ? 'Bestått i simulatoren' : 'Ikke bestått denne gangen'}</h1>
                <p>{r.bestatt ? observasjoner.length ? 'Du kjørte trygt nok. Se på punktene under før neste tur.' : 'Du kjørte gjennom hele turen uten en eneste merknad.' : r.kritiske ? `Sensor måtte gripe inn ${r.kritiske === 1 ? 'én gang' : `${r.kritiske} ganger`}.` : 'Det ble for mange feil til sammen. Øv på punktene under og prøv igjen.'}</p></div>
        </header>
        <div className="ok-rad">{samme && <button className="ok-knapp" onClick={samme}><RotateCcw size={18} aria-hidden="true" />Test samme sted igjen</button>}<button className={'ok-knapp' + (samme ? ' lys' : '')} onClick={() => igjen(neste)}><Play size={18} aria-hidden="true" />Neste tur: {turer[neste].navn}</button><button className="ok-knapp lys" onClick={() => igjen(tur)}><Shuffle size={18} aria-hidden="true" />Ny variant av turen</button><button className="ok-knapp lys" onClick={() => igjen(tur, true)}><RotateCcw size={18} aria-hidden="true" />Samme tur igjen</button><button className="ok-knapp lys" onClick={tilStart}>Bytt innstillinger</button></div>
        <p className="ok-variant">«Samme tur igjen» gir deg de samme situasjonene og det samme været. En ny variant følger samme vei, men med andre situasjoner.</p>
        <div className="ok-kolonner">
            <div>
                <h2>{liste.length ? 'Dette bør du øve på' : 'Ingen merknader'}</h2>
                {liste.length === 0 && <p>{modus === 'oving' ? 'Prøv turen som prøve, uten tips underveis.' : 'Prøv å styre selv, hvis du ikke har gjort det.'}</p>}
                <ol className="ok-liste">{liste.map((o, i) => <li key={o.id + o.t} id={funnId(o)} className={o.alvor} style={{ '--nr': `"${i + 1}"` } as CSSProperties}><small>{alvornavn[o.alvor]} · {temanavn[o.tema]}</small><h3>{o.tittel}</h3><p>{o.forklaring}{o.lenke && <> <Link to={o.lenke}>Les mer</Link></>}</p>
                    {klart.includes(o) && <p className="ok-klart"><Check size={18} aria-hidden="true" />Det gikk bra da du prøvde på nytt.</p>}
                    <button className="ok-omigjen" onClick={() => provPaaNytt(o)}><RotateCcw size={17} aria-hidden="true" />{klart.includes(o) ? 'Prøv en gang til' : 'Prøv situasjonen på nytt'}</button></li>)}</ol>
                {liste.length === 0 && braliste}
            </div>
            <aside>
                <Kart tur={tur} observasjoner={liste} />
                <dl><div><dt>Kjøretid</dt><dd>{min} min {sek} s</dd></div>{rapport.kontroll !== null && <div><dt>Sikkerhetskontroll</dt><dd>{rapport.kontroll ? 'Riktig' : 'Øv mer'}</dd></div>}</dl>
                {liste.length > 0 && braliste}
            </aside>
        </div>
        <p className="ok-dempet">Slik vurderer simulatoren: En merknad teller 1 og en alvorlig feil 3. Du består med høyst {bestattGrense} til sammen, hvis sensor ikke måtte gripe inn. Dette er vår egen regel for øving. På den ekte prøven gjør sensor en helhetsvurdering. Les <Link to="/laeringsressurser/oppkjoring/">hva sensor ser etter</Link>.</p>
    </section>
}

function Kart({ tur, observasjoner }: { tur: TurId, observasjoner: Observasjon[] }) {
    const { rute, startS, navn } = turer[tur], v = Math.min(...rute.x), n = Math.max(...rute.y), skala = Math.max((Math.max(...rute.x) - v) / 96, (n - Math.min(...rute.y)) / 72)
    const bredde = (Math.max(...rute.x) - v) / skala, hoyde = (n - Math.min(...rute.y)) / skala
    const punkt = (s: number) => { const p = rute.ved(s); return [(p.x - v) / skala, (n - p.y) / skala] }
    const linje = Array.from({ length: Math.ceil(rute.lengde / 8) }, (_, i) => punkt(i * 8).map(n => n.toFixed(1)).join(' ')).join(' L')
    const [ax, ay] = punkt(startS)
    return <figure className="ok-kart"><svg viewBox={`${bredde / 2 - 54} ${hoyde / 2 - 42} 108 84`} role="img" aria-label="Kart over ruta med merker der du fikk tilbakemelding">
        <path d={'M' + linje} /><circle className="start" cx={ax} cy={ay} r="1.8" />
        {observasjoner.map((o, i) => { const [x, y] = punkt(o.s), tett = observasjoner.slice(0, i).filter(q => Math.abs(q.s - o.s) < 35).length; return <g key={o.id + o.t} className={o.alvor} transform={`translate(${x + (x > bredde * .6 ? -1 : 1) * tett * 5.2} ${y})`}><circle r="2.9" /><text y="1.15">{i + 1}</text></g> })}
    </svg><figcaption>{observasjoner.length ? `${navn}. Tallene viser hvor det skjedde.` : `${navn}. Ruta du kjørte.`}</figcaption></figure>
}
