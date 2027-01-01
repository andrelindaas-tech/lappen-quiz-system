import { statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { instrukslyd } from './instrukslyd'
import { turer } from './turer'

describe('Innspilte kjørebeskjeder', () => {
    for (const tur of Object.values(turer)) {
        it(tur.navn + ' har lydfil for hver instruks', () => {
            for (const { tekst } of tur.instrukser) {
                const fil = instrukslyd.get(tekst)
                expect(fil, tekst).toBeTruthy()
                const klipp = statSync('public/lyd/oppkjoring/' + fil + '.mp3', { throwIfNoEntry: false })
                expect(klipp?.isFile() && klipp.size > 0, tekst + ' (' + fil + '.mp3)').toBe(true)
            }
        })
    }
})
