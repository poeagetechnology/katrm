import { Link } from 'react-router-dom';

export const businessPages = {
  construction: {
    name: 'Construction',
    slug: 'construction',
    number: '01',
    eyebrow: 'KATRM CONSTRUCTION',
    heading: 'Built around',
    highlight: 'your vision.',
    description: 'From ground-up builds to renovations and project management, KATRM Construction brings plans into practice with care and clear communication.',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85',
    alt: 'Contemporary home surrounded by greenery',
    features: [
      { title: 'Ground-up construction', text: 'From the first sketch to the final walkthrough, build with care at every stage.' },
      { title: 'Renovation & restoration', text: 'Give a good space a new chapter while preserving what makes it special.' },
      { title: 'Project management', text: 'Clear communication and considered decisions from start to finish.' },
    ],
    portfolio: [
      {
        name: 'Residential builds',
        type: 'NEW BUILDS',
        location: 'Homes shaped around the way you live',
        image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1100&q=85',
        alt: 'Contemporary home with warm timber details and a quiet garden',
        className: 'project-tall',
      },
      {
        name: 'Commercial spaces',
        type: 'COMMERCIAL · FIT-OUT',
        location: 'Thoughtful spaces made for work',
        image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1100&q=85',
        alt: 'Light-filled interior with natural finishes and understated furniture',
        className: 'project-short',
      },
      {
        name: 'Renovations',
        type: 'RESIDENTIAL · RENOVATION',
        location: 'A fresh chapter for a familiar place',
        image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1100&q=85',
        alt: 'Refined contemporary living space opening to a courtyard',
        className: 'project-short',
      },
    ],
  },
  sports: {
    name: 'Sports Club & Cycling',
    slug: 'sports',
    number: '02',
    eyebrow: 'KATRM SPORTS CLUB & CYCLING',
    heading: 'Move with',
    highlight: 'purpose.',
    description: 'Sport and cycling are part of the KATRM Groups story. Discover the Sports Club & Cycling division and the journey that inspires it.',
    image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1400&q=85',
    alt: 'Cyclists riding together on an open road',
    features: [
      { title: 'Sports Club', text: 'Explore the sports club side of KATRM Groups and get in touch to learn more.' },
      { title: 'Cycling', text: 'Cycling is at the heart of this division and the story of its founder.' },
      { title: '16,000 km journey', text: 'Founder Anbu has cycled 16,000 km across the world from 2018 to 2026.' },
    ],
    story: {
      eyebrow: 'A journey that keeps moving',
      heading: 'Anbu. 16,000 km.',
      description: 'KATRM Groups founder Anbu has travelled 16,000 km by bicycle across the world. His journey is a defining part of the group’s Sports Club & Cycling story.',
      image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1200&q=85',
      alt: 'Cyclist riding on an open road',
    },
  },
  photography: {
    name: 'Photography',
    slug: 'photography',
    number: '03',
    eyebrow: 'KATRM PHOTOGRAPHY',
    heading: 'Keep what',
    highlight: 'matters.',
    description: 'Photography is one of the creative businesses within KATRM Groups. Get in touch to discuss the moments, people, or places you want to capture.',
    image: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1400&q=85',
    alt: 'Camera ready to capture a photograph',
    features: [
      { title: 'People', text: 'Bring the people behind your story into focus.' },
      { title: 'Places', text: 'Capture the character and details of a place.' },
      { title: 'Moments', text: 'Create a record of the moments worth remembering.' },
    ],
  },
};

export default function BusinessPage({ business }) {
  return (
    <>
      <section className="division-hero section-wrap">
        <div className="division-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> {business.eyebrow}</p>
          <h1>{business.heading}<br /><span>{business.highlight}</span></h1>
          <p className="division-description">{business.description}</p>
          <Link className="button button-dark" to={`/contact?business=${business.slug}`}>
            Contact {business.name} <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="division-visual">
          <img src={business.image} alt={business.alt} />
          <span>{business.number} / 03 · KATRM GROUPS</span>
        </div>
      </section>

      <section className="division-details">
        <div className="section-wrap">
          <div className="section-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow-dot" /> A KATRM Groups business</p>
              <h2>{business.name}<br /><span>at a glance.</span></h2>
            </div>
            <p className="section-heading-note">Explore this part of KATRM Groups and start a conversation with us.</p>
          </div>
          <div className="division-feature-grid">
            {business.features.map((feature, index) => (
              <article className="division-feature" key={feature.title}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {business.story && (
        <section className="division-story">
          <div className="division-story-image">
            <img src={business.story.image} alt={business.story.alt} loading="lazy" />
          </div>
          <div className="division-story-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> {business.story.eyebrow}</p>
            <h2>{business.story.heading}</h2>
            <p>{business.story.description}</p>
            <Link className="text-link" to="/about">More about Anbu <span aria-hidden="true">↗</span></Link>
          </div>
        </section>
      )}

      {business.portfolio && (
        <section className="projects-section section-wrap">
          <div className="section-heading project-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow-dot" /> Construction inspiration</p>
              <h2>Spaces with <span>purpose.</span></h2>
            </div>
            <p className="section-heading-note">A few project types to explore. Ask us about KATRM Groups&apos; 140+ projects.</p>
          </div>
          <div className="projects-grid">
            {business.portfolio.map((project, index) => (
              <Link
                className={`project-card ${project.className}`}
                to={`/contact?business=${business.slug}`}
                key={project.name}
                aria-label={`Ask us about ${project.name}`}
              >
                <img src={project.image} alt={project.alt} loading="lazy" />
                <div className="project-overlay" />
                <span className="project-count">0{index + 1} / 03</span>
                <span className="project-link-arrow" aria-hidden="true">↗</span>
                <div className="project-info">
                  <span className="project-type">{project.type}</span>
                  <h3>{project.name}</h3>
                  <span className="project-location">{project.location}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="cta-section">
        <div className="cta-inner">
          <div>
            <p className="eyebrow"><span className="eyebrow-dot" /> Find your place in KATRM Groups</p>
            <h2>Let&apos;s make<br /><span>something happen.</span></h2>
          </div>
          <Link className="button button-light" to={`/contact?business=${business.slug}`}>
            Get in touch <span aria-hidden="true">↗</span>
          </Link>
          <span className="cta-decoration" aria-hidden="true">K.</span>
        </div>
      </section>
    </>
  );
}
