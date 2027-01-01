import { Bane } from './bane'
import { forfra, kmt, vikeLenke } from './felles'
import type { Punkt } from './bane'
import type { Aktor, AktorType, Blikk, Lystilstand, Motor, Vikested } from './simulering'

// Situasjoner som brukes i flere turer. Hver av dem gir tilbake det turen skal kjøre for hvert steg.
export type Situasjon = { manus?: () => void, vurder?: () => void, stopp?: () => number[] }
export const samle = (...alle: Situasjon[]) => ({
    manus: () => alle.forEach(x => x.manus?.()), vurder: () => alle.forEach(x => x.vurder?.()), stopp: () => alle.flatMap(x => x.stopp?.() ?? []),
})

// Gående i et gangfelt. sperrer = den gående er i eller på vei inn i kjørefeltet ditt.
// venter = den gående står på fortauskanten og går ikke før du senker farten.
export function gangfelt(k: Motor, v: { id: string, s: number, start: number, bane: Bane, venter?: boolean, type?: AktorType, baner?: Bane[], antall?: number, fart?: number, farge?: number, sperrer: (a: Aktor) => boolean, iVeien: (a: Aktor) => boolean, bra: string, sist?: { bane: Bane, etter: number, fart: number, farge: number, sperrer: (a: Aktor) => boolean, tittel: string, forklaring: string } }) {
    const gaar = 'gaar-' + v.id
    const folk = Array.from({ length: v.antall ?? 1 }, (_, i) => {
        const a = k.sett(v.type ?? 'voksen', v.baner?.[i] ?? v.bane, 0, v.fart ?? 1.35, { v: 0, venter: () => !k.utlost.has(gaar) || k.t < start + i * .9 })
        // Uten refleks og i mørke klær er en voksen vanskelig å se når det mørkner.
        a.farge = k.fore.id === 'skumring' && !v.type ? 0x1d2126 : (v.farge ?? 0xc2542f) + i * 0x3a55; return a
    })
    let start = 0
    // Etternøleren kommer når de andre nesten er over.
    const sist = v.sist && k.sett(v.type ?? 'voksen', v.sist.bane, 0, v.sist.fart, { v: 0, farge: v.sist.farge, venter: () => !k.utlost.has(gaar) || k.t < start + v.sist!.etter })
    if (sist) folk.push(sist)
    const foran = folk.filter(a => a !== sist), sistSperrer = () => !!sist && v.sist!.sperrer(sist)
    const star = () => !!v.venter && !k.utlost.has(gaar)
    const sperret = () => star() ? k.front() > v.s - v.start : k.utlost.has(gaar) && (foran.some(v.sperrer) || sistSperrer())
    return {
        stengt: () => k.utlost.has(gaar) && folk.some(a => a.s < a.bane.lengde - 1.6),
        manus: () => {
            k.en(gaar, v.venter ? k.front() > v.s - 16 && k.bil.v < 2 : k.front() > v.s - v.start, () => { start = k.t })
            for (const a of folk) if (a.s === 0 && !a.venter!()) a.v = a.maal
        },
        vurder: () => {
            if ((k.utlost.has(gaar) || v.venter) && k.front() > v.s - 1.6) k.en('inn-' + v.id, true, () => {
                if (star()) k.noter({ id: v.id, tema: 'vikeplikt', alvor: 'alvorlig', tittel: 'Du stanset ikke for den som ventet ved gangfeltet', forklaring: 'Du har vikeplikt også for gående som er på vei ut i gangfeltet. Står noen klar på kanten, må du senke farten og slippe dem over.', lenke: vikeLenke })
                else if (sperret() && !foran.some(v.sperrer)) k.noter({ id: v.id + '-sist', tema: 'vikeplikt', alvor: v.iVeien(sist!) && k.bil.v > 2.5 ? 'kritisk' : 'alvorlig', tittel: v.sist!.tittel, forklaring: v.sist!.forklaring, lenke: vikeLenke })
                else if (sperret()) k.noter({ id: v.id, tema: 'vikeplikt', alvor: foran.some(v.iVeien) && k.bil.v > 2.5 ? 'kritisk' : 'alvorlig', tittel: `Du stanset ikke for ${v.type === 'barn' ? 'barna i gangfeltet' : 'fotgjengeren'}`, forklaring: 'Du har vikeplikt for gående som er i gangfeltet eller på vei ut i det. Vis tidlig at du stanser.', lenke: vikeLenke })
                else k.ros(v.bra)
            })
        },
        stopp: () => sperret() && k.front() < v.s - 1.6 ? [v.s - 3.2] : [],
    }
}

// Lyskryss. faser gir tilstanden i spillerens retning etter antall sekunder.
export function lyskryss(k: Motor, v: { s: number, akse: 'ov' | 'ns', start: number, omlop: number, eget: (t: number) => Lystilstand, andre: (t: number) => Lystilstand, bra?: string }) {
    const linje = v.s, andre = v.akse === 'ov' ? 'ns' : 'ov'
    let tid = -1, gulSiden = -1
    k.lys[v.akse] = v.eget(0); k.lys[andre] = v.andre(0)
    return {
        styrLys: (dt: number) => {
            if (tid < 0) { if (k.front() > linje - v.start) tid = 0; else return }
            tid += dt
            // Nytt omløp hvis spilleren fortsatt venter.
            if (tid > v.omlop && k.front() < linje + 1) tid = 0
            k.lys[v.akse] = v.eget(tid); k.lys[andre] = v.andre(tid)
            gulSiden = k.lys[v.akse] !== 'gul' ? -1 : gulSiden < 0 ? tid : gulSiden
        },
        vurder: () => {
            if (k.front() > linje + .8) k.en('lys', true, () => {
                const l = k.lys[v.akse]
                if (l === 'rod' || l === 'rodgul') k.noter({ id: 'rodt', tema: 'vikeplikt', alvor: 'kritisk', tittel: l === 'rod' ? 'Du kjørte på rødt lys' : 'Du kjørte før lyset ble grønt', forklaring: 'Du må stå bak stopplinjen til det grønne lyset tennes. Rødt og gult sammen betyr også stopp.', lenke: '/laeringsressurser/trafikklys-signaler/' })
                else if (l === 'gul' && tid - gulSiden > (k.fore.grep < .4 ? 2.4 : k.fore.grep < 1 ? 1.9 : 1.6)) k.noter({ id: 'gult', tema: 'vikeplikt', alvor: 'alvorlig', tittel: 'Du kjørte på gult lys', forklaring: 'Gult lys betyr stopp. Du kan bare fortsette hvis du er så nær at du ikke rekker å stanse trygt.', lenke: '/laeringsressurser/trafikklys-signaler/' })
                else if (v.bra) k.ros(v.bra)
            })
        },
        stopp: () => k.lys[v.akse] !== 'gronn' && k.front() < linje + .8 ? [linje] : [],
        fortsett: linje - forfra - .6,
    }
}

// Stans på høyre side til slutt. forbudt gir grunnen hvis plassen ikke er lov.
export function stans(k: Motor, v: { slutt: number, forbudt: (foran: number, bakre: number) => string | null, ingen: string }) {
    let siden = -1
    return {
        vurder: () => {
            if (k.ferdig || !k.sisteInstruks()) return
            const { bil } = k
            if (bil.v >= .15) siden = -1; else if (siden < 0) siden = k.t
            if (siden >= 0 && k.t - siden > 1.1) {
                const grunn = v.forbudt(bil.s + forfra, bil.s - forfra)
                if (grunn) k.noter({ id: 'stans', tema: 'plassering', alvor: 'alvorlig', tittel: 'Du stanset på et sted der det er forbudt', forklaring: grunn + ' Se etter kryss, gangfelt og skilt før du velger plass.', lenke: '/laeringsressurser/stans-og-parkering/' })
                else k.ros('Du fant et lovlig sted å stanse.')
                if (bil.blink !== 'h') k.noter({ id: 'stansblink', tema: 'tegn', alvor: 'merknad', tittel: 'Du blinket ikke før du stanset', forklaring: 'Blink til høyre før du kjører inn til kanten, så de bak forstår at du skal stanse.' })
                if (!k.nyligSett('h', 10, 40) && !k.nyligSett('m', 10, 40)) k.noter({ id: 'stansblikk', tema: 'observasjon', alvor: 'merknad', tittel: 'Du så deg ikke rundt før du stanset', forklaring: 'Se i speilet og over høyre skulder før du kjører inn til kanten.' })
                k.avslutt()
            } else if (bil.s > v.slutt) {
                k.noter({ id: 'ingenstans', tema: 'plassering', alvor: 'alvorlig', tittel: 'Du fant ikke et sted å stanse', forklaring: 'Planlegg tidlig når sensor ber deg stanse. ' + v.ingen, lenke: '/laeringsressurser/stans-og-parkering/' })
                k.avslutt()
            }
        },
    }
}

// Innvendig speil bør brukes jevnlig. Det vurderes ikke på mobil, der speilet ikke har egen knapp. fra = strekningen blikket må ha vært på.
export const speilsjekk = (k: Motor, ...steder: { s: number, fra: number }[]): Situasjon => ({
    vurder: () => steder.forEach(({ s, fra }, i) => k.en('speil' + (i + 1), k.bil.s >= s, () => {
        if (!k.utenSpeil && k.sisteBlikk('m').s < fra) k.noter({ id: 'speil' + (i + 1), tema: 'observasjon', alvor: 'merknad', tittel: 'Du brukte innvendig speil for lite', forklaring: 'Sjekk speilet jevnlig, og alltid før du bremser. Da vet du om noen ligger tett bak deg.' })
    })),
})
export const blikksjekk = (k: Motor, v: { id: string, linje: number, blikk: Blikk, tittel: string, forklaring: string }): Situasjon => ({
    vurder: () => k.en('blikk-' + v.id, k.front() >= v.linje, () => { if (!k.nyligSett(v.blikk)) k.noter({ id: 'blikk-' + v.id, tema: 'observasjon', alvor: 'merknad', tittel: v.tittel, forklaring: v.forklaring }) }),
})
export const hoyreregel = { tittel: 'Du så ikke til høyre før krysset uten skilt', forklaring: 'I et uregulert kryss er det trafikken fra høyre du har vikeplikt for. Se dit før du kjører inn.' }
export const rundtBlikk = { blikk: 'v' as Blikk, tittel: 'Du så ikke til venstre før rundkjøringen', forklaring: 'Du har vikeplikt for trafikken som alt er i rundkjøringen, og den kommer fra venstre. Se dit også når det ser tomt ut.' }
export const fartshump = (k: Motor, s: number): Situasjon => ({
    vurder: () => k.en('hump', k.bil.s >= s, () => {
        k.bil.dump = 1
        if (k.bil.v * kmt > 35) k.noter({ id: 'hump', tema: 'fart', alvor: 'merknad', tittel: 'Du kjørte fort over fartsdumpen', forklaring: 'Senk farten før dumpen, ikke oppå den.' })
    }),
})

// Stoppskilt: bilen må stå helt stille ved linja før den kjører inn i krysset.
export function stoppskilt(k: Motor, linje: number) {
    let stanset = false
    return {
        stanset: () => stanset,
        vurder: () => {
            const f = k.front()
            if (f > linje - 5 && f < linje + .6 && k.bil.v < .12) stanset = true
            k.en('stoppskilt', f > linje + .6, () => {
                if (!stanset) k.noter({ id: 'stoppskilt', tema: 'vikeplikt', alvor: 'alvorlig', tittel: 'Du stanset ikke helt ved stoppskiltet', forklaring: 'Ved skilt 204 må bilen stå helt stille før du kjører inn i krysset, selv om veien er fri.', lenke: '/trafikkskilt/vikeplikt-og-forkjorsskilt/stopp/' })
            })
        },
        stopp: () => !stanset && k.front() < linje + .6 ? [linje] : [],
    }
}

// Utrykningskjøretøy bakfra. Det kjører midt i veien og passerer bare hvis du gjør plass.
export function ambulanse(k: Motor, v: { s: number, bane: Bane, bak: number, fart: number }) {
    let a: Aktor | null = null, forbi = false, plass = 0
    const bak = () => a ? k.bil.s - k.rute.naermest(a.x, a.y, k.bil.s - 40, 130).s : Infinity
    const naer = () => !!a && !forbi && bak() < 95
    return {
        naer,
        aktor: () => a,
        avstand: () => a && !a.slutt ? Math.hypot(a.x - k.bil.x, a.y - k.bil.y) : null,
        maksNaa: () => naer() ? Math.max(3.5, Math.min(13, bak() * .16)) : Infinity,
        manus: () => {
            k.en('ambulanse', k.bil.s > v.s, () => { a = k.sett('ambulanse', v.bane, Math.max(0, v.bane.naermest(k.bil.x, k.bil.y).s - v.bak), v.fart, { folger: false }) })
            if (!a || a.slutt) return
            if (naer()) plass = Math.max(plass, k.bil.avvik)
            if (!forbi && bak() < 5) {
                forbi = true
                if (k.bil.v * kmt > 28) k.noter({ id: 'ambulanse', tema: 'hensyn', alvor: 'alvorlig', tittel: 'Du ga ikke fri vei for ambulansen', forklaring: 'Når et utrykningskjøretøy kommer med blålys og sirene, skal du gi fri vei. Senk farten, hold til siden, og stans hvis det trengs.' })
                else if (plass < .3) k.noter({ id: 'ambulanseside', tema: 'plassering', alvor: 'merknad', tittel: 'Du holdt ikke til siden for ambulansen', forklaring: 'Det er bra at du senket farten. Legg bilen mot høyre kant også, så ambulansen får plass til å passere.' })
                else k.ros('Du ga ambulansen fri vei.')
            }
            k.en('ambulanseborte', forbi && bak() < -14, () => { if (k.bil.blink === 'h') k.bil.blink = null })
            if (a.s > a.bane.lengde - 3) a.slutt = true
        },
    }
}

// En trafikant som sperrer kjørefeltet en stund, for eksempel en bil som rygger ut.
export function sperrer(k: Motor, v: { id: string, s: number, iVeien: () => boolean, maksFart: number, avstand: number, tittel: string, forklaring: string, bra: string, lenke?: string }): Situasjon {
    let mott = false
    return {
        vurder: () => {
            const igjen = v.s - k.front()
            if (v.iVeien() && igjen > 0) mott = true
            if (v.iVeien() && igjen < v.avstand && igjen > -4 && k.bil.v > v.maksFart) k.noter({ id: v.id, tema: 'hensyn', alvor: 'alvorlig', tittel: v.tittel, forklaring: v.forklaring, lenke: v.lenke })
            k.en('ok-' + v.id, igjen < -5, () => { if (mott && !k.rapportert.has(v.id)) k.ros(v.bra) })
        },
        stopp: () => v.iVeien() && k.front() < v.s ? [v.s - 3] : [],
    }
}

// Er det fri vei gjennom et punkt for en bil som ikke er spilleren?
export const friVei = (k: Motor, bane: Bane, punkt: Punkt, sek = 3.4) => !k.aktorer.some(b => {
    if (b.slutt || b.lengde <= 1 || b.bane === bane || Math.abs(b.x - punkt[0]) + Math.abs(b.y - punkt[1]) > 120) return false
    const n = b.bane.naermest(...punkt), igjen = n.s - b.s
    return Math.abs(n.avvik) < 2.4 && igjen > -b.lengde / 2 - 2 && igjen < Math.max(b.v < .3 ? 5 : 9, b.v * sek + 4)
})

// En bil som kommer inn bak deg, følger etter en strekning og kjører sin egen vei videre. Den påvirker ikke vurderingen.
// fra = der du er når den kommer. start = hvor på sin egen bane den begynner. venter = står og venter til du har passert.
export function bakbil(k: Motor, v: { id: string, utfall: string, fra: number, bane: () => Bane, start: (b: Bane) => number, porter?: (b: Bane) => Aktor['porter'], venter?: () => boolean, blink?: { side: 'v' | 'h', fra: number, til: number }, farge?: number }): Situasjon {
    if (v.utfall === 'ingen') return {}
    const tett = v.utfall === 'tett'
    let a: Aktor | undefined, siden = -1, ute = false
    return { manus: () => {
        k.en('bak-' + v.id, k.bil.s >= v.fra, () => {
            const bane = v.bane(), s = Math.max(0, v.start(bane)), p = bane.ved(s)
            // Ligger det alt en bil der, er det trafikk nok bak deg.
            if (k.aktorer.some(b => !b.slutt && b.lengde > 1 && Math.hypot(b.x - p.x, b.y - p.y) < 16)) return
            a = k.sett(k.bil_(v.fra > 700 ? 1 : 0), bane, s, 8, { v: v.venter ? 0 : 8, bak: tett ? .6 : 1.4 * k.fore.avstand, aks: tett ? 2.8 : 2.4, porter: v.porter?.(bane), venter: v.venter && (() => !ute), ...v.farge && { farge: v.farge } })
        })
        if (!a || a.slutt) return
        ute ||= !v.venter?.()
        const { bil } = k, n = k.rute.naermest(a.x, a.y, bil.s - 60, 75), luke = bil.s - n.s, felles = Math.abs(n.avvik) < 1.2 && luke > 0 && luke < 75
        const fart = (felles ? k.grenseVed(n.s) : k.grenseVed(bil.s)) / kmt * Math.min(1, k.fore.trygg)
        // Den tar deg igjen når den er langt bak, og holder ellers fartsgrensen. Den utålmodige vil litt fortere.
        if (luke > 0) a.maal = !felles || luke > 40 ? Math.max(fart, Math.min(fart * 1.3, bil.v + 6)) : fart * (tett ? 1.08 : 1)
        if (v.blink) a.blink = a.s > v.blink.fra && a.s < v.blink.til ? v.blink.side : null
        const naer = felles && bil.v > 5 && luke - a.lengde / 2 - forfra < bil.v * (tett ? 1.1 : 2.4) + 4
        siden = naer ? siden < 0 ? k.t : siden : -1
        if (siden >= 0 && k.t - siden > 1.5 && !k.utlost.has('baktips-' + tett) && k.tipsNaa(tett ? 'Bilen bak ligger tett. Hold farten din, og brems mykt og tidlig.' : 'Du har fått en bil bak deg. Se i speilet før du bremser.')) k.utlost.add('baktips-' + tett)
        if (Math.hypot(a.x - bil.x, a.y - bil.y) > 260) a.slutt = true
    } }
}

// Avstanden til en trafikant foran, målt i sekunder. Vurderes så lenge aktiv() er sann.
export function avstandTil(k: Motor, v: { id: string, hvem: () => Aktor | undefined, aktiv: () => boolean, sekunder: number, tittel: string, forklaring: string, bra: string }): Situasjon {
    let siden = -1, naer = false
    return {
        vurder: () => {
            const a = v.hvem()
            if (a && !a.slutt && v.aktiv()) {
                const n = k.rute.naermest(a.x, a.y, k.bil.s + 25, 45), luke = n.s - k.front() - a.lengde / 2
                if (n.s > k.bil.s && luke < 45 * k.fore.avstand) naer = true
                if (n.s > k.bil.s && k.bil.v > 3 && Math.abs(n.avvik - k.bil.avvik) < 1.6 && luke < k.bil.v * v.sekunder * k.fore.avstand) { if (siden < 0) siden = k.t } else siden = -1
                if (siden >= 0 && k.t - siden > 1.5) k.noter({ id: v.id, tema: 'hensyn', alvor: 'alvorlig', tittel: v.tittel, forklaring: v.forklaring })
            } else if (a && naer) k.en('ok-' + v.id, true, () => { if (!k.rapportert.has(v.id)) k.ros(v.bra) })
        },
    }
}

// Annen trafikk som stanser ved et stoppskilt før den kjører videre.
export function stanserVed(aktor: () => Aktor, s: number) {
    let stod = false
    return { s, stengt: () => { if (stod) return false; const a = aktor(); if (a && a.v < .1 && s - a.s - a.lengde / 2 < 4) stod = true; return true } }
}

// Tre måter lyskrysset kan møte deg på. ekstra = sekunder før rødt skifter, når det kan stå biler i kø foran.
export const lysplan = (utfall: string, ekstra = 0, meter = 0): { start: number, omlop: number, bra?: string, eget: (t: number) => Lystilstand, andre: (t: number) => Lystilstand } => utfall === 'rodt' ? {
    start: 26 + ekstra * 8, omlop: 40 + ekstra, bra: 'Du ventet på grønt lys.',
    andre: t => t < 1.6 + ekstra ? 'gronn' : t < 3.4 + ekstra ? 'gul' : t < 31 + ekstra ? 'rod' : t < 32 + ekstra ? 'rodgul' : 'gronn',
    eget: t => t < 4.6 + ekstra ? 'rod' : t < 5.6 + ekstra ? 'rodgul' : t < 27 + ekstra ? 'gronn' : t < 29 + ekstra ? 'gul' : 'rod',
} : utfall === 'gront' ? {
    start: 60, omlop: 62,
    eget: t => t < 29 ? 'gronn' : t < 32 ? 'gul' : t < 57 ? 'rod' : t < 58 ? 'rodgul' : 'gronn',
    andre: t => t < 34 ? 'rod' : t < 35 ? 'rodgul' : t < 52 ? 'gronn' : t < 54 ? 'gul' : 'rod',
} : {
    // Grønt når du nærmer deg, men det skifter mens du fortsatt kan stanse mykt.
    start: 47 + meter, omlop: 46, bra: 'Du stanset da lyset ble gult, og ventet på grønt.',
    eget: t => t < .3 ? 'gronn' : t < 3.3 ? 'gul' : t < 14 ? 'rod' : t < 15 ? 'rodgul' : t < 43 ? 'gronn' : 'gul',
    andre: t => t < 4.4 ? 'rod' : t < 5.4 ? 'rodgul' : t < 10.5 ? 'gronn' : t < 12.6 ? 'gul' : 'rod',
}

// Den som kommer fra høyre i et kryss uten skilt: en bil, to biler, en syklist eller ingen.
export function fraHoyre(k: Motor, v: Vikested, utfall: string, o: { bil: Bane, avstand: number, fart: number, forsprang: number, type?: AktorType, mer?: Partial<Aktor>, sykkel?: Bane, sted: string }) {
    if (utfall === 'tomt') return
    if (utfall === 'syklist') {
        v.tittel = 'Du kjørte ut foran syklisten fra høyre'; v.bra = `Du slapp fram syklisten fra høyre ${o.sted}.`
        v.forklaring = 'I et kryss uten skilt har du vikeplikt for alle kjøretøy fra høyre. En sykkel er også et kjøretøy.'
        k.motes(v, o.sykkel!, 'syklist', 34, 5.2, .3); return
    }
    const a = k.motes(v, o.bil, o.type ?? 'hatch', o.avstand, o.fart, o.forsprang, o.mer)
    if (utfall === 'to') { v.bra = `Du slapp fram begge bilene fra høyre ${o.sted}.`; k.etter(v, a, 13, o.mer) }
}

// En buss på holdeplassen. bane starter i lomma, og bussen er ute i kjørefeltet etter 36 meter.
// svinger = der bussen blinker til høyre og svinger av lenger framme.
export function bussUt(k: Motor, v: { s: number, bane: Bane, fart: number, svinger: [number, number], utfall: string }): Situasjon {
    if (v.utfall === 'tomt') return {}
    const { bil } = k, buss = k.sett('buss', v.bane, 9, v.fart, { v: 0, aks: 1.3 }), bak = v.s - .5
    // Du kan stoppe litt forbi bakenden: bussen har fortsatt plass til å kjøre ut foran deg.
    const midten = bak + 6, foranBussen = () => v.s + buss.s + 4
    let tid = -1, forrige = k.t, kjorer = false, sluppet = false
    // Bussen kjører når du har sluppet den fram eller har passert. Den kjører aldri ut i siden på deg.
    buss.venter = () => {
        const f = k.front()
        sluppet ||= !kjorer && tid > 1.7 && (f < bak - 1 && (bil.v <= 3 || bil.v < 6 && f < bak - 8) || f < midten && bil.v < .5)
        // Kjørte du forbi, venter den også på bilen bak deg.
        const bakDeg = k.aktorer.some(a => a.bak && !a.slutt && a.bane.naermest(bil.x, bil.y).s > a.s && Math.hypot(a.x - buss.x, a.y - buss.y) < 32)
        kjorer ||= sluppet || tid > 1.7 && (tid > 60 || bil.s > v.s + 25 && !bakDeg)
        return !kjorer
    }
    return {
        manus: () => {
            if (tid >= 0) tid += Math.max(0, k.t - forrige)
            forrige = k.t
            k.en('bussblink', k.front() > bak - 50, () => { if (v.utfall === 'ut') tid = 0 })
            buss.blink = buss.s < 38 ? tid >= 0 ? 'v' : null : buss.s > v.svinger[0] && buss.s < v.svinger[1] ? 'h' : null
        },
        vurder: () => {
            // Når bussen er sluppet fram, kan du følge etter. Det er bare feil hvis du kjører forbi den mens den er på vei ut.
            const forbi = k.front() > (sluppet ? foranBussen() : midten + .5)
            if (tid > .9 && forbi && buss.s < 36) k.en('bussforbi', true, () => k.noter({ id: 'buss', tema: 'vikeplikt', alvor: 'alvorlig', tittel: 'Du slapp ikke fram bussen', forklaring: 'Der fartsgrensen er 60 km/t eller lavere, har du vikeplikt for en buss som gir tegn til å kjøre ut fra holdeplassen. Stopp bak bussen hvis det trengs, og la den kjøre ut først.', lenke: vikeLenke }))
            else if (sluppet && buss.s >= 36) k.en('bussforbi', true, () => k.ros('Du slapp fram bussen fra holdeplassen.'))
        },
        stopp: () => tid >= 0 && buss.s < 36 && k.front() < bak ? [bak - 3] : [],
    }
}

// En ball ruller ut i veien, og et barn løper etter. Du kjører sørover, og midt er midten av veien.
export function ballOgBarn(k: Motor, v: { s: number, midt: number, y: number, fra: 'h' | 'v' }): Situasjon & { stengt: () => boolean } {
    const h = v.fra === 'h', punkt = (...x: number[]) => new Bane(x.map((d, i): [number, number] => [v.midt + (h ? d : -d), v.y + i * .7]), 0)
    const ball = k.sett('ball', h ? punkt(-10, 9) : punkt(-9, 9.5), 0, 3.4, { v: 0, venter: () => !k.utlost.has('ball') })
    const barn = k.sett('barn', h ? punkt(-11.5, 6.5) : punkt(-10, 8), 0, 2.7, { v: 0, farge: 0xd8a11e, venter: () => !k.utlost.has('barnet') })
    const over = () => h ? barn.x > v.midt + 1 : barn.x < v.midt - 5
    let minFart = 99
    return {
        manus: () => {
            k.en('ball', k.front() > v.s - 31, () => { ball.v = 3.4 })
            k.en('barnet', k.utlost.has('ball') && ball.s > 2.6, () => { barn.v = 2.7 })
        },
        vurder: () => {
            if (k.utlost.has('ball') && k.front() < v.s + 1) minFart = Math.min(minFart, k.bil.v)
            k.en('ballok', k.bil.s - forfra > v.s + 1, () => {
                if (minFart * kmt > 16) k.noter({ id: 'ball', tema: 'hensyn', alvor: 'alvorlig', tittel: 'Du bremset for lite da ballen kom', forklaring: 'Kommer det en ball ut i veien, kan det komme et barn etter. Brems med en gang, og vær klar til å stanse.' })
                else if (!k.rapportert.has('sammenstot-' + barn.id)) k.ros('Du bremset for ballen og var klar for barnet.')
            })
        },
        // Møtende venter til barnet er over.
        stengt: () => k.utlost.has('ball') && (h ? barn.x < v.midt + 5.2 : barn.x > v.midt - .5),
        stopp: () => k.utlost.has('ball') && !over() && k.front() < v.s ? [v.s - 5] : [],
    }
}

// Planovergang med bom og rødt blink. s = stopplinja, forbi = der bakenden er klar av sporet.
export function planovergang(k: Motor, v: { s: number, forbi: number, utfall: string, bane: Bane, motBane: Bane }) {
    const nordover = Math.round(k.t) % 2 === 0 && k.bil_(0) !== 'elbil', bane = nordover ? v.bane : v.motBane
    let tid = -1, forrige = 0, tog: Aktor | undefined, toget = false, borte = -1, staatt = 0, kjorer = false
    const punkt = bane.naermest(v.bane.ved(0).x, 200).s
    const rodt = () => tid >= 0 && (borte < 0 || tid - borte < 5.5)
    const over = {
        ko: [] as Aktor[],
        stengt: rodt,
        koKjorer: () => kjorer,
        bom: () => ({ nede: tid < 0 ? 0 : borte < 0 ? Math.min(1, Math.max(0, (tid - 3) / 5)) : Math.max(0, 1 - Math.max(0, tid - borte - 1) / 4), blinker: rodt() }),
        manus: () => {
            const dt = k.t - forrige; forrige = k.t
            if (v.utfall === 'tog') k.en('bom', k.front() > v.s - 82 - k.fore.meter * 1.5, () => { tid = 0 })
            if (tid >= 0) tid += dt
            k.en('toget', tid > 7, () => { tog = k.sett('tog', bane, Math.max(26, punkt - 175), 24, { folger: false }) })
            if (tog && !toget && tog.s - tog.lengde / 2 > punkt + 6) { toget = true; borte = tid }
            if (tog && !tog.slutt && tog.s > bane.lengde - 28) tog.slutt = true
            // Køen løsner når du har ventet litt foran sporet.
            if (v.utfall === 'ko' && k.front() > v.s - 16 && k.bil.v < 1) staatt += dt
            if (staatt > 3.5 || k.t > 400) kjorer = true
            for (const a of over.ko) if (kjorer && a.v > .5) a.bremser = false
        },
        vurder: () => k.en('over', k.front() > v.s + 1.2, () => {
            const fullt = over.ko.some(a => !a.slutt && k.rute.naermest(a.x, a.y).s - a.lengde / 2 < v.forbi + 4.6 && Math.abs(a.y - 201.65) < 2.5)
            if (rodt()) k.noter({ id: 'planovergang', tema: 'vikeplikt', alvor: 'kritisk', tittel: 'Du kjørte mot rødt lys ved planovergangen', forklaring: 'Rødt blink betyr stopp, også før bommen er nede. Toget kan ikke stanse for deg. Vent bak linja til bommen er oppe og det røde lyset har sluknet.', lenke: '/laeringsressurser/planovergang-regler/' })
            else if (fullt) k.noter({ id: 'sporet', tema: 'hensyn', alvor: 'alvorlig', tittel: 'Du kjørte ut på sporet uten plass på den andre siden', forklaring: 'Er det kø bak planovergangen, må du vente foran sporet til det er plass til hele bilen din. Ellers kan du bli stående på skinnene.', lenke: '/laeringsressurser/planovergang-regler/' })
            else if (v.utfall === 'tog') k.ros('Du stanset ved planovergangen og ventet til toget var forbi.')
            else if (v.utfall === 'ko') k.ros('Du ventet med å kjøre over sporet til det var plass.')
        }),
        stopp: () => k.front() < v.s + 1.2 && (rodt() || over.ko.some(a => !a.slutt && k.rute.naermest(a.x, a.y).s - a.lengde / 2 < v.forbi + 5.4 && Math.abs(a.y - 201.65) < 2.5)) ? [v.s] : [],
    }
    return over
}
