import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getHall } from '../utils/hall';
import { formatTime } from '../utils/score';
import { TrophyIcon } from '../components/Icons';

export default function HallOfFame() {
  const list = useMemo(() => getHall(), []);
  const highlight = useLocation().state?.highlight;

  return (
    <div className="container narrow-page">
      <p className="eyebrow">East Wing</p>
      <h1 className="page-title">Hall of Fame</h1>
      <p className="lead">The ten fastest survivors to pass through these halls (on this device).</p>

      {list.length === 0 ? (
        <div className="empty-state">
          <TrophyIcon width={40} height={40} />
          <p>The walls are bare. Be the first to finish the tour and have your name immortalised here.</p>
          <Link to="/" className="btn btn-gold">
            Go to the Lobby
          </Link>
        </div>
      ) : (
        <ol className="hall">
          {list.map((e, i) => (
            <li key={e.id} className={`hall__row ${e.id === highlight ? 'is-you' : ''} ${i < 3 ? `is-top is-top-${i + 1}` : ''}`}>
              <span className="hall__rank">{i + 1}</span>
              <span className="hall__name">
                {e.name}
                {e.id === highlight && <span className="hall__you">You</span>}
              </span>
              <span className="hall__stat">
                <span className="hall__stat-label">Time</span>
                {formatTime(e.timeMs)}
              </span>
              <span className="hall__stat">
                <span className="hall__stat-label">Score</span>
                {e.score}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
