import { forfra } from './felles'
import { maksBrems, tryggFart } from './fore'
import { type Kontroll, type Simulering } from './simulering'

// Kjører fram med autopilot til du sier stopp. Feil og ros underveis teller ikke.
// Tar en liten pause innimellom, så siden ikke fryser.
export async function kjorFram(sim: Simulering, framme: () => boolean, avbrutt: () => boolean = () => false) {
    if (framme()) return
    const { styrehjelp } = sim.valg
    for (let i = 1; i < 60000 && !framme() && !sim.ferdig; i++) {
        if (i % 400 === 0) await new Promise(r => setTimeout(r))
        if (avbrutt()) return
        sim.valg.styrehjelp = true; sim.steg(autopilot(sim), 1 / 60); sim.valg.styrehjelp = styrehjelp
        if (sim.inngrep) sim.fortsett()
    }
    sim.observasjoner.length = sim.bra.length = 0
}
// Til en instruks, så du kan øve bare på resten. Stansen til slutt starter rett før beskjeden, ikke før svingen i forkant.
export function hoppTil(sim: Simulering, instruks: number, avbrutt?: () => boolean) {
    const { instrukser } = sim.tur, s = instrukser[instruks].s - (instruks === instrukser.length - 1 ? 3 : 25)
    return kjorFram(sim, () => sim.bil.s >= s, avbrutt)
}

// En trygg prøvekjører. Brukes i testene, og til å kjøre gjennom løypa under utvikling (?auto).
export function autopilot(sim: Simulering, valg: { parkerS?: number } = {}): Kontroll {
    const { bil, opplegg, grenseVed, tur: { rute } } = sim, parkerS = valg.parkerS ?? opplegg.stans.plass
    const { fore } = sim, mykt = Math.min(2.6, maksBrems * fore.grep * .6), fart = (s: number) => tryggFart(fore, grenseVed(s)) / 3.6 - .5
    if (sim.t % 6 < .02) sim.se('m')
    for (const m of opplegg.manovrer) {
        const igjen = m.s - bil.s
        if (igjen < 0 || igjen > (m.id === 'avkjoring' ? 9 : 45)) continue
        if (bil.blink !== m.blink) sim.blink(m.blink)
        if (m.blikk && igjen < 22 && sim.t % 2 < .02) sim.se(m.blikk)
    }
    for (const p of opplegg.seTil) if (bil.s > p.s - 25 && bil.s < p.s && sim.t % 2 < .02) sim.se(p.blikk)
    // Farten begrenses av skilt, svinger og stedene der noen må slippes fram.
    let maal = fart(bil.s)
    const senk = (avstand: number, v: number) => { maal = Math.min(maal, Math.sqrt(v * v + 2 * mykt * Math.max(0, avstand))) }
    for (let d = 0; d < (fore.grep < 1 ? 170 : 110); d += 3) {
        const s = bil.s + d
        senk(d, fart(s))
        senk(d, Math.sqrt(Math.min(2, maksBrems * fore.grep * .6) / Math.max(.002, Math.abs(rute.krumning(s)))))
    }
    for (const p of opplegg.sakte ?? []) if (bil.s < p.s) senk(p.s - bil.s, p.v)
    maal = Math.min(maal, opplegg.maksNaa?.() ?? Infinity)
    if (opplegg.tilSiden?.() && bil.blink !== 'h') sim.blink('h')
    for (const s of sim.stoppesteder()) { const d = s - bil.s - forfra - .5; if (d > -1.5) maal = d < .15 ? 0 : Math.min(maal, Math.sqrt(2 * mykt * d)) }
    for (const a of sim.aktorer) {
        if (a.slutt || !a.folger) continue
        const n = rute.naermest(a.x, a.y, bil.s + 25, 40)
        if (Math.abs(n.avvik) < 1.5 && n.s > bil.s && Math.cos(a.h - bil.h) > .7) senk(n.s - bil.s - forfra - a.lengde / 2 - 3 - bil.v * 1.6 * fore.avstand, a.v * (fore.grep < 1 ? .8 : .9))
    }
    if (bil.s > opplegg.stans.fra + 12) {
        const d = parkerS - bil.s
        if (d < 40 / Math.min(1, mykt / 2)) { if (bil.blink !== 'h') sim.blink('h'); if (sim.t % 2 < .02) sim.se('h'); maal = d < .3 ? 0 : Math.min(maal, Math.sqrt(2 * Math.min(2, mykt) * d)) }
    }
    const feil = maal - bil.v
    return { gass: feil > 0 ? Math.min(1, feil * .9 + .12) : 0, brems: feil < -.25 || maal === 0 ? Math.min(1, -feil * .45 / fore.grep + (maal === 0 ? .35 : 0)) : 0, ratt: 0 }
}
