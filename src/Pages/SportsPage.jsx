import { Link } from 'react-router-dom';
import ScrollStage from '../three/ScrollStage';
import { CROSSING } from '../three/rideTimeline';
import StageSteps from '../three/StageSteps';
import { facts, figures } from '../siteConfig';
import anbuRiding from '../Asset/journey/anbu-riding.jpg';
import anbuValley from '../Asset/journey/anbu-valley.jpg';
import bikeFront from '../Asset/journey/bike-front.jpg';
import bikeSnow from '../Asset/journey/bike-snow.jpg';
import tawangStart from '../Asset/journey/tawang-start.jpg';



const images = {
  riding: { src: anbuRiding, alt: 'Anbu leaning into a bend on his mountain bike' },
  valley: { src: anbuValley, alt: 'Anbu with his loaded bicycle in front of a green mountain valley' },
  bike: { src: bikeFront, alt: 'The front wheel and fork of Anbu’s bicycle on a forest track' },
  snow: { src: bikeSnow, alt: 'Anbu’s bicycle lying on snow-covered ground' },
  tawang: { src: tawangStart, alt: 'Anbu with his bicycle at the Welcome to Tawang gate' },
};

const { ride2023 } = facts;
const stats = figures(
  { value: facts.distanceCycledKm, unit: 'km', label: 'Cycled across the world' },
  { value: ride2023.tawangKm, unit: 'km', label: 'Tawang to Kanyakumari, 2023' },
  { value: ride2023.totalKm, unit: 'km', label: `The 2023 ride, ${ride2023.totalDays} days` },
  { value: facts.founder, label: 'Founder & rider' },
  { value: '03', label: 'Businesses, one group' },
);

const offers = [
  { image: images.valley, title: 'Sports Club', text: 'Explore the sports club side of KATRM Groups and get in touch to learn more.' },
  { image: images.bike, title: 'Cycling', text: 'Cycling is at the heart of this division and the story of its founder.' },
  { image: images.snow, title: 'The 2023 ride', text: 'Founder Anbu rode 11,123 km in 162 days, including Tawang to Kanyakumari.' },
];

const milestones = [
  { when: 'The group', title: 'KATRM Groups', text: 'Anbu founds KATRM Groups, with cycling close to its heart.' },
  { when: '2023', title: 'Tawang to Kanyakumari', text: 'A 3,672 km ride from Arunachal Pradesh to Tamil Nadu in 22 days, 5 hours and 50 minutes.' },
  { when: '24 hours', title: 'Kanyakumari to Salem', text: 'To test his endurance, he covers 437.12 km in a single day and night.' },
];

const rideLegs = [
  { value: '7,014', unit: 'km', label: 'First leg', detail: '138 days across 7 states' },
  { value: '3,672', unit: 'km', label: 'Tawang to Kanyakumari', detail: '22 days 5 hours 50 minutes · 8 states' },
  { value: '437.12', unit: 'km', label: 'Kanyakumari to Salem', detail: 'Ridden in 24 hours' },
];

const rideSteps = [
  { when: '1 January 2023', title: 'The ride begins in Jorhat, Assam', text: 'Anbu sets out with friends, and the ride grows from a trip home into something bigger.' },
  { when: 'Late January', title: 'Continuing solo from Guwahati', text: 'After his friends finish their trip, he carries on alone through Meghalaya, Tripura, Mizoram, Manipur, Nagaland and Arunachal Pradesh.' },
  { when: '3,672 km', title: 'Tawang to Kanyakumari', text: 'He sets his ride from Arunachal Pradesh to Tamil Nadu with one message for young people: say no to drugs.' },
  { when: '24 hours', title: 'Kanyakumari to Salem', text: 'To test his endurance, he rides 437.12 km in 24 hours.' },
];

const rideDetails = [
  { label: 'The bike', value: 'OMO alloy MTB with 29-inch wheels, 21 gears, 50 mm lockout suspension and Shimano disc brakes' },
  { label: 'Daily budget', value: 'About ₹100 a day for food' },
  { label: 'Where he slept', value: 'In tents, with support from people along the way' },
  { label: 'Follow along', value: 'Daily updates on the “Kamadhenarasar’s Day Dreams” YouTube channel' },
];

const sourceUrl = 'https://omobikes.com/blogs/motivational-blog-post-for-beginner-cyclist/3672-km-on-omo-mtb-in-22-days-5-hours-50-minutes-from-tawang-to-kanyakumari';

const startPoints = [
  { title: 'Learn about the Sports Club', text: 'Ask what the Sports Club side of KATRM Groups is about.', to: '/contact?business=sports' },
  { title: 'Ask about cycling', text: 'Get in touch to talk about cycling with the KATRM team.', to: '/contact?business=sports' },
  { title: 'Hear Anbu’s story', text: 'Read how the founder’s journey connects to the group.', to: '/about' },
];

const tickerWords = ['Sports Club', 'Cycling', 'Tawang', 'Kanyakumari', 'KATRM Groups'];

// The start and finish boards are painted with this font, so wait for it.
const loadRide = async () => {
  await document.fonts?.load('italic 800 40px "Barlow Condensed"').catch(() => {});
  return import('../three/cyclingScene');
};
// "Kanyakumari" arrives exactly when the wheels cross the finish, not before.
const rideStops = [0.12, 0.27, 0.45, 0.65, CROSSING, 0.975];
const roadsideStones = [
  { name: 'Tawang', at: 0.13 }, { name: 'Bihar', at: 0.34 }, { name: 'Jharkhand', at: 0.43 }, { name: 'Odisha', at: 0.55 },
  { name: 'Andhra Pradesh', at: 0.67 }, { name: 'Tamil Nadu', at: 0.78 }, { name: 'Kanyakumari', at: 0.895 },
  // Stones alternate sides in list order. Assam is last so the others stay clear of the captions.
  { name: 'Assam', at: 0.23 },
];
const roadSteps = [
  { short: 'Tawang', kicker: 'Arunachal Pradesh, 2023', title: 'Tawang', text: 'Anbu sets out for the southern tip of India with one message for young people: say no to drugs.' },
  { short: 'On the road', kicker: 'Life on the road', title: '₹100 a day', text: 'He sleeps in tents, spends about ₹100 a day on food, and is supported by people along the way.' },
  { short: '8 states', kicker: 'North to south', title: '8 states', text: 'Assam, Bihar, Jharkhand, Odisha and Andhra Pradesh pass under the wheels on the way to Tamil Nadu.' },
  { short: '22 days', kicker: 'Against the clock', title: '22 days', text: '3,672 km in 22 days, 5 hours and 50 minutes.' },
  { short: 'Kanyakumari', kicker: 'Tamil Nadu', title: 'Kanyakumari', text: 'The end of the ride. Next, he tests his endurance: 437.12 km to Salem in 24 hours.' },
  { short: 'The message', kicker: 'The reason for the ride', title: 'Say no to drugs', text: 'The message Anbu carried down the length of the country.' },
];

export default function SportsPage({ business }) {
  return (
    <div className="sports-page">
      <ScrollStage
        className="ride-stage"
        aria-labelledby="sports-title"
        load={loadRide}
        sound="cycling"
        screens={9}
        stops={rideStops}
        poster="/stills/cycling.webp"
        sceneOptions={{ places: roadsideStones }}
      >
        {({ step, still, goTo }) => (
          <>
            <div className={`stage-lead${step > 0 ? ' is-compact' : ''}`}>
              <h1 id="sports-title">{business.heading} <em>{business.highlight}</em></h1>
              <p>One rider. Thousands of kilometres. A journey beyond limits.</p>
              <div className="stage-actions">
                <Link className="button" to={`/contact?business=${business.slug}`}>Contact {business.name}</Link>
                <a className="button button-line" href="#sports-journey">Read the journey</a>
              </div>
            </div>
            {!still && (
              <>
                {step === 0 && <p className="scroll-hint">Scroll to ride</p>}
                <div className="ride-distance" aria-hidden="true" style={{ '--cross': CROSSING.toFixed(4) }}>
                  <strong />
                  <span>km from Tawang</span>
                  <div className="ride-route"><b>Tawang</b><i><u /></i><b>Kanyakumari</b></div>
                </div>
                <StageSteps steps={roadSteps} stops={rideStops} step={step} goTo={goTo} label="Points on the ride" />
                {step < roadSteps.length && (
                  <button type="button" className="stage-skip text-button" onClick={() => goTo(0.99)}>Skip to the finish</button>
                )}
              </>
            )}
          </>
        )}
      </ScrollStage>

      <div className="sports-stats" aria-label="Sports Club and Cycling at a glance">
        <div className="section-wrap">
          {stats.map((stat) => (
            <div key={stat.label}>
              <strong>{stat.value}{stat.unit && <small>{stat.unit}</small>}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="sports-ticker" aria-hidden="true">
        <div>
          {[0, 1].map((copy) => (
            <p key={copy}>{tickerWords.concat(tickerWords).map((word, index) => <span key={`${word}-${index}`}>{word}</span>)}</p>
          ))}
        </div>
      </div>

      <section className="sports-offer section-wrap" aria-labelledby="sports-offer-title">
        <div className="sports-heading">
          <div>
            <p className="sports-eyebrow"><span /> A KATRM GROUPS BUSINESS</p>
            <h2 id="sports-offer-title">Sport. Cycling.<br /><em>One journey.</em></h2>
          </div>
          <p>Explore this part of KATRM Groups and start a conversation with us.</p>
        </div>
        <div className="sports-offer-grid">
          {offers.map((offer, index) => (
            <article className="sports-offer-card" key={offer.title}>
              <img src={offer.image.src} alt={offer.image.alt} loading="lazy" />
              <span className="sports-offer-number">0{index + 1}</span>
              <div>
                <h3>{offer.title}</h3>
                <p>{offer.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="sports-journey" id="sports-journey" aria-labelledby="sports-journey-title">
        <div className="sports-journey-visual">
          <img src={images.tawang.src} alt={images.tawang.alt} loading="lazy" />
          <span>TAWANG · ARUNACHAL PRADESH</span>
        </div>
        <div className="sports-journey-copy">
          <p className="sports-eyebrow"><span /> {business.story.eyebrow}</p>
          <h2 id="sports-journey-title">{business.story.heading}</h2>
          <p>{business.story.description}</p>
          <ol className="sports-milestones">
            {milestones.map((milestone) => (
              <li key={milestone.when}>
                <strong>{milestone.when}</strong>
                <div><h3>{milestone.title}</h3><p>{milestone.text}</p></div>
              </li>
            ))}
          </ol>
          <Link className="sports-text-link" to="/about">More about Anbu <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="sports-ride section-wrap" id="sports-ride" aria-labelledby="sports-ride-title">
        <div className="sports-heading">
          <div>
            <p className="sports-eyebrow"><span /> 2023 · A CHAPTER OF THE JOURNEY</p>
            <h2 id="sports-ride-title">Tawang to<br /><em>Kanyakumari.</em></h2>
          </div>
          <p>In 2023, Anbu rode 11,123 km in 162 days, including 3,672 km from Arunachal Pradesh to Tamil Nadu in 22 days, 5 hours and 50 minutes.</p>
        </div>

        <div className="sports-route" role="img" aria-label="Route from Tawang in Arunachal Pradesh to Kanyakumari in Tamil Nadu, 3,672 km in 22 days 5 hours 50 minutes across 8 states">
          <div><small>START</small><strong>Tawang</strong><span>Arunachal Pradesh</span></div>
          <div className="sports-route-line"><span>3,672 km · 22 d 5 h 50 min · 8 states</span></div>
          <div><small>FINISH</small><strong>Kanyakumari</strong><span>Tamil Nadu</span></div>
        </div>

        <div className="sports-ride-total">
          <div><strong>11,123<small>km</small></strong><span>Total ride in 162 days, made up of three legs</span></div>
        </div>
        <div className="sports-legs">
          {rideLegs.map((leg) => (
            <article key={leg.label}>
              <span>{leg.label}</span>
              <strong>{leg.value}<small>{leg.unit}</small></strong>
              <p>{leg.detail}</p>
            </article>
          ))}
        </div>

        <div className="sports-ride-story">
          <article className="sports-message">
            <p className="sports-eyebrow"><span /> THE MESSAGE</p>
            <h3>Say no<br />to drugs.</h3>
            <p>Anbu saw that many young people are affected by drug abuse and a lack of physical activity. He chose to carry that message on his ride, with support from people of all walks of life along the way.</p>
            <blockquote>“Humanity is the only constant.”<cite>Anbu, on what the ride taught him</cite></blockquote>
          </article>
          <ol className="sports-ride-steps">
            {rideSteps.map((step) => (
              <li key={step.title}>
                <strong>{step.when}</strong>
                <div><h3>{step.title}</h3><p>{step.text}</p></div>
              </li>
            ))}
          </ol>
        </div>

        <dl className="sports-ride-details">
          {rideDetails.map((detail) => (
            <div key={detail.label}><dt>{detail.label}</dt><dd>{detail.value}</dd></div>
          ))}
        </dl>

        <div className="sports-ride-advice">
          <p>“Patience and will power is very much important. Be disciplined in food, plan well and be prepared for the worst. Always give your best.”</p>
          <div>
            <a className="sports-text-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
              Read the full interview on OMO Bikes <span aria-hidden="true">↗</span>
            </a>
            <small className="sports-credit">Journey photographs from the OMO Bikes interview with Anbu.</small>
          </div>
        </div>
      </section>

      <section className="sports-start section-wrap" aria-labelledby="sports-start-title">
        <div className="sports-heading">
          <div>
            <p className="sports-eyebrow"><span /> GET IN TOUCH</p>
            <h2 id="sports-start-title">Where would you<br /><em>like to start?</em></h2>
          </div>
          <img className="sports-start-image" src={images.snow.src} alt={images.snow.alt} loading="lazy" />
        </div>
        <div className="sports-start-grid">
          {startPoints.map((point, index) => (
            <Link className="sports-start-card" to={point.to} key={point.title}>
              <span>0{index + 1}</span>
              <h3>{point.title}</h3>
              <p>{point.text}</p>
              <i aria-hidden="true">↗</i>
            </Link>
          ))}
        </div>
      </section>

      <section className="sports-cta" aria-labelledby="sports-cta-title">
        <div className="sports-cta-inner section-wrap">
          <div>
            <p className="sports-eyebrow"><span /> FIND YOUR PLACE IN KATRM GROUPS</p>
            <h2 id="sports-cta-title">Let&apos;s make<br /><em>something happen.</em></h2>
            <p className="sports-cta-links">
              Also from KATRM Groups: <Link to="/construction">Construction</Link> · <Link to="/photography">Photography</Link>
            </p>
          </div>
          <Link className="sports-button" to={`/contact?business=${business.slug}`}>
            Get in touch <span aria-hidden="true">↗</span>
          </Link>
          <span className="sports-cta-mark" aria-hidden="true">K.</span>
        </div>
      </section>

    </div>
  );
}
