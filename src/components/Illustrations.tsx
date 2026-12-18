import type { CSSProperties } from 'react';

/** Brand mark. Placeholder: swap for the real logo SVG. */
export function BrandMark() {
  return (
    <div className="brand__mark" aria-hidden="true">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    </div>
  );
}

/**
 * Illustrated face for the welcome hero, framed by scan brackets with a beam
 * that sweeps down it. Original artwork, purely decorative.
 */
export function HeroFace({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="160"
      height="203"
      viewBox="0 0 150 190"
      fill="none"
      aria-hidden="true"
    >
      {/* hair (back), neck, shoulders */}
      <path
        d="M31 86C25 40 48 17 75 17C102 17 125 40 119 86C117 108 119 126 124 138L26 138C31 126 33 108 31 86Z"
        fill="#0D1411"
      />
      <path d="M63 118L63 158C63 166 87 166 87 158L87 118Z" fill="#E3B08D" />
      <path d="M36 184C36 166 52 156 75 156C98 156 114 166 114 184Z" fill="#0E5A48" />
      {/* face + side-swept fringe */}
      <path
        d="M39 82C39 54 55 36 75 36C95 36 111 54 111 82C111 108 95 132 75 132C55 132 39 108 39 82Z"
        fill="#F2C6A5"
      />
      <path
        d="M38 84C34 44 54 28 76 28C98 28 116 44 112 84C110 66 100 52 88 46C78 56 56 62 38 84Z"
        fill="#0D1411"
      />
      {/* cheeks, brows, eyes */}
      <circle cx="54" cy="100" r="7" fill="#E58F7F" fillOpacity=".4" />
      <circle cx="96" cy="100" r="7" fill="#E58F7F" fillOpacity=".4" />
      <path
        d="M52 70Q60 64 68 69M82 69Q90 64 98 70"
        stroke="#0D1411"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity=".75"
      />
      <ellipse cx="60.5" cy="82" rx="6.5" ry="3.8" fill="#FFFFFF" />
      <ellipse cx="89.5" cy="82" rx="6.5" ry="3.8" fill="#FFFFFF" />
      <circle cx="60.5" cy="82" r="2.9" fill="#3B2A22" />
      <circle cx="89.5" cy="82" r="2.9" fill="#3B2A22" />
      <circle cx="61.4" cy="81" r=".9" fill="#FFFFFF" />
      <circle cx="90.4" cy="81" r=".9" fill="#FFFFFF" />
      <path
        d="M53.5 82Q60.5 76.5 67.5 82M82.5 82Q89.5 76.5 96.5 82"
        stroke="#0D1411"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* nose, lips */}
      <path
        d="M75 84Q71 98 76 100M72 102Q75.5 104.5 79 102"
        stroke="#C98F6B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M65 111Q70 107 75 110Q80 107 85 111Q75 123 65 111Z" fill="#C2564B" />
      <path d="M65.5 111.5Q75 114.5 84.5 111.5" stroke="#8F3A33" strokeWidth="1" strokeLinecap="round" />
      {/* cheek highlight + freckles */}
      <path d="M50 93Q53 89 58 88" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity=".55" />
      <circle cx="95" cy="92" r="1.1" fill="#A8714F" fillOpacity=".65" />
      <circle cx="100" cy="96" r="1" fill="#A8714F" fillOpacity=".65" />
      <circle cx="92" cy="98" r="1" fill="#A8714F" fillOpacity=".65" />
      {/* scan brackets + sweeping beam */}
      <path
        d="M8 40V10h30M142 40V10h-30M8 150v30h30M142 150v30h-30"
        stroke="#1A1D1B"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect className="hero__beam" x="22" y="30" width="106" height="4" rx="2" fill="#0E5A48" />
    </svg>
  );
}

/** Minimalist line-art face for the middle of the loading ring. */
export function MinimalFace() {
  return (
    <svg
      width="52"
      height="65"
      viewBox="0 0 56 70"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 32C10 14 18 6 28 6C38 6 46 14 46 32C46 48 38 62 28 62C18 62 10 48 10 32Z" />
      <path d="M11 27C17 21 25 17 32 12C38 17 43 21 45 27" />
      <path d="M18 35Q21.5 38 25 35M31 35Q34.5 38 38 35" />
      <path d="M28 38Q26 43.5 28.5 44.5" />
      <path d="M22 51Q28 55.5 34 51" />
    </svg>
  );
}

/** Product bottle used on the routine cards. */
export function Bottle({ tone }: { tone: 'green' | 'orange' }) {
  return (
    <svg width="26" height="46" viewBox="0 0 26 46" fill="none" aria-hidden="true">
      <rect x="8" y="2" width="10" height="9" rx="2.5" fill="#1A1D1B" />
      <rect x="2" y="11" width="22" height="33" rx="7" fill={tone === 'green' ? '#0E5A48' : '#B4410F'} />
    </svg>
  );
}

/** Progress ring for the overall score. */
export function ScoreRing({ score }: { score: number }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);
  return (
    <div
      className="score-ring"
      role="img"
      aria-label={`Overall skin score: ${score} out of 100`}
    >
      <svg width="76" height="76" viewBox="0 0 76 76" fill="none" aria-hidden="true">
        <circle cx="38" cy="38" r={radius} stroke="#2A3A32" strokeWidth="8" />
        <circle
          className="score-ring__progress"
          cx="38"
          cy="38"
          r={radius}
          stroke="#8EE0C4"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 38 38)"
          style={{ '--circ': circumference } as CSSProperties}
        />
      </svg>
      <span className="score-ring__value" aria-hidden="true">
        {score}
      </span>
    </div>
  );
}
