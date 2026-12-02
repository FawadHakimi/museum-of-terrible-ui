import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMuseum } from '../context/MuseumContext';
import { EXHIBITS, ROMAN } from '../data/exhibits';
import { addToHall } from '../utils/hall';
import { formatPhone, formatTime, frustrationScore, scoreRank } from '../utils/score';
import { CheckIcon, CopyIcon, RefreshIcon, TrophyIcon } from '../components/Icons';

/** How each answer is shown on the certificate. */
function formatAnswer(id, value) {
  if (value === undefined || value === null || value === '') return '—';
  switch (id) {
    case 'phone':
      return formatPhone(value);
    case 'terms':
      return 'Accepted (eventually)';
    case 'volume':
      return `${value} / 100`;
    case 'birthday': {
      const d = new Date(`${value}T12:00:00`);
      return Number.isNaN(d.getTime())
        ? value
        : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    default:
      return String(value);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers without the async clipboard API.
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export default function Certificate() {
  const { state, allDone, finishTour, resetTour } = useMuseum();
  const navigate = useNavigate();
  const [hallId, setHallId] = useState(null);
  const [copied, setCopied] = useState(null);
  const savedRef = useRef(false);

  const visitorName = state.answers.name?.trim() || 'A Brave Visitor';

  // First arrival with everything done: stop the clock and record a Hall of Fame entry.
  // (savedRef protects against React StrictMode running this effect twice.)
  useEffect(() => {
    if (!allDone || state.endTime || savedRef.current) return;
    savedRef.current = true;
    const now = Date.now();
    const elapsed = now - (state.startTime || now);
    const id = addToHall({
      name: visitorName,
      timeMs: elapsed,
      score: frustrationScore(state, elapsed),
      date: new Date(now).toISOString(),
    });
    setHallId(id);
    finishTour(now);
  }, [allDone, state, visitorName, finishTour]);

  if (!allDone) {
    const missing = EXHIBITS.filter((e) => !state.completed[e.id]);
    return (
      <div className="container narrow-page">
        <p className="eyebrow">Gift Shop &middot; Closed</p>
        <h1 className="page-title">No certificate yet</h1>
        <p className="lead">Certificates of Survival are only issued to visitors who have actually survived. You still owe us:</p>
        <ul className="missing-list">
          {missing.map((e) => (
            <li key={e.id}>
              <Link to={`/exhibit/${e.slug}`}>
                Exhibit {ROMAN[EXHIBITS.indexOf(e)]}: {e.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const elapsed = (state.endTime || Date.now()) - (state.startTime || Date.now());
  const score = frustrationScore(state, elapsed);
  const rank = scoreRank(score);
  const issued = new Date(state.endTime || Date.now()).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const stats = [
    { label: 'Time taken', value: formatTime(elapsed) },
    { label: 'Rage clicks', value: state.rageClicks },
    { label: 'Button dodges', value: state.dodges },
    { label: 'Failed attempts', value: state.failures },
    { label: 'Times gave up', value: state.giveUps },
  ];

  const onCopy = async () => {
    const lines = [
      'I survived The Museum of Terrible UI.',
      `Frustration Score: ${score} (${rank})`,
      `Time: ${formatTime(elapsed)} | Rage clicks: ${state.rageClicks} | Dodges: ${state.dodges} | Gave up: ${state.giveUps} time${state.giveUps === 1 ? '' : 's'}`,
      ...EXHIBITS.map((e) => `${e.field}: ${formatAnswer(e.id, state.answers[e.id])}`),
      typeof window !== 'undefined' ? window.location.origin + import.meta.env.BASE_URL : '',
    ];
    const ok = await copyText(lines.filter(Boolean).join('\n'));
    setCopied(ok ? 'Copied to clipboard' : 'Copy failed. The clipboard is also terrible.');
    setTimeout(() => setCopied(null), 2500);
  };

  const onTryAgain = () => {
    resetTour();
    navigate(`/exhibit/${EXHIBITS[0].slug}`);
  };

  return (
    <div className="container cert-page">
      <article className="certificate" aria-labelledby="cert-title">
        <div className="certificate__inner">
          <p className="certificate__eyebrow">The Museum of Terrible UI</p>
          <h1 id="cert-title" className="certificate__title">
            Certificate of Survival
          </h1>
          <p className="certificate__text">This certifies that</p>
          <p className="certificate__name">{visitorName}</p>
          <p className="certificate__text">
            completed the Visitor Registration Form in its entirety, endured every exhibit, and emerged with the rank of
          </p>
          <p className="certificate__rank">{rank}</p>

          <div className="certificate__score">
            <span className="certificate__score-num">{score}</span>
            <span className="certificate__score-label">Frustration Score</span>
          </div>

          <dl className="certificate__stats">
            {stats.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>

          <h2 className="certificate__subtitle">Visitor Registration Form</h2>
          <dl className="certificate__answers">
            {EXHIBITS.map((e) => (
              <div key={e.id}>
                <dt>{e.field}</dt>
                <dd>{formatAnswer(e.id, state.answers[e.id])}</dd>
              </div>
            ))}
          </dl>

          <div className="certificate__footer">
            <div className="certificate__seal" aria-hidden="true">
              <CheckIcon width={30} height={30} />
            </div>
            <div className="certificate__sign">
              <span className="certificate__signature">The Head Curator</span>
              <span>Issued {issued}</span>
            </div>
          </div>
        </div>
      </article>

      <div className="cert-actions">
        <button type="button" className="btn btn-gold" onClick={onCopy}>
          <CopyIcon /> Copy result
        </button>
        <button type="button" className="btn btn-ghost" onClick={onTryAgain}>
          <RefreshIcon /> Try again
        </button>
        <Link to="/hall-of-fame" state={{ highlight: hallId }} className="btn btn-ghost">
          <TrophyIcon /> Hall of Fame
        </Link>
      </div>
      <p className="cert-copied" role="status" aria-live="polite">
        {copied}
      </p>
    </div>
  );
}
