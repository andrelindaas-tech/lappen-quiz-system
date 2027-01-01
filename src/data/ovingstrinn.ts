// Øvingsplanen i fem trinn, slik den brukes i øvingsloggen. Id-ene er de samme som i Kjorelogg.tsx.
export interface Ferdighet { id: string; navn: string; tips: string }
export interface Ovingstrinn { trinn: number; sted: string; ferdigheter: Ferdighet[]; les: { navn: string; to: string }[] }

export const OVINGSTRINN: Ovingstrinn[] = [
    {
        trinn: 1,
        sted: 'Tom parkeringsplass eller rolig område',
        ferdigheter: [
            { id: 'igangsetting', navn: 'Igangsetting og stans', tips: 'Øv på å starte rolig, også i motbakke, og å stanse mykt der du har bestemt. Sjekk speil og blindsone før du kjører ut fra kanten.' },
            { id: 'bremsing', navn: 'Bremsing', tips: 'Øv på jevn bremsing som stopper bilen på et bestemt punkt. Prøv også en kraftig nødbrems i lav fart på et tomt område, så du kjenner hvordan bilen oppfører seg.' },
            { id: 'giring', navn: 'Giring', tips: 'Øv på å gire opp og ned i riktig turtall uten å se ned. Kjører dere automat, øver dere på å velge riktig gir ved start, rygging og parkering.' },
            { id: 'styring', navn: 'Styring', tips: 'Hold blikket langt fram, der du vil kjøre, og styr med jevne bevegelser. Øv på slalåm rundt merker og på å holde bilen rett i en tenkt fil.' },
            { id: 'rygging', navn: 'Rygging', tips: 'Øv på å rygge rett bakover og rundt et hjørne i lav fart. Se bak over skulderen og i speilene, og stopp hvis du er usikker på hva som er bak bilen.' },
            { id: 'parkering', navn: 'Parkering', tips: 'Øv på å parkere i lomme forlengs og baklengs, og på lukeparkering langs kanten. Målet er å stå rett, innenfor oppmerkingen og nær nok kanten.' },
        ],
        les: [
            { navn: 'Rygging og vending', to: '/laeringsressurser/rygging-og-vending/' },
            { navn: 'Parkeringsspillet', to: '/laeringsspill/parkering/' },
        ],
    },
    {
        trinn: 2,
        sted: 'Boligfelt',
        ferdigheter: [
            { id: 'plassering', navn: 'Plassering i veien', tips: 'Hold bilen litt til høyre i kjørebanen, men med god avstand til parkerte biler og veikanten. Øv på å flytte plasseringen i god tid før sving og hindringer.' },
            { id: 'fart-boligfelt', navn: 'Fart i boligfelt', tips: 'Kjør så sakte at du rekker å stoppe hvis et barn kommer fram mellom parkerte biler. Senk farten under fartsgrensen der sikten er dårlig.' },
            { id: 'hoyreregelen', navn: 'Høyreregelen', tips: 'Øv i kryss uten skilt, der du har vikeplikt for trafikk fra høyre. Senk farten i god tid, se til høyre først, og vis tydelig at du vil vike.' },
            { id: 'utkjoring', navn: 'Utkjøring', tips: 'Fra parkeringsplass, eiendom, gårdsvei og lignende har du vikeplikt for all trafikk på veien du kjører inn på. Kjør sakte fram, se godt til begge sider, og vent til det er klart.' },
        ],
        les: [
            { navn: 'Vikeplikt', to: '/laeringsressurser/vikeplikt/' },
            { navn: 'Vikepliktspillet', to: '/laeringsspill/vikeplikt/' },
        ],
    },
    {
        trinn: 3,
        sted: 'Kryss, lysregulering og rundkjøring',
        ferdigheter: [
            { id: 'feltvalg', navn: 'Feltvalg', tips: 'Velg felt i god tid etter hvor du skal. Bruk speil, blinklys og blikk over skulderen før du skifter felt, og ikke skift felt midt i krysset.' },
            { id: 'blinklys', navn: 'Blinklys', tips: 'Gi tegn i god tid før du svinger, skifter felt eller kjører ut fra kanten, og slå det av etterpå. Blinklyset varsler bare hva du skal gjøre. Det gir deg ikke rett til å kjøre.' },
            { id: 'rundkjoring', navn: 'Rundkjøring', tips: 'Øv på å velge felt før rundkjøringen, vike for dem som allerede er i rundkjøringen, og blinke til høyre før avkjøringen du skal ta.' },
            { id: 'lyskryss', navn: 'Trafikklys', tips: 'Øv på å vurdere gult lys og å plassere deg riktig i svingefeltet. Når du svinger på grønt lys, kan gående og syklende også ha grønt, og da må du vike for dem.' },
            { id: 'myke-trafikanter', navn: 'Gående og syklende', tips: 'Når du svinger, har du vikeplikt for gående og syklende som krysser veien du svinger inn på. Se etter dem tidlig, ved gangfelt og sykkelfelt, og vær ekstra oppmerksom på barn.' },
        ],
        les: [
            { navn: 'Rundkjøring', to: '/laeringsressurser/rundkjoring/' },
            { navn: 'Veimerking', to: '/laeringsressurser/veimerking/' },
        ],
    },
    {
        trinn: 4,
        sted: 'Landevei og motorvei',
        ferdigheter: [
            { id: 'fart-avstand', navn: 'Fart og avstand', tips: 'Hold minst tre sekunder til bilen foran, og mer når det er vått eller glatt. Øv på å holde jevn fart som passer sikt og trafikk, ikke bare fartsgrensen.' },
            { id: 'forbikjoring', navn: 'Forbikjøring', tips: 'Kjør bare forbi når det er lov og du har god sikt og plass. Vurder farten til møtende, bruk blinklys, og hold god avstand før du legger deg inn igjen.' },
            { id: 'pakjoring', navn: 'Påkjøring og avkjøring', tips: 'I akselerasjonsfeltet øker du farten til trafikkens fart, finner en luke og fletter inn. Ved avkjøring legger du deg i retardasjonsfeltet før du senker farten.' },
        ],
        les: [
            { navn: 'Forbikjøring', to: '/laeringsressurser/forbikjoring/' },
            { navn: 'Motorvei', to: '/laeringsressurser/motorvei-regler/' },
        ],
    },
    {
        trinn: 5,
        sted: 'Mørke, regn og glatt føre',
        ferdigheter: [
            { id: 'lysbruk', navn: 'Lysbruk i mørket', tips: 'Øv på å bytte fra fjernlys til nærlys i god tid før møtende og når du kjører bak andre. Blir du blendet, ser du mot høyre veikant og senker farten.' },
            { id: 'regn', navn: 'Kjøring i regn', tips: 'Øk avstanden og senk farten, fordi bremselengden blir lengre. Sørg for god sikt med viskere og vifte, og pass på vannplaning i hjulspor med vann.' },
            { id: 'glatt', navn: 'Glatt føre', tips: 'Øv gjerne på et avsperret område først. Kjør med myke bevegelser og stor avstand, og kjenn på føret med en forsiktig bremseprøve der det er trygt.' },
        ],
        les: [
            { navn: 'Lysbruk i mørket', to: '/laeringsressurser/lysbruk-morkekjoring/' },
            { navn: 'Glatt føre', to: '/laeringsressurser/glatt-fore/' },
        ],
    },
]
