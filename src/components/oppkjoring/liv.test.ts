import { describe, expect, it } from 'vitest'
import { tilVei } from './landskap'
import { prat, turer } from './liv'
import { gangfelt, veier } from './loype'

// Folk som bare er pynt, må ikke kunne forveksles med noen du har vikeplikt for.
describe('livet rundt veien', () => {
    it.each(turer)('%s fra %s til %s, side %s (%s) holder seg på fortauet', (id, fra, til, side) => {
        const v = veier.find(q => q.id === id)!, langsX = v.a[1] === v.b[1]
        for (let l = fra; l <= til; l += 1) for (const ut of [.75, 1.9]) {
            const t = side * (v.halv + ut), [x, y] = langsX ? [l, v.a[1] + t] : [v.a[0] + t, l]
            expect(tilVei(x, y), `${x}, ${y}`).toBeGreaterThan(.3)
            for (const g of gangfelt) expect(Math.hypot(g.x - x, g.y - y)).toBeGreaterThan(12)
        }
    })
    it.each(prat)('de som prater ved %s, %s står utenfor fortauet', (x, y) => {
        expect(tilVei(x, y)).toBeGreaterThan(2.2)
        for (const g of gangfelt) expect(Math.hypot(g.x - x, g.y - y)).toBeGreaterThan(20)
    })
})
