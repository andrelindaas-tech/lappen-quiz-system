// Nivå 1: dra etikettene til riktig del av veien.
// Virker med mus og berøring (dra og slipp), og med tastatur eller trykk: velg en etikett, velg så et felt.
import { useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { ETIKETTER, type EtikettId } from '../../data/stopplengdeNivaer'
import { meterTekst, stopplengde } from '../../lib/stopplengde'

export type Plasseringer = Partial<Record<EtikettId, EtikettId>> // felt -> etikett

export const allePlassert = (p: Plasseringer) => ETIKETTER.every(e => p[e.id])
export const plasseringRiktig = (p: Plasseringer) => ETIKETTER.every(e => p[e.id] === e.id)

/** Legger en etikett i et felt. En etikett kan bare ligge ett sted, så den flyttes hvis den lå et annet sted. */
export function plasser(p: Plasseringer, felt: EtikettId, etikett: EtikettId): Plasseringer {
    const neste: Plasseringer = {}
    for (const [f, e] of Object.entries(p) as [EtikettId, EtikettId][]) if (e !== etikett && f !== felt) neste[f] = e
    neste[felt] = etikett
    return neste
}

interface Props {
    fart: number
    verdi: Plasseringer
    onChange: (p: Plasseringer) => void
    låst: boolean
}

const FELT_TITTEL: Record<EtikettId, string> = {
    reaksjon: 'Før bremsingen',
    brems: 'Mens bilen bremser',
    stopp: 'Hele strekningen',
}

const FELT_NAVN: Record<EtikettId, string> = {
    reaksjon: 'Den blå delen, fra du ser faren til du bremser',
    brems: 'Den oransje delen, fra du bremser til bilen står',
    stopp: 'Hele strekningen',
}

export default function Plassering({ fart, verdi, onChange, låst }: Props) {
    const l = stopplengde(fart)
    const [valgt, setValgt] = useState<EtikettId | null>(null)
    const [drar, setDrar] = useState<{ id: EtikettId; x: number; y: number } | null>(null)
    const startPunkt = useRef<{ x: number; y: number } | null>(null)

    const nettoppDratt = useRef(false)

    const legg = (felt: EtikettId, etikett: EtikettId | null) => {
        if (låst) return
        if (!etikett) {
            // Trykk på et fylt felt uten valgt etikett: legg etiketten tilbake.
            if (verdi[felt]) {
                const neste = { ...verdi }
                delete neste[felt]
                onChange(neste)
            }
            return
        }
        onChange(plasser(verdi, felt, etikett))
        setValgt(null)
    }

    const ledige = ETIKETTER.filter(e => !Object.values(verdi).includes(e.id))
    const tekst = (id?: EtikettId) => ETIKETTER.find(e => e.id === id)?.tekst

    const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
        if (låst) return
        startPunkt.current = { x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
    }
    const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>, id: EtikettId) => {
        const s = startPunkt.current
        if (!s) return
        if (drar || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 6) setDrar({ id, x: e.clientX, y: e.clientY })
    }
    const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>, id: EtikettId) => {
        const dro = drar
        startPunkt.current = null
        setDrar(null)
        if (!dro) return // vanlig trykk håndteres av onClick
        nettoppDratt.current = true
        const mal = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-felt]')
        if (mal) legg(mal.dataset.felt as EtikettId, id)
        e.preventDefault()
    }

    const etikettKnapp = (id: EtikettId) => (
        <button
            key={id}
            type="button"
            className={`sls-etikett${valgt === id ? ' is-valgt' : ''}${drar?.id === id ? ' is-drar' : ''}`}
            aria-pressed={valgt === id}
            disabled={låst}
            onPointerDown={onPointerDown}
            onPointerMove={e => onPointerMove(e, id)}
            onPointerUp={e => onPointerUp(e, id)}
            onClick={() => {
                if (nettoppDratt.current) { nettoppDratt.current = false; return }
                setValgt(v => (v === id ? null : id))
            }}
            style={drar?.id === id ? { position: 'fixed', left: drar.x, top: drar.y, transform: 'translate(-50%, -50%)', zIndex: 20, pointerEvents: 'none' } : undefined}
        >
            {tekst(id)}
        </button>
    )

    const felt = (id: EtikettId) => {
        const innhold = verdi[id]
        const status = låst ? (innhold === id ? ' is-riktig' : ' is-feil') : ''
        return (
            <div
                key={id}
                data-felt={id}
                className={`sls-felt sls-felt-${id}${status}${valgt ? ' is-mottak' : ''}`}
                role="button"
                tabIndex={låst ? -1 : 0}
                aria-label={`${FELT_NAVN[id]}. ${innhold ? `Her ligger: ${tekst(innhold)}.` : 'Tomt.'}${valgt ? ` Trykk for å legge ${tekst(valgt)} her.` : ''}`}
                onClick={() => legg(id, valgt)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); legg(id, valgt) } }}
            >
                <span className="sls-felt-hode"><i className={`sls-felt-prikk sls-prikk-${id}`} aria-hidden="true" />{FELT_TITTEL[id]}</span>
                {!innhold && <span className="sls-felt-tom">{valgt ? `Legg «${tekst(valgt)}» her` : 'Slipp en etikett her'}</span>}
                {innhold && !låst && <span className="sls-felt-innhold">{tekst(innhold)}</span>}
                {innhold && låst && innhold === id && (
                    <span className="sls-felt-innhold sls-felt-ok"><Check size={18} aria-hidden="true" />{tekst(innhold)}</span>
                )}
                {innhold && låst && innhold !== id && (
                    <span className="sls-felt-fasit">
                        <span className="sls-felt-valgt"><X size={16} aria-hidden="true" />Du valgte {tekst(innhold)}</span>
                        <span className="sls-felt-riktig"><Check size={16} aria-hidden="true" />Riktig: {tekst(id)}</span>
                    </span>
                )}
            </div>
        )
    }

    const reaksjonAndel = (l.reaksjon / l.stopp) * 100

    return (
        <div className="sls-plassering">
            <p className="sls-hjelp">{låst ? `${fart} km/t: ${meterTekst(l.reaksjon)} m reaksjonslengde og ${meterTekst(l.brems)} m bremselengde.` : 'Dra en etikett til et felt. Du kan også trykke på en etikett og så på feltet.'}</p>
            {!låst && (
                <div className="sls-etiketter" aria-label="Etiketter">
                    {ledige.length > 0 ? ledige.map(e => etikettKnapp(e.id)) : <span className="sls-hjelp">Alle etikettene er plassert. Trykk Sjekk svaret.</span>}
                </div>
            )}
            <div className="sls-veibilde">
                <div className="sls-vei-merker" aria-hidden="true">
                    <span>Ser faren</span>
                    <span>Står stille</span>
                </div>
                <div className="sls-vei" aria-hidden="true">
                    <span className="sls-strek sls-strek-reaksjon" style={{ width: `${reaksjonAndel}%` }} />
                    <span className="sls-strek sls-strek-brems" style={{ width: `${100 - reaksjonAndel}%` }} />
                </div>
                <div className="sls-felt-rad">
                    <div style={{ flex: `${reaksjonAndel} 1 0` }}>{felt('reaksjon')}</div>
                    <div style={{ flex: `${100 - reaksjonAndel} 1 0` }}>{felt('brems')}</div>
                </div>
                {felt('stopp')}
            </div>
        </div>
    )
}
