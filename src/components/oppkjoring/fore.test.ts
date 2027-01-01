import { describe, expect, it, vi } from 'vitest'
import { autopilot } from './autopilot'
import { forer, forerekke, trekkFore, type ForeId } from './fore'
import { steder } from './loype'
import { lagSimulering } from './simulering'
import { ignorer, kjor } from './testhjelp'
import { tall } from './variant'

// Tallene for bremselengde gjelder flat vei.
vi.mock('./hoyde', async original => ({ ...await original<typeof import('./hoyde')>(), helning: () => [0, 0] }))

const variant = (fore: ForeId) => ({ utfall: {}, fro: 0, fore })
// Full brems fra 50 km/t, uten reaksjonstid
function bremselengde(fore: ForeId) {
    const sim = lagSimulering({ styrehjelp: true, variant: variant(fore) })
    while (sim.bil.s < steder.svingStorgata + 40) { sim.steg(autopilot(sim), 1 / 60); if (sim.inngrep) sim.fortsett() }
    sim.bil.v = 50 / 3.6; sim.pedal.brems = 1; const fra = sim.bil.s
    while (sim.bil.v > 0) sim.steg({ gass: 0, brems: 1, ratt: 0 }, 1 / 60)
    return sim.bil.s - fra
}
describe('føre', () => {
    it('bremselengden er omtrent dobbelt så lang i regn og tre ganger så lang på snø', () => {
        const sol = bremselengde('sol')
        expect(sol).toBeGreaterThan(10); expect(sol).toBeLessThan(15)
        expect(bremselengde('skumring')).toBeCloseTo(sol, 5)
        expect(bremselengde('regn') / sol).toBeGreaterThan(1.85); expect(bremselengde('regn') / sol).toBeLessThan(2.15)
        expect(bremselengde('vinter') / sol).toBeGreaterThan(2.5); expect(bremselengde('vinter') / sol).toBeLessThan(3.1)
    })
    it('fartsgrensen kan være for fort på snø, men ikke på tørr vei', () => {
        const id = (fore: ForeId) => {
            const sim = lagSimulering({ styrehjelp: true, variant: { ...variant(fore), utfall: { elg: 'tomt' } } }), trygg = () => { sim.steg(autopilot(sim), 1 / 60); if (sim.inngrep) sim.fortsett() }
            while (sim.bil.s < steder.elg - 165) trygg()
            const naa = sim.t; while (sim.t < naa + 5) { sim.bil.v = 78 / 3.6; trygg() }
            return sim.observasjoner.map(o => o.id)
        }
        expect(id('vinter')).toContain('fart-fore')
        for (const f of ['sol', 'regn', 'skumring'] as const) expect(id(f)).toEqual([])
    })
    it('for høy fart i en glatt sving blir oppdaget', () => {
        const fort = ignorer(steder.svingStorgata - 25, steder.svingStorgata + 14, 7)
        expect(kjor(fort, { tilS: steder.gangfelt - 30, variant: { ...variant('vinter'), utfall: { storgata: 'tomt' } } }).id).toContain('fart-sving')
        expect(kjor(fort, { tilS: steder.gangfelt - 30, variant: { ...variant('sol'), utfall: { storgata: 'tomt' } } }).id).not.toContain('fart-sving')
    })
    it('litt for fort i en glatt sving går bra, men mye for fort er alvorlig', () => {
        const sving = (v: number) => kjor((sim, k) => { if (sim.bil.s < steder.svingStorgata - 12 || sim.bil.s > steder.svingStorgata + 14) return k; sim.bil.v = v; return { gass: 0, brems: 0, ratt: 0 } }, { tilS: steder.gangfelt - 30, variant: { ...variant('vinter'), utfall: { storgata: 'tomt' } } }).sim.observasjoner.find(o => o.id === 'fart-sving')?.alvor
        expect([4.9, 5.9, 8.4].map(sving)).toEqual([undefined, 'merknad', 'alvorlig'])   // 18, 21 og 30 km/t der grepet holder til 16
    })
    it('gir et råd om føret i starten, unntatt når det er tørt og lyst', () => {
        for (const f of forerekke) {
            const tips = kjor(undefined, { tilS: steder.iFelt, variant: variant(f) }).meldinger.flatMap(m => m.type === 'tips' ? [m.tekst] : [])
            expect(tips.filter(t => t === forer[f].tips)).toHaveLength(forer[f].tips ? 1 : 0)
        }
    })
    it('trekker aldri samme føre to ganger på rad', () => {
        const r = tall(5), sett = new Set<ForeId>(); let forrige: ForeId | undefined
        for (let i = 0; i < 100; i++) { const f = trekkFore(forrige, r); expect(f).not.toBe(forrige); sett.add(f); forrige = f }
        expect(sett.size).toBe(4)
    })
})
