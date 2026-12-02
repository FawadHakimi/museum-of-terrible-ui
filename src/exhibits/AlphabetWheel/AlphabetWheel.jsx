import { useEffect, useMemo, useRef, useState } from 'react';
import ExhibitFrame from '../../components/ExhibitFrame';
import { useMuseum } from '../../context/MuseumContext';
import './AlphabetWheel.css';

// 26 letters, a space and a delete key share the wheel.
const SEGMENTS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'SPACE', 'DEL'];
const N = SEGMENTS.length;
const SEG = 360 / N; // degrees per segment
const C = 160; // SVG centre
const R = 150; // wheel radius
const BASE_SPEED = 45; // degrees per second at the start
const SPEED_UP = 1.22; // multiplier after every press
const MAX_SPEED = 900;
const MAX_LEN = 20;

/** Which segment sits under the top pointer when the wheel is rotated by `angle` degrees. */
function segmentAtTop(angle) {
  const a = (((-angle % 360) + 360) % 360) / SEG;
  return Math.round(a) % N;
}

const polar = (r, deg) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(rad), C + r * Math.sin(rad)];
};

export default function AlphabetWheel({ exhibit }) {
  const { state, setAnswer } = useMuseum();
  const name = state.answers.name || '';
  const [presses, setPresses] = useState(0);
  const [lastPick, setLastPick] = useState(null);
  const wheelRef = useRef(null);
  const topRef = useRef(null);
  const angle = useRef(Math.random() * 360);
  const speed = BASE_SPEED * Math.pow(SPEED_UP, presses);
  const speedRef = useRef(speed);
  speedRef.current = Math.min(MAX_SPEED, speed);

  // Spin loop: we rotate the SVG group directly (no React re-render per frame).
  useEffect(() => {
    let raf;
    let last = performance.now();
    const loop = (now) => {
      angle.current = (angle.current + (speedRef.current * (now - last)) / 1000) % 360;
      last = now;
      wheelRef.current?.setAttribute('transform', `rotate(${angle.current} ${C} ${C})`);
      if (topRef.current) {
        const s = SEGMENTS[segmentAtTop(angle.current)];
        if (topRef.current.textContent !== s) topRef.current.textContent = s;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const press = () => {
    const seg = SEGMENTS[segmentAtTop(angle.current)];
    let next = name;
    if (seg === 'DEL') next = name.slice(0, -1);
    else if (name.length < MAX_LEN) next = name + (seg === 'SPACE' ? ' ' : seg);
    setAnswer('name', next);
    setLastPick({ seg, id: Math.random() });
    setPresses((p) => p + 1);
  };

  const segments = useMemo(
    () =>
      SEGMENTS.map((s, i) => {
        const start = i * SEG - SEG / 2;
        const end = start + SEG;
        const [x1, y1] = polar(R, start);
        const [x2, y2] = polar(R, end);
        const [tx, ty] = polar(R - 24, i * SEG);
        const special = s.length > 1;
        return (
          <g key={s}>
            <path
              d={`M${C},${C} L${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2} Z`}
              className={`wheel__seg ${i % 2 ? 'is-odd' : ''} ${special ? 'is-special' : ''}`}
            />
            <text
              x={tx}
              y={ty}
              className={`wheel__label ${special ? 'is-small' : ''}`}
              transform={`rotate(${i * SEG} ${tx} ${ty})`}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {s === 'SPACE' ? 'SP' : s}
            </text>
          </g>
        );
      }),
    [],
  );

  const valid = name.trim().length >= 2;

  return (
    <ExhibitFrame exhibit={exhibit} valid={valid} hint="Names need at least 2 letters. The wheel speeds up after every press.">
      <p className="exhibit-question">Please enter your name</p>
      <p className="exhibit-sub">Press the button to add the letter currently under the golden pointer.</p>

      <div className="name-display" aria-live="polite">
        <span className="name-display__value">{name || <span className="name-display__empty">Your name</span>}</span>
        <span className="name-display__caret" aria-hidden="true" />
      </div>

      <div className="wheel-wrap">
        <svg viewBox="0 0 320 340" className="wheel" role="img" aria-label="Spinning alphabet wheel">
          <g transform="translate(0 20)">
            <circle cx={C} cy={C} r={R + 6} className="wheel__rim" />
            <g ref={wheelRef}>{segments}</g>
            <circle cx={C} cy={C} r={34} className="wheel__hub" />
          </g>
          <path d="M160 40 L146 10 L174 10 Z" className="wheel__pointer" />
        </svg>
        <div className="wheel__now">
          Under the pointer: <strong ref={topRef}>A</strong>
        </div>
      </div>

      <div className="wheel-controls">
        <button type="button" className="btn btn-gold btn-lg" onClick={press}>
          Take this letter
        </button>
        <span className="wheel-controls__speed">
          Wheel speed: {Math.round(Math.min(MAX_SPEED, speed))}&deg;/s
          {lastPick && (
            <span key={lastPick.id} className="wheel-controls__pick">
              {lastPick.seg === 'DEL' ? 'Deleted a letter' : `Took ${lastPick.seg === 'SPACE' ? 'a space' : lastPick.seg}`}
            </span>
          )}
        </span>
      </div>
    </ExhibitFrame>
  );
}
