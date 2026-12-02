import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ExhibitFrame from '../../components/ExhibitFrame';
import { useMuseum } from '../../context/MuseumContext';
import { CheckIcon, XIcon } from '../../components/Icons';
import { buildTerms } from './termsText';
import './RunawayAgree.css';

const TAUNTS = [
  'Too slow.', 'Nice try.', 'Not today.', 'Almost!', 'I read the terms. No.', 'Catch me if you can.',
  'Missed me!', 'Is that your best?', 'Cardio is important.', 'Legal told me to run.', 'Over here!',
  'Whoosh.', 'You blinked.', 'So close. Not really.',
];
const DODGE_RADIUS = 90; // px from the button's centre that triggers a dodge (mouse)
const MOUSE_GIVE_UP = 15; // dodges before the button gets tired on desktop
const TOUCH_GIVE_UP = 5; // teleports before it gives up on touch screens

export default function RunawayAgree({ exhibit }) {
  const { state, setAnswer, addFrustration } = useMuseum();
  const accepted = state.answers.terms === true;
  const btnRef = useRef(null);
  const lastPointer = useRef('mouse');
  const suppressClick = useRef(false);
  const lastDodgeAt = useRef(0);
  const [pos, setPos] = useState(null); // fixed screen position once it starts running
  const [dodges, setDodges] = useState(0);
  const [touchTries, setTouchTries] = useState(0);
  const [tired, setTired] = useState(false);
  const [taunts, setTaunts] = useState([]);
  const [showTerms, setShowTerms] = useState(false);
  const [refusal, setRefusal] = useState(null);

  // Jump to a random spot that is inside the screen and far from the pointer.
  const dodge = useCallback(
    (fromX, fromY) => {
      const btn = btnRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const margin = 12;
      const top = 80; // below the sticky header
      const bottom = vh - (vw <= 600 ? 90 : 110); // above the frustration meter
      let x;
      let y;
      let tries = 0;
      do {
        x = margin + Math.random() * Math.max(1, vw - r.width - margin * 2);
        y = top + Math.random() * Math.max(1, bottom - top - r.height);
        tries++;
      } while (tries < 30 && Math.hypot(x + r.width / 2 - fromX, y + r.height / 2 - fromY) < Math.min(240, vw * 0.45));

      const text = TAUNTS[Math.floor(Math.random() * TAUNTS.length)];
      const id = Math.random();
      setTaunts((t) => [...t.slice(-4), { id, text, x: r.left + r.width / 2, y: r.top }]);
      setTimeout(() => setTaunts((t) => t.filter((m) => m.id !== id)), 1500);
      setPos({ x, y });
      addFrustration(2, 'dodges');
    },
    [addFrustration],
  );

  // Desktop: on every mouse move, check how close the cursor is to the button.
  useEffect(() => {
    if (accepted || tired) return undefined;
    const onMove = (e) => {
      if (lastPointer.current === 'touch') return; // phones fire fake mouse events on tap
      const btn = btnRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      const now = performance.now();
      if (dist < DODGE_RADIUS && now - lastDodgeAt.current > 120) {
        lastDodgeAt.current = now;
        dodge(e.clientX, e.clientY);
        setDodges((d) => {
          if (d + 1 >= MOUSE_GIVE_UP) setTired(true);
          return d + 1;
        });
      }
    };
    const onPointer = (e) => {
      lastPointer.current = e.pointerType;
    };
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('pointermove', onPointer, true);
    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('pointermove', onPointer, true);
      window.removeEventListener('mousemove', onMove);
    };
  }, [accepted, tired, dodge]);

  // Keep the runaway button on screen if the window is resized.
  useEffect(() => {
    if (!pos) return undefined;
    const onResize = () =>
      setPos((p) =>
        p && {
          x: Math.max(12, Math.min(p.x, document.documentElement.clientWidth - 150)),
          y: Math.max(80, Math.min(p.y, window.innerHeight - 160)),
        },
      );
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [pos]);

  // Touch: the button teleports when touched, until it gives up.
  const onAgreePointerDown = (e) => {
    lastPointer.current = e.pointerType;
    if (e.pointerType === 'mouse' || tired || accepted) return;
    if (touchTries < TOUCH_GIVE_UP) {
      e.preventDefault();
      suppressClick.current = true;
      dodge(e.clientX, e.clientY);
      const n = touchTries + 1;
      setTouchTries(n);
      if (n >= TOUCH_GIVE_UP) setTired(true);
    }
  };

  const onAgreeClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setAnswer('terms', true);
    setPos(null);
  };

  const openTerms = () => {
    setShowTerms(true);
    setRefusal(null);
    addFrustration(3, 'failures');
  };

  const agreeButton = (
    <button
      ref={btnRef}
      type="button"
      className={`btn btn-gold agree-btn ${pos ? 'is-running' : ''} ${tired ? 'is-tired' : ''}`}
      style={pos ? { left: pos.x, top: pos.y } : undefined}
      onPointerDown={onAgreePointerDown}
      onClick={onAgreeClick}
    >
      I agree
    </button>
  );

  return (
    <ExhibitFrame exhibit={exhibit} valid={accepted} hint="Hint: the button is shy, not invincible.">
      <div className="terms-card">
        <p className="exhibit-question">Do you accept the Terms and Conditions?</p>
        <p className="exhibit-sub">
          By pressing &ldquo;I agree&rdquo; you confirm you have read all 64 sections, which you have not.
        </p>

        {accepted ? (
          <p className="success-banner">
            <CheckIcon /> Terms accepted. The button respects you now. A little.
          </p>
        ) : (
          <div className="terms-actions">
            <button type="button" className="btn btn-ghost" onClick={openTerms}>
              No
            </button>
            {/* Once running, the real button lives in a portal with position: fixed,
                so it can roam the whole screen. A placeholder keeps the layout steady. */}
            {pos ? <span className="agree-placeholder" aria-hidden="true" /> : agreeButton}
          </div>
        )}

        {!accepted && tired && <p className="terms-tired">Fine. You win.</p>}
        {!accepted && !tired && (dodges > 0 || touchTries > 0) && (
          <p className="terms-counter">
            Dodges so far: {dodges + touchTries}
          </p>
        )}
        {refusal && <p className="terms-refusal">{refusal}</p>}
      </div>

      {pos && !accepted && createPortal(agreeButton, document.body)}
      {createPortal(
        taunts.map((t) => (
          <span key={t.id} className="taunt" style={{ left: t.x, top: t.y }} aria-hidden="true">
            {t.text}
          </span>
        )),
        document.body,
      )}

      {showTerms && (
        <TermsModal
          onClose={(msg) => {
            setShowTerms(false);
            setRefusal(msg);
          }}
        />
      )}
    </ExhibitFrame>
  );
}

function TermsModal({ onClose }) {
  const sections = useMemo(() => buildTerms(64), []);
  const [atBottom, setAtBottom] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose('Escaping is noted. Your refusal has been ignored.');
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const onScroll = (e) => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setAtBottom(true);
  };

  return createPortal(
    <div className="modal-backdrop" onClick={() => onClose('Clicking outside does not count as reading.')}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <h2 id="terms-title">Terms and Conditions (abridged)</h2>
          <button
            ref={closeRef}
            type="button"
            className="modal__close"
            aria-label="Close terms"
            onClick={() => onClose('Closing the terms does not reject them. Nice try.')}
          >
            <XIcon />
          </button>
        </div>
        <div className="modal__body" onScroll={onScroll} tabIndex={0}>
          <p className="modal__intro">
            Please read the following carefully. Then read it again. Then call a friend and read it to them.
          </p>
          {sections.map((s) => (
            <p key={s.id}>
              <strong>&sect;{s.id}.</strong> {s.text}
            </p>
          ))}
          <p className="modal__end">
            End of Terms. Congratulations, you are the first person in history to read this far.
          </p>
        </div>
        <div className="modal__foot">
          <button
            type="button"
            className="btn btn-gold"
            disabled={!atBottom}
            onClick={() => onClose('Thank you for reading everything. Your refusal has been noted and ignored.')}
          >
            {atBottom ? 'I have read every word' : 'Scroll to the very bottom first'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
