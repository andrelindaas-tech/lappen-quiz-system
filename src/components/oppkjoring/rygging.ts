import { avrundet, Bane, type Punkt } from './bane'
import type { Ekstra, Rektangel } from './landskap'
import { mal, radius } from './bilmaal'
import { lagVeileder } from './veileder'
import type { Aktor, Bil, Blikk, Kontroll, Lystilstand, Observasjon } from './simulering'

// Ryggeøvelsene: bilen styres helt fritt, forover og bakover, og skal settes på plass.
export type OvelseId = 'hoyre' | 'venstre' | 'luke'
export type Gir = 'D' | 'R'
// styr: bilen styrer selv. tips: du styrer, og et merke viser hvor rattet bør stå. ingen: helt alene.
export type Hjelp = 'styr' | 'tips' | 'ingen'
export type Boks = { x: number, y: number, h: number, l: number, b: number }
type Parkert = Boks & { modell: 'hatch' | 'vogn' | 'elbil', farge: number }
export type Ovelse = {
    id: OvelseId, navn: string, tekst: string, start: { x: number, y: number, h: number }
    maal: Boks                                    // plassen, med retningen bilen skal stå i
    stans: Boks                                   // et godt sted å begynne å rygge fra
    parkerte: Parkert[]
    kanter: Rektangel[]                           // fortau og kantstein
    gang: Bane                                    // noen som kommer mens du rygger
    ekstra: Ekstra
}

const bakaksel = mal.akselavstand / 2, N = Math.PI / 2

const farger = [0xc8ccd0, 0x1f2c3a, 0x8f1d1d, 0xe9e7e0, 0x33566f, 0x5f6b62]
const gangY = 600, midtX = -189.75, bredde = 2.5, dybde = 5, halvGang = 3.25

// Parkeringsplassen ved skolen: to rader med plasser og en kjøregang mellom.
function parkeringsplass(id: 'hoyre' | 'venstre'): Ovelse {
    const side = id === 'hoyre' ? -1 : 1, plassY = gangY + side * (halvGang + dybde / 2), h = -side * N
    const parkerte: Parkert[] = [], striper: Rektangel[] = []
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
        const x = midtX + (i - 6) * bredde, y = gangY + s * (halvGang + dybde / 2), maalplass = s === side && i === 6
        if (!maalplass && (s === side ? i > 3 && i < 9 || i % 3 === 0 : i % 4 !== 1)) parkerte.push({ x: x + (i % 2 ? .06 : -.05), y, h: (i + (s > 0 ? 1 : 0)) % 3 ? -s * N : s * N, ...([[4.9, 1.85, 'vogn'], [4.1, 1.85, 'hatch'], [4.75, 1.92, 'elbil']] as const).map(([l, b, modell]) => ({ l, b, modell }))[i % 3], farge: farger[(i * 5 + (s > 0 ? 2 : 0)) % 6] })
    }
    const x0 = midtX - 6.5 * bredde, x1 = midtX + 5.5 * bredde, innerst = halvGang + dybde
    for (const s of [-1, 1]) for (let i = 0; i <= 12; i++) { const x = x0 + i * bredde; striper.push({ x0: x - .05, x1: x + .05, y0: gangY + s * halvGang, y1: gangY + s * innerst }) }
    const kanter = [-1, 1].map(s => ({ x0: x0 - 6, x1: x1 + 9, y0: gangY + (s < 0 ? -innerst - 2.2 : innerst), y1: gangY + (s < 0 ? -innerst : innerst + 2.2) }))
    const hekker = [-1, 1].flatMap(s => Array.from({ length: 11 }, (_, i) => ({ modell: 'hekk', x: x0 - 3 + i * 3.6, y: gangY + s * (innerst + 3.2), farge: 0x5d8a3c }))).filter(q => Math.abs(q.x - midtX) > 2.2)
    const y = gangY - side * .3
    return {
        id, navn: id === 'hoyre' ? 'Rygg inn til høyre' : 'Rygg inn til venstre',
        tekst: id === 'hoyre' ? 'Parkeringsplass mellom to biler. Plassen er på din høyre side.' : 'Samme oppgave speilvendt. Plassen er på førersiden, så den er lettere å se.',
        start: { x: midtX - 10, y, h: 0 }, maal: { x: midtX, y: plassY, h, l: dybde, b: bredde }, stans: { x: midtX + radius + bakaksel, y, h: 0, l: mal.lengde, b: mal.bredde },
        parkerte, kanter,
        gang: new Bane(avrundet([[midtX, gangY + side * 13], [midtX, gangY + side * 2.1, 1], [midtX - 26, gangY + side * 1.9]])),
        ekstra: {
            skilt: [], ting: [...parkerte.map(p => ({ modell: p.modell, x: p.x, y: p.y, h: p.h, farge: p.farge })), ...hekker, { modell: 'lykt', x: midtX - 11, y: gangY + 9.6, h: -N }, { modell: 'lykt', x: midtX + 9, y: gangY - 9.6, h: N }],
            flater: [{ x0: x0 - 6, x1: x1 + 9, y0: gangY - innerst, y1: gangY + innerst }], striper, fortau: kanter, rydd: [[midtX - 9, gangY, 17], [midtX + 8, gangY, 17]],
        },
    }
}

// Lomma langs Fjordveien: en luke mellom parkerte biler.
function luke(): Ovelse {
    const x = 404.6, bak = 66, foran = 73.4, parkerte: Parkert[] = [
        { x, y: bak - 2.05, h: N, l: 4.1, b: 1.85, modell: 'hatch', farge: farger[4] }, { x, y: foran + 2.05, h: N, l: 4.1, b: 1.85, modell: 'hatch', farge: farger[2] },
        { x: x + .05, y: foran + 7.5, h: N, l: 4.75, b: 1.92, modell: 'elbil', farge: farger[0] }, { x: x - .05, y: bak - 7.6, h: N, l: 4.9, b: 1.85, modell: 'vogn', farge: farger[1] },
    ]
    return {
        id: 'luke', navn: 'Lukeparkering', tekst: 'Rygg inn mellom to biler langs fortauet. Følg med på trafikken bakfra.',
        start: { x: 401.7, y: 61, h: N }, maal: { x: 404.45, y: (bak + foran) / 2, h: N, l: foran - bak, b: 2.4 }, stans: { x: 402, y: foran + 2.05, h: N, l: mal.lengde, b: mal.bredde },
        parkerte, kanter: [{ x0: 405.65, x1: 407.85, y0: 54, y1: 90 }, { x0: 403.25, x1: 405.45, y0: 40, y1: 53.9 }, { x0: 403.25, x1: 405.45, y0: 90.1, y1: 110 }, { x0: 394.55, x1: 396.75, y0: 40, y1: 110 }],
        gang: new Bane(avrundet([[401.65, 5], [401.65, 52, 14], [398.5, 64, 14], [398.5, 80, 14], [401.65, 92, 14], [401.65, 150]])),
        ekstra: { skilt: [], ting: parkerte.map(p => ({ modell: p.modell, x: p.x, y: p.y, h: p.h, farge: p.farge })) },
    }
}
export const ovelser: Record<OvelseId, Ovelse> = { hoyre: parkeringsplass('hoyre'), venstre: parkeringsplass('venstre'), luke: luke() }
export const ovelserekke: OvelseId[] = ['hoyre', 'venstre', 'luke']

// ---------- Geometri ----------
export const hjorner = (q: Boks, luft = 0): Punkt[] => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => {
    const u = a * (q.l / 2 + luft), w = b * (q.b / 2 + luft)
    return [q.x + Math.cos(q.h) * u - Math.sin(q.h) * w, q.y + Math.sin(q.h) * u + Math.cos(q.h) * w]
})
// Avstand fra et punkt til en boks (0 inne i boksen).
export const tilBoks = (q: Boks, [x, y]: Punkt) => {
    const dx = x - q.x, dy = y - q.y, u = Math.abs(dx * Math.cos(q.h) + dy * Math.sin(q.h)) - q.l / 2, w = Math.abs(dy * Math.cos(q.h) - dx * Math.sin(q.h)) - q.b / 2
    return Math.hypot(Math.max(0, u), Math.max(0, w))
}
export function overlapper(a: Boks, b: Boks) {
    const A = hjorner(a), B = hjorner(b)
    return ![a.h, a.h + N, b.h, b.h + N].some(v => {
        const p = (q: Punkt[]) => q.map(([x, y]) => x * Math.cos(v) + y * Math.sin(v)), pa = p(A), pb = p(B)
        return Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)
    })
}
// Minste avstand mellom to biler som ikke overlapper.
export const mellom = (a: Boks, b: Boks) => overlapper(a, b) ? 0 : Math.min(...hjorner(a).map(p => tilBoks(b, p)), ...hjorner(b).map(p => tilBoks(a, p)))
const vinkel = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const grader = (r: number) => r * 180 / Math.PI

// Om et av hjulene står på fortau eller kantstein.
export const paaKanten = (o: Ovelse, q: { x: number, y: number, h: number }) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => {
    const x = q.x + Math.cos(q.h) * a * bakaksel - Math.sin(q.h) * b * .8, y = q.y + Math.sin(q.h) * a * bakaksel + Math.cos(q.h) * b * .8
    return o.kanter.some(k => x > k.x0 && x < k.x1 && y > k.y0 && y < k.y1)
})

export type Rygging = ReturnType<typeof lagRygging>
export type Plassering = { inne: boolean, skjev: number, side: [number, number], ende: [number, number], kant: number | null, riktigVei: boolean }
export type Hendelse = { type: 'feil' | 'bra' | 'inngrep', tekst: string }

export function lagRygging(id: OvelseId, valg: { noenKommer?: boolean, hjelp?: Hjelp } = {}) {
    const hjelp = valg.hjelp ?? 'ingen'
    const o = ovelser[id], noenKommer = valg.noenKommer ?? true
    const bil: Bil = { ...o.start, v: 0, s: 0, avvik: 0, ratt: 0, aks: 0, blink: null, bremser: false, dump: 0 }
    const aktorer: Aktor[] = [], observasjoner: Observasjon[] = [], bra: string[] = [], ko: Hendelse[] = []
    const lys = { ov: 'rod' as Lystilstand, ns: 'gronn' as Lystilstand }, sett: Record<Blikk, number> = { v: -99, h: -99, m: -99, b: -99 }
    const spor: { x: number, y: number, h: number, r: boolean }[] = [{ ...o.start, r: false }]
    let t = 0, gir: Gir = 'D', skift = 0, skiftet = 0, ferdig = false, inngrep: Observasjon | null = null, rygget = 0, utenBlikk = 0, sistRygg = -99
    let kommer: Aktor | null = null, stodStille = 0, blokkert = 0, motVei = false, ristet = false, gass = 0, brems = 0
    const veileder = hjelp === 'ingen' ? null : lagVeileder(o)
    let sistSett = -9, trangt = -9
    const boks = (): Boks => ({ x: bil.x, y: bil.y, h: bil.h, l: mal.lengde, b: mal.bredde })

    function noter(q: Omit<Observasjon, 's' | 't'>) {
        if (observasjoner.some(x => x.id === q.id)) return
        const ny = { ...q, s: bil.s, t }
        observasjoner.push(ny)
        if (q.alvor === 'kritisk') { inngrep = ny; bil.v = 0; ko.push({ type: 'inngrep', tekst: q.tittel }) } else ko.push({ type: 'feil', tekst: q.tittel })
    }
    const ros = (tekst: string) => { if (!bra.includes(tekst)) { bra.push(tekst); ko.push({ type: 'bra', tekst }) } }
    const flytt = (x: number, y: number, h: number) => { bil.x = x; bil.y = y; bil.h = h }
    function tilbake(meter: number) {
        // Går tilbake i sporet, så bilen kommer klar av det den traff.
        let igjen = meter
        while (spor.length > 1 && igjen > 0) { const a = spor.pop()!, b = spor[spor.length - 1]; igjen -= Math.hypot(a.x - b.x, a.y - b.y) }
        const p = spor[spor.length - 1]; flytt(p.x, p.y, p.h); bil.v = 0; gass = brems = 0
    }
    // Med hjelp går bilen saktere når rattet ikke er kommet dit det skal, og den stanser selv ved målet.
    function fartsgrense(maks: number) {
        const q = veileder?.plan
        if (!q) return maks
        const styrt = Math.max(.1, 1 - Math.max(0, Math.abs(q.ratt - bil.ratt) - .06) * (o.id === 'luke' ? 2.6 : 1.5)), inn = (n: number) => Math.max(0, n) * 1.1 + .04
        if (gir === 'R') return q.fase === 'fram' || q.fase === 'fast' ? hjelp === 'styr' ? 0 : maks * .5 : q.fase === 'framme' ? q.igjen > .04 ? inn(q.igjen) : 0 : Math.min(maks * styrt, inn(q.igjen) + .1)
        if (q.fase === 'fram') return Math.min(maks * (rygget > .3 ? styrt : 1), inn(q.igjen) + .15)
        return hjelp === 'styr' ? 0 : maks * .5
    }

    function kjor(k: Kontroll, dt: number) {
        gass += (k.gass - gass) * Math.min(1, dt * 7); brems += (k.brems - brems) * Math.min(1, dt * 12)
        const retning = gir === 'R' ? -1 : 1, maks = fartsgrense(gir === 'R' ? 1.05 : 2.4), gammel = bil.v, fart = Math.abs(bil.v)
        let ny = fart + (gass > .05 ? Math.min(1, (maks * Math.min(1, gass) - fart) * 2.4) : -2.2) * dt - brems * 5.5 * dt
        if (brems < .05 && gass > .05) ny = Math.max(ny, fart - 2.2 * dt)
        bil.v = retning * Math.max(0, ny)
        bil.aks += ((bil.v - gammel) / dt * .8 - bil.aks) * Math.min(1, dt * 7); bil.bremser = k.brems > .05
        // Rattet blir stående der du slipper det, slik du holder det når du parkerer.
        if (veileder && hjelp === 'styr') bil.ratt += Math.max(-1.1 * dt, Math.min(1.1 * dt, veileder.plan.ratt - bil.ratt))
        else bil.ratt = Math.max(-1, Math.min(1, k.ratt))
        if (!bil.v) return
        const for_ = { x: bil.x, y: bil.y, h: bil.h }
        const ax = bil.x - Math.cos(bil.h) * bakaksel, ay = bil.y - Math.sin(bil.h) * bakaksel, dh = bil.v * Math.tan(-bil.ratt * mal.maksHjul) / mal.akselavstand * dt, m = bil.h + dh / 2, h = bil.h + dh
        const nx = ax + Math.cos(m) * bil.v * dt, ny_ = ay + Math.sin(m) * bil.v * dt
        flytt(nx + Math.cos(h) * bakaksel, ny_ + Math.sin(h) * bakaksel, h)
        if (veileder) {
            // Med hjelp stanser bilen før den treffer noe. Du kan fortsatt kjøre den andre veien.
            const naa = boks(), var_ = { ...naa, ...for_ }
            if (o.parkerte.some(p => { const n = mellom(naa, p); return n < .07 && n < mellom(var_, p) })) {
                flytt(for_.x, for_.y, for_.h); bil.v = 0; gass = 0
                noter({ id: 'trangt', tema: 'plassering', alvor: 'merknad', tittel: 'Bilen stanset rett før du traff nabobilen', forklaring: `Uten hjelp hadde dette blitt et sammenstøt. Stans tidligere, kjør litt ${gir === 'R' ? 'fram' : 'tilbake'} og rett opp.` })
                if (t - trangt > 3) ko.push({ type: 'feil', tekst: `For trangt. Kjør litt ${gir === 'R' ? 'fram' : 'tilbake'}` })
                trangt = t
                return
            }
        }
        const traff = o.parkerte.find(p => overlapper(boks(), p))
        if (traff) {
            tilbake(.5)
            noter({ id: 'dult', tema: 'plassering', alvor: 'kritisk', tittel: 'Du traff en parkert bil', forklaring: 'Kryp når det er trangt, og stans mens du fortsatt har klaring. Se på hjørnene av bilen, både bak og foran. Fronten svinger ut når du rygger med rattutslag.', lenke: '/laeringsressurser/rygging-og-vending/' })
            return
        }
        if (paaKanten(o, bil)) {
            if (!motVei) noter({ id: 'kant', tema: 'plassering', alvor: 'merknad', tittel: 'Du kjørte på kantsteinen', forklaring: 'Et hjul traff kanten. Stans litt før, og bruk sidespeilet til å se hvor langt det er igjen.' })
            motVei = true; flytt(for_.x, for_.y, for_.h); bil.v = 0
            return
        }
        motVei = false
        bil.s += Math.abs(bil.v) * dt
        const p = spor[spor.length - 1]
        if (Math.hypot(p.x - bil.x, p.y - bil.y) > .1) spor.push({ x: bil.x, y: bil.y, h: bil.h, r: gir === 'R' })
    }

    // ---------- Observasjon ----------
    function vurderBlikk(dt: number) {
        const nylig = (b: Blikk, sek: number) => t - sett[b] < sek
        if (bil.v < -.1) {
            if (rygget < .15 && rygget + Math.abs(bil.v) * dt >= .15) {
                if (!nylig('b', 5)) noter({ id: 'blikk-bak', tema: 'observasjon', alvor: 'alvorlig', tittel: 'Du rygget uten å se bakover først', forklaring: 'Se deg over skulderen og ut av bakruta før bilen beveger seg. Speilene viser ikke alt som er bak bilen.', lenke: '/laeringsressurser/blindsone/' })
                else if (!(nylig('v', 14) && nylig('h', 14))) noter({ id: 'blikk-sider', tema: 'observasjon', alvor: 'merknad', tittel: 'Du så ikke til begge sider før du rygget', forklaring: 'Noen kan være på vei inn bak bilen fra siden. Se til høyre, venstre og bakover før du begynner.', lenke: '/laeringsressurser/rygging-og-vending/' })
                else ros('Du så deg godt rundt før du rygget.')
            }
            rygget += Math.abs(bil.v) * dt; sistRygg = t
            utenBlikk = nylig('b', .3) || nylig('v', .3) || nylig('h', .3) || nylig('m', .3) ? 0 : utenBlikk + dt
            if (utenBlikk > 2.5) noter({ id: 'blikk-underveis', tema: 'observasjon', alvor: 'alvorlig', tittel: 'Du så ikke bakover mens du rygget', forklaring: 'Følg med hele tiden bilen beveger seg bakover. Noen kan komme til etter at du sjekket første gang.', lenke: '/laeringsressurser/rygging-og-vending/' })
        }
    }

    // ---------- Den som kommer ----------
    function flyttKommer(dt: number) {
        const gaaende = o.id !== 'luke'
        if (!kommer && noenKommer && (gaaende ? rygget > .5 : gir === 'R' && Math.abs(bil.y - o.stans.y) < 5)) {
            const s = gaaende ? 0 : 27
            kommer = { id: 1, type: gaaende ? 'voksen' : 'vogn', farge: gaaende ? 0xb8452f : 0x33566f, bane: o.gang, s, v: gaaende ? 1.35 : 8, maal: gaaende ? 1.35 : 8, lengde: gaaende ? .5 : 4.9, bredde: gaaende ? .6 : 1.85, aks: 2, ...o.gang.ved(s), blink: null, bremser: false, folger: !gaaende, sperret: 0, z: .02 }
            aktorer.push(kommer)
        }
        const a = kommer
        if (!a || a.slutt) return
        // Stanser hvis bilen din står i veien. Gående snur og går en annen vei etter en stund.
        const b = boks(), sikt = gaaende ? [.7, 1.2] : [3.2, 5, 7, 9, 11]
        const iVeien = sikt.some(d => { const p = a.bane.ved(a.s + d * (a.rygger ? -1 : 1)); return tilBoks(b, [p.x, p.y]) < (gaaende ? .35 : 1.05) })
        if (gaaende) a.v = iVeien ? 0 : a.maal
        else a.v = Math.max(0, Math.min(a.maal, a.bane.maksFart(a.s), a.v + (iVeien ? -6 : 2) * dt))
        blokkert = iVeien && a.v < .1 ? blokkert + dt : 0
        if (gaaende && blokkert > 3) { a.rygger = !a.rygger; blokkert = 0 }
        a.bremser = !gaaende && iVeien
        a.s += a.v * dt * (a.rygger ? -1 : 1)
        Object.assign(a, a.bane.ved(a.s)); if (a.rygger) a.h += Math.PI
        const luft = gaaende ? tilBoks(b, [a.x, a.y]) - .25 : mellom(b, { x: a.x, y: a.y, h: a.h, l: a.lengde, b: a.bredde })
        const ruller = Math.abs(bil.v) > .25, naer = gaaende ? luft < 7 : Math.abs(a.y - bil.y) < 9
        if (naer && !ruller) stodStille += dt
        if (gaaende) {
            if (ruller && luft < .35) { tilbake(.8); noter({ id: 'gaaende', tema: 'hensyn', alvor: 'kritisk', tittel: 'Du rygget mot en fotgjenger', forklaring: 'Når du rygger, har du vikeplikt for alle andre, også for gående på en parkeringsplass. Stans med en gang du ser noen bak bilen.', lenke: '/laeringsressurser/rygging-og-vending/' }) }
            else if (ruller && bil.v < 0 && luft < 1.1) noter({ id: 'gaaende-naer', tema: 'hensyn', alvor: 'alvorlig', tittel: 'Du kom for nær fotgjengeren', forklaring: 'Du har vikeplikt når du rygger. Stans tidlig, og vent til personen er helt ute av området.', lenke: '/laeringsressurser/rygging-og-vending/' })
        } else {
            if (ruller && luft < .3) { tilbake(.6); noter({ id: 'passering', tema: 'vikeplikt', alvor: 'kritisk', tittel: 'Du svingte ut i bilen som passerte', forklaring: 'Fronten svinger ut i veien når du rygger inn i en luke. Vent til trafikken bakfra har passert.', lenke: '/laeringsressurser/rygging-og-vending/' }) }
            else if (ruller && naer && Math.min(...hjorner(b).map(p => p[0])) < 403.2) noter({ id: 'passering-naer', tema: 'vikeplikt', alvor: 'alvorlig', tittel: 'Du rygget mens en bil passerte', forklaring: 'Når du rygger, har du vikeplikt. Stans når noen kommer bakfra, og vent til bilen er forbi.', lenke: '/laeringsressurser/rygging-og-vending/' })
        }
        if (a.s > a.bane.lengde - .3 || a.rygger && a.s < .3 || !gaaende && a.y > bil.y + 14) {
            if (stodStille > 1 && !observasjoner.some(x => /gaaende|passering/.test(x.id))) ros(gaaende ? 'Du stanset og lot fotgjengeren gå forbi.' : 'Du ventet til bilen bakfra hadde passert.')
            if (gaaende || a.s > a.bane.lengde - .3) a.slutt = true
        }
    }

    // ---------- Plasseringen ----------
    function plassering(): Plassering {
        const m = o.maal, q = hjorner(boks()).map(([x, y]) => { const dx = x - m.x, dy = y - m.y; return [dx * Math.cos(m.h) + dy * Math.sin(m.h), dy * Math.cos(m.h) - dx * Math.sin(m.h)] })
        const u = q.map(p => p[0]), w = q.map(p => p[1])
        // Venstre og høyre side, foran og bak: hvor mye plass det er igjen (minus betyr utenfor).
        const side: [number, number] = [m.b / 2 - Math.max(...w), m.b / 2 + Math.min(...w)], ende: [number, number] = [m.l / 2 - Math.max(...u), m.l / 2 + Math.min(...u)]
        const skjev = vinkel(bil.h - m.h), riktigVei = Math.abs(skjev) < N
        return { inne: Math.min(...side, ...ende) > -.05, skjev: grader(riktigVei ? skjev : vinkel(skjev + Math.PI)), side, ende, kant: o.id === 'luke' ? side[1] : null, riktigVei }
    }
    function avslutt() {
        if (ferdig || Math.abs(bil.v) > .05) return
        const p = plassering(), lenke = undefined
        if (!p.inne) noter({ id: 'utenfor', tema: 'plassering', alvor: 'alvorlig', tittel: o.id === 'luke' ? 'Bilen sto ikke helt inne i luka' : 'Bilen sto ikke innenfor plassen', forklaring: 'Du kan alltid kjøre fram og rette opp. Bruk tiden du trenger.', lenke })
        else {
            if (!p.riktigVei) noter({ id: 'forover', tema: 'plassering', alvor: 'alvorlig', tittel: 'Du kjørte inn med fronten først', forklaring: 'Oppgaven var å rygge inn. Da får du bedre oversikt når du skal kjøre ut igjen.', lenke })
            if (Math.abs(p.skjev) > 5) noter({ id: 'skjev', tema: 'plassering', alvor: 'merknad', tittel: 'Bilen sto skjevt', forklaring: 'Kjør litt fram, rett opp bilen og rygg inn igjen. Sidespeilene viser om bilen er parallell med linjene.', lenke })
            if (o.id === 'luke') { if (p.side[1] > .45) noter({ id: 'langt-fra-kant', tema: 'plassering', alvor: 'merknad', tittel: 'Du sto langt fra fortauet', forklaring: `Det var omtrent ${Math.round(p.side[1] * 100)} cm ut til kantsteinen. Prøv å komme nærmere enn en halv meter.`, lenke }) }
            else if (Math.min(...p.side) < .15) noter({ id: 'sidelengs', tema: 'plassering', alvor: 'merknad', tittel: 'Du sto nær den ene linja', forklaring: 'Plasser bilen midt mellom linjene, så både du og naboen kan åpne døra.', lenke })
            if (o.id === 'luke' && Math.min(...p.ende) < .4) noter({ id: 'tett', tema: 'plassering', alvor: 'merknad', tittel: 'Du sto tett på bilen foran eller bak', forklaring: 'Fordel plassen, så begge kan komme ut.', lenke })
            if (!observasjoner.some(x => x.tema === 'plassering')) ros(o.id === 'luke' ? 'Du sto rett og nær fortauet.' : 'Du sto rett og midt på plassen.')
        }
        if (o.id === 'luke' && !ristet) noter({ id: 'blink', tema: 'tegn', alvor: 'merknad', tittel: 'Du ga ikke tegn før du rygget inn', forklaring: 'Blink til høyre, så trafikken bakfra forstår at du skal parkere.', lenke })
        ferdig = true
    }

    // Rådet for det du skal gjøre akkurat nå, når hjelpen er på.
    function raad(): string {
        const q = veileder?.plan
        if (!q) return ''
        const lukeparkering = o.id === 'luke', styrer = hjelp === 'styr', feil = q.ratt - bil.ratt
        const rattet = Math.abs(q.ratt) < .12 ? 'Rett opp rattet' : `Drei rattet ${Math.abs(q.ratt) > .85 ? 'helt' : 'litt'} til ${q.ratt > 0 ? 'høyre' : 'venstre'}`
        if (kommer && !kommer.slutt && gir === 'R' && q.fase !== 'framme' && (lukeparkering ? kommer.y < bil.y + 7 : tilBoks(boks(), [kommer.x, kommer.y]) < 6)) return lukeparkering ? 'Det kommer en bil bakfra. Vent til den har passert.' : 'Det går noen bak bilen. Stans og vent.'
        if (q.fase === 'framme') return Math.abs(bil.v) > .05 ? 'Stans her.' : 'Bilen står på plass. Trykk Ferdig.'
        if (q.fase === 'fast') return 'Det er trangt her. Kjør litt fram eller tilbake, og rett opp bilen.'
        if (q.fase === 'fram') {
            if (gir === 'R') return rygget < .3 ? 'Du må litt lenger fram først. Sett bilen i D.' : 'Det blir trangt herfra. Stans, sett bilen i D og rett opp.'
            return styrer || Math.abs(feil) < .25 ? rygget < .3 ? 'Kjør sakte fram til det grønne feltet på oversikten.' : 'Kjør sakte fram til det grønne feltet. Så prøver du igjen.' : `${rattet}, og kjør sakte fram til det grønne feltet.`
        }
        if (gir === 'D') return lukeparkering && !ristet ? 'Stans her. Blink til høyre, og sett bilen i revers (R).' : 'Stans her, og sett bilen i revers (R).'
        if (rygget < .3 && !(t - sett.b < 5 && t - sett.v < 14 && t - sett.h < 14)) return 'Se til høyre, til venstre og bakover. Er det fritt?'
        if (styrer) return Math.abs(q.ratt) < .3 ? 'Bilen styrer. Rygg sakte rett bakover, og følg med.' : `Bilen styrer. Rattet går mot ${q.ratt > 0 ? 'høyre' : 'venstre'}. Rygg sakte, og følg med.`
        return Math.abs(feil) > .22 ? `${rattet}, til det grønne merket.` : Math.abs(q.ratt) < .12 ? 'Hold rattet rett, og rygg sakte.' : 'Hold rattet der, og rygg sakte.'
    }

    return {
        ovelse: o, hjelp, plan: veileder?.plan ?? null, bil, aktorer, lys, observasjoner, bra, spor, tur: { rute: new Bane([[o.start.x, o.start.y], [o.stans.x, o.stans.y]], 0) }, boks, plassering, avslutt, raad,
        get t() { return t }, get gir() { return gir }, get skift() { return skift }, get iGir() { return t - skiftet }, get ferdig() { return ferdig }, get inngrep() { return inngrep }, get rygget() { return rygget }, get sistRygg() { return sistRygg }, get kommer() { return kommer },
        se(b: Blikk) { sett[b] = t },
        blink(s: 'v' | 'h') { bil.blink = bil.blink === s ? null : s },
        // Giret kan bare skiftes når bilen står stille.
        velgGir(g: Gir) { if (g === gir || Math.abs(bil.v) > .3) return false; gir = g; bil.v = 0; skift++; skiftet = t; return true },
        fortsett() { inngrep = null },
        steg(k: Kontroll, dt: number): Hendelse[] {
            if (!ferdig && !inngrep) {
                if (veileder && t - sistSett > .09) { sistSett = t; veileder.se(bil, gir) }
                t += dt; if (bil.blink === 'h') ristet = true
                kjor(k, dt); if (!inngrep) { vurderBlikk(dt); flyttKommer(dt) }
            }
            return ko.splice(0)
        },
    }
}

// Bilens bane videre med det rattutslaget den har nå. Brukes i oversikten.
export function videre(bil: { x: number, y: number, h: number, ratt: number }, gir: Gir, meter = 7): { x: number, y: number, h: number }[] {
    const d = gir === 'R' ? -.25 : .25, ut = []; let h = bil.h, x = bil.x - Math.cos(h) * bakaksel, y = bil.y - Math.sin(h) * bakaksel
    for (let s = 0; s <= meter; s += .25) { ut.push({ x: x + Math.cos(h) * bakaksel, y: y + Math.sin(h) * bakaksel, h }); const dh = Math.tan(-bil.ratt * mal.maksHjul) / mal.akselavstand * d; x += Math.cos(h + dh / 2) * d; y += Math.sin(h + dh / 2) * d; h += dh }
    return ut
}

// En rolig og nøyaktig fører. Brukes i testene og under utvikling (?auto).
export function ryggepilot(sim: Rygging): Kontroll {
    const { bil, ovelse: o } = sim, luke = o.id === 'luke', ut = { gass: 0, brems: 1, ratt: bil.ratt }, p = sim.plassering()
    const fram = (bil.x - o.stans.x) * Math.cos(o.start.h) + (bil.y - o.stans.y) * Math.sin(o.start.h), snudd = Math.abs(grader(vinkel(bil.h - o.start.h)))
    const drei = (til: number) => { ut.ratt = bil.ratt + Math.max(-.02, Math.min(.02, til - bil.ratt)); return Math.abs(til - bil.ratt) < .03 }
    if (sim.plan) {
        // Med hjelp følger den bare veilederen, slik du blir bedt om.
        const q = sim.plan, s = sim.t % 3; drei(q.ratt); if (sim.gir === 'R') sim.se(sim.rygget < .1 && s < 2 ? s < 1 ? 'h' : 'v' : 'b')
        if (q.fase === 'framme' && Math.abs(q.igjen) < .1) return ut
        const giret: Gir = q.fase === 'fram' ? 'D' : 'R'
        if (sim.gir !== giret) { if (Math.abs(bil.v) < .02) { if (luke && !bil.blink) sim.blink('h'); sim.velgGir(giret) } return ut }
        const k = sim.kommer
        if (sim.gir === 'R' && (sim.rygget < .1 && (sim.iGir < 3 || s < 2.2) && bil.v > -.02 || k && !k.slutt && (luke ? k.y < bil.y + 8 : tilBoks(sim.boks(), [k.x, k.y]) < 3.2 && Math.abs(k.x - o.maal.x) < 4))) return ut
        return { ...ut, gass: 1, brems: 0 }
    }
    if (sim.gir === 'D') {
        // Sikter mot midten av det gode startstedet, med samme retning som veien.
        const sideveis = -(bil.x - o.stans.x) * Math.sin(o.start.h) + (bil.y - o.stans.y) * Math.cos(o.start.h)
        drei(Math.max(-1, Math.min(1, sideveis * .5 + vinkel(bil.h - o.start.h) * 2.4)))
        if (fram < -.12) return { ...ut, gass: fram < -1.2 ? .7 : .22, brems: 0 }
        if (Math.abs(bil.v) < .02 && drei(0)) { if (luke && bil.blink !== 'h') sim.blink('h'); sim.velgGir('R') }
        return ut
    }
    const f = sim.t % 3; if (sim.gir === 'R') sim.se(sim.rygget < .1 ? f < 1 ? 'h' : f < 2 ? 'v' : 'b' : 'b')
    if (sim.rygget < .1 && (sim.iGir < 3 || f < 2.2 || f > 2.8) && bil.v > -.02) { drei(luke || o.id === 'hoyre' ? 1 : -1); return ut }
    const k = sim.kommer, vent = k && !k.slutt && (luke ? k.y < bil.y + 8 : tilBoks(sim.boks(), [k.x, k.y]) < 3.2 && Math.abs(k.x - o.maal.x) < 4)
    if (vent) return ut
    const kryp = (klar: boolean, g = .5) => klar ? { ...ut, gass: g, brems: 0 } : ut
    if (luke) {
        if (p.riktigVei && Math.abs(p.skjev) < 1.2 && p.side[1] < .6) { drei(0); return ut }
        const motsatt = snudd > 47.4 || bil.ratt < .9 && sim.rygget > 2
        return kryp(drei(motsatt ? -1 : 1))
    }
    const hit = o.id === 'hoyre' ? 1 : -1
    if (snudd > 88.6 || Math.abs(p.skjev) < 1.5 && p.riktigVei) { if (p.ende[1] < .35) return ut; return kryp(drei(0)) }
    return kryp(drei(hit))
}
