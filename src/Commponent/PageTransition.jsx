import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const EVENT = 'katrm:transition';
const calm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Link click handler that plays the matching transition before opening `to`. */
export function transitionClick(to, kind, before) {
  return (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || calm()) return;
    event.preventDefault();
    before?.();
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { to, kind } }));
  };
}

// Each drawing echoes the place it leads to.
const drawings = {
  // A branch straightening into a surveyor's lines around a plot.
  survey: ['M-20 620 C 240 600 300 470 520 480 L 940 480 L 940 260 L 520 260 L 520 700', 'M520 480 L 380 560 L 800 560 L 940 480', 'M480 260 H 980 M 480 250 v20 M 980 250 v20'],
  // A branch bending into a road that runs to the horizon.
  road: ['M-40 760 C 420 700 260 520 640 470 S 760 330 720 250', 'M300 820 C 760 720 520 560 800 480 S 790 330 735 250', 'M130 790 C 590 710 390 540 720 475 S 775 330 727 250'],
  // A leaf framed in a viewfinder.
  viewfinder: ['M720 230 C 850 330 850 470 720 590 C 590 470 590 330 720 230 Z M720 230 V 640', 'M470 250 V 180 H 560 M880 180 H 970 V 250 M970 570 V 640 H 880 M560 640 H 470 V 570', 'M720 320 l 70 -40 M720 380 l 90 -40 M720 440 l 80 -35 M720 320 l -70 -40 M720 380 l -90 -40 M720 440 l -80 -35'],
};

export default function PageTransition() {
  const navigate = useNavigate();
  const [state, setState] = useState(null);
  const timers = useRef([]);
  // `navigate` changes with every route, which must not cancel a transition half way.
  const go = useRef(navigate);
  go.current = navigate;

  useEffect(() => {
    const start = ({ detail }) => {
      timers.current.forEach(clearTimeout);
      setState(detail);
      // The veil's own animation (base.css) fades it out on time even while a scene is loading.
      timers.current = [
        setTimeout(() => go.current(detail.to), 420),
        setTimeout(() => setState(null), 1150),
      ];
    };
    window.addEventListener(EVENT, start);
    return () => {
      window.removeEventListener(EVENT, start);
      timers.current.forEach(clearTimeout);
    };
  }, []);

  if (!state) return null;
  return (
    <div className="page-transition" key={state.to} aria-hidden="true">
      <svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice">
        {drawings[state.kind].map((d) => <path key={d} d={d} pathLength="1" />)}
      </svg>
    </div>
  );
}
