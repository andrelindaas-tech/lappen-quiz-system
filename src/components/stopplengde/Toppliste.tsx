// Felles toppliste under resultatet i Brems! og Lynrunden.
// Hentes først i nettleseren. Svarer ikke databasen, skjules listen og spillet virker som før.
import { useEffect, useState } from 'react'
import { Trophy } from 'lucide-react'
import { loadLocalProfile, saveLocalProfile, createLocalProfile, renameLocalProfile } from '../../utils/localProfile'
import {
    hentToppliste, KALLENAVN_MONSTER, ryddKallenavn, sendResultat,
    type SendSvar, type TopplistePeriode, type TopplisteRad, type TopplisteSpill,
} from '../../services/toppliste'

interface Props {
    spill: TopplisteSpill
    /** Resultatet fra runden som nettopp ble spilt. Uten resultat vises bare listen. */
    resultat?: number
    formater: (verdi: number) => string
    tittel?: string
}

const FEILTEKST: Record<Exclude<SendSvar, 'ok'>, string> = {
    ugyldig_navn: 'Kallenavnet kan ikke brukes. Bruk 2–16 bokstaver eller tall, uten stygge ord.',
    ugyldig_resultat: 'Resultatet kunne ikke registreres.',
    for_mange: 'Du har sendt inn mange resultater den siste timen. Prøv igjen senere.',
    feil: 'Topplisten svarer ikke akkurat nå. Prøv igjen senere.',
}

export default function Toppliste({ spill, resultat, formater, tittel = 'Toppliste' }: Props) {
    const [periode, setPeriode] = useState<TopplistePeriode>('uke')
    const [rader, setRader] = useState<TopplisteRad[] | null | 'laster'>('laster')
    const [navn, setNavn] = useState('')
    const [status, setStatus] = useState<'klar' | 'sender' | 'sendt'>('klar')
    const [feil, setFeil] = useState('')

    useEffect(() => {
        try { setNavn(loadLocalProfile()?.nickname ?? '') } catch { /* uten lagring */ }
    }, [])

    useEffect(() => {
        let aktiv = true
        setRader('laster')
        hentToppliste(spill, periode).then(r => { if (aktiv) setRader(r) })
        return () => { aktiv = false }
    }, [spill, periode, status])

    const send = async (e: React.FormEvent) => {
        e.preventDefault()
        const rent = ryddKallenavn(navn)
        if (!KALLENAVN_MONSTER.test(rent)) {
            setFeil(FEILTEKST.ugyldig_navn)
            return
        }
        if (resultat === undefined) return
        setStatus('sender')
        const svar = await sendResultat(spill, rent, resultat)
        if (svar !== 'ok') {
            setFeil(FEILTEKST[svar])
            setStatus('klar')
            return
        }
        // Kallenavnet huskes, også i Skiltduellen.
        try {
            const profil = loadLocalProfile()
            saveLocalProfile(profil ? renameLocalProfile(profil, rent) : createLocalProfile(rent))
        } catch { /* uten lagring */ }
        setFeil('')
        setStatus('sendt')
    }

    // Databasen svarer ikke: vis ingenting, spillet virker uten toppliste.
    if (rader === null) return null

    return (
        <section className="sls-toppliste" aria-labelledby={`sls-toppliste-${spill}`}>
            <div className="sls-toppliste-hode">
                <h3 id={`sls-toppliste-${spill}`}><Trophy size={18} aria-hidden="true" /> {tittel}</h3>
                <div className="sls-toppliste-faner" role="group" aria-label="Periode">
                    <button type="button" aria-pressed={periode === 'uke'} onClick={() => setPeriode('uke')}>Denne uken</button>
                    <button type="button" aria-pressed={periode === 'alle'} onClick={() => setPeriode('alle')}>Alle tider</button>
                </div>
            </div>

            {resultat !== undefined && status !== 'sendt' && (
                <form className="sls-toppliste-send" onSubmit={send} noValidate>
                    <label htmlFor={`sls-navn-${spill}`}>Kom på topplisten med {formater(resultat)}</label>
                    <div className="sls-toppliste-rad">
                        <input
                            id={`sls-navn-${spill}`}
                            value={navn}
                            maxLength={16}
                            autoComplete="nickname"
                            placeholder="Kallenavn"
                            onChange={e => { setNavn(e.target.value); setFeil('') }}
                            aria-invalid={feil ? true : undefined}
                            aria-describedby={feil ? `sls-navn-feil-${spill}` : `sls-navn-hjelp-${spill}`}
                        />
                        <button type="submit" className="sls-knapp sls-primar" disabled={status === 'sender'}>
                            {status === 'sender' ? 'Sender …' : 'Send inn'}
                        </button>
                    </div>
                    {feil
                        ? <p id={`sls-navn-feil-${spill}`} className="sls-toppliste-feil" role="alert">{feil}</p>
                        : <p id={`sls-navn-hjelp-${spill}`} className="sls-toppliste-hjelp">Bare kallenavnet og resultatet vises. Ikke bruk ditt fulle navn.</p>}
                </form>
            )}
            {status === 'sendt' && <p className="sls-toppliste-takk" role="status">Resultatet er sendt inn.</p>}

            {rader === 'laster' ? (
                <p className="sls-toppliste-tom">Henter topplisten …</p>
            ) : rader.length === 0 ? (
                <p className="sls-toppliste-tom">{periode === 'uke' ? 'Ingen resultater denne uken ennå. Bli den første!' : 'Ingen resultater ennå.'}</p>
            ) : (
                <ol className="sls-toppliste-liste">
                    {rader.map(r => (
                        <li key={`${r.plass}-${r.kallenavn}`} className={r.erMeg ? 'is-meg' : undefined}>
                            <span className="sls-toppliste-plass">{r.plass}</span>
                            <span className="sls-toppliste-navn">{r.kallenavn}{r.erMeg && <span className="sls-toppliste-deg"> (deg)</span>}</span>
                            <span className="sls-toppliste-res">{formater(r.resultat)}</span>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    )
}
