import { useMuseum } from '../context/MuseumContext';
import { frustrationLabel } from '../utils/score';

/** Fixed bar on every page. Fills to 100 (the raw number can keep climbing). */
export default function FrustrationMeter() {
  const { state } = useMuseum();
  const value = state.frustration;
  const pct = Math.min(100, value);
  const label = frustrationLabel(value);
  const tone = value < 25 ? 'calm' : value < 50 ? 'annoyed' : value < 75 ? 'heavy' : 'fist';

  return (
    <div className={`meter meter--${tone}`} role="status" aria-live="polite">
      <div className="meter__top">
        <span className="meter__title">Frustration</span>
        <span className="meter__label" key={label}>
          {label}
        </span>
      </div>
      <div
        className="meter__track"
        role="meter"
        aria-label="Frustration level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="meter__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
