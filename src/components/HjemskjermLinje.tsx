// «Slik legger du Teori-test.no på hjemskjermen» – diskret linje under toppteksten på forsiden.
// Vises bare på mobil/nettbrett, ikke når siden allerede er åpnet fra hjemskjermen,
// og ikke etter at brukeren har lukket den. Alt avgjøres i nettleseren etter hydrering,
// så den prerendrede HTML-en er lik for alle.
import { useEffect, useState } from 'react'
import { Smartphone, X } from 'lucide-react'
import { trackEvent } from '../utils/analytics'
import './HjemskjermLinje.css'

const LUKKET_KEY = 'tt_hjemskjerm_lukket'

// Chrome/Android sender «beforeinstallprompt» når siden kan installeres.
// Hendelsen kan komme før komponenten er montert, så den fanges når modulen lastes.
interface InstallPromptEvent extends Event {
    prompt: () => Promise<void>
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let ventendeInstall: InstallPromptEvent | null = null
const lyttere = new Set<() => void>()
if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault()
        ventendeInstall = e as InstallPromptEvent
        lyttere.forEach(fn => fn())
    })
}

type Plattform = 'ios' | 'android' | 'annen'

function finnPlattform(): Plattform {
    const ua = navigator.userAgent
    // iPadOS oppgir seg som Mac, men har berøringsskjerm
    if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
    if (/Android/i.test(ua)) return 'android'
    return 'annen'
}

function erAlleredeInstallert(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches
        || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

function erLukket(): boolean {
    try { return window.localStorage.getItem(LUKKET_KEY) === '1' } catch { return false }
}

export default function HjemskjermLinje() {
    const [plattform, setPlattform] = useState<Plattform | null>(null)
    const [apen, setApen] = useState(false)
    const [kanInstallere, setKanInstallere] = useState(false)

    useEffect(() => {
        const p = finnPlattform()
        if (p === 'annen' || erAlleredeInstallert() || erLukket()) return
        setPlattform(p)
        setKanInstallere(Boolean(ventendeInstall))
        const oppdater = () => setKanInstallere(Boolean(ventendeInstall))
        lyttere.add(oppdater)
        trackEvent('hjemskjerm_vist', { platform: p })
        return () => { lyttere.delete(oppdater) }
    }, [])

    if (!plattform) return null

    const lukk = () => {
        try { window.localStorage.setItem(LUKKET_KEY, '1') } catch { /* privat modus */ }
        trackEvent('hjemskjerm_lukket', { platform: plattform })
        setPlattform(null)
    }

    const installer = async () => {
        if (!ventendeInstall) return
        const hendelse = ventendeInstall
        ventendeInstall = null
        setKanInstallere(false)
        await hendelse.prompt()
        const { outcome } = await hendelse.userChoice
        trackEvent('hjemskjerm_installer', { outcome })
        if (outcome === 'accepted') setPlattform(null)
    }

    return (
        <div className={`tt-hjemskjerm${apen ? ' is-open' : ''}`}>
            <div className="tt-hjemskjerm-rad">
                <Smartphone size={18} aria-hidden="true" className="tt-hjemskjerm-ikon" />
                <button
                    type="button"
                    className="tt-hjemskjerm-knapp"
                    aria-expanded={apen}
                    aria-controls="tt-hjemskjerm-steg"
                    onClick={() => {
                        setApen(!apen)
                        if (!apen) trackEvent('hjemskjerm_apnet', { platform: plattform })
                    }}
                >
                    <span>Slik legger du Teori-test.no på hjemskjermen</span>
                    <span className="tt-hjemskjerm-vis">{apen ? 'Skjul' : 'Vis meg'}</span>
                </button>
                <button type="button" className="tt-hjemskjerm-lukk" onClick={lukk} aria-label="Lukk og ikke vis igjen">
                    <X size={16} aria-hidden="true" />
                </button>
            </div>
            {apen && (
                <div id="tt-hjemskjerm-steg" className="tt-hjemskjerm-steg">
                    {plattform === 'android' && kanInstallere ? (
                        <button type="button" className="tt-hjemskjerm-installer" onClick={installer}>Legg til på startskjermen</button>
                    ) : (
                        <ol className="tt-hjemskjerm-flyt">
                            {(plattform === 'android'
                                ? ['Menyen ⋮ i Chrome', '«Legg til på startsiden»', 'Bekreft']
                                : ['Del-knappen i Safari', '«Legg til på Hjem-skjerm»', '«Legg til»']
                            ).map(steg => <li key={steg}>{steg}</li>)}
                        </ol>
                    )}
                </div>
            )}
        </div>
    )
}
