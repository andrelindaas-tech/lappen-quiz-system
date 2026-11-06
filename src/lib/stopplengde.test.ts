import { describe, expect, it } from 'vitest'
import {
    bremseforhold, bremselengde, bremselengdeTorr, meterTekst, reaksjonslengdeNoyaktig, reaksjonslengdeTommel, stopplengde,
} from './stopplengde'
import { theoryTopics } from '../data/theoryData'

// Tallene i tabellen i artikkelen om bremselengde: fart, reaksjon, brems, stopp tørr, stopp våt (×2).
const ARTIKKELTABELL: [number, number, number, number, number][] = [
    [30, 9, 4.5, 13.5, 18],
    [50, 15, 12.5, 27.5, 40],
    [80, 24, 32, 56, 88],
    [100, 30, 50, 80, 130],
]

describe('Tommelfingerreglene', () => {
    it.each(ARTIKKELTABELL)('%i km/t gir samme tall som artikkelen', (fart, reaksjon, brems, torr, vat) => {
        expect(reaksjonslengdeTommel(fart)).toBeCloseTo(reaksjon)
        expect(bremselengdeTorr(fart)).toBeCloseTo(brems)
        expect(stopplengde(fart).stopp).toBeCloseTo(torr)
        expect(stopplengde(fart, { faktor: 2 }).stopp).toBeCloseTo(vat)
    })

    it('førefaktoren gjelder bare bremselengden', () => {
        const torr = stopplengde(60)
        const glatt = stopplengde(60, { faktor: 4 })
        expect(glatt.reaksjon).toBe(torr.reaksjon)
        expect(glatt.brems).toBeCloseTo(torr.brems * 4)
        expect(bremselengde(30, 9)).toBeCloseTo(40.5)
    })
})

describe('Nøyaktig reaksjonslengde', () => {
    it('40 km/t og 1,0 s gir 11 m, mens tommelfingerregelen gir 12 m', () => {
        expect(Math.round(reaksjonslengdeNoyaktig(40, 1))).toBe(11)
        expect(reaksjonslengdeTommel(40)).toBe(12)
    })
    it.each([[30, 8], [50, 14], [80, 22], [100, 28]])('%i km/t og 1 s gir ca. %i m', (fart, meter) => {
        expect(Math.round(reaksjonslengdeNoyaktig(fart, 1))).toBe(meter)
    })
    it('dobbel reaksjonstid gir dobbel reaksjonslengde, ikke fire ganger', () => {
        expect(reaksjonslengdeNoyaktig(80, 2)).toBeCloseTo(reaksjonslengdeNoyaktig(80, 1) * 2)
        expect(stopplengde(80, { reaksjonstidS: 1 }).reaksjon).toBeCloseTo(22.22, 1)
    })
})

describe('Fart og bremselengde', () => {
    it('dobbel fart gir fire ganger så lang bremselengde', () => {
        expect(bremseforhold(30, 60)).toBe(4)
        expect(bremseforhold(40, 80)).toBe(4)
        expect(bremseforhold(30, 90)).toBe(9)
        expect(bremseforhold(90, 30)).toBeCloseTo(1 / 9)
    })
    it('viser tall med norsk desimalkomma', () => {
        expect(meterTekst(27.5)).toBe('27,5')
        expect(meterTekst(56)).toBe('56')
    })
})

describe('Artikkelen om bremselengde', () => {
    const artikkel = theoryTopics.find(t => t.id === 'bremselengde')
    const tekst = JSON.stringify(artikkel)
    it('inneholder regneeksemplet for 80 km/t', () => {
        expect(tekst).toContain('24 + 32 = 56 meter stopplengde')
    })
    it('har tabellverdiene som regnemodulen gir', () => {
        for (const [, , brems, torr, vat] of ARTIKKELTABELL) {
            for (const tall of [brems, torr, vat]) expect(tekst).toContain(`${meterTekst(tall)} m`)
        }
    })
})
