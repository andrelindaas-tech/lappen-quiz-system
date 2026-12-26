// «Prøv situasjonen på nytt»: starter litt før stedet der det gikk galt, og avslutter rett etter.
import { hoppTil, kjorFram } from './autopilot'
import type { Observasjon, Simulering } from './simulering'

const stans = (o: Observasjon) => o.id === 'stans' || o.id === 'ingenstans'
// Samme slags feil, selv om den var mer eller mindre alvorlig denne gangen.
const slag = (id: string) => /^fart(-hoy|-kritisk)?$/.test(id) ? 'fart' : id
const etterpaa = 45

/** Kjører fram til omtrent åtte sekunder før. Du overtar på rett vei, ikke midt i en sving eller mens noen venter. */
export async function kjorTilFor(sim: Simulering, o: Observasjon, avbrutt?: () => boolean) {
    if (stans(o)) return hoppTil(sim, sim.tur.instrukser.length - 1, avbrutt)
    const { bil, tur: { rute, startS } } = sim, start = o.s - Math.max(70, sim.grenseVed(o.s) / 3.6 * 8)
    if (start < startS + 20) return
    const rolig = () => bil.v > 4 && [0, 8, 16, 24].every(d => Math.abs(rute.krumning(bil.s + d)) < .01) && !sim.stoppesteder().some(s => s > bil.s && s < bil.s + 30)
    await kjorFram(sim, () => bil.s >= start && (rolig() || bil.s > o.s - 40), avbrutt)
}
export const erForbi = (sim: Simulering, o: Observasjon) => sim.ferdig || !stans(o) && sim.bil.s > o.s + etterpaa
export const gikkBra = (sim: Simulering, o: Observasjon) => !sim.observasjoner.some(x => x.alvor === 'kritisk' || slag(x.id) === slag(o.id))
