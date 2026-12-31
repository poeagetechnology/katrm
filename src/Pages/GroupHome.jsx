import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ScrollStage from '../three/ScrollStage';
import { transitionClick } from '../Commponent/PageTransition';
import { STOPS } from '../three/treeTimeline';
import vintageHome from '../Asset/construction/vintage-home.jpg';
import anbuRiding from '../Asset/journey/anbu-riding.jpg';
import anbuValley from '../Asset/journey/anbu-valley.jpg';

const loadTree = () => import('../three/treeScene');

// Order matches the tree's first three limbs.
const branches = [
  { name: 'Construction', note: 'Homes, buildings, tenders', to: '/construction', image: vintageHome, kind: 'survey' },
  { name: 'Sports Club & Cycling', note: 'Tawang to Kanyakumari', to: '/sports-club-cycling', image: anbuRiding, kind: 'road' },
  { name: 'Photography', note: 'Vlogs, travel, our picks', to: '/photography', image: anbuValley, kind: 'viewfinder' },
];
const YEARS = 8;
/** Keeps the markers on their branches, inside the screen and clear of each other. */
function placeMarkers(links, dots, points, size, circling) {
  const phone = size.width < 760;
  dots.forEach((dot, i) => {
    if (!dot) return;
    const point = points[i];
    dot.style.transform = `translate(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px)`;
    dot.style.opacity = phone ? point.shown.toFixed(2) : 0;
  });

  const placed = points
    .map((point, i) => ({ ...point, element: links[i] }))
    .filter(({ element }) => element)
    .sort((a, b) => a.y - b.y);
  // In the 360° view the names are docked under the tree (see stage.css).
  if (phone || circling) {
    placed.forEach(({ element }) => element.removeAttribute('style'));
    return;
  }
  placed.forEach((item, i) => {
    item.y = Math.max(item.y, i ? placed[i - 1].y + 84 : 130);
  });
  for (let i = placed.length - 1; i >= 0; i -= 1) {
    placed[i].y = Math.min(placed[i].y, i === placed.length - 1 ? size.height - 170 : placed[i + 1].y - 84);
  }
  placed.forEach(({ element, x, y, shown, behind }) => {
    const side = x < size.width * 0.55 ? 'left' : 'right';
    const reach = element.firstElementChild.offsetWidth + 70;
    const left = side === 'left'
      ? Math.min(size.width - 24, Math.max(reach, x))
      : Math.max(24, Math.min(size.width - reach, x));
    element.dataset.side = side;
    element.style.transform = `translate(${left.toFixed(1)}px, ${y.toFixed(1)}px)`;
    element.style.opacity = (shown * (behind ? 0.7 : 1)).toFixed(2);
    element.style.visibility = shown > 0.3 ? 'visible' : 'hidden';
  });
}

export default function GroupHome() {
  const links = useRef([]);
  const dots = useRef([]);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);

  useEffect(() => () => { readyRef.current = false; }, []);

  return (
    <ScrollStage
      className="tree-stage"
      aria-labelledby="landing-title"
      load={loadTree}
      sound="home"
      screens={11}
      stops={STOPS}
      poster="/stills/tree.webp"
      remember="home"
      sceneOptions={{
        onAnchors: (points, size, circling) => {
          if (!readyRef.current) {
            readyRef.current = true;
            setReady(true);
          }
          placeMarkers(links.current, dots.current, points, size, circling);
        },
      }}
    >
      {({ step, still, goTo, world }) => {
        const year = Math.min(Math.max(0, step - 1), YEARS);
        const exploring = step > YEARS + 1;
        const circling = step >= STOPS.length;
        return (
          <>
            <div className={`tree-intro${step > 0 ? ' is-gone' : ''}`}>
              <p className="eyebrow">Erode, Tamil Nadu</p>
              <h1 id="landing-title" className="story-visually-hidden">Rooted in Purpose.</h1>
              <p className="tree-line">One vision. Three branches. A growing legacy.</p>
              <p className="tree-tagline">Trust the process.</p>
            </div>

            <nav className={`branches${exploring ? ' is-exploring' : ''}${ready ? '' : ' is-waiting'}`} aria-label="KATRM businesses">
              {branches.map((branch, i) => (
                <Link
                  key={branch.to}
                  to={branch.to}
                  className="branch"
                  ref={(element) => { links.current[i] = element; }}
                  onPointerEnter={() => world.current?.hover(i)}
                  onPointerLeave={() => world.current?.hover(-1)}
                  onFocus={() => world.current?.hover(i)}
                  onBlur={() => world.current?.hover(-1)}
                  onClick={transitionClick(branch.to, branch.kind, () => world.current?.focus(i))}
                >
                  <span className="branch-card">
                    <img src={branch.image} alt="" loading="lazy" />
                    <span className="branch-number">0{i + 1}</span>
                    <span className="branch-name">{branch.name}</span>
                    <span className="branch-arrow" aria-hidden="true">→</span>
                    <small>{branch.note}</small>
                  </span>
                </Link>
              ))}
            </nav>

            {!still && (
              <>
                {branches.map((branch, i) => (
                  <span className="branch-dot" aria-hidden="true" key={branch.to} ref={(element) => { dots.current[i] = element; }}>
                    <i>0{i + 1}</i>
                  </span>
                ))}

                <div className="tree-year">
                  {/* Symbolic years of growth: no starting date is claimed. */}
                  <span>{year === 0 ? 'Planting' : <>Year <strong>{String(year).padStart(2, '0')}</strong> / {String(YEARS).padStart(2, '0')}</>}</span>
                  <i aria-hidden="true" />
                </div>

                {circling && <p className="orbit-hint">360° view · drag to turn</p>}

                <p className={`scroll-hint${step > 0 ? ' is-gone' : ''}`}>Scroll to grow</p>

                <div className="tree-controls">
                  {exploring ? (
                    <button type="button" className="text-button" onClick={() => goTo(0)}>Replay journey</button>
                  ) : (
                    <button type="button" className="text-button" onClick={() => goTo(0.94)}>Explore businesses</button>
                  )}
                </div>
              </>
            )}
          </>
        );
      }}
    </ScrollStage>
  );
}
