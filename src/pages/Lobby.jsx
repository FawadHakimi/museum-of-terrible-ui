import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMuseum } from '../context/MuseumContext';
import { EXHIBITS, ROMAN } from '../data/exhibits';
import { ArrowRightIcon, CheckIcon, RefreshIcon, TrophyIcon } from '../components/Icons';

export default function Lobby() {
  const { state, allDone, nextUnfinished, resetTour } = useMuseum();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimer = useRef(null);
  const doneCount = EXHIBITS.filter((e) => state.completed[e.id]).length;
  const started = doneCount > 0 || state.startTime;

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const begin = () => {
    navigate(allDone ? '/certificate' : `/exhibit/${(nextUnfinished || EXHIBITS[0]).slug}`);
  };

  // Two-step reset so a stray tap doesn't wipe progress.
  const onReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      resetTimer.current = setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    clearTimeout(resetTimer.current);
    setConfirmReset(false);
    resetTour();
  };

  return (
    <div className="lobby">
      <section className="hero">
        <div className="hero__spot" aria-hidden="true" />
        <div className="container hero__inner">
          <p className="eyebrow">Est. 2026 &middot; Permanent Collection</p>
          <h1 className="hero__title">
            The Museum of <em>Terrible&nbsp;UI</em>
          </h1>
          <p className="hero__intro">
            Est. 2026. Curating the worst interfaces known to humanity. Please complete the Visitor Registration
            Form as you tour our galleries. Every exhibit is fully functional. That is the problem.
          </p>
          <div className="hero__actions">
            <button type="button" className="btn btn-gold btn-lg" onClick={begin}>
              {allDone ? 'View your Certificate' : started ? 'Continue Tour' : 'Begin Tour'} <ArrowRightIcon />
            </button>
            <Link to="/hall-of-fame" className="btn btn-ghost btn-lg">
              <TrophyIcon /> Hall of Fame
            </Link>
          </div>
          <p className="hero__progress">
            {doneCount} of {EXHIBITS.length} exhibits survived
          </p>
        </div>
      </section>

      <section className="container gallery" aria-labelledby="gallery-title">
        <div className="gallery__head">
          <h2 id="gallery-title" className="section-title">
            The Collection
          </h2>
          {started && (
            <button type="button" className={`btn btn-small btn-ghost ${confirmReset ? 'is-danger' : ''}`} onClick={onReset}>
              <RefreshIcon width={16} height={16} /> {confirmReset ? 'Tap again to reset' : 'Reset tour'}
            </button>
          )}
        </div>
        <ul className="gallery__grid">
          {EXHIBITS.map((ex, i) => {
            const done = !!state.completed[ex.id];
            return (
              <li key={ex.id}>
                <Link to={`/exhibit/${ex.slug}`} className={`card ${done ? 'card--done' : ''}`}>
                  <span className="card__number">Exhibit {ROMAN[i]}</span>
                  <span className="card__title">{ex.title}</span>
                  <span className="card__artist">
                    {ex.artist}, {ex.year}
                  </span>
                  <span className={`card__status ${done ? 'is-done' : ''}`}>
                    {done ? (
                      <>
                        <CheckIcon width={16} height={16} /> Survived
                      </>
                    ) : (
                      'Awaiting your suffering'
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
