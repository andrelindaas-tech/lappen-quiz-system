import { describe, expect, it } from 'vitest'
import { lagRygging, mellom, overlapper, ovelserekke, ovelser, ryggepilot, videre, type Rygging } from './rygging'

const ingen = { gass: 0, brems: 0, ratt: 0 }
function kjor(sim: Rygging, k: (s: Rygging) => Parameters<Rygging['steg']>[0], sek: number, stopp: (s: Rygging) => boolean = () => false, dt = 1 / 60) {
    for (let t = 0; t < sek && !stopp(sim) && !sim.inngrep; t += dt) sim.steg(k(sim), dt)
    return sim
}
const parker = (id: typeof ovelserekke[number], dt?: number) => {
    let ro = 0
    const sim = kjor(lagRygging(id), ryggepilot, 120, s => { ro = s.rygget > 3 && Math.abs(s.bil.v) < .01 && s.plassering().inne && (!s.kommer || !!s.kommer.slutt || id === 'luke') ? ro + 1 : 0; return ro > 90 }, dt)
    sim.avslutt()
    return sim
}

describe('ryggeøvelsene', () => {
    describe.each(ovelserekke)('%s', id => {
        it('har fri plass og et fritt sted å starte', () => {
            const o = ovelser[id], bil = { l: 4.1, b: 1.8 }
            for (const q of [{ ...o.start, ...bil }, { ...o.maal, ...bil }, o.stans]) for (const p of o.parkerte) expect(overlapper(q, p)).toBe(false)
            o.parkerte.forEach((a, i) => o.parkerte.slice(i + 1).forEach(b => expect(overlapper(a, b)).toBe(false)))
        })
        it.each([1 / 60, 1 / 25])('kan løses uten feil (dt %f)', dt => {
            const sim = parker(id, dt), p = sim.plassering()
            expect({ feil: sim.observasjoner.map(x => x.id), inne: p.inne, vei: p.riktigVei, ferdig: sim.ferdig }).toEqual({ feil: [], inne: true, vei: true, ferdig: true })
            expect(sim.bra.length).toBeGreaterThan(1)
        })
        it('noen kommer mens du rygger, og går videre når du venter', () => {
            const sim = parker(id)
            kjor(sim, () => ({ ...ingen, brems: 1 }), 1)
            expect(sim.kommer).toBeTruthy()
        })
    })
    describe.each(['styr', 'tips'] as const)('med hjelp (%s)', hjelp => {
        // En vanlig fører: følger rådet med forsinkelse, dreier rattet i menneskelig fart og bommer på stedet å starte fra.
        it.each(ovelserekke.flatMap(id => [[id, .4, 0], [id, .8, 0], [id, .4, 1.2], [id, .4, -1.5], [id, .6, -3]] as const))('%s lykkes med %f s forsinkelse og start %f m feil', (id, treg, tidlig) => {
            const sim = lagRygging(id, { hjelp, noenKommer: false }), { bil, ovelse: o } = sim, husk: number[] = []
            let ratt = 0, ro = 0, venter = 0
            for (let i = 0; i < 60 * 60 && !sim.inngrep && ro < 60; i++) {
                sim.se('h'); sim.se('v'); sim.se('b')
                const q = sim.plan!; husk.push(q.ratt); ratt += Math.max(-1.15 / 60, Math.min(1.15 / 60, husk[Math.max(0, i - Math.round(treg * 60))] - ratt))
                const langt = (bil.x - o.stans.x) * Math.cos(o.start.h) + (bil.y - o.stans.y) * Math.sin(o.start.h)
                let k = { gass: 1, brems: 0, ratt }
                const stopp = (g: 'D' | 'R') => { k = { gass: 0, brems: 1, ratt }; if (sim.velgGir(g)) venter = 0 }
                if (q.fase === 'framme' && q.igjen < .2) { k = { gass: 0, brems: 1, ratt }; ro++ } else ro = 0
                if (sim.gir === 'D') { if (!sim.skift && tidlig > 0 ? q.fase === 'fram' && q.igjen < tidlig : q.fase === 'rygg' && (hjelp === 'styr' || sim.rygget > .3 || langt >= -tidlig)) stopp('R') }
                else if (q.fase === 'fram' && ++venter > 40) stopp('D')
                sim.steg(k, 1 / 60)
            }
            if (id === 'luke') sim.blink('h'); sim.steg({ ...ingen, brems: 1 }, 1 / 60); sim.avslutt()
            expect({ inngrep: sim.inngrep, inne: sim.plassering().inne, feil: sim.observasjoner.map(x => x.id) }).toEqual({ inngrep: null, inne: true, feil: [] })
        })
        it.each(ovelserekke)('%s: rådene fører helt fram når noen kommer', id => {
            const sim = lagRygging(id, { hjelp }), raad = new Set<string>()
            kjor(sim, s => { raad.add(s.raad()); return ryggepilot(s) }, 90, s => s.plan!.fase === 'framme' && Math.abs(s.bil.v) < .01 && s.rygget > 3)
            raad.add(sim.raad()); sim.avslutt()
            expect(sim.observasjoner.map(x => x.id)).toEqual([])
            expect([...raad]).toContain('Bilen står på plass. Trykk Ferdig.')
        })
        it('stanser før den treffer nabobilen', () => {
            const sim = lagRygging('hoyre', { hjelp: 'tips', noenKommer: false }); sim.velgGir('R')
            kjor(sim, s => { s.se('b'); s.se('v'); s.se('h'); return { gass: 1, brems: 0, ratt: 1 } }, 30)
            expect(sim.inngrep).toBeNull(); expect(sim.observasjoner.map(x => x.id)).toContain('trangt')
            for (const p of sim.ovelse.parkerte) expect(mellom(sim.boks(), p)).toBeGreaterThan(0)
        })
    })
    it('reagerer når du ikke ser deg rundt', () => {
        const sim = lagRygging('hoyre'); sim.velgGir('R')
        kjor(sim, () => ({ ...ingen, gass: 1 }), 5)
        expect(sim.observasjoner.map(x => x.id)).toEqual(expect.arrayContaining(['blikk-bak', 'blikk-underveis']))
    })
    it('merker at sidene ikke ble sjekket', () => {
        const sim = lagRygging('hoyre'); sim.velgGir('R')
        kjor(sim, s => { s.se('b'); return { ...ingen, gass: 1 } }, 3)
        expect(sim.observasjoner.map(x => x.id)).toEqual(['blikk-sider'])
    })
    it('stanser når du treffer en parkert bil, og setter deg fri igjen', () => {
        const sim = lagRygging('hoyre'); sim.velgGir('R')
        kjor(sim, s => { s.se('b'); s.se('v'); s.se('h'); return { gass: 1, brems: 0, ratt: 1 } }, 30)
        expect(sim.inngrep?.id).toBe('dult')
        for (const p of sim.ovelse.parkerte) expect(mellom(sim.boks(), p)).toBeGreaterThan(0)
        sim.fortsett(); expect(sim.inngrep).toBeNull()
    })
    it('griper inn når du rygger mot fotgjengeren', () => {
        const funnet = new Set<string>()
        for (const ratt of [.8, .9, 1]) for (const start of [1, 1.6, 2.4]) {
            const sim = lagRygging('hoyre')
            kjor(sim, s => { const k = ryggepilot(s); if (s.gir === 'R') { s.se('b'); return { gass: s.rygget < start ? .6 : 1, brems: 0, ratt } } return k }, 60)
            sim.observasjoner.forEach(o => funnet.add(o.id))
        }
        expect([...funnet].some(x => x.startsWith('gaaende'))).toBe(true)
    })
    it('griper inn når du svinger ut i bilen som passerer', () => {
        const sim = lagRygging('luke')
        kjor(sim, s => { const k = ryggepilot(s); return s.gir !== 'R' ? k : { gass: s.kommer && s.kommer.y > s.bil.y - 9 ? 1 : 0, brems: 0, ratt: 1 } }, 40)
        expect(sim.observasjoner.some(o => /passering/.test(o.id))).toBe(true)
    })
    it('merker at bilen står utenfor plassen', () => {
        const sim = lagRygging('venstre'); sim.avslutt()
        expect(sim.observasjoner.map(x => x.id)).toEqual(['utenfor'])
    })
    it('minner om blinklys ved lukeparkering', () => {
        const sim = lagRygging('luke'); sim.avslutt()
        expect(sim.observasjoner.map(x => x.id)).toContain('blink')
    })
    it('skifter bare gir når bilen står stille', () => {
        const sim = kjor(lagRygging('hoyre'), () => ({ ...ingen, gass: 1 }), 2)
        expect(sim.velgGir('R')).toBe(false)
        kjor(sim, () => ({ ...ingen, brems: 1 }), 2)
        expect(sim.velgGir('R')).toBe(true); expect(sim.gir).toBe('R')
    })
    it('kommer seg ikke over fortauskanten', () => {
        const sim = lagRygging('luke', { noenKommer: false })
        kjor(sim, () => ({ gass: 1, brems: 0, ratt: -1 }), 12)
        const { x } = sim.bil; expect(x).toBeGreaterThan(395); expect(x).toBeLessThan(407)
    })
    it('viser banen videre slik bilen faktisk kjører', () => {
        const sim = lagRygging('hoyre', { noenKommer: false }); sim.velgGir('R')
        const v = videre({ ...sim.bil, ratt: .6 }, 'R', 3)
        kjor(sim, () => ({ gass: .4, brems: 0, ratt: .6 }), 30, s => s.rygget >= 2)
        expect(Math.min(...v.map(p => Math.hypot(p.x - sim.bil.x, p.y - sim.bil.y)))).toBeLessThan(.2)
    })
})
