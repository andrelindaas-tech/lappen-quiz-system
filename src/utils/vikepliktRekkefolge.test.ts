import { expect, it } from 'vitest'
import { vikepliktScenarios } from '../data/vikepliktScenarios'
import { drivingArrow } from './vikepliktPiler'
import { shuffleWithinLevels } from './vikepliktRekkefolge'

it('stokker alle situasjonene, men beholder de lette først', () => {
    const nivaer = vikepliktScenarios.map(s => s.level), sett = new Set<string>()
    for (let i = 0; i < 50; i++) {
        const r = shuffleWithinLevels(nivaer)
        expect([...r].sort((a, b) => a - b)).toEqual(nivaer.map((_, n) => n))
        expect(r.map(n => nivaer[n])).toEqual([...nivaer].sort())
        sett.add(r.join())
    }
    expect(sett.size).toBeGreaterThan(40)
})
it('gir kort pil rett frem, og pil gjennom hele svingen', () => {
    const rett = [{ x: 205, y: 300, rotation: 0 }, { x: 205, y: -35, rotation: 0 }]
    expect(drivingArrow(rett)).toEqual({ d: 'M 205 271 L 205 237', x: 205, y: 237, rotation: 0 })
    const venstre = [{ x: 205, y: 300, rotation: 0 }, { x: 205, y: 210, rotation: 0 }, { x: 180, y: 180, rotation: -45 }, { x: 120, y: 155, rotation: -90 }, { x: -35, y: 155, rotation: -90 }]
    const pil = drivingArrow(venstre, 3)
    expect([pil.x, pil.y]).toEqual([104, 155]); expect(pil.rotation).toBe(-90)
})
