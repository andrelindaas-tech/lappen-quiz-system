// Reglene i øvingsloggen (light-utgaven). Rene funksjoner, så de kan testes.
import { OVINGSTRINN, type Ferdighet, type Ovingstrinn } from '../data/ovingstrinn'
import type { KjoreloggData, SkillRating, Trip } from './kjoreloggStore'

/** Første trinn der noe ikke sitter ennå, og inntil tre ferdigheter å øve på, svakeste først. */
export function nesteTur(ratings: KjoreloggData['ratings']): { trinn: Ovingstrinn; ov: Ferdighet[] } | null {
    for (const trinn of OVINGSTRINN) {
        const igjen = trinn.ferdigheter.filter(f => (ratings[f.id] ?? 0) < 2).sort((a, b) => (ratings[a.id] ?? 0) - (ratings[b.id] ?? 0))
        if (igjen.length) return { trinn, ov: igjen.slice(0, 3) }
    }
    return null
}

/** Lagrer turen, og oppdaterer bare ferdighetene dere tok stilling til. */
export function leggTilTur(data: KjoreloggData, tur: Trip, vurdert: Record<string, SkillRating>): KjoreloggData {
    return { ...data, trips: [tur, ...data.trips].sort((a, b) => b.date.localeCompare(a.date)), ratings: { ...data.ratings, ...vurdert } }
}

export const tall = (tekst: string) => Number(tekst.trim().replace(/\s/g, '').replace(',', '.'))
export const varighet = (min: number) => min < 60 ? `${min} min` : `${Math.floor(min / 60)} t${min % 60 ? ` ${min % 60} min` : ''}`
