import { useState } from 'react';
import { Bike, Bus, Car, Motorbike, Scooter, Tractor, type LucideIcon } from 'lucide-react';

const kjoretoy: { navn: string; Ikon: LucideIcon; forbudt: boolean; hvorfor: string }[] = [
  { navn: 'Elbil', Ikon: Car, forbudt: true, hvorfor: 'En elektrisk motor er også en motor.' },
  { navn: 'Vanlig sykkel', Ikon: Bike, forbudt: false, hvorfor: 'Den har ingen motor.' },
  { navn: 'Moped', Ikon: Motorbike, forbudt: true, hvorfor: 'Den drives av motor, selv om den ikke er tegnet på skiltet.' },
  { navn: 'El-sparkesykkel', Ikon: Scooter, forbudt: false, hvorfor: 'Den er en liten elektrisk motorvogn og er unntatt.' },
  { navn: 'Traktor', Ikon: Tractor, forbudt: true, hvorfor: 'Den er en motorvogn.' },
  { navn: 'Elsykkel (250 watt)', Ikon: Bike, forbudt: false, hvorfor: 'Den regnes som sykkel.' },
  { navn: 'Buss', Ikon: Bus, forbudt: true, hvorfor: 'Den er en motorvogn.' },
];

/** Skilt 306.1: velg kjøretøyene som ikke kan kjøre forbi skiltet. */
export default function MotorvognOppgave() {
  const [valgt, setValgt] = useState<string[]>([]);
  const [vist, setVist] = useState(false);
  const riktige = kjoretoy.filter((k) => valgt.includes(k.navn) === k.forbudt).length;
  const veksle = (navn: string) => setValgt((v) => (v.includes(navn) ? v.filter((n) => n !== navn) : [...v, navn]));
  return (
    <section className="motorvogn-oppgave" aria-labelledby="motorvogn-tittel">
      <h2 id="motorvogn-tittel">Hvem må stoppe ved skiltet?</h2>
      <p>Velg alle som ikke kan kjøre forbi skilt 306.1.</p>
      <ul>
        {kjoretoy.map(({ navn, Ikon, forbudt, hvorfor }) => {
          const riktig = valgt.includes(navn) === forbudt;
          return (
            <li key={navn}>
              <button type="button" aria-pressed={valgt.includes(navn)} disabled={vist} onClick={() => veksle(navn)}>
                <Ikon size={26} aria-hidden="true" /><span>{navn}</span>
              </button>
              {vist && (
                <p className={riktig ? 'er-riktig' : 'er-feil'}>
                  <strong>{riktig ? 'Riktig.' : 'Feil.'} {forbudt ? 'Må stoppe.' : 'Kan kjøre.'}</strong> {hvorfor}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="motorvogn-resultat" role="status">{vist && `Du fikk ${riktige} av ${kjoretoy.length} riktige.`}</p>
      {vist
        ? <button type="button" className="motorvogn-knapp" onClick={() => { setValgt([]); setVist(false); }}>Prøv igjen</button>
        : <button type="button" className="motorvogn-knapp" disabled={valgt.length === 0} onClick={() => setVist(true)}>Se svaret</button>}
    </section>
  );
}
