import { Link } from 'react-router-dom';
import Hero from '../Commponent/Hero';

const businesses = [
  {
    number: '01',
    name: 'Construction',
    description: 'Thoughtful building, renovation, and project management for places made to last.',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85',
    alt: 'Contemporary home surrounded by greenery',
    to: '/construction',
  },
  {
    number: '02',
    name: 'Sports Club & Cycling',
    description: 'Discover KATRM sport and cycling, including founder Anbu’s 16,000 km journey.',
    image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=85',
    alt: 'Cyclists riding together on a road',
    to: '/sports-club-cycling',
  },
  {
    number: '03',
    name: 'Photography',
    description: 'Creative photography to capture the people, places, and moments that matter.',
    image: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=900&q=85',
    alt: 'Camera ready to capture a photograph',
    to: '/photography',
  },
];

export default function GroupHome() {
  return (
    <>
      <Hero />

      <section className="intro-section section-wrap">
        <div className="intro-aside">
          <p className="eyebrow"><span className="eyebrow-dot" /> Meet KATRM Groups</p>
          <span className="section-index">01 — 03</span>
        </div>
        <div className="intro-main">
          <h2>Three different passions.<br /><span>One connected group.</span></h2>
          <div className="intro-bottom">
            <p>
              Founded by Anbu in 2018, KATRM Groups brings together Construction, Sports Club &amp;
              Cycling, and Photography. Explore each business on its own page.
            </p>
          </div>
        </div>
      </section>

      <section className="milestones-section" aria-label="KATRM Groups milestones">
        <div className="milestones-grid section-wrap">
          <div className="milestone">
            <span className="milestone-value">2018</span>
            <span className="milestone-label">Founded by Anbu</span>
          </div>
          <div className="milestone">
            <span className="milestone-value">140+</span>
            <span className="milestone-label">Projects completed</span>
          </div>
          <div className="milestone">
            <span className="milestone-value">16,000 <small>km</small></span>
            <span className="milestone-label">Anbu&apos;s cycling journey</span>
          </div>
          <div className="milestone">
            <span className="milestone-value">3</span>
            <span className="milestone-label">Businesses, one group</span>
          </div>
        </div>
      </section>

      <section className="businesses-section">
        <div className="section-wrap">
          <div className="section-heading businesses-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow-dot" /> Explore KATRM</p>
              <h2>Three businesses.<br /><span>Choose your path.</span></h2>
            </div>
            <p className="section-heading-note">Each KATRM business has its own page and story.</p>
          </div>
          <div className="businesses-grid">
            {businesses.map((business) => (
              <Link
                className="business-card"
                to={business.to}
                key={business.to}
              >
                <img src={business.image} alt={business.alt} loading="lazy" />
                <span className="business-number">{business.number} / 03</span>
                <span className="business-arrow" aria-hidden="true">↗</span>
                <div className="business-copy">
                  <h3>{business.name}</h3>
                  <p>{business.description}</p>
                </div>
              </Link>
            ))}
          </div>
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
          <p className="eyebrow"><span className="eyebrow-dot" /> The person behind the group</p>
          <h2>Meet Anbu.<br /><span>Meet KATRM.</span></h2>
          <p>
            Founder Anbu began KATRM Groups in 2018. From 2018 to 2026, his passion for cycling
            has taken him across the world for a total of 16,000 km.
          </p>
          <Link className="text-link" to="/about">Read the KATRM story <span aria-hidden="true">↗</span></Link>
          <span className="founder-signature">ANBU · FOUNDER, KATRM GROUPS</span>
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-inner">
          <div>
            <p className="eyebrow"><span className="eyebrow-dot" /> Get in touch</p>
            <h2>Start your<br /><span>KATRM story.</span></h2>
          </div>
          <Link className="button button-light" to="/contact">Contact KATRM <span aria-hidden="true">↗</span></Link>
          <span className="cta-decoration" aria-hidden="true">K.</span>
        </div>
      </section>
    </>
  );
}
