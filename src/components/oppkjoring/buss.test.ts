import { describe, expect, it } from 'vitest'
import { steder as N } from './loype'
import { kjor, type Sjafor } from './testhjelp'
import { stederSkolen as S } from './turSkolen'
import { turer, type TurId } from './turer'
import { standard } from './variant'

// Stopper med fronten et gitt antall meter forbi bakenden av bussen, og følger rolig etter så snart bussen ruller.
const RULLER = .5
function stopp(tur: TurId, sted: number, forbi: number, venter = true) {
    let klaring = Infinity, stanset = false, slapp = false
    const sjafor: Sjafor = (sim, k) => {
        const { bil } = sim, front = bil.s + 2, buss = sim.aktorer.find(a => a.type === 'buss' && Math.hypot(a.x - bil.x, a.y - bil.y) < 60)
        if (!buss || bil.s < sted - 45 || bil.s > sted + 40) return k
        // Nærmeste punkt på bussen, målt fra siden og fronten av bilen
        for (let d = -6; d <= 6; d += .5) for (const b of [-1.275, 1.275]) {
            const dx = buss.x + Math.cos(buss.h) * d - Math.sin(buss.h) * b - bil.x, dy = buss.y + Math.sin(buss.h) * d + Math.cos(buss.h) * b - bil.y
            klaring = Math.min(klaring, Math.hypot(Math.max(0, Math.abs(dx * Math.cos(bil.h) + dy * Math.sin(bil.h)) - 2.05), Math.max(0, Math.abs(dx * Math.sin(bil.h) - dy * Math.cos(bil.h)) - .92)))
        }
        if (bil.v < .1) stanset = true
        if (stanset && (buss.v > RULLER || !venter)) slapp = true
        if (slapp) return { gass: bil.v < (venter ? 2.5 : 9) ? .6 : 0, brems: 0, ratt: 0 }
        const igjen = sted + forbi - front
        return bil.v * bil.v / 7 > igjen ? { gass: 0, brems: 1, ratt: 0 } : { gass: bil.v < Math.min(8, 1 + igjen) ? .6 : 0, brems: 0, ratt: 0 }
    }
    const { sim, id } = kjor(sjafor, { tur, tilS: sted + 60, variant: { utfall: { ...standard(turer[tur].steder), buss: 'ut' }, fro: 0 } })
    return { id, ros: sim.bra.includes('Du slapp fram bussen fra holdeplassen.'), stanset, klaring }
}

describe.each([['sentrum', N.buss], ['skolen', S.buss]] as [TurId, number][])('bussen fra holdeplassen, %s', (tur, sted) => {
    it.each([-6, -2, 0, 2, 4])('gir ros når du stopper %i m forbi bakenden og følger etter med en gang', forbi => {
        const r = stopp(tur, sted, forbi)
        expect(r.stanset).toBe(true)
        expect(r.id.filter(i => /^(buss|sammenstot|stille)/.test(i))).toEqual([])
        expect(r.ros).toBe(true)
        expect(r.klaring).toBeGreaterThan(.3)
    })
    it('gir fortsatt feil når du kjører forbi mens bussen blinker', () => {
        const r = stopp(tur, sted, 9, false)
        expect(r.id).toContain('buss'); expect(r.ros).toBe(false)
    })
})
