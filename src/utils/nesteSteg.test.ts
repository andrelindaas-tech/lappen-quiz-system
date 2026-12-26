import { describe, expect, it } from 'vitest'
import { nesteValg, sistTekst, svakesteTema } from './nesteSteg'
import type { QuizRecord } from './progressStore'

const full = (correct: number, temaer?: QuizRecord['temaer']): QuizRecord => ({ date: '2026-12-20', name: 'Full prøve', correct, total: 45, passed: correct >= 38, temaer })
const skilt = (correct: number): QuizRecord => ({ date: '2026-12-20', name: 'Skilttest', correct, total: 10, passed: correct >= 9, temaer: { skilt: { correct, total: 10 } } })

describe('neste steg', () => {
    it('anbefaler feilsvarene først, og gir tre valg', () => {
        expect(nesteValg([skilt(5)], 5).map(v => v.id)).toEqual(['fokus', 'tema', 'full'])
    })
    it('gir fornuftige valg uten feilsvar og uten temadata', () => {
        expect(nesteValg([full(45)], 0).map(v => v.id)).toEqual(['full', 'ekspress'])
        expect(nesteValg([], 1)[0].tittel).toBe('Øv på feilsvaret ditt')
    })
    it('foreslår full prøve når feilsvarene er rettet, men resten av feilsvarene først hvis det er flere', () => {
        const fokus = { ...skilt(3), name: 'Fokusmodus' }
        expect(nesteValg([fokus, skilt(5)], 0).map(v => v.id)).toEqual(['full', 'tema', 'ekspress'])
        expect(nesteValg([fokus, skilt(5)], 5).map(v => v.id)).toEqual(['fokus', 'full', 'tema'])
        expect(nesteValg([full(35), fokus, skilt(5)], 5)[0].id).toBe('fokus')
    })
    it('krever nok svar før et tema kalles svakt', () => {
        expect(svakesteTema([full(30, { skilt: { correct: 0, total: 3 } })])).toBeNull()
        expect(svakesteTema([full(30, { skilt: { correct: 4, total: 5 }, vikeplikt: { correct: 2, total: 5 } })])?.id).toBe('vikeplikt')
        expect(svakesteTema([full(30, { ukjent: { correct: 0, total: 9 } })])).toBeNull()
    })
    it('sier riktig hvor mange som mangler til bestått', () => {
        expect(sistTekst([full(37), full(31)])).toBe('Sist fikk du 37 av 45 riktige på en full prøve, 6 flere enn gangen før. Du trenger 1 riktig til for å bestå.')
        expect(sistTekst([full(30), full(35)])).not.toContain('gangen før')
        expect(sistTekst([full(38)])).toContain('besto du')
        expect(sistTekst([skilt(8)])).toBe('Sist fikk du 8 av 10 riktige på skilttesten.')
        expect(sistTekst([])).toBeNull()
    })
    it('løfter frem feilsvarene du nettopp rettet, ikke den gamle prøven', () => {
        const fokus = (correct: number, total: number): QuizRecord => ({ date: '2026-12-21', name: 'Fokusmodus', correct, total, passed: correct === total })
        expect(sistTekst([fokus(9, 9), full(36)])).toBe('Bra jobbet! Du rettet alle de 9 feilsvarene dine. Klar for en ny full prøve?')
        expect(sistTekst([fokus(1, 1), skilt(9)])).toBe('Bra jobbet! Du rettet feilsvaret ditt. Klar for en full prøve?')
        expect(sistTekst([fokus(10, 10), full(36)], 23)).toBe('Bra jobbet! Du rettet 10 feilsvar og har 23 igjen.')
        expect(nesteValg([full(20)], 33)[0].tittel).toBe('Øv på 10 av feilsvarene dine')
        expect(sistTekst([fokus(6, 9), full(36)])).toBe('Sist rettet du 6 av 9 feilsvar.')
        expect(sistTekst([fokus(0, 2), full(36)])).not.toContain('0')
        expect(sistTekst([full(37), fokus(9, 9)])).toContain('37 av 45')
    })
})
