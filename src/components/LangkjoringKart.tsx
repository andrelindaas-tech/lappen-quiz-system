import { useState } from 'react'
import './LangkjoringKart.css'

const ruter = [
    {
        navn: 'Landeveien', bokstav: 'A', km: 52, minutter: 55, forhold: 'Snø i veibanen',
        farge: '#136959', x: 197, y: 41,
        linje: 'M71 135Q96 100 111 96T150 68Q160 35 196 41T257 48T313 32Q359 15 387 59T444 88Q477 90 489 135'
    },
    {
        navn: 'Motorveien', bokstav: 'B', km: 67, minutter: 50, forhold: 'Bar vei, bompenger',
        farge: '#2c56a0', x: 340, y: 228,
        linje: 'M71 135C99 229 168 226 251 226S447 254 489 135'
    },
    {
        navn: 'Snarveien', bokstav: 'C', km: 48, minutter: 65, forhold: 'Smalt og stedvis glatt',
        farge: '#a14b17', x: 156, y: 149,
        linje: 'M71 135C107 122 111 126 141 143S182 154 199 135S225 112 269 132L313 152C336 162 356 129 376 128S415 169 437 148S470 126 489 135'
    }
]

function avreisetid(kjoretid: number) {
    const oppmote = 10 * 60 + 30
    const avreise = oppmote - kjoretid - 10 - 15
    return [Math.floor(avreise / 60), avreise % 60].map(n => String(n).padStart(2, '0')).join('.')
}

export default function LangkjoringKart() {
    const [valgt, velg] = useState<typeof ruter[number] | null>(null)

    return (
        <div className="langkjoring-kart">
            <figure>
                <svg viewBox="0 0 560 270" role="img" aria-label="Tre veier til hotellet. A går nord for vannet, B sør for vannet og C over brua.">
                    <defs>
                        <pattern id="fjordvik-skog" width="25" height="22" patternUnits="userSpaceOnUse">
                            <path fill="#b4d0b9" d="M6 0l5 9H1zM18 10l5 9H13z" />
                        </pattern>
                        <g id="fjordvik-hus">
                            <rect x="-17" y="-5" width="13" height="17" />
                            <rect x="3" y="-5" width="15" height="12" />
                            <rect x="3" y="12" width="10" height="10" />
                        </g>
                    </defs>
                    <rect width="560" height="270" fill="#e6efdd" />
                    <path fill="url(#fjordvik-skog)" d="M0 0H241L157 18 109 64 54 66 0 90ZM560 270H313L442 240 517 175 560 181ZM75 166L162 173 206 133 242 162 238 206 145 214Z" />
                    <path fill="#acdbe2" d="M309 270Q258 246 268 214T245 165Q197 158 215 112T282 78Q358 39 363 91T318 166Q280 196 308 228L343 270Z" />
                    <g fill="#c5cec2">
                        <use href="#fjordvik-hus" x="21" y="75" />
                        <use href="#fjordvik-hus" x="25" y="119" />
                        <use href="#fjordvik-hus" x="50" y="186" />
                        <use href="#fjordvik-hus" x="528" y="69" />
                        <use href="#fjordvik-hus" x="449" y="41" />
                        <use href="#fjordvik-hus" x="400" y="160" />
                    </g>
                    {ruter.map(r => (
                        <g key={r.bokstav} fill="none" opacity={!valgt || valgt === r ? 1 : 0.4}>
                            <path d={r.linje} stroke="white" strokeWidth={r.bokstav === 'B' ? 16 : 12} />
                            <path d={r.linje} stroke={r.farge} strokeWidth={r.bokstav === 'B' ? 11 : 7}
                                strokeDasharray={r.bokstav === 'C' ? '10 3' : undefined} />
                            {r.bokstav === 'B' && <path d={r.linje} stroke="white" strokeWidth="1.6" />}
                            <circle cx={r.x} cy={r.y} r="19" fill={r.farge} />
                            <text x={r.x} y={r.y + 8} fill="white" fontSize="23" fontWeight="bold" textAnchor="middle">{r.bokstav}</text>
                        </g>
                    ))}
                    <g fill="#142d3a" fontSize="21" fontWeight="bold" textAnchor="middle" stroke="white" strokeWidth="4" paintOrder="stroke">
                        <circle cx="71" cy="135" r="9" />
                        <circle cx="489" cy="135" r="9" />
                        <text x="70" y="112">Start</text>
                        <text x="487" y="168">Hotell</text>
                    </g>
                </svg>
                <figcaption>Fjordvik er et oppdiktet eksempel. Kartet er ikke i målestokk.</figcaption>
            </figure>
            <fieldset>
                <legend>Velg rute for å se når du bør dra</legend>
                {ruter.map(r => (
                    <label key={r.bokstav}>
                        <input type="radio" name="fjordvik-rute" checked={valgt === r} onChange={() => velg(r)} />
                        <span className="langkjoring-bokstav" style={{ backgroundColor: r.farge }}>{r.bokstav}</span>
                        <span><strong>{r.navn}</strong><small>{r.km} km · {r.forhold}</small></span>
                        <strong>{r.minutter} min</strong>
                    </label>
                ))}
            </fieldset>
            <output aria-live="polite">
                {valgt ? <>
                    <strong>Dra kl. {avreisetid(valgt.minutter)}</strong>
                    <span>{valgt.minutter} min kjøring + 10 min parkering og gange + 15 min ekstra.</span>
                </> : 'Beregn 25 minutter i tillegg til kjøretiden.'}
            </output>
            <details>
                <summary>Se et forslag til rute og avreisetid</summary>
                <p>Motorveien er et godt valg i dag. Den er 19 km lengre enn snarveien, men har bar vei og tar anslagsvis 15 minutter mindre. Sjekk hvilken avkjøring som fører til hotellets parkering før du drar.</p>
                <p>Med 50 minutter i bilen, 10 minutter til parkering og 15 minutter ekstra bør du dra <strong>kl. 09.15</strong>.</p>
                <p><strong>Hva om det blir 20 minutter kø på motorveien før du drar?</strong> Da tar turen der omtrent 70 minutter. Landeveien kan være et godt alternativ hvis føret tillater det. Holder du deg til motorveien, må du dra kl. 08.55 for å ha like god tid.</p>
            </details>
        </div>
    )
}
