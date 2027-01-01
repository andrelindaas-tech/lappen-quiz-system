// Bil med tilhenger, sett fra siden. Tilhengeren skifter type etter tillatt totalvekt.
import './BilMedTilhenger.css'

type Type = 'liten' | 'campingvogn' | 'stor'
const NAVN: Record<Type, string> = { liten: 'en liten tilhenger', campingvogn: 'en campingvogn', stor: 'en stor tilhenger med to aksler' }
// Midtstiller bil og tilhenger uansett hvor lang tilhengeren er.
const FLYTT: Record<Type, number> = { liten: 62, campingvogn: 14, stor: 0 }

const typeFor = (vekt: number): Type => vekt <= 750 ? 'liten' : vekt <= 1800 ? 'campingvogn' : 'stor'

function Hjul({ x, r }: { x: number; r: number }) {
    const y = 160 - r
    return (
        <g>
            <circle cx={x} cy={y} r={r} className="bt-dekk" />
            <circle cx={x} cy={y} r={r * .64} className="bt-felg" />
            {[0, 72, 144, 216, 288].map(v => <rect key={v} x={x - r * .07} y={y - r * .6} width={r * .14} height={r * .6} className="bt-eike" transform={`rotate(${v} ${x} ${y})`} />)}
            <circle cx={x} cy={y} r={r * .15} className="bt-eike" />
        </g>
    )
}

function Bil() {
    return (
        <g>
            <path className="bt-lakk" d="M46 146C39 146 36 142 36 135L37 120C38 112 44 107 55 104L104 96C120 82 136 71 156 69C182 66 214 66 232 68C248 70 258 80 268 97L274 103C278 108 280 116 280 126L279 139C279 143 276 146 271 146Z" />
            <path className="bt-skygge" d="M36 132C90 136 220 136 280 131L279 139C279 143 276 146 271 146H46C39 146 36 142 36 135Z" />
            {/* Ruter */}
            <path className="bt-rute" d="M114 97C126 86 140 77 156 75L176 73.500V97Z" />
            <path className="bt-rute" d="M182 73.300C194 73 204 73 212 73.500V97H182Z" />
            <path className="bt-rute" d="M218 73.800C234 74 244 78 256 97H218Z" />
            <path className="bt-glans" d="M133 97L153 75.500L162 74.500L142 97ZM190 97L200 73L207 73.200L197 97Z" />
            {/* Dører, håndtak og speil */}
            <path className="bt-linje" d="M179 73V138M112 100C110 114 112 128 118 138M215 97C216 112 212 122 208 130" />
            <path className="bt-linje" d="M58 111C120 105 210 104 272 108" />
            <rect className="bt-detalj" x="160" y="109" width="12" height="2.600" rx="1.300" />
            <rect className="bt-detalj" x="197" y="109" width="12" height="2.600" rx="1.300" />
            <path className="bt-lakk bt-speil" d="M118 97C117 91 121 89 128 90L130 97Z" />
            {/* Lys */}
            <path className="bt-frontlys" d="M40 114C45 109 54 107 63 107C60 113 52 117 39 118Z" />
            <path className="bt-baklys" d="M279 116L265 112C265 107 268 105 274 105C277 108 278 112 279 116Z" />
            <path className="bt-mork" d="M37 128H50V134H36.500Z" />
            {/* Hjulbuer og hjul */}
            <path className="bt-mork" d="M62 146A24 24 0 0 1 110 146ZM202 146A24 24 0 0 1 250 146Z" />
            <Hjul x={86} r={20} /><Hjul x={226} r={20} />
            {/* Hengerfeste */}
            <path className="bt-stang" d="M276 143H292V138" />
        </g>
    )
}

function Tilhenger({ type }: { type: Type }) {
    const start = type === 'liten' ? 334 : 340
    return (
        <g>
            <path className="bt-stang" d={`M288 138H${start + 12}M316 131V146`} />
            <circle cx="292" cy="137" r="4" className="bt-dekk" />
            <circle cx="316" cy="147" r="3.6" className="bt-dekk" />
            {type === 'liten' && <>
                <path className="bt-kasse" d="M334 112H444V142H334Z" />
                <path className="bt-kasselinje" d="M334 119H444M361.500 119V142M389 119V142M416.500 119V142" />
                <path className="bt-baklys" d="M439 132H444V140H439Z" />
                <path className="bt-mork" d="M366 144A23 21 0 0 1 412 144H406A17 16 0 0 0 372 144Z" />
                <Hjul x={389} r={15} />
            </>}
            {type === 'campingvogn' && <>
                <path className="bt-kasse" d="M340 134V88C340 68 352 56 374 55H506C522 55 530 63 531 78L533 146H352C344 146 340 142 340 134Z" />
                <path className="bt-stripe" d="M340 116H532V122H340Z" />
                <rect className="bt-rute" x="360" y="74" width="50" height="28" rx="5" />
                <rect className="bt-rute" x="478" y="74" width="38" height="28" rx="5" />
                <path className="bt-glans" d="M374 102L388 74H396L382 102ZM490 102L503 74H509L496 102Z" />
                <rect className="bt-rute" x="422" y="74" width="44" height="28" rx="5" />
                <path className="bt-glans" d="M434 102L448 74H456L442 102Z" />
                <path className="bt-kasselinje" d="M362 130H398V141H362Z" />
                <path className="bt-baklys" d="M527 128H532.500L533 140H527Z" />
                <path className="bt-mork" d="M426 146A20 20 0 0 1 466 146Z" />
                <Hjul x={446} r={16} />
            </>}
            {type === 'stor' && <>
                <path className="bt-kasse" d="M340 62C340 58 343 55 347 55H555C559 55 562 58 562 62V146H340Z" />
                <path className="bt-stripe" d="M340 128H562V134H340Z" />
                <path className="bt-kasselinje" d="M384 55V128M428 55V128M473 55V128M518 55V128" />
                <path className="bt-baklys" d="M556 134H562V144H556Z" />
                <path className="bt-mork" d="M407 146C407 124 490 124 495 146Z" />
                <Hjul x={432} r={16} /><Hjul x={470} r={16} />
            </>}
        </g>
    )
}

export default function BilMedTilhenger({ vekt }: { vekt: number }) {
    const type = typeFor(vekt)
    return (
        <svg className="bt" viewBox="20 40 560 132" role="img" aria-label={`Personbil med ${NAVN[type]}`}>
            <path className="bt-vei" d="M24 160.500H576" />
            <g transform={`translate(${FLYTT[type]} 0)`}>
                <ellipse className="bt-bakkeskygge" cx="158" cy="161" rx="128" ry="4" />
                <ellipse className="bt-bakkeskygge" cx={type === 'liten' ? 389 : type === 'campingvogn' ? 436 : 451} cy="161" rx={type === 'liten' ? 62 : type === 'campingvogn' ? 102 : 116} ry="4" />
                <Tilhenger type={type} />
                <Bil />
            </g>
        </svg>
    )
}
