import { useEffect, useRef, useState } from 'react';
import ExhibitFrame from '../../components/ExhibitFrame';
import { useMuseum } from '../../context/MuseumContext';
import { CheckIcon } from '../../components/Icons';
import './BirthdaySlots.css';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const THIS_YEAR = new Date().getFullYear();
const REELS = [
  { id: 'day', label: 'Day', values: Array.from({ length: 31 }, (_, i) => String(i + 1)), speed: 75 },
  { id: 'month', label: 'Month', values: MONTHS, speed: 110 },
  { id: 'year', label: 'Year', values: Array.from({ length: 101 }, (_, i) => String(THIS_YEAR - 100 + i)), speed: 45 },
];
const rand = (n) => Math.floor(Math.random() * n);

/** Returns 'YYYY-MM-DD' if the reels show a real, past date, otherwise an error message. */
function checkDate([d, m, y]) {
  const day = d + 1;
  const year = THIS_YEAR - 100 + y;
  const date = new Date(year, m, day);
  if (date.getDate() !== day) return { error: `${MONTHS[m]} ${day} does not exist. Not even in ${year}.` };
  if (date > new Date()) return { error: 'According to the reels, you have not been born yet. Suspicious.' };
  return { iso: `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
}

export default function BirthdaySlots({ exhibit }) {
  const { state, setAnswer, addFrustration } = useMuseum();
  const saved = state.answers.birthday;
  const [indexes, setIndexes] = useState(() => REELS.map((r) => rand(r.values.length)));
  const [spinning, setSpinning] = useState([false, false, false]);
  const [hasSpun, setHasSpun] = useState(false);
  const [rejected, setRejected] = useState(null);
  const timers = useRef([]);
  const stopTimers = useRef([]);

  // Each spinning reel ticks forward on its own interval, at its own speed.
  useEffect(() => {
    REELS.forEach((reel, i) => {
      clearInterval(timers.current[i]);
      if (spinning[i]) {
        timers.current[i] = setInterval(() => {
          setIndexes((idx) => idx.map((v, j) => (j === i ? (v + 1) % reel.values.length : v)));
        }, reel.speed);
      }
    });
  }, [spinning]);

  useEffect(
    () => () => {
      timers.current.forEach(clearInterval);
      stopTimers.current.forEach(clearTimeout);
    },
    [],
  );

  const spin = () => {
    setSpinning([true, true, true]);
    setHasSpun(true);
    setRejected(null);
    if (saved) setAnswer('birthday', null);
  };

  // "Mechanical lag": the reel stops a random moment after you press Stop.
  const stop = (i) => {
    clearTimeout(stopTimers.current[i]);
    stopTimers.current[i] = setTimeout(() => {
      setSpinning((s) => s.map((v, j) => (j === i ? false : v)));
    }, 80 + Math.random() * 320);
  };

  const allStopped = spinning.every((s) => !s);
  const result = hasSpun && allStopped ? checkDate(indexes) : null;

  // An impossible date counts as a failed attempt.
  const lastError = useRef(null);
  useEffect(() => {
    if (result?.error && lastError.current !== indexes.join()) {
      lastError.current = indexes.join();
      addFrustration(2, 'failures');
    }
  }, [result?.error, indexes, addFrustration]);

  const confirm = () => setAnswer('birthday', result.iso);
  const deny = () => {
    setRejected('The house apologises. Please spin again.');
    addFrustration(1, 'failures');
    spin();
  };

  const valid = !!saved;
  const anySpinning = spinning.some(Boolean);

  return (
    <ExhibitFrame exhibit={exhibit} valid={valid} hint="Press Spin, then stop each reel. The reels have a slight mechanical delay.">
      <p className="exhibit-question">Please enter your date of birth</p>
      <p className="exhibit-sub">Our date picker has been replaced with something more exciting.</p>

      <div className="slots">
        <div className="slots__lights" aria-hidden="true" />
        <div className="slots__reels">
          {REELS.map((reel, i) => {
            const n = reel.values.length;
            const idx = indexes[i];
            return (
              <div key={reel.id} className="reel-col">
                <span className="reel-col__label">{reel.label}</span>
                <div className={`reel ${spinning[i] ? 'is-spinning' : ''}`} aria-live={spinning[i] ? 'off' : 'polite'}>
                  <span className="reel__item is-dim">{reel.values[(idx - 1 + n) % n]}</span>
                  <span className="reel__item is-main">{reel.values[idx]}</span>
                  <span className="reel__item is-dim">{reel.values[(idx + 1) % n]}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-small btn-ghost reel-col__stop"
                  onClick={() => stop(i)}
                  disabled={!spinning[i]}
                >
                  Stop
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" className="btn btn-gold btn-lg slots__spin" onClick={spin} disabled={anySpinning}>
          {hasSpun ? 'Spin again' : 'Spin'}
        </button>
      </div>

      {rejected && !anySpinning && <p className="slots__msg is-bad">{rejected}</p>}
      {result?.error && <p className="slots__msg is-bad">{result.error} Spin again.</p>}
      {result?.iso && !valid && (
        <div className="slots__confirm">
          <p>
            Is <strong>{new Date(`${result.iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>{' '}
            your birthday?
          </p>
          <div className="slots__confirm-actions">
            <button type="button" className="btn btn-gold" onClick={confirm}>
              Yes, that&rsquo;s my birthday
            </button>
            <button type="button" className="btn btn-ghost" onClick={deny}>
              No, spin again
            </button>
          </div>
        </div>
      )}
      {valid && (
        <p className="success-banner">
          <CheckIcon /> Birthday recorded. The museum will forget it by tomorrow.
        </p>
      )}
    </ExhibitFrame>
  );
}
