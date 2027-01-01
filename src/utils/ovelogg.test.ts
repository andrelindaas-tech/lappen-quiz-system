import { describe, expect, it } from 'vitest'
import { OVINGSTRINN } from '../data/ovingstrinn'
import { leggTilTur, nesteTur, tall, varighet } from './ovelogg'

const tur = (date: string) => ({ id: date, date, km: 10, minutes: 20, conditions: [], skills: [], note: '' })
describe('øvingsloggen', () => {
    it('foreslår det svakeste i første trinn som ikke er ferdig', () => {
        expect(nesteTur({})?.trinn.trinn).toBe(1)
        const forste = Object.fromEntries(OVINGSTRINN[0].ferdigheter.map(f => [f.id, 2 as const]))
        expect(nesteTur(forste)?.trinn.trinn).toBe(2)
        expect(nesteTur({ ...forste, plassering: 1 })?.ov[0].id).not.toBe('plassering')
        expect(nesteTur(Object.fromEntries(OVINGSTRINN.flatMap(t => t.ferdigheter).map(f => [f.id, 2 as const])))).toBeNull()
    })
    it('lagrer nyeste tur først, og rører ikke det dere ikke vurderte', () => {
        const d = leggTilTur({ trips: [tur('2027-01-05')], ratings: { bremsing: 2 }, goalKm: 2000 }, tur('2027-01-02'), { giring: 1 })
        expect(d.trips.map(t => t.date)).toEqual(['2027-01-05', '2027-01-02']); expect(d.ratings).toEqual({ bremsing: 2, giring: 1 })
    })
    it('leser norske tall og viser tid', () => {
        expect(tall('12,5')).toBe(12.5); expect(tall('')).toBe(0); expect(varighet(45)).toBe('45 min'); expect(varighet(120)).toBe('2 t'); expect(varighet(135)).toBe('2 t 15 min')
    })
})
