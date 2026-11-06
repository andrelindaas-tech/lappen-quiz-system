// Spiller ett nivå med oppgaver (nivå 1–4). Oppgavene kommer fra src/data/stopplengdeNivaer.ts.
import { useState } from 'react'
import Link from '../InternalLink'
import { LENKER, type Niva, type Oppgave } from '../../data/stopplengdeNivaer'
import { erRiktigTall, lesTall } from '../../utils/stopplengdeFremgang'
import { meterTekst } from '../../lib/stopplengde'
import StoppVei from './StoppVei'
import Plassering, { allePlassert, plasseringRiktig, type Plasseringer } from './Plassering'

function stokk<T>(liste: T[]): T[] {
    const kopi = [...liste]
    for (let i = kopi.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[kopi[i], kopi[j]] = [kopi[j], kopi[i]]
    }
    return kopi
}

interface Props {
    niva: Niva
    antallNivaer: number
    onFerdig: (riktig: number, totalt: number) => void
    onAvbryt: () => void
}

export default function NivaSpiller({ niva, antallNivaer, onFerdig, onAvbryt }: Props) {
    // Rekkefølgen på svaralternativene blandes én gang per nivå. Komponenten vises bare etter et klikk,
    // så blandingen skjer aldri under prerendering.
    const [rekkefolge] = useState(() => niva.oppgaver.map(o => (o.type === 'valg' ? stokk(o.alternativer.map((_, i) => i)) : [])))
    const [index, setIndex] = useState(0)
    const [riktige, setRiktige] = useState(0)
    const [valgt, setValgt] = useState<number | null>(null)
    const [tall, setTall] = useState('')
    const [plassert, setPlassert] = useState<Plasseringer>({})
    const [besvart, setBesvart] = useState<boolean | null>(null)

    const oppgave: Oppgave = niva.oppgaver[index]
    const totalt = niva.oppgaver.length
    const siste = index === totalt - 1

    const kanSjekke =
        oppgave.type === 'valg' ? valgt !== null
            : oppgave.type === 'tall' ? lesTall(tall) !== null
                : allePlassert(plassert)

    const sjekk = () => {
        if (besvart !== null || !kanSjekke) return
        const ok =
            oppgave.type === 'valg' ? valgt === oppgave.riktig
                : oppgave.type === 'tall' ? erRiktigTall(lesTall(tall), oppgave.fasit, oppgave.margin)
                    : plasseringRiktig(plassert)
        setBesvart(ok)
        if (ok) setRiktige(r => r + 1)
    }

    const neste = () => {
        if (besvart === null) return
        if (siste) {
            onFerdig(riktige, totalt)
            return
        }
        setIndex(i => i + 1)
        setValgt(null)
        setTall('')
        setPlassert({})
        setBesvart(null)
    }

    const lenke = LENKER[oppgave.lenke]

    return (
        <section className="sls-spiller" aria-labelledby="sls-oppgave">
            <div className="sls-topp">
                <span className="sls-pille">Nivå {niva.nr} / {antallNivaer}</span>
                <span className="sls-pille sls-pille-lys">Oppgave {index + 1} av {totalt}</span>
                <span className="sls-poeng">{riktige} riktige</span>
            </div>
            <div className="sls-framdrift" aria-hidden="true"><span style={{ width: `${(index / totalt) * 100}%` }} /></div>

            <div className="sls-kort">
                <p className="sls-niva-navn">{niva.tittel}</p>
                <h2 id="sls-oppgave" className="sls-sporsmal">{oppgave.sporsmal}</h2>
                {oppgave.regnemate && <p className="sls-regnemate">{oppgave.regnemate}</p>}

                {oppgave.type === 'valg' && (
                    <div className="sls-valg" role="group" aria-label="Svaralternativer">
                        {rekkefolge[index].map(i => {
                            const status = besvart === null ? '' : i === oppgave.riktig ? ' is-riktig' : i === valgt ? ' is-feil' : ' is-dempet'
                            return (
                                <button
                                    key={i}
                                    type="button"
                                    className={`sls-alt${valgt === i ? ' is-valgt' : ''}${status}`}
                                    aria-pressed={valgt === i}
                                    disabled={besvart !== null}
                                    onClick={() => setValgt(i)}
                                >
                                    {oppgave.alternativer[i]}
                                </button>
                            )
                        })}
                    </div>
                )}

                {oppgave.type === 'tall' && (
                    <label className="sls-tall">
                        <span>Ditt svar</span>
                        <span className="sls-tall-felt">
                            <input
                                inputMode="decimal"
                                autoComplete="off"
                                value={tall}
                                disabled={besvart !== null}
                                onChange={e => setTall(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') sjekk() }}
                                aria-describedby="sls-tall-hjelp"
                            />
                            <span>{oppgave.enhet}</span>
                        </span>
                        <span id="sls-tall-hjelp" className="sls-hjelp">Bruk komma eller punktum. Svar innenfor {meterTekst(oppgave.margin)} m godtas.</span>
                    </label>
                )}

                {oppgave.type === 'plassering' && (
                    <Plassering fart={oppgave.scene.fart} verdi={plassert} onChange={setPlassert} låst={besvart !== null} />
                )}

                <div aria-live="polite">
                    {besvart !== null && (
                        <div className={`sls-svar${besvart ? ' is-riktig' : ' is-feil'}`}>
                            <p className="sls-svar-tittel">
                                {besvart ? 'Riktig!' : oppgave.type === 'tall' ? `Ikke helt. Svaret er ca. ${meterTekst(oppgave.fasit)} m.` : 'Ikke helt.'}
                            </p>
                            <p>{oppgave.forklaring}</p>
                            {!besvart && <p><Link to={lenke.href}>{lenke.tekst}</Link></p>}
                        </div>
                    )}
                </div>

                {besvart !== null && oppgave.scene && (
                    <StoppVei scene={oppgave.scene} spillKey={oppgave.id} />
                )}

                <div className="sls-knapper">
                    {besvart === null ? (
                        <button type="button" className="sls-knapp sls-primar" onClick={sjekk} disabled={!kanSjekke}>Sjekk svaret</button>
                    ) : (
                        <button type="button" className="sls-knapp sls-primar" onClick={neste}>{siste ? 'Se resultatet' : 'Neste oppgave'}</button>
                    )}
                    <button type="button" className="sls-knapp" onClick={onAvbryt}>Til nivåene</button>
                </div>
            </div>
        </section>
    )
}
