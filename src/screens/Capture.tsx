import { useEffect, useState, type ChangeEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Button, LinkButton } from '../components/Button';
import { ArrowRightIcon, DrawnCheck } from '../components/Icons';
import { MinimalFace } from '../components/Illustrations';
import { Screen, TopBar } from '../components/Screen';
import { useCamera, type CameraStatus } from '../hooks/useCamera';
import { CAMERA_ENABLED } from '../config/content';
import { toUploadableJpeg } from '../lib/image';
import { delay } from '../lib/ui';
import { useScan } from '../state/ScanContext';

const TIPS = ['Good lighting', 'Face straight on', 'No makeup or glasses'];
const STEPS = ['Photo checked for quality', 'Scoring 8 skin concerns', 'Building your routine'];

const FALLBACK_TITLE: Record<Exclude<CameraStatus, 'starting' | 'ready'>, string> = {
  disabled: 'Camera disabled for testing',
  denied: 'Camera isn’t available',
  unsupported: 'Camera isn’t available',
  error: 'Camera isn’t available',
};

const FALLBACK_MESSAGE: Record<Exclude<CameraStatus, 'starting' | 'ready'>, string> = {
  disabled:
    'The live camera is turned off in this build, for testing purposes only. Upload a photo to try the scan.',
  denied: 'Camera access is turned off. Allow it in your browser settings, or upload a photo instead.',
  unsupported: 'This browser can’t open the camera. Upload a photo instead.',
  error: 'We couldn’t start the camera. Upload a photo instead.',
};

export function Capture() {
  const { consent } = useScan();
  // The photo is only analyzed with the person's consent (see Welcome).
  if (!consent) return <Navigate to="/" replace />;
  return <CaptureFlow />;
}

function CaptureFlow() {
  const { status, error, analyze, cancel, reset } = useScan();

  // Arriving here always starts at the camera, and leaving mid-analysis aborts it.
  useEffect(() => {
    reset();
    return cancel;
  }, [reset, cancel]);

  return (
    <Screen title="Skin scan" className="capture">
      <TopBar title="Skin scan" backTo="/" backLabel="Back to welcome" />
      {status === 'idle' && <CameraView onPhoto={(photo) => void analyze(photo)} />}
      {(status === 'analyzing' || status === 'ready') && (
        <AnalyzingView done={status === 'ready'} onRetake={reset} />
      )}
      {status === 'error' && <ErrorView message={error} onRetry={reset} />}
    </Screen>
  );
}

function CameraView({ onPhoto }: { onPhoto: (photo: Blob) => void }) {
  const { videoRef, status, capture } = useCamera(CAMERA_ENABLED);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const live = status === 'ready';
  const unavailable =
    status === 'disabled' || status === 'denied' || status === 'unsupported' || status === 'error';

  const takePhoto = async () => {
    try {
      setCaptureError(null);
      onPhoto(await capture());
    } catch (error) {
      setCaptureError(error instanceof Error ? error.message : 'Couldn’t capture the photo.');
    }
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void toUploadableJpeg(file).then(onPhoto);
  };

  return (
    <>
      <div className={`capture__viewport${live ? ' capture__viewport--live' : ''}`}>
        {/* Mirrored like a selfie camera; the captured still is not mirrored. */}
        <video ref={videoRef} className="capture__video" autoPlay playsInline muted aria-hidden="true" />

        {unavailable ? (
          <div className="capture__fallback" role="alert">
            <p className="capture__fallback-title">{FALLBACK_TITLE[status]}</p>
            <p>{FALLBACK_MESSAGE[status]}</p>
            <label className="btn btn--primary">
              <input
                className="sr-only"
                type="file"
                accept="image/*"
                capture="user"
                onChange={onFile}
              />
              Upload a photo
            </label>
          </div>
        ) : (
          <>
            <div className="capture__glow" aria-hidden="true" />
            <svg
              className="capture__guide"
              viewBox="0 0 230 300"
              fill="none"
              aria-hidden="true"
            >
              <ellipse
                cx="115"
                cy="150"
                rx="105"
                ry="140"
                strokeWidth="3"
                strokeDasharray="10 10"
                strokeLinecap="round"
              />
            </svg>
            <div className="capture__tip-wrap" aria-live="polite">
              <span className="capture__tip rise">
                {status === 'starting' ? 'Starting camera…' : 'Fit your face in the oval'}
              </span>
            </div>
          </>
        )}
      </div>

      {captureError && (
        <p className="capture__error" role="alert">
          {captureError}
        </p>
      )}

      {/* Guidance only: these are not live checks (see README: face detection). */}
      <ul className="checks">
        {TIPS.map((tip, index) => (
          <li key={tip} className="checks__item rise" style={delay(0.2 + index * 0.12)}>
            <DrawnCheck delaySeconds={0.5 + index * 0.12} />
            <span>{tip}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="shutter"
        aria-label="Take photo"
        disabled={!live}
        onClick={() => void takePhoto()}
      />
    </>
  );
}

function AnalyzingView({ done, onRetake }: { done: boolean; onRetake: () => void }) {
  return (
    <div className="analyzing">
      {done ? <DoneBadge /> : <Loader />}

      <div aria-live="polite">
        <h2 key={done ? 'done' : 'working'} className="analyzing__title rise">
          {done ? 'Your report is ready' : 'Analyzing your skin'}
        </h2>
      </div>

      <ul className="steps">
        {STEPS.map((step, index) => (
          <li key={step} className="steps__item rise" style={delay(0.3 + index * 0.8)}>
            <DrawnCheck delaySeconds={0.6 + index * 0.8} />
            <span>{step}</span>
          </li>
        ))}
      </ul>

      {done ? (
        <LinkButton to="/report" className="pop">
          See my report <ArrowRightIcon />
        </LinkButton>
      ) : (
        <Button disabled>Analyzing…</Button>
      )}
      <button type="button" className="link-btn" onClick={onRetake}>
        Retake photo
      </button>
    </div>
  );
}

function ErrorView({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <div className="analyzing">
      <div role="alert" className="error-card">
        <h2 className="analyzing__title">We couldn’t read your photo</h2>
        <p>{message ?? 'Something went wrong. Please try again.'}</p>
      </div>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}

/** Spinner ring with the minimalist face inside. Spinner is the one essential loop. */
function Loader() {
  return (
    <div className="loader" aria-hidden="true">
      <svg className="loader__spin" width="132" height="132" viewBox="0 0 132 132" fill="none">
        <circle cx="66" cy="66" r="60" stroke="#CFE0D7" strokeWidth="8" />
        <circle
          cx="66"
          cy="66"
          r="60"
          stroke="#0E5A48"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray="90 290"
        />
      </svg>
      <span className="loader__face">
        <MinimalFace />
      </span>
    </div>
  );
}

/** Ring draws, disc pops, tick draws, soft burst. */
function DoneBadge() {
  return (
    <div className="loader" aria-hidden="true">
      <div className="loader__burst" />
      <svg width="132" height="132" viewBox="0 0 132 132" fill="none">
        <circle
          className="done-ring"
          cx="66"
          cy="66"
          r="60"
          stroke="#0E5A48"
          strokeWidth="8"
          strokeLinecap="round"
          transform="rotate(-90 66 66)"
        />
        <circle className="done-disc" cx="66" cy="66" r="48" fill="#0E5A48" />
        <path
          className="done-tick"
          d="M44 68l15 15 29-31"
          stroke="#FFFFFF"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
