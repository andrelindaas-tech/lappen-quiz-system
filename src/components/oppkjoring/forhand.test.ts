import { beforeEach, expect, it, vi } from 'vitest'

const bygget: { flate: HTMLCanvasElement, fjern: ReturnType<typeof vi.fn>, tegn: ReturnType<typeof vi.fn> }[] = []
let feil = false
vi.mock('./modeller', () => ({ hentModeller: vi.fn(async () => new ArrayBuffer(0)) }))
vi.mock('./verden', () => ({ lagVerden: async (flate: HTMLCanvasElement) => {
    if (feil) throw new Error('ingen 3D')
    const v = { flate, fjern: vi.fn(), tegn: vi.fn(), nullstill: vi.fn(), storrelse: vi.fn() }; bygget.push(v); return v
} }))
import { byggSnart, kast, leverBy, taBy } from './forhand'

const vent = (ms = 30) => new Promise(r => setTimeout(r, ms))
const spar = (paa: boolean) => vi.stubGlobal('navigator', { connection: { saveData: paa } })
beforeEach(async () => { vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.stubGlobal('innerWidth', 1200); vi.stubGlobal('document', { createElement: () => ({ setAttribute() {} }) }); kast(); await vent(); bygget.length = 0; feil = false; spar(false) })

it('turen bruker byen som ble bygget under sikkerhetskontrollen, med de første bildene tegnet', async () => {
    byggSnart({ tur: 'sentrum' }, 0); await vent(600)
    const v = await taBy({ tur: 'sentrum' }).verden
    expect(bygget).toHaveLength(1); expect(v).toBe(bygget[0]); expect(bygget[0].tegn).toHaveBeenCalledTimes(4); expect(bygget[0].fjern).not.toHaveBeenCalled()
})
it('starter eleven før byen er ferdig, bygges den ikke to ganger', async () => {
    byggSnart({ tur: 'sentrum' }, 0); await vent(5)
    await taBy({ tur: 'sentrum' }).verden; await vent(150)
    expect(bygget).toHaveLength(1); expect(bygget[0].tegn.mock.calls.length).toBeLessThan(2)
})
it('en by for en annen tur rives, og riktig by bygges', async () => {
    byggSnart({ tur: 'sentrum' }, 0); await vent()
    await taBy({ tur: 'bolig' }).verden; await vent()
    expect(bygget).toHaveLength(2); expect(bygget[0].fjern).toHaveBeenCalledOnce(); expect(bygget[1].fjern).not.toHaveBeenCalled()
})
it('byen rives når turen er slutt, men ikke hvis den tas i bruk igjen med en gang', async () => {
    const by = taBy({ tur: 'sentrum' }); await by.verden
    leverBy(by, false); expect(taBy({ tur: 'sentrum' })).toBe(by); await vent(); expect(bygget[0].fjern).not.toHaveBeenCalled()
    leverBy(by, false); await vent(); expect(bygget[0].fjern).toHaveBeenCalledOnce()
})
it('en ødelagt by brukes ikke om igjen, og en mislykket forhåndsbygging prøves på nytt', async () => {
    const by = taBy({ tur: 'sentrum' }); await by.verden
    leverBy(by, true); const ny = taBy({ tur: 'sentrum' }); await ny.verden; expect(ny).not.toBe(by)
    kast(); feil = true; byggSnart({ tur: 'skolen' }, 0); await vent(); feil = false
    expect(await taBy({ tur: 'skolen' }).verden).toBeTruthy()
})
it('laster ikke på forhånd med datasparing', async () => {
    spar(true); byggSnart({ tur: 'sentrum' }, 0); await vent(); expect(bygget).toHaveLength(0)
})
