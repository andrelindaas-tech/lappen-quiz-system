import type { Tur } from './simulering'
import { turBolig } from './turBolig'
import { turSentrum } from './turSentrum'
import { turSkolen } from './turSkolen'
import { turVest } from './turVest'

export type TurId = 'sentrum' | 'skolen' | 'bolig' | 'vest'
export const turer: Record<TurId, Tur> = { sentrum: turSentrum, skolen: turSkolen, bolig: turBolig, vest: turVest }
export const rekkefolge: TurId[] = ['sentrum', 'skolen', 'bolig', 'vest']
// Turen det er lengst siden du kjørte. brukt = tidligere turer, den siste til slutt.
export const nesteTur = (brukt: string[]) => [...rekkefolge].sort((a, b) => brukt.lastIndexOf(a) - brukt.lastIndexOf(b))[0]
