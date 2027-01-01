// GPS-teller for kjøreloggen (beta). Teller kilometer og tid mens siden er åpen.
// Ruten lagres ikke: bare startstidspunkt, distanse og siste punkt, og bare lokalt.
// Nettleseren får ikke posisjon når skjermen er av eller siden ligger i bakgrunnen,
// så vi holder skjermen på (Wake Lock) og registrerer avbrudd.
import { useCallback, useEffect, useRef, useState } from 'react'
import { GRENSER, lagDetektor, type Hendelse } from '../utils/mykKjoring'

export type GpsStatus = 'idle' | 'starting' | 'running' | 'error'

interface Point {
    lat: number
    lon: number
    time: number
}

interface ActiveTrip {
    startedAt: number
    meters: number
    last: Point | null
    gapMs: number
    /** Tidspunkt for siste mottatte posisjon, også de som forkastes. Brukes til å oppdage avbrudd. */
    lastFix?: number
    /** Hard brems og gass. Mangler når telefonen ikke oppgir fart. */
    hendelser?: Hendelse[]
}

const KEY = 'tt_kjorelogg_gps'
const MAX_ACCURACY_M = 35 // dårligere punkter forkastes
const MIN_STEP_M = 8 // minste bevegelse som telles
const MAX_SPEED_MS = 60 // ~216 km/t, raskere hopp forkastes
const GAP_MS = 30_000 // så lenge uten posisjon regnes som avbrudd

function distanceM(a: Point, b: Point): number {
    const R = 6_371_000
    const toRad = (d: number) => (d * Math.PI) / 180
    const dLat = toRad(b.lat - a.lat)
    const dLon = toRad(b.lon - a.lon)
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
    return 2 * R * Math.asin(Math.sqrt(h))
}

function loadActive(): ActiveTrip | null {
    try {
        const raw = localStorage.getItem(KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        return typeof parsed?.startedAt === 'number' && typeof parsed?.meters === 'number' ? parsed : null
    } catch {
        return null
    }
}

function saveActive(trip: ActiveTrip | null) {
    try {
        if (trip) localStorage.setItem(KEY, JSON.stringify(trip))
        else localStorage.removeItem(KEY)
    } catch {
        // full/utilgjengelig lagring — ignorer stille
    }
}

export interface GpsTripResult {
    startedAt: number
    km: number
    minutes: number
    hadGaps: boolean
    hendelser?: Hendelse[]
}

export function useGpsTrip() {
    const [status, setStatus] = useState<GpsStatus>('idle')
    const [error, setError] = useState('')
    const [meters, setMeters] = useState(0)
    const [startedAt, setStartedAt] = useState<number | null>(null)
    const [now, setNow] = useState(Date.now())
    const [gapMs, setGapMs] = useState(0)
    const [wakeLockOn, setWakeLockOn] = useState(false)
    const [supported, setSupported] = useState(true)

    const trip = useRef<ActiveTrip | null>(null)
    const watchId = useRef<number | null>(null)
    const detektor = useRef<ReturnType<typeof lagDetektor> | null>(null)
    const wakeLock = useRef<WakeLockSentinel | null>(null)

    const requestWakeLock = useCallback(async () => {
        try {
            if ('wakeLock' in navigator && document.visibilityState === 'visible') {
                wakeLock.current = await navigator.wakeLock.request('screen')
                setWakeLockOn(true)
                wakeLock.current.addEventListener('release', () => setWakeLockOn(false))
            }
        } catch {
            setWakeLockOn(false)
        }
    }, [])

    const onPosition = useCallback((pos: GeolocationPosition) => {
        const t = trip.current
        if (!t) return
        setStatus('running')
        // Avbrudd = lenge siden forrige posisjon i det hele tatt, ikke bare at bilen står stille.
        if (t.lastFix !== undefined && pos.timestamp - t.lastFix > GAP_MS) {
            t.gapMs += pos.timestamp - t.lastFix
            setGapMs(t.gapMs)
        }
        t.lastFix = pos.timestamp
        const fart = pos.coords.speed
        if (typeof fart === 'number' && fart >= 0 && pos.coords.accuracy <= GRENSER.noyaktighet) {
            t.hendelser ??= []
            detektor.current ??= lagDetektor(t.startedAt, (h, ny) => { if (ny) trip.current?.hendelser?.push(h) })
            detektor.current({ tid: pos.timestamp, fart })
        }
        if (pos.coords.accuracy > MAX_ACCURACY_M) {
            saveActive(t)
            return
        }
        const point: Point = { lat: pos.coords.latitude, lon: pos.coords.longitude, time: pos.timestamp }
        if (t.last) {
            const dt = point.time - t.last.time
            if (dt <= 0) return
            const d = distanceM(t.last, point)
            // Bevegelser innenfor usikkerheten er trolig støy (f.eks. når bilen står stille).
            if (d < Math.max(MIN_STEP_M, pos.coords.accuracy)) return
            if (d / (dt / 1000) > MAX_SPEED_MS) return
            // Etter et avbrudd telles luftlinjen, som er litt kortere enn veien dere faktisk kjørte.
            t.meters += d
        }
        t.last = point
        saveActive(t)
        setMeters(t.meters)
        setGapMs(t.gapMs)
    }, [])

    const onError = useCallback((err: GeolocationPositionError) => {
        if (err.code === err.PERMISSION_DENIED) {
            setError('Nettleseren fikk ikke lov til å bruke posisjonen. Slå på stedstjenester for siden i innstillingene, eller før turen inn for hånd.')
            setStatus('error')
        } else if (!trip.current?.last) {
            setError('Venter på GPS-signal. Det kan ta litt tid innendørs eller i garasje.')
        }
    }, [])

    const watch = useCallback(() => {
        if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
        watchId.current = navigator.geolocation.watchPosition(onPosition, onError, {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 20_000,
        })
    }, [onPosition, onError])

    const start = useCallback(() => {
        if (!('geolocation' in navigator)) {
            setSupported(false)
            return
        }
        const t: ActiveTrip = { startedAt: Date.now(), meters: 0, last: null, gapMs: 0 }
        trip.current = t
        detektor.current = null
        saveActive(t)
        setMeters(0)
        setGapMs(0)
        setStartedAt(t.startedAt)
        setError('')
        setStatus('starting')
        watch()
        requestWakeLock()
    }, [watch, requestWakeLock])

    const cleanup = useCallback(() => {
        if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
        watchId.current = null
        wakeLock.current?.release().catch(() => {})
        wakeLock.current = null
    }, [])

    const stop = useCallback((): GpsTripResult | null => {
        const t = trip.current
        cleanup()
        trip.current = null
        saveActive(null)
        setStatus('idle')
        setStartedAt(null)
        setError('')
        if (!t) return null
        return {
            startedAt: t.startedAt,
            km: Math.round(t.meters / 100) / 10,
            minutes: Math.max(1, Math.round((Date.now() - t.startedAt) / 60_000)),
            hadGaps: t.gapMs > 0,
            hendelser: t.hendelser,
        }
    }, [cleanup])

    const cancel = useCallback(() => {
        cleanup()
        trip.current = null
        saveActive(null)
        setStatus('idle')
        setStartedAt(null)
        setMeters(0)
        setError('')
    }, [cleanup])

    // Fortsett en tur som var i gang hvis siden ble lastet på nytt.
    useEffect(() => {
        setSupported('geolocation' in navigator)
        const saved = loadActive()
        if (saved && 'geolocation' in navigator) {
            // Siste punkt beholdes, så strekningen mens siden var lukket telles i luftlinje.
            trip.current = saved
            setMeters(saved.meters)
            setGapMs(saved.gapMs)
            setStartedAt(saved.startedAt)
            setStatus('starting')
            watch()
            requestWakeLock()
        }
        return cleanup
    }, [watch, requestWakeLock, cleanup])

    // Skjermlåsen slippes når siden skjules, og må hentes igjen når den vises.
    useEffect(() => {
        const onVisible = () => {
            if (document.visibilityState === 'visible' && trip.current) requestWakeLock()
        }
        document.addEventListener('visibilitychange', onVisible)
        return () => document.removeEventListener('visibilitychange', onVisible)
    }, [requestWakeLock])

    useEffect(() => {
        if (startedAt === null) return
        const id = window.setInterval(() => setNow(Date.now()), 1000)
        return () => window.clearInterval(id)
    }, [startedAt])

    return {
        status,
        error,
        supported,
        wakeLockOn,
        km: meters / 1000,
        elapsedMs: startedAt === null ? 0 : Math.max(0, now - startedAt),
        hadGaps: gapMs > 0,
        start,
        stop,
        cancel,
    }
}
