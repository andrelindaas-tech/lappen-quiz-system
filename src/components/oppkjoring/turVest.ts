import { avrundet, Bane, type Punkt } from './bane'
import { forfra, kmt, vikeLenke } from './felles'
import { felt, type Sone } from './loype'
import type { Aktor, Instruks, Manover, Motor, Opplegg, Tips, Tur } from './simulering'
import { bakbil, blikksjekk, friVei, planovergang, samle, speilsjekk, sperrer, stans, type Situasjon } from './situasjoner'
import type { Steder } from './variant'
import { jernbane, krapp, lauvbane, plass, smalbane, tunnel, vestomraadet } from './vest'

// Ut av byen over jernbanen, opp den smale veien og tilbake på landeveien, gjennom et gatetun.
const midt = .6                                  // så langt til høyre for midten du kjører på den smale veien
const L = smalbane.lengde
const langs = (b: Bane, fra: number, til: number, t: (l: number) => number, steg = 1): Punkt[] => { const n = Math.ceil(Math.abs(til - fra) / steg); return Array.from({ length: n + 1 }, (_, i) => { const l = fra + (til - fra) * i / n, p = b.ved(l, t(l)); return [p.x, p.y] }) }
const rute = new Bane([
    ...avrundet([[-480, 204.45], [-492, 204.45], [-507, 200 + felt], [-1000 + midt, 200 + felt, 8], [-1000 + midt, 216]]),
    ...langs(smalbane, 17, L - 17, () => midt),
    ...avrundet([[-1000 + midt, 684], [-1000 + midt, 700 - felt, 8], [-420 - felt, 700 - felt, 8], [-420 - felt, 686]]),
    ...langs(lauvbane, 15, lauvbane.lengde, () => felt),
    ...avrundet([[-301, 560 - felt], [-260 - felt, 560 - felt, 8], [-260 - felt, 206]]),
], 8)
const pa = (x: number, y: number) => rute.naermest(x, y).s
const paSmal = (l: number) => { const p = smalbane.ved(l, midt); return pa(p.x, p.y) }
const startS = 9.5
export const stederVest = {
    ut: pa(-492.5, 204.4),
    iFelt: pa(-509, 200 + felt),
    tog: pa(-694, 200 + felt),
    smal: pa(-993, 200 + felt),
    mote: paSmal(plass.til - 3),
    sving: paSmal(krapp),
    landevei: pa(-1000 + midt, 690.6),
    traktor: pa(-985, 700 - felt),
    lauv: pa(-428, 700 - felt),
    tun: pa(-303, 560 - felt),
    uttun: pa(-271, 560 - felt),
    slutt: pa(-260 - felt, 236),
}
const steder = stederVest

const soner: Sone[] = [
    { s: 0, grense: 50 },
    { s: pa(-770, 200 + felt), grense: 80 },
    { s: pa(-420 - felt, 684), grense: 30 },
]
const instrukser: Instruks[] = [
    { s: 0, tekst: 'Da er vi klare. Kjør ut fra kanten når det er trygt.', kort: 'Kjør ut når det er trygt', pil: 'rett' },
    { s: pa(-530, 200 + felt), tekst: 'Følg Storgata rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(-815, 200 + felt), tekst: 'Ta til høyre i neste kryss.', kort: 'Til høyre i neste kryss', pil: 'hoyre' },
    { s: paSmal(18), tekst: 'Følg veien videre.', kort: 'Følg veien', pil: 'rett' },
    { s: paSmal(L - 92), tekst: 'Ta til høyre i enden av veien.', kort: 'Til høyre ut på landeveien', pil: 'hoyre' },
    { s: pa(-978, 700 - felt), tekst: 'Følg landeveien videre.', kort: 'Følg veien', pil: 'rett' },
    { s: pa(-600, 700 - felt), tekst: 'Ta til høyre i neste kryss.', kort: 'Til høyre i neste kryss', pil: 'hoyre' },
    { s: pa(-420 - felt, 678), tekst: 'Følg veien videre.', kort: 'Følg veien', pil: 'rett' },
    { s: pa(-318, 560 - felt), tekst: 'Ta til høyre i enden av veien.', kort: 'Til høyre i enden av veien', pil: 'hoyre' },
    { s: pa(-260 - felt, 424), tekst: 'Finn et sted på høyre side der det er lov å stanse, og stans der.', kort: 'Stans lovlig på høyre side', pil: 'stans' },
]
const tips: Tips[] = [
    { s: 0, tekst: 'Blink til venstre, se i speilet og over venstre skulder. Den som kjører ut fra kanten, må vente på trafikken.' },
    { s: pa(-552, 200 + felt), tekst: 'Planovergang foran. Hvitt blink betyr at anlegget virker, men se etter tog likevel. Stans ved rødt blink.' },
    { s: pa(-640, 200 + felt), tekst: 'Det er kø foran deg. Kjør ikke ut på sporet før det er plass på den andre siden.', nar: u => u.tog === 'ko' },
    { s: paSmal(20), tekst: 'Veien har ett felt og møteplasser. Fartsgrensen er 80, men du må kunne stanse på halve strekningen du ser.' },
    { s: paSmal(52), tekst: 'Noen kommer imot. Møteplassen er på venstre side, så stans på veien rett ved siden av den.', nar: u => u.mote !== 'tomt' },
    { s: paSmal(krapp - 78), tekst: 'Skarp sving der du ikke ser hva som kommer. Senk farten før svingen.' },
    { s: paSmal(L - 62), tekst: 'Vikepliktskilt. Trafikken på landeveien kjører fort, så du trenger en stor luke.' },
    { s: pa(-945, 700 - felt), tekst: 'Traktoren kjører sakte. Er det fritt langt fram, kan du blinke til venstre og kjøre forbi. Er du i tvil, bli liggende bak.', nar: u => u.traktor !== 'tomt' },
    { s: pa(-420 - felt, 650), tekst: 'Du er i en 30-sone, og snart kommer et gatetun.' },
    { s: pa(-322, 560 - felt), tekst: 'Gatetun. Kjør i gangfart. Her har du vikeplikt for alle som går.' },
    { s: pa(-283, 560 - felt), tekst: 'Når du kjører ut av gatetunet, har du vikeplikt for alle.' },
    { s: pa(-260 - felt, 415), tekst: 'Unngå 5 meter fra kryss. Finn en plass med god oversikt.' },
]
const manovrer: Manover[] = [
    { id: 'ut', s: steder.ut, slutt: steder.iFelt, blink: 'v', blikk: 'v', hva: 'før du kjørte ut fra kanten', blikkTekst: 'Se i speilet og over venstre skulder før du kjører ut. En bil eller syklist kan ligge i blindsonen.' },
    { id: 'smal', s: steder.smal, slutt: steder.smal + 13, blink: 'h', blikk: 'h', hva: 'før høyresvingen inn på den smale veien', blikkTekst: 'Se i høyre speil og over høyre skulder før du svinger. En syklist kan ligge på innsiden.' },
    { id: 'landevei', s: steder.landevei, slutt: steder.landevei + 13, blink: 'h', blikk: 'v', hva: 'før høyresvingen ut på landeveien', blikkTekst: 'Se tydelig til venstre før du kjører inn på en vei der andre har forkjørsrett.' },
    { id: 'lauv', s: steder.lauv, slutt: steder.lauv + 13, blink: 'h', blikk: 'h', hva: 'før høyresvingen fra landeveien', blikkTekst: 'Se i speilet og over høyre skulder før du svinger. De bak deg kjører fort, så brems mykt og blink tidlig.' },
    { id: 'uttun', s: steder.uttun, slutt: steder.uttun + 13, blink: 'h', blikk: 'v', hva: 'før høyresvingen ut av gatetunet', blikkTekst: 'Se til venstre etter trafikk på veien du skal inn på.' },
]

// Det første utfallet er standard. Tallet er hvor mye ros en trygg fører får.
const utfallVest: Steder = {
    ut: { navn: 'Ut fra kanten', utfall: { to: ['To biler bakfra', 1], en: ['Én bil bakfra', 1], tomt: ['Ingen', 1] } },
    tog: { navn: 'Planovergangen', utfall: { tog: ['Toget kommer', 1], ko: ['Kø bak sporet', 1], tomt: ['Ingen tog', 0] } },
    mote: { navn: 'Møteplassen', utfall: { en: ['Én bil imot', 1], to: ['To biler imot', 1], tomt: ['Ingen imot', 0] } },
    sving: { navn: 'Den krappe svingen', utfall: { sauer: ['Sauer i veien', 1], syklist: ['Syklist imot', 1], tomt: ['Ingen', 0] } },
    landevei: { navn: 'Ut på landeveien', utfall: { to: ['To kjøretøy', 1], en: ['Ett kjøretøy', 1], tomt: ['Ingen', 1] } },
    traktor: { navn: 'Traktoren', utfall: { fri: ['Fritt for møtende', 1], mot: ['Mye møtende trafikk', 1], svinger: ['Traktoren svinger av', 1], tomt: ['Ingen traktor', 0] } },
    tun: { navn: 'Gatetunet', utfall: { barn: ['Barn løper over', 1], voksen: ['En voksen går over', 1], tomt: ['Ingen i veien', 0] } },
    uttun: { navn: 'Ut av gatetunet', utfall: { bil: ['Bil fra venstre', 1], to: ['To biler fra venstre', 1], syklist: ['Syklist fra venstre', 1], tomt: ['Ingen', 1] } },
    bakby: { navn: 'Bak deg over jernbanen', bak: true, utfall: { bil: ['En bil bak deg', 0], ingen: ['Ingen bil bak', 0] } },
    bakland: { navn: 'Bak deg på landeveien', bak: true, utfall: { tett: ['En bil tett bak deg', 0], bil: ['En bil bak deg', 0], ingen: ['Ingen bil bak', 0] } },
}

function lag(k: Motor): Opplegg {
    const { bil, en, sett, linje, bil_, nyttVikested, motes, etter, utfall } = k
    const viUt = nyttVikested({
        id: 'ut', tomt: { blikk: ['v'], bra: 'Du så deg godt rundt før du kjørte ut fra kanten, selv om det var tomt.' }, linje: steder.ut + forfra, punkt: [-501, 200 + felt], trygt: 3.2, farlig: 1.4,
        tittel: 'Du kjørte ut foran en bil', forklaring: 'Når du kjører ut fra kanten, har du vikeplikt for trafikken i kjørefeltet. Vent til bilen har passert.', lenke: vikeLenke, bra: 'Du kjørte ut fra kanten uten å hindre noen.',
    })
    const iLomma = smalbane.ved(plass.til - 6, -2.9)
    const viMote = nyttVikested({
        id: 'mote', linje: steder.mote, punkt: [iLomma.x, iLomma.y], trygt: 9, farlig: 4.5,
        tittel: 'Du kjørte forbi møteplassen mens noen kom imot', forklaring: 'Veien har bare plass til én bil. Når møteplassen er på venstre side, stanser du på veien rett ved siden av den, så den andre kan kjøre utenom.', lenke: '/trafikkskilt/opplysningsskilt/moteplass/', bra: 'Du ventet ved møteplassen til veien var fri.',
    })
    const viLandevei = nyttVikested({
        id: 'landevei', tomt: { blikk: ['v'], bra: 'Du så til venstre før du kjørte ut på landeveien, selv om det var fritt.' }, linje: pa(-1000 + midt, 694.4), punkt: [-992, 700 - felt], trygt: 3.8, farlig: 1.9,
        tittel: 'Du kjørte ut foran trafikk på landeveien', forklaring: 'Vikepliktskiltet betyr at du må vente. Trafikken holder høy fart, så luken må være større enn i byen.', lenke: vikeLenke, bra: 'Du ventet på en stor nok luke ut på landeveien.',
    })
    const viTun = nyttVikested({
        id: 'uttun', tomt: { blikk: ['v'], bra: 'Du så til venstre før du kjørte ut av gatetunet, selv om ingen kom.' }, linje: pa(-264.8, 560 - felt), punkt: [-260 - felt, 556], trygt: 3.2, farlig: 1.6,
        tittel: 'Du kjørte ut av gatetunet foran andre', forklaring: 'Når du kjører ut av et gatetun, har du vikeplikt for all annen trafikk, også der det ikke står vikepliktskilt.', lenke: '/trafikkskilt/opplysningsskilt/gatetun/', bra: 'Du ventet på trafikken da du kjørte ut av gatetunet.',
    })

    // ---------- Planovergangen ----------
    const over = planovergang(k, { s: steder.tog, forbi: pa(jernbane - 6.5, 200 + felt), utfall: utfall.tog, bane: linje([jernbane, -135], [jernbane, tunnel + 60]), motBane: linje([jernbane, tunnel + 60], [jernbane, -135]) })
    const ko: Aktor[] = []
    if (utfall.tog === 'ko') {
        // Den første i køen skal til venstre og venter på møtende. Da er det ikke plass til deg bak sporet.
        const b = linje([-560, 200 + felt], [-721, 200 + felt, 6], [-721, 160]), c = linje([-560, 200 + felt], [-1095, 200 + felt])
        const starter = () => !over.koKjorer()
        ko.push(sett('vogn', b, b.naermest(-714.6, 200 + felt).s, 8, { v: 0, blink: 'v', bremser: true, venter: starter }), sett('elbil', c, c.naermest(-708.6, 200 + felt).s, 13, { v: 0, bremser: true, venter: starter }))
        over.ko = ko
    }

    // ---------- Den krappe svingen ----------
    const skjult = krapp + 17, S = paSmal(skjult)
    const sauer: Aktor[] = []
    let syklist: Aktor | undefined
    const paVeien = () => sauer.some(a => { const t = smalbane.naermest(a.x, a.y, skjult, 20).avvik; return a.v > 0 && t < 2.9 && t > -2.4 }) || !!syklist && !syklist.slutt && rute.naermest(syklist.x, syklist.y, S, 40).s > k.front() - 3 && rute.naermest(syklist.x, syklist.y, S, 70).s < S + 46 && k.utlost.has('sving')
    const svingfart: Situasjon = { vurder: () => en('svingfart', bil.s > steder.sving - 9, () => {
        if (bil.v * kmt > 33) k.noter({ id: 'svingfart', tema: 'fart', alvor: bil.v * kmt > 45 ? 'alvorlig' : 'merknad', tittel: `Du kjørte ${Math.round(bil.v * kmt)} inn i en sving uten sikt`, forklaring: 'Fartsgrensen er den høyeste lovlige farten, ikke farten som passer overalt. På en vei med ett felt må du kunne stanse på halve strekningen du ser, for den som kommer imot, trenger den andre halvdelen.', lenke: '/laeringsressurser/bremselengde/' })
    }) }

    // ---------- Traktoren ----------
    let traktor: Aktor | undefined, forbi = false, ut = false, helt = false
    const iOmraadet = () => bil.s > steder.traktor + 30 && bil.s < steder.lauv - 75
    const kanForbi = () => iOmraadet() && !!traktor
    const traktorS = () => traktor ? rute.naermest(traktor.x, traktor.y, bil.s, 90).s : Infinity
    const forbikjoring: Situasjon = { vurder: () => {
        if (!traktor || bil.s < steder.traktor || bil.s > steder.lauv - 40) return
        const venstre = bil.avvik < -1.5, foran = traktorS() - bil.s, avgjor = (id: string, naar: boolean, gjor: () => void) => en('fk-' + id, naar, gjor)
        if (venstre && !ut) {
            ut = true
            if (!k.nyligSett('v', 7, 0)) k.noter({ id: 'forbi-blikk', tema: 'observasjon', alvor: 'alvorlig', tittel: 'Du så deg ikke bakover før du kjørte forbi', forklaring: 'Noen kan være i gang med å kjøre forbi deg. Se i speilene og over venstre skulder før du skifter felt.', lenke: '/laeringsressurser/forbikjoring/' })
        }
        avgjor('svinger', venstre && foran > -4 && foran < 45 && traktor.blink === 'v', () => k.noter({ id: 'forbi-svinger', tema: 'hensyn', alvor: 'alvorlig', tittel: 'Du kjørte forbi en traktor som blinket til venstre', forklaring: 'Den som blinker til venstre, skal snart krysse feltet du kjører forbi i. Vent til den har svingt av.', lenke: '/laeringsressurser/forbikjoring/' }))
        const mot = k.aktorer.some(a => !a.slutt && a !== traktor && a.lengde > 1 && Math.cos(a.h - bil.h) < -.8 && Math.abs(a.y - 700 - felt) < 1.5 && a.x > bil.x && (a.x - bil.x) / (a.v + bil.v) < (foran > 0 ? 7 : 2.5))
        avgjor('mot', venstre && mot, () => k.noter({ id: 'forbi-mot', tema: 'hensyn', alvor: 'alvorlig', tittel: 'Du kjørte forbi med trafikk imot', forklaring: 'Når begge kjører i 80, nærmer dere dere med over 40 meter i sekundet. Vent til veien er fri så langt at du rekker hele forbikjøringen.', lenke: '/laeringsressurser/forbikjoring/' }))
        if (ut && foran < -5) forbi = true
        if (bil.avvik < -3) helt = true
        avgjor('inn', helt && bil.avvik > -2.9 && foran < 0 && foran > -12, () => k.noter({ id: 'forbi-inn', tema: 'hensyn', alvor: 'merknad', tittel: 'Du svingte tidlig inn foran traktoren', forklaring: 'Vent med å gå tilbake til du ser hele traktoren i speilet. Da får den fortsatt god avstand til deg.', lenke: '/laeringsressurser/forbikjoring/' }))
        // Tilbake i eget felt slår blinklyset seg av.
        if (ut && !venstre && bil.avvik > -.2) { if (bil.blink === 'h' && bil.s < steder.lauv - 130) bil.blink = null; ut = false }
        avgjor('ferdig', bil.s > steder.lauv - 60, () => { if (![...k.rapportert.keys()].some(i => i.startsWith('forbi-') || i.startsWith('avstand'))) k.ros(forbi ? 'Du kjørte trygt forbi traktoren.' : utfall.traktor === 'svinger' ? 'Du ventet mens traktoren svingte av.' : 'Du holdt god avstand bak traktoren.') })
    } }

    // ---------- Gatetunet ----------
    const barn = utfall.tun === 'barn', gaar = utfall.tun !== 'tomt' ? sett(barn ? 'barn' : 'voksen', barn ? linje([-288, 553.4], [-286.5, 556], [-285, 566.3]) : linje([-283, 566], [-284.5, 563], [-286, 553.6]), 0, barn ? 2.1 : 1.1, { v: 0, farge: barn ? 0xc9452f : 0x3f6b46, venter: () => !k.utlost.has('tunfolk') }) : undefined
    const iTunet = () => !!gaar && k.utlost.has('tunfolk') && (barn ? gaar.y > 555.2 && gaar.y < 561.2 : gaar.y < 562.6 && gaar.y > 555.8)
    let gangfeil = 0, forrige = 0
    const gangfart: Situasjon = { vurder: () => {
        const inne = k.front() > steder.tun + 3 && bil.s < steder.uttun - 2, dt = k.t - forrige; forrige = k.t
        if (inne) { gangfeil = bil.v * kmt > 11 ? gangfeil + dt : 0; if (gangfeil > 1.2) k.noter({ id: 'gangfart', tema: 'fart', alvor: bil.v * kmt > 19 ? 'alvorlig' : 'merknad', tittel: 'Du kjørte fortere enn gangfart i gatetunet', forklaring: 'I et gatetun er farten aldri høyere enn gangfart, omtrent 5–7 km/t. Barn kan leke i hele bredden.', lenke: '/trafikkskilt/opplysningsskilt/gatetun/' }) }
        en('gangfartok', bil.s > steder.uttun - 2, () => { if (!k.rapportert.has('gangfart')) k.ros('Du kjørte i gangfart gjennom gatetunet.') })
    } }

    function manus() {
        const s = bil.s
        en('bakfra', k.t > 9 || bil.blink === 'v' || bil.v > .2, () => {
            if (utfall.ut === 'tomt') return
            // Bilene skal til butikken før planovergangen.
            const b = linje([-335, 200 + felt], [-598.4, 200 + felt, 7], [-598.4, 246]), naa = k.t
            viUt.aktorer.push(sett('hatch', b, 12, 13)); viUt.aktiv = true
            if (utfall.ut === 'to') viUt.aktorer.push(sett('vogn', b, 0, 13, { v: 0, venter: () => k.t < naa + 2.4 }))
        })
        // Møtende på Storgata venter også ved bommen.
        en('motstorgata', s > steder.iFelt + 14, () => {
            const b = linje([-1095, 200 - felt], [80, 200 - felt]), porter = [{ s: b.naermest(jernbane - 6, 200 - felt).s, stengt: over.stengt }]
            for (const [i, d] of [330, 296, 215].entries()) sett(bil_(i), b, d, 13, { porter })
        })
        en('motsmal', s > paSmal(4), () => {
            if (utfall.mote === 'tomt') return
            const t = (l: number) => { const u = Math.max(0, Math.min(1, (l - plass.fra + 1) / 11, (plass.til + 1 - l) / 11)); return -.6 - 2.3 * u * u * (3 - 2 * u) }
            const b = new Bane([...langs(smalbane, 330, 16, t), ...avrundet([[-1000 - .6, 214], [-1000 - .6, 200 + felt, 8], [-1095, 200 + felt]])], 5)
            const p = smalbane.ved(plass.fra + 10, -2.9), port = { s: b.naermest(p.x, p.y).s, slipper: true, stengt: () => bil.s - forfra < paSmal(plass.fra) + 4 }
            // Den andre bilen venter bak den første til du står ved møteplassen.
            const a = motes(viMote, b, 'hatch', 150, 9, 1.2, { porter: [port] })
            if (utfall.mote === 'to') { viMote.bra = 'Du ventet ved møteplassen til begge bilene var forbi.'; etter(viMote, a, 15, { porter: [port] }) }
        })
        en('sving', s > steder.sving - 26, () => {
            if (utfall.sving === 'sauer') for (const [i, [d, v]] of [[0, 1.0], [-1.7, 1.05], [-3.3, .95]].entries()) {
                const p = smalbane.ved(skjult + i * 1.4, 0), n = { x: Math.sin(p.h), y: -Math.cos(p.h) }
                sauer.push(sett('sau', new Bane([[p.x + n.x * (5.2 - d), p.y + n.y * (5.2 - d)], [p.x - n.x * 1, p.y - n.y * 1], [p.x - n.x * (6.5 + i), p.y - n.y * (6.5 + i)]], 0), 2.4, v, { folger: false }))
            }
            if (utfall.sving === 'syklist') { const b = new Bane(langs(smalbane, krapp + 62, 20, () => -1.45), 3); syklist = sett('syklist', b, 0, 4.4, { farge: 0xd8a11e }) }
        })
        en('landevei', s > steder.landevei - 66, () => {
            // Traktoren er den siste som passerer før du kan kjøre ut, så du havner bak den. Er det tomt fra venstre, er den et stykke foran deg.
            const antall = { to: 2, en: 1, tomt: 0 }[utfall.landevei]!, rett = linje([-1095, 700 - felt], [100, 700 - felt])
            const traktorbane = utfall.traktor === 'svinger' ? linje([-1095, 700 - felt], [-640 + felt, 700 - felt, 7], [-640 + felt, 726]) : rett
            // Når det er fritt for å kjøre forbi, går traktoren saktere, så du rekker det i god tid.
            const fart = utfall.traktor === 'fri' ? 8.3 : 10.5, nyTraktor = (fra: number) => traktor = sett('traktor', traktorbane, fra, fart, { farge: 0x2f7a35 })
            if (!antall) { if (utfall.traktor !== 'tomt') nyTraktor(rett.naermest(-985, 700 - felt).s); return }
            if (utfall.traktor === 'tomt') { const a = motes(viLandevei, rett, 'vogn', 92, 18, .3); if (antall > 1) etter(viLandevei, a, 40); return }
            if (antall === 1) { traktor = motes(viLandevei, traktorbane, 'traktor', 66, fart, .3, { farge: 0x2f7a35 }); return }
            motes(viLandevei, rett, 'vogn', 92, 18, .2)
            viLandevei.aktorer.push(nyTraktor(4))
        })
        en('motlandevei', s > steder.traktor - 6, () => {
            const b = linje([100, 700 + felt], [-1095, 700 + felt]), til = (x: number) => b.naermest(x, 700 + felt).s
            for (const [i, x] of (utfall.traktor === 'mot' ? [-720, -660, -585, -520, -440, -370, -290, -215, -130] : utfall.traktor === 'svinger' ? [-820, -760] : [-850]).entries()) sett(bil_(i), b, til(x), 19)
        })
        // Er den foran deg fra starten av, kommer den sakte i gang, så du tar den igjen tidlig.
        if (traktor && utfall.landevei === 'tomt') traktor.maal = s < steder.landevei + 25 ? 4.5 : utfall.traktor === 'fri' ? 8.3 : 10.5
        if (traktor) { const x = traktor.x; traktor.blink = utfall.traktor === 'svinger' && x > -722 ? 'v' : null }
        en('lauvveien', s > steder.lauv - 30, () => { const b = new Bane([...langs(lauvbane, lauvbane.lengde, 12, () => -felt), ...avrundet([[-420 + felt, 690], [-420 + felt, 700 - felt, 7], [100, 700 - felt]])], 5); const ut = b.naermest(-420 + felt, 694.4).s; sett('elbil', b, 0, 7.5, { porter: [{ s: ut, stengt: () => !friVei(k, b, [-420 + felt, 700 - felt]) }] }) })
        en('tunfolk', !!gaar && k.front() > pa(-286, 560 - felt) - (barn ? 13 : 15), () => { gaar!.v = gaar!.maal })
        en('uttun', s > steder.uttun - 11, () => {
            if (utfall.uttun === 'tomt') return
            const b = linje([-260 - felt, 638], [-260 - felt, 200 + felt, 8], [-600, 200 + felt])
            if (utfall.uttun === 'syklist') { viTun.bra = 'Du ventet på syklisten da du kjørte ut av gatetunet.'; motes(viTun, linje([-262.4, 638], [-262.4, 214]), 'syklist', 30, 4.8, .2); return }
            const a = motes(viTun, b, 'hatch', 44, 8, .2)
            if (utfall.uttun === 'to') { viTun.bra = 'Du ventet på begge bilene da du kjørte ut av gatetunet.'; etter(viTun, a, 14) }
        })
        en('motsjo', s > steder.uttun + 6, () => { const b = linje([-260 + felt, 216], [-260 + felt, 638]); for (const d of [40, 4]) sett(bil_(d), b, d, 8) })
    }

    const felles = samle(
        // Står ved butikken til du har passert, og følger deg over jernbanen. Den stanser aldri på sporet.
        bakbil(k, {
            id: 'by', utfall: utfall.bakby, fra: 0, bane: () => linje([-608, 232], [-608, 200 + felt, 7], [-1095, 200 + felt]), start: () => 14, venter: () => bil.s < pa(-612, 200 + felt), farge: 0x33566f,
            porter: b => [{ s: b.naermest(jernbane + 6, 200 + felt).s, stengt: () => over.stengt() || bil.s > steder.tog - 2 && bil.s < pa(jernbane - 22, 200 + felt) }],
        }),
        // Kommer fra vest på landeveien og kjører rett fram når du svinger av.
        bakbil(k, { id: 'land', utfall: utfall.bakland, fra: pa(-930, 700 - felt), bane: () => linje([-1095, 700 - felt], [100, 700 - felt]), start: b => b.naermest(bil.x - 120, 700 - felt).s }),
        over, svingfart, forbikjoring, gangfart,
        sperrer(k, {
            id: 'svingen', s: S - 1, iVeien: paVeien, maksFart: 5.5, avstand: 5, tittel: utfall.sving === 'syklist' ? 'Du ga ikke syklisten plass i svingen' : 'Du bremset for lite for sauene',
            forklaring: utfall.sving === 'syklist' ? 'Veien er smal, og syklisten har ikke noe sted å gjøre av seg. Brems helt ned, og la syklisten passere.' : 'Dyr på veien flytter seg ikke alltid for bilen. Stans, og vent til alle er over.', bra: utfall.sving === 'syklist' ? 'Du stanset for syklisten i den smale svingen.' : 'Du stanset og ventet til sauene var over veien.',
        }),
        sperrer(k, {
            id: 'tunfolk', s: pa(-287.5, 560 - felt), iVeien: iTunet, maksFart: 2.4, avstand: 4, lenke: '/trafikkskilt/opplysningsskilt/gatetun/', tittel: barn ? 'Du stanset ikke for barnet i gatetunet' : 'Du stanset ikke for den som gikk over gatetunet',
            forklaring: 'I et gatetun har du vikeplikt for alle som går, også der det ikke er gangfelt.', bra: barn ? 'Du slapp fram barnet i gatetunet.' : 'Du slapp fram den gående i gatetunet.',
        }),
        blikksjekk(k, { id: 'tunhoyre', linje: pa(-264.8, 560 - felt), blikk: 'h', tittel: 'Du så ikke til høyre før du kjørte ut av gatetunet', forklaring: 'Noen kan komme gående eller syklende langs veien fra høyre. Du har vikeplikt for dem også.' }),
        speilsjekk(k, { s: steder.smal - 40, fra: steder.iFelt }, { s: steder.lauv - 30, fra: steder.landevei }),
        stans(k, {
            slutt: steder.slutt, ingen: 'Det var lovlige plasser langs hele Sjøveien.',
            forbudt: (foran, bakre) => bakre < pa(-260 - felt, 425.7) ? 'Du stanset nærmere enn 5 meter fra krysset.' : foran > pa(-260 - felt, 214) ? 'Du stanset nærmere enn 5 meter fra krysset.' : null,
        }),
    )
    const S0 = paSmal(0), S1 = steder.landevei
    return {
        manus: () => { felles.manus(); manus() }, vurder: felles.vurder, stoppesteder: felles.stopp, manovrer, iFelt: steder.iFelt,
        stans: { fra: pa(-260 - felt, 424), plass: pa(-260 - felt, 372) },
        seTil: [{ s: steder.tog - 4, blikk: 'v' }, { s: steder.tog - 4, blikk: 'h' }, { s: steder.uttun + 2, blikk: 'h' }],
        sakte: [{ s: steder.tog, v: 9 }, { s: steder.sving - 14, v: 5.8 }, { s: steder.tun, v: 1.8 }, { s: S - 6, v: 5 }],
        maksNaa: () => bil.s > S0 && bil.s < S1 ? 10.5 : k.front() > steder.tun && bil.s < steder.uttun + 4 ? 1.8 : bil.s > steder.tog - 40 && bil.s < steder.tog + 8 ? 10 : Infinity,
        fortsettVed: o => o.id === 'planovergang' ? steder.tog - forfra - .8 : null,
        uskiltet: () => k.front() > steder.tun && bil.s < steder.uttun + 8, kanForbi, bom: over.bom, tilBom: () => Math.hypot(bil.x - jernbane, bil.y - 200),
    }
}

export const turVest: Tur = {
    id: 'vest', navn: 'Smale veier og tog', tekst: 'Planovergang, møteplass, traktor og gatetun.', vanskelig: true,
    rute, startS, soner, instrukser, tips, antallBra: 10, lag, steder: utfallVest,
    ekstra: {
        omraade: vestomraadet, modeller: 'vest',
        flater: [
            { x0: -628, x1: -588, y0: 217, y1: 247 },                                          // plassen foran butikken
            { x0: -724, x1: -718, y0: 160, y1: 197.2 }, { x0: -643, x1: -636, y0: 703, y1: 728 },   // gårdsveier
        ],
        rydd: [[-608, 232, 22], [-721, 178, 14], [-640, 716, 11]],
        skilt: [], ting: [{ modell: 'hatch', x: -622, y: 238, h: Math.PI / 2, farge: 0xd8dadb }, { modell: 'vogn', x: -618, y: 238, h: Math.PI / 2, farge: 0x3d5a70 }],
        bommer: [{ x: -695.2, y: 204.3, h: Math.PI }, { x: -704.8, y: 195.7, h: 0 }],
    },
}
