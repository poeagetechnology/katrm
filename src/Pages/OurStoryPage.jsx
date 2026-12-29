import { Link } from 'react-router-dom';
import anbuRiding from '../Asset/journey/anbu-riding.jpg';
import anbuValley from '../Asset/journey/anbu-valley.jpg';
import bikeSnow from '../Asset/journey/bike-snow.jpg';
import tawangStart from '../Asset/journey/tawang-start.jpg';
import { facts, figures } from '../siteConfig';

const constructionImage = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85';

const timeline = [
  {
    when: 'The start',
    title: 'KATRM Groups begins',
    text: 'Anbu founds KATRM Groups, bringing together the work and the journeys he cares about.',
  },
  {
    when: '1 January 2023',
    title: 'A ride begins in Jorhat',
    text: 'Anbu sets out from Jorhat, Assam, and carries on alone from Guwahati through Meghalaya, Tripura, Mizoram, Manipur, Nagaland and Arunachal Pradesh. The full 2023 ride covers 11,123 km in 162 days.',
    stat: '7,014 km · 138 days · 7 states',
  },
  {
    when: '2023',
    title: 'Tawang to Kanyakumari',
    text: 'A ride from Arunachal Pradesh to Tamil Nadu, carrying one message for young people: say no to drugs.',
    stat: '3,672 km · 22 days 5 h 50 min · 8 states',
  },
  {
    when: '2023',
    title: 'Twenty-four hours to Salem',
    text: 'To test his endurance, Anbu rides from Kanyakumari to Salem, covering 437.12 km in 24 hours.',
    stat: '437.12 km · 24 hours',
  },
  {
    when: 'Today',
    title: 'One group, three businesses',
    text: 'Construction, Sports Club & Cycling and Photography now stand together as KATRM Groups.',
  },
];

const businesses = [
  {
    number: '01',
    name: 'Construction',
    line: 'Built around what matters.',
    image: { src: constructionImage, alt: 'Contemporary home with warm timber details and a quiet garden' },
    points: [
      'Residential and commercial buildings, renovations and extensions',
      'Four package options, with detailed quotations on request',
      'Labour supply and tender enquiries',
      'An indicative range of ₹1,900–₹2,600 per sq. ft.',
    ],
    to: '/construction',
  },
  {
    number: '02',
    name: 'Sports Club & Cycling',
    line: 'Move with purpose.',
    image: { src: anbuRiding, alt: 'Anbu leaning into a bend on his mountain bike' },
    points: [
      'The Sports Club side of KATRM Groups',
      'Cycling at the heart of the division',
      'Anbu’s cycling journeys, including the 2023 ride from Tawang to Kanyakumari',
    ],
    to: '/sports-club-cycling',
  },
  {
    number: '03',
    name: 'Photography',
    line: 'Keep what matters.',
    image: { src: bikeSnow, alt: 'Anbu’s bicycle lying on snow-covered ground' },
    points: [
      'Personal vlogs from the road',
      'Travel photographs from across India',
      'Picks from our own businesses',
    ],
    to: '/photography',
  },
];

export default function OurStoryPage() {
  return (
    <>
      <section className="story-hero section-wrap" aria-labelledby="story-title">
        <div className="story-hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> OUR STORY</p>
          <h1 id="story-title">One group.<br /><span>Many journeys.</span></h1>
          <p className="story-lead">
            KATRM Groups brings Construction, Sports Club &amp; Cycling, and Photography together.
            It was founded by Anbu, who rode from Tawang to Kanyakumari in 2023.
          </p>
          <div className="story-actions">
            <Link className="button button-dark" to="/contact">Talk to KATRM <span aria-hidden="true">↗</span></Link>
            <a className="text-link" href="#story-journey">Follow the journey <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <figure className="story-hero-visual">
          <img src={tawangStart} alt="Founder Anbu with his bicycle at the Welcome to Tawang gate" />
          <figcaption>TAWANG, ARUNACHAL PRADESH · KATRM GROUPS</figcaption>
        </figure>
      </section>

      <section className="milestones-section" aria-label="KATRM Groups milestones">
        <div className="milestones-grid section-wrap">
          {figures(
            { value: facts.foundedYear, label: 'Founded' },
            { value: facts.projectsCompleted, label: 'Projects completed' },
            { value: facts.distanceCycledKm, unit: 'km', label: 'Anbu’s cycling journey' },
            { value: facts.ride2023.tawangKm, unit: 'km', label: 'Tawang to Kanyakumari, 2023' },
            { value: facts.ride2023.totalKm, unit: 'km', label: 'The whole 2023 ride' },
            { value: '3', label: 'Businesses, one group' },
            { value: facts.founder, label: 'Founder' },
          ).map((item) => (
            <div className="milestone" key={item.label}>
              <span className="milestone-value">{item.value}{item.unit && <> <small>{item.unit}</small></>}</span>
              <span className="milestone-label">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="story-journey" id="story-journey" aria-labelledby="story-journey-title">
        <div className="story-journey-inner section-wrap">
          <div className="story-journey-head">
            <p className="eyebrow"><span className="eyebrow-dot" /> THE JOURNEY SO FAR</p>
            <h2 id="story-journey-title">From Jorhat to<br /><span>Kanyakumari.</span></h2>
            <p>The group and its founder have grown side by side. These are the moments that shaped KATRM Groups.</p>
          </div>
          <ol className="story-timeline">
            {timeline.map((item) => (
              <li key={item.title}>
                <span className="story-when">{item.when}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  {item.stat && <span className="story-stat">{item.stat}</span>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="story-businesses section-wrap" aria-labelledby="story-businesses-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow-dot" /> THREE BUSINESSES</p>
            <h2 id="story-businesses-title">Three different passions.<br /><span>One connected group.</span></h2>
          </div>
          <p className="section-heading-note">Explore each business on its own page.</p>
        </div>
        <div className="story-business-grid">
          {businesses.map((business) => (
            <Link className="story-business" to={business.to} key={business.name}>
              <div className="story-business-image">
                <img src={business.image.src} alt={business.image.alt} loading="lazy" />
                <span>{business.number} / 03</span>
              </div>
              <div className="story-business-copy">
                <h3>{business.name}</h3>
                <p className="story-business-line">{business.line}</p>
                <ul>
                  {business.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
                <span className="story-business-link">Explore {business.name} <i aria-hidden="true">↗</i></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="story-founder" aria-labelledby="story-founder-title">
        <figure className="story-founder-image">
          <img src={anbuValley} alt="Founder Anbu with his loaded bicycle in front of a green mountain valley" loading="lazy" />
          <figcaption>ON THE ROAD · KATRM GROUPS</figcaption>
        </figure>
        <div className="story-founder-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> THE PERSON BEHIND THE GROUP</p>
          <h2 id="story-founder-title">Anbu.<br /><span>Always moving.</span></h2>
          <p>
            Anbu (Mr. AnbuKamadhenarasar) is a civil engineer, basketball enthusiast and social activist from Gobichettipalayam,
            Tamil Nadu. He founded KATRM Groups, and his passion for cycling took him 11,123 km
            across India in 2023.
          </p>
          <blockquote>“Humanity is the only constant.”<cite>Anbu, on what the road taught him</cite></blockquote>
          <Link className="text-link" to="/sports-club-cycling">See the full cycling journey <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="story-lines section-wrap" aria-labelledby="story-lines-title">
        <p className="eyebrow"><span className="eyebrow-dot" /> THREE LINES, ONE GROUP</p>
        <h2 id="story-lines-title" className="story-visually-hidden">What each business stands for</h2>
        <ul>
          {businesses.map((business) => (
            <li key={business.name}>
              <Link to={business.to}>
                <span className="story-line-number">{business.number}</span>
                <strong>{business.line}</strong>
                <span className="story-line-name">{business.name} <i aria-hidden="true">↗</i></span>
              </Link>
            </li>
          ))}
        </ul>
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
