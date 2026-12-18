import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { CheckIcon, PlusIcon } from '../components/Icons';
import { Bottle } from '../components/Illustrations';
import { Screen, TopBar } from '../components/Screen';
import { Segmented } from '../components/Segmented';
import { BRAND_NAME } from '../config/content';
import { CONCERN_LABELS } from '../data/concerns';
import { joinList, lowerFirst } from '../lib/format';
import { delay } from '../lib/ui';
import { useScan } from '../state/ScanContext';
import type { AnalysisResult, RoutinePeriod } from '../types';

const PERIODS = [
  { value: 'am' as const, label: 'Morning' },
  { value: 'pm' as const, label: 'Night' },
];

const ORANGE_TYPES = new Set(['serum', 'spf 50', 'treatment']);

export function Routine() {
  const { result } = useScan();
  if (!result) return <Navigate to="/scan" replace />;
  return <RoutineView result={result} />;
}

function RoutineView({ result }: { result: AnalysisResult }) {
  const [period, setPeriod] = useState<RoutinePeriod>('am');
  const [bag, setBag] = useState<ReadonlySet<string>>(new Set());

  const steps = result.routine.filter((step) => step.period === period);
  const inBag = steps.filter((step) => bag.has(step.id)).length;
  const allInBag = steps.length > 0 && inBag === steps.length;

  const focusLabels = result.focusAreas.map((id) => lowerFirst(CONCERN_LABELS[id]));

  const toggle = (id: string) =>
    setBag((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setBag((current) => {
      const next = new Set(current);
      steps.forEach((step) => (allInBag ? next.delete(step.id) : next.add(step.id)));
      return next;
    });

  return (
    <Screen title="Your routine" className="routine">
      <TopBar title="Your routine" backTo="/report" backLabel="Back to report" />

      {focusLabels.length > 0 && (
        <p className="lede">
          Picked by {BRAND_NAME} for your top focus areas: {joinList(focusLabels)}.
        </p>
      )}

      <Segmented
        options={PERIODS}
        value={period}
        onChange={setPeriod}
        label="Routine time of day"
        idPrefix="routine"
      />

      {/* key = remount on tab change, so the cards animate in again */}
      <div
        key={period}
        role="tabpanel"
        id={`routine-panel-${period}`}
        aria-labelledby={`routine-tab-${period}`}
      >
        <ul className="products">
          {steps.map((step, index) => {
            const added = bag.has(step.id);
            const tone = ORANGE_TYPES.has(step.type.toLowerCase()) ? 'orange' : 'green';
            return (
              <li key={step.id} className="product rise" style={delay(0.05 + index * 0.07)}>
                <div className="product__thumb" aria-hidden="true">
                  <Bottle tone={tone} />
                </div>
                <div className="product__body">
                  <span className="product__step">
                    Step {index + 1} · {step.type}
                  </span>
                  <span className="product__name">{step.productName}</span>
                  <span className="product__why">{step.why}</span>
                </div>
                <div className="product__buy">
                  <span className="product__price">{step.price}</span>
                  <button
                    type="button"
                    className="add-btn"
                    aria-pressed={added}
                    aria-label={`Add ${step.type.toLowerCase()} to bag`}
                    onClick={() => toggle(step.id)}
                  >
                    {added ? <CheckIcon className="pop pop--big" /> : <PlusIcon />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="actionbar">
        <p className="actionbar__status" role="status">
          {inBag} of {steps.length} added to your bag
        </p>
        <Button className={allInBag ? 'btn--done' : undefined} onClick={toggleAll}>
          {allInBag ? 'Routine added to bag' : 'Add full routine to bag'}
        </Button>
      </div>
    </Screen>
  );
}
