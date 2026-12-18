import { Screen, TopBar } from '../components/Screen';
import { delay } from '../lib/ui';

/** Short, plain-language summary. Replace the placeholder with your full policy. */
export function Privacy() {
  return (
    <Screen title="Privacy details" className="privacy">
      <TopBar title="Privacy details" backTo="/" backLabel="Back to welcome" />
      <ul className="card privacy__list rise" style={delay(0.1)}>
        <li>Your photo is analyzed to score 8 skin concerns.</li>
        <li>It&rsquo;s deleted after your report unless you choose to save it.</li>
        <li>Results are for cosmetic skin care only. They are not a medical diagnosis.</li>
      </ul>
      <p className="note">[Add your full privacy policy here.]</p>
    </Screen>
  );
}
