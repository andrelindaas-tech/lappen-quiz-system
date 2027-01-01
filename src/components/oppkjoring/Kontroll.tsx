// Sikkerhetskontrollen før turen: du viser stegene, og så spør sensor hva det betyr.
import { useEffect, useRef, useState } from 'react'
import { CarFront, Check, X } from 'lucide-react'
import { kontrolloppgaver, riktigUtfort, stokkUlikt } from './kontrollsporsmal'

// Hvor det feile forslaget og det riktige svaret sto sist, så de ikke står på samme plass igjen.
const sist = { feilsteg: -1, riktig: -1 }

export default function Kontroll({ nr, svart, videre, nyOppgave }: { nr: number, svart: (riktig: boolean) => void, videre: () => void, nyOppgave: () => void }) {
    const o = kontrolloppgaver[nr]
    const [forslag] = useState(() => stokkUlikt([...o.steg, o.feilsteg], o.feilsteg, sist.feilsteg))
    const [svarrekke] = useState(() => stokkUlikt(o.oppfolging.svar.map((_, i) => i), o.oppfolging.riktig, sist.riktig))
    const [valgt, setValgt] = useState<string[]>([])
    const [vist, setVist] = useState(false)
    const [svar, setSvar] = useState<number | null>(null)
    const fasit = useRef<HTMLDivElement>(null), slutt = useRef<HTMLDivElement>(null)
    const utfort = riktigUtfort(o, valgt)
    useEffect(() => { sist.feilsteg = forslag.indexOf(o.feilsteg); sist.riktig = svarrekke.indexOf(o.oppfolging.riktig) }, [o, forslag, svarrekke])
    useEffect(() => { if (vist) fasit.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [vist])
    useEffect(() => { if (svar !== null) slutt.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [svar])

    const veksle = (s: string) => setValgt(v => v.includes(s) ? v.filter(x => x !== s) : [...v, s])
    return <section className="ok-kontroll">
        <h1>Sikkerhetskontroll</h1>
        <p className="ok-sensor">Sensor sier:</p>
        <h2>«{o.oppgave}»</h2>
        {!vist && <>
            <p className="ok-hint">{o.rekkefolge ? 'Trykk på det du gjør, i riktig rekkefølge.' : 'Trykk på det du gjør. Rekkefølgen spiller ingen rolle.'} Ett av forslagene er feil.</p>
            <div className="ok-svar ok-steg">{forslag.map(s => { const n = valgt.indexOf(s); return <button key={s} aria-pressed={n >= 0} className={n >= 0 ? 'valgt' : ''} onClick={() => veksle(s)}>
                <b aria-hidden="true">{n < 0 ? '' : o.rekkefolge ? n + 1 : <Check size={17} />}</b><span>{s}{n >= 0 && o.rekkefolge && <span className="ok-skjult">, valgt som nummer {n + 1}</span>}</span>
            </button> })}</div>
            <button className="ok-knapp" disabled={!valgt.length} onClick={() => setVist(true)}>Vis sensor</button>
        </>}
        {vist && <div ref={fasit} aria-live="polite">
            <p className="ok-forklaring"><strong>{utfort ? 'Riktig utført.' : 'Ikke helt. Slik gjør du det:'}</strong></p>
            <ol className={'ok-fasit' + (o.rekkefolge ? '' : ' fri')}>{o.steg.map(s => <li key={s}>{s}</li>)}</ol>
            <p className="ok-ikke"><X size={18} aria-hidden="true" /><span><strong>{o.feilsteg}:</strong> {o.hvorfor}</span></p>
            <p className="ok-sensor ok-igjen">Sensor spør videre:</p>
            <h2>«{o.oppfolging.sporsmal}»</h2>
            <div className="ok-svar">{svarrekke.map(i => <button key={i} disabled={svar !== null} className={svar === null ? '' : i === o.oppfolging.riktig ? 'riktig' : i === svar ? 'feil' : ''} onClick={() => { setSvar(i); svart(utfort && i === o.oppfolging.riktig) }}>
                <span>{o.oppfolging.svar[i]}</span>{svar !== null && i === o.oppfolging.riktig && <Check size={20} aria-label="Riktig svar" />}{svar === i && i !== o.oppfolging.riktig && <X size={20} aria-label="Feil svar" />}
            </button>)}</div>
        </div>}
        {svar !== null && <div ref={slutt} aria-live="polite">
            <p className="ok-forklaring"><strong>{svar === o.oppfolging.riktig ? 'Riktig.' : 'Ikke helt.'}</strong> {o.oppfolging.forklaring}</p>
            <div className="ok-rad"><button className="ok-knapp" onClick={videre}><CarFront size={20} aria-hidden="true" />Sett deg i bilen</button><button className="ok-knapp lys" onClick={nyOppgave}>Ta en kontroll til</button></div>
        </div>}
    </section>
}
