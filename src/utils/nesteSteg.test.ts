import { describe, expect, it } from 'vitest'
import { ferdigheter, sistKort, sistTekst, svakesteTema } from './nesteSteg'
import type { QuizRecord } from './progressStore'

const full = (correct: number, temaer?: QuizRecord['temaer']): QuizRecord => ({ date: '2026-12-20', name: 'Full prøve', correct, total: 45, passed: correct >= 38, temaer })
const skilt = (correct: number): QuizRecord => ({ date: '2026-12-20', name: 'Skilttest', correct, total: 10, passed: correct >= 9, temaer: { skilt: { correct, total: 10 } } })

describe('neste steg', () => {
    it('viser hvor godt temaene sitter, ut fra de siste svarene', () => {
        const f = ferdigheter([
            full(38, { skilt: { correct: 9, total: 10 }, vikeplikt: { correct: 2, total: 5 }, parkering: { correct: 8, total: 8 }, lover: { correct: 7, total: 7 } }),
            full(30, { skilt: { correct: 10, total: 10 }, vikeplikt: { correct: 3, total: 5 } }),
            full(30, { skilt: { correct: 10, total: 10 } }),
            full(10, { skilt: { correct: 0, total: 10 } }),
        ])
        expect(f.map(t => [t.navn, t.niva])).toEqual([['Trafikkskilt', 'godt'], ['Parkering og stans', 'vei'], ['Vikeplikt', 'mer']])
        expect(ferdigheter([skilt(10)]).map(t => t.niva)).toEqual(['vei'])
        expect(ferdigheter([full(38, { skilt: { correct: 7, total: 7 } })])).toEqual([])
        expect(ferdigheter([])).toEqual([])
    })
    it('peker på samme svake tema i kortet og i økten', () => {
        const r = [full(38, { vikeplikt: { correct: 6, total: 9 }, skilt: { correct: 7, total: 9 } }), ...Array.from({ length: 5 }, () => skilt(9)), full(30, { vikeplikt: { correct: 8, total: 9 }, lover: { correct: 5, total: 9 } })]
        expect(svakesteTema(r)?.id).toBe('lover'); expect(ferdigheter(r).pop()?.id).toBe('lover')
    })
    it('krever nok svar før et tema kalles svakt', () => {
        expect(svakesteTema([full(30, { skilt: { correct: 0, total: 7 } })])).toBeNull()
        expect(svakesteTema([full(30, { skilt: { correct: 8, total: 10 }, vikeplikt: { correct: 4, total: 8 } })])?.id).toBe('vikeplikt')
        expect(svakesteTema([full(30, { ukjent: { correct: 0, total: 9 } })])).toBeNull()
    })
    it('sier kort hvordan det gikk sist', () => {
        const fokus = (correct: number): QuizRecord => ({ date: '2026-12-21', name: 'Feilsvar', correct, total: 9, passed: false })
        expect(sistTekst([full(37), full(31)])).toBe('Sist fikk du 37 av 45 riktige på en full prøve, 6 flere enn gangen før. Bare 1 til, så hadde du bestått.')
        expect(sistTekst([full(31), full(35)])).toBe('Sist fikk du 31 av 45 riktige på en full prøve. Les noen artikler og øv litt til, så kommer du nærmere.')
        expect(sistTekst([full(40)])).toBe('Sist besto du en full øvingsprøve med 40 av 45 riktige. Bra jobbet!')
        expect(sistTekst([skilt(8)])).toBe('Sist fikk du 8 av 10 riktige på skilttesten.')
        expect(sistTekst([fokus(2), full(36)])).toBe('Sist rettet du 2 feilsvar. Bra jobbet!')
        expect(sistTekst([fokus(0), full(36)])).not.toContain('0')
        expect(sistTekst([])).toBeNull()
        expect([sistKort([full(31)]), sistKort([fokus(2), full(31)]), sistKort([fokus(0), full(31)]), sistKort([])]).toEqual(['Sist: 31 av 45', '2 feilsvar rettet', 'Sist: 31 av 45', null])
    })
})
