import { avrundet, Bane } from './bane'
import { forfra, kmt, vikeLenke } from './felles'
import { felt, type Sone } from './loype'
import { avstandsrad } from './fore'
import type { Steder } from './variant'
import { armpunkt, gjennom } from './rundkjoring'
import type { Aktor, Instruks, Manover, Motor, Opplegg, Tips, Tur } from './simulering'
import { avstandTil, bakbil, ballOgBarn, blikksjekk, fartshump, fraHoyre, friVei, hoyreregel, lyskryss, lysplan, rundtBlikk, samle, speilsjekk, sperrer, stanserVed, stans, stoppskilt } from './situasjoner'

// Gjennom lyskrysset, til venstre i rundkjøringen og hjem gjennom boliggatene.
const rute = new Bane([
    ...avrundet([[404.45, 58], [404.45, 71], [400 + felt, 86], [400 + felt, 379]]),
    ...gjennom('s', 'v'),
    ...avrundet([[338, 440 + felt], [-165, 440 + felt, 26], [-180, 438.5, 26], [-202, 438.5, 26], [-217, 440 + felt, 26], [-260 - felt, 440 + felt, 8], [-260 - felt, 200 - felt, 8], [-felt, 200 - felt, 7.5], [-felt, -84]]),
], 8)
const pa = (x: number, y: number) => rute.naermest(x, y).s
const startS = 9.5
export const stederBolig = {
    ut: pa(404.4, 73),
    iFelt: pa(400 + felt, 87),
    lyskryss: pa(400 + felt, 189.2),
    syklist: pa(400 + felt, 218),
    rundkjoring: pa(400 + felt, 421),
    avkjoring: pa(400 + 11 * Math.cos(1.92), 440 + 11 * Math.sin(1.92)),
    bremser: pa(170, 440 + felt),
    kryss: pa(-100, 440 + felt),
    hinder: pa(-164, 441.6),
    svingSjo: pa(-253.6, 440 + felt),
    stopp: pa(-260 - felt, 206.4),
    granveien: pa(-9.2, 200 - felt),
    rygger: pa(-felt, 160),
    bjorkeveien: pa(-felt, 110),
    hump: pa(-felt, 58),
    slutt: pa(-felt, 2),
}
const steder = stederBolig

const soner: Sone[] = [
    { s: 0, grense: 50 },
    { s: pa(-66, 440 + felt), grense: 30 },
    { s: pa(-260 - felt, 224), grense: 50 },
    { s: pa(-felt, 185), grense: 30 },
]
const instrukser: Instruks[] = [
    { s: 0, tekst: 'Da er vi klare. Kjør ut fra kanten når det er trygt, og kjør rett fram i lyskrysset.', kort: 'Kjør ut når det er trygt', pil: 'rett' },
    { s: pa(400 + felt, 120), tekst: 'Kjør rett fram i lyskrysset.', kort: 'Rett fram i lyskrysset', pil: 'rett' },
    { s: pa(400 + felt, 335), tekst: 'Ta til venstre i rundkjøringen. Det er tredje avkjøring.', kort: 'Til venstre, tredje avkjøring', pil: 'rundt' },
    { s: pa(352, 440 + felt), tekst: 'Følg veien rett fram, også i neste kryss.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(-219, 440 + felt), tekst: 'Ta til venstre i enden av veien.', kort: 'Til venstre i enden av veien', pil: 'venstre' },
    { s: pa(-260 - felt, 320), tekst: 'Ta til venstre i neste kryss, ut på Storgata.', kort: 'Til venstre i neste kryss', pil: 'venstre' },
    { s: pa(-240, 200 - felt), tekst: 'Følg Storgata rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(-86, 200 - felt), tekst: 'Ta til høyre i neste kryss, inn på Granveien.', kort: 'Til høyre i neste kryss', pil: 'hoyre' },
    { s: pa(-felt, 184), tekst: 'Følg veien rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(-felt, 105), tekst: 'Finn et sted på høyre side der det er lov å stanse, og stans der.', kort: 'Stans lovlig på høyre side', pil: 'stans' },
]
const tips: Tips[] = [
    { s: 0, tekst: 'Blink til venstre, se i speilet og over venstre skulder. Den som kjører ut fra kanten, må vente på trafikken.' },
    { s: pa(400 + felt, 134), tekst: 'Grønt lys kan skifte når som helst. Vær klar til å stanse.' },
    { s: steder.syklist + 6, tekst: 'Syklist foran. Hold god avstand, og vent med å kjøre forbi når det er møtende trafikk.', nar: u => u.syklist !== 'tomt' },
    { s: pa(400 + felt, 372), tekst: 'Se til venstre før du kjører inn. Blink til høyre når du har passert avkjøringen før din.' },
    { s: pa(270, 440 + felt), tekst: 'Hold minst tre sekunder til bilen foran. Den kan bremse uten forvarsel.', nar: u => u.foran !== 'tomt' },
    { s: pa(-40, 440 + felt), tekst: 'Krysset foran har ingen skilt. Syklister er også kjørende, så høyreregelen gjelder for dem.' },
    { s: pa(-124, 440 + felt), tekst: 'En parkert bil sperrer feltet ditt. Hvem har vikeplikt når noen kommer imot?' },
    { s: pa(-226, 440 + felt), tekst: 'Heller ikke her er det skilt. Se til høyre før du svinger.' },
    { s: pa(-260 - felt, 262), tekst: 'Stoppskilt foran. Stans helt, og se til begge sider før du svinger til venstre.' },
    { s: pa(-54, 200 - felt), tekst: 'Granveien er en 30-sone. Senk farten før du svinger.' },
    { s: pa(-felt, 136), tekst: 'Nytt kryss uten skilt. Se til høyre.' },
    { s: pa(-felt, 100), tekst: 'Skiltet lenger framme forbyr stans. Finn en plass før det, men ikke i krysset.' },
]
const manovrer: Manover[] = [
    { id: 'ut', s: steder.ut, slutt: steder.iFelt, blink: 'v', blikk: 'v', hva: 'før du kjørte ut fra kanten', blikkTekst: 'Se i speilet og over venstre skulder før du kjører ut. En bil eller syklist kan ligge i blindsonen.' },
    { id: 'avkjoring', s: steder.avkjoring, slutt: steder.avkjoring + 13, blink: 'h', hva: 'før du kjørte ut av rundkjøringen', blikkTekst: '' },
    { id: 'sjo', s: steder.svingSjo, slutt: steder.svingSjo + 13, blink: 'v', blikk: 'h', hva: 'før venstresvingen i enden av Parkveien', blikkTekst: 'Krysset har ingen skilt. Da gjelder høyreregelen, så du må se til høyre.' },
    { id: 'stopp', s: steder.stopp, slutt: steder.stopp + 13, blink: 'v', blikk: 'v', hva: 'før venstresvingen ved stoppskiltet', blikkTekst: 'Se til venstre etter trafikk på veien du skal krysse.' },
    { id: 'granveien', s: steder.granveien, slutt: steder.granveien + 12, blink: 'h', blikk: 'h', hva: 'før høyresvingen inn i Granveien', blikkTekst: 'Se i høyre speil og over høyre skulder før du svinger. En syklist kan ligge på innsiden.' },
]

// Det første utfallet er standard. Tallet er hvor mye ros en trygg fører får.
const utfallBolig: Steder = {
    ut: { navn: 'Ut fra kanten', utfall: { to: ['To biler bakfra', 1], en: ['Én bil bakfra', 1], tomt: ['Ingen', 1] } },
    lys: { navn: 'Lyskrysset', utfall: { skifter: ['Grønt som skifter', 1], rodt: ['Rødt', 1], gront: ['Grønt', 0] } },
    syklist: { navn: 'Etter lyskrysset', utfall: { syklist: ['Syklist foran', 1], tomt: ['Ingen syklist', 0] } },
    rundkjoring: { navn: 'Rundkjøringen', utfall: { to: ['To biler', 1], en: ['Én bil', 1], ko: ['Tre biler', 1], tomt: ['Ingen', 1] } },
    foran: { navn: 'Elveveien', utfall: { bremser: ['Bilen foran bremser brått', 1], jevn: ['Bilen foran holder jevn fart', 1], tomt: ['Ingen bil foran', 0] } },
    kryss: { navn: 'Høyreregelen ved Skoleveien', utfall: { syklist: ['Syklist fra høyre', 1], bil: ['Bil fra høyre', 1], tomt: ['Ingen', 1] } },
    hinder: { navn: 'Den parkerte varebilen', utfall: { to: ['To møtende', 1], en: ['Én møtende', 1], ko: ['Tre møtende', 1], tomt: ['Ingen møtende', 0] } },
    sjo: { navn: 'Enden av Parkveien', utfall: { bil: ['Bil fra høyre', 1], tomt: ['Ingen', 1] } },
    stopp: { navn: 'Stoppskiltet', utfall: { begge: ['Trafikk fra begge sider', 1], venstre: ['Trafikk fra venstre', 1], hoyre: ['Trafikk fra høyre', 1], tomt: ['Ingen', 1] } },
    rygger: { navn: 'Granveien', utfall: { rygger: ['Bil rygger ut', 1], ball: ['Ball og barn', 1], tomt: ['Ingenting', 0] } },
    hoyre: { navn: 'Høyreregelen i Bjørkeveien', utfall: { bil: ['Bil fra høyre', 1], to: ['To biler fra høyre', 1], syklist: ['Syklist fra høyre', 1], tomt: ['Ingen', 1] } },
    bakelv: { navn: 'Bak deg på Elveveien', bak: true, utfall: { bil: ['En bil bak deg', 0], ingen: ['Ingen bil bak', 0] } },
    bakby: { navn: 'Bak deg på Sjøveien', bak: true, utfall: { bil: ['En bil bak deg', 0], ingen: ['Ingen bil bak', 0] } },
}

function lag(k: Motor): Opplegg {
    const { bil, en, sett, linje, bil_, nyttVikested, motes, etter, lys, utfall } = k
    const lyset = lyskryss(k, { s: steder.lyskryss, akse: 'ns', ...lysplan(utfall.lys, 3, k.fore.meter) })
    const viUt = nyttVikested({
        id: 'ut', tomt: { blikk: ['v'], bra: 'Du så deg godt rundt før du kjørte ut fra kanten, selv om det var tomt.' }, linje: steder.ut + forfra, punkt: [400 + felt, 81], trygt: 3.4, farlig: 1.4,
        tittel: 'Du kjørte ut foran en bil', forklaring: 'Når du kjører ut fra kanten, har du vikeplikt for trafikken i kjørefeltet. Vent til bilen har passert.', lenke: vikeLenke, bra: 'Du kjørte ut fra kanten uten å hindre noen.',
    })
    const viRund = nyttVikested({
        id: 'rundkjoring', tomt: { blikk: ['v'], bra: 'Du så til venstre før rundkjøringen, selv om den var tom.' }, linje: pa(...armpunkt('s', 16.1, 3.4)), punkt: armpunkt('s', 9.7, 5.2), trygt: 2.8, farlig: 1.4,
        tittel: 'Du kjørte inn foran en bil i rundkjøringen', forklaring: 'Skiltet ved innkjøringen gir deg vikeplikt for trafikken som allerede er i rundkjøringen. Den kommer fra venstre.', lenke: vikeLenke, bra: 'Du kjørte inn i rundkjøringen uten å hindre noen.',
    })
    const viSyklist = nyttVikested({
        id: 'syklisthoyre', tomt: { blikk: ['h'], bra: 'Du så til høyre i krysset ved Skoleveien, selv om ingen kom.' }, linje: pa(-93.3, 440 + felt), punkt: [-104, 440 + felt], trygt: 3, farlig: 1.6,
        tittel: 'Du kjørte ut foran syklisten fra høyre', forklaring: 'I et kryss uten skilt har du vikeplikt for alle kjøretøy fra høyre. En sykkel er også et kjøretøy.', lenke: vikeLenke, bra: 'Du slapp fram bilen fra høyre i krysset ved Skoleveien.',
    })
    const viHinder = nyttVikested({
        id: 'hinder', linje: steder.hinder, punkt: [-172, 440 - felt], trygt: 6.5, farlig: 3.2,
        tittel: 'Du kjørte ut mot møtende ved den parkerte bilen', forklaring: 'Er veien sperret på din side, skal du slippe møtende først. Vent bak hindringen til feltet er fritt.', lenke: vikeLenke, bra: 'Du slapp fram møtende før du passerte den parkerte bilen.',
    })
    const viSjo = nyttVikested({
        id: 'sjo', tomt: { blikk: ['h'], bra: 'Du så til høyre i enden av Parkveien, selv om ingen kom.' }, linje: pa(-253.4, 440 + felt), punkt: [-260 - felt, 440 + felt], trygt: 3.2, farlig: 1.6,
        tittel: 'Du overså høyreregelen', forklaring: 'Også i enden av en vei gjelder høyreregelen når det ikke er skilt. Bilen fra høyre skal fram før deg.', lenke: vikeLenke, bra: 'Du slapp fram bilen fra høyre i enden av Parkveien.',
    })
    const viStopp = nyttVikested({
        id: 'stopp', tomt: { blikk: ['v', 'h'], bra: 'Du stanset helt og så til begge sider ved stoppskiltet, selv om det var fritt.' }, linje: pa(-260 - felt, 204), punkt: [-260, 200], trygt: 3.8, farlig: 1.8,
        tittel: 'Du svingte ut foran trafikken på Storgata', forklaring: 'Etter at du har stanset ved stoppskiltet, har du vikeplikt for begge kjøreretninger. Feltet du krysser og feltet du skal inn i, må være fritt.', lenke: vikeLenke, bra: 'Du stanset helt, og ventet til begge kjøreretninger var fri.', stille: () => !stopp.stanset(),
    })
    const viHoyre = nyttVikested({
        id: 'hoyre', tomt: { blikk: ['h'], bra: 'Du så til høyre i Bjørkeveien, selv om ingen kom.' }, linje: steder.bjorkeveien - 5.2, punkt: [-felt, 110 - felt], trygt: 3.2, farlig: 1.7,
        tittel: 'Du overså høyreregelen', forklaring: 'Krysset har verken skilt, lys eller vikelinje. Da har du vikeplikt for kjøretøy fra høyre, også når du skal rett fram.', lenke: vikeLenke, bra: 'Du fulgte høyreregelen i Bjørkeveien.',
    })
    const stopp = stoppskilt(k, viStopp.linje - 1.8)

    // En varebil er parkert med nødblink på Parkveien.
    sett('varebil', new Bane([[-188, 442.2], [-194, 442.2]], 0), 3, 0, { v: 0, blink: 'n', farge: 0xe4e6e6 })
    let syklist: Aktor | undefined, foran: Aktor | undefined, bremset = -1, rygger: Aktor | undefined
    const ryggebane = new Bane(avrundet([[-10.8, 150], [-felt, 150, 5], [-felt, 160]]))

    function manus() {
        const s = bil.s
        en('bakfra', k.t > 9 || bil.blink === 'v' || bil.v > .2, () => {
            const b = linje([400 + felt, -58], [400 + felt, 200 + felt - 3.3, 7.5], [590, 200 - felt]), port = { s: b.naermest(400 + felt, 188).s, stengt: () => lys.ns !== 'gronn' }
            if (utfall.ut === 'tomt') return
            const a = sett('elbil', b, 78, 12, { porter: [port] }); viUt.aktorer.push(a); viUt.aktiv = true
            if (utfall.ut === 'to') etter(viUt, a, 26, { porter: [port] })
        })
        en('kryssende', s > steder.lyskryss - 60, () => {
            const stengt = () => lys.ov !== 'gronn'
            const o = linje([190, 200 - felt], [590, 200 - felt]), v = linje([600, 200 + felt], [-619, 200 + felt])
            for (const [i, d] of [3, 11, 62].entries()) sett(bil_(i), o, o.naermest(389, 200 - felt).s - d, 12, { v: d < 20 ? 0 : 12, porter: [{ s: o.naermest(389.4, 200 - felt).s, stengt }] })
            for (const [i, d] of [3, 40].entries()) sett(bil_(i + 1), v, v.naermest(411, 200 + felt).s - d, 12, { v: d < 20 ? 0 : 12, porter: [{ s: v.naermest(410.6, 200 + felt).s, stengt }] })
        })
        en('motlys', s > steder.lyskryss - 40, () => {
            const b = linje([400 - felt, 375], [400 - felt, -58]), port = { s: b.naermest(400 - felt, 211).s, stengt: () => lys.ns !== 'gronn' }
            for (const [i, d] of [30, 38].entries()) sett(bil_(i), b, port.s - d, 12, { porter: [port] })
        })
        en('syklist', s > steder.lyskryss + 1, () => { if (utfall.syklist !== 'tomt') syklist = sett('syklist', linje([402.5, 255], [402.5, 345, 4], [416, 345]), 8, 5.2, { aks: 1.2 }) })
        en('motsykkel', s > steder.syklist + 4, () => {
            const b = new Bane([...gjennom('n', 's'), [400 - felt, -58]])
            for (const d of [2, 26, 48]) sett(bil_(d), b, 122 - d, 12, { porter: [{ s: b.naermest(400 - felt, 211).s, stengt: () => lys.ns !== 'gronn' }] })
        })
        en('rundkjoring', s > steder.rundkjoring - 66, () => {
            if (utfall.rundkjoring === 'tomt') return
            const inn = new Bane([[400 - felt, 580], ...gjennom('n', 'o'), [590, 440 - felt]])
            const a = motes(viRund, inn, 'hatch', 78, 8.2, .3)
            if (utfall.rundkjoring !== 'en') etter(viRund, a, 17)
            if (utfall.rundkjoring === 'ko') etter(viRund, a, 36)
        })
        // Bilen foran på Elveveien bremser plutselig, og svinger av i neste kryss.
        en('foran', s > steder.avkjoring + 4, () => {
            if (utfall.foran !== 'tomt') foran = sett('hatch', linje([345, 440 + felt], [-100 - felt, 440 + felt, 8], [-100 - felt, 200 + felt, 7], [-619, 200 + felt]), 22, 11.6 * k.fore.trygg, { v: 9, farge: 0x8f1d1d })
        })
        en('elveveien', s > steder.avkjoring + 30, () => { const b = linje([-60, 440 - felt], [345, 440 - felt]); for (const [i, d] of [150, 110, 10].entries()) sett(bil_(i + 1), b, d, 12.5) })
        en('bremser', !!foran && utfall.foran === 'bremser' && s > steder.bremser, () => { bremset = k.t; foran!.maal = 0 })
        en('videre', bremset >= 0 && k.t - bremset > 4.2, () => { foran!.maal = 11.6 * k.fore.trygg })
        en('hoyresykkel', s > steder.kryss - 58, () => {
            if (utfall.kryss === 'bil') Object.assign(viSyklist, { tittel: 'Du overså høyreregelen', forklaring: 'Krysset har verken skilt, lys eller vikelinje. Da har du vikeplikt for kjøretøy fra høyre, også når du skal rett fram.' })
            fraHoyre(k, viSyklist, utfall.kryss, { bil: linje([-100 - felt, 640], [-100 - felt, 200 + felt, 7], [-619, 200 + felt]), sykkel: linje([-104, 640], [-104, 214]), avstand: 48, fart: 8, forsprang: .4, sted: 'i krysset ved Skoleveien' })
        })
        en('hinder', s > steder.hinder - 52, () => {
            if (utfall.hinder === 'tomt') return
            const b = linje([-260 + felt, 215], [-260 + felt, 440 - felt, 7.5], [338, 440 - felt])
            const a = motes(viHinder, b, 'elbil', 92, 8.6, .4)
            if (utfall.hinder !== 'en') etter(viHinder, a, 17)
            if (utfall.hinder === 'ko') etter(viHinder, a, 36)
        })
        en('sjo', s > steder.svingSjo - 50, () => {
            if (utfall.sjo === 'tomt') return
            const b = linje([-260 - felt, 558], [-260 - felt, 200 + felt, 7], [-619, 200 + felt])
            const a: Aktor = motes(viSjo, b, 'hatch', 47, 8, .4, { porter: [stanserVed(() => a, b.naermest(-260 - felt, 205.4).s)] })
        })
        en('stopp', s > steder.stopp - 58, () => {
            const v = linje([20, 200 + felt], [-619, 200 + felt]), o = linje([-600, 200 - felt], [380, 200 - felt])
            const u = utfall.stopp
            if (u === 'begge' || u === 'hoyre') etter(viStopp, motes(viStopp, o, 'vogn', 110, 13, .6), 34)
            if (u === 'begge' || u === 'venstre') etter(viStopp, motes(viStopp, v, 'hatch', 120, 13, u === 'begge' ? 2.6 : .6), 30)
        })
        en('skoleveien', s > steder.stopp + 20, () => {
            const b = linje([-100 - felt, 300], [-100 - felt, 200 + felt, 7], [-619, 200 + felt])
            sett('vogn', b, 40, 8, { porter: [{ s: b.naermest(-100 - felt, 207).s, stengt: () => bil.s < pa(-84, 200 - felt) }] })
        })
        en('motgranveien', s > steder.granveien - 70, () => { const b = linje([380, 200 + felt], [-619, 200 + felt]); for (const d of [0, 30]) sett(bil_(d), b, 300 - d, 13) })
        en('rygger', k.front() > steder.rygger - 28, () => { if (utfall.rygger === 'rygger') rygger = sett('hatch', ryggebane, 0, 2, { v: 2, folger: false, rygger: true, farge: 0x33566f }) })
        if (rygger && !rygger.slutt && rygger.s > ryggebane.lengde - .4) {
            // Ferdig rygget. Bilen kjører videre foran deg og svinger av i krysset.
            rygger.slutt = true
            const b = linje([-felt, 160], [-felt, 110 + felt, 7], [-118, 110 + felt])
            sett('hatch', b, 0, 8, { v: 0, aks: 1.5, farge: rygger.farge })
        }
        en('bjorkeveien', s > steder.bjorkeveien - 38, () => fraHoyre(k, viHoyre, utfall.hoyre, { bil: linje([-118, 110 - felt], [118, 110 - felt]), sykkel: linje([-118, 109 - felt], [118, 109 - felt]), type: 'vogn', avstand: 44, fart: 7.8, forsprang: .5, sted: 'i Bjørkeveien' }))
    }

    const felles = samle(
        // Kommer rett gjennom rundkjøringen og svinger av ved Skoleveien.
        bakbil(k, {
            id: 'elv', utfall: utfall.bakelv, fra: steder.avkjoring + 18, bane: () => new Bane([[590, 440 + felt], ...gjennom('o', 'v'), ...avrundet([[338, 440 + felt], [-100 + felt, 440 + felt, 9], [-100 + felt, 690]])]), start: b => b.naermest(462, 440 + felt).s,
            porter: b => [{ s: b.naermest(...armpunkt('o', 16.2, 3.4)).s, stengt: () => !friVei(k, b, armpunkt('o', 9.7, 5.2), 3) }], blink: { side: 'h', fra: 635, til: 692 },
        }),
        // Kommer rett fram på Sjøveien etter at du har svingt, og tar til høyre ved stoppskiltet.
        bakbil(k, {
            id: 'by', utfall: utfall.bakby, fra: steder.svingSjo + 22, bane: () => linje([-260 - felt, 558], [-260 - felt, 200 + felt, 7], [-619, 200 + felt]), start: b => b.naermest(-260 - felt, bil.y + 72).s,
            porter: b => { const s = b.naermest(-260 - felt, 205.4).s; return [stanserVed(() => k.aktorer.find(a => a.bane === b)!, s), { s, stengt: () => !friVei(k, b, [-268, 200 + felt]) }] }, blink: { side: 'h', fra: 310, til: 366 },
        }),
        lyset, stopp, fartshump(k, steder.hump), ...utfall.rygger === 'ball' ? [ballOgBarn(k, { s: pa(-felt, 150), midt: 0, y: 150, fra: 'h' })] : [], blikksjekk(k, { id: 'rundkjoring', linje: viRund.linje, ...rundtBlikk }),
        avstandTil(k, {
            id: 'syklistavstand', hvem: () => syklist, aktiv: () => !!syklist && syklist.y < 340, sekunder: 1, tittel: 'Du lå for tett på syklisten',
            forklaring: 'En syklist kan svinge ut for et hull eller en kum. Hold god avstand, og kjør forbi først når du kan gi minst halvannen meter klaring.', bra: 'Du holdt god avstand til syklisten.',
        }),
        avstandTil(k, {
            id: 'bilavstand', hvem: () => foran, aktiv: () => utfall.foran === 'jevn' ? bil.s < steder.kryss - 120 : bremset < 0 || k.t - bremset < 6, sekunder: 1, tittel: 'Du lå for tett da bilen foran bremset',
            forklaring: `${avstandsrad(k.fore)} Da rekker du å bremse rolig når bilen foran stanser uten forvarsel.`, bra: utfall.foran === 'jevn' ? 'Du holdt god avstand til bilen foran.' : 'Du holdt avstand da bilen foran bremset brått.',
        }),
        sperrer(k, {
            id: 'rygging', s: steder.rygger - 1, avstand: 6, maksFart: 18 / kmt, iVeien: () => !!rygger && !rygger.slutt && rygger.x > -8.6, tittel: 'Du bremset for sent for bilen som rygget ut',
            forklaring: 'Den som rygger, har vikeplikt, men sjåføren ser dårlig bakover. Senk farten når du ser en bil på vei ut fra en innkjørsel.', bra: 'Du var klar for bilen som rygget ut.', lenke: '/laeringsressurser/rygging-og-vending/',
        }),
        blikksjekk(k, { id: 'kryss', linje: steder.kryss - 5.2 - 1.5, blikk: 'h', ...hoyreregel }),
        blikksjekk(k, { id: 'bjorkeveien', linje: viHoyre.linje, blikk: 'h', ...hoyreregel }),
        blikksjekk(k, { id: 'hoyrestorgata', linje: viStopp.linje, blikk: 'h', tittel: 'Du så ikke til høyre før du svingte ut på Storgata', forklaring: 'Når du skal til venstre, kommer trafikken i feltet du skal inn i, fra høyre.' }),
        speilsjekk(k, { s: steder.rundkjoring - 25, fra: steder.iFelt }, { s: steder.granveien - 25, fra: steder.kryss }),
        stans(k, {
            slutt: steder.slutt, ingen: 'Det var lovlige plasser mellom krysset og skiltet for stans forbudt.',
            forbudt: () => {
                const foran = bil.y - forfra, bakre = bil.y + forfra
                return bakre > 95.7 ? 'Du stanset nærmere enn 5 meter fra krysset.' : foran < 22 ? 'Du stanset etter skiltet for stans forbudt. Forbudet gjelder på denne siden fram til neste kryss.' : null
            },
        }),
    )
    return {
        manus: () => { felles.manus(); manus() }, vurder: felles.vurder, stoppesteder: felles.stopp, manovrer, iFelt: steder.iFelt,
        stans: { fra: pa(-felt, 104), plass: pa(-felt, 76) },
        seTil: [{ s: viRund.linje - forfra, blikk: 'v' }, { s: steder.kryss - 5, blikk: 'h' }, { s: steder.stopp, blikk: 'h' }, { s: steder.bjorkeveien - 4, blikk: 'h' }],
        sakte: [{ s: steder.hump, v: 7 }], styrLys: lyset.styrLys,
        fortsettVed: o => o.id === 'rodt' ? lyset.fortsett : null,
    }
}

export const turBolig: Tur = {
    id: 'bolig', navn: 'Rundkjøring og boliggater', tekst: 'Lyskryss, rundkjøring, stoppskilt og høyreregel.',
    rute, startS, soner, instrukser, tips, antallBra: 12, lag, steder: utfallBolig,
}
