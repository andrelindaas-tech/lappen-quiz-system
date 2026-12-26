// Bilens lyder lages i nettleseren. Sensoren bruker maskinens egen norske stemme når den finnes.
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

    // To korte anslag i reléet. Litt mørkere klang når kontakten slipper.
    function lagRele(hz: number) {
        const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * .045), ac.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) {
            const t = i / ac.sampleRate
            const slag = Math.exp(-t * 210) + (t > .006 ? .32 * Math.exp(-350 * (t - .006)) : 0)
            const fase = 2 * Math.PI * hz * t
            data[i] = slag * (.046 * Math.sin(fase) + .023 * Math.sin(2.37 * fase) + .052 * d[i])
        }
        return buffer
    }
    const inn = lagRele(940), utgang = lagRele(680)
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
    const stemmer = () => typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices()
    return {
        regn(paa: boolean) { regn.styrke.setTargetAtTime(paa ? .015 : 0, ac.currentTime, .3) },
        kjor(fart: number, gass: number, bremsetrykk: number, blinker: boolean, blinkPaa: boolean) {
            const t = ac.currentTime
            const tale = typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking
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
        varsel(alvorlig: boolean) { klikk(alvorlig ? 300 : 520, .16, .22); setTimeout(() => ac.state !== 'closed' && klikk(alvorlig ? 220 : 430, .14, .3), 130) },
        bra() { klikk(660, .1, .14); setTimeout(() => ac.state !== 'closed' && klikk(880, .1, .22), 100) },
        si(tekst: string) {
            if (dempet) return
            const stemme = stemmer().find(v => /^(nb|no)([-_]|$)/i.test(v.lang)); if (!stemme) return
            speechSynthesis.cancel()
            const u = new SpeechSynthesisUtterance(tekst); u.voice = stemme; u.lang = stemme.lang; u.rate = 1.02; speechSynthesis.speak(u)
        },
        stille(paa: boolean) { dempet = paa; ut.gain.setTargetAtTime(paa ? 0 : .9, ac.currentTime, .03); if (paa && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() },
        pause() {
            for (const kanal of kanaler) kanal.styrke.setTargetAtTime(0, ac.currentTime, .03)
            sg.gain.setTargetAtTime(0, ac.currentTime, .03)
        },
        lukk() { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); void ac.close() },
    }
}
