// Veien sett fra siden: bilen kjører, reagerer og bremser. Reaksjonslengden og bremselengden
// markeres på veien i hver sin farge, med meter. Bilen stopper foran sperringen eller dulter forsiktig borti den.
import { useEffect, useId, useRef, useState } from 'react'
import { meterTekst, stopplengde } from '../../lib/stopplengde'
import type { Scene } from '../../data/stopplengdeNivaer'

const W = 640
const H = 230
const X0 = 116 // bilens front ved 0 m
const X1 = 600
const VEI_TOPP = 156
const VEI_BUNN = 196
const BAKKE = 186 // der hjulene står
const BIL_SKALA = 1.2
const BIL_LENGDE = 88 * BIL_SKALA
const REAKSJON_MS = 900
const BREMS_MS = 1400

/** Mål for veibildet, så kjørescenen i nivå 6 kan tegnes likt. */
export const VEIMAL = { W, H, X0, X1, VEI_TOPP, VEI_BUNN, BAKKE, BIL_SKALA, BIL_LENGDE } as const

export function beregnScene(scene: Scene) {
    const l = stopplengde(scene.fart, { faktor: scene.faktor ?? 1, reaksjonstidS: scene.reaksjonstidS })
    const hindring = scene.hindringM
    const kolliderer = hindring !== undefined && l.stopp > hindring
    const slutt = kolliderer ? hindring! : l.stopp
    const maks = Math.max(l.stopp, hindring ?? 0) * 1.1 + 3
    return { ...l, hindring, kolliderer, slutt, maks }
}

/** Bilens posisjon i meter etter `ms` millisekunder. Jevn fart under reaksjonen, så jevn nedbremsing. */
export function posisjonVed(ms: number, s: ReturnType<typeof beregnScene>): number {
    if (ms <= 0) return 0
    if (ms < REAKSJON_MS) return s.reaksjon * (ms / REAKSJON_MS)
    const u = Math.min(1, (ms - REAKSJON_MS) / BREMS_MS)
    return Math.min(s.slutt, s.reaksjon + s.brems * (1 - (1 - u) ** 2))
}

export const VARIGHET_MS = REAKSJON_MS + BREMS_MS

/** Plasserer to merkelapper over hver sin strekning uten at de overlapper. */
export function plasserMerkelapper(a: { midt: number; bredde: number }, b: { midt: number; bredde: number }, grense: number) {
    let ax = a.midt - a.bredde / 2
    let bx = b.midt - b.bredde / 2
    if (ax + a.bredde + 8 > bx) {
        ax = grense - 4 - a.bredde
        bx = grense + 4
    }
    ax = Math.max(4, ax)
    bx = Math.min(W - 4 - b.bredde, Math.max(bx, ax + a.bredde + 8))
    return { ax, bx }
}

const tekstBredde = (tekst: string, k = 1) => (tekst.length * 7.4 + 22) * k

export function Bil({ hjulVinkel, bremser, lakk }: { hjulVinkel: number; bremser: boolean; lakk: string }) {
    const hjul = (cx: number) => (
        <g transform={`translate(${cx} -11)`}>
            <circle r="11" className="slv-dekk" />
            <circle r="6.5" className="slv-felg" />
            <g transform={`rotate(${-hjulVinkel})`}>
                {[0, 72, 144, 216, 288].map(v => <line key={v} x1="0" y1="0" x2="0" y2="-6" transform={`rotate(${v})`} className="slv-eik" />)}
            </g>
            <circle r="1.8" className="slv-nav" />
        </g>
    )
    return (
        <g>
            <ellipse cx="44" cy="1" rx="44" ry="3.5" className="slv-skygge" />
            {/* Tegnet med fronten mot venstre og speilet, så bilen kjører mot høyre: panseret foran, bagasjen bak. */}
            <g transform="translate(88 0) scale(-1 1)">
            <path className="slv-karosseri" fill={lakk} d="M3 -16 Q2 -27 10 -29 L24 -31 L36 -46 Q40 -50 47 -50 L64 -50 Q70 -50 74 -45 L82 -33 Q88 -31 88 -24 L88 -15 Q88 -11 84 -11 L77 -11 A11 11 0 0 0 55 -11 L33 -11 A11 11 0 0 0 11 -11 L6 -11 Q3 -11 3 -16 Z" />
            <path className="slv-glans" d="M10 -27 L80 -31" />
            <path className="slv-vindu" d="M29 -32 L39 -45 Q41 -47 44 -47 L52 -47 L52 -32 Z" />
            <path className="slv-vindu" d="M55 -32 L55 -47 L64 -47 Q68 -47 70 -44 L77 -32 Z" />
            <line x1="53.5" y1="-31" x2="53.5" y2="-13" className="slv-dor" />
            <line x1="44" y1="-26" x2="49" y2="-26" className="slv-dor" />
            <line x1="62" y1="-26" x2="67" y2="-26" className="slv-dor" />
            <rect x="1" y="-26" width="6" height="5" rx="1.5" className="slv-frontlys" />
            <rect x="83" y="-28" width="4.5" height="7" rx="1.5" className={`slv-baklys${bremser ? ' is-pa' : ''}`} />
            {bremser && <circle cx="86" cy="-24.5" r="9" className="slv-bremseglod" />}
            {hjul(22)}
            {hjul(66)}
            </g>
        </g>
    )
}

export function Sperring() {
    return (
        <g>
            <rect x="2" y="-44" width="3" height="44" className="slv-ben" />
            <rect x="27" y="-44" width="3" height="44" className="slv-ben" />
            <rect x="0" y="-42" width="32" height="12" rx="2" className="slv-sperre" />
            <path d="M5 -42 L11 -42 L7 -30 L1 -30 Z M17 -42 L23 -42 L19 -30 L13 -30 Z M29 -42 L32 -42 L32 -38 L25 -30 Z" className="slv-sperre-stripe" />
            <rect x="0" y="-24" width="32" height="10" rx="2" className="slv-sperre" />
            <path d="M5 -24 L11 -24 L7 -14 L1 -14 Z M17 -24 L23 -24 L19 -14 L13 -14 Z M29 -24 L32 -24 L32 -20 L25 -14 Z" className="slv-sperre-stripe" />
            <circle cx="16" cy="-49" r="4.5" className="slv-varsellys" />
        </g>
    )
}

interface Props {
    scene: Scene
    /** Endres for å spille av på nytt. */
    spillKey?: string | number
    tittel?: string
}

export default function StoppVei({ scene, spillKey, tittel }: Props) {
    const s = beregnScene(scene)
    const [ms, setMs] = useState(0)
    const raf = useRef<number | null>(null)
    const id = useId().replace(/:/g, '')
    const ramme = useRef<HTMLElement>(null)
    // Tekstskala: bildet krymper på mobil, så teksten forstørres for å holde seg lesbar.
    const [k, setK] = useState(1)
    useEffect(() => {
        const el = ramme.current
        if (!el || typeof ResizeObserver === 'undefined') return
        const ro = new ResizeObserver(([e]) => {
            const b = e.contentRect.width
            if (b > 0) setK(Math.min(1.7, Math.max(1, (W / b) * 0.95)))
        })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    useEffect(() => {
        const redusert = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        if (redusert) {
            setMs(VARIGHET_MS)
            return
        }
        setMs(0)
        const start = performance.now()
        const tick = (now: number) => {
            const t = now - start
            setMs(t)
            if (t < VARIGHET_MS + 400) raf.current = requestAnimationFrame(tick)
        }
        raf.current = requestAnimationFrame(tick)
        return () => { if (raf.current !== null) cancelAnimationFrame(raf.current) }
    }, [spillKey, scene.fart, scene.faktor, scene.reaksjonstidS, scene.hindringM])

    const x = (meter: number) => X0 + (meter / s.maks) * (X1 - X0)
    const pos = posisjonVed(ms, s)
    const ferdig = ms >= VARIGHET_MS
    const bremser = ms >= REAKSJON_MS && !ferdig
    const traff = ferdig && s.kolliderer
    const bremsSlutt = Math.min(pos, s.reaksjon + s.brems)

    // Meterskala: et merke hver 10. meter, eller hver 20. når strekningen er lang.
    const grunnsteg = s.maks > 120 ? 20 : s.maks > 50 ? 10 : 5
    const steg = k > 1.3 ? grunnsteg * 2 : grunnsteg
    const merker = Array.from({ length: Math.floor(s.maks / steg) + 1 }, (_, i) => i * steg)
    const stikker = Array.from({ length: Math.floor((s.maks + 30) / 10) + 2 }, (_, i) => i * 10 - 20)

    const reaksjonTekst = `Reaksjon ${meterTekst(s.reaksjon)} m`
    const bremsTekst = `Bremsing ${meterTekst(s.brems)} m`
    const lapp = plasserMerkelapper(
        { midt: (x(0) + x(s.reaksjon)) / 2, bredde: tekstBredde(reaksjonTekst, k) },
        { midt: (x(s.reaksjon) + x(s.stopp)) / 2, bredde: tekstBredde(bremsTekst, k) },
        x(s.reaksjon),
    )

    const fakta = [
        `${scene.fart} km/t`,
        scene.reaksjonstidS !== undefined ? `reaksjonstid ${meterTekst(scene.reaksjonstidS, 2)} s` : 'reaksjonstid ca. 1 s',
        scene.faktor && scene.faktor > 1 ? `bremselengde × ${scene.faktor}` : 'tørr asfalt',
    ].join(' · ')

    const oppsummering = s.hindring === undefined
        ? `Bilen står stille etter ${meterTekst(s.stopp)} m.`
        : s.kolliderer
            ? `Bilen trenger ${meterTekst(s.stopp)} m, men sperringen står ${meterTekst(s.hindring)} m unna. Bilen rekker ikke å stoppe.`
            : `Bilen stopper ${meterTekst(s.hindring - s.stopp)} m før sperringen.`

    return (
        <figure className="slv" ref={ramme}>
            {tittel && <figcaption className="slv-tittel">{tittel}</figcaption>}
            <p className="slv-fakta">{fakta}</p>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Reaksjonslengde ${meterTekst(s.reaksjon)} m, bremselengde ${meterTekst(s.brems)} m, stopplengde ${meterTekst(s.stopp)} m. ${oppsummering}`}>
                <defs>
                    <linearGradient id={`${id}-himmel`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" className="slv-himmel-topp" />
                        <stop offset="1" className="slv-himmel-bunn" />
                    </linearGradient>
                    <linearGradient id={`${id}-lakk`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" className="slv-lakk-lys" />
                        <stop offset="1" className="slv-lakk-mork" />
                    </linearGradient>
                </defs>

                {/* Bakgrunn */}
                <rect x="0" y="0" width={W} height={VEI_TOPP} fill={`url(#${id}-himmel)`} />
                <path className="slv-as-bak" d={`M0 128 C 90 96 170 104 250 122 S 420 100 500 112 S 600 104 ${W} 116 L ${W} ${VEI_TOPP} L 0 ${VEI_TOPP} Z`} />
                <path className="slv-as" d={`M0 142 C 120 124 210 132 320 144 S 520 126 ${W} 138 L ${W} ${VEI_TOPP} L 0 ${VEI_TOPP} Z`} />
                <rect x="0" y={VEI_TOPP - 8} width={W} height="8" className="slv-gress" />

                {/* Brøytestikker hver 10. meter gir følelse av fart og avstand */}
                {stikker.map(m => (
                    <g key={m} transform={`translate(${x(m)} ${VEI_TOPP - 2})`}>
                        <rect x="-1.5" y="-26" width="3" height="26" className="slv-stikk" />
                        <rect x="-1.5" y="-26" width="3" height="5" className="slv-stikk-topp" />
                    </g>
                ))}

                {/* Veien */}
                <rect x="0" y={VEI_TOPP} width={W} height={VEI_BUNN - VEI_TOPP} className="slv-vei" />
                <line x1="0" y1={VEI_TOPP + 2} x2={W} y2={VEI_TOPP + 2} className="slv-kantlinje" />
                <line x1="0" y1={VEI_BUNN - 2} x2={W} y2={VEI_BUNN - 2} className="slv-kantlinje" />
                {scene.faktor && scene.faktor > 1 && (
                    <g className="slv-vatt">
                        {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={40 + i * 72} cy={VEI_TOPP + 12 + (i % 2) * 8} rx="22" ry="2" />)}
                    </g>
                )}

                {/* Strekningene markeres på veien mens bilen kjører */}
                <rect x={x(0)} y={VEI_TOPP + 5} width={Math.max(0, x(Math.min(pos, s.reaksjon)) - x(0))} height={VEI_BUNN - VEI_TOPP - 10} className="slv-felt-reaksjon" />
                {pos > s.reaksjon && (
                    <rect x={x(s.reaksjon)} y={VEI_TOPP + 5} width={Math.max(0, x(bremsSlutt) - x(s.reaksjon))} height={VEI_BUNN - VEI_TOPP - 10} className="slv-felt-brems" />
                )}
                {pos > s.reaksjon + 0.5 && (
                    <g className="slv-spor">
                        <line x1={x(s.reaksjon) - 22 * BIL_SKALA} y1={BAKKE + 0.5} x2={x(pos) - 22 * BIL_SKALA} y2={BAKKE + 0.5} />
                        <line x1={x(s.reaksjon) - 66 * BIL_SKALA} y1={BAKKE + 0.5} x2={x(pos) - 66 * BIL_SKALA} y2={BAKKE + 0.5} />
                    </g>
                )}

                {/* Meterskala under veien */}
                <g className="slv-skala">
                    {merker.map(m => (
                        <g key={m} transform={`translate(${x(m)} ${VEI_BUNN})`}>
                            <line y1="2" y2="8" />
                            <text y={8 + 12 * k} textAnchor="middle" style={{ fontSize: 11 * k }}>{m} m</text>
                        </g>
                    ))}
                </g>

                {/* Der føreren oppdager faren */}
                <g transform={`translate(${x(0)} 0)`}>
                    <line y1="30" y2={VEI_BUNN} className="slv-startlinje" />
                    <path d="M0 6 L10 23 L-10 23 Z" className="slv-varsel" />
                    <text y="21" textAnchor="middle" className="slv-varsel-tegn">!</text>
                    <text x="15" y="21" className="slv-etikett" style={{ fontSize: 13 * k }}>Faren oppdages</text>
                </g>

                {/* Sperringen */}
                {s.hindring !== undefined && (
                    <g transform={`translate(${x(s.hindring)} ${BAKKE + 2})`} className={traff ? 'slv-traff' : undefined}>
                        <Sperring />
                        <text x="16" y="-60" textAnchor="middle" className="slv-etikett" style={{ fontSize: 13 * k }}>{meterTekst(s.hindring)} m</text>
                    </g>
                )}

                {/* Merkelapper og total stopplengde når bilen står */}
                {ferdig && (
                    <g className="slv-mal">
                        <g transform={`translate(${lapp.ax} ${132 - 24 * k - 8})`}>
                            <rect width={tekstBredde(reaksjonTekst, k)} height={24 * k} rx={12 * k} className="slv-lapp-reaksjon" />
                            <text x={tekstBredde(reaksjonTekst, k) / 2} y={16.5 * k} textAnchor="middle" className="slv-lapp-tekst" style={{ fontSize: 13 * k }}>{reaksjonTekst}</text>
                        </g>
                        <g transform={`translate(${lapp.bx} ${132 - 24 * k - 8})`}>
                            <rect width={tekstBredde(bremsTekst, k)} height={24 * k} rx={12 * k} className="slv-lapp-brems" />
                            <text x={tekstBredde(bremsTekst, k) / 2} y={16.5 * k} textAnchor="middle" className="slv-lapp-tekst" style={{ fontSize: 13 * k }}>{bremsTekst}</text>
                        </g>
                        <g className="slv-total">
                            <line x1={x(0)} y1="72" x2={x(s.stopp)} y2="72" />
                            <line x1={x(0)} y1="66" x2={x(0)} y2="78" />
                            <line x1={x(s.stopp)} y1="66" x2={x(s.stopp)} y2="78" />
                        </g>
                        <text x={(x(0) + x(s.stopp)) / 2} y="64" textAnchor="middle" className="slv-total-tekst" style={{ fontSize: 15 * k }}>Stopplengde {meterTekst(s.stopp)} m</text>
                    </g>
                )}

                {/* Bilen, med fronten ved posisjonen */}
                <g transform={`translate(${x(pos) - BIL_LENGDE} ${BAKKE}) scale(${BIL_SKALA})`}>
                    <g className={traff ? 'slv-dult' : undefined}>
                        <Bil hjulVinkel={pos * 160} bremser={bremser} lakk={`url(#${id}-lakk)`} />
                    </g>
                </g>
                {traff && (
                    <g className="slv-stot" transform={`translate(${x(s.hindring!)} ${BAKKE - 26})`}>
                        <line x1="-4" y1="-10" x2="-10" y2="-18" />
                        <line x1="-2" y1="0" x2="-12" y2="0" />
                        <line x1="-4" y1="10" x2="-10" y2="18" />
                    </g>
                )}
            </svg>
            <p className={`slv-resultat${s.kolliderer ? ' is-traff' : ''}`} aria-live="polite">{ferdig ? oppsummering : ' '}</p>
        </figure>
    )
}
