import { Link } from 'react-router-dom';
import vintageHome from '../Asset/construction/vintage-home.jpg';
import smartHome from '../Asset/construction/smart-home.jpg';
import commercialResidency from '../Asset/construction/commercial-residency.jpg';
import factoryCorporate from '../Asset/construction/factory-corporate.jpg';

const constructionServices = [
  { icon: '⌂', title: 'Architectural Planning', text: 'Timeless designs balancing aesthetics, sustainability, and efficiency.' },
  { icon: '▦', title: 'Urban Development', text: 'Smart infrastructure for evolving metropolitan environments.' },
  { icon: '▥', title: 'Industrial Projects', text: 'Regulation-compliant, scalable industrial construction solutions.' },
  { icon: '▤', title: 'Commercial Buildings', text: 'High-performance commercial spaces built for long-term value.' },
  { icon: '⌁', title: 'Business Expansion', text: 'Construction strategies aligned with sustainable ROI growth.' },
  { icon: '◉', title: 'Client Support', text: 'End-to-end professional assistance across every project phase.' },
];

const constructionCategories = [
  {
    title: 'Vintage Home',
    description: 'Classic residential homes inspired by heritage architecture.',
    points: [
      'Heritage-inspired architectural detailing',
      'Natural materials and handcrafted finishes',
      'Layouts designed for long-term family living',
    ],
    image: vintageHome,
    alt: 'Vintage home with a dark gabled roof, warm lighting and landscaped garden',
    imageFirst: true,
  },
  {
    title: 'Smart Home',
    description: 'Modern intelligent homes integrating automation.',
    points: [
      'Integrated home automation',
      'Energy-efficient lighting',
      'Future-ready infrastructure',
    ],
    image: smartHome,
    alt: 'Modern smart villa with large glass windows and a swimming pool',
    imageFirst: false,
  },
  {
    title: 'Commercial & Residency',
    description: 'Large-scale mixed-use developments.',
    points: [
      'High-density planning',
      'Optimized circulation',
      'Retail & residential integration',
    ],
    image: commercialResidency,
    alt: 'Modern commercial skyscrapers viewed from below',
    imageFirst: true,
  },
  {
    title: 'Factory & Corporate Company',
    description: 'Industrial facilities engineered for productivity.',
    points: [
      'Industrial layout planning',
      'Heavy-load structural systems',
      'Expandable infrastructure',
    ],
    image: factoryCorporate,
    alt: 'Large industrial factory complex beside a river',
    imageFirst: false,
  },
];

export default function ConstructionSections() {
  return (
    <div className="sports-construction">
      <section className="sc-services" aria-labelledby="sc-services-title">
        <div className="sc-container">
          <div className="sc-section-intro">
            <p className="sc-eyebrow"><span /> Our Expertise</p>
            <h2 id="sc-services-title">Corporate Construction Services</h2>
            <p className="sc-section-description">
              Precision-engineered solutions built for longevity and scale.
            </p>
          </div>

          <div className="sc-service-grid">
            {constructionServices.map((service) => (
              <article className="sc-service-card" key={service.title}>
                <span className="sc-service-icon" aria-hidden="true">{service.icon}</span>
                <h3>{service.title}</h3>
                <p>{service.text}</p>
                <span className="sc-service-rule" aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="sc-categories" aria-labelledby="sc-categories-title">
        <div className="sc-container">
          <div className="sc-section-intro sc-category-intro">
            <p className="sc-eyebrow"><span /> Our Specialisations</p>
            <h2 id="sc-categories-title">Signature Project <em>Categories</em></h2>
            <p className="sc-section-description">
              Carefully crafted landmark spaces across residential, commercial, and industrial domains.
            </p>
          </div>

          <div className="sc-category-list">
            {constructionCategories.map((category) => (
              <article
                className={`sc-category-row${category.imageFirst ? ' sc-image-first' : ' sc-image-last'}`}
                key={category.title}
              >
                <div className="sc-category-image">
                  <img src={category.image} alt={category.alt} loading="lazy" />
                </div>
                <div className="sc-category-copy">
                  <p className="sc-eyebrow"><span /> Category</p>
                  <h3>{category.title}</h3>
                  <span className="sc-heading-rule" aria-hidden="true" />
                  <p className="sc-category-description">{category.description}</p>
                  <ul>
                    {category.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                  <Link className="sc-contact-link" to="/contact?business=construction">
                    Contact our team <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
