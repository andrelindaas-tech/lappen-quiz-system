import Link from '../InternalLink';
import { trafficSigns, type TrafficSign } from '../../data/trafficSigns';
import { pairsForSign } from '../../data/signPairs';
import '../../theory.css';

const signName = (s: TrafficSign) => s.displayName || s.name;

function SignFigure({ sign, link }: { sign: TrafficSign; link: boolean }) {
  const content = (
    <>
      <img src={sign.imagePath} alt={`Skilt ${sign.code} ${signName(sign)}`} width="88" height="88" loading="lazy" />
      <span className="sign-pair-name"><strong>{signName(sign)}</strong> <span>{sign.code}</span></span>
    </>
  );
  return link
    ? <Link className="sign-pair-sign" to={`/trafikkskilt/${sign.category}/${sign.slug}/`}>{content}</Link>
    : <div className="sign-pair-sign is-current">{content}</div>;
}

/** Huskeregler for skilt som forveksles: skiltene side om side, så regelen. */
export default function SignPairRules({ sign }: { sign: TrafficSign }) {
  return (
    <>
      {pairsForSign(sign.id).map(({ other, pair }) => {
        const otherSign = trafficSigns.find((s) => s.id === other);
        if (!otherSign) return null;
        // Samme rekkefølge som i huskeregelen, uansett hvilken side du står på
        const [first, second] = pair.signs[0] === sign.id ? [sign, otherSign] : [otherSign, sign];
        return (
          <div key={other} className="sign-pair-rule">
            <div className="sign-pair-compare">
              <SignFigure sign={first} link={first.id !== sign.id} />
              <span className="sign-pair-or">eller</span>
              <SignFigure sign={second} link={second.id !== sign.id} />
            </div>
            <p className="sign-pair-rule-text"><span aria-hidden="true">💡 </span>{pair.rule}</p>
            <p className="sign-pair-rule-explanation">{pair.explanation}</p>
          </div>
        );
      })}
    </>
  );
}
