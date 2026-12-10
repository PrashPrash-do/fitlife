import React from 'react';

// Launch animation (option A, "Bolt charge"): ring draws, bolt traces and lights up, name rises in.
// Total about 1.5 s. If the app needs longer, the bolt keeps a soft glow. With reduced motion it shows the finished logo.
const LETTERS: [string, boolean][] = [...'PRO'].map((c) => [c, false] as [string, boolean]).concat([...'FIT'].map((c) => [c, true] as [string, boolean]), [[' ', false], ['A', false], ['I', false]]);

export default function Splash() {
  return (
    <div className="splash" role="status" aria-label="ProFit AI is loading">
      <svg className="splash-mark" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="splash-shock" cx="50" cy="50" r="44" fill="none" stroke="#c8ff00" strokeWidth="2" />
        <circle className="splash-ring" cx="50" cy="50" r="44" fill="none" stroke="#c8ff00" strokeWidth="3" strokeLinecap="round" transform="rotate(-90 50 50)" />
        <polygon className="splash-bolt" points="57,14 27,55 46,55 40,86 73,42 54,42" fill="#c8ff00" stroke="#c8ff00" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div className="splash-word" aria-hidden="true">
        {LETTERS.map(([c, f], i) => (
          <i key={i} className={f ? 'f' : ''} style={{ ['--i' as any]: i }}>{c}</i>
        ))}
      </div>
    </div>
  );
}
