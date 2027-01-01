import { describe, expect, it } from 'vitest'
import { autopilot, hoppTil } from './autopilot'
import { kontrolloppgaver, riktigUtfort, stokk, stokkUlikt, trekkSporsmal } from './kontrollsporsmal'
import { felt, pa, rute, soner, steder } from './loype'
import { lagSimulering, resultat, type Simulering } from './simulering'
import { nesteTur, rekkefolge, turer } from './turer'
import { stederBolig } from './turBolig'
import { stederSkolen } from './turSkolen'
import { armer, armpunkt, gjennom, oyFra, oyTil, rundkjoring, tilRundkjoring, trafikkoy } from './rundkjoring'
import { ignorer, kjor, krasjvakt, type Sjafor } from './testhjelp'

// Alt ligger i én fil: vitest på Windows låser av og til sine egne mellomlagrede filer (EBUSY) når
// flere testfiler leser de samme modulene samtidig. Kjør på nytt, eller med --pool=forks --poolOptions.forks.singleFork.

const grenseVed = (s: number) => soner.reduce((g, z) => z.s <= s ? z.grense : g, 30)

describe('løypa', () => {
    it('ligger på veien hele veien, uten hopp', () => {
        expect(rute.lengde).toBeGreaterThan(2200)
        for (let s = 1; s < rute.lengde - 1; s++) expect(Math.abs(rute.krumning(s))).toBeLessThan(.2)
    })
    it('har stedene i riktig rekkefølge', () => {
        const s = Object.values(steder)
        expect([...s].sort((a, b) => a - b)).toEqual(s)
        expect(grenseVed(steder.elg)).toBe(80)
        expect(grenseVed(steder.ball)).toBe(30)
    })
})

// Rattet følger ruta slik en rolig fører ville gjort.
const medRatt: Sjafor = (sim, k) => {
    const { bil, tur } = sim, foran = tur.rute.ved(bil.s + 3.2 + bil.v * .35, bil.blink === 'h' && sim.opplegg.tilSiden?.() ? .6 : 0)
    const vinkel = Math.atan2(foran.y - bil.y, foran.x - bil.x) - bil.h
    const avvik = Math.atan2(Math.sin(vinkel), Math.cos(vinkel)), d = Math.hypot(foran.y - bil.y, foran.x - bil.x)
    const hjul = Math.atan(2 * 2.6 * Math.sin(avvik) / d)
    return { ...k, ratt: Math.max(-1, Math.min(1, -hjul / (.52 / (1 + (bil.v / 9) ** 2)))) }
}

describe.each(rekkefolge)('en trygg fører på turen %s', tur => {
    const t = turer[tur], vakt = krasjvakt(), { sim, meldinger } = kjor(vakt.sjafor, { tur })
    it('fullfører uten feil', () => {
        expect(sim.observasjoner.map(o => `${o.id} @${Math.round(o.s)}`)).toEqual([])
        expect(sim.ferdig).toBe(true)
        expect(resultat(sim.observasjoner).bestatt).toBe(true)
    })
    it('møter alle situasjonene og får skryt for dem', () => {
        expect(sim.bra).toHaveLength(t.antallBra)
        expect(meldinger.filter(m => m.type === 'instruks')).toHaveLength(t.instrukser.length)
        // Tipsene om bilen bak kommer i tillegg til de faste.
        expect(meldinger.filter(m => m.type === 'tips' && !/bilen bak|bil bak deg/i.test(m.tekst))).toHaveLength(t.tips.filter(x => x.nar?.(sim.utfall) ?? true).length)
    })
    it('bruker en overkommelig tid, uten å stå fast', () => {
        expect(sim.t).toBeGreaterThan(180)
        expect(sim.t).toBeLessThan(480)
        expect(vakt.stopp()).toBeLessThan(60)
    })
    it('møter bare trafikk som holder avstand til hverandre', () => expect(vakt.krasj()).toBe(''))
    it('har jevn rute og steder i riktig rekkefølge', () => {
        for (let s = 1; s < t.rute.lengde - 1; s++) expect(Math.abs(t.rute.krumning(s))).toBeLessThan(.2)
        for (const liste of [t.instrukser, t.tips, t.soner]) expect(liste.map(x => x.s)).toEqual(liste.map(x => x.s).sort((a, b) => a - b))
    })
    it('svinger jevnt, uten rykk fra bilde til bilde', () => {
        // Svingehastigheten skal bygge seg opp gradvis (grader per sekund, endring per bilde), og rattet skal ikke gå fram og tilbake.
        let h: number | undefined, w = 0, verst = 0, sted = 0
        kjor((q, k) => {
            const naa = q.bil.h, fart = h === undefined ? 0 : Math.atan2(Math.sin(naa - h), Math.cos(naa - h)) * 60 * 180 / Math.PI
            if (Math.abs(fart - w) > verst) { verst = Math.abs(fart - w); sted = q.bil.s }
            h = naa; w = fart; return k
        }, { tur })
        expect(verst, `ved ${sted.toFixed(0)} m`).toBeLessThan(1.2)
        let retning = 0, forrige = 0, vendinger = 0
        for (let s = 2; s < t.rute.lengde - 2; s += .5) { const kr = t.rute.krumning(s), d = kr - forrige; forrige = kr; if (Math.abs(d) < .0015) continue; if (retning && Math.sign(d) !== retning) vendinger++; retning = Math.sign(d) }
        expect(vendinger).toBeLessThan(20)
    })
    it('kan kjøres med rattet hele veien', () => {
        const { sim, id } = kjor(medRatt, { styrehjelp: false, tur })
        expect(sim.ferdig).toBe(true)
        expect(id.filter(i => ['utenfor', 'midten', 'kanten'].includes(i) || i.startsWith('vike') || i.startsWith('sammen'))).toEqual([])
    })
    it('går like bra med ujevn bildefrekvens', () => {
        const q = lagSimulering({ styrehjelp: true, tur })
        for (let i = 0; i < 90000 && !q.ferdig; i++) q.steg(autopilot(q), [1 / 144, 1 / 60, 1 / 90, 1 / 75][i % 4])
        expect(q.ferdig).toBe(true)
        expect(q.observasjoner).toEqual([])
    })
})

describe('de nye situasjonene blir vurdert', () => {
    it.each([['skolen', stederSkolen], ['bolig', stederBolig]])('stedene på turen %s kommer i riktig rekkefølge', (_, steder) => { const s = Object.values(steder); expect([...s].sort((a, b) => a - b)).toEqual(s) })
    const S = stederSkolen, B = stederBolig
    it.each([
        ['ambulansen får ikke plass', 'skolen', ignorer(S.ambulanse, S.ambulanse + 260, 13), 'ambulanse', S.ambulanse + 250],
        ['svinger foran møtende på Storgata', 'skolen', ignorer(S.svingSkolen - 30, S.svingSkolen + 12, 7), 'vike-motende', S.svingSkolen],
        ['stanser ikke for skolebarna', 'skolen', ignorer(S.barn - 40, S.barn + 5, 8), 'skolebarn', S.barn],
        ['presser seg forbi syklisten ved varebilen', 'skolen', ignorer(S.levering - 45, S.levering + 25, 8), 'sykkelfelt', S.levering],
        ['kjører før etternøleren er over', 'skolen', (sim, k) => { const a = sim.aktorer.filter(q => q.type === 'barn'); return sim.front() > S.barn - 12 && sim.bil.s < S.barn + 8 && a.slice(0, 3).every(q => q.x < -101) ? { gass: 1, brems: 0, ratt: 0 } : k }, 'skolebarn-sist', S.barn],
        ['kjører rett ut på landeveien', 'skolen', ignorer(S.landevei - 25, S.landevei + 10, 7), 'vike-landevei', S.landevei],
        ['kjører mot møtende i veiarbeidet', 'skolen', ignorer(S.arbeid - 60, S.arbeid + 40, 12), 'vike-veiarbeid', S.arbeid],
        ['overser bilen fra høyre på Elveveien', 'skolen', ignorer(S.kryssOst - 40, S.kryssOst + 10, 8), 'vike-hoyre', S.kryssOst],
        ['svinger ut på Storgata uten luke', 'skolen', ignorer(S.storgata - 25, S.storgata + 10, 7), 'vike-storgata', S.storgata],
        ['kjører gjennom på gult og rødt', 'bolig', ignorer(B.lyskryss - 40, B.lyskryss + 20, 9), 'gult|rodt', B.lyskryss],
        ['ligger oppå syklisten', 'bolig', (sim, k) => { const c = sim.aktorer.find(a => a.type === 'syklist' && !a.slutt && a.y < 335 && a.y > 220); return c && sim.bil.s > B.syklist - 20 ? { gass: c.y - .9 - sim.front() + (sim.bil.s - sim.bil.y) - 4 > (sim.bil.v - c.v) * 3 ? .9 : 0, brems: c.y - .9 - sim.bil.y - 2 < 2.5 ? .7 : 0, ratt: 0 } : k }, 'syklistavstand|sammenstot', B.syklist + 140],
        ['overser syklisten fra høyre', 'bolig', ignorer(B.kryss - 45, B.kryss + 8, 8), 'vike-syklisthoyre', B.kryss],
        ['presser seg forbi den parkerte bilen', 'bolig', ignorer(B.hinder - 45, B.hinder + 45, 8), 'vike-hinder', B.hinder],
        ['overser bilen fra høyre i enden av Parkveien', 'bolig', ignorer(B.svingSjo - 35, B.svingSjo + 10, 7), 'vike-sjo', B.svingSjo],
        ['ruller forbi stoppskiltet', 'bolig', ignorer(B.stopp - 12, B.stopp + 6, 4), 'stoppskilt', B.stopp],
        ['bremser ikke for bilen som rygger ut', 'bolig', ignorer(B.rygger - 40, B.rygger + 14, 8), 'rygging|sammenstot', B.rygger],
        ['overser høyreregelen i Bjørkeveien', 'bolig', ignorer(B.bjorkeveien - 26, B.bjorkeveien + 8, 8), 'vike-hoyre', B.bjorkeveien],
    ] as [string, 'skolen' | 'bolig', Sjafor, string, number][])('%s', (_, tur, sjafor, ventet, sted) => {
        const { sim, id } = kjor(sjafor, { tur, tilS: sted + 40 })
        expect(sim.ferdig || sim.bil.s > sted + 38).toBe(true)
        expect(id.some(i => ventet.split('|').some(v => i === v || i.startsWith(v + '-'))), id.join(', ')).toBe(true)
    })
    it.each([['bolig', -felt, 76, null], ['bolig', -felt, 12, 'stans forbudt'], ['skolen', -46, 200 - felt, null], ['skolen', -5, 200 - felt, 'krysset'], ['skolen', 40, 200 - felt, null]] as const)('stans på turen %s ved %d, %d', (tur, x, y, grunn) => {
        const { sim } = kjor(undefined, { tur, parkerS: turer[tur].rute.naermest(x, y).s })
        const feil = sim.observasjoner.find(o => o.id === 'stans')
        expect(sim.ferdig).toBe(true)
        if (grunn) expect(feil?.forklaring).toContain(grunn); else expect(feil).toBeUndefined()
    })
})

describe('testmodus', () => {
    it.each(rekkefolge)('kan starte rett før stansen på turen %s, og fullføre derfra', async tur => {
        const sim = lagSimulering({ styrehjelp: false, tur }), siste = turer[tur].instrukser.slice(-1)[0]
        await hoppTil(sim, turer[tur].instrukser.length - 1)
        expect([sim.valg.styrehjelp, sim.ferdig, sim.bra.length, sim.observasjoner.length]).toEqual([false, false, 0, 0])
        expect(Math.abs(sim.bil.s - siste.s + 3)).toBeLessThan(1)
        sim.valg.styrehjelp = true
        for (let i = 0; i < 9000 && !sim.ferdig; i++) sim.steg(autopilot(sim), 1 / 60)
        expect([sim.ferdig, sim.observasjoner.length, sim.bra.includes('Du fant et lovlig sted å stanse.')]).toEqual([true, 0, true])
    }, 20000)
})

describe('valg av tur', () => {
    it('foreslår alltid den turen det er lengst siden du kjørte', () => {
        expect(nesteTur([])).toBe('sentrum')
        const brukt: string[] = []; for (let i = 0; i < 9; i++) brukt.push(nesteTur(brukt))
        for (let i = 0; i < 9; i += 3) expect(new Set(brukt.slice(i, i + 3)).size).toBe(3)
        expect(nesteTur(['bolig'])).toBe('sentrum')
        expect(nesteTur(['sentrum', 'ukjent'])).toBe('skolen')
    })
    it('har egne navn og beskrivelser', () => { for (const f of ['navn', 'tekst'] as const) expect(new Set(rekkefolge.map(t => turer[t][f])).size).toBe(rekkefolge.length) })
})

describe('stans på høyre side', () => {
    it.each([[-320, null], [-345, 'gangfelt'], [-425, 'bussholdeplass'], [-470, null]])('ved x = %i', (parkerX, grunn) => {
        const { sim } = kjor(undefined, { parkerS: pa(parkerX as number, 200 + felt) })
        expect(sim.ferdig).toBe(true)
        const feil = sim.observasjoner.find(o => o.id === 'stans')
        if (grunn) expect(feil?.forklaring).toContain(grunn); else expect(feil).toBeUndefined()
    })
})

describe('fri styring', () => {
    it('merker at bilen forlater kjørefeltet', () => {
        const { id } = kjor((sim, k) => ({ ...k, ratt: sim.t > 20 ? -.6 : 0 }), { styrehjelp: false, maks: 60 })
        expect(id).toContain('utenfor')
    })
})

describe('feil blir oppdaget', () => {
    const tilfeller: [string, Sjafor, string, number][] = [
        ['kjører ut foran bilen bakfra', (sim, k) => sim.t > .5 && sim.bil.s < steder.iFelt ? { gass: 1, brems: 0, ratt: 0 } : k, 'vike-ut', steder.ut],
        ['overser høyreregelen', ignorer(steder.bjorkeveien - 40, steder.bjorkeveien + 5, 8), 'vike-hoyre', steder.bjorkeveien],
        ['overser vikepliktskiltet', ignorer(steder.svingStorgata - 30, steder.svingStorgata + 10, 7), 'vike-storgata', steder.svingStorgata],
        ['overser fotgjengeren', ignorer(steder.gangfelt - 40, steder.gangfelt + 5, 12), 'gangfelt', steder.gangfelt],
        ['kjører forbi bussen', ignorer(steder.buss - 60, steder.buss + 20, 13), 'buss', steder.buss],
        ['kjører på rødt', ignorer(steder.lyskryss - 50, steder.lyskryss, 12), 'rodt', steder.lyskryss],
        ['svinger foran møtende på grønt', (sim, k) => sim.lys.ov === 'gronn' && sim.bil.s < steder.lyskryss + 12 ? { gass: 1, brems: 0, ratt: 0 } : k, 'vike-venstresving', steder.lyskryss],
        ['tvinger seg inn i rundkjøringen', ignorer(steder.rundkjoring - 35, steder.rundkjoring + 8, 8), 'vike-rundkjoring', steder.rundkjoring],
        ['svinger foran møtende på landeveien', ignorer(steder.svingSkolen - 25, steder.svingSkolen + 12, 7), 'vike-landevei', steder.svingSkolen],
        ['bremser ikke for ballen', ignorer(steder.ball - 40, steder.ball + 6, 8), 'ball', steder.ball],
        ['svinger foran syklisten', ignorer(steder.svingPark - 25, steder.svingPark + 10, 5), 'vike-syklist', steder.svingPark],
        ['ruller forbi stoppskiltet', ignorer(steder.stopp - 12, steder.stopp + 6, 4), 'stoppskilt', steder.stopp],
    ]
    it.each(tilfeller)('%s', (_, sjafor, ventet, sted) => {
        const { sim, id } = kjor(sjafor, { tilS: sted + 40 })
        expect(sim.bil.s).toBeGreaterThan(sted + 39)
        expect(ventet === 'ball' ? id.some(i => i === 'ball' || i.startsWith('sammenstot')) : id.includes(ventet), id.join(', ')).toBe(true)
    })
    it('elgen krever bremsing', () => {
        const { id } = kjor(ignorer(steder.elg - 110, steder.elg + 10, 21), { tilS: steder.elg + 40 })
        expect(id.some(i => i === 'elg' || i.startsWith('sammenstot'))).toBe(true)
    })
    it('fart, blinklys og blikk vurderes hver for seg', () => {
        expect(kjor((sim, k) => sim.bil.s > steder.lyskryss + 30 && sim.bil.s < steder.rundkjoring - 70 ? { gass: sim.bil.v < 18 ? 1 : 0, brems: 0, ratt: 0 } : k, { tilS: steder.rundkjoring }).id.some(i => i.startsWith('fart'))).toBe(true)
        const uten = lagSimulering({ styrehjelp: true })
        const blind = { ...uten, blink: () => undefined, se: () => undefined, get t() { return uten.t }, get ferdig() { return uten.ferdig }, get inngrep() { return uten.inngrep } } as Simulering
        while (!uten.ferdig && uten.t < 700) { uten.steg(autopilot(blind), 1 / 60); if (uten.inngrep) uten.fortsett() }
        const id = uten.observasjoner.map(o => o.id)
        expect(id.filter(i => i.startsWith('blink-'))).toHaveLength(8)
        expect(id.filter(i => i.startsWith('blikk-'))).toHaveLength(9)
        expect(resultat(uten.observasjoner).bestatt).toBe(false)
    })
    it('prøven kan fullføres etter flere inngrep', () => {
        const { sim, id } = kjor((s, k) => ignorer(steder.bjorkeveien - 40, steder.bjorkeveien + 5, 8)(s, ignorer(steder.svingSkolen - 25, steder.svingSkolen + 12, 7)(s, k)))
        expect(id.filter(i => i.startsWith('vike-')).length).toBeGreaterThan(1)
        expect(sim.ferdig).toBe(true)
        expect(resultat(sim.observasjoner).bestatt).toBe(false)
    })
})

describe('ros og feil sier ikke imot hverandre', () => {
    it('roser ikke for barnet når sensor måtte bremse for det', () => {
        const sim = lagSimulering({ styrehjelp: true })
        for (let i = 0; i < 60000 && sim.bil.s < steder.ball + 60; i++) {
            sim.steg({ gass: sim.bil.v < grenseVed(sim.bil.s) / 3.6 ? 1 : 0, brems: 0, ratt: 0 }, 1 / 60)
            if (sim.inngrep) sim.fortsett()
        }
        expect(sim.observasjoner.some(o => o.tittel.includes('barnet'))).toBe(true)
        expect(sim.bra.some(b => b.includes('barnet'))).toBe(false)
    })
})

describe('bevegelsen er jevn', () => {
    it('retningen glir gjennom svingene uten sprang', () => {
        let storst = 0
        for (let s = 5; s < rute.lengde - 5; s += .05) {
            const a = rute.ved(s).h, b = rute.ved(s + .05).h
            storst = Math.max(storst, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))))
        }
        expect(storst).toBeLessThan(.012)
    })
})

describe('sikkerhetskontrollen', () => {
    const antall = kontrolloppgaver.length
    it('har ulike oppgaver med 3–4 steg, ett feil forslag og gyldig fasit', () => {
        expect(new Set(kontrolloppgaver.map(o => o.oppgave)).size).toBe(antall)
        for (const o of kontrolloppgaver) {
            expect(o.steg.length).toBeGreaterThanOrEqual(3); expect(o.steg.length).toBeLessThanOrEqual(4)
            expect(new Set([...o.steg, o.feilsteg]).size).toBe(o.steg.length + 1)
            expect(new Set(o.oppfolging.svar).size).toBe(3); expect(o.oppfolging.svar[o.oppfolging.riktig]).toBeTruthy()
        }
    })
    it('krever riktig rekkefølge bare når den betyr noe', () => {
        const fast = kontrolloppgaver.find(o => o.rekkefolge)!, fri = kontrolloppgaver.find(o => !o.rekkefolge)!
        expect(riktigUtfort(fast, fast.steg)).toBe(true)
        expect(riktigUtfort(fast, [...fast.steg].reverse())).toBe(false)
        expect(riktigUtfort(fri, [...fri.steg].reverse())).toBe(true)
        expect(riktigUtfort(fri, [...fri.steg, fri.feilsteg])).toBe(false)
        expect(riktigUtfort(fri, fri.steg.slice(1))).toBe(false)
        expect([...stokk(fast.steg)].sort()).toEqual([...fast.steg].sort())
    })
    it('setter aldri det feile forslaget på samme plass to ganger på rad, og bruker alle plassene like ofte', () => {
        const plass = [0, 0, 0, 0]; let forrige = -1
        for (let i = 0; i < 8000; i++) {
            const ut = stokkUlikt(['a', 'b', 'c', 'feil'], 'feil', forrige), n = ut.indexOf('feil')
            expect([...ut].sort()).toEqual(['a', 'b', 'c', 'feil']); expect(n).not.toBe(forrige)
            plass[n]++; forrige = n
        }
        for (const n of plass) expect(Math.abs(n - 2000)).toBeLessThan(250)
    })
    it('har svaralternativer som er omtrent like lange, så lengden ikke røper fasiten', () => {
        for (const { oppfolging: { svar, riktig } } of kontrolloppgaver) {
            const andre = svar.filter((_, i) => i !== riktig).map(s => s.length)
            expect(svar[riktig].length - Math.max(...andre), svar[riktig]).toBeLessThanOrEqual(16)
        }
    })
    it('går gjennom alle før noen gjentas, og aldri samme to ganger på rad', () => {
        let brukt: number[] = []; const trukket: number[] = []
        for (let i = 0; i < 200; i++) { const t = trekkSporsmal(brukt); brukt = t.brukt; trukket.push(t.valgt) }
        for (let i = 0; i + antall <= 200; i += antall) expect(new Set(trukket.slice(i, i + antall)).size).toBe(antall)
        expect(trukket.some((x, i) => i > 0 && x === trukket[i - 1])).toBe(false)
    })
})

describe('rundkjøringen', () => {
    it('har plass til bilen mellom kantstein, trafikkøyer og midten på alle veier gjennom', () => {
        const oyer = armer.map(a => trafikkoy(a)), { x, y } = rundkjoring
        for (const fra of armer) for (const til of armer) for (const [px, py] of gjennom(fra, til)) {
            if (Math.hypot(px - x, py - y) > rundkjoring.arm) continue
            expect(tilRundkjoring(px, py)).toBeLessThan(-1.2)
            expect(Math.hypot(px - x, py - y)).toBeGreaterThan(rundkjoring.stein + 1.2)
            for (const o of oyer) for (const [ox, oy] of o) expect(Math.hypot(px - ox, py - oy)).toBeGreaterThan(1.2)
        }
        expect(armpunkt('s', oyFra, 0)[1]).toBeGreaterThan(armpunkt('s', oyTil, 0)[1])
    })
    it('lar aldri biler kjøre inn i hverandre', () => {
        let naermest = 99
        kjor((sim, k) => {
            const n = sim.aktorer.filter(a => !a.slutt && a.folger && a.lengde > 3 && Math.hypot(a.x - rundkjoring.x, a.y - rundkjoring.y) < 40)
            n.forEach((a, i) => n.slice(i + 1).forEach(b => { naermest = Math.min(naermest, Math.hypot(a.x - b.x, a.y - b.y)) }))
            return k
        }, { tilS: steder.elg })
        expect(naermest).toBeGreaterThan(4)
    })
})
