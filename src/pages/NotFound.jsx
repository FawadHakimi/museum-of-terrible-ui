import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container narrow-page">
      <p className="eyebrow">Error 404</p>
      <h1 className="page-title">This gallery is closed for renovation</h1>
      <p className="lead">Possibly forever. The exhibit you are looking for may have run away, like the I Agree button.</p>
      <Link to="/" className="btn btn-gold">
        Return to the Lobby
      </Link>
    </div>
  );
}
