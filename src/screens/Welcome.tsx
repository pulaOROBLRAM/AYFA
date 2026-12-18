import { Link } from 'react-router-dom';
import { Button, LinkButton } from '../components/Button';
import { ArrowRightIcon } from '../components/Icons';
import { BrandMark, HeroFace } from '../components/Illustrations';
import { Screen } from '../components/Screen';
import { APP_NAME } from '../config/content';
import { delay } from '../lib/ui';
import { useScan } from '../state/ScanContext';

export function Welcome() {
  const { consent, setConsent } = useScan();

  return (
    <Screen title="Welcome" className="welcome">
      <header className="brand rise">
        <BrandMark />
        <span className="brand__name">{APP_NAME}</span>
      </header>

      {/* Decorative: the same information is in the headline and copy below. */}
      <div className="hero" aria-hidden="true">
        <div className="hero__ripple" />
        <div className="hero__ripple hero__ripple--late" />
        <HeroFace className="hero__face" />
        <span className="chip chip--a pop">Hydration</span>
        <span className="chip chip--b pop">Dark spots</span>
        <span className="chip chip--c pop">Fine lines</span>
      </div>

      <div className="intro rise" style={delay(0.15)}>
        <h1>Get your skin report in 30 seconds</h1>
        <p>One selfie. We score 8 skin concerns and build a routine that fits you.</p>
      </div>

      <div className="consent rise" style={delay(0.3)}>
        <label className="consent__row">
          <input
            className="checkbox"
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />
          <span>
            I agree to have my face photo analyzed. It&rsquo;s deleted after my report unless I
            choose to save it. <Link to="/privacy">Privacy details</Link>
          </span>
        </label>
        <p className="note">For cosmetic skin care only. Not a medical diagnosis.</p>
      </div>

      {/* Polite live region: screen readers hear the button become available. */}
      <div aria-live="polite" className="cta-slot">
        {consent ? (
          <LinkButton to="/scan" className="pop">
            Start my skin scan <ArrowRightIcon />
          </LinkButton>
        ) : (
          <Button disabled className="pop">
            Agree to continue
          </Button>
        )}
      </div>
    </Screen>
  );
}
