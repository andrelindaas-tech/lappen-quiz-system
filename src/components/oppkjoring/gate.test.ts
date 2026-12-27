import { expect, it } from 'vitest'
import { gatesteder } from './gate'
import { tilVei, torg } from './landskap'
import { gangfelt, kryss, skilt } from './loype'

// Pynten skal aldri stå i veien, på fortauet eller skjule noe eleven må se.
it('trær, benker og kasser står trygt unna vei, kryss, gangfelt og skilt', () => {
    const steder = gatesteder(torg)
    expect(steder.length).toBeGreaterThan(12)
    for (const q of steder) {
        expect(tilVei(q.x, q.y), JSON.stringify(q)).toBeGreaterThan(2.3)
        for (const k of kryss) expect(Math.hypot(k.x - q.x, k.y - q.y)).toBeGreaterThan(25)
        for (const g of gangfelt) expect(Math.hypot(g.x - q.x, g.y - q.y)).toBeGreaterThan(25)
        for (const s of skilt) expect(Math.hypot(s.x - q.x, s.y - q.y)).toBeGreaterThan(8)
    }
})
