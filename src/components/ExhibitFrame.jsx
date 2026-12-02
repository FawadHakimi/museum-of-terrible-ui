import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMuseum } from '../context/MuseumContext';
import { EXHIBITS, ROMAN } from '../data/exhibits';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, FlagIcon, LockIcon } from './Icons';

const GIVE_UP_LINES = [
  'Giving up is not a supported feature.',
  'Your request has been filed under "Later". Then shredded.',
  'The museum appreciates your feedback and will now ignore it.',
  'Have you tried simply being better at this?',
  'A curator is on the way. They are walking very slowly.',
  'Quitting has been disabled for your convenience.',
  'Interesting choice. Wrong, but interesting.',
  'Error 418: The museum is a teapot and refuses to help.',
  'We have added +10 frustration as a thank-you gift.',
  'Our records show you are doing great. Our records are fake.',
];

/** Shared page shell for every exhibit: plaque, stage, "I give up" and Next button. */
export default function ExhibitFrame({ exhibit, valid, children, hint }) {
  const { state, addFrustration, completeExhibit, startTour } = useMuseum();
  const navigate = useNavigate();
  const [giveUpMsg, setGiveUpMsg] = useState(null);
  const lastLine = useRef(-1);
  const timer = useRef(null);

  const index = EXHIBITS.findIndex((e) => e.id === exhibit.id);
  const next = EXHIBITS[index + 1];
  const prev = EXHIBITS[index - 1];

  // The tour clock starts the first time any exhibit is opened.
  useEffect(() => {
    startTour();
  }, [startTour]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const giveUp = () => {
    let i;
    do i = Math.floor(Math.random() * GIVE_UP_LINES.length);
    while (i === lastLine.current);
    lastLine.current = i;
    setGiveUpMsg({ text: GIVE_UP_LINES[i], id: Date.now() });
    addFrustration(10, 'giveUps');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setGiveUpMsg(null), 3500);
  };

  const goNext = () => {
    if (!valid) return;
    completeExhibit(exhibit.id);
    navigate(next ? `/exhibit/${next.slug}` : '/certificate');
  };

  const done = !!state.completed[exhibit.id];

  return (
    <div className="container exhibit-page">
      <div className="exhibit-crumbs">
        {prev ? (
          <Link to={`/exhibit/${prev.slug}`} className="crumb-link">
            <ArrowLeftIcon width={16} height={16} /> Exhibit {ROMAN[index - 1]}
          </Link>
        ) : (
          <Link to="/" className="crumb-link">
            <ArrowLeftIcon width={16} height={16} /> Lobby
          </Link>
        )}
        <span className="crumb-count">
          Exhibit {index + 1} of {EXHIBITS.length}
        </span>
      </div>

      <div className="exhibit-layout">
        <aside className="plaque" aria-label="Exhibit plaque">
          <div className="plaque__number">Exhibit {ROMAN[index]}</div>
          <h1 className="plaque__title">{exhibit.title}</h1>
          <dl className="plaque__meta">
            <div>
              <dt>Artist</dt>
              <dd>{exhibit.artist}</dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>{exhibit.year}</dd>
            </div>
            <div>
              <dt>Medium</dt>
              <dd>{exhibit.medium}</dd>
            </div>
          </dl>
          <p className="plaque__note">
            <span className="plaque__note-label">Curator&rsquo;s note.</span> {exhibit.note}
          </p>
          {done && (
            <p className="plaque__done">
              <CheckIcon width={16} height={16} /> You have survived this exhibit.
            </p>
          )}
        </aside>

        <section className="stage" aria-label={`${exhibit.title}, interactive exhibit`}>
          <div className="stage__spotlight" aria-hidden="true" />
          <button type="button" className="give-up" onClick={giveUp}>
            <FlagIcon width={16} height={16} /> I give up
          </button>
          {giveUpMsg && (
            <div className="give-up__bubble" key={giveUpMsg.id} role="alert">
              {giveUpMsg.text} <strong>+10 frustration</strong>
            </div>
          )}
          <div className="stage__content">{children}</div>
        </section>
      </div>

      <div className="exhibit-footer">
        {hint && <p className="exhibit-footer__hint">{hint}</p>}
        <button
          type="button"
          className={`btn btn-gold btn-next ${valid ? 'is-ready' : ''}`}
          onClick={goNext}
          disabled={!valid}
        >
          {valid ? (
            <>
              {next ? 'Next Exhibit' : 'Collect your Certificate'} <ArrowRightIcon />
            </>
          ) : (
            <>
              <LockIcon /> Locked until the exhibit is complete
            </>
          )}
        </button>
      </div>
    </div>
  );
}
