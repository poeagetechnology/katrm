import { Link } from 'react-router-dom';

export default function About() {
  return (
    <>
      <section className="division-hero section-wrap">
        <div className="division-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> OUR STORY · SINCE 2018</p>
          <h1>One group.<br /><span>Many journeys.</span></h1>
          <p className="division-description">
            KATRM Groups brings Construction, Sports Club &amp; Cycling, and Photography together.
            Founded by Anbu in 2018, the group has completed more than 140 projects.
          </p>
          <Link className="button button-dark" to="/contact">Talk to KATRM <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="division-visual">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85"
            alt="Contemporary home surrounded by greenery"
          />
          <span>ESTABLISHED 2018 · KATRM GROUPS</span>
        </div>
      </section>

      <section className="milestones-section" aria-label="KATRM Groups milestones">
        <div className="milestones-grid section-wrap">
          <div className="milestone"><span className="milestone-value">2018</span><span className="milestone-label">Founded by Anbu</span></div>
          <div className="milestone"><span className="milestone-value">140+</span><span className="milestone-label">Projects completed</span></div>
          <div className="milestone"><span className="milestone-value">16,000 <small>km</small></span><span className="milestone-label">Anbu&apos;s cycling journey</span></div>
          <div className="milestone"><span className="milestone-value">3</span><span className="milestone-label">Businesses, one group</span></div>
        </div>
      </section>

      <section className="founder-section">
        <div className="founder-image">
          <img
            src="https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1200&q=85"
            alt="Cyclist riding on an open road"
            loading="lazy"
          />
          <span className="founder-image-label">2018—2026 · 16,000 KM</span>
        </div>
        <div className="founder-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> Founder, KATRM Groups</p>
          <h2>Anbu.<br /><span>Always moving.</span></h2>
          <p>
            Anbu founded KATRM Groups in 2018. From 2018 to 2026, his passion for cycling has
            carried him across the world for a total of 16,000 km.
          </p>
          <Link className="text-link" to="/sports-club-cycling">Explore Sports Club &amp; Cycling <span aria-hidden="true">↗</span></Link>
          <span className="founder-signature">ANBU · FOUNDER</span>
        </div>
      </section>

      <section className="division-details">
        <div className="section-wrap">
          <div className="section-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow-dot" /> Three sides of KATRM</p>
              <h2>Find the right<br /><span>place to begin.</span></h2>
            </div>
          </div>
          <div className="about-links">
            <Link to="/construction">Explore Construction <span aria-hidden="true">↗</span></Link>
            <Link to="/sports-club-cycling">Explore Sports Club &amp; Cycling <span aria-hidden="true">↗</span></Link>
            <Link to="/photography">Explore Photography <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>
    </>
  );
}
