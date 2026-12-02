import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import FrustrationMeter from './FrustrationMeter';
import { ColumnsIcon } from './Icons';

export default function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label="The Museum of Terrible UI, lobby">
            <ColumnsIcon width={26} height={26} />
            <span className="brand__text">
              <span className="brand__small">The Museum of</span>
              <span className="brand__big">Terrible UI</span>
            </span>
          </Link>
          <nav className="site-nav" aria-label="Main">
            <NavLink to="/" end>
              Lobby
            </NavLink>
            <NavLink to="/hall-of-fame">Hall of Fame</NavLink>
          </nav>
        </div>
      </header>

      {/* key on pathname re-mounts the wrapper so each page plays its entrance animation */}
      <main id="main" className="page" key={pathname}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          The Museum of Terrible UI &middot; Est. 2026 &middot; No interfaces were harmed. Visitors, however&hellip;
        </div>
      </footer>
      <FrustrationMeter />
    </div>
  );
}
