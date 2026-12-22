// PÅ PAUSE (desember 2026): Artikkelen om høyreregelen er tatt ut av nettstedet fordi den overlapper mye med
// vikepliktartikkelen, som har en egen seksjon om høyreregelen. Filen importeres ikke noe sted.
// Adressen /laeringsressurser/hoyreregelen/ videresendes til vikepliktartikkelen (public/_redirects).
// For å ta den inn igjen: legg objektet tilbake i theoryTopics i theoryData.ts, og legg den inn igjen i
// temaliste.ts, TheoryPage.tsx (gruppe og ikon), NesteSteg.tsx og sitemap, og fjern videresendingen.
import type { TheoryTopic } from '../theoryData'

export const hoyreregelenTopic: TheoryTopic =
{
    id: 'hoyreregelen',
    title: 'Hva er høyreregelen? Slik fungerer den i kryss',
    icon: '➡️',
    shortDescription: 'Høyreregelen betyr at du har vikeplikt for kjøretøy som kommer fra høyre (trafikkreglene § 7 nr. 2). Den gjelder når ikke politi, trafikklys, skilt eller andre regler sier noe annet.',
    color: 'var(--apple-blue)',
    seoTitle: 'Hva er høyreregelen? Slik fungerer den i kryss (med eksempler)',
    seoDescription: 'Høyreregelen betyr at du viker for kjøretøy fra høyre. Se når den gjelder og ikke gjelder, hva som skjer ved venstresving, og typiske teorifeller.',
    author: 'Teori-test.no-redaksjonen',
    publishedDate: '2026-11-07',
    lastUpdated: '2026-11-07',
    sections: [
        {
            title: 'Hva er høyreregelen?',
            type: 'text',
            content: 'Høyreregelen står i trafikkreglene § 7 nr. 2: Du har vikeplikt for kjøretøy som kommer fra høyre. Du slipper altså bilen fra høyre fram først, selv om veien din ser større ut, eller du selv skal rett fram.\n\nHøyreregelen ligger nederst i [myndighetspyramiden](/laeringsressurser/myndighetspyramiden/). Den brukes bare når ingenting høyere i pyramiden avgjør hvem som skal kjøre først.',
            image: {
                src: '/images/hoyreregelen-kryss.svg',
                width: 640,
                height: 600,
                alt: 'Høyreregelen: bilen som kommer fra høyre kjører først i et kryss uten skilt',
                caption: 'I et kryss uten skilt, trafikklys eller dirigering kjører bilen fra høyre først. Du venter til den har passert.'
            }
        },
        {
            title: 'Når gjelder høyreregelen?',
            type: 'text',
            content: 'Høyreregelen gjelder i kryss der ingen andre regler avgjør situasjonen. Det er ingen som dirigerer trafikken, ingen trafikklys som virker, og ingen vikepliktskilt, stoppskilt eller forkjørsveg. Slike kryss kalles uregulerte kryss, og du møter dem ofte i boligfelt.\n\nRegelen gjelder også i et T-kryss. Det spiller ingen rolle hvilken vei som er størst, eller om du skal rett fram eller svinge.\n\nFør noen uregulerte kryss står skilt 124 [Farlig vegkryss](/trafikkskilt/fareskilt/farlig-vegkryss/). Skiltet varsler et kryss der høyreregelen gjelder, og der det er ekstra viktig å følge med.'
        },
        {
            title: 'Når gjelder den ikke?',
            type: 'warning',
            content: 'Høyreregelen gjelder ikke når noe høyere i myndighetspyramiden avgjør, eller når en særregel gjelder:\n\n- **Politi eller annen dirigering:** Følg tegnene deres.\n- **Trafikklys:** Følg lyset. Blinker det gult, gjelder skiltene.\n- **Vikepliktskilt, stoppskilt eller forkjørsveg:** Skiltene bestemmer hvem som skal vike. Se [vikeplikt- og forkjørsskilt](/trafikkskilt/vikeplikt-og-forkjorsskilt/).\n- **Utkjøring:** Kommer du fra parkeringsplass, holdeplass, eiendom, bensinstasjon, gågate, gatetun eller lignende, har du vikeplikt for annen trafikk (§ 7 nr. 4). Da hjelper det ikke at den andre kommer fra venstre.\n- **Trikk:** Du skal gi fri vei for trikk (§ 10 nr. 2), også når den kommer fra venstre. Les mer om [trikk og vikeplikt](/laeringsressurser/trikk-og-vikeplikt/).\n- **Rundkjøring:** Innkjøringen har normalt vikepliktskilt, så du viker for dem som allerede kjører i rundkjøringen. Se [rundkjøring](/laeringsressurser/rundkjoring/).'
        },
        {
            title: 'Høyreregelen når du skal svinge til venstre',
            type: 'text',
            content: 'Skal du svinge til venstre, gjelder høyreregelen også for kjøretøy du får på din høyre side når du svinger (§ 7 nr. 2). Det betyr at du viker for møtende trafikk som skal rett fram eller svinge til høyre.\n\nEt vanlig eksempel: Du skal svinge til venstre i et uregulert kryss, og en bil kommer mot deg fra den andre siden. Når du svinger, krysser du kjøreretningen til den møtende bilen, og den kommer da fra din høyre side. Den kjører først.',
            image: {
                src: '/images/hoyreregelen-venstresving.svg',
                width: 640,
                height: 600,
                alt: 'Venstresving i kryss uten skilt: bilen som svinger til venstre, venter på møtende bil som kjører rett fram',
                caption: 'Svinger du til venstre, får du den møtende bilen på din høyre side. Den kjører først.'
            }
        },
        {
            title: 'Finnes det et skilt for høyreregelen?',
            type: 'text',
            content: 'Nei, det finnes ikke et eget skilt som betyr «høyreregel». Høyreregelen gjelder nettopp der ingen skilt regulerer krysset.\n\nDet nærmeste er skilt 124 Farlig vegkryss. Det er et fareskilt som varsler at det kommer et kryss der høyreregelen gjelder. Skiltet gir deg ingen ekstra rettigheter, men det minner deg om å se etter trafikk fra høyre.'
        },
        {
            title: 'Typiske teorifeller',
            type: 'warning',
            content: '- **Den store veien:** Mange tror at veien med mest trafikk, eller den som ser størst ut, har forkjørsrett. I et uregulert kryss gjelder høyreregelen uansett.\n- **Rett fram:** Å kjøre rett fram gir deg ingen fordel. Du viker likevel for bilen fra høyre.\n- **Utkjøring:** Kommer du fra en parkeringsplass eller eiendom, har du vikeplikt for annen trafikk, også den som kommer fra venstre.\n- **Trikk fra venstre:** Trikken skal ha fri vei selv om den kommer fra venstre.\n- **Blinkende gult lys:** Lyset gir deg ingen rett til å kjøre først. Følg skiltene, og finnes det ingen, gjelder høyreregelen.'
        },
        {
            title: 'Les mer og test deg selv',
            type: 'text',
            content: 'Les hele guiden til [vikeplikt](/laeringsressurser/vikeplikt/), og se [myndighetspyramiden](/laeringsressurser/myndighetspyramiden/) for rekkefølgen mellom politi, lys, skilt og regler.\n\nTest deg selv i [quizen om vikeplikt](/quiz/vikeplikt/) eller i [vikepliktspillet](/laeringsspill/vikeplikt).'
        }
    ],
    faq: [
        {
            question: 'Hvem kjører først i et kryss uten skilt?',
            answer: 'Bilen som kommer fra høyre. I et kryss uten skilt, trafikklys eller dirigering har du vikeplikt for kjøretøy fra høyre (§ 7 nr. 2).'
        },
        {
            question: 'Finnes det et eget skilt for høyreregelen?',
            answer: 'Nei. Høyreregelen gjelder der ingen skilt regulerer krysset. Skilt 124 Farlig vegkryss kan varsle et kryss der høyreregelen gjelder.'
        },
        {
            question: 'Gjelder høyreregelen når du kjører ut fra en parkeringsplass?',
            answer: 'Nei. Kommer du fra en parkeringsplass, eiendom, bensinstasjon eller lignende, har du vikeplikt for annen trafikk (§ 7 nr. 4), også den som kommer fra venstre.'
        },
        {
            question: 'Gjelder høyreregelen i rundkjøring?',
            answer: 'Normalt nei. Innkjøringen til en rundkjøring har vanligvis vikepliktskilt, så du viker for dem som allerede kjører i rundkjøringen. Mer om dette står i artikkelen om rundkjøring.'
        },
        {
            question: 'Har du vikeplikt for trikk som kommer fra venstre?',
            answer: 'Ja. Du skal gi fri vei for trikk og om nødvendig stanse for den (§ 10 nr. 2), uansett hvilken side den kommer fra. Se artikkelen om trikk og vikeplikt.'
        }
    ]
}
