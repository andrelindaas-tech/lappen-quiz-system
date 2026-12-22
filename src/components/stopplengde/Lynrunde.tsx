// Lynrunden: 10 raske flervalgsspørsmål om stopplengde på 90 sekunder.
// Spørsmålene er flervalgsoppgavene fra de tidligere nivåene 1–4 (src/data/stopplengdeNivaer.ts),
// trukket fra lett til vanskelig (se LYN_TRAPP).
// Poeng = riktige × 10 + tidsbonus. Tidsbonusen er sekundene igjen (maks 60) ganget med andelen
// riktige, så det ikke lønner seg å trykke tilfeldig og fort. Maks 160 poeng, som databasen
// forventer (supabase/migrations/toppliste.sql). Forklaringene vises etter runden.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import Link from '../InternalLink'
import { LENKER, NIVAER, type Oppgave } from '../../data/stopplengdeNivaer'

export const LYN_ANTALL = 10
export const LYN_SEKUNDER = 90
/** Tidsbonusen teller høyst så mange sekunder, så maks poengsum er 10 × 10 + 60 = 160. */
export const LYN_MAKS_BONUS = 60

type Valgoppgave = Extract<Oppgave, { type: 'valg' }>

/** Alle flervalgsoppgaver fra nivåene med vanlige oppgaver. */
export const LYN_OPPGAVER: Valgoppgave[] = NIVAER
    .filter(n => n.type === 'oppgaver')
    .flatMap(n => n.oppgaver)
    .filter((o): o is Valgoppgave => o.type === 'valg')

export function stokk<T>(liste: T[], rand: () => number = Math.random): T[] {
    const kopi = [...liste]
    for (let i = kopi.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [kopi[i], kopi[j]] = [kopi[j], kopi[i]]
    }
    return kopi
}

/**
 * Runden starter lett og blir vanskeligere: antall spørsmål fra hvert nivå, i rekkefølge.
 * Nivå 1 er begrepene, nivå 2 hva som påvirker hva, nivå 3 regning og nivå 4 fart og fysikk.
 */
export const LYN_TRAPP: { niva: number; antall: number }[] = [
    { niva: 1, antall: 2 },
    { niva: 2, antall: 3 },
    { niva: 3, antall: 3 },
    { niva: 4, antall: 2 },
]

const valgoppgaverINiva = (nr: number): Valgoppgave[] =>
    NIVAER.filter(n => n.nr === nr && n.type === 'oppgaver')
        .flatMap(n => n.oppgaver)
        .filter((o): o is Valgoppgave => o.type === 'valg')

/**
 * Trekker oppgaver fra lett til vanskelig og stokker svaralternativene. I dataene står riktig
 * svar ofte først, så uten stokking ville svaret alltid ligge øverst.
 */
export function trekkOppgaver(antall = LYN_ANTALL, rand: () => number = Math.random): Valgoppgave[] {
    const trukket = LYN_TRAPP.flatMap(t => stokk(valgoppgaverINiva(t.niva), rand).slice(0, t.antall))
    return trukket.slice(0, antall).map(o => {
        const rekkefolge = stokk(o.alternativer.map((_, i) => i), rand)
        return { ...o, alternativer: rekkefolge.map(i => o.alternativer[i]), riktig: rekkefolge.indexOf(o.riktig) }
    })
}

export const lynPoeng = (riktige: number, sekunderIgjen: number) =>
    riktige * 10 + Math.floor(Math.min(LYN_MAKS_BONUS, Math.max(0, sekunderIgjen)) * (riktige / LYN_ANTALL))

interface Svar { oppgave: Valgoppgave; valgt: number | null }

interface Props {
    onFerdig: (poeng: number, riktige: number) => void
    onAvbryt: () => void
}

export default function Lynrunde({ onFerdig, onAvbryt }: Props) {
    const oppgaver = useMemo(() => trekkOppgaver(), [])
    const [indeks, setIndeks] = useState(0)
    const [svar, setSvar] = useState<Svar[]>([])
    const [igjen, setIgjen] = useState(LYN_SEKUNDER)
    const [blink, setBlink] = useState<'riktig' | 'feil' | null>(null)
    const [ferdig, setFerdig] = useState<{ poeng: number; riktige: number } | null>(null)
    const slutt = useRef(0)
    const rapportert = useRef(false)

    // Klokka går fra første opptegning. Tiden regnes fra et fast sluttidspunkt, så den ikke driver.
    useEffect(() => {
        slutt.current = performance.now() + LYN_SEKUNDER * 1000
        const id = window.setInterval(() => {
            const s = Math.max(0, (slutt.current - performance.now()) / 1000)
            setIgjen(s)
        }, 200)
        return () => window.clearInterval(id)
    }, [])

    const avslutt = (alleSvar: Svar[], sekunderIgjen: number) => {
        if (rapportert.current) return
        rapportert.current = true
        const riktige = alleSvar.filter(s => s.valgt === s.oppgave.riktig).length
        const alleBesvart = alleSvar.length === oppgaver.length
        const poeng = lynPoeng(riktige, alleBesvart ? sekunderIgjen : 0)
        setFerdig({ poeng, riktige })
        onFerdig(poeng, riktige)
    }

    // Tiden er ute: resten av spørsmålene regnes som ubesvart.
    useEffect(() => {
        if (igjen > 0 || ferdig) return
        const ubesvarte = oppgaver.slice(svar.length).map(oppgave => ({ oppgave, valgt: null }))
        const alle = [...svar, ...ubesvarte]
        setSvar(alle)
        avslutt(alle, 0)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [igjen])

    const velg = (i: number) => {
        if (blink || ferdig) return
        const oppgave = oppgaver[indeks]
        const nye = [...svar, { oppgave, valgt: i }]
        setSvar(nye)
        setBlink(i === oppgave.riktig ? 'riktig' : 'feil')
        const sekunderIgjen = Math.max(0, (slutt.current - performance.now()) / 1000)
        window.setTimeout(() => {
            setBlink(null)
            if (indeks + 1 >= oppgaver.length) avslutt(nye, sekunderIgjen)
            else setIndeks(indeks + 1)
        }, 450)
    }

    if (ferdig) {
        const feil = svar.filter(s => s.valgt !== s.oppgave.riktig)
        return (
            <div className="sls-lyn-gjennomgang">
                {feil.length === 0 ? (
                    <p className="sls-lyn-alt">Alt riktig. Sterkt!</p>
                ) : (
                    <>
                        <h3>Dette bør du se på</h3>
                        <ul>
                            {feil.map(({ oppgave, valgt }) => (
                                <li key={oppgave.id}>
                                    <p className="sls-lyn-sp">{oppgave.sporsmal}</p>
                                    <p className="sls-lyn-fasit">
                                        {valgt === null ? 'Ikke besvart. ' : `Du svarte: ${oppgave.alternativer[valgt]}. `}
                                        Riktig: <strong>{oppgave.alternativer[oppgave.riktig]}</strong>
                                    </p>
                                    <p className="sls-lyn-forklaring">{oppgave.forklaring} <Link to={LENKER[oppgave.lenke].href}>{LENKER[oppgave.lenke].tekst}</Link></p>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        )
    }

    const oppgave = oppgaver[indeks]
    const sek = Math.ceil(igjen)
    return (
        <section className="sls-kort sls-lyn" aria-labelledby="sls-lyn-sporsmal">
            <div className="sls-topp">
                <span className="sls-pille">Spørsmål {indeks + 1} / {oppgaver.length}</span>
                <span className={`sls-pille sls-lyn-klokke${sek <= 10 ? ' is-lite' : ''}`} aria-live="off">{sek} s</span>
                <span className="sls-poeng">{svar.filter(s => s.valgt === s.oppgave.riktig).length} riktige</span>
            </div>
            <div className="sls-framdrift" aria-hidden="true"><span style={{ width: `${(igjen / LYN_SEKUNDER) * 100}%` }} /></div>
            <h2 id="sls-lyn-sporsmal" className="sls-sporsmal">{oppgave.sporsmal}</h2>
            {oppgave.regnemate && <p className="sls-hjelp">{oppgave.regnemate}</p>}
            <div className="sls-lyn-valg">
                {oppgave.alternativer.map((alt, i) => {
                    const valgtNa = blink && svar[svar.length - 1]?.valgt === i
                    const erFasit = blink && i === oppgave.riktig
                    return (
                        <button
                            key={alt}
                            type="button"
                            className={`sls-lyn-alt-knapp${erFasit ? ' is-riktig' : valgtNa ? ' is-feil' : ''}`}
                            onClick={() => velg(i)}
                            disabled={Boolean(blink)}
                        >
                            <span>{alt}</span>
                            {erFasit && <Check size={18} aria-hidden="true" />}
                            {valgtNa && !erFasit && <X size={18} aria-hidden="true" />}
                        </button>
                    )
                })}
            </div>
            <p className="sls-visually-hidden" aria-live="assertive">{blink === 'riktig' ? 'Riktig' : blink === 'feil' ? 'Feil' : ''}</p>
            <div className="sls-knapper">
                <button type="button" className="sls-knapp" onClick={onAvbryt}>Avbryt</button>
            </div>
        </section>
    )
}
