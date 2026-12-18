import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Screen, TopBar } from '../components/Screen';
import { PATIENT_INITIALS, PATIENT_NAME } from '../config/content';
import { CONCERN_LABELS } from '../data/concerns';
import { lowerFirst } from '../lib/format';
import { delay } from '../lib/ui';
import { useScan } from '../state/ScanContext';
import type { AnalysisResult } from '../types';

export function Clinic() {
  const { result } = useScan();
  if (!result) return <Navigate to="/scan" replace />;
  return <ClinicView result={result} />;
}

function ClinicView({ result }: { result: AnalysisResult }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(result.services.filter((s) => s.recommended).map((s) => s.id)),
  );

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const focusLabels = result.focusAreas.map((id) => lowerFirst(CONCERN_LABELS[id]));
  // TODO: wire these to your booking / messaging endpoints.
  const sendToPatient = () => undefined;
  const book = () => undefined;

  return (
    <Screen title="Treatment plan" className="clinic">
      <TopBar
        title="Treatment plan"
        backTo="/report"
        backLabel="Back to report"
        trailing={<span className="badge badge--clinic">CLINIC</span>}
      />

      <section className="patient rise">
        <div className="patient__avatar" aria-hidden="true">
          {PATIENT_INITIALS}
        </div>
        <div className="patient__text">
          <span className="patient__name">{PATIENT_NAME}</span>
          <span className="patient__meta">
            Skin score {result.overall}
            {focusLabels.length > 0 && <> · Focus: {focusLabels.join(', ')}</>}
          </span>
        </div>
      </section>

      <h2 className="section-title">Suggested services</h2>
      <ul className="services">
        {result.services.map((service, index) => {
          const on = selected.has(service.id);
          return (
            <li key={service.id}>
              <label
                className={`service rise${on ? ' service--on' : ''}`}
                style={delay(0.1 + index * 0.07)}
              >
                <input
                  className="checkbox"
                  type="checkbox"
                  checked={on}
                  onChange={() => toggle(service.id)}
                />
                <span className="service__body">
                  <span className="service__row">
                    <span className="service__name">{service.name}</span>
                    <span className="service__price">{service.price}</span>
                  </span>
                  <span className="service__why">{service.why}</span>
                  <span className="service__plan">{service.plan}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <p className="note">
        Cosmetic suggestions to guide the consultation. The provider decides the final plan.
      </p>

      <div className="actionbar">
        <div className="actionbar__row">
          <Button variant="outline" size="sm" onClick={sendToPatient}>
            Send to patient
          </Button>
          <Button size="sm" disabled={selected.size === 0} onClick={book}>
            Book {selected.size} selected
          </Button>
        </div>
      </div>
    </Screen>
  );
}
