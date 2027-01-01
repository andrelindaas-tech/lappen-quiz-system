import { useCallback, useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type PointerEvent as Peker } from 'react'
import { Helmet } from 'react-helmet-async'
import { ArrowLeft, ArrowRight, Check, CircleAlert, CircleParking, Eye, Flag, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import Link from '../InternalLink'
import { createGameAnalytics } from '../../utils/gameAnalytics'
import { holdTab, trykk, useHeltBilde, useMobil, useUtenMarkering } from './betjening'
import { alvornavn, temanavn } from './felles'
import { lagLyd } from './lyd'
import { tegnOversikt } from './oversikt'
import { lagRygging, ovelser, ovelserekke, ryggepilot, type Gir, type Hendelse, type Hjelp, type OvelseId, type Rygging } from './rygging'
import { vekt, type Blikk, type Observasjon, type Side } from './simulering'
import type { Verden } from './verden'

const lagring = 'tt-oppkjoring-rygging-v1'
export const klarteOvelser = (): string[] => { try { const l = JSON.parse(localStorage.getItem(lagring) ?? '[]'); return Array.isArray(l) ? l : [] } catch { return [] } }
const utvikling = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null

type TilPause = MutableRefObject<(() => boolean) | undefined>

export default function RyggeOvelse({ start, hjelp: valgt, tilPause, tilbake }: { start: OvelseId, hjelp: Hjelp, tilPause: TilPause, tilbake: () => void }) {
    const [hjelp, setHjelp] = useState(valgt)
    const [id, setId] = useState(start), [runde, setRunde] = useState(0), [resultat, setResultat] = useState<Rygging | null>(null)
    const [maaling] = useState(() => createGameAnalytics('oppkjoring_rygging'))
    useEffect(() => { maaling.view(); maaling.start() }, [maaling])
    const ferdig = useCallback((s: Rygging) => {
        const bra = !s.observasjoner.some(o => o.alvor !== 'merknad')
        if (bra) try { localStorage.setItem(lagring, JSON.stringify([...new Set([...klarteOvelser(), s.ovelse.id])])) } catch { /* privat nettlesing */ }
        maaling.complete({ score: Number(bra), total: 1 })
        setResultat(s); requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' }))
    }, [maaling])
    const kjor = (neste: OvelseId, nyHjelp = hjelp) => { setHjelp(nyHjelp); if (resultat) { maaling.replay({ score: 0, total: 1 }); maaling.start() } setId(neste); setResultat(null); setRunde(n => n + 1) }
    return <>
        <Helmet><title>Øv på rygging og parkering i simulator</title></Helmet>
        {resultat ? <Vurdering sim={resultat} igjen={kjor} tilbake={tilbake} /> : <Kjoring key={`${id}-${runde}`} id={id} hjelp={hjelp} tilPause={tilPause} ferdig={ferdig} omigjen={() => kjor(id)} tilbake={tilbake} />}
    </>
}

function Kjoring({ id, hjelp: nivaa, tilPause, ferdig, omigjen, tilbake }: { id: OvelseId, hjelp: Hjelp, tilPause: TilPause, ferdig: (s: Rygging) => void, omigjen: () => void, tilbake: () => void }) {
    const hjelp = nivaa !== 'ingen', styrer = nivaa === 'styr'
    const lerret = useRef<HTMLCanvasElement>(null), kart = useRef<HTMLCanvasElement>(null), knott = useRef<HTMLDivElement>(null), verden = useRef<Verden>(), lyd = useRef<ReturnType<typeof lagLyd>>()
    const sim = useRef<Rygging>(); if (!sim.current) sim.current = lagRygging(id, { hjelp: nivaa })
    const inn = useRef({ gass: 0, brems: 0, venstre: 0, hoyre: 0, ratt: 0, rett: false, dra: null as number | null }), blikk = useRef<Blikk | null>(null)
    const [lastet, setLastet] = useState<'laster' | 'klar' | 'feil'>('laster'), [forsok, setForsok] = useState(0), [pause, setPause] = useState(false), [stille, setStille] = useState(false)
    const [ser, setSer] = useState<Blikk | null>(null), [gir, setGir] = useState<Gir>('D'), [blink, setBlink] = useState<Side | null>(null), [staar, setStaar] = useState(true), [inne, setInne] = useState(false), mobil = useMobil()
    const [raad, setRaad] = useState(''), [beskjed, setBeskjed] = useState<{ id: number, slag: 'feil' | 'bra', tekst: string } | null>(null), [inngrep, setInngrep] = useState<Observasjon | null>(null)
    const levende = useRef({ pause }); levende.current = { pause }

    useUtenMarkering()
    useHeltBilde()
    useEffect(() => { document.body.classList.add('ok-laas'); return () => document.body.classList.remove('ok-laas') }, [])
    useEffect(() => {
        let borte = false, v: Verden | undefined
        const flate = lerret.current!, tapt = () => { if (!borte && v) setLastet('feil') }
        flate.addEventListener('webglcontextlost', tapt)
        import('./verden').then(m => m.lagVerden(flate, { enkel: matchMedia('(pointer: coarse)').matches || innerWidth < 900, ekstra: ovelser[id].ekstra, oving: true, avbrutt: () => borte }))
            .then(x => { if (!x) return; if (borte) { x.fjern(); return } v = x; verden.current = x; setLastet('klar') })
            .catch(feil => { console.error(feil); if (!borte) setLastet('feil') })
        return () => { borte = true; flate.removeEventListener('webglcontextlost', tapt); v?.fjern(); verden.current = undefined }
    }, [forsok, id])
    useEffect(() => { try { lyd.current = lagLyd() } catch { /* uten lyd */ } return () => { lyd.current?.lukk(); lyd.current = undefined } }, [])
    useEffect(() => { lyd.current?.stille(stille) }, [stille])
    useEffect(() => {
        tilPause.current = () => { if (lastet !== 'klar' || levende.current.pause) return false; setPause(true); return true }
        return () => { tilPause.current = undefined }
    }, [lastet, tilPause])

    // Blikket blir der du setter det, så hendene er ledige til ratt og gass.
    const seg = useCallback((b: Blikk) => { blikk.current = blikk.current === b ? null : b; if (blikk.current) sim.current!.se(b); setSer(blikk.current) }, [])
    const gibli = useCallback((s: Side) => { sim.current!.blink(s); setBlink(sim.current!.bil.blink) }, [])
    const skift = useCallback(() => { const s = sim.current!; if (s.velgGir(s.gir === 'R' ? 'D' : 'R')) setGir(s.gir) }, [])
    const lever = useCallback(() => { const s = sim.current!; if (Math.abs(s.bil.v) > .05 || s.ferdig || s.inngrep) return; s.avslutt(); if (s.ferdig) ferdig(s) }, [ferdig])

    useEffect(() => {
        if (lastet !== 'klar') return
        const s = sim.current!, w = verden.current!, auto = utvikling?.has('auto'), til = Number(utvikling?.get('til') ?? 0)
        let ramme = 0, forrige = performance.now(), nr = 0, sistRaad = '', kandidat = '', kandidatTid = 0, stod = true, varInne = false, bildenr = 0, bort: ReturnType<typeof setTimeout> | undefined
        const ta = (m: Hendelse) => {
            if (m.type === 'inngrep') { setInngrep(s.inngrep); lyd.current?.varsel(true); return }
            if (!hjelp) return
            if (m.type === 'feil') lyd.current?.varsel(false); else lyd.current?.bra()
            clearTimeout(bort); setBeskjed({ id: ++nr, slag: m.type, tekst: m.tekst.replace(/\.?$/, '.') }); bort = setTimeout(() => setBeskjed(null), 4500)
        }
        if (auto && til) while (s.t < til) s.steg(ryggepilot(s), 1 / 60)
        if (import.meta.env.DEV) Object.assign(window, { oppkjoring: { sim: s, verden: w, inn: inn.current } })
        const bilde = (naa: number) => {
            const dt = Math.min(.1, (naa - forrige) / 1000), i = inn.current, p = levende.current.pause || !!s.inngrep; forrige = naa
            if (!p) {
                const antall = Math.max(1, Math.ceil(dt * 60 - .2)), d = dt / antall
                for (let n = 0; n < antall && dt > 0 && !s.inngrep; n++) {
                    if (i.venstre || i.hoyre) { i.rett = false; i.ratt = Math.max(-1, Math.min(1, i.ratt + (i.hoyre - i.venstre) * 1.15 * d)) }
                    else if (i.rett) { i.ratt -= Math.sign(i.ratt) * Math.min(Math.abs(i.ratt), 1.6 * d); if (!i.ratt) i.rett = false }
                    const k = auto ? ryggepilot(s) : { gass: i.gass, brems: i.brems, ratt: i.ratt }
                    if (auto) i.ratt = k.ratt; else if (styrer) i.ratt = s.bil.ratt
                    if (blikk.current) s.se(blikk.current)
                    s.steg(k, d).forEach(ta)
                }
            }
            const naaStaar = Math.abs(s.bil.v) < .05; if (naaStaar !== stod) { stod = naaStaar; setStaar(naaStaar) }
            const naaInne = s.plan?.fase === 'framme' || s.plassering().inne; if (naaInne !== varInne) { varInne = naaInne; setInne(naaInne) }
            if (auto) setGir(s.gir)
            if (hjelp) {
                // Et nytt råd må gjelde et øyeblikk før det vises, så teksten ikke blafrer.
                const tekst = s.raad(); if (tekst !== kandidat) { kandidat = tekst; kandidatTid = naa }
                if (kandidat !== sistRaad && (naa - kandidatTid > 260 || !sistRaad)) { sistRaad = kandidat; setRaad(kandidat) }
                if (kart.current && bildenr++ % 2 === 0) tegnOversikt(kart.current, s)
            }
            knott.current?.style.setProperty('--ratt', String(s.bil.ratt))
            if (s.plan) { knott.current?.style.setProperty('--maal', String(s.plan.ratt)); knott.current?.classList.toggle('treff', Math.abs(s.plan.ratt - s.bil.ratt) < .22) }
            const tid = naa / 1000
            if (p) lyd.current?.pause(); else lyd.current?.kjor(Math.abs(s.bil.v), i.gass * .6, i.brems, !!s.bil.blink, tid % .74 < .4)
            w.tegn(s, p ? 0 : dt, { blikk: blikk.current, visning: 'forer', tid, grense: null, rygging: s })
            ramme = requestAnimationFrame(bilde)
        }
        ramme = requestAnimationFrame(bilde)
        const obs = new ResizeObserver(() => w.storrelse()); obs.observe(lerret.current!)
        const skjult = () => { if (document.hidden) { lyd.current?.pause(); setPause(true) } }
        document.addEventListener('visibilitychange', skjult)
        return () => { cancelAnimationFrame(ramme); obs.disconnect(); clearTimeout(bort); document.removeEventListener('visibilitychange', skjult) }
    }, [lastet, hjelp, styrer])

    useEffect(() => {
        const taster: Record<string, 'gass' | 'brems' | 'venstre' | 'hoyre'> = { ArrowUp: 'gass', ArrowDown: 'brems', ArrowLeft: 'venstre', ArrowRight: 'hoyre', Space: 'brems' }
        const blikktast: Record<string, Blikk> = { KeyA: 'v', KeyD: 'h', KeyS: 'm', KeyW: 'b' }
        const ned = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return
            if (e.code === 'Tab') { holdTab(e); return }
            const knapp = e.target instanceof HTMLElement && e.target.closest('button,a')
            if (levende.current.pause || sim.current!.inngrep) { if (e.code === 'Escape' && !e.repeat && !sim.current!.inngrep) setPause(false); return }
            if (taster[e.code]) { e.preventDefault(); inn.current[taster[e.code]] = 1 }
            if (e.repeat) return
            if (blikktast[e.code]) seg(blikktast[e.code])
            if (e.code === 'KeyR') skift()
            if (e.code === 'KeyF') inn.current.rett = true
            if (id === 'luke' && e.code === 'KeyQ') gibli('v')
            if (id === 'luke' && e.code === 'KeyE') gibli('h')
            if (e.code === 'Enter' && !knapp) lever()
            if (e.code === 'KeyP' || e.code === 'Escape') setPause(true)
        }
        const opp = (e: KeyboardEvent) => { if (taster[e.code]) inn.current[taster[e.code]] = 0 }
        const slipp = () => { Object.assign(inn.current, { gass: 0, brems: 0, venstre: 0, hoyre: 0 }) }
        addEventListener('keydown', ned); addEventListener('keyup', opp); addEventListener('blur', slipp)
        return () => { removeEventListener('keydown', ned); removeEventListener('keyup', opp); removeEventListener('blur', slipp) }
    }, [seg, gibli, skift, lever, id])

    const hold = (navn: 'gass' | 'brems') => {
        const av = () => { inn.current[navn] = 0 }
        return { onPointerDown: (e: Peker<HTMLButtonElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); inn.current[navn] = 1 }, onPointerUp: av, onPointerCancel: av, onLostPointerCapture: av, onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault() }
    }
    // Rattet følger fingeren fra der du tar tak, og blir stående når du slipper.
    const taRatt = (e: Peker<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); inn.current.dra = e.clientX; inn.current.rett = false }
    const draRatt = (e: Peker<HTMLDivElement>) => { const i = inn.current; if (i.dra === null) return; i.ratt = Math.max(-1, Math.min(1, i.ratt + (e.clientX - i.dra) / (e.currentTarget.clientWidth * .4))); i.dra = e.clientX }
    const slippRatt = () => { inn.current.dra = null }
    const blikknapp = (b: Blikk, navn: string, tast: string, aria: string) => <button className={ser === b ? 'paa' : ''} aria-pressed={ser === b} {...trykk(() => seg(b))} aria-label={aria}><Eye /><small>{navn}</small><kbd>{tast}</kbd></button>

    return <div className="ok-kjoring ok-rygging inne">
        <h1 className="ok-skjult">{ovelser[id].navn}</h1>
        <canvas key={forsok} ref={lerret} role="img" aria-label="Utsikt fra førerplassen" />
        {lastet === 'klar' && <>
            <div className="ok-overst">
                <div className="ok-instruks" aria-live="polite"><span key={raad}><CircleParking aria-hidden="true" /><b>{hjelp ? raad : id === 'luke' ? 'Rygg inn i luka på høyre side. Trykk Ferdig når du er fornøyd.' : `Rygg inn på den ledige plassen til ${id === 'hoyre' ? 'høyre' : 'venstre'}. Trykk Ferdig når du er fornøyd.`}</b></span></div>
                <div className="ok-verktoy">
                    {!mobil && <button onClick={() => setStille(!stille)} aria-label={stille ? 'Slå på lyd' : 'Slå av lyd'}>{stille ? <VolumeX /> : <Volume2 />}</button>}
                    <button onClick={() => setPause(true)} aria-label="Pause"><Pause /></button>
                </div>
                <div className="ok-beskjed" aria-live="polite">{beskjed && !inngrep && <p key={beskjed.id} className={beskjed.slag}>{beskjed.slag === 'bra' ? <Check aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}<span>{beskjed.tekst}</span></p>}</div>
            </div>
            {hjelp && <canvas ref={kart} className="ok-oversikt" role="img" aria-label="Bilen og plassen sett ovenfra" />}
            <div className="ok-nede">
                <div className="ok-hender">
                    <div className="ok-rattrad">
                        <div ref={knott} className={'ok-ratt' + (styrer ? ' laast' : '')} onPointerDown={styrer ? undefined : taRatt} onPointerMove={draRatt} onPointerUp={slippRatt} onPointerCancel={slippRatt} aria-hidden="true">{hjelp && !styrer && <b />}<i /></div>
                        {styrer ? <span className="ok-styrer">Bilen styrer</span> : <button {...trykk(() => { inn.current.rett = true })}>Rett opp<kbd>F</kbd></button>}
                    </div>
                    <div className="ok-knapper">
                        {id === 'luke' && <button className={'ok-blink' + (blink === 'h' ? ' paa' : '')} aria-pressed={blink === 'h'} {...trykk(() => gibli('h'))} aria-label="Blink til høyre"><ArrowRight /><small>Blink</small><kbd>E</kbd></button>}
                        {blikknapp('v', 'Venstre', 'A', 'Se til venstre')}
                        {blikknapp('b', 'Bakover', 'W', 'Se bakover')}
                        {blikknapp('h', 'Høyre', 'D', 'Se til høyre')}
                        {!mobil && blikknapp('m', 'Speil', 'S', 'Se i innvendig speil')}
                    </div>
                </div>
                {/* På mobil vises knappen først når den trengs. Uten hjelp skal den ikke røpe om bilen står riktig. */}
                <button className="ok-ferdig" disabled={!staar || mobil && hjelp && !inne} onClick={lever}><Check aria-hidden="true" />Ferdig</button>
                <div className="ok-pedaler">
                    <button className="ok-gir" disabled={!staar} {...trykk(skift)} aria-label={gir === 'R' ? 'Bilen står i revers. Sett den i D for å kjøre fram.' : 'Bilen står i D. Sett den i revers.'}><span className={gir === 'R' ? 'valgt' : ''}>R</span><span className={gir === 'D' ? 'valgt' : ''}>D</span><kbd>R</kbd></button>
                    <button className="brems" {...hold('brems')}>Brems</button>
                    <button className="gass" {...hold('gass')}>Gass</button>
                </div>
            </div>
        </>}
        {lastet !== 'klar' && <div className="ok-dekke"><div role="status"><h2>{lastet === 'laster' ? 'Gjør bilen klar …' : '3D-bildet stoppet'}</h2><p>{lastet === 'laster' ? ovelser[id].tekst : 'Prøv igjen. Hjelper det ikke, må du bruke en nettleser som støtter 3D-grafikk (WebGL).'}</p>{lastet === 'feil' && <div className="ok-rad"><button className="ok-knapp" onClick={() => { setLastet('laster'); setForsok(n => n + 1) }}>Prøv igjen</button><button className="ok-knapp lys" onClick={tilbake}>Tilbake</button></div>}</div></div>}
        {inngrep && <div className="ok-dekke"><div role="alertdialog" aria-labelledby="ok-inngrep"><small className="ok-merke">{inngrep.id === 'dult' ? 'Sammenstøt' : 'Sensor bremset'}</small><h2 id="ok-inngrep">{inngrep.tittel}</h2><p>{inngrep.forklaring}</p><div className="ok-rad"><button className="ok-knapp" autoFocus onClick={() => { sim.current!.fortsett(); setInngrep(null); Object.assign(inn.current, { gass: 0, brems: 0 }) }}><Play size={19} aria-hidden="true" />Fortsett herfra</button><button className="ok-knapp lys" onClick={omigjen}>Start på nytt</button></div></div></div>}
        {pause && !inngrep && lastet === 'klar' && <div className="ok-dekke"><div role="dialog" aria-label="Pause"><h2>Pause</h2><p>Bilen står stille til du fortsetter.</p>{mobil && <div className="ok-innstillinger"><button onClick={() => setStille(!stille)}>Lyd<b>{stille ? 'Av' : 'På'}</b></button></div>}<div className="ok-rad"><button className="ok-knapp" autoFocus onClick={() => setPause(false)}><Play size={19} aria-hidden="true" />Fortsett</button><button className="ok-knapp lys" onClick={omigjen}>Start på nytt</button><button className="ok-knapp lys" onClick={tilbake}>Avslutt</button></div></div></div>}
    </div>
}

function Vurdering({ sim, igjen, tilbake }: { sim: Rygging, igjen: (id: OvelseId, hjelp?: Hjelp) => void, tilbake: () => void }) {
    const bilde = useRef<HTMLCanvasElement>(null), { ovelse: o, observasjoner, bra } = sim, p = sim.plassering()
    useEffect(() => { const tegn = () => bilde.current && tegnOversikt(bilde.current, sim, { spor: true }); tegn(); addEventListener('resize', tegn); return () => removeEventListener('resize', tegn) }, [sim])
    const liste = [...observasjoner].sort((a, b) => vekt[b.alvor] - vekt[a.alvor]), klarte = !liste.some(x => x.alvor !== 'merknad'), neste = ovelserekke[(ovelserekke.indexOf(o.id) + 1) % ovelserekke.length]
    const videre: Hjelp | null = !klarte || sim.hjelp === 'ingen' ? null : sim.hjelp === 'styr' ? 'tips' : 'ingen'
    const cm = (n: number) => `${Math.max(0, Math.round(n * 100))} cm`
    return <div className="ok"><section className="ok-resultat">
        <header className={klarte ? 'bestatt' : 'ikke'}>{klarte ? <Flag aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}<div><h1>{klarte ? liste.length ? 'Bilen står på plass' : 'Fint parkert' : 'Prøv en gang til'}</h1><p>{klarte ? liste.length ? 'Du rygget trygt. Se på punktene under neste gang.' : 'Du så deg rundt, ventet på andre og satte bilen riktig.' : 'Ta deg god tid. Du kan stanse, kjøre fram og rette opp så mye du vil.'}</p></div></header>
        <div className="ok-rad">{videre && <button className="ok-knapp" onClick={() => igjen(o.id, videre)}><Play size={18} aria-hidden="true" />{videre === 'tips' ? 'Prøv å styre selv' : 'Prøv uten hjelp'}</button>}<button className={'ok-knapp' + (videre ? ' lys' : '')} onClick={() => igjen(klarte ? neste : o.id)}><Play size={18} aria-hidden="true" />{klarte ? `Neste: ${ovelser[neste].navn}` : 'Prøv igjen'}</button><button className="ok-knapp lys" onClick={() => igjen(klarte ? o.id : neste)}>{klarte ? 'Samme øvelse igjen' : `Neste: ${ovelser[neste].navn}`}</button><button className="ok-knapp lys" onClick={tilbake}><ArrowLeft size={18} aria-hidden="true" />Tilbake</button></div>
        <div className="ok-kolonner">
            <div>
                {liste.length > 0 && <><h2>Dette bør du øve på</h2><ol className="ok-liste">{liste.map((x, i) => <li key={x.id} className={x.alvor} style={{ '--nr': `"${i + 1}"` } as CSSProperties}><small>{x.id === 'dult' ? 'Sammenstøt' : alvornavn[x.alvor]} · {temanavn[x.tema]}</small><h3>{x.tittel}</h3><p>{x.forklaring}{x.lenke && <> <Link to={x.lenke}>Les mer</Link></>}</p></li>)}</ol></>}
                {bra.length > 0 && <><h2 className="ok-luft">Dette gjorde du bra</h2><ul className="ok-bra">{bra.map(b => <li key={b}><Check size={18} aria-hidden="true" />{b}</li>)}</ul></>}
            </div>
            <aside>
                <figure className="ok-kart"><canvas ref={bilde} role="img" aria-label="Sporet bilen fulgte, og hvor den ble stående" /><figcaption>Hvit strek: kjørt fram. Gul strek: rygget.</figcaption></figure>
                {p.inne && <dl>
                    {o.id === 'luke' ? <><div><dt>Til fortauet</dt><dd>{cm(p.side[1])}</dd></div><div><dt>Til bilen foran</dt><dd>{cm(p.ende[0])}</dd></div><div><dt>Til bilen bak</dt><dd>{cm(p.ende[1])}</dd></div></> : <><div><dt>Til linja på venstre side</dt><dd>{cm(p.side[0])}</dd></div><div><dt>Til linja på høyre side</dt><dd>{cm(p.side[1])}</dd></div></>}
                    <div><dt>Skjevhet</dt><dd>{Math.abs(p.skjev).toFixed(0)}°</dd></div>
                </dl>}
            </aside>
        </div>
        <p className="ok-dempet">Les mer om <Link to="/laeringsressurser/rygging-og-vending/">rygging og vending</Link>. I bilen må du også bruke lyd og følelse. Øv på en tom plass sammen med den som sitter på.</p>
    </section></div>
}
