import { instrukslyd } from './instrukslyd'

export function lagLyd() {
    const ac = new AudioContext(), ut = ac.createGain(); ut.gain.value = .9; ut.connect(ac.destination)
    // Egen miks for kupéen, slik at varslene beholder styrken når sensor snakker.
    const kupe = ac.createGain()
    kupe.connect(ut)
    const stoy = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate)
    const d = stoy.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const kilde = ac.createBufferSource()
    kilde.buffer = stoy
    kilde.loop = true
    kilde.start()

    function lagKanal(kilde: AudioNode, type: BiquadFilterType, hz: number, q: number) {
        const filter = ac.createBiquadFilter(), volum = ac.createGain()
        filter.type = type
        filter.frequency.value = hz
        filter.Q.value = q
        volum.gain.value = 0
        kilde.connect(filter).connect(volum).connect(kupe)
        return { hz: filter.frequency, styrke: volum.gain }
    }
    const vei = lagKanal(kilde, 'lowpass', 300, -2)
    const dekk = lagKanal(kilde, 'bandpass', 700, 1.3)
    const brems = lagKanal(kilde, 'bandpass', 1100, 2.4)
    const regn = lagKanal(kilde, 'highpass', 1500, 0)

    // Fast utveksling. Begge tonene følger hjulhastigheten, også i revers.
    const motor = ac.createOscillator(), overtone = ac.createOscillator()
    motor.frequency.value = overtone.frequency.value = 0
    const grunntone = lagKanal(motor, 'lowpass', 410, -3)
    const summing = lagKanal(overtone, 'lowpass', 620, -3)
    motor.start()
    overtone.start()
    const kanaler = [grunntone, summing, vei, dekk, brems, regn]

    // Reléets kontakt slår inn og fjærer litt tilbake. Plastkassen demper slaget.
    function lagRele(paa: boolean) {
        const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * .06), ac.sampleRate)
        const data = buffer.getChannelData(0)
        function slag(start: number, styrke: number, klang: number) {
            const fra = Math.round(start * ac.sampleRate)
            let sus = 0
            const demping = 1 - Math.exp(-2 * Math.PI * 3200 / ac.sampleRate)
            for (let i = fra; i < data.length; i++) {
                const t = (i - fra) / ac.sampleRate
                const fase = 2 * Math.PI * klang * t
                const anslag = 1 - Math.exp(-t * 8500)
                const kasse = Math.sin(335 * fase) * Math.exp(-t * 155)
                    + .88 * Math.sin(796 * fase) * Math.exp(-t * 265)
                const kontakt = Math.sin(1680 * fase) * Math.exp(-t * 470)
                    + .65 * Math.sin(2830 * fase) * Math.exp(-t * 680)
                sus += demping * (d[i] - sus)
                data[i] += styrke * anslag * (.82 * kasse + kontakt + 3 * sus * Math.exp(-t * 275))
            }
        }
        slag(0, .009, 1.32)
        slag(paa ? .004 : .006, paa ? .031 : .027, paa ? 1 : .83)
        slag(paa ? .0075 : .011, .011, paa ? .88 : .76)
        return buffer
    }
    const inn = lagRele(true), utgang = lagRele(false)
    function rele(paa: boolean) {
        const klikk = ac.createBufferSource()
        klikk.buffer = paa ? inn : utgang
        klikk.connect(kupe)
        klikk.start()
    }
    let snakker = false
    let tikk = false, dempet = false
    const klikk = (f: number, styrke: number, varighet: number) => {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f
        g.gain.value = styrke; g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + varighet); o.connect(g).connect(ut); o.start(); o.stop(ac.currentTime + varighet)
    }
    // Sirene med to toner. Styrken følger avstanden til utrykningsbilen.
    const sirene = ac.createOscillator(), sg = ac.createGain(), sf = ac.createBiquadFilter()
    sirene.type = 'square'; sf.type = 'lowpass'; sf.frequency.value = 1300; sg.gain.value = 0; sirene.connect(sf).connect(sg).connect(ut); sirene.start()
    // Klokka ved en planovergang: to korte slag i sekundet.
    let klokkeslag = 0
    const ding = (styrke: number) => { for (const [f, s] of [[1180, 1], [2790, .4]] as const) klikk(f, styrke * s, .3) }
    let avspilling: AudioBufferSourceNode | undefined
    let foresporsel: AbortController | undefined
    let reserve: SpeechSynthesisUtterance | undefined

    function stoppTale() {
        foresporsel?.abort()
        foresporsel = undefined
        avspilling?.stop()
        avspilling = undefined
        if (reserve) speechSynthesis.cancel()
        reserve = undefined
    }

    function lesOpp(tekst: string) {
        if (typeof speechSynthesis === 'undefined') return
        const stemme = speechSynthesis.getVoices().find(v => /^(nb|no)([-_]|$)/i.test(v.lang))
        if (!stemme) return
        const u = new SpeechSynthesisUtterance(tekst)
        u.voice = stemme
        u.lang = stemme.lang
        u.onend = u.onerror = () => { if (reserve === u) reserve = undefined }
        reserve = u
        speechSynthesis.speak(u)
    }

    async function si(tekst: string) {
        if (dempet) return
        stoppTale()
        const fil = instrukslyd.get(tekst)
        if (!fil) return lesOpp(tekst)
        const jobb = new AbortController()
        foresporsel = jobb
        const frist = setTimeout(() => jobb.abort(), 2000)
        try {
            const svar = await fetch(`/lyd/oppkjoring/${fil}.mp3`, { signal: jobb.signal })
            if (!svar.ok) throw new Error('Mangler instrukslyd')
            const buffer = await ac.decodeAudioData(await svar.arrayBuffer())
            if (foresporsel !== jobb) return
            const kilde = ac.createBufferSource()
            kilde.buffer = buffer
            kilde.connect(ut)
            kilde.onended = () => { if (avspilling === kilde) avspilling = undefined }
            kilde.start()
            avspilling = kilde
        } catch {
            if (foresporsel === jobb) lesOpp(tekst)
        } finally {
            clearTimeout(frist)
            if (foresporsel === jobb) foresporsel = undefined
        }
    }

    return {
        regn(paa: boolean) { regn.styrke.setTargetAtTime(paa ? .015 : 0, ac.currentTime, .3) },
        kjor(fart: number, gass: number, bremsetrykk: number, blinker: boolean, blinkPaa: boolean) {
            const t = ac.currentTime
            const tale = !!avspilling || (typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking)
            if (tale !== snakker) {
                snakker = tale
                kupe.gain.setTargetAtTime(tale ? .45 : 1, t, tale ? .045 : .28)
            }
            // Belastning endrer klang og styrke, aldri tonehøyden ved samme fart.
            const drag = gass * (1 - bremsetrykk)
            const iFart = Math.min(1, fart / 2)
            const regenerering = Math.min(1, .24 * Math.max(0, 1 - gass / .08) + 2 * bremsetrykk)
                * Math.min(1, fart / 4)
            motor.frequency.setTargetAtTime(18 * fart, t, .055)
            overtone.frequency.setTargetAtTime(36 * fart, t, .055)
            grunntone.styrke.setTargetAtTime(iFart * (.010 * drag + .007 * regenerering), t, .075)
            summing.styrke.setTargetAtTime(iFart * (.004 * drag + .0007 * regenerering), t, .075)

            // Fart i m/s. Dekkstøyen blir lysere med farten, men flater ut på landevei.
            const rulling = Math.min(1, fart / 24)
            vei.hz.setTargetAtTime(220 + 350 * rulling, t, .15)
            vei.styrke.setTargetAtTime(.12 * rulling, t, .12)
            dekk.styrke.setTargetAtTime(.035 * rulling, t, .15)
            brems.hz.setTargetAtTime(620 + 800 * rulling, t, .07)
            // Friksjonsbremsene høres mest ved kraftig bremsing og like før stopp.
            const friksjon = bremsetrykk * (1 - .8 * Math.min(1, fart / 4) * (1 - bremsetrykk))
            brems.styrke.setTargetAtTime(.032 * friksjon * iFart, t, .045)

            const paa = blinker && blinkPaa
            if (paa !== tikk) rele(paa)
            tikk = paa
        },
        sirene(avstand: number | null) {
            const t = ac.currentTime
            sirene.frequency.setTargetAtTime(t % 1.1 < .55 ? 440 : 585, t, .012); sg.gain.setTargetAtTime(avstand === null ? 0 : .07 / (1 + avstand / 22), t, .08)
        },
        klokke(avstand: number | null) { if (avstand === null || ac.currentTime < klokkeslag) return; klokkeslag = ac.currentTime + .5; ding(.09 / (1 + avstand / 25)) },
        varsel(alvorlig: boolean) { klikk(alvorlig ? 300 : 520, .16, .22); setTimeout(() => ac.state !== 'closed' && klikk(alvorlig ? 220 : 430, .14, .3), 130) },
        bra() { klikk(660, .1, .14); setTimeout(() => ac.state !== 'closed' && klikk(880, .1, .22), 100) },
        si,
        stille(paa: boolean) {
            dempet = paa
            ut.gain.setTargetAtTime(paa ? 0 : .9, ac.currentTime, .03)
            if (paa) stoppTale()
        },
        pause() {
            stoppTale()
            for (const kanal of kanaler) kanal.styrke.setTargetAtTime(0, ac.currentTime, .03)
            sg.gain.setTargetAtTime(0, ac.currentTime, .03)
        },
        lukk() { stoppTale(); void ac.close() },
    }
}
