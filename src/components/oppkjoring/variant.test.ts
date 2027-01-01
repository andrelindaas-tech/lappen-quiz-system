import { describe, expect, it } from 'vitest'
import { lagSimulering } from './simulering'
import { rekkefolge, turer } from './turer'
import { antallBra, erRolig, standard, tall, trekkVariant, type Utfall } from './variant'

describe.each(rekkefolge)('trekning av varianter for %s', tur => {
    const { steder, tips } = turer[tur], id = Object.keys(steder), fast = id.filter(s => !steder[s].bak)
    it('gir aldri samme tur to ganger på rad, og alltid nok å gjøre', () => {
        const r = tall(42), sett = Object.fromEntries(id.map(s => [s, new Set<string>()]))
        let forrige: Utfall | undefined
        for (let i = 0; i < 400; i++) {
            const { utfall } = trekkVariant(steder, forrige, r), ro = fast.map(s => erRolig(utfall[s])), tomme = ro.filter(Boolean).length
            expect(tomme).toBeGreaterThanOrEqual(2); expect(tomme).toBeLessThanOrEqual(fast.length * .4)
            expect(ro.some((x, j) => x && ro[j + 1]), 'to rolige steder på rad').toBe(false)
            if (forrige) expect(id.filter(s => utfall[s] !== forrige![s]).length).toBeGreaterThanOrEqual(Math.ceil(id.length / 3))
            id.forEach(s => sett[s].add(utfall[s])); forrige = utfall
        }
        id.forEach(s => expect([...sett[s]].sort()).toEqual(Object.keys(steder[s].utfall).sort()))
    })
    it('kan kjøres helt likt igjen', () => {
        const variant = trekkVariant(steder, undefined, tall(7)), biler = () => { const sim = lagSimulering({ styrehjelp: true, tur, variant }); for (let i = 0; i < 1800; i++) sim.steg({ gass: .3, brems: 0, ratt: 0 }, 1 / 60); return sim.aktorer.map(a => [a.type, a.farge, a.x, a.y]) }
        expect(biler()).toEqual(biler())
    })
    it('regner steder uten valgt utfall som standard', () => expect(antallBra(turer[tur], {})).toBe(turer[tur].antallBra))
    it('tips og standardutfall viser til steder som finnes', () => {
        const u = standard(steder), feil = new Proxy(u, { get: (m, n: string) => { expect(id).toContain(n); return m[n] } })
        tips.forEach(x => x.nar?.(feil))
    })
})
