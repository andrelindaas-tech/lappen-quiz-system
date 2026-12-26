import { expect, it } from 'vitest'
import { steder as N } from './loype'
import { ignorer, kjor } from './testhjelp'
import { stederBolig as B } from './turBolig'
import { stederSkolen as S } from './turSkolen'
import { turer, type TurId } from './turer'
import { standard } from './variant'

// Reagerer du ikke, skal sensor merke det også når noe annet enn det vanlige skjer. [tur, sted, utfall, stedet på ruta, meter før, meter etter, fart, merknad]
const feil: [TurId, string, string, number, number, number, number, string][] = [
    ['sentrum', 'hoyre', 'syklist', N.bjorkeveien, 40, 5, 8, 'vike-hoyre|sammenstot'],
    ['sentrum', 'hoyre', 'to', N.bjorkeveien, 40, 5, 8, 'vike-hoyre'],
    ['sentrum', 'storgata', 'en', N.svingStorgata, 30, 10, 7, 'vike-storgata'],
    ['sentrum', 'gangfelt', 'venstre', N.gangfelt, 40, 5, 11, 'gangfelt'],
    ['sentrum', 'gangfelt', 'barn', N.gangfelt, 40, 5, 11, 'gangfelt'],
    ['sentrum', 'gangfelt', 'venter', N.gangfelt, 40, 5, 11, 'gangfelt'],
    ['sentrum', 'lys', 'skifter', N.lyskryss, 40, 20, 11, 'gult|rodt'],
    ['sentrum', 'rundkjoring', 'en', N.rundkjoring, 35, 8, 8, 'vike-rundkjoring'],
    ['sentrum', 'elg', 'venstre', N.elg, 110, 10, 21, 'elg|sammenstot'],
    ['sentrum', 'elg', 'to', N.elg, 110, 10, 21, 'elg|sammenstot'],
    ['sentrum', 'landevei', 'en', N.svingSkolen, 25, 12, 7, 'vike-landevei'],
    ['sentrum', 'ball', 'venstre', N.ball, 40, 6, 8, 'ball'],
    ['sentrum', 'sjo', 'bil', N.svingSjo, 35, 10, 7, 'vike-sjo'],
    ['sentrum', 'stopp', 'en', N.stopp, 12, 6, 4, 'stoppskilt'],
    ['skolen', 'motende', 'en', S.svingSkolen, 30, 12, 7, 'vike-motende'],
    ['skolen', 'kryssnord', 'bil', S.kryssNord, 40, 10, 8, 'vike-kryssnord'],
    ['skolen', 'kryssnord', 'syklist', S.kryssNord, 40, 10, 8, 'vike-kryssnord|sammenstot'],
    ['skolen', 'barn', 'gruppe', S.barn, 40, 5, 8, 'skolebarn'],
    ['skolen', 'barn', 'hjem', S.barn, 40, 5, 8, 'skolebarn'],
    ['skolen', 'arbeid', 'en', S.arbeid, 60, 40, 12, 'vike-veiarbeid'],
    ['skolen', 'buss', 'ut', S.buss, 60, 20, 13, 'buss'],
    ['skolen', 'ball', 'hoyre', S.ball, 40, 6, 8, 'ball|sammenstot'],
    ['skolen', 'ball', 'venstre', S.ball, 40, 6, 8, 'ball|sammenstot'],
    ['skolen', 'hoyre', 'syklist', S.kryssOst, 40, 10, 8, 'vike-hoyre|sammenstot'],
    ['skolen', 'storgata', 'venstre', S.storgata, 25, 10, 7, 'vike-storgata'],
    ['skolen', 'storgata', 'hoyre', S.storgata, 25, 10, 7, 'vike-storgata'],
    ['bolig', 'lys', 'rodt', B.lyskryss, 50, 5, 9, 'rodt|sammenstot'],   // det står kø foran, så du kan treffe den først,
    ['bolig', 'kryss', 'bil', B.kryss, 45, 8, 8, 'vike-syklisthoyre'],
    ['bolig', 'hinder', 'en', B.hinder, 45, 45, 8, 'vike-hinder'],
    ['bolig', 'rygger', 'ball', B.rygger, 45, 20, 8, 'ball|sammenstot'],
    ['bolig', 'hoyre', 'syklist', B.bjorkeveien, 26, 8, 8, 'vike-hoyre|sammenstot'],
]
it.each(feil)('%s, %s: %s', (tur, sted, u, s, fra, til, fart, venter) => {
    const { id } = kjor(ignorer(s - fra, s + til, fart), { tur, tilS: s + 60, variant: { utfall: { ...standard(turer[tur].steder), [sted]: u }, fro: 0 } })
    expect(id.some(i => venter.split('|').some(v => i.startsWith(v))), id.join()).toBe(true)
})
