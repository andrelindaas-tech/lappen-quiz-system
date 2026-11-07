// Nivåene i stopplengdespillet. Hvert nivå er bare data: oppgaver, fasit og forklaring.
// Tallene regnes ut med den felles regnemodulen, så de alltid stemmer med artikkelen om bremselengde.
// Oppgavene i nivå 2–4 er valgt ut fra svardataene i docs/seo-bremselengde-svardata-2026-10-19/
// (for eksempel spørsmål 76, 460, 588, 612, 627 og 794).
import { bremselengde, meterTekst, reaksjonslengdeNoyaktig, reaksjonslengdeTommel, stopplengde } from '../lib/stopplengde'

export type Lenke = 'bremselengde' | 'reaksjonstid'

export const LENKER: Record<Lenke, { href: string; tekst: string }> = {
    bremselengde: { href: '/laeringsressurser/bremselengde/', tekst: 'Les om bremselengde og stopplengde' },
    reaksjonstid: { href: '/laeringsressurser/reaksjonstid/', tekst: 'Les om reaksjonstid' },
}

/** Veien som vises etter svaret. Hindringen står så langt fram fra stedet der føreren oppdager faren. */
export interface Scene {
    fart: number
    faktor?: number
    reaksjonstidS?: number
    hindringM?: number
}

interface Felles {
    id: string
    sporsmal: string
    /** Hvilken regnemåte oppgaven bruker. Vises over svaralternativene. */
    regnemate?: string
    forklaring: string
    lenke: Lenke
    scene?: Scene
}

export type Oppgave =
    | (Felles & { type: 'plassering'; scene: Scene })
    | (Felles & { type: 'valg'; alternativer: string[]; riktig: number })
    | (Felles & { type: 'tall'; fasit: number; margin: number; enhet: string })

export interface Niva {
    nr: number
    tittel: string
    kort: string
    /** «oppgaver» spilles i nivåspilleren. «anslag» er det opprinnelige anslagsspillet. «reaksjon» måler reaksjonstiden. */
    type: 'oppgaver' | 'anslag' | 'reaksjon'
    oppgaver: Oppgave[]
    reaksjon?: ReaksjonOppsett
    /** Åpent uten at nivået før er bestått. */
    alltidApen?: boolean
}

export interface ReaksjonOppsett {
    /** Antall forsøk i nivået. Poeng gis når bilen stopper før sperringen. */
    forsok: number
    /** Hvor langt foran bilen sperringen dukker opp. */
    hindringM: number
    farter: number[]
    startfart: number
    /** Tilfeldig ventetid før sperringen dukker opp. */
    ventMinMs: number
    ventMaksMs: number
    /** Trykker eleven ikke, regnes reaksjonstiden som dette. */
    maksReaksjonS: number
}

export const ETIKETTER = [
    { id: 'reaksjon', tekst: 'Reaksjonslengde' },
    { id: 'brems', tekst: 'Bremselengde' },
    { id: 'stopp', tekst: 'Stopplengde' },
] as const

export type EtikettId = typeof ETIKETTER[number]['id']

const m = (meter: number) => `${meterTekst(meter)} m`
const TOMMEL_REAKSJON = 'Tommelfingerregel: reaksjonslengde = (fart ÷ 10) × 3'
const TOMMEL_BREMS = 'Tommelfingerregel: bremselengde på tørr vei = (fart ÷ 10) × (fart ÷ 10) ÷ 2'
const TOMMEL_BEGGE = 'Tommelfingerregler: (fart ÷ 10) × 3 + (fart ÷ 10) × (fart ÷ 10) ÷ 2'
const NOYAKTIG = 'Nøyaktig regning: fart ÷ 3,6 × reaksjonstid i sekunder'

const LENGRE = ['Blir lengre', 'Blir kortere', 'Blir den samme']

export const NIVAER: Niva[] = [
    {
        nr: 1,
        tittel: 'Begrepene',
        kort: 'Lær forskjellen på reaksjonslengde, bremselengde og stopplengde.',
        type: 'oppgaver',
        oppgaver: [
            {
                id: 'n1-plassering',
                type: 'plassering',
                sporsmal: 'Dra hver etikett til riktig del av veien.',
                forklaring: 'Reaksjonslengden er strekningen før du bremser. Bremselengden er strekningen mens bilen bremser. Til sammen blir det stopplengden.',
                lenke: 'bremselengde',
                scene: { fart: 50, hindringM: 34 },
            },
            {
                id: 'n1-stopplengde',
                type: 'valg',
                sporsmal: 'Hva er stopplengde?',
                alternativer: [
                    'Strekningen fra du oppdager faren til bilen står stille',
                    'Strekningen fra du oppdager faren til du begynner å bremse',
                    'Strekningen fra bremsene virker til bilen står stille',
                    'Strekningen bilen ruller etter at du slipper gassen',
                ],
                riktig: 0,
                forklaring: 'Stopplengden tar med alt: både tiden du bruker på å reagere og selve bremsingen.',
                lenke: 'bremselengde',
            },
            {
                id: 'n1-reaksjonslengde',
                type: 'valg',
                sporsmal: 'Hva er reaksjonslengde?',
                alternativer: [
                    'Strekningen bilen kjører fra du oppdager faren til du begynner å bremse',
                    'Strekningen fra bremsene virker til bilen står stille',
                    'Hele strekningen fra du ser faren til bilen står stille',
                    'Avstanden du bør holde til bilen foran',
                ],
                riktig: 0,
                forklaring: 'Mens du reagerer, kjører bilen videre i samme fart. Derfor øker reaksjonslengden med farten.',
                lenke: 'reaksjonstid',
            },
            {
                id: 'n1-bremselengde',
                type: 'valg',
                sporsmal: 'Hva er bremselengde?',
                alternativer: [
                    'Strekningen fra bremsene virker til bilen står stille',
                    'Strekningen fra du oppdager faren til du begynner å bremse',
                    'Hele strekningen fra du ser faren til bilen står stille',
                    'Hvor langt bremsepedalen kan trykkes ned',
                ],
                riktig: 0,
                forklaring: 'Bremselengden avhenger av farten, dekkene, bremsene og veigrepet.',
                lenke: 'bremselengde',
            },
            {
                id: 'n1-sammenheng',
                type: 'valg',
                sporsmal: 'Hvordan henger de tre lengdene sammen?',
                alternativer: [
                    'Stopplengde = reaksjonslengde + bremselengde',
                    'Bremselengde = reaksjonslengde + stopplengde',
                    'Reaksjonslengde = stopplengde × 2',
                    'Stopplengde = bremselengde − reaksjonslengde',
                ],
                riktig: 0,
                forklaring: 'Først reagerer du, så bremser bilen. Legg de to strekningene sammen, så har du stopplengden.',
                lenke: 'bremselengde',
                scene: { fart: 50, hindringM: 34 },
            },
        ],
    },
    {
        nr: 2,
        tittel: 'Hva påvirker hva?',
        kort: 'Noe påvirker reaksjonen, annet påvirker bremsingen.',
        type: 'oppgaver',
        oppgaver: [
            {
                id: 'n2-vat-brems',
                type: 'valg',
                sporsmal: 'Veien er våt. Hva skjer med bremselengden?',
                alternativer: LENGRE,
                riktig: 0,
                forklaring: 'Dårligere veigrep gjør bremselengden lengre. Her er bremselengden satt til dobbelt så lang som på tørr vei.',
                lenke: 'bremselengde',
                scene: { fart: 50, faktor: 2, hindringM: 36 },
            },
            {
                id: 'n2-vat-reaksjon',
                type: 'valg',
                sporsmal: 'Veien er våt, og du kjører i samme fart. Hva skjer med reaksjonslengden?',
                alternativer: LENGRE,
                riktig: 2,
                forklaring: 'Reaksjonslengden avhenger av farten og hvor raskt du reagerer, ikke av veigrepet. Førefaktoren skal bare ganges med bremselengden.',
                lenke: 'bremselengde',
                scene: { fart: 50, faktor: 2, hindringM: 45 },
            },
            {
                id: 'n2-trott-reaksjon',
                type: 'valg',
                sporsmal: 'Du er trøtt. Hva skjer med reaksjonslengden?',
                alternativer: LENGRE,
                riktig: 0,
                forklaring: 'Trøtthet gjør deg tregere til å reagere. Reaksjonstiden kan doble seg, og da blir reaksjonslengden dobbelt så lang. Her er reaksjonstiden 2 sekunder.',
                lenke: 'reaksjonstid',
                scene: { fart: 50, reaksjonstidS: 2, hindringM: 36 },
            },
            {
                id: 'n2-trott-brems',
                type: 'valg',
                sporsmal: 'Du er trøtt. Hva skjer med bremselengden når du først bremser?',
                alternativer: LENGRE,
                riktig: 2,
                forklaring: 'Når bremsene først virker, stopper bilen like fort. Trøttheten gjør stopplengden lengre fordi reaksjonslengden øker.',
                lenke: 'reaksjonstid',
            },
            {
                id: 'n2-mobil',
                type: 'valg',
                sporsmal: 'Du holder mobilen i hånda mens du kjører. Hva skjer med reaksjonslengden?',
                alternativer: LENGRE,
                riktig: 0,
                forklaring: 'Mobilbruk tar oppmerksomheten bort fra veien. Du oppdager faren senere og reagerer tregere.',
                lenke: 'reaksjonstid',
                scene: { fart: 50, reaksjonstidS: 2, hindringM: 36 },
            },
            {
                id: 'n2-last',
                type: 'valg',
                sporsmal: 'Bilen er overlastet. Hva skjer med bremselengden?',
                alternativer: LENGRE,
                riktig: 0,
                forklaring: 'En overlastet bil blir vanskeligere å stoppe og kan få lengre bremselengde.',
                lenke: 'bremselengde',
            },
            {
                id: 'n2-dekk',
                type: 'valg',
                sporsmal: 'Du bytter slitte dekk med nye. Hva skjer med bremselengden?',
                alternativer: LENGRE,
                riktig: 1,
                forklaring: 'Gode dekk gir bedre grep, særlig på våt vei. Da blir bremselengden kortere.',
                lenke: 'bremselengde',
            },
            {
                id: 'n2-hvilken-trott',
                type: 'valg',
                sporsmal: 'Hvilken del av stopplengden blir lengre når du er uoppmerksom?',
                alternativer: ['Reaksjonslengden', 'Bremselengden', 'Begge like mye'],
                riktig: 0,
                forklaring: 'Uoppmerksomhet gjør at du reagerer senere. Bilen bremser like godt når du først trår inn pedalen.',
                lenke: 'reaksjonstid',
            },
            {
                id: 'n2-hvilken-glatt',
                type: 'valg',
                sporsmal: 'Hvilken del av stopplengden blir lengre på glatt føre?',
                alternativer: ['Reaksjonslengden', 'Bremselengden', 'Begge like mye'],
                riktig: 1,
                forklaring: 'Glatt føre gir dårligere veigrep, så bremselengden øker. Reaksjonslengden er den samme hvis farten er den samme.',
                lenke: 'bremselengde',
                scene: { fart: 40, faktor: 4, hindringM: 30 },
            },
        ],
    },
    {
        nr: 3,
        tittel: 'Regn ut',
        kort: 'Bruk tommelfingerreglene, først i lav fart og så i høyere fart.',
        type: 'oppgaver',
        oppgaver: [
            {
                id: 'n3-30-reaksjon', type: 'valg',
                sporsmal: 'Du kjører i 30 km/t. Hvor lang er reaksjonslengden?',
                regnemate: TOMMEL_REAKSJON,
                alternativer: [m(reaksjonslengdeTommel(30)), m(3), m(4.5), m(13.5)],
                riktig: 0,
                forklaring: `30 ÷ 10 = 3, og 3 × 3 = ${m(reaksjonslengdeTommel(30))}.`,
                lenke: 'reaksjonstid', scene: { fart: 30 },
            },
            {
                id: 'n3-50-brems', type: 'valg',
                sporsmal: 'Du kjører i 50 km/t på tørr asfalt. Hvor lang er bremselengden?',
                regnemate: TOMMEL_BREMS,
                alternativer: [m(bremselengde(50)), m(25), m(15), m(27.5)],
                riktig: 0,
                forklaring: `50 ÷ 10 = 5. 5 × 5 = 25, og 25 ÷ 2 = ${m(bremselengde(50))}.`,
                lenke: 'bremselengde', scene: { fart: 50 },
            },
            {
                id: 'n3-40-stopp', type: 'valg',
                sporsmal: 'Du kjører i 40 km/t på tørr asfalt. Hvor lang er stopplengden?',
                regnemate: TOMMEL_BEGGE,
                alternativer: [m(stopplengde(40).stopp), m(12), m(8), m(16)],
                riktig: 0,
                forklaring: `Reaksjonslengde 4 × 3 = ${m(reaksjonslengdeTommel(40))}. Bremselengde 4 × 4 ÷ 2 = ${m(bremselengde(40))}. Til sammen ${m(stopplengde(40).stopp)}.`,
                lenke: 'bremselengde', scene: { fart: 40 },
            },
            {
                id: 'n3-50-stopp', type: 'valg',
                sporsmal: 'Du kjører i 50 km/t på tørr asfalt. Hvor lang er stopplengden?',
                regnemate: TOMMEL_BEGGE,
                alternativer: [m(stopplengde(50).stopp), m(12.5), m(15), m(40)],
                riktig: 0,
                forklaring: `${m(reaksjonslengdeTommel(50))} reaksjonslengde + ${m(bremselengde(50))} bremselengde = ${m(stopplengde(50).stopp)}.`,
                lenke: 'bremselengde', scene: { fart: 50 },
            },
            {
                id: 'n3-60-brems', type: 'valg',
                sporsmal: 'Du kjører i 60 km/t på tørr asfalt. Hvor lang er bremselengden?',
                regnemate: TOMMEL_BREMS,
                alternativer: [m(bremselengde(60)), m(36), m(30), m(9)],
                riktig: 0,
                forklaring: `6 × 6 ÷ 2 = ${m(bremselengde(60))}. 36 m er stopplengden, altså bremselengden pluss ${m(reaksjonslengdeTommel(60))} reaksjonslengde.`,
                lenke: 'bremselengde', scene: { fart: 60 },
            },
            {
                id: 'n3-80-stopp', type: 'valg',
                sporsmal: 'Du kjører i 80 km/t på tørr asfalt. Hvor lang er stopplengden?',
                regnemate: TOMMEL_BEGGE,
                alternativer: [m(stopplengde(80).stopp), m(32), m(24), m(64)],
                riktig: 0,
                forklaring: `${m(reaksjonslengdeTommel(80))} + ${m(bremselengde(80))} = ${m(stopplengde(80).stopp)}.`,
                lenke: 'bremselengde', scene: { fart: 80 },
            },
            {
                id: 'n3-100-stopp', type: 'valg',
                sporsmal: 'Du kjører i 100 km/t på tørr asfalt. Hvor lang er stopplengden?',
                regnemate: TOMMEL_BEGGE,
                alternativer: [m(stopplengde(100).stopp), m(50), m(30), m(100)],
                riktig: 0,
                forklaring: `Reaksjonslengde 10 × 3 = ${m(reaksjonslengdeTommel(100))}. Bremselengde 10 × 10 ÷ 2 = ${m(bremselengde(100))}. Til sammen ${m(stopplengde(100).stopp)}.`,
                lenke: 'bremselengde', scene: { fart: 100 },
            },
            {
                id: 'n3-50-vat', type: 'valg',
                sporsmal: 'Du kjører i 50 km/t på våt vei. Oppgaven sier at bremselengden er dobbelt så lang som på tørr vei. Hvor lang er stopplengden?',
                regnemate: TOMMEL_BEGGE,
                alternativer: [m(stopplengde(50, { faktor: 2 }).stopp), m(55), m(27.5), m(50)],
                riktig: 0,
                forklaring: `Bare bremselengden dobles: ${m(bremselengde(50))} × 2 = ${m(bremselengde(50, 2))}. Legg til ${m(reaksjonslengdeTommel(50))} reaksjonslengde, så blir det ${m(stopplengde(50, { faktor: 2 }).stopp)}. 55 m får du hvis du dobler hele stopplengden.`,
                lenke: 'bremselengde', scene: { fart: 50, faktor: 2 },
            },
            {
                id: 'n3-40-noyaktig', type: 'tall',
                sporsmal: 'Du kjører i 40 km/t og bruker 1,0 sekund på å reagere. Hvor lang er reaksjonslengden?',
                regnemate: NOYAKTIG,
                fasit: reaksjonslengdeNoyaktig(40, 1), margin: 1, enhet: 'm',
                forklaring: `40 ÷ 3,6 = ${meterTekst(reaksjonslengdeNoyaktig(40, 1))} meter i sekundet, altså ca. ${m(Math.round(reaksjonslengdeNoyaktig(40, 1)))}. Tommelfingerregelen gir ${m(reaksjonslengdeTommel(40))}. Teoriprøven bruker tommelfingerregelen hvis den ikke oppgir reaksjonstid.`,
                lenke: 'reaksjonstid', scene: { fart: 40, reaksjonstidS: 1 },
            },
            {
                id: 'n3-80-noyaktig', type: 'tall',
                sporsmal: 'Du kjører i 80 km/t og bruker 1,5 sekunder på å reagere. Hvor lang er reaksjonslengden?',
                regnemate: NOYAKTIG,
                fasit: reaksjonslengdeNoyaktig(80, 1.5), margin: 2, enhet: 'm',
                forklaring: `80 ÷ 3,6 = ${meterTekst(reaksjonslengdeNoyaktig(80, 1))} meter i sekundet. Ganger du med 1,5, får du ca. ${m(Math.round(reaksjonslengdeNoyaktig(80, 1.5)))}.`,
                lenke: 'reaksjonstid', scene: { fart: 80, reaksjonstidS: 1.5 },
            },
        ],
    },
    {
        nr: 4,
        tittel: 'Fart og fysikk',
        kort: 'Bremselengden følger farten i andre. Det overrasker mange.',
        type: 'oppgaver',
        oppgaver: [
            {
                id: 'n4-dobbel-fart', type: 'valg',
                sporsmal: 'Farten dobles. Hva skjer med bremselengden?',
                alternativer: ['Den blir fire ganger så lang', 'Den blir dobbelt så lang', 'Den blir tre ganger så lang', 'Den blir åtte ganger så lang'],
                riktig: 0,
                forklaring: 'Bremselengden følger farten i andre: 2 × 2 = 4. Ved 30 km/t er bremselengden 4,5 m, ved 60 km/t 18 m.',
                lenke: 'bremselengde', scene: { fart: 60 },
            },
            {
                id: 'n4-30-60', type: 'valg',
                sporsmal: 'Bremselengden er 10 m ved 30 km/t. Hvor lang blir den ved 60 km/t på samme vei?',
                alternativer: [m(40), m(20), m(30), m(80)],
                riktig: 0,
                forklaring: 'Dobbel fart gir fire ganger så lang bremselengde: 10 m × 4 = 40 m. 20 m får du hvis du tror bremselengden følger farten rett fram.',
                lenke: 'bremselengde',
            },
            {
                id: 'n4-90-30', type: 'valg',
                sporsmal: 'Bremselengden er 54 m ved 90 km/t. Hvor lang blir den ved 30 km/t på samme vei?',
                alternativer: [m(6), m(18), m(27), m(9)],
                riktig: 0,
                forklaring: 'Farten er en tredel, så bremselengden blir 3 × 3 = 9 ganger kortere: 54 ÷ 9 = 6 m. 18 m får du hvis du bare deler på 3.',
                lenke: 'bremselengde',
            },
            {
                id: 'n4-30-90', type: 'valg',
                sporsmal: 'Du øker farten fra 30 til 90 km/t. Hvor mange ganger så lang blir bremselengden?',
                alternativer: ['9 ganger', '3 ganger', '6 ganger', '27 ganger'],
                riktig: 0,
                forklaring: 'Farten blir tre ganger så høy. Da blir bremselengden 3 × 3 = 9 ganger så lang.',
                lenke: 'bremselengde', scene: { fart: 90 },
            },
            {
                id: 'n4-firedobbel', type: 'valg',
                sporsmal: 'Farten firedobles. Hvor mange ganger så lang blir bremselengden?',
                alternativer: ['16 ganger', '4 ganger', '8 ganger', '12 ganger'],
                riktig: 0,
                forklaring: '4 × 4 = 16. Fra 30 til 120 km/t går bremselengden fra 4,5 m til 72 m.',
                lenke: 'bremselengde',
            },
            {
                id: 'n4-50-60', type: 'valg',
                sporsmal: 'Hvor mye lengre er bremselengden ved 60 km/t enn ved 50 km/t på tørr asfalt?',
                regnemate: TOMMEL_BREMS,
                alternativer: [
                    `Ca. 1,4 ganger så lang (${m(bremselengde(60))} mot ${m(bremselengde(50))})`,
                    'Ca. 1,2 ganger så lang, like mye som farten øker',
                    'Dobbelt så lang',
                    'Like lang',
                ],
                riktig: 0,
                forklaring: `Farten øker med 20 prosent, men bremselengden øker med over 40 prosent: fra ${m(bremselengde(50))} til ${m(bremselengde(60))}.`,
                lenke: 'bremselengde', scene: { fart: 60, hindringM: 32 },
            },
            {
                id: 'n4-reaksjonstid-dobbel', type: 'valg',
                sporsmal: 'Reaksjonstiden blir dobbelt så lang. Hva skjer med reaksjonslengden i samme fart?',
                alternativer: ['Den blir dobbelt så lang', 'Den blir fire ganger så lang', 'Den blir den samme', 'Den blir tre ganger så lang'],
                riktig: 0,
                forklaring: 'Mens du reagerer, kjører bilen i jevn fart. Dobbel tid gir dobbel strekning. Regelen om fart i andre gjelder bare bremselengden.',
                lenke: 'reaksjonstid', scene: { fart: 60, reaksjonstidS: 2, hindringM: 40 },
            },
            {
                id: 'n4-veigrep', type: 'valg',
                sporsmal: 'Veigrepet halveres. Hva skjer med bremselengden?',
                alternativer: ['Den blir dobbelt så lang', 'Den blir fire ganger så lang', 'Den blir halvparten så lang', 'Den blir den samme'],
                riktig: 0,
                forklaring: 'Halvert veigrep gir dobbelt så lang bremselengde. Reaksjonslengden er den samme.',
                lenke: 'bremselengde', scene: { fart: 50, faktor: 2 },
            },
            {
                id: 'n4-is', type: 'valg',
                sporsmal: 'Du kjører i 50 km/t på is. Oppgaven sier at bremselengden kan bli 10 ganger så lang som på tørr asfalt. Hvor lang blir bremselengden?',
                regnemate: TOMMEL_BREMS,
                alternativer: [m(bremselengde(50, 10)), m(bremselengde(50) * 2), m(stopplengde(50).stopp * 10), m(50)],
                riktig: 0,
                forklaring: `${m(bremselengde(50))} × 10 = ${m(bremselengde(50, 10))}. Bare bremselengden ganges med faktoren.`,
                lenke: 'bremselengde', scene: { fart: 50, faktor: 10, hindringM: 100 },
            },
            {
                id: 'n4-tresekunder', type: 'valg',
                sporsmal: 'Du holder 3 sekunders avstand til bilen foran. Farten dobles, og du holder fortsatt 3 sekunder. Hva skjer med avstanden i meter?',
                alternativer: ['Den blir dobbelt så lang', 'Den blir fire ganger så lang', 'Den blir den samme', 'Den blir halvparten så lang'],
                riktig: 0,
                forklaring: 'På 3 sekunder kjører du dobbelt så langt når farten dobles. Avstanden i meter dobles. Firedoblingen gjelder bremselengden.',
                lenke: 'reaksjonstid',
            },
        ],
    },
    {
        nr: 5,
        // Samme spørsmål som spillet har hatt på spilloversikten, så de som har spilt før, kjenner det igjen.
        tittel: 'Hvor langt før bilen stopper?',
        kort: 'Det kjente spillet: dra glidebryteren til stopplengden du tror passer, på tørr vei eller i ulike føreforhold.',
        type: 'anslag',
        oppgaver: [],
        // Det opprinnelige anslagsspillet skal være like lett å finne som før.
        alltidApen: true,
    },
    {
        nr: 6,
        tittel: 'Rekker du å stoppe?',
        kort: 'En sperring dukker opp. Trykk Brems så fort du kan, og se om bilen stopper i tide.',
        type: 'reaksjon',
        oppgaver: [],
        // Ved 35 m rekker en opplagt fører å stoppe i 30 og 50 km/t, det er på grensen i 60 km/t,
        // og i 80 km/t er det umulig: bremselengden alene er 32 m.
        reaksjon: { forsok: 5, hindringM: 35, farter: [30, 50, 60, 80], startfart: 50, ventMinMs: 1500, ventMaksMs: 4000, maksReaksjonS: 3 },
    },
]
