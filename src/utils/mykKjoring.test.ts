import { describe, expect, it } from 'vitest'
import { antall, lagDetektor, motForrige, type Hendelse } from './mykKjoring'

/** Kjører gjennom farter i km/t, ett punkt i sekundet. null = ingen måling. */
function kjor(farter: (number | null)[], steg = 1000) {
    const h: Hendelse[] = [], d = lagDetektor(0, (x, ny) => { if (ny) h.push(x) })
    farter.forEach((f, i) => { if (f !== null) d({ tid: i * steg, fart: f / 3.6 }) })
    return h
}
const jevn = (f: number, n = 6) => Array<number>(n).fill(f)

describe('myk kjøring', () => {
    it('teller en hard brems én gang, og viser hele bremsingen', () => {
        const h = kjor([...jevn(60), 46, 32, 18, 5, 0, ...jevn(0)])
        expect(h).toHaveLength(1); expect(h[0]).toMatchObject({ type: 'brems', min: 0 })
        expect(h[0].fra).toBeGreaterThan(55); expect(h[0].til).toBeLessThan(6)
    })
    it('teller ikke rolig bremsing eller vanlig igangkjøring', () => {
        expect(kjor([...jevn(60), 54, 48, 42, 36, 30, 24, 18, 12, 6, 0])).toEqual([])
        expect(kjor([0, 0, 0, 5, 11, 17, 23, 29, 35, 40, 45, 50, ...jevn(50)])).toEqual([])
    })
    it('finner hard gass', () => expect(kjor([...jevn(20), 31, 42, 53, 62, ...jevn(62)]).map(x => x.type)).toEqual(['gass']))
    it('lar seg ikke lure av ett feil punkt eller et hull i målingen', () => {
        expect(kjor([...jevn(60), 20, ...jevn(60)])).toEqual([])
        expect(kjor([...jevn(80), ...Array<null>(8).fill(null), ...jevn(30)])).toEqual([])
    })
    it('skiller to bremsinger, og tåler tettere målinger', () => {
        expect(kjor([...jevn(60), 46, 32, 20, ...jevn(20, 8), ...[26, 32, 38, 44, 50], ...jevn(50), 36, 22, 10, ...jevn(10)]).map(x => x.type)).toEqual(['brems', 'brems'])
        expect(kjor([...jevn(60, 12), 53, 46, 39, 32, 25, 18, ...jevn(18, 12)], 500)).toHaveLength(1)
    })
    it('teller ikke det ledsageren har rettet, og sammenligner per mil', () => {
        const b: Hendelse = { type: 'brems', min: 1, fra: 50, til: 10 }
        expect(antall([b, { ...b, feil: true }, { ...b, type: 'gass' }], 'brems')).toBe(1)
        expect(motForrige({ brems: 2, km: 20 }, { brems: 2, km: 10 })).toBe('færre'); expect(motForrige({ brems: 1, km: 3 }, { brems: 2, km: 10 })).toBeNull(); expect(motForrige({ brems: 1, km: 10 }, { km: 10 })).toBeNull()
    })
})
