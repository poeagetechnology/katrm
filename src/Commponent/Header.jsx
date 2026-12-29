import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Brand from './Brand';
import HomeLink from './HomeLink';
import { businessForHost } from '../subdomains';
import SocialLinks from './SocialLinks';
import SoundToggle from './SoundToggle';
import { transitionClick } from './PageTransition';
import { site } from '../siteConfig';

const businesses = [
  { label: 'Construction', to: '/construction', kind: 'survey' },
  { label: 'Sports Club & Cycling', to: '/sports-club-cycling', kind: 'road' },
  { label: 'Photography', to: '/photography', kind: 'viewfinder' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const drop = useRef(null);
  const location = useLocation();
  // On a business subdomain "/" shows that business, so mark it as current.
  const pathname = (location.pathname === '/' && businessForHost()) || location.pathname;

  useEffect(() => {
    setMenuOpen(false);
    setDropOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      setDropOpen(false);
    };
    const onPointer = (event) => !drop.current?.contains(event.target) && setDropOpen(false);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('menu-locked', menuOpen);
    return () => document.documentElement.classList.remove('menu-locked');
  }, [menuOpen]);

  const current = (to) => (pathname === to ? { 'aria-current': 'page' } : {});
  const close = () => {
    setMenuOpen(false);
    setDropOpen(false);
  };
  const inBusiness = businesses.some((item) => item.to === pathname);
  const open = (item) => (item.to === pathname ? close : transitionClick(item.to, item.kind, close));

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' has-menu' : ''}`}>
      <div className="header-inner">
        <Brand onClick={close} />

        <nav className="header-nav" aria-label="Main navigation">
          <HomeLink {...current('/')}>Home</HomeLink>
          <Link to="/about" {...current('/about')}>Our story</Link>
          <div className={`drop${dropOpen ? ' is-open' : ''}`} ref={drop}>
            <button type="button" aria-expanded={dropOpen} aria-controls="business-menu" className={inBusiness ? 'is-current' : ''} onClick={() => setDropOpen(!dropOpen)}>
              Businesses <span aria-hidden="true">▾</span>
            </button>
            <div className="drop-panel" id="business-menu">
              {businesses.map((item, i) => (
                <Link key={item.to} to={item.to} onClick={open(item)} {...current(item.to)}>
                  <span>0{i + 1}</span>{item.label}
                </Link>
              ))}
            </div>
          </div>
        </nav>

        <div className="header-actions">
          <SoundToggle />
          <Link className="header-contact" to="/contact" {...current('/contact')}>Contact us</Link>
          <button
            className={`menu-toggle${menuOpen ? ' is-open' : ''}`}
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="full-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className={`full-menu${menuOpen ? ' is-open' : ''}`} id="full-menu">
        <nav aria-label="Menu">
          <HomeLink onClick={close} {...current('/')}>Home</HomeLink>
          {businesses.map((item, i) => (
            <Link key={item.to} to={item.to} onClick={open(item)} {...current(item.to)}>
              {item.label}<small>0{i + 1}</small>
            </Link>
          ))}
          <Link to="/about" onClick={close} {...current('/about')}>Our story</Link>
          <Link to="/contact" onClick={close} {...current('/contact')}>Contact us</Link>
        </nav>
        <div className="full-menu-foot">
          <a href={`tel:+${site.phoneDigits}`}>{site.phoneDisplay}</a>
          <SocialLinks showLabels />
        </div>
      </div>
    </header>
  );
}
