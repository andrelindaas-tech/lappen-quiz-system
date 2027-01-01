// «Bruk Teori-test.no som en app» – seksjon over «Kort fakta» på forsiden.
// Ren HTML (<details>), så den virker prerendret og likt på mobil og PC.
// Kan nettleseren installere siden selv (Android/Chrome), får brukeren en knapp for det i stedet for steg.
import { useEffect, useState } from 'react'
import './AppPaHjemskjermen.css'
import { trackEvent } from '../utils/analytics'

interface InstallPromptEvent extends Event {
    prompt: () => Promise<void>
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
// Hendelsen kan komme før komponenten er montert, så den fanges når modulen lastes.
let ventende: InstallPromptEvent | null = null
const lyttere = new Set<() => void>()
if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', e => {
        e.preventDefault()
        ventende = e as InstallPromptEvent
        lyttere.forEach(fn => fn())
    })
}

export default function AppPaHjemskjermen() {
    const [kanInstallere, setKanInstallere] = useState(false)
    useEffect(() => {
        const oppdater = () => setKanInstallere(Boolean(ventende) && /Android/i.test(navigator.userAgent))
        oppdater()
        lyttere.add(oppdater)
        return () => { lyttere.delete(oppdater) }
    }, [])
    const installer = async () => {
        const hendelse = ventende
        if (!hendelse) return
        ventende = null
        setKanInstallere(false)
        await hendelse.prompt()
        const { outcome } = await hendelse.userChoice
        trackEvent('hjemskjerm_installer', { outcome })
    }
    return (
        <section className="tt-app" aria-labelledby="tt-app-tittel">
            <div className="tt-v2-container tt-app-innhold">
                <div className="tt-app-tekst">
                    <p className="tt-v2-eyebrow">På mobilen</p>
                    <h2 id="tt-app-tittel">Bruk <span style={{ whiteSpace: 'nowrap' }}>Teori-test.no</span> som en app</h2>
                    <p>Legg siden på hjemskjermen og øv når det passer. Du trenger ikke App Store.</p>
                    {kanInstallere
                        ? <button type="button" className="tt-app-installer" onClick={installer}>Legg til på startskjermen</button>
                        : <details onToggle={e => { if (e.currentTarget.open) trackEvent('hjemskjerm_apnet', { platform: 'forsideseksjon' }) }}>
                            <summary>Vis meg hvordan</summary>
                            <dl>
                                <dt>iPhone og iPad (Safari)</dt>
                                <dd>Trykk på Del-knappen, velg «Legg til på Hjem-skjerm» og trykk «Legg til».</dd>
                                <dt>Android (Chrome)</dt>
                                <dd>Åpne menyen ⋮, velg «Legg til på startsiden» og bekreft.</dd>
                            </dl>
                        </details>}
                </div>
                <img
                    src="/images/forside/app-pa-hjemskjermen.webp"
                    alt="To mobiler som viser forsiden og prøvetypene på Teori-test.no"
                    width={945}
                    height={995}
                    loading="lazy"
                    decoding="async"
                />
            </div>
        </section>
    )
}
