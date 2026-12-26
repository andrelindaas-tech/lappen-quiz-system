import { useState, type FormEvent } from 'react'
import './Kontaktskjema.css'

type Status = 'klar' | 'sender' | 'sendt' | 'feil'

// Netlify finner skjemaet i den ferdigbygde HTML-filen (data-netlify) og tar imot meldingene.
// Varsel på e-post slås på i Netlify, så ingen adresse står på siden.
export default function Kontaktskjema() {
    const [status, setStatus] = useState<Status>('klar')

    const send = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const data = new URLSearchParams()
        new FormData(event.currentTarget).forEach((value, key) => data.append(key, String(value)))
        setStatus('sender')
        try {
            const response = await fetch('/laeringsressurser/om-oss/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: data.toString(),
            })
            setStatus(response.ok ? 'sendt' : 'feil')
        } catch {
            setStatus('feil')
        }
    }

    if (status === 'sendt') return <p className="kontakt-status" role="status">Takk! Meldingen er sendt.</p>

    return (
        <form
            className="kontakt-skjema"
            name="kontakt"
            method="POST"
            action="/laeringsressurser/om-oss/"
            data-netlify="true"
            netlify-honeypot="nettside"
            onSubmit={send}
        >
            <input type="hidden" name="form-name" value="kontakt" />
            {/* Felle for roboter. Mennesker ser ikke feltet. */}
            <p hidden><label>La dette stå tomt <input name="nettside" tabIndex={-1} autoComplete="off" /></label></p>

            <label htmlFor="kontakt-melding">Melding</label>
            <textarea id="kontakt-melding" name="melding" rows={4} maxLength={2000} required />

            <button type="submit" disabled={status === 'sender'}>{status === 'sender' ? 'Sender …' : 'Send'}</button>
            {status === 'feil' && <p className="kontakt-status" role="alert">Meldingen ble ikke sendt. Prøv igjen om litt.</p>}
        </form>
    )
}
