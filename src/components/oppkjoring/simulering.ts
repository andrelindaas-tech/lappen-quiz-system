import { avrundet, Bane, type Punkt } from './bane'
import { forfra, kmt, vikeLenke } from './felles'
import { avstandsrad, forer, maksBrems, type Fore } from './fore'
import { helning, hoydeFor } from './hoyde'
import type { Ekstra } from './landskap'
import type { Sone } from './loype'
import { turer, type TurId } from './turer'
import { standard, tall, type Steder, type Utfall, type Variant } from './variant'

export type Tema = 'vikeplikt' | 'observasjon' | 'tegn' | 'fart' | 'plassering' | 'hensyn'
export type Alvor = 'merknad' | 'alvorlig' | 'kritisk'
export type Observasjon = { id: string, tema: Tema, alvor: Alvor, tittel: string, forklaring: string, lenke?: string, s: number, t: number }
export type Side = 'v' | 'h'
export type Blikk = Side | 'm' | 'b'  // m = innvendig speil, b = bakover over skulderen
export type Kontroll = { gass: number, brems: number, ratt: number }
export type AktorType = 'hatch' | 'vogn' | 'elbil' | 'buss' | 'syklist' | 'voksen' | 'barn' | 'elg' | 'ball' | 'ambulanse' | 'varebil' | 'tog' | 'traktor' | 'sau'
export type Instruks = { s: number, tekst: string, kort: string, pil: 'rett' | 'hoyre' | 'venstre' | 'rundt' | 'stans' }
export type Melding =
    | { type: 'instruks', tekst: string, kort: string, pil: Instruks['pil'] }
    | { type: 'tips', tekst: string }
    | { type: 'observasjon', observasjon: Observasjon }
    | { type: 'bra', tekst: string }
    | { type: 'inngrep', observasjon: Observasjon }
    | { type: 'ferdig' }

export type Aktor = {
    id: number, type: AktorType, farge: number, bane: Bane, s: number, v: number, maal: number
    lengde: number, bredde: number, aks: number
    x: number, y: number, h: number, blink: Side | 'n' | null, bremser: boolean  // 'n' = nødblink
    venter?: () => boolean                       // står stille så lenge denne er sann
    porter?: { s: number, stengt: () => boolean, slipper?: boolean }[]  // stopplinjer. slipper = den som står der, slipper spilleren fram
    synk?: { spillerS: number, egenS: number, forsprang: number, slipp: number }
    folger: boolean                              // holder avstand til andre på samme linje
    slutt?: boolean
    rygger?: boolean
    sperret: number                              // sekunder den har stått fast bak spilleren
    bak?: number                                 // følger etter spilleren med så mange sekunders avstand
    z?: number                                   // høyden på bakken der den går
}

// Et sted der spilleren må vente til noen har passert.
export type Vikested = {
    id: string, linje: number, aktorer: Aktor[], punkt: Punkt, trygt: number, farlig: number
    aktiv: boolean, avgjort: boolean, tittel: string, forklaring: string, lenke: string, bra: string
    stille?: () => boolean                       // ingen ros, for eksempel når spilleren ikke stanset ved stoppskiltet
    tomt?: { blikk: Blikk[], bra: string }       // ros når ingen kom, men spilleren så etter likevel
}

const mal: Record<AktorType, [number, number]> = {
    hatch: [4.1, 1.85], vogn: [4.9, 1.85], elbil: [4.75, 1.92], buss: [12, 2.55], syklist: [1.8, .6], voksen: [.5, .6], barn: [.45, .5], elg: [2.6, .7], ball: [.3, .3], ambulanse: [5.5, 2], varebil: [5.5, 1.96], tog: [51, 2.9], traktor: [4.2, 2.4], sau: [1.3, .6],
}
const halvBredde = .9

export type Manover = { id: string, s: number, slutt: number, blink: Side, blikk?: Blikk, hva: string, blikkTekst: string, mild?: boolean }
// Det som er spesielt for en tur. Motoren under er felles for alle.
export type Opplegg = {
    manus: () => void, vurder: () => void, stoppesteder: () => number[], manovrer: Manover[]
    iFelt: number                                 // her er bilen ute i kjørefeltet
    stans: { fra: number, plass: number }         // der sensor ber om stans, og et lovlig sted
    seTil: { s: number, blikk: Blikk }[]          // steder der en trygg fører ser seg for uten å svinge
    sakte?: { s: number, v: number }[]            // steder der en trygg fører senker farten
    maksNaa?: () => number                        // fartsgrense akkurat nå, for eksempel når en ambulanse skal forbi
    tilSiden?: () => boolean                      // bilen skal legge seg mot høyre kant
    styrLys?: (dt: number) => void
    sirene?: () => number | null                  // avstanden til et utrykningskjøretøy
    fortsettVed?: (o: Observasjon) => number | null
    kanForbi?: () => boolean                      // her kan bilen skifte til venstre felt og kjøre forbi når du blinker
    bom?: () => Bomtilstand                       // bommene ved en planovergang
    uskiltet?: () => boolean                      // her gjelder ingen skiltet fartsgrense, for eksempel i et gatetun
    tilBom?: () => number                         // avstanden til bommen, for klokka
}
export type Tips = { s: number, tekst: string, nar?: (u: Utfall) => boolean }
export type Tur = {
    id: TurId, navn: string, tekst: string, rute: Bane, startS: number, soner: Sone[], instrukser: Instruks[], tips: Tips[]
    steder: Steder                                // stedene der det som skjer, varierer fra gang til gang
    ekstra?: Ekstra                               // det turen legger til i landskapet
    vanskelig?: boolean                           // merkes på startsiden
    antallBra: number                             // ros til en trygg fører når alle steder har standard utfall
    lag: (k: Motor) => Opplegg
}
export type Bil = { x: number, y: number, h: number, v: number, s: number, avvik: number, ratt: number, aks: number, blink: Side | null, bremser: boolean, dump: number }
export type Bomtilstand = { nede: number, blinker: boolean }   // nede = 0 til 1
export type Lystilstand = 'rod' | 'rodgul' | 'gronn' | 'gul'

export type Simulering = ReturnType<typeof lagSimulering>

export function lagSimulering(valg: { styrehjelp: boolean, utenSpeil?: boolean, tur?: TurId, variant?: Variant }) {
    const tur = turer[valg.tur ?? 'sentrum'], { rute, startS, instrukser, tips } = tur
    const terreng = hoydeFor(tur.ekstra?.omraade), fore = forer[valg.variant?.fore ?? 'sol'], glatt = fore.grep < 1
    const utfall: Utfall = { ...standard(tur.steder), ...valg.variant?.utfall }, fro = valg.variant?.fro ?? 0, r = tall(fro), forskyv = fro % 24
    const grenseVed = (s: number) => tur.soner.reduce((g, z) => z.s <= s ? z.grense : g, tur.soner[0].grense)
    const start = rute.ved(startS)
    const bil: Bil = { x: start.x, y: start.y, h: start.h, v: 0, s: startS, avvik: 0, ratt: 0, aks: 0, blink: null, bremser: false, dump: 0 }
    const aktorer: Aktor[] = []
    const vikesteder: Vikested[] = []
    const observasjoner: Observasjon[] = []
    const bra: string[] = []
    const ko: Melding[] = []
    let t = 0, id = 0, ferdig = false, inngrep: Observasjon | null = null
    let sisteBlikk: Record<Blikk, { t: number, s: number }> = { v: { t: -99, s: -99 }, h: { t: -99, s: -99 }, m: { t: 0, s: 0 }, b: { t: -99, s: -99 } }
    let blinkSiden = 0
    const utlost = new Set<string>()
    const front = () => bil.s + forfra

    // ---------- Vurdering ----------
    const rapportert = new Map<string, number>()
    function noter(o: Omit<Observasjon, 's' | 't'>, pause = Infinity) {
        const forrige = rapportert.get(o.id)
        if (forrige !== undefined && t - forrige < pause) return
        rapportert.set(o.id, t)
        const full = { ...o, s: bil.s, t }
        observasjoner.push(full)
        if (o.alvor === 'kritisk') {
            inngrep = full
            ko.push({ type: 'inngrep', observasjon: full })
        } else ko.push({ type: 'observasjon', observasjon: full })
    }
    function ros(tekst: string) {
        if (bra.includes(tekst)) return
        bra.push(tekst)
        ko.push({ type: 'bra', tekst })
    }
    const en = (navn: string, naar: boolean, gjor: () => void) => {
        if (naar && !utlost.has(navn)) { utlost.add(navn); gjor() }
    }
    const nyligSett = (b: Blikk, sek = 9, meter = 30) => t - sisteBlikk[b].t < sek || (sisteBlikk[b].s > 0 && bil.s - sisteBlikk[b].s < meter)

    // ---------- Trafikk ----------
    const farger = [0xc8ccd0, 0x1f2c3a, 0x8f1d1d, 0xe9e7e0, 0x33566f, 0x5f6b62, 0x20262b, 0x9a7b45]
    function sett(type: AktorType, bane: Bane, s: number, maal: number, mer: Partial<Aktor> = {}): Aktor {
        const [lengde, bredde] = mal[type], p = bane.ved(s)
        const a: Aktor = { id: ++id, type, farge: farger[(id + forskyv) % farger.length], bane, s, v: maal, maal, lengde, bredde, aks: 2.2, ...p, blink: null, bremser: false, folger: lengde > 1 && type !== 'varebil', sperret: 0, ...mer }
        aktorer.push(a)
        return a
    }
    const bil_ = (i: number): AktorType => (['hatch', 'elbil', 'vogn'] as const)[(i + forskyv) % 3]
    const linje = (...p: [number, number, number?][]) => new Bane(avrundet(p))

    const lys = { ov: 'rod' as Lystilstand, ns: 'gronn' as Lystilstand }
    const nyttVikested = (v: Omit<Vikested, 'aktiv' | 'avgjort' | 'aktorer'>) => {
        const full: Vikested = { ...v, aktorer: [], aktiv: false, avgjort: false }
        vikesteder.push(full)
        return full
    }
    // Synkroniserer en bil slik at den når konfliktpunktet omtrent samtidig med spilleren.
    const motes = (v: Vikested, bane: Bane, type: AktorType, avstand: number, fart: number, forsprang: number, mer: Partial<Aktor> = {}) => {
        const egenS = bane.naermest(...v.punkt).s
        const a = sett(type, bane, Math.max(0, egenS - avstand), fart, { synk: { spillerS: v.linje, egenS, forsprang, slipp: 14 }, ...mer })
        v.aktorer.push(a); v.aktiv = true
        return a
    }
    const etter = (v: Vikested, foran: Aktor, avstand: number, mer: Partial<Aktor> = {}) => {
        const a = sett(bil_(id), foran.bane, Math.max(0, foran.s - avstand * (fro ? .95 + r() * .45 : 1)), foran.maal, mer)
        v.aktorer.push(a)
        return a
    }

    function flyttAktorer(dt: number) {
        for (const a of aktorer) {
            if (a.slutt) continue
            let maal = a.maal
            if (a.synk) {
                const igjen = a.synk.spillerS - front()
                if (igjen < a.synk.slipp) a.synk = undefined
                else if (bil.v > 1) maal = Math.max(a.maal * .5, Math.min(a.maal * 1.25, (a.synk.egenS - a.s) / (igjen / bil.v + a.synk.forsprang)))
            }
            if (a.folger) maal = Math.min(maal, a.bane.maksFart(a.s))
            let aks = maal > a.v ? a.aks * (1 - a.v / Math.max(maal, .1) * .6) : Math.max(-Math.min(3, maksBrems * fore.grep), (maal - a.v) * 1.5)
            if (a.venter?.()) { a.v = 0; aks = 0; maal = 0 }
            if (a.folger && maal > 0) {
                let fri = Infinity, foranV = 0, hinder: Aktor | 'spiller' | undefined, viker = false
                const sjekk = (x: number, y: number, h: number, v: number, lengde: number, bredde: number, hvem: Aktor | 'spiller') => {
                    if (Math.abs(x - a.x) + Math.abs(y - a.y) > 60) return
                    const n = a.bane.naermest(x, y, a.s, 60)
                    // Den som følger etter deg, holder luka åpen også når du er ute i det andre feltet.
                    if (n.s <= a.s + .3 || Math.abs(n.avvik) > (a.bredde + bredde) / 2 + (a.bak && hvem === 'spiller' ? 2.6 : .15)) return
                    const luke = n.s - a.s - (a.lengde + lengde) / 2
                    if (luke < fri) { fri = luke; foranV = Math.max(0, v * Math.cos(h - a.h)); hinder = hvem }
                }
                sjekk(bil.x, bil.y, bil.h, bil.v, forfra * 2, 1.8, 'spiller')
                for (const b of aktorer) if (b !== a && !b.slutt && b.lengde > 1) sjekk(b.x, b.y, b.h, b.v, b.lengde, b.bredde, b)
                for (const p of a.porter ?? []) {
                    const luke = p.s - a.s - a.lengde / 2
                    // Har bilen kommet for nær til å stanse mykt, kjører den videre.
                    if (luke > -.3 && luke < fri && p.stengt() && luke > a.v * a.v / 9 - 1) { fri = luke; foranV = 0; hinder = undefined; viker = !!p.slipper }
                }
                // Den som står og venter på spilleren, har sluppet spilleren fram. Det samme har de som står bak i køen.
                const slipperFram = viker && !hinder || hinder === 'spiller' ? bil.v < .3 || a.sperret > 1.5 : hinder !== undefined && hinder.sperret > 1.5
                a.sperret = a.v < .2 && slipperFram ? a.sperret + dt : 0
                if (fri < Infinity) {
                    const onsket = 1.8 + a.v * (a.bak ?? 1.15) + a.v * (a.v - foranV) / 5.5
                    aks = Math.min(aks, a.aks * (1 - (a.v / Math.max(maal, .1)) ** 4 - (Math.max(0, onsket) / Math.max(.3, fri)) ** 2))
                }
            }
            aks = Math.max(-8, aks)
            if (a.folger) a.v = Math.max(0, a.v + aks * dt)
            if (a.bak) holdBak(a)
            a.bremser = aks < -.7 || (a.v < .1 && a.folger && a.type !== 'syklist')
            if (a.type === 'ball' && a.s > 9) a.v = Math.max(0, a.v - 1.1 * dt)
            // Gående stopper hvis bilen allerede står i veien.
            const sperret = !a.folger && a.v > 0 && a.type !== 'ball' && (() => {
                const f = Math.cos(a.h) * (bil.x - a.x) + Math.sin(a.h) * (bil.y - a.y), side = Math.abs(-Math.sin(a.h) * (bil.x - a.x) + Math.cos(a.h) * (bil.y - a.y))
                return f > 0 && f < 2.1 && side < forfra + .5 && bil.v < 1.5
            })()
            if (!sperret) a.s += a.v * dt
            if (a.s >= a.bane.lengde - .1) {
                if (a.folger) a.slutt = true
                else a.v = 0
            }
            Object.assign(a, a.bane.ved(a.s)); if (a.rygger) a.h += Math.PI
        }
    }

    // Bilen bak deg kjører aldri på deg, uansett hvor brått du bremser.
    function holdBak(a: Aktor) {
        const n = a.bane.naermest(bil.x, bil.y, a.s, 20), luke = n.s - a.s - a.lengde / 2 - forfra
        if (n.s > a.s && Math.abs(n.avvik) < 2.2 && luke < 1.2) a.v = Math.min(a.v, luke < .7 ? 0 : bil.v)
    }

    // Tid til aktøren er ved konfliktpunktet. null = har passert.
    function tidTil(a: Aktor, punkt: Punkt): number | null {
        // Den som står fast bak spilleren, har stanset og sluppet spilleren fram.
        if (a.slutt || a.sperret > 1.5) return null
        const igjen = a.bane.naermest(...punkt).s - a.s
        if (igjen < -a.lengde / 2 - .6) return null
        const d = Math.max(0, igjen - a.lengde / 2)
        return a.v < 2 ? Math.sqrt(2 * d / a.aks) + .3 : d / a.v
    }
    const opptatt = (v: Vikested, margin: number) => v.aktiv && v.aktorer.some(a => { const k = tidTil(a, v.punkt); return k !== null && k < margin })

    function vurderVikesteder() {
        for (const v of vikesteder) {
            if (v.avgjort || front() < v.linje) continue
            v.avgjort = true
            if (!v.aktorer.length) { if (v.tomt?.blikk.every(b => nyligSett(b)) && !v.stille?.()) ros(v.tomt.bra); continue }
            const naermest = Math.min(...v.aktorer.map(a => tidTil(a, v.punkt) ?? 99))
            if (naermest < v.trygt) noter({ id: 'vike-' + v.id, tema: 'vikeplikt', alvor: naermest < v.farlig ? 'kritisk' : 'alvorlig', tittel: v.tittel, forklaring: v.forklaring, lenke: v.lenke })
            else if (!v.stille?.()) ros(v.bra)
        }
    }

    // ---------- Tegn og observasjon ved hver manøver ----------
    function vurderManovrer() {
        for (const m of opplegg.manovrer) {
            en('m-' + m.id, bil.s >= m.s, () => {
                if (bil.blink !== m.blink) {
                    noter({ id: 'blink-' + m.id, tema: 'tegn', alvor: m.mild ? 'merknad' : 'alvorlig', tittel: bil.blink ? `Du blinket til feil side ${m.hva}` : `Du glemte blinklyset ${m.hva}`, forklaring: 'Gi tegn i god tid, så andre rekker å forstå hva du skal gjøre.', lenke: '/laeringsressurser/oppkjoring/' })
                } else if (t - blinkSiden < 1.3) {
                    noter({ id: 'blink-' + m.id, tema: 'tegn', alvor: 'merknad', tittel: `Du blinket sent ${m.hva}`, forklaring: 'Blinklyset skal varsle andre før du begynner å svinge, ikke mens du svinger.' })
                }
                if (m.blikk && !nyligSett(m.blikk)) noter({ id: 'blikk-' + m.id, tema: 'observasjon', alvor: 'merknad', tittel: `Du så deg ikke godt nok rundt ${m.hva}`, forklaring: m.blikkTekst })
            })
            // Blinklyset slår seg av når rattet rettes opp.
            en('av-' + m.id, bil.s >= m.slutt, () => { if (bil.blink === m.blink) bil.blink = null })
        }
    }

    // ---------- Fart ----------
    let overSiden = -1, tettSiden = -1, foreSiden = -1, svingSiden = -1, svingMaks = 0, startStille = 0, sistGrense = grenseVed(startS), grenseBytte = 0
    function vurderFart(dt: number) {
        const grense = grenseVed(bil.s), fart = bil.v * kmt
        if (grense !== sistGrense) { if (grense < sistGrense) grenseBytte = t; sistGrense = grense }
        const over = fart - grense
        if (over > 4 && t - grenseBytte > 1.5) {
            if (overSiden < 0) overSiden = t
            if (over > 30) noter({ id: 'fart-kritisk', tema: 'fart', alvor: 'kritisk', tittel: `Du kjørte ${Math.round(fart)} der grensen er ${grense}`, forklaring: 'Så høy fart gir andre for liten tid til å reagere, og stopplengden øker kraftig.', lenke: '/laeringsressurser/bremselengde/' })
            else if (over > 11 && t - overSiden > 1) noter({ id: 'fart-hoy', tema: 'fart', alvor: 'alvorlig', tittel: `Du kjørte ${Math.round(fart)} der grensen er ${grense}`, forklaring: 'Dobles farten, blir bremselengden omtrent fire ganger så lang. Følg med på skiltene og se på speedometeret.', lenke: '/laeringsressurser/bremselengde/' }, 25)
            else if (t - overSiden > 2) noter({ id: 'fart', tema: 'fart', alvor: 'merknad', tittel: `Du lå litt over fartsgrensen på ${grense}`, forklaring: 'Se på speedometeret når fartsgrensen endrer seg, og slipp gassen tidlig.' }, 25)
        } else overSiden = -1

        // Farten skal passe til føret. Grensen gjelder når forholdene er gode.
        if (fore.trygg < .9 && grense >= 50 && over <= 4 && fart > grense * (fore.trygg + .1)) {
            if (foreSiden < 0) foreSiden = t
            if (t - foreSiden > 3) noter({ id: 'fart-fore', tema: 'fart', alvor: 'merknad', tittel: `Du kjørte for fort etter føret (${Math.round(fart)} km/t)`, forklaring: 'Fartsgrensen er den høyeste lovlige farten når forholdene er gode. På snø må du kjøre saktere, for bremselengden er mye lengre.', lenke: '/laeringsressurser/glatt-fore/' }, 40)
        } else foreSiden = -1
        const sidekraft = bil.v * bil.v * Math.abs(rute.krumning(bil.s))
        // Litt for fort rekker du å rette opp selv. Rundt 20 % over er en merknad, og halvannen gang farten er alvorlig.
        const overGrep = sidekraft / (maksBrems * fore.grep)
        if (glatt && overGrep > 1.45) {
            if (svingSiden < 0) { svingSiden = t; svingMaks = 0 }
            svingMaks = Math.max(svingMaks, overGrep)
            if (t - svingSiden > .5) noter({ id: 'fart-sving', tema: 'fart', alvor: svingMaks > 2.2 ? 'alvorlig' : 'merknad', tittel: 'Du hadde for høy fart i svingen', forklaring: 'På glatt vei mister dekkene lettere grepet, og bilen glir utover i svingen. Brems ferdig før du svinger, og kjør rolig gjennom.', lenke: '/laeringsressurser/glatt-fore/' }, 25)
        } else svingSiden = -1

        // Avstand til bilen foran
        const foran = aktorer.filter(a => !a.slutt && a.folger && a.v > 2).map(a => ({ a, n: rute.naermest(a.x, a.y, bil.s + 15, 25) })).filter(({ a, n }) => Math.abs(n.avvik) < 1 && bil.avvik > -1.5 && n.s > bil.s && Math.cos(a.h - bil.h) > .8)
        const luke = Math.min(...foran.map(({ a, n }) => n.s - bil.s - forfra - a.lengde / 2))
        if (bil.v > 6 && luke < bil.v * .9 * fore.avstand) {
            if (tettSiden < 0) tettSiden = t
            if (t - tettSiden > 2) noter({ id: 'avstand', tema: 'hensyn', alvor: 'alvorlig', tittel: 'Du lå for tett på bilen foran', forklaring: `${avstandsrad(fore)} Da rekker du å stoppe hvis bilen foran bråbremser.` }, 40)
        } else tettSiden = -1

        // Står stille uten grunn
        if (bil.v < .3 && bil.s > opplegg.iFelt && !maaVente() && bil.s < opplegg.stans.fra) {
            startStille += dt
            if (startStille > 9) noter({ id: 'stille', tema: 'hensyn', alvor: 'merknad', tittel: 'Du ble stående selv om det var klart', forklaring: 'Følg med på luken, og kjør når det er trygt. Unødig venting gjør det vanskeligere for andre å forstå hva du skal.' }, 45)
        } else startStille = 0
    }

    function avslutt() { ferdig = true; bil.v = 0; ko.push({ type: 'ferdig' }) }

    // ---------- Sammenstøt ----------
    function sammenstot() {
        if (bil.v < .6) return
        for (const a of aktorer) {
            if (a.slutt || a.type === 'ball' || Math.abs(a.x - bil.x) + Math.abs(a.y - bil.y) > 16) continue
            const r = a.bredde / 2, n = Math.max(1, Math.ceil(a.lengde / a.bredde / 1.2))
            for (let i = 0; i < n; i++) {
                const d = n === 1 ? 0 : (i / (n - 1) - .5) * (a.lengde - a.bredde), ax = a.x + Math.cos(a.h) * d, ay = a.y + Math.sin(a.h) * d
                const dx = ax - bil.x, dy = ay - bil.y
                const langs = Math.abs(dx * Math.cos(bil.h) + dy * Math.sin(bil.h)) - forfra, tvers = Math.abs(dx * Math.sin(bil.h) - dy * Math.cos(bil.h)) - halvBredde
                if (Math.hypot(Math.max(0, langs), Math.max(0, tvers)) > r) continue
                if (a.bak && dx * Math.cos(bil.h) + dy * Math.sin(bil.h) < 0) continue
                // Ros som viste seg å være feil, trekkes tilbake.
                const omtalt = { barn: 'barn', syklist: 'syklisten', elg: 'elgen', voksen: 'fotgjenger', hatch: a.rygger ? 'rygget' : undefined }[a.type as string]
                if (omtalt) for (let i = bra.length - 1; i >= 0; i--) if (bra[i].includes(omtalt)) bra.splice(i, 1)
                const hvem = { hatch: 'en bil', vogn: 'en bil', elbil: 'en bil', buss: 'bussen', syklist: 'syklisten', voksen: 'fotgjengeren', barn: 'barnet', elg: 'elgen', ball: '', ambulanse: 'ambulansen', varebil: 'den parkerte bilen', tog: 'toget', traktor: 'traktoren', sau: 'sauene' }[a.type]
                noter({ id: 'sammenstot-' + a.id, tema: a.type === 'elg' || a.type === 'barn' ? 'hensyn' : 'vikeplikt', alvor: 'kritisk', tittel: `Du holdt på å kjøre på ${hvem}`, forklaring: 'Sensor bremset for å unngå sammenstøt. Hold farten så lav at du kan stoppe på den veien du ser er fri.', lenke: vikeLenke })
                if (a.folger) a.slutt = true
                else a.s = a.bane.lengde
                return
            }
        }
    }

    // ---------- Bilen ----------
    const pedal = { gass: 0, brems: 0 }
    let utenforSiden = -1
    function kjor(k: Kontroll, dt: number) {
        pedal.gass += (k.gass - pedal.gass) * Math.min(1, dt * 6)
        // Lite grep er fort brukt opp, så på glatt vei tar bremsen nesten med en gang.
        pedal.brems += (k.brems - pedal.brems) * Math.min(1, dt * (k.brems > pedal.brems ? 5 / fore.grep : 12))
        // På snø spinner hjulene hvis du gir mer gass enn grepet tåler.
        const drag = Math.min(3.3, maksBrems * fore.grep * 1.4) * pedal.gass * (1 - bil.v / 48) * (bil.v > 14 ? 14 / bil.v * .6 + .4 : 1)
        const motstand = bil.v > .05 ? .22 + .0011 * bil.v * bil.v + (pedal.gass < .05 ? .45 * fore.grep : 0) : 0
        // Bakkene: tyngden trekker bilen nedover. Når den står stille uten gass, holder den seg selv.
        const [gx, gy] = helning(bil.x, bil.y, terreng), tyngde = bil.v < .3 && pedal.gass < .05 ? 0 : 9.81 * (gx * Math.cos(bil.h) + gy * Math.sin(bil.h))
        const gammel = bil.v
        bil.v = Math.max(0, bil.v + (drag - motstand - tyngde - pedal.brems * maksBrems * fore.grep) * dt)
        bil.aks += ((bil.v - gammel) / dt - bil.aks) * Math.min(1, dt * 8)
        bil.bremser = k.brems > .05
        if (valg.styrehjelp) {
            const onsket = bil.blink === 'h' && (opplegg.tilSiden?.() || sisteInstruks() && bil.v < 11 && bil.s > opplegg.stans.fra) ? .68 : bil.blink === 'v' && opplegg.kanForbi?.() || bil.avvik < -1.6 && bil.blink !== 'h' && opplegg.kanForbi?.() ? -3.4 : 0
            // Feltskifte går raskere enn å legge seg mot kanten.
            const sideveis = (bil.avvik < -.1 || onsket < 0 ? 1.5 : .55) * dt
            bil.avvik += Math.max(-sideveis, Math.min(sideveis, (onsket - bil.avvik) * (onsket < 0 || bil.avvik < -.1 ? .08 : 1))) * Math.min(1, bil.v / 3)
            const kr = rute.krumning(bil.s + 1.2)
            // For fort inn i svingen på glatt vei: bilen glir mot yttersiden.
            const glir = glatt ? bil.v * bil.v * Math.abs(kr) / (maksBrems * fore.grep) - 1 : 0
            if (glir > 0) bil.avvik = Math.max(-1, Math.min(1, bil.avvik + Math.sign(kr) * Math.min(1.6, .6 + glir) * dt))
            bil.s += bil.v * dt
            const p = rute.ved(bil.s, bil.avvik); Object.assign(bil, p)
            bil.ratt += (Math.max(-1, Math.min(1, -kr * 7)) - bil.ratt) * Math.min(1, dt * 7)
        } else {
            // Mindre rattutslag i høy fart, og rattet går mot midten når det slippes.
            const maks = .52 / (1 + (bil.v / 9) ** 2)
            bil.ratt += Math.max(-dt * 2.4, Math.min(dt * 2.4, k.ratt - bil.ratt))
            const vinkel = -bil.ratt * maks
            // Når grepet er brukt opp, svinger ikke bilen mer selv om du dreier rattet lenger.
            const maksDreining = glatt ? maksBrems * fore.grep / Math.max(1, bil.v) : Infinity
            bil.h += Math.max(-maksDreining, Math.min(maksDreining, bil.v * Math.tan(vinkel) / 2.6)) * dt
            bil.x += Math.cos(bil.h) * bil.v * dt; bil.y += Math.sin(bil.h) * bil.v * dt
            const n = rute.naermest(bil.x, bil.y, bil.s); bil.s = n.s; bil.avvik = n.avvik
            plassering()
        }
        bil.dump = Math.max(0, bil.dump - dt * 1.6)
    }
    function plassering() {
        const iSving = Math.abs(rute.krumning(bil.s)) > .03 || Math.abs(rute.krumning(bil.s + 6)) > .03 || bil.s < opplegg.iFelt + 4
        if (Math.abs(bil.avvik) > (iSving ? 6 : 4.8)) {
            noter({ id: 'utenfor', tema: 'plassering', alvor: 'alvorlig', tittel: 'Du kom bort fra ruta', forklaring: 'Vi satte bilen tilbake i kjørefeltet. Senk farten før svingen, og se dit du skal.' }, 5)
            tilbake(Math.max(startS, bil.s - 3)); return
        }
        const ute = !iSving && !(bil.avvik < 0 && opplegg.kanForbi?.()) && (bil.avvik < -1.15 || bil.avvik > 1.5) && !((sisteInstruks() || opplegg.tilSiden?.()) && bil.avvik > 0)
        if (!ute) { utenforSiden = -1; return }
        if (utenforSiden < 0) utenforSiden = t
        if (t - utenforSiden > 1) noter(bil.avvik < 0
            ? { id: 'midten', tema: 'plassering', alvor: 'alvorlig', tittel: 'Du kjørte over i motgående felt', forklaring: 'Hold bilen midt i ditt eget kjørefelt. Se langt fram, så styrer du roligere.' }
            : { id: 'kanten', tema: 'plassering', alvor: 'merknad', tittel: 'Du lå for nær kanten', forklaring: 'Hold bilen midt i ditt eget kjørefelt, med god avstand til kantstein og gående.' }, 20)
    }
    function tilbake(s: number) {
        const p = rute.ved(s)
        Object.assign(bil, p, { s, v: 0, avvik: 0, ratt: 0, aks: 0 }); pedal.gass = pedal.brems = 0
        // Gi plass hvis bilen bak står der du blir satt tilbake.
        for (const a of aktorer) if (a.bak && !a.slutt) {
            const n = a.bane.naermest(bil.x, bil.y, a.s, 20)
            if (Math.abs(n.avvik) < 3 && Math.abs(n.s - a.s) < 7) { a.s = Math.max(0, n.s - 8); a.v = 0; Object.assign(a, a.bane.ved(a.s)) }
        }
    }

    // ---------- Hvor en trygg fører må vente akkurat nå ----------
    // Brukes av vurderingen «står uten grunn» og av den automatiske prøvekjøreren i testene.
    function stoppesteder(): number[] {
        const ut: number[] = []
        for (const v of vikesteder) if (!v.avgjort && opptatt(v, v.trygt + 1.6)) ut.push(v.linje)
        return [...ut, ...opplegg.stoppesteder()]
    }
    const maaVente = () => stoppesteder().some(s => s > front() - 1 && s < front() + 12)

    // Et tips som ikke hører til et fast sted. Det venter når et annet tips nettopp er vist eller snart kommer.
    const tipsNaa = (tekst: string) => {
        if (tips.some(x => bil.s > x.s - bil.v * 3 - 10 && bil.s < x.s + 60 && (x.nar?.(utfall) ?? true))) return false
        ko.push({ type: 'tips', tekst }); return true
    }
    const sisteInstruks = () => utlost.has('i' + (instrukser.length - 1))
    const motor: Motor = {
        fore, utfall, utenSpeil: !!valg.utenSpeil, rute, bil, aktorer, lys, front, en, noter, ros, sett, linje, bil_, nyttVikested, motes, etter, nyligSett, utlost, rapportert, sisteInstruks, avslutt, grenseVed, tipsNaa,
        pa: (x: number, y: number) => rute.naermest(x, y).s, get t() { return t }, get ferdig() { return ferdig }, sisteBlikk: (b: Blikk) => sisteBlikk[b],
    }
    const opplegg: Opplegg = tur.lag(motor)

    return {
        tur, fore, utfall, opplegg, grenseVed, bil, aktorer, lys, observasjoner, bra, vikesteder, valg, pedal, stoppesteder, front,
        get t() { return t }, get ferdig() { return ferdig }, get inngrep() { return inngrep }, get bom() { return opplegg.bom?.() },
        blink(side: Side) {
            bil.blink = bil.blink === side ? null : side
            blinkSiden = t
        },
        se(b: Blikk) { sisteBlikk = { ...sisteBlikk, [b]: { t, s: bil.s } } },
        // Etter et inngrep settes bilen trygt tilbake, så resten av prøven kan øves på.
        fortsett() {
            if (!inngrep) return
            const v = vikesteder.find(x => 'vike-' + x.id === inngrep!.id)
            const s = v ? v.linje - forfra - .6 : opplegg.fortsettVed?.(inngrep) ?? (inngrep.id.startsWith('sammenstot') || inngrep.id === 'gangfelt' ? bil.s - 3 : bil.s)
            tilbake(Math.max(startS, s))
            inngrep = null
        },
        steg(k: Kontroll, dt: number): Melding[] {
            if (!ferdig && !inngrep) {
                t += dt
                instrukser.forEach((x, i) => en('i' + i, bil.s >= x.s, () => ko.push({ type: 'instruks', tekst: x.tekst, kort: x.kort, pil: x.pil })))
                if (fore.tips) en('fore', t > 1, () => ko.push({ type: 'tips', tekst: fore.tips! }))
                tips.forEach((x, i) => en('t' + i, bil.s >= x.s && (x.nar?.(utfall) ?? true), () => ko.push({ type: 'tips', tekst: x.tekst })))
                opplegg.manus(); opplegg.styrLys?.(dt); kjor(k, dt); flyttAktorer(dt)
                vurderVikesteder()
                if (!inngrep) sammenstot()
                if (!inngrep) { vurderManovrer(); vurderFart(dt); opplegg.vurder() }
            }
            return ko.splice(0)
        },
    }
}

// Verktøyene en tur bygger situasjonene sine med
export type Motor = {
    fore: Fore
    utfall: Utfall                               // hva som skjer på hvert sted denne gangen
    rute: Bane, bil: Bil, aktorer: Aktor[], lys: { ov: Lystilstand, ns: Lystilstand }, front: () => number
    en: (navn: string, naar: boolean, gjor: () => void) => void
    noter: (o: Omit<Observasjon, 's' | 't'>, pause?: number) => void, ros: (tekst: string) => void
    sett: (type: AktorType, bane: Bane, s: number, maal: number, mer?: Partial<Aktor>) => Aktor
    linje: (...p: [number, number, number?][]) => Bane, bil_: (i: number) => AktorType
    nyttVikested: (v: Omit<Vikested, 'aktiv' | 'avgjort' | 'aktorer'>) => Vikested
    motes: (v: Vikested, bane: Bane, type: AktorType, avstand: number, fart: number, forsprang: number, mer?: Partial<Aktor>) => Aktor
    etter: (v: Vikested, foran: Aktor, avstand: number, mer?: Partial<Aktor>) => Aktor
    utenSpeil: boolean, nyligSett: (b: Blikk, sek?: number, meter?: number) => boolean, sisteBlikk: (b: Blikk) => { t: number, s: number }
    utlost: Set<string>, rapportert: Map<string, number>, sisteInstruks: () => boolean, avslutt: () => void, pa: (x: number, y: number) => number
    grenseVed: (s: number) => number, tipsNaa: (tekst: string) => boolean
    readonly t: number, readonly ferdig: boolean
}

// Simulatorens egen regel for å bestå. Den ekte prøven bygger på sensors helhetsvurdering.
export const vekt: Record<Alvor, number> = { merknad: 1, alvorlig: 3, kritisk: 99 }
export const bestattGrense = 8
export function resultat(o: Observasjon[]) {
    const poeng = o.reduce((sum, x) => sum + vekt[x.alvor], 0)
    return { poeng, bestatt: poeng <= bestattGrense, kritiske: o.filter(x => x.alvor === 'kritisk').length }
}
