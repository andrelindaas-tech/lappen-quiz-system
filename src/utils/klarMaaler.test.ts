import { describe, expect, it } from 'vitest'
import { KLAR, klarMaaler } from './klarMaaler'
import { FULL_KRAV, FULL_TOTALT } from './nesteSteg'
import type { QuizRecord } from './progressStore'

const NAA = Date.parse('2026-12-26T12:00:00Z')
const prove = (feil: number, dagerSiden = 1, mer: Partial<QuizRecord> = {}): QuizRecord => ({
    date: new Date(NAA - dagerSiden * 864e5).toISOString(), name: 'Full prøve', correct: 45 - feil, total: 45, passed: feil <= 7, ...mer,
})
const maal = (...r: QuizRecord[]) => klarMaaler(r, NAA)

describe('Er du klar?', () => {
    it('ber om flere prøver når det er færre enn tre', () => {
        expect(maal()).toMatchObject({ status: 'start', tekst: 'Ta tre fulle prøver, så ser du hvordan du ligger an.', prover: [] })
        expect(maal(prove(5), prove(5))).toMatchObject({ status: 'start', tekst: 'Ta én full prøve til, så ser du hvordan du ligger an.' })
    })
    it('skiller mellom klar, nesten klar og ikke klar', () => {
        expect(maal(prove(6), prove(6), prove(6)).status).toBe('klar')
        expect(maal(prove(7), prove(7), prove(7)).status).toBe('klar')
        expect(maal(prove(5), prove(8), prove(6)).status).toBe('nesten')
        expect(maal(prove(8), prove(8), prove(8)).status).toBe('nesten')
        expect(maal(prove(9), prove(9), prove(9))).toMatchObject({ status: 'ikke', tekst: 'Du har 9 feil i snitt. Målet er maks 7.', tema: null })
        expect(maal(prove(8), prove(8), prove(9))).toMatchObject({ status: 'ikke', tekst: 'Du har 8,3 feil i snitt. Målet er maks 7.' })
    })
    it('nevner det svakeste temaet når det finnes', () => {
        const temaer = { vikeplikt: { correct: 2, total: 6 }, skilt: { correct: 5, total: 6 } }
        expect(maal(prove(12, 1, { temaer }), prove(10), prove(11)).tema?.navn).toBe('vikeplikt')
    })
    it('teller bare fulle prøver fra de siste 14 dagene', () => {
        const tema = prove(0, 1, { name: 'Skilttest', total: 10, correct: 10 }), kort = prove(0, 1, { total: 30, correct: 30 })
        expect(maal(tema, kort, prove(5), prove(5)).status).toBe('start')
        expect(maal(prove(5), prove(5), prove(5, 15))).toMatchObject({ status: 'start', varsel: 'Prøver som er eldre enn 14 dager, teller ikke.' })
        expect(maal(prove(5), prove(5), prove(5, 13)).status).toBe('klar')
    })
    it('bruker de tre siste, og viser den eldste først', () => {
        expect(maal(prove(4, 1), prove(5, 2), prove(6, 3), prove(20, 4)).prover.map(p => p.feil)).toEqual([6, 5, 4])
    })
    it('sier ikke «klar» når mange av spørsmålene er sett før', () => {
        const sett = maal(prove(3, 1, { settFor: 30 }), prove(3, 2, { settFor: 25 }), prove(3, 3, { settFor: 20 }))
        expect(sett.status).toBe('nesten'); expect(sett.varsel).toContain('sett mange av spørsmålene før'); expect(sett.tekst).not.toContain('klar ut')
        expect(maal(prove(3, 1, { settFor: 20 }), prove(3, 2, { settFor: 20 }), prove(3, 3, { settFor: 20 })).status).toBe('klar')
        expect(maal(prove(3), prove(3), prove(3)).varsel).toBeNull()
    })
    it('har samme mål som den ekte prøven', () => expect(KLAR.maksFeil).toBe(FULL_TOTALT - FULL_KRAV))
})
