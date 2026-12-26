import type { MouseEvent, PointerEvent } from 'react'
import { describe, expect, it } from 'vitest'
import { autopilot } from './autopilot'
import { trykk } from './betjening'
import { lagSimulering } from './simulering'
import { rekkefolge } from './turer'

describe('betjening', () => {
    const ned = { button: 0 } as PointerEvent, klikk = (detail: number) => ({ detail }) as MouseEvent
    const knapp = () => { let n = 0; const k = trykk(() => { n++ }); return { ...k, antall: () => n } }
    it('et vanlig trykk teller én gang', () => { const k = knapp(); k.onPointerDown(ned); k.onClick(klikk(1)); expect(k.antall()).toBe(1) })
    it('finger nummer to virker, selv om nettleseren ikke melder om et klikk', () => {
        const k = knapp(); k.onPointerDown(ned); expect(k.antall()).toBe(1)
        k.onClick(klikk(0)); expect(k.antall()).toBe(2)   // tastatur eller skjermleser rett etterpå
    })
    it('høyre museknapp gjør ingenting', () => { const k = knapp(); k.onPointerDown({ button: 2 } as PointerEvent); expect(k.antall()).toBe(0) })
    it.each(rekkefolge)('merknadene på turen %s sier hvilket sted det gjelder', tur => {
        const steder = lagSimulering({ styrehjelp: true, tur }).opplegg.manovrer.map(m => m.hva)
        expect(new Set(steder).size).toBe(steder.length)
    })
    it.each(rekkefolge.flatMap(tur => [[tur, true], [tur, false]] as const))('turen %s uten blikk i innvendig speil, på mobil: %s', (tur, mobil) => {
        const sim = lagSimulering({ styrehjelp: true, utenSpeil: mobil, tur }), se = sim.se
        sim.se = b => { if (b !== 'm') se(b) }
        for (let i = 0; i < 60000 && !sim.ferdig; i++) { sim.steg(autopilot(sim), 1 / 60); if (sim.inngrep) sim.fortsett() }
        expect(sim.ferdig).toBe(true); expect(sim.observasjoner.map(o => o.id)).toEqual(mobil ? [] : ['speil1', 'speil2'])
    })
})
