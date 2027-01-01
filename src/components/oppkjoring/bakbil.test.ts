import { describe, expect, it } from 'vitest'
import { forfra } from './felles'
import type { ForeId } from './fore'
import { kjor } from './testhjelp'
import { rekkefolge, turer } from './turer'
import { standard } from './variant'

// Avstanden fra bilen din til den som ligger bak, eller Infinity når ingen er der.
const luker = (sim: ReturnType<typeof kjor>['sim']) => sim.aktorer.filter(a => a.bak && !a.slutt).map(a => { const n = sim.tur.rute.naermest(a.x, a.y, sim.bil.s - 60, 75); return Math.abs(n.avvik) < 1.5 && n.s < sim.bil.s ? sim.bil.s - n.s - forfra - a.lengde / 2 : Infinity })

describe.each(rekkefolge)('bilen som følger etter deg på turen %s', tur => {
    const { steder } = turer[tur], bak = Object.keys(steder).filter(s => steder[s].bak)
    it('ligger bak deg en stund og kjører så sin egen vei', () => {
        const naer = new Map<number, number>()
        const { sim } = kjor((q, k) => { q.aktorer.forEach(a => { if (a.bak && !a.slutt && luker(q).some(l => l < 45)) naer.set(a.id, (naer.get(a.id) ?? 0) + 1 / 60) }); return k }, { tur })
        expect(bak.length).toBe(2); expect(naer.size).toBe(2)
        for (const sek of naer.values()) expect(sek).toBeGreaterThan(12)
        expect(Math.min(...luker(sim), 99)).toBeGreaterThan(60)
        expect(sim.observasjoner).toEqual([])
    })
    it('er der ikke når den er valgt bort', () => {
        const { sim } = kjor(undefined, { tur, variant: { utfall: { ...standard(steder), ...Object.fromEntries(bak.map(s => [s, 'ingen'])) }, fro: 0 } })
        expect(sim.aktorer.some(a => a.bak)).toBe(false)
    })
    it.each(['sol', 'regn', 'vinter'] as ForeId[])('kjører ikke på deg når du bråbremser (%s)', fore => {
        // Full brems i ett sekund og full stans, igjen og igjen.
        let minst = Infinity, tett = 0
        kjor((q, k) => {
            const l = Math.min(...luker(q), Infinity); minst = Math.min(minst, l); if (l < 20 && q.bil.v > 5) tett++
            return q.t % 14 > 10 && l < 60 ? { gass: 0, brems: 1, ratt: 0 } : k
        }, { tur, variant: { utfall: standard(steder), fro: 0, fore } })
        expect(tett).toBeGreaterThan(60); expect(minst).toBeGreaterThan(.3)
    })
})

describe('bilen bak når noe går galt', () => {
    it('holder luka åpen hvis du avbryter en forbikjøring', () => {
        let ute = 0
        const { sim, id } = kjor((q, k) => {
            const n = q.aktorer.find(a => a.type === 'traktor' && !a.slutt)
            if (n && q.opplegg.kanForbi?.() && ute < 200 && luker(q).some(l => l < 25)) { ute++; if (ute === 1) { q.se('v'); q.blink('v') } if (ute === 150) q.blink('h') }
            return k
        }, { tur: 'vest', variant: { utfall: { ...standard(turer.vest.steder), traktor: 'fri' }, fro: 0 } })
        expect(ute).toBe(200); expect(sim.ferdig).toBe(true)
        expect(id.filter(i => i.startsWith('sammenstot'))).toEqual([])
    })
    it('flytter seg når du settes tilbake etter et inngrep', () => {
        // Kjører på elgen med en bil tett bak.
        const { sim, id } = kjor((q, k) => {
            const i = q.tur.rute.naermest(120, 701.65).s - q.bil.s
            for (const l of luker(q)) expect(l).toBeGreaterThan(-.1)
            return i > 0 && i < 60 ? { gass: .5, brems: 0, ratt: 0 } : k
        }, { tur: 'sentrum' })
        expect(id.some(i => i === 'elg' || i.startsWith('sammenstot'))).toBe(true); expect(sim.ferdig).toBe(true)
        expect(id.filter(i => i.startsWith('sammenstot')).length).toBeLessThan(2)
    })
})
