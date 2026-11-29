import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import SocialLinks from './SocialLinks';
import { site } from '../siteConfig';

const links = [
  { label: 'Construction', to: '/construction' },
  { label: 'Sports Club & Cycling', to: '/sports-club-cycling' },
  { label: 'Photography', to: '/photography' },
  { label: 'Our story', to: '/about' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKeyDown = (event) => event.key === 'Escape' && setMenuOpen(false);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="topbar">
        <div className="topbar-inner">
          <div className="topbar-contact">
            <a href={`tel:+${site.phoneDigits}`}><span aria-hidden="true">☎</span> {site.phoneDisplay}</a>
            <span className="topbar-location">{site.location}</span>
          </div>
          <SocialLinks className="topbar-social" />
        </div>
      </div>

      <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="header-inner">
          <Link className="brand" to="/" aria-label="KATRM home" onClick={closeMenu}>
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 34 34" fill="none">
                <path d="M3 29V5h6v10L19 5h8L15 17l13 12h-9L9 18v11H3Z" fill="currentColor" />
                <path d="M26 5h5v24h-5z" fill="currentColor" />
              </svg>
            </span>
            <span className="brand-word">KATRM<span className="brand-period">.</span>GROUPS</span>
          </Link>

          <button
            className={`menu-toggle${menuOpen ? ' is-open' : ''}`}
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="main-nav"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span />
            <span />
          </button>

          <nav id="main-nav" className={`main-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            {links.map((link) => {
              const isCurrent = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={isCurrent ? 'is-current' : undefined}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={closeMenu}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              className={`nav-contact${location.pathname === '/contact' ? ' is-current' : ''}`}
              to="/contact"
              onClick={closeMenu}
            >
              Let&apos;s talk <span aria-hidden="true">↗</span>
            </Link>
            <div className="nav-extras">
              <a href={`tel:+${site.phoneDigits}`}>{site.phoneDisplay}</a>
              <SocialLinks className="nav-social" />
            </div>
          </nav>
        </div>
      </header>
    </>
  );
}
