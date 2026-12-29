import { Link } from 'react-router-dom';
import ScrollStage from '../three/ScrollStage';
import StageSteps from '../three/StageSteps';
import ConstructionSections from './ConstructionSections';
import BeforeAfter from '../Commponent/BeforeAfter';
import { facts, figures } from '../siteConfig';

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

const loadHouse = () => import('../three/constructionScene');
// What the 3D story shows. The stops match the timeline in constructionScene.js.
const milestones = [
  { short: 'Land', title: 'Empty land', text: 'The plot as it is before any work: grass, scrub and red soil.' },
  { short: 'Survey', title: 'Survey & site preparation', text: 'The plot is cleared and the building is set out with pegs, strings and chalk.' },
  { short: 'Digging', title: 'Excavation', text: 'Pits are dug where each column will stand.' },
  { short: 'Footings', title: 'Foundation', text: 'Footings and pedestals are cast below ground to carry the building.' },
  { short: 'Steel', title: 'Reinforcement', text: 'Bars and stirrups are tied, the pits are backfilled and the plinth is cast.' },
  { short: 'Frame', title: 'Columns & beams', text: 'The concrete frame goes up, followed by the first floor slab.' },
  { short: 'Brickwork', title: 'Brickwork', text: 'Walls are laid between the columns, leaving openings for windows and doors.' },
  { short: 'Roof', title: 'Roof slab', text: 'Steel is laid on shuttering and the roof is poured, then the upper walls close in.' },
  { short: 'Plaster', title: 'Plastering', text: 'Wiring and pipes go in first; plaster then covers the walls.' },
  { short: 'Openings', title: 'Windows & doors', text: 'Frames, glass and the main door are fitted.' },
  { short: 'Exterior', title: 'Exterior finishing', text: 'Paint, stone, timber, railings and outdoor lights.' },
  { short: 'Garden', title: 'Landscaping & completed home', text: 'Driveway, compound wall and garden complete the picture.' },
];
const buildStops = [0.02, 0.055, 0.115, 0.195, 0.235, 0.36, 0.495, 0.575, 0.68, 0.775, 0.835, 0.9];
const buildSteps = milestones.map((item, i) => ({ ...item, kicker: `Step ${i + 1} of ${milestones.length}` }));

export default function ConstructionPage({ business }) {
  return (
    <div className="construction-page">
      <ScrollStage
        className="build-stage"
        aria-labelledby="construction-title"
        load={loadHouse}
        sound="construction"
        screens={13}
        stops={buildStops}
        poster="/stills/construction.webp"
      >
        {({ step, still, goTo }) => (
          <>
            <div className={`stage-lead${step > 0 ? ' is-compact' : ''}`}>
              <h1 id="construction-title">Built around <em>what matters.</em></h1>
              <p>From the first foundation to the final detail.</p>
              <div className="stage-actions">
                <Link className="button" to="/contact?business=construction">Request a quotation</Link>
                <a className="button button-line" href="#construction-work">Explore our work</a>
              </div>
            </div>
            {!still && step === 0 && <p className="scroll-hint">Scroll to build</p>}
            {!still && <StageSteps steps={buildSteps} stops={buildStops} step={step} goTo={goTo} label="Building stages" />}
            {!still && step < buildSteps.length && (
              <button type="button" className="stage-skip text-button" onClick={() => goTo(0.99)}>Skip to the finished home</button>
            )}
          </>
        )}
      </ScrollStage>

      <BeforeAfter />

      <div className="construction-hero-stats" aria-label="KATRM Construction at a glance">
        <div className="section-wrap">
          {figures(
            { value: facts.foundedYear, label: 'Founded' },
            { value: facts.projectsCompleted, label: 'Projects completed' },
            { value: facts.pricePerSqFt, label: 'Indicative range per sq. ft.' },
            { value: '4', label: 'Package options' },
            { value: '6', label: 'Stages from plan to handover' },
            { value: facts.founder, label: 'Founder' },
          ).map((item) => <div key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>)}
        </div>
      </div>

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

      <ConstructionSections />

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
