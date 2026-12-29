import { Link } from 'react-router-dom';
import Brand from './Brand';
import HomeLink from './HomeLink';
import SocialLinks from './SocialLinks';
import { site } from '../siteConfig';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-main">
        <div className="footer-brand">
          <Brand />
          <p>Construction. Sports Club &amp; Cycling. Photography.<br />Three businesses, one group.</p>
        </div>
        <div>
          <span className="footer-label">KATRM Groups</span>
          <HomeLink>Group home</HomeLink>
          <Link to="/construction">Construction</Link>
          <Link to="/sports-club-cycling">Sports Club &amp; Cycling</Link>
          <Link to="/photography">Photography</Link>
          <Link to="/about">Our story</Link>
        </div>
        <div>
          <span className="footer-label">Say hello</span>
          <a href={`tel:+${site.phoneDigits}`}>{site.phoneDisplay}</a>
          <a href={`https://wa.me/${site.phoneDigits}`} target="_blank" rel="noopener noreferrer">WhatsApp <span aria-hidden="true">↗</span></a>
          <span>{site.location}</span>
          <Link to="/contact">Contact KATRM Groups</Link>
        </div>
        <div>
          <span className="footer-label">Follow us</span>
          <SocialLinks className="footer-follow" showLabels />
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>© {new Date().getFullYear()} KATRM Groups. All rights reserved.</span>
        <span>
          Crafted by{' '}
          <a href="https://www.poeagetechnology.com/" target="_blank" rel="noopener noreferrer"><strong>Poeage Groups</strong></a>
        </span>
        <span className="footer-credit">
          Sounds:{' '}
          <a href="https://commons.wikimedia.org/wiki/File:Rustling_leaves_(Gravity_Sound).wav" target="_blank" rel="noopener noreferrer">Gravity Sound</a>
          {' '}(<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>),{' '}
          <a href="https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg" target="_blank" rel="noopener noreferrer">Luftrum</a>
          {' '}(<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>),{' '}
          <a href="https://commons.wikimedia.org/wiki/File:Roue_libre_Campagnolo.oga" target="_blank" rel="noopener noreferrer">Ludovic Péron</a>
          {' '}(<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>), edited
        </span>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top ↑</button>
      </div>
    </footer>
  );
}
