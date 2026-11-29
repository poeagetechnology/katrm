import { Link } from 'react-router-dom';
import anbuRiding from '../Asset/journey/anbu-riding.jpg';
import anbuValley from '../Asset/journey/anbu-valley.jpg';
import bikeFront from '../Asset/journey/bike-front.jpg';
import bikeSnow from '../Asset/journey/bike-snow.jpg';
import tawangStart from '../Asset/journey/tawang-start.jpg';

const unsplash = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1100&q=85`;

const images = {
  tawang: { src: tawangStart, alt: 'Anbu with his bicycle at the Welcome to Tawang gate' },
  valley: { src: anbuValley, alt: 'Anbu with his loaded bicycle in front of a green mountain valley' },
  snow: { src: bikeSnow, alt: 'Anbu’s bicycle lying on snow-covered ground' },
  front: { src: bikeFront, alt: 'The front wheel and fork of Anbu’s bicycle on a forest track' },
  riding: { src: anbuRiding, alt: 'Anbu leaning into a bend on his mountain bike' },
};

const collections = [
  { id: 'vlogs', number: '01', title: 'Personal vlogs' },
  { id: 'travel', number: '02', title: 'Travel' },
  { id: 'business', number: '03', title: 'Our business picks' },
];

const vlogThemes = [
  { title: 'Every day on the road', text: '7,014 km in 138 days across 7 states, shared as it happened.' },
  { title: 'A ride with a message', text: 'Tawang to Kanyakumari, 3,672 km, carrying “Say no to drugs”.' },
  { title: 'Testing endurance', text: '437.12 km from Kanyakumari to Salem in 24 hours.' },
];

const travelFrames = [
  { image: images.tawang, caption: 'Welcome to Tawang', place: 'Arunachal Pradesh', className: 'photo-frame-tall' },
  { image: images.valley, caption: 'A valley stop on the ride', place: 'On the road', className: 'photo-frame-wide' },
  { image: images.snow, caption: 'Snow on the route', place: 'On the road', className: '' },
  { image: images.front, caption: 'The road companion', place: 'On the road', className: '' },
];

const places = [
  'Jorhat', 'Guwahati', 'Meghalaya', 'Tripura', 'Mizoram', 'Manipur', 'Nagaland', 'Arunachal Pradesh', 'Tawang',
  'Bihar', 'Jharkhand', 'Odisha', 'Andhra Pradesh', 'Tamil Nadu', 'Kanyakumari', 'Salem',
];

const businessPicks = [
  {
    image: { src: unsplash('1600607687939-ce8a6c25118c'), alt: 'Contemporary home with warm timber details and a quiet garden' },
    business: 'Construction',
    title: 'Residential builds',
    to: '/construction',
  },
  {
    image: { src: unsplash('1600210492486-724fe5c67fb0'), alt: 'Light-filled interior with natural finishes and understated furniture' },
    business: 'Construction',
    title: 'Commercial spaces',
    to: '/construction',
  },
  {
    image: images.riding,
    business: 'Sports Club & Cycling',
    title: 'On the saddle',
    to: '/sports-club-cycling',
  },
];

export default function PhotographyPage({ business }) {
  return (
    <div className="photo-page">
      <section className="photo-hero section-wrap" aria-labelledby="photo-title">
        <div className="photo-hero-copy">
          <p className="photo-eyebrow"><span /> {business.eyebrow}</p>
          <h1 id="photo-title">{business.heading}<br /><span>{business.highlight}</span></h1>
          <p className="photo-lead">{business.description}</p>
          <p className="photo-note">Personal vlogs, travel and our own business picks. Not a client studio.</p>
          <nav className="photo-collections" aria-label="Photography collections">
            {collections.map((collection) => (
              <a href={`#${collection.id}`} key={collection.id}>
                <span>{collection.number}</span>
                {collection.title}
                <i aria-hidden="true">↓</i>
              </a>
            ))}
          </nav>
        </div>
        <div className="photo-hero-collage">
          <figure className="photo-polaroid photo-polaroid-a">
            <img src={images.tawang.src} alt={images.tawang.alt} />
            <figcaption>Tawang</figcaption>
          </figure>
          <figure className="photo-polaroid photo-polaroid-b">
            <img src={images.valley.src} alt={images.valley.alt} />
            <figcaption>On the road</figcaption>
          </figure>
          <figure className="photo-polaroid photo-polaroid-c">
            <img src={images.riding.src} alt={images.riding.alt} />
            <figcaption>KATRM Sports Club</figcaption>
          </figure>
        </div>
      </section>

      <section className="photo-vlogs" id="vlogs" aria-labelledby="photo-vlogs-title">
        <div className="photo-vlogs-inner section-wrap">
          <figure className="photo-vlog-frame">
            <img src={images.valley.src} alt={images.valley.alt} loading="lazy" />
            <span className="photo-rec"><i aria-hidden="true" /> REC</span>
            <figcaption>
              <strong>Kamadhenarasar’s Day Dreams</strong>
              <span>Humanity is the only constant.</span>
            </figcaption>
          </figure>
          <div className="photo-vlogs-copy">
            <p className="photo-eyebrow"><span /> 01 · PERSONAL VLOGS</p>
            <h2 id="photo-vlogs-title">Life on the road,<br /><em>in his own words.</em></h2>
            <p>From the North East ride onward, Anbu has shared daily updates through his YouTube channel “Kamadhenarasar’s Day Dreams” and other social media platforms.</p>
            <ol className="photo-vlog-list">
              {vlogThemes.map((theme, index) => (
                <li key={theme.title}>
                  <span>0{index + 1}</span>
                  <div><h3>{theme.title}</h3><p>{theme.text}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="photo-travel section-wrap" id="travel" aria-labelledby="photo-travel-title">
        <div className="photo-heading">
          <div>
            <p className="photo-eyebrow"><span /> 02 · TRAVEL</p>
            <h2 id="photo-travel-title">Roads, places<br /><em>and people.</em></h2>
          </div>
          <p>Photographs from the road across India, from Tawang in Arunachal Pradesh to Kanyakumari in Tamil Nadu.</p>
        </div>
        <div className="photo-gallery">
          {travelFrames.map((frame) => (
            <figure className={`photo-frame ${frame.className}`} key={frame.caption}>
              <img src={frame.image.src} alt={frame.image.alt} loading="lazy" />
              <figcaption><strong>{frame.caption}</strong><span>{frame.place}</span></figcaption>
            </figure>
          ))}
        </div>
        <div className="photo-places">
          <p className="photo-places-label">ALONG THE WAY</p>
          <ul>
            {places.map((place) => <li key={place}>{place}</li>)}
          </ul>
        </div>
      </section>

      <section className="photo-business section-wrap" id="business" aria-labelledby="photo-business-title">
        <div className="photo-heading">
          <div>
            <p className="photo-eyebrow"><span /> 03 · OUR BUSINESS PICKS</p>
            <h2 id="photo-business-title">Picks from<br /><em>our businesses.</em></h2>
          </div>
          <p>A selection of images from across KATRM Groups. Open one to visit its business page.</p>
        </div>
        <div className="photo-picks">
          {businessPicks.map((pick, index) => (
            <Link className="photo-pick" to={pick.to} key={pick.title} aria-label={`${pick.business}: ${pick.title}`}>
              <img src={pick.image.src} alt={pick.image.alt} loading="lazy" />
              <span className="photo-pick-number">0{index + 1}</span>
              <span className="photo-pick-arrow" aria-hidden="true">↗</span>
              <div><small>{pick.business}</small><h3>{pick.title}</h3></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="photo-quote" aria-label="A line from the journey">
        <div className="section-wrap">
          <blockquote>“Humanity is the only constant.”</blockquote>
          <p>Anbu, KATRM Groups founder</p>
        </div>
      </section>

      <section className="photo-cta" aria-labelledby="photo-cta-title">
        <div className="photo-cta-inner section-wrap">
          <div>
            <p className="photo-eyebrow"><span /> SAY HELLO</p>
            <h2 id="photo-cta-title">Questions about<br /><em>our stories?</em></h2>
          </div>
          <Link className="photo-button" to={`/contact?business=${business.slug}`}>
            Get in touch <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
