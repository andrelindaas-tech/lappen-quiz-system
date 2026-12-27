// Kjøres av variasjon.*.test.ts. Delt på flere filer, så turene testes samtidig.
import { describe, expect, it } from 'vitest'
import { autopilot } from './autopilot'
import { lagSimulering, type Simulering } from './simulering'
import { kjor, krasjvakt } from './testhjelp'
import { turer, type TurId } from './turer'
import { antallBra, standard, tall, trekkVariant, type Variant } from './variant'

// En trygg fører skal klare alle utfall uten feil, og få den rosen som er lovet.
function provekjor(tur: TurId, variant: Variant) {
    const vakt = krasjvakt(), { sim } = kjor(vakt.sjafor, { tur, variant })
    return { feil: sim.observasjoner.map(o => `${o.id} @${Math.round(o.s)}`), ferdig: sim.ferdig, krasj: vakt.krasj(), bra: sim.bra.length, lister: sim.bra, stopp: vakt.stopp() }
}
const iOrden = (tur: TurId, variant: Variant) => {
    const r = provekjor(tur, variant)
    const hva = `${JSON.stringify(variant)} ga ${JSON.stringify(r)}`
    expect(r.feil, hva).toEqual([])
    expect(r.krasj, hva).toBe('')
    expect(r.ferdig, hva).toBe(true)
    expect(r.bra, hva).toBe(antallBra(turer[tur], variant.utfall))
    expect(r.stopp, hva).toBeLessThan(75)
}

export const testUtfall = (tur: TurId) => describe('utfallene på turen ' + tur, () => {
    const { steder } = turer[tur], vanlig = standard(steder)
    const alle = Object.entries(steder).flatMap(([sted, s]) => Object.keys(s.utfall).slice(1).map(u => [sted, u]))
    it.each(alle)('%s: %s', (sted, u) => iOrden(tur, { utfall: { ...vanlig, [sted]: u }, fro: 0 }))
    it('ser du deg ikke for, får du merknad også der det er tomt', () => {
        const tomt = Object.fromEntries(Object.entries(steder).map(([id, s]) => [id, s.utfall.tomt ? 'tomt' : id === 'lys' ? 'gront' : Object.keys(s.utfall)[0]]))
        const sim = lagSimulering({ styrehjelp: true, tur, variant: { utfall: tomt, fro: 0 } })
        const blind = { ...sim, se: () => undefined, get t() { return sim.t }, get ferdig() { return sim.ferdig }, get inngrep() { return sim.inngrep } } as Simulering
        while (!sim.ferdig && sim.t < 700) { sim.steg(autopilot(blind), 1 / 60); if (sim.inngrep) sim.fortsett() }
        expect(sim.bra.filter(b => b.includes('selv om'))).toEqual([])
        const blikksteder = Object.values(steder).filter(s => s.utfall.tomt?.[1]).map(s => s.navn), merknader = sim.observasjoner.filter(o => o.tema === 'observasjon' || o.id.startsWith('blikk')).map(o => o.id)
        expect(merknader.length, `${blikksteder.join(', ')} mot ${merknader.join(', ')}`).toBeGreaterThanOrEqual(blikksteder.length)
    })
})
export const testTilfeldige = (tur: TurId) => describe('tilfeldige varianter av turen ' + tur, () => {
    it.each(Array.from({ length: 24 }, (_, i) => i + 1))('variant %i', i => iOrden(tur, trekkVariant(turer[tur].steder, undefined, tall(i * 7919))))
})
// Regn og snø. De fem første variantene går innom alle utfall på hvert sted.
export const testFore = (tur: TurId) => describe.each(['regn', 'vinter'] as const)('turen ' + tur + ' på føret %s', fore => {
    const { steder } = turer[tur]
    it.each([0, 1, 2, 3, 4])('utfall nummer %i på alle steder', i => iOrden(tur, { utfall: Object.fromEntries(Object.entries(steder).map(([id, s]) => { const u = Object.keys(s.utfall); return [id, u[i % u.length]] })), fro: 0, fore }))
    it.each(Array.from({ length: 10 }, (_, i) => i + 1))('tilfeldig variant %i', i => iOrden(tur, { ...trekkVariant(steder, undefined, tall(i * 104729)), fore }))
})
