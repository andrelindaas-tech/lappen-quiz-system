import { expect, it } from 'vitest'
import { autopilot } from './autopilot'
import { stederSkolen as S } from './turSkolen'
import { lagSimulering } from './simulering'
import { turer } from './turer'
import { standard } from './variant'

// På vei tilbake er det flere som bruker Skoleveien samtidig. Barnet og bussen skal ikke havne oppå andre.
const kombinasjoner = ['bil', 'to', 'syklist', 'tomt'].flatMap(hoyre => ['hoyre', 'venstre'].flatMap(ball => (['sol', 'regn', 'vinter'] as const).map(fore => [hoyre, ball, fore] as const)))
it.each(kombinasjoner)('høyre: %s, ball fra %s, %s', (hoyre, ball, fore) => {
    const sim = lagSimulering({ styrehjelp: true, tur: 'skolen', variant: { utfall: { ...standard(turer.skolen.steder), hoyre, ball }, fro: 0, fore } })
    const tett: string[] = []; let stille = 0, lengst = 0
    while (sim.bil.s < S.storgata - 20 && sim.t < 600) {
        sim.steg(autopilot(sim), 1 / 60); if (sim.inngrep) sim.fortsett()
        const barnet = sim.aktorer.filter(a => (a.type === 'barn' || a.type === 'ball') && Math.abs(a.y - 372) < 8 && Math.abs(a.x + 100) < 3.4)
        for (const b of barnet) for (const a of sim.aktorer) if (a.lengde > 1 && a.type !== 'varebil' && !a.slutt && Math.abs(a.y - b.y) < a.lengde / 2 + .4 && Math.abs(a.x - b.x) < a.bredde / 2 + .3) tett.push(`${b.type} og ${a.type} ved ${a.x.toFixed(1)}, ${a.y.toFixed(1)}`)
        // Bussen skal ikke bli stående i veien etter at den har kjørt ut.
        const buss = sim.aktorer.find(a => a.type === 'buss' && a.s > 38 && a.y > 430 && a.x > -90)
        stille = buss && buss.v < .1 ? stille + 1 / 60 : 0; lengst = Math.max(lengst, stille)
    }
    expect([...new Set(tett)].slice(0, 3)).toEqual([])
    expect(lengst).toBeLessThan(1)
})
