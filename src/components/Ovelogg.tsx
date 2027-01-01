// Øvingslogg for øvelseskjøring, light-utgave. Skjult testside: ingen lenker hit, og noindex.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Helmet } from 'react-helmet-async'
import { Check, ChevronDown, Play, Square, Trash2 } from 'lucide-react'
import Link from './InternalLink'
import { OVINGSTRINN } from '../data/ovingstrinn'
import { useGpsTrip } from '../hooks/useGpsTrip'
import { DEFAULT_GOAL_KM, loadKjorelogg, newTripId, parseBackup, saveKjorelogg, type KjoreloggData, type SkillRating } from '../utils/kjoreloggStore'
import { leggTilTur, nesteTur, tall, varighet } from '../utils/ovelogg'
import { antall, motForrige, type Hendelse } from '../utils/mykKjoring'
import './Ovelogg.css'

/** En tur som er kjørt, men ikke lagret. Ligger på enheten, så den ikke forsvinner hvis siden lukkes. */
interface Utkast { dato: string; km: string; min: string; gpsKm?: number; hull?: boolean; hendelser?: Hendelse[] }
const UTKAST = 'tt_ovelogg_utkast'
const NAVN = Object.fromEntries(OVINGSTRINN.flatMap(t => t.ferdigheter).map(f => [f.id, f.navn]))

const isoDag = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const visDag = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long' })
const km = (n: number) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1 })
const klokke = (ms: number) => {
    const s = Math.floor(ms / 1000), t = Math.floor(s / 3600), to = (n: number) => String(n).padStart(2, '0')
    return `${t ? `${t}:` : ''}${t ? to(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${to(s % 60)}`
}
function lesUtkast(): Utkast | null {
    try { return JSON.parse(localStorage.getItem(UTKAST) ?? 'null') } catch { return null }
}
function lagreUtkast(u: Utkast | null) {
    try { if (u) localStorage.setItem(UTKAST, JSON.stringify(u)); else localStorage.removeItem(UTKAST) } catch { /* privat modus */ }
}

const flertall = (n: number, en: string, flere: string) => n === 0 ? `Ingen ${flere}` : `${n} ${n === 1 ? en : flere}`

/** Ingen karakter: bare et tall og noe å snakke om. Vises først når turen er over. */
function MykKjoring({ hendelser, km: lengde, forrige, rett }: { hendelser: Hendelse[]; km: number; forrige?: { brems?: number; km: number }; rett: (i: number) => void }) {
    const brems = antall(hendelser, 'brems'), gass = antall(hendelser, 'gass'), mot = motForrige({ brems, km: lengde }, forrige)
    return (
        <section aria-labelledby="ol-myk">
            <h3 id="ol-myk">Myk kjøring</h3>
            <p>
                {flertall(brems, 'hard bremsing', 'harde bremsinger')}{gass > 0 && ` og ${gass} gang${gass === 1 ? '' : 'er'} med hard gass`}.
                {mot && (mot === 'like' ? ' Omtrent som forrige tur.' : ` Det er ${mot} per mil enn forrige tur.`)}
            </p>
            {hendelser.length > 0 && <>
                <p className="ol-liten">Snakk om hva som skjedde. Så dere faren sent, eller var det riktig å bremse hardt?</p>
                <ul className="ol-liste">{hendelser.map((h, i) => (
                    <li key={i} className={h.feil ? 'er-feil' : undefined}>
                        <span>{h.type === 'brems' ? 'Hard brems' : 'Hard gass'} etter {h.min} min<small>fra {h.fra} til {h.til} km/t</small></span>
                        <button type="button" aria-pressed={Boolean(h.feil)} onClick={() => rett(i)}>Stemmer ikke</button>
                    </li>
                ))}</ul>
            </>}
        </section>
    )
}

export default function Ovelogg() {
    const [data, setData] = useState<KjoreloggData>({ trips: [], ratings: {}, goalKm: DEFAULT_GOAL_KM })
    const [utkast, setUtkast] = useState<Utkast | null>(null)
    const [vurdert, setVurdert] = useState<Record<string, SkillRating>>({})
    const [trinnNr, setTrinnNr] = useState(1)
    const [notat, setNotat] = useState('')
    const [melding, setMelding] = useState('')
    const fil = useRef<HTMLInputElement>(null)
    const topp = useRef<HTMLDivElement>(null)
    const gps = useGpsTrip()

    // Leses etter hydrering, så den prerendrede siden er lik for alle.
    useEffect(() => {
        const d = loadKjorelogg()
        setData(d)
        setTrinnNr(nesteTur(d.ratings)?.trinn.trinn ?? 5)
        setUtkast(lesUtkast())
    }, [])

    const neste = nesteTur(data.ratings)
    // Mister vi GPS-en midt i en tur, skal turen fortsatt vises, så den kan avsluttes og lagres.
    const kjorer = gps.status === 'starting' || gps.status === 'running' || (gps.status === 'error' && gps.km > 0)
    const sumKm = data.trips.reduce((s, t) => s + t.km, 0), sumMin = data.trips.reduce((s, t) => s + t.minutes, 0)
    const trinn = OVINGSTRINN[trinnNr - 1]

    const oppdater = (d: KjoreloggData) => { setData(d); saveKjorelogg(d) }
    const settUtkast = (u: Utkast | null) => { setUtkast(u); lagreUtkast(u) }
    const nyttUtkast = (u: Utkast) => {
        settUtkast(u); setVurdert({}); setNotat(''); setMelding(''); setTrinnNr(neste?.trinn.trinn ?? 5)
        requestAnimationFrame(() => topp.current?.scrollIntoView({ block: 'start' }))
    }

    const start = () => { setMelding(''); gps.start() }
    const stopp = () => {
        const r = gps.stop()
        if (r) nyttUtkast({ dato: isoDag(new Date(r.startedAt)), km: km(r.km), min: String(r.minutes), gpsKm: r.km, hull: r.hadGaps, hendelser: r.hendelser })
    }

    const lagre = (e: FormEvent) => {
        e.preventDefault()
        if (!utkast) return
        const k = Math.round(tall(utkast.km) * 10) / 10, m = Math.round(tall(utkast.min))
        if (!utkast.dato || !(k > 0) || !(m > 0)) { setMelding('Fyll inn dato, kilometer og minutter.'); return }
        const { gpsKm, hendelser } = utkast
        oppdater(leggTilTur(data, {
            id: newTripId(), date: utkast.dato, km: k, minutes: m, conditions: [], skills: Object.keys(vurdert), note: notat.trim(),
            ...gpsKm !== undefined && gpsKm !== k && { gpsKm },
            ...hendelser && { brems: antall(hendelser, 'brems'), gass: antall(hendelser, 'gass'), feilmeldt: hendelser.filter(h => h.feil).length },
        }, vurdert))
        settUtkast(null)
        setMelding(`Turen er lagret: ${km(k)} km.`)
        requestAnimationFrame(() => topp.current?.scrollIntoView({ block: 'start' }))
    }

    const slett = (id: string) => {
        if (window.confirm('Vil du slette denne turen?')) oppdater({ ...data, trips: data.trips.filter(t => t.id !== id) })
    }
    const lastNed = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
        const a = document.createElement('a')
        a.href = url; a.download = `ovelogg-${isoDag(new Date())}.json`; a.click()
        URL.revokeObjectURL(url)
    }
    const hentInn = async (f: File) => {
        const ny = parseBackup(await f.text())
        if (!ny) { setMelding('Filen er ikke en øvingslogg herfra.'); return }
        if (data.trips.length && !window.confirm('Dette erstatter loggen på denne telefonen. Vil du fortsette?')) return
        oppdater(ny); setMelding(`Hentet inn ${ny.trips.length} turer.`)
    }

    const valg = (id: string, navn: string, verdi: SkillRating | undefined, sett: (v: SkillRating) => void) => (
        <li key={id}>
            <span>{navn}</span>
            <span className="ol-valg" role="group" aria-label={navn}>
                {([[1, 'På vei'], [2, 'Sitter']] as const).map(([v, tekst]) => (
                    <button key={v} type="button" aria-pressed={verdi === v} onClick={() => sett(v)}>{tekst}</button>
                ))}
            </span>
        </li>
    )

    return (
        <div className="container ol" ref={topp}>
            <Helmet>
                <title>Øvingslogg (test) | Teori-test.no</title>
                <meta name="description" content="Testside for øvingslogg." />
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            <h1>Øvingslogg <small>Test</small></h1>
            {melding && <p className="ol-melding" role="status">{melding}</p>}

            {kjorer ? (
                <section className="ol-kort ol-kjorer" aria-label="Turen er i gang">
                    <p className="ol-liten">{gps.status === 'starting' ? 'Finner posisjonen …' : gps.status === 'error' ? 'GPS-en er av' : 'Turen er i gang'}</p>
                    <p className="ol-tid" role="timer">{klokke(gps.elapsedMs)}</p>
                    <p className="ol-km">{gps.km.toLocaleString('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km</p>
                    <p className="ol-liten">{gps.wakeLockOn ? 'Skjermen holdes på mens dere kjører.' : 'Hold skjermen på. Låses den, stopper tellingen.'}</p>
                    {gps.hadGaps && <p className="ol-liten">GPS-en har vært borte en stund, så kilometerne kan bli litt for få.</p>}
                    {gps.error && <p className="ol-liten">{gps.error}</p>}
                    <button type="button" className="ol-knapp" onClick={stopp}><Square size={18} aria-hidden="true" /> Avslutt turen</button>
                    <button type="button" className="ol-tekstknapp" onClick={() => window.confirm('Vil du forkaste turen?') && gps.cancel()}>Forkast</button>
                </section>
            ) : utkast ? (
                <form className="ol-kort" onSubmit={lagre} noValidate>
                    <h2>{utkast.gpsKm !== undefined ? 'Hvordan gikk turen?' : 'Legg inn en tur'}</h2>
                    {utkast.hull && <p className="ol-liten">GPS-en var borte en stund. Sjekk kilometerne mot bilen.</p>}
                    <div className="ol-felt">
                        <label>Kilometer<input inputMode="decimal" value={utkast.km} onChange={e => settUtkast({ ...utkast, km: e.target.value })} /></label>
                        <label>Minutter<input inputMode="numeric" value={utkast.min} onChange={e => settUtkast({ ...utkast, min: e.target.value })} /></label>
                        <label>Dato<input type="date" value={utkast.dato} onChange={e => settUtkast({ ...utkast, dato: e.target.value })} /></label>
                    </div>
                    {utkast.hendelser && <MykKjoring hendelser={utkast.hendelser} km={tall(utkast.km)} forrige={data.trips.find(t => t.brems !== undefined)}
                        rett={i => settUtkast({ ...utkast, hendelser: utkast.hendelser?.map((h, j) => j === i ? { ...h, feil: !h.feil } : h) })} />}
                    <h3>Hva øvde dere på?</h3>
                    <p className="ol-liten">Velg bare det dere øvde på. Resten kan stå tomt.</p>
                    <div className="ol-trinnvalg" role="group" aria-label="Velg trinn">
                        {OVINGSTRINN.map(t => <button key={t.trinn} type="button" aria-pressed={t.trinn === trinnNr} aria-label={`Trinn ${t.trinn}: ${t.sted}`} onClick={() => setTrinnNr(t.trinn)}>{t.trinn}</button>)}
                        <span>{trinn.sted}</span>
                    </div>
                    <ul className="ol-liste">
                        {trinn.ferdigheter.map(f => valg(f.id, f.navn, vurdert[f.id], v => setVurdert(({ [f.id]: gammel, ...resten }) => gammel === v ? resten : { ...resten, [f.id]: v })))}
                    </ul>
                    <details className="ol-mer"><summary>Legg til et notat <ChevronDown size={16} aria-hidden="true" /></summary>
                        <textarea rows={3} value={notat} onChange={e => setNotat(e.target.value)} aria-label="Notat" />
                    </details>
                    <button type="submit" className="ol-knapp"><Check size={18} aria-hidden="true" /> Lagre turen</button>
                    <button type="button" className="ol-tekstknapp" onClick={() => window.confirm('Vil du forkaste turen?') && settUtkast(null)}>Forkast</button>
                </form>
            ) : (
                <section className="ol-kort">
                    <h2>{neste ? `Neste tur: ${neste.trinn.sted}` : 'Alt sitter'}</h2>
                    {neste ? <>
                        <ul className="ol-ov">{neste.ov.map(f => <li key={f.id}><strong>{f.navn}.</strong> {f.tips.split('. ')[0].replace(/\.$/, '')}.</li>)}</ul>
                        <p className="ol-liten">Les først: {neste.trinn.les.map((l, i) => <span key={l.to}>{i > 0 && ' eller '}<Link to={l.to}>{l.navn}</Link></span>)}</p>
                    </> : <p>Dere har vært gjennom alle fem trinnene. Fortsett å kjøre, og gjenta det dere er usikre på.</p>}
                    {gps.supported && <button type="button" className="ol-knapp" onClick={start}><Play size={18} aria-hidden="true" /> Start turen</button>}
                    {gps.error && <p className="ol-liten">{gps.error}</p>}
                    <p className="ol-liten">Start før dere kjører. Sett telefonen i en holder, og la siden være åpen.</p>
                    <button type="button" className="ol-tekstknapp" onClick={() => nyttUtkast({ dato: isoDag(new Date()), km: '', min: '' })}>Legg inn en tur selv</button>
                </section>
            )}

            {!kjorer && !utkast && <>
                <section className="ol-kort">
                    <h2>Så langt</h2>
                    <dl className="ol-sum">
                        <div><dt>Tid</dt><dd>{varighet(sumMin)}</dd></div>
                        <div><dt>Kilometer</dt><dd>{km(sumKm)}</dd></div>
                        <div><dt>Turer</dt><dd>{data.trips.length}</dd></div>
                    </dl>
                    <ol className="ol-trinn">
                        {OVINGSTRINN.map(t => {
                            const n = t.ferdigheter.filter(f => data.ratings[f.id] === 2).length
                            return <li key={t.trinn}><span>{t.trinn}. {t.sted}</span><span>{n} av {t.ferdigheter.length}</span><i aria-hidden="true"><b style={{ width: `${n / t.ferdigheter.length * 100}%` }} /></i></li>
                        })}
                    </ol>
                </section>

                <section className="ol-kort">
                    <details className="ol-mer"><summary>Turene ({data.trips.length}) <ChevronDown size={16} aria-hidden="true" /></summary>
                        {data.trips.length ? <ul className="ol-turer">{data.trips.map(t => (
                            <li key={t.id}>
                                <div><strong>{visDag(t.date)}</strong> {km(t.km)} km, {varighet(t.minutes)}
                                    {t.brems !== undefined && <small>{flertall(t.brems, 'hard bremsing', 'harde bremsinger')}</small>}
                                    {t.gpsKm !== undefined && <small>GPS-en målte {km(t.gpsKm)} km</small>}
                                    {t.skills.length > 0 && <small>{t.skills.map(id => NAVN[id] ?? id).join(', ')}</small>}
                                    {t.note && <small>{t.note}</small>}
                                </div>
                                <button type="button" onClick={() => slett(t.id)} aria-label={`Slett turen ${visDag(t.date)}`}><Trash2 size={18} aria-hidden="true" /></button>
                            </li>
                        ))}</ul> : <p className="ol-liten">Ingen turer ennå.</p>}
                    </details>
                    <details className="ol-mer"><summary>Alle ferdighetene <ChevronDown size={16} aria-hidden="true" /></summary>
                        {OVINGSTRINN.map(t => <div key={t.trinn}><h3>{t.trinn}. {t.sted}</h3><ul className="ol-liste">
                            {t.ferdigheter.map(f => valg(f.id, f.navn, data.ratings[f.id], v => oppdater({ ...data, ratings: { ...data.ratings, [f.id]: data.ratings[f.id] === v ? 0 : v } })))}
                        </ul></div>)}
                    </details>
                    <details className="ol-mer"><summary>Sikkerhetskopi og utskrift <ChevronDown size={16} aria-hidden="true" /></summary>
                        <p className="ol-liten">Loggen ligger bare på denne telefonen. Last ned en kopi før du bytter telefon eller sletter nettleserdata.</p>
                        <div className="ol-knapper">
                            <button type="button" onClick={lastNed}>Last ned kopi</button>
                            <button type="button" onClick={() => fil.current?.click()}>Hent inn kopi</button>
                            <button type="button" onClick={() => window.print()}>Skriv ut</button>
                        </div>
                        <input ref={fil} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void hentInn(f); e.target.value = '' }} />
                    </details>
                </section>
            </>}
        </div>
    )
}
