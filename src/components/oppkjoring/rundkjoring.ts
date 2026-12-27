import { bue, type Punkt } from './bane'

// Formen på rundkjøringen. Kjørelinjer, veikant, trafikkøyer og skilt regnes ut fra de samme tallene.
// Hver arm har egne koordinater: d = avstand fra midten, t = til siden (positiv for trafikken som kjører inn).
export type Arm = 's' | 'o' | 'n' | 'v'
export const rundkjoring = { x: 400, y: 440, ytre: 15, stein: 7.6, oy: 5.6, felt: 11, arm: 44 }
export const armer: Arm[] = ['s', 'o', 'n', 'v'] // mot klokka
const R = rundkjoring, retning = { s: -90, o: 0, n: 90, v: 180 }, felt = 1.65
const runding = 13, tilRing = 55 // hjørneradius, og grader fra armen til bilen følger ringen

export const halv = (arm: Arm) => arm === 'n' ? 3.5 : 3.25
export const innover = (arm: Arm) => (retning[arm] + 180) * Math.PI / 180
export function armpunkt(arm: Arm, d: number, t: number): Punkt {
    const a = retning[arm] * Math.PI / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a))
    return [R.x + c * d - s * t, R.y + s * d + c * t]
}
// Veien blir bredere mot rundkjøringen, så det er plass til en trafikkøy mellom feltene.
const utvid = (d: number) => { const u = Math.max(0, Math.min(1, (R.arm - d) / 20)); return u * u * (3 - 2 * u) }
export const feltVed = (d: number) => felt + 1.15 * utvid(d)
export const kantVed = (arm: Arm, d: number) => halv(arm) + 1.35 * utvid(d)

// Hjørnet mellom armen og ringen er en sirkel som ligger utenfor veien, med sentrum her.
const hjornesenter = (arm: Arm) => { const c = kantVed(arm, 0) + runding; return [Math.sqrt((R.ytre + runding) ** 2 - c * c), c] }

// Veikanten fra armen og fram til midt mellom to armer.
export function veikant(arm: Arm, side: 1 | -1): Punkt[] {
    const [d0, c] = hjornesenter(arm), slutt = Math.atan2(c, d0), ut: Punkt[] = []
    for (let i = 0; i < 10; i++) { const d = R.arm + (d0 - R.arm) * i / 10; ut.push(armpunkt(arm, d, side * kantVed(arm, d))) }
    for (let i = 0; i <= 12; i++) { const a = (Math.PI / 2 - slutt) * i / 12; ut.push(armpunkt(arm, d0 - Math.sin(a) * runding, side * (c - Math.cos(a) * runding))) }
    for (let i = 1; i <= 2; i++) { const a = slutt + (Math.PI / 4 - slutt) * i / 2; ut.push(armpunkt(arm, Math.cos(a) * R.ytre, side * Math.sin(a) * R.ytre)) }
    return ut
}
// Trafikkøya mellom feltene, mot klokka.
export const oyFra = 17.4, oyTil = 32
export function trafikkoy(arm: Arm, inn = 0): Punkt[] {
    const kant: Punkt[] = [[oyFra + inn, .6 - inn * .5], [oyFra + .25 + inn, .95 - inn], [oyFra + .7 + inn, 1.1 - inn], [oyTil - .3 - inn * 4, .36 - inn], [oyTil - inn * 4, .2 - inn * .7]]
    return [...kant.map(([d, t]): Punkt => [d, -t]), ...kant.slice().reverse()].map(([d, t]) => armpunkt(arm, d, t))
}

const DELER = 48
function kurve(p: Punkt[]): Punkt[] {
    return Array.from({ length: DELER + 1 }, (_, i) => {
        const t = i / DELER, u = 1 - t, v = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
        return [0, 1].map(k => v.reduce((s, w, j) => s + w * p[j][k], 0)) as Punkt
    })
}
// Fra 60 meter før rundkjøringen og inn på ringen. side = -1 gir samme linje speilvendt, for veien ut.
function armlinje(arm: Arm, side: 1 | -1): Punkt[] {
    const g = tilRing * Math.PI / 180, slutt = [Math.cos(g) * R.felt, Math.sin(g) * R.felt], ut: Punkt[] = []
    for (let d = 60; d > 21; d -= 1.5) ut.push(armpunkt(arm, d, side * feltVed(d)))
    return [...ut, ...kurve([armpunkt(arm, 21, side * feltVed(21)), armpunkt(arm, 15.6, side * feltVed(21)), armpunkt(arm, slutt[0] + Math.sin(g) * 5.4, side * (slutt[1] - Math.cos(g) * 5.4)), armpunkt(arm, slutt[0], side * slutt[1])])]
}
// Hele veien gjennom rundkjøringen, fra 60 meter før til 60 meter etter.
export function gjennom(fra: Arm, til: Arm): Punkt[] {
    if (armer[(armer.indexOf(fra) + 1) % 4] === til) { // første avkjøring: følger hjørnet rett ut
        const t = feltVed(21), midt = kurve([armpunkt(fra, 21, t), armpunkt(fra, 12.2, t), armpunkt(til, 12.2, -t), armpunkt(til, 21, -t)])
        return [...armlinje(fra, 1).slice(0, -DELER - 1), ...midt, ...armlinje(til, -1).slice(0, -DELER - 1).reverse()]
    }
    const a = retning[fra] + tilRing; let b = retning[til] - tilRing
    while (b < a) b += 360
    return [...armlinje(fra, 1), ...bue(R.x, R.y, R.felt, a, b).slice(1, -1), ...armlinje(til, -1).reverse()]
}
// Avstand til veikanten rundt rundkjøringen (negativ på veien).
export function tilRundkjoring(x: number, y: number) {
    const dx = x - R.x, dy = y - R.y
    let minst = Math.hypot(dx, dy) - R.ytre
    for (const arm of armer) {
        const a = retning[arm] * Math.PI / 180, d = dx * Math.cos(a) + dy * Math.sin(a), t = Math.abs(dy * Math.cos(a) - dx * Math.sin(a))
        if (d > 0 && d < R.arm) minst = Math.min(minst, t - kantVed(arm, d))
        const [d0, c] = hjornesenter(arm)
        if (d > 0 && d < d0 && t < c * d / d0) minst = Math.min(minst, runding - Math.hypot(d - d0, t - c))
    }
    return minst
}
// Høyden på den grønne haugen i midten.
export const haug = (r: number) => .2 + .85 * Math.max(0, Math.cos(Math.min(1, r / (R.oy - .3)) * Math.PI / 2)) ** 1.4
