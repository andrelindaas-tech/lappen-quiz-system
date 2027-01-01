import { svingen } from './loype'
import { byen, kartFor, naermestStykke, type Kart, type Knute, type Omraade } from './kart'
import { rundkjoring } from './rundkjoring'

// Høyden på terrenget. Hver vei har en lengdeprofil, og terrenget mellom veiene følger de nærmeste.
// Tallene er [sted langs veien, høyde i meter, stigning]. I kryssene er høyden den samme for alle veiene,
// og stigningen er null, så kryssene er flate. Alt ganges med «bratt», så hele landskapet kan justeres samlet.
const bratt = 1.5
const profil: Record<string, Knute[]> = {
    granveien: [[-90, 6, -.01], [-14, 5.2, -.01], [102, 2.8, 0], [116, 2.8, 0], [194, 0, 0]],
    bjorkeveien: [[-120, 1.6, .012], [-8, 2.8, 0], [8, 2.8, 0], [120, 5.2, .015]],
    storgata: [[-620, 9, -.02], [-268, 4, 0], [-252, 4, 0], [-108, 1.4, 0], [-92, 1.4, 0], [-8, 0, 0], [8, 0, 0], [90, 1.6, .01], [185, 2, .01], [292, 4.4, 0], [308, 4.4, 0], [390, 4, 0], [410, 4, 0], [620, 10, .03]],
    industriveien: [[40, 7.5, -.02], [192, 4.4, 0]],
    fjordveien: [[-60, 10, -.02], [190, 4, 0], [210, 4, 0], [396, 10.5, 0]],
    'rundkjoring-ost': [[444, 10.5, 0], [600, 13, .02]],
    'rundkjoring-vest': [[220, 7.4, .025], [356, 10.5, 0]],
    elveveien: [[-92, 7, 0], [55, 3.2, 0], [220, 7.4, .025]],
    'landevei-nord': [[484, 10.5, 0], [600, 14, .042]],
    'landevei-vest': [[-420, 18, -.03], [-112, 9, 0], [-88, 9, 0], [50, 12, .014], [170, 13.8, .018], [300, 16.6, .02]],
    skoleveien: [[208, 1.4, 0], [430, 7, 0], [450, 7, 0], [688, 9, 0]],
    parkveien: [[-252, 10, 0], [-108, 7, 0]],
    sjoveien: [[208, 4, 0], [430, 10, 0], [450, 10, 0], [560, 13, .025]],
}
const svingprofil: Knute[] = [[0, 14, .042], [Math.PI / 2 * svingen.r, 16.6, -.02]]

function ved(p: Knute[], l: number) {
    if (l <= p[0][0]) return p[0][1]
    for (let i = 1; i < p.length; i++) if (l <= p[i][0]) {
        const [a, ha, sa] = p[i - 1], [b, hb, sb] = p[i], L = b - a, t = (l - a) / L, u = 1 - t
        return ha * (1 + 2 * t) * u * u + sa * L * t * u * u + hb * t * t * (3 - 2 * t) - sb * L * t * t * u
    }
    return p[p.length - 1][1]
}
const myk = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function lagHoyde({ veier, profil: egne, aaser, midt }: Kart): Hoyde {
  const linjer = veier.filter(v => !v.bue).map(v => ({ langsX: v.a[1] === v.b[1], fast: v.a[1] === v.b[1] ? v.a[1] : v.a[0], fra: v.a[1] === v.b[1] ? v.a[0] : v.a[1], til: v.a[1] === v.b[1] ? v.b[0] : v.b[1], p: egne[v.id] ?? profil[v.id] }))
  const buer = veier.filter(v => v.bue).map(v => ({ v, p: egne[v.id] }))
  return (x, y) => {
    let sum = 0, vekt = 0, minst = Infinity
    const ta = (d2: number, h: number) => { const w = 1 / ((d2 + 1) * (d2 + 1)); sum += w * h; vekt += w; if (d2 < minst) minst = d2 }
    for (const v of linjer) {
        const l = v.langsX ? x : y, t = (v.langsX ? y : x) - v.fast, n = l < v.fra ? v.fra : l > v.til ? v.til : l
        ta(t * t + (l - n) * (l - n), ved(v.p, n))
    }
    for (const b of buer) { const [d2, l] = naermestStykke(b.v, x, y); ta(d2, ved(b.p, l)) }
    const dx = x - svingen.x, dy = y - svingen.y
    if (dx > 0 && dy > 0) { const d = Math.sqrt(dx * dx + dy * dy) - svingen.r; ta(d * d, ved(svingprofil, Math.atan2(dy, dx) * svingen.r)) }
    const r = Math.max(0, Math.sqrt((x - rundkjoring.x) ** 2 + (y - rundkjoring.y) ** 2) - 24)
    ta(r * r, 10.5)
    // Koller i skogen, i god avstand fra veiene. Langt ute flater terrenget ut mot fjellene.
    const d = Math.sqrt(minst), kolle = d < 24 ? 0 : myk(24, 105, d) * (8 + 6 * Math.sin(x / 41 + 1) * Math.cos(y / 37) + 4 * Math.sin((x + y) / 59))
    let aas = 0
    for (const a of aaser) { const u = 1 - Math.sqrt(((x - a.x) / a.rx) ** 2 + ((y - a.y) / a.ry) ** 2); if (u > 0) aas += a.h * myk(0, .3, u) }
    const ute = Math.sqrt((x - midt[0]) * (x - midt[0]) + (y - midt[1]) * (y - midt[1]))
    return (sum / vekt * bratt + kolle + aas) * (ute < 660 ? 1 : 1 - myk(660, 850, ute))
  }
}
export const hoyde = lagHoyde(byen)
const hoyder = new WeakMap<Omraade, Hoyde>()
export function hoydeFor(o?: Omraade): Hoyde {
    if (!o) return hoyde
    let h = hoyder.get(o)
    if (!h) hoyder.set(o, h = lagHoyde(kartFor(o)))
    return h
}

// Hvor bratt det er her: meter opp per meter mot øst og mot nord.
export function helning(x: number, y: number, h: Hoyde = hoyde): [number, number] {
    return [(h(x + 1, y) - h(x - 1, y)) / 2, (h(x, y + 1) - h(x, y - 1)) / 2]
}
export type Hoyde = (x: number, y: number) => number
export const flatt: Hoyde = () => 0

// Terrenget tegnes som et rutenett. Ting som står utenfor veien, må følge rutene og ikke den nøyaktige høyden.
// Bakken ligger litt lavere enn veien, så den aldri stikker opp gjennom asfalten.
export const ruter = { steg: 8, x0: -664, y0: -144, nx: 167, ny: 127, senket: .07 }
export function lagBakke(h: Hoyde, midt = 0): Hoyde {
    const { steg, y0, nx, ny, senket } = ruter, x0 = ruter.x0 + midt, z = new Float32Array(nx * ny)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = h(x0 + i * steg, y0 + j * steg) - senket
    return (x, y) => {
        const u = (x - x0) / steg, w = (y - y0) / steg, i = Math.floor(u), j = Math.floor(w)
        if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return h(x, y) - senket
        const a = u - i, b = w - j, k = j * nx + i, z00 = z[k], z11 = z[k + nx + 1]
        // Rutene er delt på skrå fra sørvest til nordøst.
        return a > b ? z00 + (z[k + 1] - z00) * a + (z11 - z[k + 1]) * b : z00 + (z[k + nx] - z00) * b + (z11 - z[k + nx]) * a
    }
}
