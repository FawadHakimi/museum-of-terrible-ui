import { useEffect, useRef, useState } from 'react';
import ExhibitFrame from '../../components/ExhibitFrame';
import { useMuseum } from '../../context/MuseumContext';
import { CheckIcon, EyeIcon, EyeOffIcon, XIcon } from '../../components/Icons';
import { RULES } from './rules';
import './PasswordHell.css';

export default function PasswordHell({ exhibit }) {
  const { state, setAnswer, addFrustration } = useMuseum();
  const [pw, setPw] = useState(state.answers.password || '');
  const [show, setShow] = useState(true);
  const prevPassed = useRef(new Set());

  const results = RULES.map((r) => ({ ...r, ok: r.test(pw) }));
  // Reveal rules one at a time: show every rule up to and including the first failing one.
  const firstFail = results.findIndex((r) => !r.ok);
  const [revealed, setRevealed] = useState(1);
  const target = firstFail === -1 ? RULES.length : firstFail + 1;
  // Once a rule has been revealed it stays visible (so breaking an old rule shows it in red).
  useEffect(() => {
    if (target > revealed) setRevealed(target);
  }, [target, revealed]);

  const allOk = firstFail === -1 && pw.length > 0;

  // Breaking a rule that used to pass counts as a failed attempt.
  useEffect(() => {
    const nowPassed = new Set(results.filter((r) => r.ok).map((r) => r.id));
    let broke = false;
    prevPassed.current.forEach((id) => {
      if (!nowPassed.has(id)) broke = true;
    });
    prevPassed.current = nowPassed;
    if (broke) addFrustration(1, 'failures');
  }, [pw, addFrustration]);

  // Only save a password that satisfies everything.
  useEffect(() => {
    if (allOk) setAnswer('password', pw);
  }, [allOk, pw, setAnswer]);

  const visible = results.slice(0, Math.max(revealed, target));
  const passedCount = results.filter((r) => r.ok).length;

  return (
    <ExhibitFrame exhibit={exhibit} valid={allOk} hint="Rules appear as you satisfy the previous ones. There are only seven. Probably.">
      <p className="exhibit-question">Choose a password</p>
      <p className="exhibit-sub">For your security, your password must follow a few simple rules.</p>

      <div className="pw">
        <label htmlFor="pw-input" className="pw__label">
          Password
        </label>
        <div className="pw__field">
          <input
            id="pw-input"
            type={show ? 'text' : 'password'}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Type a password"
          />
          <button
            type="button"
            className="pw__toggle"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        <div className="pw__meta">
          <span>{pw.length} characters</span>
          <span>
            {passedCount} / {visible.length} visible rules passed
          </span>
        </div>

        <ol className="pw__rules" aria-live="polite">
          {visible.map((r, i) => (
            <li key={r.id} className={`pw__rule ${r.ok ? 'is-ok' : 'is-bad'}`}>
              <span className="pw__icon">{r.ok ? <CheckIcon width={16} height={16} /> : <XIcon width={16} height={16} />}</span>
              <span>
                <strong>Rule {i + 1}.</strong> {r.text(pw)}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {allOk && <p className="success-banner">A truly secure password. Write it on a sticky note immediately.</p>}
    </ExhibitFrame>
  );
}
