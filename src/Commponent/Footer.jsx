import { Link } from 'react-router-dom';
import SocialLinks from './SocialLinks';
import { site } from '../siteConfig';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link className="brand footer-logo" to="/" aria-label="KATRM home">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 34 34" fill="none">
                <path d="M3 29V5h6v10L19 5h8L15 17l13 12h-9L9 18v11H3Z" fill="currentColor" />
                <path d="M26 5h5v24h-5z" fill="currentColor" />
              </svg>
            </span>
            <span className="brand-word">KATRM<span className="brand-period">.</span>GROUPS</span>
          </Link>
          <p>Construction. Sports Club &amp; Cycling. Photography.<br />Three businesses, one group.</p>
        </div>
        <div className="footer-links">
          <div>
            <span className="footer-label">KATRM GROUPS</span>
            <Link to="/">Group home</Link>
            <Link to="/construction">Construction</Link>
            <Link to="/sports-club-cycling">Sports Club &amp; Cycling</Link>
            <Link to="/photography">Photography</Link>
            <Link to="/about">Our story</Link>
          </div>
          <div>
            <span className="footer-label">SAY HELLO</span>
            <a href={`tel:+${site.phoneDigits}`}>{site.phoneDisplay}</a>
            <a href={`https://wa.me/${site.phoneDigits}`} target="_blank" rel="noopener noreferrer">WhatsApp <span aria-hidden="true">↗</span></a>
            <span className="footer-address">{site.location}</span>
            <Link to="/contact">Contact KATRM Groups <span aria-hidden="true">↗</span></Link>
          </div>
          <div>
            <span className="footer-label">FOLLOW US</span>
            <SocialLinks className="footer-follow" showLabels />
          </div>
        </div>
        <Link className="back-top" to="/" aria-label="Back to top">↑</Link>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} KATRM Groups. All rights reserved.</span>
        <span className="footer-credit">Crafted by <strong>Poeage Groups</strong></span>
        <a href="#top" onClick={(event) => {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}>Back to top ↑</a>
      </div>
    </footer>
  );
}
