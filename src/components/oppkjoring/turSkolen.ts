import { avrundet, Bane, bue, type Punkt } from './bane'
import { forfra, vikeLenke } from './felles'
import type { Steder } from './variant'
import { felt, lagSkilt, ost, vest, type Sone } from './loype'
import { armpunkt, feltVed, gjennom } from './rundkjoring'
import type { Aktor, Instruks, Manover, Motor, Opplegg, Tips, Tur } from './simulering'
import { ambulanse, bakbil, ballOgBarn, blikksjekk, bussUt, fraHoyre, friVei, gangfelt, hoyreregel, samle, speilsjekk, sperrer, stans } from './situasjoner'

// Fra Storgata forbi skolen, ut på landeveien med veiarbeid, og tilbake på Elveveien.
const forbiArbeid: Punkt[] = avrundet([[-90, 700 - felt], [106, 700 - felt, 45], [122, 701.5, 45], [172, 701.5, 45], [189, 700 - felt, 45], [300, 700 - felt]])
// Varebilen som står i sykkelfeltet på Skoleveien. Ruta går litt ut fra den, men holder seg i eget felt.
const levering = 330
const rute = new Bane([
    ...avrundet([[-566, 195.3], [-554, 195.3], [-539, 200 - felt], [-100 + felt, 200 - felt, 8], [-100 + felt, levering - 24, 45], [-99.1, levering - 11, 45], [-99.1, levering + 11, 45], [-100 + felt, levering + 24, 45], [-100 + felt, 700 - felt, 7.5], [-90, 700 - felt]]),
    ...forbiArbeid.slice(1),
    ...bue(300, 600, 100 - felt, 90, 0).slice(1),
    ...gjennom('n', 'v'),
    ...avrundet([[338, 440 + felt], [-100 - felt, 440 + felt, 8], [-100 - felt, 200 - felt, 8], [150, 200 - felt]]),
], 8)
const pa = (x: number, y: number) => rute.naermest(x, y).s
const startS = 9.5
export const stederSkolen = {
    ut: pa(-553.5, 195.5),
    iFelt: pa(-537, 200 - felt),
    ambulanse: pa(-470, 200 - felt),
    svingSkolen: pa(-106.4, 200 - felt),
    levering: pa(-99.1, levering - 5),
    // Måles litt før krysset, for ruta går gjennom det samme krysset to ganger.
    kryssNord: pa(-100 + felt, 425) + 15,
    barn: pa(-100 + felt, 606),
    landevei: pa(-100 + felt, 690.8),
    arbeid: pa(112, 698.6),
    arbeidSlutt: pa(188, 698.5),
    rundkjoring: pa(...armpunkt('n', 21, feltVed(21))),
    buss: pa(162, 440 + felt),
    kryssOst: pa(-93.6, 440 + felt),
    ball: pa(-100 - felt, 372),
    storgata: pa(-100 - felt, 206.4),
    paStorgata: pa(-88, 200 - felt),
    slutt: pa(76, 200 - felt),
}
const steder = stederSkolen

const soner: Sone[] = [
    { s: 0, grense: 50 },
    { s: pa(-100 + felt, 217), grense: 30 },
    { s: steder.landevei + 10, grense: 50 },
    { s: pa(196, 700 - felt), grense: 80 },
    { s: pa(400 - felt, 500), grense: 50 },
    { s: pa(-66, 440 + felt), grense: 30 },
    { s: pa(-100 - felt, 224), grense: 50 },
]
const instrukser: Instruks[] = [
    { s: 0, tekst: 'Da er vi klare. Kjør ut fra kanten når det er trygt.', kort: 'Kjør ut når det er trygt', pil: 'rett' },
    { s: pa(-528, 200 - felt), tekst: 'Følg Storgata rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(-205, 200 - felt), tekst: 'Ta til venstre i neste kryss, inn på Skoleveien.', kort: 'Til venstre i neste kryss', pil: 'venstre' },
    { s: pa(-100 + felt, 214), tekst: 'Følg veien rett fram, også i krysset lenger framme.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(-100 + felt, 626), tekst: 'Ta til høyre i enden av veien.', kort: 'Til høyre ut på landeveien', pil: 'hoyre' },
    { s: pa(-82, 700 - felt), tekst: 'Følg landeveien videre.', kort: 'Følg veien', pil: 'rett' },
    { s: pa(400 - felt, 575), tekst: 'Ta første avkjøring i rundkjøringen, til høyre.', kort: 'Til høyre, første avkjøring', pil: 'hoyre' },
    { s: pa(350, 440 + felt), tekst: 'Følg veien rett fram.', kort: 'Rett fram', pil: 'rett' },
    { s: pa(-12, 440 + felt), tekst: 'Ta til venstre i krysset foran.', kort: 'Til venstre i krysset', pil: 'venstre' },
    { s: pa(-100 - felt, 318), tekst: 'Ta til venstre i enden av veien, ut på Storgata.', kort: 'Til venstre ut på Storgata', pil: 'venstre' },
    { s: pa(-87, 200 - felt), tekst: 'Finn et sted på høyre side der det er lov å stanse, og stans der.', kort: 'Stans lovlig på høyre side', pil: 'stans' },
]
const tips: Tips[] = [
    { s: 0, tekst: 'Blink til venstre, se i speilet og over venstre skulder. Den som kjører ut fra kanten, må vente på trafikken.' },
    { s: steder.ambulanse + 14, tekst: 'Ambulanse bakfra. Blink til høyre, så legger bilen seg mot kanten. Senk farten til den har passert.', nar: u => u.ambulanse !== 'tomt' },
    { s: pa(-185, 200 - felt), tekst: 'Du skal til venstre. Vent på møtende trafikk.' },
    { s: pa(-100 + felt, levering - 58), tekst: 'En varebil sperrer sykkelfeltet. Kommer det en syklist, må den ut i ditt felt.' },
    { s: pa(-100 + felt, 396), tekst: 'Krysset foran har ingen skilt. Hvem har vikeplikt her?' },
    { s: pa(-100 + felt, 546), tekst: 'Skolen ligger foran deg. Senk farten, og se etter barn på begge sider av gangfeltet.' },
    { s: pa(-100 + felt, 652), tekst: 'Vikepliktskilt. Trafikken på landeveien kjører fort, så du trenger en stor luke.' },
    { s: pa(20, 700 - felt), tekst: 'Veiarbeid i ditt felt. Skiltet med rød og svart pil gir deg vikeplikt for møtende.' },
    { s: pa(400 - felt, 540), tekst: 'Første avkjøring er til høyre. Blink allerede før du kjører inn, og se til venstre.' },
    { s: pa(214, 440 + felt), tekst: 'Det står en buss på holdeplassen. Fartsgrensen er 50.', nar: u => u.buss !== 'tomt' },
    { s: pa(-32, 440 + felt), tekst: 'Samme kryss som i sted, men nå kommer du fra en annen kant. Se til høyre.' },
    { s: pa(-100 - felt, 262), tekst: 'Vikepliktskilt. Du skal krysse det ene feltet, så begge sider må være fri.' },
    { s: pa(-78, 200 - felt), tekst: 'Unngå 5 meter fra kryss og 5 meter før gangfelt.' },
]
const manovrer: Manover[] = [
    { id: 'ut', s: steder.ut, slutt: steder.iFelt, blink: 'v', blikk: 'v', hva: 'før du kjørte ut fra kanten', blikkTekst: 'Se i speilet og over venstre skulder før du kjører ut. En bil eller syklist kan ligge i blindsonen.' },
    { id: 'skolen', s: steder.svingSkolen, slutt: steder.svingSkolen + 13, blink: 'v', blikk: 'v', hva: 'før venstresvingen inn på Skoleveien', blikkTekst: 'Sjekk speilet og venstre side før du svinger. Noen kan være på vei forbi deg.' },
    { id: 'landevei', s: steder.landevei, slutt: steder.landevei + 13, blink: 'h', blikk: 'v', hva: 'før høyresvingen ut på landeveien', blikkTekst: 'Se tydelig til venstre før du kjører inn på en vei der andre har forkjørsrett.' },
    { id: 'rundkjoring', s: steder.rundkjoring, slutt: steder.rundkjoring + 22, blink: 'h', blikk: 'v', hva: 'før første avkjøring i rundkjøringen', blikkTekst: 'Trafikken i rundkjøringen kommer fra venstre. Se dit før du kjører inn.' },
    { id: 'kryssost', s: steder.kryssOst, slutt: steder.kryssOst + 13, blink: 'v', blikk: 'h', hva: 'før venstresvingen fra Elveveien', blikkTekst: 'Krysset har ingen skilt. Da gjelder høyreregelen, så du må se til høyre.' },
    { id: 'storgata', s: steder.storgata, slutt: steder.storgata + 13, blink: 'v', blikk: 'v', hva: 'før du svingte ut på Storgata', blikkTekst: 'Se til venstre etter trafikk på veien du skal krysse.' },
]

// Det første utfallet er standard. Tallet er hvor mye ros en trygg fører får.
const utfallSkolen: Steder = {
    ut: { navn: 'Ut fra kanten', utfall: { to: ['To biler bakfra', 1], en: ['Én bil bakfra', 1], tomt: ['Ingen', 1] } },
    ambulanse: { navn: 'Storgata', utfall: { bakfra: ['Ambulanse bakfra', 1], tomt: ['Ingen ambulanse', 0] } },
    motende: { navn: 'Venstresving inn på Skoleveien', utfall: { to: ['To møtende', 1], en: ['Én møtende', 1], ko: ['Tre møtende', 1], tomt: ['Ingen møtende', 0] } },
    levering: { navn: 'Varebilen i sykkelfeltet', utfall: { syklist: ['Syklist må rundt', 1], tomt: ['Ingen syklist', 0] } },
    kryssnord: { navn: 'Skoleveien krysser Elveveien', utfall: { tomt: ['Ingen', 1], bil: ['Bil fra høyre', 1], syklist: ['Syklist fra høyre', 1] } },
    barn: { navn: 'Gangfeltet ved skolen', utfall: { etternoler: ['Tre barn og en etternøler', 1], gruppe: ['Tre barn til skolen', 1], hjem: ['Tre barn fra skolen', 1], tomt: ['Ingen', 0] } },
    landevei: { navn: 'Ut på landeveien', utfall: { to: ['Tre biler', 1], en: ['Én bil', 1], tomt: ['Ingen', 1] } },
    arbeid: { navn: 'Veiarbeidet', utfall: { to: ['To møtende', 1], en: ['Én møtende', 1], ko: ['Tre møtende', 1], tomt: ['Ingen møtende', 0] } },
    rundkjoring: { navn: 'Rundkjøringen', utfall: { to: ['To biler', 1], en: ['Én bil', 1], ko: ['Tre biler', 1], tomt: ['Ingen', 1] } },
    buss: { navn: 'Holdeplassen på Elveveien', utfall: { ut: ['Bussen blinker seg ut', 1], star: ['Bussen blir stående', 0], tomt: ['Ingen buss', 0] } },
    hoyre: { navn: 'Tilbake i krysset uten skilt', utfall: { bil: ['Bil fra høyre', 1], to: ['To biler fra høyre', 1], syklist: ['Syklist fra høyre', 1], tomt: ['Ingen', 1] } },
    ball: { navn: 'Skoleveien tilbake', utfall: { hoyre: ['Ball fra høyre', 1], venstre: ['Ball fra venstre', 1], tomt: ['Ingen ball', 0] } },
    storgata: { navn: 'Venstresving ut på Storgata', utfall: { begge: ['Trafikk fra begge sider', 1], venstre: ['Trafikk fra venstre', 1], hoyre: ['Trafikk fra høyre', 1], tomt: ['Ingen', 1] } },
    bakby: { navn: 'Bak deg på Skoleveien', bak: true, utfall: { bil: ['En bil bak deg', 0], ingen: ['Ingen bil bak', 0] } },
    bakland: { navn: 'Bak deg på landeveien', bak: true, utfall: { tett: ['En bil tett bak deg', 0], bil: ['En bil bak deg', 0], ingen: ['Ingen bil bak', 0] } },
}

function lag(k: Motor): Opplegg {
    const { bil, en, sett, linje, bil_, nyttVikested, motes, etter, utfall } = k
    const viUt = nyttVikested({
        id: 'ut', tomt: { blikk: ['v'], bra: 'Du så deg godt rundt før du kjørte ut fra kanten, selv om det var tomt.' }, linje: steder.ut + forfra, punkt: [-545, 200 - felt], trygt: 3.2, farlig: 1.4,
        tittel: 'Du kjørte ut foran en bil', forklaring: 'Når du kjører ut fra kanten, har du vikeplikt for trafikken i kjørefeltet. Vent til bilen har passert.', lenke: vikeLenke, bra: 'Du kjørte ut fra kanten uten å hindre noen.',
    })
    const viMotende = nyttVikested({
        id: 'motende', linje: pa(-101.7, 199.3), punkt: [-100 + felt, 200 + felt], trygt: 3, farlig: 1.5,
        tittel: 'Du svingte foran møtende trafikk', forklaring: 'Selv om du kjører på en forkjørsvei, må du vente på møtende når du skal svinge til venstre.', lenke: vikeLenke, bra: 'Du svingte inn på Skoleveien uten å hindre møtende.',
    })
    const viNord = nyttVikested({
        id: 'kryssnord', linje: steder.kryssNord - 5.2, punkt: [-100 + felt, 440 + felt], trygt: 3.2, farlig: 1.6, tomt: { blikk: ['h'], bra: 'Du så til høyre i krysset ved Elveveien, selv om ingen kom.' },
        tittel: 'Du overså høyreregelen', forklaring: 'Krysset har verken skilt, lys eller vikelinje. Da har du vikeplikt for kjøretøy fra høyre, også når du skal rett fram.', lenke: vikeLenke, bra: 'Du slapp fram bilen fra høyre der Skoleveien krysser Elveveien.',
    })
    const viLandevei = nyttVikested({
        id: 'landevei', tomt: { blikk: ['v'], bra: 'Du så til venstre før du kjørte ut på landeveien, selv om det var fritt.' }, linje: pa(-100 + felt, 694.6), punkt: [-93, 700 - felt], trygt: 3.8, farlig: 1.9,
        tittel: 'Du kjørte ut foran trafikk på landeveien', forklaring: 'Vikepliktskiltet betyr at du må vente. Trafikken holder høy fart, så luken må være større enn i byen.', lenke: vikeLenke, bra: 'Du ventet på en stor nok luke ut på landeveien.',
    })
    const viArbeid = nyttVikested({
        id: 'veiarbeid', linje: steder.arbeid, punkt: [116, 700 + felt], trygt: 8.5, farlig: 4.5,
        tittel: 'Du kjørte inn mot møtende ved veiarbeidet', forklaring: 'Hindringen er på din side, og skiltet gir deg vikeplikt for møtende. Vent før innsnevringen til de har passert.', lenke: vikeLenke, bra: 'Du slapp fram møtende ved veiarbeidet.',
    })
    const viRund = nyttVikested({
        id: 'rundkjoring', tomt: { blikk: ['v'], bra: 'Du så til venstre før rundkjøringen, selv om den var tom.' }, linje: pa(...armpunkt('n', 16.1, 3.4)), punkt: armpunkt('n', 9.7, 5.2), trygt: 2.8, farlig: 1.4,
        tittel: 'Du kjørte inn foran en bil i rundkjøringen', forklaring: 'Skiltet ved innkjøringen gir deg vikeplikt for trafikken som allerede er i rundkjøringen, også når du skal ut i første avkjøring.', lenke: vikeLenke, bra: 'Du kjørte inn i rundkjøringen uten å hindre noen.',
    })
    const viHoyre = nyttVikested({
        id: 'hoyre', tomt: { blikk: ['h'], bra: 'Du så til høyre i krysset uten skilt, selv om ingen kom.' }, linje: pa(-93.3, 440 + felt), punkt: [-100 - felt, 440 + felt], trygt: 3.2, farlig: 1.6,
        tittel: 'Du overså høyreregelen', forklaring: 'Krysset har verken skilt, lys eller vikelinje. Bilen fra høyre skal derfor fram før deg, selv om veien du kjører på virker større.', lenke: vikeLenke, bra: 'Du slapp fram bilen fra høyre i krysset uten skilt.',
    })
    const viStorgata = nyttVikested({
        id: 'storgata', tomt: { blikk: ['v', 'h'], bra: 'Du så til begge sider før du svingte ut på Storgata, selv om det var fritt.' }, linje: pa(-100 - felt, 204.8), punkt: [-100, 200], trygt: 3.8, farlig: 1.8,
        tittel: 'Du svingte ut foran trafikken på Storgata', forklaring: 'Du har vikeplikt for begge kjøreretninger. Når du skal til venstre, må både feltet du krysser og feltet du skal inn i, være fritt.', lenke: vikeLenke, bra: 'Du ventet til begge kjøreretninger var fri.',
    })
    const utrykning = ambulanse(k, { s: utfall.ambulanse === 'tomt' ? Infinity : steder.ambulanse, bak: 104, fart: 22, bane: linje([-619, 200.8], [-175, 200.8, 60], [-140, 200 - felt, 60], [380, 200 - felt]) })
    // Barna kommer fra boligene eller fra skolen. Av og til kommer det en etternøler, og av og til er det ingen.
    const hjem = utfall.barn === 'hjem', etternoler = utfall.barn === 'etternoler'
    const barn = utfall.barn === 'tomt' ? null : gangfelt(k, {
        id: 'skolebarn', s: steder.barn, start: 36, type: 'barn', antall: 3, fart: 1.45, farge: 0xd8a11e, bane: new Bane([[-93.2, 606.5], [-107.6, 606.5]], 0),
        baner: [610, 607.5, 602.5].map((y, i) => new Bane(hjem ? [[-107.4, 606.5], [-93.6, 606.5], [-92 + i * .4, 607.4], [-92 + i * .4, 622 + i * 2]] : [[-93.2, 606.5], [-107.4, 606.5], [-111, 606.8], [-119, y]], 0)),
        sperrer: hjem ? a => a.x < -95.2 : a => a.x > -100.8, iVeien: hjem ? a => a.x > -100.4 && a.x < -95.2 : a => a.x < -95.2, bra: 'Du stanset og ventet til alle barna var over ved skolen.',
        sist: etternoler ? {
            bane: new Bane([[-121, 603.5], [-109, 605.2], [-91.5, 605.2], [-91.5, 640]], 0), etter: 3, fart: 2.9, farge: 0x2f7fb5, sperrer: a => a.x > -113 && a.x < -95.3 && a.y < 607,
            tittel: 'Du kjørte før alle barna var over', forklaring: 'Et barn til kom løpende mot gangfeltet. Der det er ett barn, kommer det ofte flere. Se til begge sider før du kjører videre.',
        } : undefined,
    })
    const buss = bussUt(k, { s: steder.buss, bane: linje([164, 444.9], [151, 444.9], [131, 440 + felt], [-100 + felt, 440 + felt, 9], [-100 + felt, 690]), fart: 12.5, svinger: [222, 280], utfall: utfall.buss })
    const ball = utfall.ball === 'tomt' ? null : ballOgBarn(k, { s: steder.ball, midt: -100, y: 372, fra: utfall.ball === 'venstre' ? 'v' : 'h' })
    let syklist: Aktor | undefined
    const iFeltet = () => !!syklist && !syklist.slutt && syklist.x < -90 && syklist.y > levering - 17 && syklist.y < levering + 6
    const mot = new Bane([[400 + felt, 470], [400 + felt, 600], ...bue(300, 600, 100 + felt, 0, 90), [300, 700 + felt], [-410, 700 + felt]])

    function manus() {
        const s = bil.s
        en('bakfra', k.t > 9 || bil.blink === 'v' || bil.v > .2, () => {
            if (utfall.ut === 'tomt') return
            const b = linje([-619, 200 - felt], [-260 + felt, 200 - felt, 8], [-260 + felt, 540]), naa = k.t
            // Bilene stanser og slipper ambulansen forbi før de svinger av.
            const porter = [{ s: b.naermest(-268, 200 - felt).s, stengt: () => { const u = utrykning.aktor(); return !!u && u.x > -420 && u.x < -245 } }]
            const a = sett('hatch', b, 12, 13, { porter }); viUt.aktorer.push(a); viUt.aktiv = true
            if (utfall.ut === 'to') viUt.aktorer.push(sett('vogn', b, 0, 13, { v: 0, porter, venter: () => k.t < naa + 2.4 }))
        })
        en('motstorgata', s > steder.svingSkolen - 95, () => {
            if (utfall.motende === 'tomt') return
            const a = motes(viMotende, linje([200, 200 + felt], [-619, 200 + felt]), 'elbil', 105, 13, .3)
            if (utfall.motende !== 'en') etter(viMotende, a, 24)
            if (utfall.motende === 'ko') etter(viMotende, a, 50)
        })
        en('skoleveien', s > pa(-100 + felt, 218), () => {
            const b = linje([-96, 240], [-96, levering - 19, 14], [-97.4, levering - 11, 14], [-97.4, levering + 5, 14], [-96, levering + 13, 14], [-96, 438.3, 5], [40, 438.3])
            if (utfall.levering !== 'tomt') syklist = sett('syklist', b, b.naermest(-96, 268).s, 4.2, { farge: 0xd8a11e, synk: { spillerS: steder.levering - 6, egenS: b.naermest(-97.4, levering - 6).s, forsprang: 2, slipp: 10 } })
            const c = linje([-100 - felt, 520], [-100 - felt, 200 + felt, 7], [-619, 200 + felt])
            for (const [i, d] of [44, 0].entries()) sett(bil_(i), c, d, 8)
        })
        en('buss', s > steder.kryssNord - 22, () => {
            sett('buss', linje([-100 - felt, 592], [-100 - felt, 232]), 0, 8, { farge: 0x2f7d5b })
            sett('syklist', linje([-104.05, 575], [-104.05, 232]), 0, 4.6, { farge: 0x9a3d56 })
        })
        // Liv i skolegården og på fortauet
        en('skolegard', s > steder.barn - 230, () => {
            const runde = (x: number, y: number, r: number, vei = 1) => new Bane(Array.from({ length: 14 }, () => bue(x, y, r, 0, 360 * vei)).flat().filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .05), 0)
            sett('barn', runde(-116, 596.5, 2.6), 0, 2.3, { farge: 0xc9452f }); sett('barn', runde(-116, 596.5, 2.6), 3.4, 2.3, { farge: 0x3f8a5a })
            sett('barn', runde(-118, 615.5, 1.9, -1), 0, 1.9, { farge: 0x7a4fa0 }); sett('voksen', linje([-112.5, 612], [-112.5, 618]), 0, .5, { farge: 0x31465c })
            sett('voksen', linje([-105.8, 548], [-105.8, 600, 2], [-113, 601]), 0, 1.1, { farge: 0x8a3b4a }); sett('barn', linje([-106.6, 547.6], [-106.6, 600.8, 2], [-113, 602]), 0, 1.1, { farge: 0xe0b13a })
            sett('barn', linje([-93.6, 655], [-93.6, 612]), 0, 1.2, { farge: 0x3c6fb0 })
        })
        en('kryssnord', s > steder.kryssNord - 58, () => {
            fraHoyre(k, viNord, utfall.kryssnord, { bil: linje([95, 440 + felt], [-250, 440 + felt]), sykkel: linje([95, 441.2 + felt], [-250, 441.2 + felt]), avstand: 48, fart: 8, forsprang: .4, sted: 'der Skoleveien krysser Elveveien' })
        })
        // Bilen fra venstre har vikeplikt for deg og for syklisten foran deg, og venter.
        en('fravenstre', s > steder.kryssNord - 75, () => {
            if (utfall.bakby !== 'ingen') return   // da svinger den inn bak deg i stedet
            const b = linje([-250, 440 - felt], [300, 440 - felt])
            sett('hatch', b, b.naermest(-150, 440 - felt).s, 8, { porter: [{ s: b.naermest(-105.4, 440 - felt).s, stengt: () => bil.s < steder.kryssNord + 6 || !!syklist && !syklist.slutt && syklist.y > 415 && syklist.x < -80 }] })
        })
        en('landevei', s > steder.landevei - 62, () => {
            const b = new Bane([[-410, 700 - felt], ...forbiArbeid, ...bue(300, 600, 100 - felt, 90, 0).slice(1), ...gjennom('n', 's'), [400 - felt, 215]])
            if (utfall.landevei === 'tomt') return
            const a = motes(viLandevei, b, 'vogn', 150, 19, .3)
            if (utfall.landevei === 'to') { etter(viLandevei, a, 48); etter(viLandevei, a, 84) }
        })
        en('veiarbeid', s > steder.arbeid - 88, () => {
            if (utfall.arbeid === 'tomt') return
            const smalt = () => k.aktorer.some(a => !a.slutt && a.x > 104 && a.x < 192 && Math.abs(a.y - 700) < 3 && Math.cos(a.h) > .5)
            const porter = [{ s: mot.naermest(196, 700 + felt).s, stengt: smalt }]
            const a = motes(viArbeid, mot, 'hatch', 170, 14, .5, { porter })
            if (utfall.arbeid !== 'en') etter(viArbeid, a, 27, { porter })
            if (utfall.arbeid === 'ko') etter(viArbeid, a, 56, { porter })
        })
        en('motsving', s > steder.arbeidSlutt + 20, () => {
            if (utfall.arbeid === 'ko') return   // den siste i køen er fortsatt på vei gjennom svingen
            const b = new Bane([...gjennom('s', 'n'), [400 + felt, 600], ...bue(300, 600, 100 + felt, 0, 90), [300, 700 + felt], [-400, 700 + felt]])
            for (const d of [0, 40]) sett(bil_(d), b, 96 - d, 19)
        })
        en('rundkjoring', s > steder.rundkjoring - 74, () => {
            if (utfall.rundkjoring === 'tomt') return
            const inn = new Bane([[590, 440 + felt], ...gjennom('o', 's'), [400 - felt, 215]])
            const a = motes(viRund, inn, 'elbil', 75, 8.2, .3)
            if (utfall.rundkjoring !== 'en') etter(viRund, a, 18)
            if (utfall.rundkjoring === 'ko') etter(viRund, a, 38)
        })
        en('elveveien', s > steder.rundkjoring + 40, () => {
            const b = new Bane([[-60, 440 - felt], ...gjennom('v', 'o'), [590, 440 - felt]])
            for (const [i, d] of [180, 80, 20].entries()) sett(bil_(i), b, d, 12.5)
        })
        en('tilbake', s > steder.kryssOst + 9, () => { const b = linje([-330, 200 - felt], [-100 + felt, 200 - felt, 8], [-100 + felt, 440 - felt, 7], [300, 440 - felt]); for (const [i, d] of [130, 96].entries()) sett(bil_(i), b, d, 10, ball ? { porter: [{ s: b.naermest(-100 + felt, 364).s, stengt: ball.stengt }] } : {}) })
        en('hoyre', s > steder.kryssOst - 52, () => fraHoyre(k, viHoyre, utfall.hoyre, { bil: linje([-100 - felt, 640], [-100 - felt, 200 + felt, 7], [-619, 200 + felt]), sykkel: linje([-104, 640], [-104, 214]), avstand: 48, fart: 8, forsprang: .4, sted: 'i krysset uten skilt' }))
        en('storgata', s > steder.storgata - 66, () => {
            const u = utfall.storgata
            if (u === 'begge' || u === 'venstre') etter(viStorgata, motes(viStorgata, linje([180, 200 + felt], [-619, 200 + felt]), 'vogn', 100, 13, .2), 30)
            if (u === 'begge' || u === 'hoyre') etter(viStorgata, motes(viStorgata, linje([-600, 200 - felt], [380, 200 - felt]), 'hatch', 130, 13, u === 'begge' ? 2.4 : .4), 26)
        })
        en('motslutt', s > steder.paStorgata, () => { const b = linje([380, 200 + felt], [-619, 200 + felt]); for (const d of [0, 32, 110]) sett(bil_(d), b, 210 - d, 13) })
    }

    const syklistVed = () => !!syklist && !syklist.slutt && syklist.y > 415 && syklist.x < -80
    const felles = samle(
        // Bilen fra venstre slipper deg fram, svinger inn bak deg og følger deg forbi skolen.
        bakbil(k, {
            id: 'by', utfall: utfall.bakby, fra: steder.kryssNord - 75, bane: () => linje([-250, 440 - felt], [-100 + felt, 440 - felt, 7.5], [-100 + felt, 700 + felt, 7.5], [-410, 700 + felt]), start: b => b.naermest(-150, 440 - felt).s,
            porter: b => [
                { s: b.naermest(-105.4, 440 - felt).s, stengt: () => bil.s < steder.kryssNord + 6 || syklistVed() || !friVei(k, b, [-100 + felt, 440 + felt], 3) },
                { s: b.naermest(-100 + felt, 602.4).s, stengt: () => barn?.stengt() ?? false },
                { s: b.naermest(-100 + felt, 694.6).s, stengt: () => !friVei(k, b, [-100 + felt, 700 - felt]) || !friVei(k, b, [-103, 700 + felt]) },
            ], blink: { side: 'v', fra: 372, til: 418 },
        }),
        // Kommer fra vest på landeveien, venter ved veiarbeidet som du, og kjører rett fram i rundkjøringen.
        bakbil(k, {
            id: 'land', utfall: utfall.bakland, fra: pa(-62, 700 - felt), bane: () => new Bane([[-410, 700 - felt], ...forbiArbeid, ...bue(300, 600, 100 - felt, 90, 0).slice(1), ...gjennom('n', 's'), [400 - felt, 215]]), start: b => b.naermest(bil.x - 125, 700 - felt).s,
            porter: b => [{ s: b.naermest(...armpunkt('n', 16.2, 3.4)).s, stengt: () => !friVei(k, b, armpunkt('n', 9.7, 5.2), 3) }],
        }),
        utrykning, ...barn ? [barn] : [], buss, ...ball ? [ball] : [],
        sperrer(k, {
            id: 'sykkelfelt', s: steder.levering, iVeien: iFeltet, maksFart: 5, avstand: 7, tittel: 'Du ga ikke syklisten plass',
            forklaring: 'Når noe sperrer sykkelfeltet, må du regne med at syklisten svinger ut foran deg. Slipp gassen tidlig, og hold deg bak til syklisten er forbi hindringen.', bra: 'Du holdt deg bak syklisten forbi varebilen.',
        }),
        blikksjekk(k, { id: 'kryssnord', linje: steder.kryssNord - 5.2, blikk: 'h', ...hoyreregel }),
        blikksjekk(k, { id: 'hoyrestorgata', linje: pa(-100 - felt, 204.8), blikk: 'h', tittel: 'Du så ikke til høyre før du svingte ut på Storgata', forklaring: 'Når du skal til venstre, kommer trafikken i feltet du skal inn i, fra høyre.' }),
        speilsjekk(k, { s: steder.landevei - 60, fra: steder.svingSkolen }, { s: steder.rundkjoring - 25, fra: steder.arbeid }),
        stans(k, {
            slutt: steder.slutt, ingen: 'Det var lovlige plasser både før og etter Granveien.',
            forbudt: () => {
                const foran = bil.x + forfra, bakre = bil.x - forfra
                return bakre < -84.2 || foran > -14.2 && bakre < 14.2 ? 'Du stanset nærmere enn 5 meter fra krysset.' : foran > 83.5 ? 'Du stanset på eller nærmere enn 5 meter foran gangfeltet.' : null
            },
        }),
    )
    return {
        manus: () => { felles.manus(); manus() }, vurder: felles.vurder, stoppesteder: felles.stopp, manovrer, iFelt: steder.iFelt,
        stans: { fra: steder.paStorgata, plass: pa(-46, 200 - felt) },
        seTil: [{ s: steder.kryssNord - 5, blikk: 'h' }, { s: steder.storgata, blikk: 'h' }],
        maksNaa: utrykning.maksNaa, tilSiden: utrykning.naer, sirene: utrykning.avstand,
        fortsettVed: o => o.id.startsWith('skolebarn') ? bil.s - 3 : null,
    }
}

const kjegler = [[108, 696.9], [112, 698], [116, 699.1], [121, 699.75], [127, 699.8], [133, 699.8], [139, 699.8], [145, 699.8], [151, 699.8], [157, 699.8], [163, 699.8], [169, 699.75], [174, 699.1], [178, 698], [182, 696.9]]
export const turSkolen: Tur = {
    id: 'skolen', navn: 'Skolen og veiarbeidet', tekst: 'Sykkelfelt, gangfelt ved skolen, veiarbeid og buss.',
    rute, startS, soner, instrukser, tips, antallBra: 14, lag, steder: utfallSkolen,
    ekstra: {
        fortau: [{ x0: -126.6, x1: -106.9, y0: 592, y1: 620 }],
        skilt: [lagSkilt(110, 42, 695.5, ost), lagSkilt(212, 96, 695.5, ost), lagSkilt(80, 196, 695.5, ost), lagSkilt(110, 262, 704.5, vest), lagSkilt(214, 200, 704.5, vest)],
        ting: [
            { modell: 'varebil', x: -95.95, y: levering, h: Math.PI / 2, farge: 0xe9e7e0 },
            ...[593.5, 596.5, 599.5, 612.5, 615.5, 618.5].map(y => ({ modell: 'gjerde', x: -107.5, y, h: Math.PI / 2 })),
            { modell: 'lauvtre', x: -122.5, y: 595, skala: .8, farge: 0x7aa344 }, { modell: 'busk', x: -109, y: 593.4, farge: 0x6a9440 }, { modell: 'busk', x: -109, y: 619, farge: 0xd2a93c },
            ...kjegler.map(([x, y]) => ({ modell: 'kjegle', x, y })),
            { modell: 'sperring', x: 124, y: 698.1 }, { modell: 'sperring', x: 171, y: 698.1 },
            { modell: 'varebil', x: 147, y: 697.6, farge: 0xd9731f }, { modell: 'stein', x: 134, y: 697.7, skala: 1.5 }, { modell: 'stein', x: 136, y: 697.2, skala: 1.2, h: 1 }, { modell: 'stein', x: 158, y: 697.8, skala: 1.3, h: 2 },
        ],
    },
}
