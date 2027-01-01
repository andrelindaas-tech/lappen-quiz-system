import { avrundet, type Punkt } from './bane'
import { veibane, type Omraade } from './kart'
import { lagSkilt, nord, ost, sor, vest as motVest, type Vei } from './loype'

// Området vest for byen: jernbanen, den smale veien med møteplasser, landeveien ytterst og gatetunet.
export const smalHalv = 2.1
const smal: Punkt[] = avrundet([[-1000, 200], [-1000, 330, 60], [-930, 425, 45], [-1044, 532, 24], [-1000, 625, 50], [-1000, 700]])
const smalvei: Vei = { id: 'smalveien', a: [-1000, 200], b: [-1000, 700], halv: smalHalv, fortau: false, bue: smal }
const lauvvei: Vei = { id: 'lauvveien', a: [-420, 700], b: [-302, 560], halv: 3.25, fortau: true, fri: [9.5, 1], bue: avrundet([[-420, 700], [-420, 560, 16], [-302, 560]]) }
export const smalbane = veibane(smalvei), lauvbane = veibane(lauvvei)
export const jernbane = -700                    // jernbanen går rett nordover ved denne x-en
export const tunnel = 396                       // og inn i åsen her
const L = smalbane.lengde

// Langs den smale veien, i meter fra Storgata
export const plass = { fra: 74, til: 104 }      // møteplassen, på venstre side når du kjører nordover
const langs = (y: number, etter = 0) => { let best = 0, d = Infinity; for (let l = etter; l < L; l += .5) { const q = Math.abs(smalbane.ved(l).y - y); if (d > q) { d = q; best = l } } return best }
export const krapp = langs(532)                 // den krappe svingen
const ved = (l: number, t: number) => { const p = smalbane.ved(l, t); return [p.x, p.y, p.h] as const }

export const vestomraadet: Omraade = {
    veier: [
        { id: 'storgata-vest', a: [-1100, 200], b: [-620, 200], halv: 3.25, fortau: false, midt: 'stiplet', kant: true },
        { id: 'landevei-ytre', a: [-1100, 700], b: [-420, 700], halv: 3.5, fortau: false, midt: 'stiplet', kant: true },
        { id: 'sjoveien', a: [-260, 200], b: [-260, 640], halv: 3.25, fortau: true },
        { id: 'tunet', a: [-302, 560], b: [-260, 560], halv: 3.25, fortau: false, slag: 'tun' },
        { id: 'jernbane', a: [jernbane, -140], b: [jernbane, tunnel], halv: 2.2, fortau: false, slag: 'bane' },
        smalvei, lauvvei,
    ],
    profil: {
        'storgata-vest': [[-1100, 7.6, 0], [-1008, 8, 0], [-992, 8, 0], [-716, 10.2, 0], [-684, 10.2, 0], [-620, 9, -.02]],
        'landevei-ytre': [[-1100, 12.6, 0], [-1008, 13, 0], [-992, 13, 0], [-428, 18, 0], [-420, 18, 0]],
        'landevei-vest': [[-420, 18, 0], [-412, 18, 0], [-112, 9, 0], [-88, 9, 0], [50, 12, .014], [170, 13.8, .018], [300, 16.6, .02]],
        sjoveien: [[208, 4, 0], [430, 10, 0], [450, 10, 0], [552, 13, 0], [568, 13, 0], [640, 14.4, .02]],
        tunet: [[-302, 13.5, -.012], [-268, 13, 0], [-252, 13, 0]],
        jernbane: [[-140, 9.6, 0], [180, 10.2, 0], [220, 10.2, 0], [396, 10.8, 0]],
        smalveien: [[0, 8, 0], [10, 8, 0], [150, 9.4, .015], [krapp, 13.4, .006], [L - 90, 12.4, -.004], [L - 10, 13, 0], [L, 13, 0]],
        lauvveien: [[0, 18, 0], [9, 18, 0], [lauvbane.lengde, 13.5, -.012]],
    },
    kryss: [
        { x: -1000, y: 200, n: smalHalv, s: 0, o: 3.25, v: 3.25 }, { x: -1000, y: 700, n: 0, s: smalHalv, o: 3.5, v: 3.5 },
        { x: -420, y: 700, n: 0, s: 3.25, o: 3.5, v: 3.5 }, { x: -260, y: 560, n: 3.25, s: 3.25, o: 0, v: 3.25 },
    ],
    lommer: [{ x0: -522, x1: -480, y0: 203.25, y1: 205.65 }],
    innkjorsler: [{ vei: 'storgata', side: 1, fra: -603, til: -597, dybde: 14 }],
    moteplasser: [{ vei: 'smalveien', ...plass, side: -1, bredde: 2.7 }, { vei: 'smalveien', fra: krapp + 62, til: krapp + 90, side: 1, bredde: 2.7 }],
    viker: [[-1000, 695.4, nord, smalHalv - .1], [-1000, 204.4, sor, smalHalv - .1], [-420, 695.4, nord, 3.1], [-264.6, 560, ost, 3.1]],
    stopp: [[-694, 200, motVest, 3.1], [-706, 200, ost, 3.1]],
    aaser: [{ x: -716, y: 524, rx: 132, ry: 130, h: 15 }],
    akrer: [
        { x0: -985, x1: -770, y0: 215, y1: 390, farge: 0xc2b163 }, { x0: -1130, x1: -1012, y0: 215, y1: 470, farge: 0x8fae55 }, { x0: -960, x1: -720, y0: 60, y1: 186, farge: 0x9db85a },
        { x0: -960, x1: -700, y0: 712, y1: 850, farge: 0xbfae62 }, { x0: -600, x1: -450, y0: 714, y1: 850, farge: 0x93b257 }, { x0: -680, x1: -560, y0: 60, y1: 170, farge: 0xbfae62 },
    ],
    midt: [-480, 330],
    utsnitt: { x0: -1200, x1: 150, y0: -60, y1: 900 },
    skilt: [
        // Planovergangen. Skiltene står på høyre side for den som kjører.
        lagSkilt(134, -548, 204.6, motVest), lagSkilt(138, -693.6, 205.1, motVest, 3), lagSkilt(134, -852, 195.4, ost), lagSkilt(138, -706.4, 194.9, ost, 3),
        lagSkilt(80, -770, 204.6, motVest), lagSkilt(50, -760, 195.4, ost), lagSkilt(206, -1016, 195.4, ost), lagSkilt(206, -984, 204.6, motVest),
        // Den smale veien
        lagSkilt(106, ...ved(22, smalHalv + 1.1)), lagSkilt(524, ...ved(plass.fra + 9, -smalHalv - 3.4)), lagSkilt(524, ...((): [number, number, number] => { const [x, y, h] = ved(plass.til - 9, -smalHalv - 3.4); return [x, y, h + Math.PI] })()),
        lagSkilt(100, ...ved(krapp - 62, smalHalv + 1.1)), lagSkilt(524, ...ved(krapp + 72, smalHalv + 3.4)),
        lagSkilt(202, ...ved(L - 8, smalHalv + 1.2)), lagSkilt(202, ...((): [number, number, number] => { const [x, y, h] = ved(8, -smalHalv - 1.2); return [x, y, h + Math.PI] })()),
        lagSkilt(206, -1016, 695.2, ost), lagSkilt(206, -984, 704.8, motVest), lagSkilt(206, -436, 695.2, ost),
        // Boliggatene
        lagSkilt(366, -424.6, 684, sor), lagSkilt(368, -415.4, 688, nord), lagSkilt(202, -415.4, 691.5, nord),
        lagSkilt(366, -264.6, 538, sor),
        lagSkilt(540, -304.5, 554.9, ost), lagSkilt(542, -267.5, 554.4, ost), lagSkilt(540, -266.5, 565.4, motVest), lagSkilt(542, -305, 565, motVest),
    ],
    plasser: ({ hus, legg, ledig, tilVei, r }) => {
        const S = Math.PI, O = -Math.PI / 2, V = Math.PI / 2, velg = <T,>(a: T[]) => a[Math.floor(r() * a.length)], bolig = ['hus_a', 'hus_b', 'hus_c']
        // Butikken ved Storgata, gårdene og husene i Lauvveien og gatetunet
        hus('gard_a', -616, 262, 0, 9, [0xb8695a])
        for (const [x, y, h] of [[-640, 742, 0], [-812, 176, S], [-1062, 224, 0]] as const) hus('lave', x, y, h, 11, [0x8e2a20])
        hus('hus_a', -668, 730, 0, 7, [0xf3f1ea]); hus('hus_b', -790, 182, S, 7, [0xe9d9a8]); hus('hus_a', -1040, 222, 0, 7, [0xf3f1ea]); hus('hus_c', -846, 683, S, 7, [0xa33b2a])
        for (const y of [672, 648, 624, 600]) hus(velg(bolig), -435, y, V, 7)
        for (const y of [668, 644, 620, 596]) hus(velg(bolig), -405, y, O, 7)
        for (const x of [-430, -406, -382, -358]) hus(velg(bolig), x, 545, S, 7)
        for (const x of [-380, -356]) hus(velg(bolig), x, 575, 0, 7)
        for (const x of [-324, -304, -284]) { hus(velg(bolig), x, 573.2, 0, 6.6); hus(velg(bolig), x, 546.8, S, 6.6) }
        for (const y of [585, 608]) hus(velg(bolig), -246, y, O, 7)
        hus('hus_c', -274.5, 606, V, 7)
        // Gatetunet: kasser og benker smalner av kjørebanen, og en lekeplass viser hvem som bruker den
        for (const [x, y] of [[-299, 564.1], [-278.5, 555.9]]) legg({ modell: 'plantekasse', x, y })
        legg({ modell: 'benk', x: -290.5, y: 565, h: 0 }, { modell: 'benk', x: -294, y: 555, h: S }, { modell: 'sandkasse', x: -294.8, y: 567 }, { modell: 'lauvtre', x: -303, y: 567.8, skala: .75, farge: 0x7aa344 }, { modell: 'lauvtre', x: -272.5, y: 552.6, skala: .7, farge: 0x93ab45 })
        for (const l of [24, 58, 92, 126, 176, 206, 232]) { const s = l % 4 ? 1 : -1, p = lauvbane.ved(l, s * 5.7); legg({ modell: 'lykt', x: p.x, y: p.y, h: p.h + (s > 0 ? V : O) }) }
        legg({ modell: 'lykt', x: -284, y: 565.7, h: O })
        // Rundballer på jordet og gjerder langs den smale veien
        for (const [x, y] of [[-960, 246], [-938, 268], [-905, 240], [-880, 290], [-925, 322], [-860, 340], [-845, 262], [-900, 150], [-870, 120], [-930, 735], [-880, 760], [-840, 738], [-520, 748], [-490, 790]]) legg({ modell: 'rundball', x: x + r() * 5, y: y + r() * 5, h: r() * 3 })
        for (let l = 24; l < krapp - 34; l += 2.4) for (const t of [-1, 1]) { if (t < 0 && l > plass.fra - 5 && l < plass.til + 5) continue; const p = smalbane.ved(l, t * (smalHalv + 2.3)); legg({ modell: 'gjerde', x: p.x, y: p.y, h: p.h, skala: .8 }) }
        legg({ modell: 'tunnel', x: jernbane, y: tunnel - .5, h: 0 })
        // Skogen. Tett innenfor den krappe svingen, så du ikke ser rundt den, og åpent der du skal se langt.
        const sving = smalbane.ved(krapp), aapent = (x: number, y: number) => y > 206 && y < 412 && x > -1130 && x < -712 && !(x > -760 && y > 330) || y < 192 && y > 60 && x < -560 && x > -960 || y > 706 && y < 850 && x < -450 && x > -960 || Math.abs(x - jernbane) < 9 && y < tunnel || y > 192 && y < 250 && x > -760 && x < -640
        for (let i = 0; i < 3300; i++) {
            const x = -1150 + r() * 520, y = 40 + r() * 800, v = tilVei(x, y), naerSving = Math.hypot(x - sving.x - 16, y - sving.y) < 34
            if (aapent(x, y) || v < (naerSving ? 1.6 : 4.6) || v > 95 && r() > .3 || !ledig(x, y)) continue
            if ([[-1000, 200], [-1000, 700], [-420, 700]].some(([a, b]) => Math.hypot(a - x, b - y) < 24)) continue
            const gran = r() < .7
            if (v < 9 && r() < .35) legg({ modell: 'busk', x, y, h: r() * 6, skala: .8 + r() * .7, farge: velg([0x6a9440, 0x4f7a35, 0x7d9c48]) })
            else legg({ modell: gran ? 'gran' : 'lauvtre', x, y, h: r() * 6, skala: (gran ? 1 : .85) + r() * .75, farge: gran ? velg([0x2c5a3a, 0x356642, 0x274f37]) : velg([0x7aa344, 0x5f8f3a, 0x93ab45, 0xb89a3a]) })
            if (r() < .1) legg({ modell: 'stein', x: x + 2, y: y + 1, h: r() * 6, skala: .6 + r() * 1.4 })
        }
        // Rett innenfor svingen står det alltid noe, uansett hva terningen sier.
        for (let i = 0; i < 26; i++) { const l = krapp - 24 + i * 1.9, p = smalbane.ved(l, smalHalv + 1.9 + (i % 3) * 1.5); if (tilVei(p.x, p.y) > 1.3) legg(i % 3 ? { modell: 'gran', x: p.x, y: p.y, h: i, skala: .75 + (i % 4) * .15, farge: 0x2c5a3a } : { modell: 'busk', x: p.x, y: p.y, h: i, skala: 1.5, farge: 0x4f7a35 }) }
    },
}
