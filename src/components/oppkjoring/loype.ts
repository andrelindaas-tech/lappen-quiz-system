import type { Tips } from './simulering'
import { avrundet, Bane, bue, type Punkt } from './bane'
import { armer, armpunkt, gjennom, innover, kantVed, oyTil } from './rundkjoring'

// Halv feltbredde fra midten av veien til midten av kjørefeltet.
export const felt = 1.65

// bue: veien svinger og følger disse punktene fra a til b. slag: jernbane eller gatetun. fri: så langt fra endene det ikke skal være fortau og linjer.
export type Vei = { id: string, a: Punkt, b: Punkt, halv: number, fortau: boolean | -1, midt?: 'stiplet' | 'varsel', kant?: boolean, sykkel?: boolean, bue?: Punkt[], slag?: 'bane' | 'tun', fri?: [number, number] }

// fortau: -1 betyr bare på sørsiden.
export const veier: Vei[] = [
    { id: 'granveien', a: [0, -90], b: [0, 200], halv: 3.25, fortau: true },
    { id: 'bjorkeveien', a: [-120, 110], b: [120, 110], halv: 3.25, fortau: true },
    { id: 'storgata', a: [-620, 200], b: [620, 200], halv: 3.25, fortau: true, midt: 'stiplet' },
    { id: 'industriveien', a: [300, 40], b: [300, 200], halv: 3.25, fortau: true },
    { id: 'fjordveien', a: [400, -60], b: [400, 396], halv: 3.25, fortau: true, midt: 'stiplet' },
    { id: 'rundkjoring-ost', a: [444, 440], b: [600, 440], halv: 3.25, fortau: -1, midt: 'stiplet' },
    { id: 'rundkjoring-vest', a: [220, 440], b: [356, 440], halv: 3.25, fortau: -1, midt: 'stiplet' },
    { id: 'elveveien', a: [-100, 440], b: [220, 440], halv: 3.25, fortau: true, midt: 'stiplet' },
    { id: 'landevei-nord', a: [400, 484], b: [400, 600], halv: 3.5, fortau: false, midt: 'varsel', kant: true },
    { id: 'landevei-vest', a: [-420, 700], b: [300, 700], halv: 3.5, fortau: false, midt: 'varsel', kant: true },
    { id: 'skoleveien', a: [-100, 200], b: [-100, 700], halv: 4.75, fortau: true, sykkel: true },
    { id: 'parkveien', a: [-260, 440], b: [-100, 440], halv: 3.25, fortau: true },
    { id: 'sjoveien', a: [-260, 200], b: [-260, 560], halv: 3.25, fortau: true },
]
export const svingen = { x: 300, y: 600, r: 100, halv: 3.5 }

// Hjørneradien i kryssene. Kjørelinjene er lagt slik at bilen holder avstand til kantsteinen.
export const hjorne = 6
export type Kryss = { x: number, y: number, n: number, s: number, o: number, v: number }
export const kryss: Kryss[] = [
    { x: 0, y: 110, n: 3.25, s: 3.25, o: 3.25, v: 3.25 },
    { x: 0, y: 200, n: 0, s: 3.25, o: 3.25, v: 3.25 },
    { x: 300, y: 200, n: 0, s: 3.25, o: 3.25, v: 3.25 },
    { x: 400, y: 200, n: 3.25, s: 3.25, o: 3.25, v: 3.25 },
    { x: -100, y: 700, n: 0, s: 4.75, o: 3.5, v: 3.5 },
    { x: -100, y: 440, n: 4.75, s: 4.75, o: 3.25, v: 3.25 },
    { x: -260, y: 440, n: 3.25, s: 3.25, o: 3.25, v: 0 },
    { x: -260, y: 200, n: 3.25, s: 0, o: 3.25, v: 3.25 },
    { x: -100, y: 200, n: 4.75, s: 0, o: 3.25, v: 3.25 },
]

// Lommer langs kanten: parkeringslommen ved start og busslommen.
export type Lomme = { x0: number, x1: number, y0: number, y1: number }
export const lommer: Lomme[] = [
    { x0: 3.25, x1: 5.65, y0: -26, y1: 9 },
    { x0: 158, x1: 196, y0: 193.6, y1: 196.75 },
    { x0: 136, x1: 174, y0: 443.25, y1: 446.2 },
    { x0: -440, x1: -404, y0: 203.25, y1: 206.2 },
    { x0: -575, x1: -541, y0: 193.8, y1: 196.75 },
    { x0: 403.25, x1: 405.65, y0: 54, y1: 90 },
]

export const gangfelt = [
    { x: 90, y: 200, langsX: true, halv: 3.25 },
    { x: -350, y: 200, langsX: true, halv: 3.25 },
    { x: -100, y: 606, langsX: false, halv: 4.75 },
]
// Innkjørsler over fortauet. side: 1 er øst eller nord for veien.
export const innkjorsler = [
    { vei: 'granveien', side: -1, fra: 147.8, til: 152.2, dybde: 12 },
    { vei: 'fjordveien', side: 1, fra: 343, til: 347, dybde: 12 },
]
export const fartshump = { x: 0, y: 58 }

export const rute = new Bane([
    ...avrundet([[4.45, -10], [4.45, 2], [felt, 17], [felt, 200 - felt, 7.5], [400 + felt, 200 - felt, 8], [400 + felt, 379]]),
    ...gjennom('s', 'n'),
    [400 + felt, 600],
    ...bue(300, 600, 100 + felt, 0, 90),
    ...avrundet([[300, 700 + felt], [-100 - felt, 700 + felt, 8], [-100 - felt, 440 + felt, 7], [-260 - felt, 440 + felt, 8], [-260 - felt, 200 + felt, 7], [-560, 200 + felt]]),
], 8)

// Første sted på ruta etter 'etter' der bilen er nær punktet.
export function pa(x: number, y: number): number {
    return rute.naermest(x, y).s
}

export const startS = 9.5
export const steder = {
    ut: pa(4.4, 4),
    iFelt: pa(felt, 18),
    hump: pa(felt, 58),
    bjorkeveien: pa(felt, 110),
    svingStorgata: pa(felt, 190.8),
    gangfelt: pa(90, 200 - felt),
    buss: pa(170, 200 - felt),
    lyskryss: pa(393.6, 200 - felt),
    rundkjoring: pa(400 + felt, 421),
    avkjoring: pa(400 + 11 * Math.cos(.35), 440 + 11 * Math.sin(.35)),
    landevei: pa(400 + felt, 470),
    elg: pa(120, 700 + felt),
    femti: pa(30, 700 + felt),
    svingSkolen: pa(-93.6, 700 + felt),
    ball: pa(-100 - felt, 560),
    svingPark: pa(-100 - felt, 448.6),
    svingSjo: pa(-253.6, 440 + felt),
    stopp: pa(-260 - felt, 208.6),
    storgataVest: pa(-275, 200 + felt),
    slutt: pa(-520, 200 + felt),
}

export type Sone = { s: number, grense: number }
export const soner: Sone[] = [
    { s: 0, grense: 30 },
    { s: pa(felt, 180), grense: 50 },
    { s: steder.landevei, grense: 80 },
    { s: steder.femti, grense: 50 },
    { s: pa(-100 - felt, 684), grense: 30 },
    { s: pa(-260 - felt, 224), grense: 50 },
]
export const grenseVed = (s: number) => soner.reduce((g, z) => z.s <= s ? z.grense : g, 30)

export type Skilt = { bilde: string, form: 'trekant' | 'trekant-ned' | 'rund' | 'atte' | 'rute' | 'firkant' | 'kors', b: number, x: number, y: number, h: number, z?: number }
const mappe = '/signs/'
const typer = {
    202: ['vikeplikt-og-forkjorsskilt/skilt-202-vikeplikt.jpg', 'trekant-ned', .9],
    204: ['vikeplikt-og-forkjorsskilt/skilt-204-stopp.jpg', 'atte', .85],
    206: ['vikeplikt-og-forkjorsskilt/skilt-206-forkjorsveg.jpg', 'rute', .8],
    404: ['pabudsskilt/skilt-404-1-pabudt-kjorefelt-hoyre.jpg', 'rund', .6],
    406: ['pabudsskilt/skilt-406-pabudt-rundkjoring.jpg', 'rund', .7],
    516: ['opplysningsskilt/skilt-516-gangfelt.jpg', 'firkant', .75],
    512: ['opplysningsskilt/skilt-512-holdeplass-for-buss.jpg', 'firkant', .85],
    50: ['forbudsskilt/skilt-362-50-fartsgrense.jpg', 'rund', .8],
    80: ['forbudsskilt/skilt-362-80-fartsgrense.jpg', 'rund', .8],
    366: ['forbudsskilt/skilt-366-fartsgrensesone.jpg', 'firkant', .7],
    368: ['forbudsskilt/skilt-368-slutt-pa-fartsgrensesone.jpg', 'firkant', .7],
    370: ['forbudsskilt/skilt-370-stans-forbudt.jpg', 'rund', .75],
    110: ['fareskilt/skilt-110-vegarbeid.jpg', 'trekant', .95],
    212: ['vikeplikt-og-forkjorsskilt/skilt-212-vikeplikt-overfor-motende-kjorende.jpg', 'rund', .8],
    214: ['vikeplikt-og-forkjorsskilt/skilt-214-motende-kjorende-har-vikeplikt.jpg', 'firkant', .75],
    142: ['fareskilt/skilt-142-barn.jpg', 'trekant', .95],
    109: ['fareskilt/skilt-109-fartshump.jpg', 'trekant', .95],
    146: ['fareskilt/skilt-146-1-elg.jpg', 'trekant', .95],
    100: ['fareskilt/skilt-100-1-farlig-sving-til-hoyre.jpg', 'trekant', .95],
    106: ['fareskilt/skilt-106-1-smalere-veg-begge-sider.jpg', 'trekant', .95],
    134: ['fareskilt/skilt-134-planovergang-med-bom.jpg', 'trekant', .95],
    138: ['fareskilt/skilt-138-1-jernbanespor-enkeltsporet.jpg', 'kors', 1.2],
    524: ['opplysningsskilt/skilt-524-moteplass.jpg', 'firkant', .7],
    540: ['opplysningsskilt/skilt-540-gatetun.jpg', 'firkant', .75],
    542: ['opplysningsskilt/skilt-542-slutt-pa-gatetun.jpg', 'firkant', .75],
} as const
type Nr = keyof typeof typer
export const lagSkilt = (nr: Nr, x: number, y: number, h: number, z?: number): Skilt => {
    const [fil, form, b] = typer[nr]
    return { bilde: mappe + fil, form, b, x, y, h, z }
}
const lag = lagSkilt
// Skilt på høyre side av ruta, 'ut' meter fra midten av kjørefeltet.
const langs = (nr: Nr, s: number, ut = 2.5, z?: number) => {
    const p = rute.ved(s, ut)
    return lagSkilt(nr, p.x, p.y, p.h, z)
}
// Vikeplikt og påbudt rundkjøring ved hver innkjøring, og «kjør til høyre» på trafikkøyene.
const rundtSkilt = armer.flatMap(arm => {
    const [x, y] = armpunkt(arm, 22.6, kantVed(arm, 22.6) + .75), [ox, oy] = armpunkt(arm, oyTil - 1.5, 0), h = innover(arm)
    return [lag(202, x, y, h, 2.6), lag(406, x, y, h, 1.78), lag(404, ox, oy, h, 1.2)]
})
export const nord = Math.PI / 2, sor = -Math.PI / 2, ost = 0, vest = Math.PI
export const skilt: Skilt[] = [
    langs(366, pa(felt, 24)), langs(109, pa(felt, 38)), langs(368, pa(felt, 180)), langs(202, pa(felt, 189)),
    lag(206, 14, 195.9, ost), lag(516, 87.2, 195.9, ost), lag(516, 92.8, 204.1, vest), lag(512, 194, 192.9, ost), lag(206, 314, 195.9, ost),
    ...rundtSkilt,
    langs(80, steder.landevei, 3), langs(206, pa(400 + felt, 482), 3), langs(146, pa(270, 700 + felt), 3), langs(50, steder.femti, 3),
    langs(366, pa(-100 - felt, 684), 4), langs(142, pa(-100 - felt, 640), 4),
    langs(368, pa(-260 - felt, 224)), langs(204, pa(-260 - felt, 207.5)),
    lag(206, -280, 204.1, vest), lag(516, -347.2, 204.1, vest), lag(516, -352.8, 195.9, ost), lag(512, -420, 207, vest), lag(512, 138, 446.95, vest),
    // Skilt som bare de andre turene kjører forbi forfra
    lag(206, -84, 195.9, ost), lag(206, -244, 195.9, ost), lag(516, -94.4, 603.2, nord), lag(516, -105.6, 608.8, sor), lag(142, -94.4, 548, nord),
    lag(366, -94.4, 217, nord), lag(368, -105.6, 224, sor), lag(368, -94.4, 676, nord), lag(366, -66, 444.1, vest), lag(368, -66, 435.9, ost),
    lag(50, 395.6, 500, sor), lag(366, -4.1, 185, sor), lag(109, -4.1, 82, sor), lag(370, -4.1, 22, sor),
    // Skilt som gjelder trafikken fra sideveiene
    lag(202, 304.1, 189, nord), lag(202, -105.6, 210.5, sor), lag(202, -94.4, 688, nord),
]

export const instrukser: { s: number, tekst: string, kort: string, pil: 'rett' | 'hoyre' | 'venstre' | 'rundt' | 'stans' }[] = [
    { s: 0, tekst: 'Da er vi klare. Kjør ut fra kanten når det er trygt.', kort: 'Kjør ut når det er trygt', pil: 'rett' },
    { s: pa(felt, 32), tekst: 'Følg veien rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(felt, 119), tekst: 'Ta til høyre i krysset foran.', kort: 'Til høyre i krysset', pil: 'hoyre' },
    { s: pa(18, 200 - felt), tekst: 'Følg veien rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(303, 200 - felt), tekst: 'Ta til venstre i lyskrysset.', kort: 'Til venstre i lyskrysset', pil: 'venstre' },
    { s: pa(400 + felt, 218), tekst: 'Følg veien rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(400 + felt, 330), tekst: 'Kjør rett fram i rundkjøringen. Det er andre avkjøring.', kort: 'Rett fram, andre avkjøring', pil: 'rundt' },
    { s: pa(400 + felt, 466), tekst: 'Følg veien videre.', kort: 'Følg veien', pil: 'rett' },
    { s: pa(48, 700 + felt), tekst: 'Ta til venstre i neste kryss.', kort: 'Til venstre i neste kryss', pil: 'venstre' },
    { s: pa(-100 - felt, 684), tekst: 'Følg veien rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(-100 - felt, 536), tekst: 'Ta til høyre i neste kryss.', kort: 'Til høyre i neste kryss', pil: 'hoyre' },
    { s: pa(-168, 440 + felt), tekst: 'Ta til venstre i krysset foran.', kort: 'Til venstre i krysset', pil: 'venstre' },
    { s: pa(-260 - felt, 310), tekst: 'Ta til høyre i neste kryss.', kort: 'Til høyre i neste kryss', pil: 'hoyre' },
    { s: pa(-282, 200 + felt), tekst: 'Finn et sted på høyre side der det er lov å stanse, og stans der.', kort: 'Stans lovlig på høyre side', pil: 'stans' },
]

// Vises bare i øvingsmodus, i god tid før situasjonen.
export const tips: Tips[] = [
    { s: 0, tekst: 'Blink til venstre, se i speilet og over venstre skulder. Den som kjører ut fra kanten, må vente på trafikken.' },
    { s: pa(felt, 34), tekst: 'Fartsdump foran. Senk farten.' },
    { s: pa(felt, 74), tekst: 'Krysset foran har ingen skilt. Hvem har du vikeplikt for?' },
    { s: pa(felt, 142), tekst: 'Vikepliktskilt. Blink i god tid og se etter trafikk fra venstre.' },
    { s: pa(40, 200 - felt), tekst: 'Gangfelt foran. Se etter gående på begge sider.' },
    { s: pa(118, 200 - felt), tekst: 'Det står en buss på holdeplassen. Fartsgrensen er 50.', nar: u => u.buss !== 'tomt' },
    { s: pa(330, 200 - felt), tekst: 'Også på grønt lys har du vikeplikt for møtende når du skal til venstre.' },
    { s: pa(400 + felt, 360), tekst: 'Se til venstre før rundkjøringen. Blink til høyre før du kjører ut.' },
    { s: pa(400 + felt, 476), tekst: 'Fartsgrensen er 80. Følg trafikkrytmen når forholdene tillater det.' },
    { s: pa(290, 700 + felt), tekst: 'Fareskilt for elg. Se langs skogkanten.' },
    { s: pa(20, 700 + felt), tekst: 'Du skal til venstre. Se etter møtende trafikk.' },
    { s: pa(-100 - felt, 640), tekst: 'Barn kan komme brått. Vær klar til å bremse.' },
    { s: pa(-100 - felt, 515), tekst: 'Du skal svinge over sykkelfeltet. Sjekk speilet og blindsonen til høyre.' },
    { s: pa(-190, 440 + felt), tekst: 'Heller ikke her er det skilt. Se til høyre før du svinger.' },
    { s: pa(-260 - felt, 262), tekst: 'Stoppskilt foran. Bilen må stå helt stille ved stopplinjen.' },
    { s: pa(-290, 200 + felt), tekst: 'Unngå 5 meter før gangfelt, 5 meter fra kryss og 20 meter fra holdeplasskilt.' },
]
