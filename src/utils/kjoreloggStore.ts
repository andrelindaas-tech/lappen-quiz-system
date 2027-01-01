// «Kjørelogg» — localStorage-basert logg for øvelseskjøring (ingen konto).
// Alt lagres kun lokalt på brukerens enhet. Eksport/import gir en enkel sikkerhetskopi.

export type SkillRating = 0 | 1 | 2 // 0 = ikke øvd, 1 = på vei, 2 = sitter

export interface Trip {
    id: string
    date: string // YYYY-MM-DD
    km: number
    minutes: number
    conditions: string[]
    skills: string[]
    note: string
    /** Det GPS-en målte, hvis dere rettet kilometerne etterpå. */
    gpsKm?: number
    /** Myk kjøring: harde bremsinger og hard gass, og hvor mange ledsageren sa var feil. */
    brems?: number
    gass?: number
    feilmeldt?: number
}

export interface KjoreloggData {
    trips: Trip[]
    ratings: Record<string, SkillRating>
    goalKm: number
}

const KEY = 'tt_kjorelogg'
export const DEFAULT_GOAL_KM = 2000

const empty = (): KjoreloggData => ({ trips: [], ratings: {}, goalKm: DEFAULT_GOAL_KM })

function isData(value: unknown): value is KjoreloggData {
    const v = value as KjoreloggData
    return !!v && Array.isArray(v.trips) && typeof v.ratings === 'object' && typeof v.goalKm === 'number'
}

export function loadKjorelogg(): KjoreloggData {
    try {
        const raw = localStorage.getItem(KEY)
        if (!raw) return empty()
        const parsed = JSON.parse(raw)
        return isData(parsed) ? parsed : empty()
    } catch {
        return empty()
    }
}

export function saveKjorelogg(data: KjoreloggData) {
    try {
        localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
        // full/utilgjengelig lagring — ignorer stille
    }
}

/** Leser en sikkerhetskopi (JSON-tekst). Returnerer null hvis filen ikke er en kjørelogg. */
export function parseBackup(text: string): KjoreloggData | null {
    try {
        const parsed = JSON.parse(text)
        return isData(parsed) ? parsed : null
    } catch {
        return null
    }
}

export function newTripId(): string {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
