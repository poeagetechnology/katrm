import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ScrollStage from '../three/ScrollStage';
import Gallery from '../Commponent/Gallery';
import anbuRiding from '../Asset/journey/anbu-riding.jpg';
import anbuValley from '../Asset/journey/anbu-valley.jpg';
import bikeFront from '../Asset/journey/bike-front.jpg';
import bikeSnow from '../Asset/journey/bike-snow.jpg';
import tawangStart from '../Asset/journey/tawang-start.jpg';
import vintageHome from '../Asset/construction/vintage-home.jpg';
import smartHome from '../Asset/construction/smart-home.jpg';
import commercialResidency from '../Asset/construction/commercial-residency.jpg';

const unsplash = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1100&q=85`;

const images = {
  tawang: { src: tawangStart, alt: 'Anbu with his bicycle at the Welcome to Tawang gate' },
  valley: { src: anbuValley, alt: 'Anbu with his loaded bicycle in front of a green mountain valley' },
  snow: { src: bikeSnow, alt: 'Anbu’s bicycle lying on snow-covered ground' },
  front: { src: bikeFront, alt: 'The front wheel and fork of Anbu’s bicycle on a forest track' },
  riding: { src: anbuRiding, alt: 'Anbu leaning into a bend on his mountain bike' },
};

// Every photo on the film roll. Add more here and the roll gets longer.
const filmRoll = [
  { ...images.tawang, title: 'Welcome to Tawang', place: 'Travel, Arunachal Pradesh' },
  { ...images.valley, title: 'A valley stop on the ride', place: 'Travel, on the road' },
  { ...images.snow, title: 'Snow on the route', place: 'Travel, on the road' },
  { ...images.front, title: 'The road companion', place: 'Travel, on the road' },
  { ...images.riding, title: 'On the saddle', place: 'Sports Club & Cycling' },
  { src: vintageHome, alt: 'Vintage home with a dark gabled roof, warm lighting and landscaped garden', title: 'Vintage home', place: 'Construction' },
  { src: smartHome, alt: 'Modern smart villa with large glass windows and a swimming pool', title: 'Smart home', place: 'Construction' },
  { src: commercialResidency, alt: 'Modern commercial skyscrapers viewed from below', title: 'Commercial & residency', place: 'Construction' },
];
const loadCamera = () => import('../three/cameraScene');
// These match TIMELINE in cameraScene.js: lens, open back, film, then one stop per photograph.
const INTRO_STOPS = [0.07, 0.36, 0.56];
const FIRST_PHOTO = 0.7;
const GALLERY_END = 0.84;
const stopFor = (i) => FIRST_PHOTO + 0.02 + ((i - 0.5) / Math.max(1, filmRoll.length - 1)) * (GALLERY_END - FIRST_PHOTO - 0.02);
const photoStops = [...INTRO_STOPS, FIRST_PHOTO, ...filmRoll.slice(1).map((_, i) => stopFor(i + 1)), 0.87];
const BEFORE_PHOTOS = INTRO_STOPS.length;
const chapters = [
  { title: 'The lens', text: 'Glass, aperture and focus.' },
  { title: 'Open the back', text: 'A hinged door, a chamber and a roll.' },
  { title: 'The film', text: 'Out of the cartridge, frame by frame.' },
];

/** The camera story, its captions and the ways to move through the photographs. */
function Story({ step, still, goTo, onOpen }) {
  const drag = useRef(null);
  const frame = Math.min(filmRoll.length - 1, step - BEFORE_PHOTOS - 1);
  const exhibition = step > BEFORE_PHOTOS + filmRoll.length;
  const show = (i) => goTo(i <= 0 ? FIRST_PHOTO + 0.02 : stopFor(i) + 0.008);

  // Dragging sideways over the photographs moves through them.
  useEffect(() => {
    const stage = document.querySelector('.photo-stage .stage-canvas');
    if (!stage) return undefined;
    const down = (event) => { drag.current = event.clientX; };
    const move = (event) => {
      if (drag.current === null || !event.buttons) return;
      window.scrollBy({ top: (drag.current - event.clientX) * 3, behavior: 'instant' });
      drag.current = event.clientX;
    };
    const up = () => { drag.current = null; };
    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  if (still) {
    return <button type="button" className="button photo-open" onClick={() => onOpen(0)}>Open gallery</button>;
  }
  return (
    <>
      <img className="photo-flash" src={filmRoll[0].src} alt="" aria-hidden="true" />
      {step === 0 && <p className="scroll-hint">Scroll to open the camera</p>}
      {chapters.map((chapter, i) => (
        <div className={`photo-caption${step === i + 1 ? ' is-on' : ''}`} key={chapter.title} aria-hidden={step !== i + 1}>
          <strong>{chapter.title}</strong>
          <span>{chapter.text}</span>
        </div>
      ))}
      {filmRoll.map((photo, i) => (
        <div className={`photo-caption${!exhibition && frame === i ? ' is-on' : ''}`} key={photo.title}>
          <em>{String(i + 1).padStart(2, '0')} / {String(filmRoll.length).padStart(2, '0')}</em>
          <strong>{photo.title}</strong>
          <span>{photo.place}</span>
          <button type="button" className="text-button" onClick={() => onOpen(i)}>Open gallery</button>
        </div>
      ))}
      {frame >= 0 && !exhibition && (
        <div className="photo-arrows">
          <button type="button" aria-label="Previous photograph" disabled={frame === 0} onClick={() => show(frame - 1)}>←</button>
          <button type="button" aria-label="Next photograph" onClick={() => (frame === filmRoll.length - 1 ? goTo(0.99) : show(frame + 1))}>→</button>
        </div>
      )}
      {exhibition && <p className="photo-exhibit">The exhibition. Select any print to see it full size.</p>}
      {frame < 0 && (
        <button type="button" className="stage-skip text-button" onClick={() => show(0)}>Skip to the photographs</button>
      )}
    </>
  );
}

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
  const [openPhoto, setOpenPhoto] = useState(null);
  return (
    <div className="photo-page">
      <ScrollStage
        className="photo-stage"
        aria-labelledby="photo-title"
        load={loadCamera}
        sound="photography"
        screens={13}
        stops={photoStops}
        poster="/stills/photography.webp"
        sceneOptions={{ photos: filmRoll, onPick: setOpenPhoto }}
      >
        {(stage) => (
          <>
            <div className={`photo-intro${stage.step > 0 ? ' is-gone' : ''}`}>
              <p className="eyebrow">Through the lens</p>
              <h1 id="photo-title">{business.heading} <em>{business.highlight}</em></h1>
              <p>Stories, journeys and moments through our lens.</p>
            </div>
            <Story {...stage} onOpen={setOpenPhoto} />
          </>
        )}
      </ScrollStage>
      <Gallery photos={filmRoll} index={openPhoto} onChange={setOpenPhoto} />

      <section className="photo-directory section-wrap" aria-label="About KATRM Photography">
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
