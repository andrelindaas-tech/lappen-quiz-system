import { expect, it } from 'vitest'
import { FOKUS_OKT, velgFokusOkt } from './wrongAnswersStore'

it('velger de ti eldste feilsvarene, og finner spørsmål som er slått av', () => {
    const lagret = Array.from({ length: 25 }, (_, i) => i + 1), funnet = lagret.filter(id => id !== 2 && id !== 20).reverse().map(id => ({ id }))
    const { okt, mangler } = velgFokusOkt(lagret, funnet)
    expect(okt).toHaveLength(FOKUS_OKT)
    expect(okt.map(q => q.id).sort((a, b) => a - b)).toEqual([1, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(mangler).toEqual([2, 20])
})
it('tar med alle når det er færre enn ti', () => {
    expect(velgFokusOkt([4, 7], [{ id: 7 }, { id: 4 }]).okt).toHaveLength(2)
})
