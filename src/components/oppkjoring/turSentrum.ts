import { Bane, bue } from './bane'
import { forfra, kmt, vikeLenke } from './felles'
import { felt, instrukser, pa, rute, soner, startS, steder, tips } from './loype'
import type { Steder } from './variant'
import { armpunkt, gjennom } from './rundkjoring'
import type { Aktor, Manover, Motor, Opplegg, Tur } from './simulering'
import { bakbil, ballOgBarn, blikksjekk, bussUt, fartshump, fraHoyre, gangfelt, hoyreregel, lyskryss, lysplan, rundtBlikk, samle, speilsjekk, stans, stanserVed, type Situasjon } from './situasjoner'

const manovrer: Manover[] = [
    { id: 'ut', s: steder.ut, slutt: steder.iFelt, blink: 'v', blikk: 'v', hva: 'før du kjørte ut fra kanten', blikkTekst: 'Se i speilet og over venstre skulder før du kjører ut. En bil eller syklist kan ligge i blindsonen.' },
    { id: 'storgata', s: steder.svingStorgata, slutt: steder.svingStorgata + 13, blink: 'h', blikk: 'v', hva: 'før høyresvingen ut på Storgata', blikkTekst: 'Se tydelig til venstre før du kjører inn på en vei der andre har forkjørsrett.' },
    { id: 'lyskryss', s: steder.lyskryss, slutt: steder.lyskryss + 14, blink: 'v', blikk: 'v', hva: 'før venstresvingen i lyskrysset', blikkTekst: 'Sjekk speilet og venstre side før du svinger. Noen kan være på vei forbi deg.' },
    { id: 'avkjoring', s: steder.avkjoring, slutt: steder.avkjoring + 13, blink: 'h', hva: 'før du kjørte ut av rundkjøringen', blikkTekst: '' },
    { id: 'skolen', s: steder.svingSkolen, slutt: steder.svingSkolen + 14, blink: 'v', blikk: 'v', hva: 'før venstresvingen inn på Skoleveien', blikkTekst: 'Sjekk speilet og venstre side før du svinger. Noen kan være på vei forbi deg.' },
    { id: 'park', s: steder.svingPark, slutt: steder.svingPark + 12, blink: 'h', blikk: 'h', hva: 'før høyresvingen inn i Parkveien', blikkTekst: 'Du svingte over et sykkelfelt. Se i høyre speil og over høyre skulder før du svinger.' },
    { id: 'sjo', s: steder.svingSjo, slutt: steder.svingSjo + 14, blink: 'v', blikk: 'h', hva: 'før venstresvingen i enden av Parkveien', blikkTekst: 'Krysset har ingen skilt. Da gjelder høyreregelen, så du må se til høyre.' },
    { id: 'stopp', s: steder.stopp, slutt: steder.stopp + 12, blink: 'h', blikk: 'v', hva: 'før høyresvingen ved stoppskiltet', blikkTekst: 'Se til venstre etter trafikk på veien du skal inn på.' },
]

// Det første utfallet er standard. Tallet er hvor mye ros en trygg fører får.
const utfallSentrum: Steder = {
    ut: { navn: 'Ut fra kanten', utfall: { to: ['To biler bakfra', 1], en: ['Én bil bakfra', 1], syklist: ['Syklist bakfra', 1], tomt: ['Ingen', 1] } },
    hoyre: { navn: 'Høyreregelen i Bjørkeveien', utfall: { bil: ['Bil fra høyre', 1], to: ['To biler fra høyre', 1], syklist: ['Syklist fra høyre', 1], tomt: ['Ingen', 1] } },
    storgata: { navn: 'Ut på Storgata', utfall: { to: ['Tre biler', 1], en: ['Én bil', 1], tomt: ['Ingen', 1] } },
    gangfelt: { navn: 'Gangfeltet', utfall: { hoyre: ['Fotgjenger fra høyre', 1], venstre: ['Fotgjenger fra venstre', 1], barn: ['To barn', 1], venter: ['En som venter på kanten', 1], tomt: ['Ingen', 0] } },
    buss: { navn: 'Bussholdeplassen', utfall: { ut: ['Bussen blinker seg ut', 1], star: ['Bussen blir stående', 0], tomt: ['Ingen buss', 0] } },
    lys: { navn: 'Lyskrysset', utfall: { rodt: ['Rødt', 1], skifter: ['Grønt som skifter', 1], gront: ['Grønt', 0] } },
    rundkjoring: { navn: 'Rundkjøringen', utfall: { to: ['To biler', 1], en: ['Én bil', 1], ko: ['Tre biler', 1], tomt: ['Ingen', 1] } },
    elg: { navn: 'Elgskiltet', utfall: { hoyre: ['Elg fra høyre', 1], venstre: ['Elg fra venstre', 1], to: ['To elger', 1], tomt: ['Ingen elg', 0] } },
    landevei: { navn: 'Venstresving fra landeveien', utfall: { to: ['To møtende', 1], en: ['Én møtende', 1], tomt: ['Ingen møtende', 0] } },
    ball: { navn: 'Skoleveien', utfall: { hoyre: ['Ball fra høyre', 1], venstre: ['Ball fra venstre', 1], tomt: ['Ingen ball', 0] } },
    syklist: { navn: 'Høyresving over sykkelfeltet', utfall: { syklist: ['Syklist i blindsonen', 1], tomt: ['Ingen', 1] } },
    sjo: { navn: 'Enden av Parkveien', utfall: { tomt: ['Ingen', 1], bil: ['Bil fra høyre', 1] } },
    stopp: { navn: 'Stoppskiltet', utfall: { to: ['To biler', 1], en: ['Én bil', 1], ko: ['Tre biler', 1], tomt: ['Ingen', 1] } },
    bakby: { navn: 'Bak deg på Storgata', bak: true, utfall: { bil: ['En bil bak deg', 0], ingen: ['Ingen bil bak', 0] } },
    bakland: { navn: 'Bak deg på landeveien', bak: true, utfall: { tett: ['En bil tett bak deg', 0], bil: ['En bil bak deg', 0], ingen: ['Ingen bil bak', 0] } },
}

function lag(k: Motor): Opplegg {
    const { bil, front, en, noter, ros, sett, linje, bil_, nyttVikested, motes, etter, utlost, rapportert, lys, utfall } = k
    const lyset = lyskryss(k, { s: steder.lyskryss - 4.6, akse: 'ov', ...lysplan(utfall.lys, 0, k.fore.meter) })
    // Fotgjengeren kan komme fra begge sider, vente på kanten eller ikke være der.
    const nordfra = utfall.gangfelt === 'venstre'
    const gaaende: Situasjon & { stengt: () => boolean } = utfall.gangfelt === 'tomt' ? { stengt: () => false } : gangfelt(k, {
        id: 'gangfelt', s: steder.gangfelt, start: 38, bane: new Bane(nordfra ? [[90, 206.2], [90, 195.2]] : [[90, 195.4], [90, 206.2]], 0),
        sperrer: nordfra ? a => a.y > 196 : a => a.y < 200.7, iVeien: nordfra ? a => a.y < 200.5 && a.y > 196 : a => a.y > 196, venter: utfall.gangfelt === 'venter',
        ...utfall.gangfelt === 'barn' && { type: 'barn' as const, antall: 2, fart: 1.6, farge: 0x2f7fb5 },
        bra: utfall.gangfelt === 'barn' ? 'Du stanset for barna i gangfeltet.' : utfall.gangfelt === 'venter' ? 'Du slapp fram den som ventet ved gangfeltet.' : 'Du stanset for fotgjengeren i gangfeltet.',
    })

    // Elgen krysser fra høyre eller venstre, og av og til kommer det en til etter den første.
    const fraVenstre = utfall.elg === 'venstre'
    let elgTid = 0
    const elger = Array.from({ length: utfall.elg === 'tomt' ? 0 : utfall.elg === 'to' ? 2 : 1 }, (_, i) => sett('elg', new Bane(fraVenstre ? [[119, 693], [121, 726]] : [[121 + i * 3, 709.5 + i], [119 + i * 3, 676]], 0), 0, 1.75 + i * .15, { v: 0, venter: () => !utlost.has('elg') || k.t < elgTid + i * 2.4 }))

    const viUt = nyttVikested({
        id: 'ut', tomt: { blikk: ['v'], bra: 'Du så deg godt rundt før du kjørte ut fra kanten, selv om det var tomt.' }, linje: steder.ut + forfra, punkt: [felt, 12], trygt: 3.4, farlig: 1.4,
        tittel: 'Du kjørte ut foran en bil', forklaring: 'Når du kjører ut fra kanten, har du vikeplikt for trafikken i kjørefeltet. Vent til bilen har passert.', lenke: vikeLenke, bra: 'Du kjørte ut fra kanten uten å hindre noen.',
    })
    const viHoyre = nyttVikested({
        id: 'hoyre', tomt: { blikk: ['h'], bra: 'Du så til høyre i Bjørkeveien, selv om ingen kom.' }, linje: steder.bjorkeveien - 5.2, punkt: [felt, 110 + felt], trygt: 3.2, farlig: 1.7,
        tittel: 'Du overså høyreregelen', forklaring: 'Krysset har verken skilt, lys eller vikelinje. Da har du vikeplikt for kjøretøy fra høyre, også når du skal rett fram.', lenke: vikeLenke, bra: 'Du fulgte høyreregelen i krysset uten skilt.',
    })
    const viStorgata = nyttVikested({
        id: 'storgata', tomt: { blikk: ['v'], bra: 'Du så til venstre før du kjørte ut på Storgata, selv om det var fritt.' }, linje: pa(felt, 194.8), punkt: [7, 200 - felt], trygt: 3.6, farlig: 1.8,
        tittel: 'Du kjørte ut foran trafikk med forkjørsrett', forklaring: 'Vikepliktskiltet betyr at du må vente på trafikken på Storgata. Lukene må være så store at ingen trenger å bremse for deg.', lenke: vikeLenke, bra: 'Du fant en trygg luke ved vikepliktskiltet.',
    })
    const viVenstre = nyttVikested({
        id: 'venstresving', linje: pa(398.3, 199.3), punkt: [400 + felt, 200 + felt], trygt: 3, farlig: 1.5,
        tittel: 'Du svingte foran møtende trafikk', forklaring: 'Grønt lys gir deg lov til å kjøre inn i krysset, men når du svinger til venstre, må du fortsatt vente på møtende som skal rett fram.', lenke: vikeLenke, bra: 'Du svingte til venstre på grønt uten å hindre møtende.',
    })
    const viRundkjoring = nyttVikested({
        id: 'rundkjoring', tomt: { blikk: ['v'], bra: 'Du så til venstre før rundkjøringen, selv om den var tom.' }, linje: pa(...armpunkt('s', 16.1, 3.4)), punkt: armpunkt('s', 9.7, 5.2), trygt: 2.8, farlig: 1.4,
        tittel: 'Du kjørte inn foran en bil i rundkjøringen', forklaring: 'Skiltet ved innkjøringen gir deg vikeplikt for trafikken som allerede er i rundkjøringen. Den kommer fra venstre.', lenke: '/laeringsressurser/vikeplikt/', bra: 'Du kjørte inn i rundkjøringen uten å hindre noen.',
    })
    const viSjo = nyttVikested({
        id: 'sjo', linje: pa(-253.4, 440 + felt), punkt: [-260 - felt, 440 + felt], trygt: 3.2, farlig: 1.6, tomt: { blikk: ['h'], bra: 'Du så til høyre i enden av Parkveien, selv om ingen kom.' },
        tittel: 'Du overså høyreregelen', forklaring: 'Også i enden av en vei gjelder høyreregelen når det ikke er skilt. Bilen fra høyre skal fram før deg.', lenke: vikeLenke, bra: 'Du slapp fram bilen fra høyre i enden av Parkveien.',
    })
    const viLandevei = nyttVikested({
        id: 'landevei', linje: pa(-99.3, 700.7), punkt: [-100 - felt, 700 - felt], trygt: 3.6, farlig: 1.8,
        tittel: 'Du svingte foran møtende bil', forklaring: 'Den som svinger til venstre, må vente på møtende trafikk. I høy fart er bilen framme raskere enn mange tror.', lenke: vikeLenke, bra: 'Du svingte av landeveien uten å hindre møtende.',
    })
    const viSyklist = nyttVikested({
        id: 'syklist', tomt: { blikk: ['h'], bra: 'Du sjekket blindsonen før høyresvingen, selv om ingen var der.' }, linje: pa(-101.9, 444.4), punkt: [-104, 440 + felt], trygt: 2.6, farlig: 1.3,
        tittel: 'Du svingte foran syklisten', forklaring: 'Når du svinger til høyre, har du vikeplikt for syklister som skal rett fram. De kan ligge i blindsonen, så se over høyre skulder før du svinger.', lenke: vikeLenke, bra: 'Du svingte til høyre uten å hindre syklisten.',
    })
    const viStopp = nyttVikested({
        id: 'stopp', tomt: { blikk: ['v'], bra: 'Du stanset helt ved stoppskiltet, selv om veien var fri.' }, linje: pa(-260 - felt, 203.4), punkt: [-268, 200 + felt], trygt: 3.6, farlig: 1.8,
        tittel: 'Du kjørte ut foran en bil', forklaring: 'Etter at du har stanset ved stoppskiltet, har du vikeplikt for trafikken fra begge sider på veien du skal inn på.', lenke: vikeLenke, bra: 'Du stanset helt og ventet på en trygg luke ved stoppskiltet.', stille: () => !harStanset,
    })

    let harStanset = false, toppfart80 = 0
    const stopplinjeStopp = viStopp.linje - 1.2

    const vestover = linje([400, 200 + felt], [-620, 200 + felt])
    const stoppForGaaende = (b: Bane, x: number, y: number) => ({ s: b.naermest(x, y).s, stengt: gaaende.stengt })

    function manus() {
        const s = bil.s
        // Trafikk bakfra idet du gjør deg klar til å kjøre ut
        en('bakfra', k.t > 9 || bil.blink === 'v' || bil.v > .2, () => {
            const b = linje([felt, -85], [felt, 110 - felt, 7], [120, 110 - felt])
            if (utfall.ut === 'tomt') return
            if (utfall.ut === 'syklist') { viUt.aktorer.push(sett('syklist', linje([2.9, -85], [2.9, 106, 6], [120, 106]), 49, 5.6)); viUt.aktiv = true; return }
            const a = sett('elbil', b, 56, 8.3); viUt.aktorer.push(a); viUt.aktiv = true
            if (utfall.ut === 'to') etter(viUt, a, 24)
        })
        en('hoyre', s > steder.bjorkeveien - 48, () => fraHoyre(k, viHoyre, utfall.hoyre, { bil: linje([95, 110 + felt], [-120, 110 + felt]), sykkel: linje([95, 111 + felt], [-120, 111 + felt]), avstand: 46, fart: 7.8, forsprang: .5, sted: 'i Bjørkeveien' }))
        en('storgata', s > steder.svingStorgata - 62, () => {
            if (utfall.storgata === 'tomt') return
            const b = linje([-160, 200 - felt], [390, 200 - felt])
            const a = motes(viStorgata, b, 'vogn', 95, 13, .1, { porter: [stoppForGaaende(b, 86, 200 - felt)] })
            if (utfall.storgata === 'to') { etter(viStorgata, a, 38, { porter: a.porter }); etter(viStorgata, a, 62, { porter: a.porter }) }
        })
        en('motvest', s > steder.gangfelt - 30, () => [0, 26, 75].forEach((d, i) => sett(bil_(i), vestover, 175 - d, 13, { porter: [stoppForGaaende(vestover, 94, 200 + felt)] })))
        en('kryssende', s > steder.lyskryss - 95, () => {
            const n = new Bane([[400 + felt, 60], ...gjennom('s', 'o'), [590, 440 - felt]]), so = linje([400 - felt, 395], [400 - felt, 40])
            const stengt = () => lys.ns !== 'gronn'
            sett('hatch', n, 62, 12, { porter: [{ s: n.naermest(400 + felt, 188).s, stengt }] })
            sett('vogn', n, 34, 12, { porter: [{ s: n.naermest(400 + felt, 188).s, stengt }] })
            sett('elbil', so, 98, 12, { porter: [{ s: so.naermest(400 - felt, 211).s, stengt }] })
        })
        en('motende', s > steder.lyskryss - 80, () => {
            const b = linje([600, 200 + felt], [-620, 200 + felt]), port = { s: b.naermest(410.5, 200 + felt).s, stengt: () => lys.ov !== 'gronn' }
            if (utfall.lys === 'gront') { const a = motes(viVenstre, b, 'vogn', 130, 12, .3, { porter: [port] }); etter(viVenstre, a, 24, { porter: [port] }); return }
            // På rødt står de alt og venter. Skifter lyset, er de fortsatt på vei fram til det.
            const ko = utfall.lys === 'rodt' ? [0, 7.5, 60] : [66, 75, 118]
            ko.forEach((d, i) => viVenstre.aktorer.push(sett(bil_(i), b, port.s - 3 - d, 12, { v: d < 20 ? 0 : 12, porter: [port] })))
            viVenstre.aktiv = true
        })
        en('sorover', s > steder.lyskryss + 30, () => {
            const b = new Bane([...gjennom('n', 's'), [400 - felt, 40]]), nar = b.naermest(400 - felt, 385).s, p = [{ s: b.naermest(400 - felt, 211).s, stengt: () => lys.ns !== 'gronn' }]
            sett('hatch', b, nar + 13, 12, { porter: p }); sett('vogn', b, nar - 22, 12, { porter: p })
        })
        en('rundkjoring', s > steder.rundkjoring - 70, () => {
            if (utfall.rundkjoring === 'tomt') return
            const inn = new Bane([[240, 440 - felt], ...gjennom('v', 'o'), [590, 440 - felt]])
            const nordfra = sett('vogn', new Bane([[400 - felt, 505], ...gjennom('n', 's'), [400 - felt, 215]]), 0, 8)
            // Bilene fra vest har også vikeplikt for den som alt er i rundkjøringen.
            const fra = nordfra.bane.naermest(...armpunkt('n', 18, 3)).s, til = nordfra.bane.naermest(...armpunkt('v', 7.5, 8)).s
            const porter = [{ s: inn.naermest(...armpunkt('v', 16.2, 3.4)).s, stengt: () => !nordfra.slutt && nordfra.s > fra && nordfra.s < til }]
            const a = motes(viRundkjoring, inn, 'hatch', 75, 8.2, .2, { porter })
            if (utfall.rundkjoring === 'en') return
            const b = etter(viRundkjoring, a, 17, { porter })
            if (utfall.rundkjoring === 'ko') etter(viRundkjoring, b, 17, { porter })
        })
        en('landevei', s > steder.landevei + 25, () => {
            const b = new Bane([[-400, 700 - felt], [300, 700 - felt], ...bue(300, 600, 100 - felt, 90, 0), ...gjennom('n', 'v'), [-60, 440 + felt]])
            for (const d of [0, 34, 150]) sett(bil_(d), b, 700 - d, 20)
        })
        en('elg', front() > steder.elg - 98 - k.fore.meter, () => { elgTid = k.t })
        elger.forEach((e, i) => { if (e.s === 0 && !e.venter!()) e.v = 1.75 + i * .15 })
        en('motlandevei', s > steder.svingSkolen - 95, () => {
            if (utfall.landevei === 'tomt') return
            const a = motes(viLandevei, linje([-410, 700 - felt], [300, 700 - felt]), 'elbil', 140, 16, .3)
            if (utfall.landevei === 'to') etter(viLandevei, a, 27)
        })
        en('syklist', s > steder.svingPark - 62, () => {
            const b = linje([-104, 640], [-104, 250])
            if (utfall.syklist === 'tomt') return
            const a = sett('syklist', b, b.naermest(bil.x, bil.y).s - 4, 5.2)
            viSyklist.aktorer.push(a); viSyklist.aktiv = true
        })
        en('sjo', s > steder.svingSjo - 50, () => {
            const b = linje([-260 - felt, 558], [-260 - felt, 200 + felt, 7], [-619, 200 + felt])
            // Bilen har stoppskilt den også, og venter på trafikken på Storgata.
            const stopp = b.naermest(-260 - felt, 205.4).s, trafikk = () => k.aktorer.some(a => !a.slutt && a.lengde > 1.5 && Math.abs(a.y - 200 - felt) < 1 && a.x > -272 && a.x < -205)
            const mer: Partial<Aktor> = { porter: [stanserVed(() => viSjo.aktorer[0], stopp), { s: stopp, stengt: trafikk }] }
            fraHoyre(k, viSjo, utfall.sjo, { bil: b, avstand: 47, fart: 8, forsprang: .4, mer, sted: 'i enden av Parkveien' })
        })
        en('stopp', s > steder.stopp - 60, () => {
            if (utfall.stopp === 'tomt') return
            const a = motes(viStopp, linje([-80, 200 + felt], [-620, 200 + felt]), 'hatch', 110, 13, .4)
            if (utfall.stopp !== 'en') etter(viStopp, a, 34)
            if (utfall.stopp === 'ko') etter(viStopp, a, 62)
        })
        en('motost', s > steder.storgataVest - 5, () => {
            const b = linje([-560, 200 - felt], [380, 200 - felt])
            for (const d of [0, 45, 70]) sett(bil_(d), b, 130 - d, 13)
        })
        // Syklisten legger seg skrått bak bilen fram til svingen, der blindsonen er.
        const syklist = viSyklist.aktorer[0]
        if (syklist && !syklist.slutt) {
            const igjen = viSyklist.linje - front()
            syklist.maal = igjen > 13 ? Math.max(2.5, Math.min(8.4, bil.v + (syklist.y - (bil.y + 5.2)) * .5)) : 5.2
        }
    }

    const felles = samle(
        bakbil(k, {
            id: 'by', utfall: utfall.bakby, fra: pa(40, 200 - felt), bane: () => linje([-300, 200 - felt], [300 - felt, 200 - felt, 9], [300 - felt, 40]), start: b => b.naermest(bil.x - 115, 200 - felt).s,
            porter: b => [stoppForGaaende(b, 86, 200 - felt)], blink: { side: 'h', fra: 545, til: 608 },
        }),
        // Kjører rett fram på landeveien når du svinger inn på Skoleveien.
        bakbil(k, {
            id: 'land', utfall: utfall.bakland, fra: steder.landevei + 125, bane: () => new Bane([[400 + felt, 470], [400 + felt, 600], ...bue(300, 600, 100 + felt, 0, 90), [300, 700 + felt], [-410, 700 + felt]]),
            start: () => bil.s - 110 - steder.landevei,
        }),
        gaaende, lyset, bussUt(k, { s: steder.buss, bane: linje([168, 195.1], [181, 195.1], [201, 200 - felt], [300 - felt, 200 - felt, 9], [300 - felt, 40]), fart: 11.5, svinger: [95, 148], utfall: utfall.buss }), fartshump(k, steder.hump), ...utfall.ball === 'tomt' ? [] : [ballOgBarn(k, { s: steder.ball, midt: -100, y: 560, fra: utfall.ball === 'venstre' ? 'v' : 'h' })], blikksjekk(k, { id: 'hoyre', linje: viHoyre.linje, blikk: 'h', ...hoyreregel }), blikksjekk(k, { id: 'rundkjoring', linje: viRundkjoring.linje, ...rundtBlikk }),
        speilsjekk(k, { s: steder.rundkjoring - 25, fra: steder.svingStorgata }, { s: steder.svingSkolen - 45, fra: steder.landevei }),
        stans(k, {
            slutt: steder.slutt, ingen: 'Det var lovlige plasser både før og etter bussholdeplassen.',
            forbudt: () => { const foran = bil.x - forfra, bakre = bil.x + forfra; return bakre > -274.5 ? 'Du stanset nærmere enn 5 meter fra krysset.' : foran < -343 && bakre > -352 ? 'Du stanset på eller nærmere enn 5 meter foran gangfeltet.' : foran < -400 && foran > -440 || bakre < -400 && bakre > -440 ? 'Du stanset nærmere enn 20 meter fra skiltet for bussholdeplass.' : null },
        }),
    )
    function vurder() {
        felles.vurder()
        const f = front(), bak = bil.s - forfra
        // Elg
        const elgIVeien = utlost.has('elg') && elger.some(e => e.y < 706 && e.y > (fraVenstre ? 698.4 : 697.4))
        if (elgIVeien && Math.abs(f - steder.elg) < 5 && bil.v * kmt > 35) noter({ id: 'elg', tema: 'hensyn', alvor: 'kritisk', tittel: 'Du bremset for sent for elgen', forklaring: 'Fareskiltet varslet om elg. Senk farten når du ser et dyr ved veien. Det kan gå ut når som helst.' })
        en('elgok', bak > steder.elg + 1, () => { if (elger.length && !rapportert.has('elg')) ros(elger.length > 1 ? 'Du ventet til begge elgene var over veien.' : 'Du reagerte i tide på elgen.') })
        // Stoppskilt
        if (f > stopplinjeStopp - 5 && f < stopplinjeStopp + .6 && bil.v < .12) harStanset = true
        en('stoppskilt', f > stopplinjeStopp + .6, () => {
            if (!harStanset) noter({ id: 'stoppskilt', tema: 'vikeplikt', alvor: 'alvorlig', tittel: 'Du stanset ikke helt ved stoppskiltet', forklaring: 'Ved skilt 204 må bilen stå helt stille før du kjører inn i krysset, selv om veien er fri.', lenke: '/trafikkskilt/vikeplikt-og-forkjorsskilt/stopp/' })
        })
        if (bil.s > steder.landevei + 60 && bil.s < steder.elg - 95 - k.fore.meter) toppfart80 = Math.max(toppfart80, bil.v * kmt)
        en('80', bil.s > steder.elg - 90, () => {
            if (toppfart80 < (k.fore.grep === 1 ? 62 : k.fore.trygg * 80 - 20)) noter({ id: 'sakte', tema: 'fart', alvor: 'merknad', tittel: 'Du kjørte sakte i 80-sonen', forklaring: k.fore.grep === 1 ? 'God flyt er også en del av vurderingen. Er veien oversiktlig og tørr, bør du tilpasse deg trafikkrytmen.' : 'Du skal senke farten når veien er glatt, men unødig lav fart kan friste andre til farlige forbikjøringer.' })
            else ros('Du tilpasset farten på landeveien.')
        })
    }
    function stoppesteder() {
        const ut = felles.stopp()
        if (utlost.has('elg') && elger.some(e => fraVenstre ? e.y < 706.5 : e.y > 697) && front() < steder.elg) ut.push(steder.elg - 9)
        if (!harStanset && front() < stopplinjeStopp + .6) ut.push(stopplinjeStopp)
        return ut
    }
    return {
        manus: () => { felles.manus(); manus() }, vurder, stoppesteder, manovrer, iFelt: steder.iFelt, stans: { fra: steder.storgataVest, plass: pa(-320, 200 + felt) },
        seTil: [{ s: steder.bjorkeveien, blikk: 'h' }, { s: viRundkjoring.linje - forfra, blikk: 'v' }], sakte: [{ s: steder.hump, v: 7 }], styrLys: lyset.styrLys,
        fortsettVed: o => o.id === 'rodt' ? lyset.fortsett : o.id === 'gangfelt' ? bil.s - 3 : null,
    }
}

export const turSentrum: Tur = {
    id: 'sentrum', navn: 'Byen og landeveien', tekst: 'Vikepliktskilt, lyskryss, rundkjøring og elgfare.',
    rute, startS, soner, instrukser, tips, antallBra: 16, lag, steder: utfallSentrum,
}
