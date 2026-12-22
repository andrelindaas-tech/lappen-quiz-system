// «Fart og bremselengde»: flervalgsoppgaver der du sammenligner to farter på samme føre.
// Runden starter lett (dobbel og halv fart) og ender på middels (1,5 ganger farten og reaksjonslengde).
// Regelen er den samme som på resten av nettstedet: bremselengden følger farten i andre,
// reaksjonslengden følger farten rett fram. Føret er likt i begge radene, så føret påvirker ikke svaret.
import { useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import Link from '../InternalLink'
import { Bil } from './StoppVei'
import { stokk } from './Lynrunde'

export type Fore = 'torr' | 'vat' | 'glatt'

export interface FartOppgave {
    id: string
    /** 1 = dobbel fart, 2 = halv fart, 3 = tre ganger, 4 = fire ganger, 5 = middels. */
    trinn: 1 | 2 | 3 | 4 | 5
    maal: 'brems' | 'reaksjon'
    fra: number
    til: number
    /** Bremselengden (eller reaksjonslengden) i farten `fra`. */
    meter: number
    fore: Fore
    alternativer: number[]
}

const rund = (x: number) => Math.round(x * 10) / 10

/** Fasit: bremselengden følger farten i andre, reaksjonslengden følger farten rett fram. */
export const fasit = (o: Pick<FartOppgave, 'maal' | 'fra' | 'til' | 'meter'>) =>
    rund(o.maal === 'reaksjon' ? o.meter * (o.til / o.fra) : o.meter * (o.til / o.fra) ** 2)

export const FART_OPPGAVER: FartOppgave[] = [
    // Trinn 1: dobbel fart gir fire ganger så lang bremselengde.
    { id: 'd-40-80', trinn: 1, maal: 'brems', fra: 40, til: 80, meter: 8, fore: 'torr', alternativer: [16, 24, 32, 64] },
    { id: 'd-30-60', trinn: 1, maal: 'brems', fra: 30, til: 60, meter: 10, fore: 'vat', alternativer: [20, 30, 40, 80] },
    { id: 'd-50-100', trinn: 1, maal: 'brems', fra: 50, til: 100, meter: 12, fore: 'torr', alternativer: [24, 36, 48, 96] },
    // Trinn 2: halv fart gir en fjerdedel av bremselengden.
    { id: 'h-60-30', trinn: 2, maal: 'brems', fra: 60, til: 30, meter: 20, fore: 'torr', alternativer: [5, 10, 15, 40] },
    { id: 'h-80-40', trinn: 2, maal: 'brems', fra: 80, til: 40, meter: 36, fore: 'glatt', alternativer: [9, 12, 18, 72] },
    // Trinn 3: tre ganger farten gir ni ganger så lang bremselengde.
    { id: 't-20-60', trinn: 3, maal: 'brems', fra: 20, til: 60, meter: 5, fore: 'glatt', alternativer: [15, 20, 45, 60] },
    { id: 't-30-90', trinn: 3, maal: 'brems', fra: 30, til: 90, meter: 4, fore: 'torr', alternativer: [12, 24, 36, 48] },
    { id: 't-90-30', trinn: 3, maal: 'brems', fra: 90, til: 30, meter: 45, fore: 'torr', alternativer: [5, 9, 10, 15] },
    // Trinn 4: fire ganger farten gir 16 ganger så lang bremselengde.
    { id: 'f-25-100', trinn: 4, maal: 'brems', fra: 25, til: 100, meter: 4, fore: 'torr', alternativer: [16, 32, 48, 64] },
    { id: 'f-20-80', trinn: 4, maal: 'brems', fra: 20, til: 80, meter: 3, fore: 'vat', alternativer: [12, 24, 36, 48] },
    // Trinn 5 (middels): 1,5 og 1,4 ganger farten, og reaksjonslengde, som følger farten rett fram.
    { id: 'm-40-60', trinn: 5, maal: 'brems', fra: 40, til: 60, meter: 16, fore: 'torr', alternativer: [24, 32, 36, 48] },
    { id: 'm-60-90', trinn: 5, maal: 'brems', fra: 60, til: 90, meter: 20, fore: 'vat', alternativer: [30, 40, 45, 60] },
    { id: 'm-50-70', trinn: 5, maal: 'brems', fra: 50, til: 70, meter: 25, fore: 'torr', alternativer: [35, 45, 49, 50] },
    { id: 'r-40-80', trinn: 5, maal: 'reaksjon', fra: 40, til: 80, meter: 12, fore: 'torr', alternativer: [24, 30, 36, 48] },
    { id: 'r-30-90', trinn: 5, maal: 'reaksjon', fra: 30, til: 90, meter: 9, fore: 'vat', alternativer: [18, 27, 36, 81] },
]

/** Antall oppgaver fra hvert trinn, i rekkefølge fra lett til middels. */
export const FART_TRAPP: { trinn: FartOppgave['trinn']; antall: number }[] = [
    { trinn: 1, antall: 2 },
    { trinn: 2, antall: 1 },
    { trinn: 3, antall: 2 },
    { trinn: 4, antall: 1 },
    { trinn: 5, antall: 2 },
]
export const FART_ANTALL = FART_TRAPP.reduce((sum, t) => sum + t.antall, 0)

/** Trekker en runde fra lett til middels og stokker svaralternativene. */
export function trekkFartOppgaver(rand: () => number = Math.random): FartOppgave[] {
    return FART_TRAPP.flatMap(t =>
        stokk(FART_OPPGAVER.filter(o => o.trinn === t.trinn), rand)
            .slice(0, t.antall)
            .map(o => ({ ...o, alternativer: stokk(o.alternativer, rand) })),
    )
}

/** Viser opptil to desimaler, så 1,5 × 1,5 = 2,25 ikke rundes av. */
const tall = (x: number) => (Math.round(x * 100) / 100).toLocaleString('nb-NO')
const FORE_TEKST: Record<Fore, string> = { torr: 'Veien er tørr.', vat: 'Veien er våt.', glatt: 'Det er glatt.' }
const FORE_NAVN: Record<Fore, string> = { torr: 'Tørr vei', vat: 'Våt vei', glatt: 'Glatt vei' }

export function sporsmalTekst(o: FartOppgave): string {
    if (o.maal === 'reaksjon') {
        return `Du kjører i ${o.fra} km/t, og reaksjonslengden din er ${o.meter} meter. Hvor lang blir reaksjonslengden i ${o.til} km/t hvis du reagerer like raskt?`
    }
    return `Du kjører i ${o.fra} km/t og bremser maksimalt. ${FORE_TEKST[o.fore]} Bremselengden blir ${o.meter} meter. Hvor lang blir bremselengden i ${o.til} km/t på samme føre?`
}

export function forklaring(o: FartOppgave): string {
    const r = o.til / o.fra
    const svar = fasit(o)
    if (o.maal === 'reaksjon') {
        return `Reaksjonslengden følger farten rett fram, fordi bilen kjører med full fart mens du reagerer. ${tall(r)} ganger så høy fart gir ${tall(r)} ganger så lang reaksjonslengde: ${o.meter} × ${tall(r)} = ${tall(svar)} meter.`
    }
    if (r > 1 && Number.isInteger(r)) {
        return `Farten blir ${r} ganger så høy. Da blir bremselengden ${r} × ${r} = ${r * r} ganger så lang: ${o.meter} × ${r * r} = ${tall(svar)} meter.`
    }
    if (r < 1 && Number.isInteger(1 / r)) {
        const q = Math.round(1 / r)
        return `Farten blir delt på ${q}. Da blir bremselengden delt på ${q} × ${q} = ${q * q}: ${o.meter} ÷ ${q * q} = ${tall(svar)} meter.`
    }
    return `Farten blir ${tall(r)} ganger så høy. ${tall(r)} × ${tall(r)} = ${tall(r * r)}. Bremselengden blir ${o.meter} × ${tall(r * r)} = ${tall(svar)} meter.`
}

/** Ekstra hint når svaret viser en vanlig feil. */
export function feilHint(o: FartOppgave, valgt: number): string | null {
    const r = o.til / o.fra
    if (o.maal === 'brems' && rund(o.meter * r) === valgt) return 'Du regnet som om bremselengden følger farten rett fram. Den følger farten i andre.'
    if (o.maal === 'reaksjon' && rund(o.meter * r * r) === valgt) return 'Du regnet som for bremselengde. Reaksjonslengden følger farten rett fram.'
    return null
}

// ---------- Illustrasjon ----------

const SVG_B = 470
const RAD_H = 100
const VEI_X = 132
const BIL_SKALA = 0.8
const STREK_X = VEI_X + 88 * BIL_SKALA + 6
const STREK_MAKS = 410

function VaerIkon({ fore, x, y }: { fore: Fore; x: number; y: number }) {
    const sky = <path className="slsf-sky" d="M-14 4 a8 8 0 0 1 3 -15 a11 11 0 0 1 21 2 a7 7 0 0 1 4 13 Z" />
    return (
        <g transform={`translate(${x} ${y})`} aria-hidden="true">
            {fore === 'torr' && (
                <g className="slsf-sol">
                    <circle r="8" />
                    {[0, 45, 90, 135, 180, 225, 270, 315].map(v => <line key={v} x1="0" y1="-11" x2="0" y2="-15" transform={`rotate(${v})`} />)}
                </g>
            )}
            {fore === 'vat' && (
                <g>
                    {sky}
                    {[-8, 0, 8].map(dx => <line key={dx} className="slsf-regn" x1={dx} y1="8" x2={dx - 3} y2="15" />)}
                </g>
            )}
            {fore === 'glatt' && (
                <g>
                    {sky}
                    {[-7, 7].map(dx => (
                        <g key={dx} className="slsf-sno" transform={`translate(${dx} 12)`}>
                            {[0, 60, 120].map(v => <line key={v} x1="0" y1="-4" x2="0" y2="4" transform={`rotate(${v})`} />)}
                        </g>
                    ))}
                </g>
            )}
        </g>
    )
}

function Rad({ y, fart, meter, maks, ukjent, fore, maal, lakk }: {
    y: number; fart: number; meter: number; maks: number; ukjent: boolean; fore: Fore; maal: FartOppgave['maal']; lakk: string
}) {
    const lengde = (meter / maks) * (STREK_MAKS - STREK_X)
    const grunn = y + 62
    const klasse = maal === 'reaksjon' ? 'slsf-strek is-reaksjon' : 'slsf-strek'
    return (
        <g>
            <rect x="0" y={y} width={SVG_B} height={RAD_H} rx="12" className="slsf-rad" />
            <text x="16" y={y + 48} className="slsf-fart">{fart}</text>
            <text x="16" y={y + 72} className="slsf-enhet">km/t</text>
            <line x1={VEI_X - 6} y1={grunn + 3} x2={SVG_B - 18} y2={grunn + 3} className="slsf-vei" />
            <g transform={`translate(${VEI_X} ${grunn}) scale(${BIL_SKALA})`}>
                <Bil hjulVinkel={0} bremser lakk={lakk} />
            </g>
            {ukjent ? (
                <>
                    <line x1={STREK_X} y1={grunn - 6} x2={STREK_MAKS} y2={grunn - 6} className={`${klasse} is-ukjent`} />
                    <text x={(STREK_X + STREK_MAKS) / 2} y={grunn - 16} className="slsf-meter" textAnchor="middle">? m</text>
                </>
            ) : (
                <>
                    <line x1={STREK_X} y1={grunn - 6} x2={STREK_X + lengde} y2={grunn - 6} className={klasse} />
                    <line x1={STREK_X + lengde} y1={grunn - 12} x2={STREK_X + lengde} y2={grunn} className={klasse} />
                    <text x={Math.max(STREK_X + 24, STREK_X + lengde / 2)} y={grunn - 16} className="slsf-meter" textAnchor="middle">{tall(meter)} m</text>
                </>
            )}
            <VaerIkon fore={fore} x={SVG_B - 30} y={y + 24} />
        </g>
    )
}

export function FartBilde({ oppgave, vis }: { oppgave: FartOppgave; vis: boolean }) {
    const svar = fasit(oppgave)
    const maks = Math.max(oppgave.meter, svar) * 1.04
    const hva = oppgave.maal === 'reaksjon' ? 'Reaksjonslengde' : 'Bremselengde'
    const etikett = `${hva} ${oppgave.meter} meter i ${oppgave.fra} km/t. ${vis ? `${tall(svar)} meter` : 'Ukjent'} i ${oppgave.til} km/t. ${FORE_NAVN[oppgave.fore]}.`
    return (
        <figure className="slsf-bilde">
            <svg viewBox={`0 0 ${SVG_B} ${RAD_H * 2 + 10}`} role="img" aria-label={etikett}>
                <Rad y={0} fart={oppgave.fra} meter={oppgave.meter} maks={maks} ukjent={false} fore={oppgave.fore} maal={oppgave.maal} lakk="#0d9488" />
                <Rad y={RAD_H + 10} fart={oppgave.til} meter={svar} maks={maks} ukjent={!vis} fore={oppgave.fore} maal={oppgave.maal} lakk="#f59e0b" />
            </svg>
            <figcaption>{hva} · {FORE_NAVN[oppgave.fore].toLowerCase()} i begge</figcaption>
        </figure>
    )
}

// ---------- Spillet ----------

interface Props {
    onFerdig: (riktige: number, totalt: number) => void
    onAvbryt: () => void
}

export default function FartOgBremselengde({ onFerdig, onAvbryt }: Props) {
    const oppgaver = useMemo(() => trekkFartOppgaver(), [])
    const [indeks, setIndeks] = useState(0)
    const [valgt, setValgt] = useState<number | null>(null)
    const [riktige, setRiktige] = useState(0)

    const oppgave = oppgaver[indeks]
    const svar = fasit(oppgave)
    const besvart = valgt !== null
    const erRiktig = besvart && valgt === svar
    const siste = indeks + 1 >= oppgaver.length

    const velg = (alt: number) => {
        if (besvart) return
        setValgt(alt)
        if (alt === svar) setRiktige(r => r + 1)
    }

    const neste = () => {
        if (siste) {
            onFerdig(riktige, oppgaver.length)
            return
        }
        setValgt(null)
        setIndeks(i => i + 1)
    }

    const hint = besvart && !erRiktig ? feilHint(oppgave, valgt!) : null

    return (
        <section className="sls-kort slsf" aria-labelledby="slsf-sporsmal">
            <div className="sls-topp">
                <span className="sls-pille">Oppgave {indeks + 1} / {oppgaver.length}</span>
                <span className="slsf-niva">{oppgave.trinn <= 2 ? 'Lett' : oppgave.trinn <= 4 ? 'Litt vanskeligere' : 'Middels'}</span>
                <span className="sls-poeng">{riktige} riktige</span>
            </div>
            <div className="sls-framdrift" aria-hidden="true"><span style={{ width: `${((indeks + (besvart ? 1 : 0)) / oppgaver.length) * 100}%` }} /></div>
            <h2 id="slsf-sporsmal" className="sls-sporsmal">{sporsmalTekst(oppgave)}</h2>

            <div className="slsf-oppgave">
                <FartBilde oppgave={oppgave} vis={besvart} />
                <div className="slsf-valg" role="group" aria-label="Svaralternativer">
                    {oppgave.alternativer.map(alt => {
                        const fasitHer = besvart && alt === svar
                        const feilHer = besvart && alt === valgt && alt !== svar
                        return (
                            <button
                                key={alt}
                                type="button"
                                className={`slsf-alt${fasitHer ? ' is-riktig' : ''}${feilHer ? ' is-feil' : ''}`}
                                onClick={() => velg(alt)}
                                disabled={besvart}
                            >
                                <span>{tall(alt)} meter</span>
                                {fasitHer && <Check size={18} aria-hidden="true" />}
                                {feilHer && <X size={18} aria-hidden="true" />}
                            </button>
                        )
                    })}
                </div>
            </div>

            {besvart && (
                <div className={`slsf-svar ${erRiktig ? 'is-riktig' : 'is-feil'}`} aria-live="polite">
                    <p className="slsf-svar-tittel">{erRiktig ? 'Riktig!' : `Ikke helt. Riktig svar er ${tall(svar)} meter.`}</p>
                    {hint && <p className="slsf-hint">{hint}</p>}
                    <p>{forklaring(oppgave)}</p>
                    <div className="slsf-husk">
                        <p className="slsf-husk-tittel">Husk</p>
                        {oppgave.maal === 'reaksjon' ? (
                            <ul>
                                <li>Dobbel fart gir dobbel reaksjonslengde.</li>
                                <li>Det er bremselengden som blir fire ganger så lang.</li>
                            </ul>
                        ) : (
                            <ul>
                                <li>Dobler du farten, blir bremselengden 4 ganger så lang.</li>
                                <li>Tredobler du farten, blir den 9 ganger så lang.</li>
                                <li>Firedobler du farten, blir den 16 ganger så lang.</li>
                            </ul>
                        )}
                        <p className="slsf-mer">Les mer om <Link to="/laeringsressurser/bremselengde/">bremselengde og stopplengde</Link>.</p>
                    </div>
                </div>
            )}

            <div className="sls-knapper">
                {besvart && (
                    <button type="button" className="sls-knapp sls-primar" onClick={neste}>
                        {siste ? 'Se resultatet' : 'Neste oppgave'}
                    </button>
                )}
                <button type="button" className="sls-knapp" onClick={onAvbryt}>Avbryt</button>
            </div>
        </section>
    )
}
