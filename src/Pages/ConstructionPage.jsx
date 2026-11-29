import { Link } from 'react-router-dom';

const projectTypes = [
  { title: 'Individual homes & villas', text: 'Plan a new home around your site, budget, and the way you live.' },
  { title: 'Apartments & multi-storey buildings', text: 'Discuss multi-unit residential buildings and their shared spaces.' },
  { title: 'Commercial buildings', text: 'Explore construction for offices, shops, and other business spaces.' },
  { title: 'Renovations & extensions', text: 'Rework an existing property or plan additional space.' },
];

const packages = [
  { name: 'Basic', description: 'A starting point for a practical, budget-conscious build.' },
  { name: 'Premium', description: 'Discuss an upgraded approach to materials and finishes.' },
  { name: 'Pro', description: 'Explore more tailored choices for your project.' },
  { name: 'Pro+', description: 'Discuss a more personalized scope and finish selections.' },
];

const stages = [
  { title: 'Consultation & planning', text: 'Discuss the site, building requirements, design, budget, approvals, and proposed schedule.' },
  { title: 'Site preparation & foundation', text: 'Review site preparation, excavation, foundation design, and the work required below ground.' },
  { title: 'Structure & masonry', text: 'Discuss the structural frame, slabs, walls, and materials specified for your build.' },
  { title: 'Electrical & plumbing', text: 'Plan the wiring, water and drainage lines, fixtures, and provisions needed for your space.' },
  { title: 'Finishes & fittings', text: 'Choose the scope for plastering, flooring, doors, windows, painting, and other finishes.' },
  { title: 'Inspection & handover', text: 'Review the completed work, outstanding items, and handover details with the team.' },
];

export default function ConstructionPage({ business }) {
  return (
    <div className="construction-page">
      <section className="construction-hero" aria-labelledby="construction-title">
        <img className="construction-hero-bg" src={business.image} alt={business.alt} />
        <div className="construction-hero-shade" aria-hidden="true" />
        <div className="construction-hero-inner section-wrap">
          <p className="construction-eyebrow"><span /> KATRM CONSTRUCTION · SINCE 2018</p>
          <h1 id="construction-title">Built around<br /><span>what matters.</span></h1>
          <p className="construction-lead">{business.description}</p>
          <div className="construction-actions">
            <Link className="construction-button construction-button-primary" to="/contact?business=construction">
              Tell us about your project <span aria-hidden="true">↗</span>
            </Link>
            <a className="construction-text-link" href="#construction-services">Explore our services <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <div className="construction-hero-stats" aria-label="KATRM Construction at a glance">
          <div className="section-wrap">
            <div><strong>2018</strong><span>Founded by Anbu</span></div>
            <div><strong>140+</strong><span>Projects completed</span></div>
            <div><strong>₹1,900–₹2,600</strong><span>Indicative range per sq. ft.</span></div>
            <div><strong>4</strong><span>Package options</span></div>
          </div>
        </div>
      </section>

      <section className="construction-services" id="construction-services" aria-labelledby="construction-services-title">
        <div className="section-wrap">
          <div className="construction-section-heading">
            <div>
              <p className="construction-eyebrow"><span /> WHAT WE DO</p>
              <h2 id="construction-services-title">From the first idea<br />to the <em>finishing touch.</em></h2>
            </div>
            <p>Practical expertise, thoughtful decisions, and a team that keeps the whole project moving.</p>
          </div>
          <div className="construction-service-grid">
            {business.features.map((feature, index) => {
              const project = business.portfolio?.[index];
              return (
                <article className="construction-service-card" key={feature.title}>
                  <div className="construction-service-image">
                    {project && <img src={project.image} alt={project.alt} loading="lazy" />}
                    <span>0{index + 1}</span>
                  </div>
                  <div className="construction-service-copy">
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="construction-types section-wrap" aria-labelledby="construction-types-title">
        <div className="construction-section-heading">
          <div>
            <p className="construction-eyebrow"><span /> RESIDENTIAL &amp; COMMERCIAL</p>
            <h2 id="construction-types-title">A place for<br /><em>every purpose.</em></h2>
          </div>
          <p>Whether you are planning a home or a business space, tell us about your site and project requirements.</p>
        </div>
        <div className="construction-types-grid">
          {projectTypes.map((type, index) => (
            <article className="construction-type-card" key={type.title}>
              <span>0{index + 1}</span>
              <h3>{type.title}</h3>
              <p>{type.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="construction-packages" id="construction-packages" aria-labelledby="construction-packages-title">
        <div className="section-wrap">
          <div className="construction-section-heading">
            <div>
              <p className="construction-eyebrow"><span /> CONSTRUCTION PACKAGES</p>
              <h2 id="construction-packages-title">Your build.<br /><em>Your budget.</em></h2>
            </div>
            <p>Explore four package options and ask our team for a detailed quotation tailored to your project.</p>
          </div>
          <div className="construction-price-intro">
            <div><span>INDICATIVE CONSTRUCTION RANGE</span><strong>₹1,900–₹2,600 <small>per sq. ft.</small></strong></div>
            <p>Final pricing, package inclusions, and exclusions depend on your project and are confirmed in your quotation. Labour-only and tender work are quoted separately.</p>
          </div>
          <div className="construction-package-grid">
            {packages.map((item, index) => (
              <article className="construction-package-card" key={item.name}>
                <span className="construction-package-number">0{index + 1} / 04</span>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <div className="construction-package-quote"><strong>Price on request</strong><span>Ask for a detailed specification</span></div>
                <ul>
                  <li>Planning and project scope</li>
                  <li>Structure and material choices</li>
                  <li>Services, finishes, and fittings</li>
                  <li>Stage-wise quotation and exclusions</li>
                </ul>
                <Link className="construction-package-link" to={`/contact?business=construction&interest=${encodeURIComponent(item.name.toLowerCase())}`}>
                  Enquire about {item.name} <span aria-hidden="true">↗</span>
                </Link>
              </article>
            ))}
          </div>
          <p className="construction-package-disclaimer">Items listed are topics to discuss, not guaranteed inclusions. Request the specifications for each package before making a decision.</p>
        </div>
      </section>

      <section className="construction-stages section-wrap" aria-labelledby="construction-stages-title">
        <div className="construction-section-heading">
          <div>
            <p className="construction-eyebrow"><span /> FROM PLAN TO HANDOVER</p>
            <h2 id="construction-stages-title">Every stage,<br /><em>clearly considered.</em></h2>
          </div>
          <p>Use this guide to discuss the work, materials, responsibilities, and costs at each stage. The agreed scope will be set out in your quote.</p>
        </div>
        <ol className="construction-stage-grid">
          {stages.map((stage, index) => (
            <li className="construction-stage" key={stage.title}>
              <span>0{index + 1}</span>
              <div><h3>{stage.title}</h3><p>{stage.text}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="construction-special-services" aria-label="Labour supply and tenders">
        <div className="construction-special-grid section-wrap">
          <article>
            <p className="construction-eyebrow"><span /> LABOUR-ONLY SERVICE</p>
            <h2>Need a team for<br /><em>your project?</em></h2>
            <p>Ask KATRM about labour supply for residential and commercial construction, whether you need support for a particular stage or a broader scope of work.</p>
            <p className="construction-special-note">Discuss your required trades, site, duration, responsibilities, and labour-only rates with our team.</p>
            <Link className="construction-button construction-button-light" to="/contact?business=construction&interest=labour">
              Enquire about labour supply <span aria-hidden="true">↗</span>
            </Link>
          </article>
          <article>
            <p className="construction-eyebrow"><span /> PROJECTS &amp; TENDERS</p>
            <h2>Planning a<br /><em>tender?</em></h2>
            <p>Share your residential or commercial tender requirements with KATRM. We can discuss the project scope, documentation, and next steps for a project-specific quotation.</p>
            <p className="construction-special-note">Please include the site location, project type, and tender timeline in your enquiry.</p>
            <Link className="construction-button construction-button-light" to="/contact?business=construction&interest=tender">
              Discuss a tender <span aria-hidden="true">↗</span>
            </Link>
          </article>
        </div>
      </section>

      <section className="construction-approach" aria-labelledby="construction-approach-title">
        <div className="construction-approach-visual">
          <img src={business.portfolio?.[1]?.image || business.image} alt={business.portfolio?.[1]?.alt || business.alt} loading="lazy" />
          <span>BUILT WITH PURPOSE · KATRM CONSTRUCTION</span>
        </div>
        <div className="construction-approach-copy">
          <p className="construction-eyebrow"><span /> A BETTER WAY TO BUILD</p>
          <h2 id="construction-approach-title">Good work is<br /><em>built together.</em></h2>
          <p>We keep you close to every important decision. You get a clear point of contact, considered planning, and a team focused on bringing your vision to life.</p>
          <ol className="construction-steps">
            <li><span>01</span><div><strong>Start with a conversation</strong><p>Tell us what you have in mind and what matters most.</p></div></li>
            <li><span>02</span><div><strong>Make a clear plan</strong><p>Agree the direction, details, and next steps together.</p></div></li>
            <li><span>03</span><div><strong>Build with confidence</strong><p>Stay informed as your project takes shape.</p></div></li>
          </ol>
          <Link className="construction-text-link" to="/about">Get to know KATRM <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      {business.portfolio && (
        <section className="construction-work section-wrap" aria-labelledby="construction-work-title">
          <div className="construction-section-heading">
            <div>
              <p className="construction-eyebrow"><span /> A FEW WAYS WE BUILD</p>
              <h2 id="construction-work-title">Made for the<br /><em>way you live.</em></h2>
            </div>
            <p>From new builds to thoughtful renovations, explore the kinds of projects we love to take on.</p>
          </div>
          <div className="construction-project-grid">
            {business.portfolio.map((project, index) => (
              <Link className="construction-project-card" to="/contact?business=construction" key={project.name}>
                <img src={project.image} alt={project.alt} loading="lazy" />
                <span className="construction-project-count">0{index + 1} / 03</span>
                <span className="construction-project-arrow" aria-hidden="true">↗</span>
                <div><small>{project.type}</small><h3>{project.name}</h3><span>{project.location}</span></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="construction-cta" aria-labelledby="construction-cta-title">
        <div className="construction-cta-inner section-wrap">
          <div>
            <p className="construction-eyebrow"><span /> HAVE A PROJECT IN MIND?</p>
            <h2 id="construction-cta-title">Let&apos;s make<br /><em>it happen.</em></h2>
          </div>
          <Link className="construction-button construction-button-light" to="/contact?business=construction">
            Start a conversation <span aria-hidden="true">↗</span>
          </Link>
          <span className="construction-cta-mark" aria-hidden="true">K.</span>
        </div>
      </section>
    </div>
  );
}
