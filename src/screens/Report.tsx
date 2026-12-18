import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { LinkButton } from '../components/Button';
import { ScoreRing } from '../components/Illustrations';
import { Screen, TopBar } from '../components/Screen';
import { CONCERN_LABELS, CONCERN_ORDER, isFocus } from '../data/concerns';
import { joinList, lowerFirst } from '../lib/format';
import { delay } from '../lib/ui';
import { useScan } from '../state/ScanContext';
import type { AnalysisResult, ConcernId } from '../types';

export function Report() {
  const { result } = useScan();
  if (!result) return <Navigate to="/scan" replace />;
  return <ReportView result={result} />;
}

function ReportView({ result }: { result: AnalysisResult }) {
  const scoreById = new Map(result.concerns.map((c) => [c.id, c.score]));
  const concerns = CONCERN_ORDER.filter((id) => scoreById.has(id));

  const [selected, setSelected] = useState<ConcernId>(result.focusAreas[0] ?? concerns[0] ?? 'hydration');

  const focusLabels = result.focusAreas.map((id) => lowerFirst(CONCERN_LABELS[id]));
  const selectedScore = scoreById.get(selected) ?? 0;

  return (
    <Screen title="Your skin report" className="report">
      <TopBar
        title="Your skin report"
        backTo="/scan"
        backLabel="Back to scan"
        trailing={
          result.isSample ? (
            <span className="badge badge--sample">SAMPLE</span>
          ) : result.provider ? (
            <span className="badge badge--sample" title="Skin scores from this vendor (testing)">
              {result.provider}
            </span>
          ) : undefined
        }
      />

      <section className="score-card rise">
        <ScoreRing score={result.overall} />
        <div className="score-card__text">
          <h2>Overall skin score</h2>
          {focusLabels.length > 0 && <span>Focus areas: {joinList(focusLabels)}</span>}
        </div>
      </section>

      <div className="section-head">
        <h2>Your scores</h2>
        <span>Higher is healthier · tap one</span>
      </div>

      <ul className="concerns">
        {concerns.map((id, index) => {
          const score = scoreById.get(id) ?? 0;
          const focus = isFocus(score);
          return (
            <li key={id}>
              <button
                type="button"
                className={`concern${focus ? ' concern--focus' : ''}`}
                aria-pressed={id === selected}
                onClick={() => setSelected(id)}
              >
                <span className="concern__name">{CONCERN_LABELS[id]}</span>
                <span className="concern__track" aria-hidden="true">
                  <span
                    className="concern__fill"
                    style={{ width: `${score}%`, ...delay(0.3 + index * 0.06) }}
                  />
                </span>
                <span className="concern__score">{score}</span>
                <span className={`status${focus ? ' status--focus' : ''}`}>
                  {focus ? 'Focus' : 'On track'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Announces the explanation when a different concern is chosen. */}
      <section className="detail" aria-live="polite">
        <h2>
          {CONCERN_LABELS[selected]} · {selectedScore}/100
        </h2>
        <p>{result.explanations[selected]}</p>
      </section>

      <div className="actionbar actionbar--ruled">
        <LinkButton to="/routine" size="sm">
          See my product routine
        </LinkButton>
        <LinkButton to="/clinic" size="sm" variant="outline">
          See clinic treatments
        </LinkButton>
      </div>
    </Screen>
  );
}
