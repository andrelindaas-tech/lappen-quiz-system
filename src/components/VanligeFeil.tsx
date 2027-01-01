import { ChevronRight } from 'lucide-react'
import './VanligeFeil.css'

const temaer = [
    'Vikeplikt', 'Rundkjøring', 'Stopplikt', 'Buss', 'Trikk',
    'Bremselengde', 'Reaksjonstid', 'Følgeavstand', 'Veioppmerking', 'Les spørsmålet nøye'
]

export function Feiloversikt({ ankre }: { ankre: string[] }) {
    return (
        <nav aria-label="Ti temaer på teoriprøven">
            <ol className="vf-oversikt">
                {temaer.map((tema, i) => (
                    <li key={tema}>
                        <a href={'#' + ankre[i]}>
                            <span aria-hidden="true">{i + 1}.</span>
                            {tema}
                            <ChevronRight size={17} aria-hidden="true" />
                        </a>
                    </li>
                ))}
            </ol>
        </nav>
    )
}

function Rundkjoring() {
    return (
        <svg className="vf-landskap" viewBox="0 0 400 310" fill="none" aria-hidden="true">
            <defs>
                <g id="vf-furu" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.4">
                    <path d="M0 0V-11M-13-9L-5-21H-10L-4-30H-8L0-43L8-30H4L10-21H5L13-9Z" fill="var(--vf-papir)" />
                </g>
                <g id="vf-busk" stroke="currentColor" strokeWidth="1.5" fill="var(--vf-papir)">
                    <path d="M-17 0Q-19-10-11-9Q-6-23 4-10Q16-14 17 0" />
                </g>
            </defs>
            <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".58">
                <circle cx="299" cy="56" r="27" fill="var(--vf-sol)" stroke="none" />
                <path d="M143 81Q170 39 193 54L227 70Q254 52 283 69L304 82Q332 69 371 81L400 94M96 107Q166 81 244 89M314 96Q353 90 400 102" />
                <path d="M203 33H252Q252 26 241 26C239 14 219 14 216 25Q205 24 203 33ZM110 66H144Q142 60 135 61C131 51 120 54 119 60Q111 59 110 66Z" />
                <use href="#vf-furu" transform="translate(169 95) scale(.84)" />
                <use href="#vf-furu" transform="translate(191 102) scale(1.15)" />
                <use href="#vf-furu" x="347" y="101"/>
                <use href="#vf-furu" transform="translate(372 107) scale(1.4)" />
                <use href="#vf-busk" x="155" y="103"/>
                <use href="#vf-busk" x="355" y="109"/>
            </g>
            <g fill="var(--vf-vei)" stroke="currentColor" strokeWidth="1.6" opacity=".88">
                <path d="M32 310L163 201Q173 192 151 187C126 180 103 171 96 158Q90 150 48 146L48 127Q104 132 124 124Q167 108 230 107Q243 88 238 77L270 77Q282 93 277 110Q321 113 344 124Q361 128 400 115V145Q371 153 365 164Q352 190 286 198Q274 200 268 220L236 310Z" />
                <ellipse cx="234" cy="151" rx="87" ry="27" strokeWidth="2" fill="var(--vf-papir)" />
                <ellipse cx="234" cy="148" rx="87" ry="26" fill="var(--vf-oy)" />
                <path d="M84 310L183 218Q194 206 206 209Q218 210 209 223L154 310" fill="var(--vf-oy)" />
            </g>
            <g stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" opacity=".8">
                <use href="#vf-busk" x="218" y="144"/>
                <use href="#vf-busk" x="244" y="147"/>
                <use href="#vf-busk" x="269" y="148"/>
                <path d="M197 151Q224 157 286 151M123 258L179 207Q194 195 183 189M273 194Q341 182 352 157M310 120Q286 115 266 116M243 116Q169 115 125 140M124 171L92 184M251 104L254 80" strokeDasharray="9 9"/>
                <path d="M280 218Q344 210 397 183M273 241Q313 231 346 229M273 289Q345 268 394 270" />
                <use href="#vf-busk" x="378" y="262"/>
            </g>
            <path fill="var(--vf-papir)" d="M215 202L227 203L219 210ZM230 203L242 203L234 211ZM245 203L257 203L249 211ZM260 203L272 202L264 210Z"/>
            <g stroke="var(--vf-strek)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
                <path d="M184 274L206 245L253 252L232 285Q203 286 184 274Z" fill="var(--vf-strek)" opacity=".2" stroke="none"/>
                <path d="M192 271V277Q194 280 199 278L202 273M221 275V282Q228 286 231 275M240 252V262Q247 265 247 250" fill="var(--vf-strek)"/>
                <path d="M189 272V261L200 243Q203 239 216 234Q220 232 237 235Q243 236 246 244L249 248L248 256L232 277Q229 280 194 275Z" fill="var(--vf-auto)"/>
                <path d="M194 259L203 245Q206 243 228 247L230 263Z M233 261L231 247L240 239L244 247Z" fill="var(--vf-strek)" stroke="none"/>
                <path d="M213 246L204 258M218 248L210 258" stroke="white" opacity=".55"/>
                <path d="M190 262L202 264L200 267L190 265ZM231 266L219 266L221 270L231 270L236 262Z" fill="#e77551" stroke="none"/>
                <path d="M193 271Q211 275 229 275M205 268L216 269V273L205 272Z" strokeWidth="1.2" fill="white"/>
            </g>
            <g transform="translate(322 139)">
                <path d="M0 17V110" stroke="var(--vf-strek)" strokeWidth="5"/>
                <path d="M-29-2H29L0 47Z" fill="#fff" stroke="#d24b42" strokeWidth="7" strokeLinejoin="round"/>
                <circle cy="76" r="27" fill="#1859a2" stroke="#fff" strokeWidth="1.6"/>
                {[0,120,240].map(angle => (
                    <path key={angle} transform={'translate(0 76) rotate(' + angle + ')'}
                        d="M0 18A18 18 0 0 0 18 3L21 4L15-5L9 4L13 3A13 13 0 0 1 0 13Z" fill="white"/>
                ))}
            </g>
        </svg>
    )
}

export function FeilSitat() {
    return (
        <figure className="vf-sitat">
            <Rundkjoring />
            <figcaption>
                <strong>De vanskeligste spørsmålene kombinerer ofte flere regler <em>samtidig.</em></strong>
                <span>Øv på situasjonen, ikke bare regelen.</span>
            </figcaption>
        </figure>
    )
}

const bla = '#0645b5'
const rod = '#d03236'

function Skilt({ type }: { type: 'vekt' | 'enveis' | 'rett' | 'parkering' | 'vikeplikt' | 'rundkjoring' | 'pil' }) {
    const motiv = {
        vekt: <>
            <circle cx="50" cy="50" r="43" fill="white" stroke={rod} strokeWidth="12" />
            <g textAnchor="middle" fontWeight="700" fill="#111">
                <text x="50" y="50" fontSize="35">12</text>
                <text x="50" y="72" fontSize="23">tonn</text>
            </g>
        </>,
        pil: <>
            <rect x="14" y="14" width="72" height="72" rx="9" fill="#16202c" stroke="#81919e" strokeWidth="2"/>
            <circle cx="50" cy="50" r="30" fill="#08131c" />
            <path fill="#42f59e" d="M26 50L48 31V43H72V57H48V69Z" />
        </>,
        enveis: <>
            <rect x="2" y="2" width="96" height="96" rx="6" fill={bla} stroke="white" strokeWidth="2"/>
            <path fill="white" d="M50 10L79 43H62V88H38V43H21Z" />
        </>,
        rett: <>
            <circle cx="50" cy="50" r="48" fill={bla} stroke="white" strokeWidth="2" />
            <path fill="white" d="M50 10L73 40L59 36V85H41V36L27 40Z" />
        </>,
        parkering: <>
            <circle cx="50" cy="50" r="43" fill={bla} stroke={rod} strokeWidth="12"/>
            <path d="M20 20L80 80" stroke={rod} strokeWidth="10"/>
        </>,
        vikeplikt: <path d="M6 12H94L50 89Z" strokeLinejoin="round" strokeWidth="10" stroke={rod} fill="white" />,
        rundkjoring: <>
            <circle cx="50" cy="50" r="48" fill={bla} stroke="white" strokeWidth="2" />
            {[0,120,240].map(v => <path key={v} transform={'rotate(' + v + ' 50 50)'} fill="white" d="M50 80A30 30 0 0 0 80 55L85 56L75 42L65 56L72 55A22 22 0 0 1 50 72Z" />)}
        </>
    }
    return <svg viewBox="0 0 100 100" className="vf-skilt" aria-hidden="true">{motiv[type]}</svg>
}

function Eksempel({ tittel, prosent, children }: { tittel: string, prosent: number, children: React.ReactNode }) {
    return (
        <section className="vf-funn">
            <h3>{tittel}</h3>
            <strong className="vf-andel">{prosent} % svarte feil</strong>
            {children}
        </section>
    )
}

export function FeilFraProvene() {
    return (
        <div className="vf-funnliste">
            <Eksempel tittel="Enveiskjøring eller påbudt kjøreretning?" prosent={60}>
                <div className="vf-par">
                    <figure><Skilt type="enveis" /><figcaption>Enveiskjøring</figcaption></figure>
                    <figure><Skilt type="rett" /><figcaption>Påbudt rett fram</figcaption></figure>
                </div>
                <p>Vi viste det firkantede skiltet. Av dem som svarte feil, valgte over åtte av ti «påbudt kjøreretning rett fram».</p>
                <p>Det <b>firkantede</b> skiltet viser at veien er enveiskjørt. Det <b>runde</b> sier at du må kjøre rett fram ut av krysset. Der kan du fortsatt møte biler fra motsatt retning.</p>
            </Eksempel>
            <Eksempel tittel="Kan du stanse for å laste av?" prosent={51}>
                <Skilt type="parkering" />
                <p>Nesten alle som bommet, svarte nei fordi parkering er forbudt. Men du kan stanse akkurat lenge nok til å laste av varene hvis det ellers er lov å stanse. Blir du stående og vente på varene, parkerer du.</p>
            </Eksempel>
            <Eksempel tittel="Grønn pil ved venstresving" prosent={63}>
                <Skilt type="pil" />
                <p>Omtrent halvparten av dem som bommet, ville vente på møtende biler som skulle rett fram. Med vanlig grønt lys må du vike for dem. Når det lyser en egen grønn pil mot venstre, har de normalt rødt. Sjekk likevel at krysset er klart.</p>
            </Eksempel>
            <Eksempel tittel="Bilen svinger, syklisten skal rett fram. Hvem må vike?" prosent={51}>
                <img className="vf-sykkel" alt="En rød bil svinger til høyre inn på en sidevei. En syklist på en separat gang- og sykkelvei skal krysse sideveien."
                    width="1079" height="549" loading="lazy"
                    src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/quiz-images/vikeplikt-syklist-gangvei-sving-lett.webp`} />
                <p>Mange svarte at bilisten måtte vike fordi syklisten kom fra høyre. Legg merke til gresset mellom bilen og syklisten. Her kommer syklisten fra en <b>gang- og sykkelvei</b> og må vike når han skal krysse sideveien.</p>
                <p>Flytt syklisten til et <b>sykkelfelt i kjørebanen</b>, så endrer svaret seg. Da må bilisten vike for syklisten som skal rett fram.</p>
            </Eksempel>
            <Eksempel tittel="Hvilken vekt gjelder grensen på 12 tonn for?" prosent={64}>
                <Skilt type="vekt" />
                <p>Det vanligste feilsvaret var tillatt totalvekt i vognkortet. Skiltet gjelder det kjøretøyet faktisk veier med fører, passasjerer og last. En lastebil som veier 11 tonn på turen, er innenfor denne grensen selv om vognkortet sier 15 tonn.</p>
            </Eksempel>
            <Eksempel tittel="Hvilket skilt gir deg vikeplikt?" prosent={48}>
                <div className="vf-par">
                    <figure><Skilt type="vikeplikt" /><figcaption>Vikeplikt</figcaption></figure>
                    <figure><Skilt type="rundkjoring" /><figcaption>Påbudt rundkjøring</figcaption></figure>
                </div>
                <p>I oppgaven viste vi bare det blå skiltet. Mange svarte at det ga dem vikeplikt. Pilene viser hvilken vei du skal kjøre rundt øya. Vikeplikten følger av trekanten som ofte står over det blå skiltet.</p>
            </Eksempel>
            <Eksempel tittel="Fra 40 til 80 km/t" prosent={47}>
                <p>Bilen brukte 10 meter på å bremse fra 40 km/t. Det vanligste feilsvaret ved 80 km/t var 20 meter. Da har du doblet både farten og bremselengden. Med samme føre og bremsekraft er svaret omtrent <b>40 meter</b>.</p>
            </Eksempel>
        </div>
    )
}
