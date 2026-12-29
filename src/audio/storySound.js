/**
 * Ties one page's story to its sounds. The returned function is called with the progress
 * on screen every frame, so picture and sound cannot drift apart.
 */
import { CUES, createCueTracker } from './cues';
import { holdLoop, playCue } from './sound';
import { isCoasting, roadShare } from '../three/rideTimeline';

const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export default function createStorySound(story) {
  const tracker = createCueTracker(CUES[story] ?? []);
  let previous = null;
  return (p, target, now = performance.now() / 1000) => {
    tracker.update(p, target, now).forEach(playCue);
    if (story !== 'cycling') return;

    // Road, air and transmission follow how fast the rider is actually moving on screen.
    const share = roadShare(p);
    const elapsed = previous ? Math.max(0.001, now - previous.now) : 0;
    const speed = previous && elapsed < 0.25 ? Math.abs(share - previous.share) / elapsed : 0;
    previous = { share, now };
    const moving = Math.min(1, speed / 0.09);
    const coasting = isCoasting(share);
    if (moving > 0.03) {
      holdLoop('tyre', 0.42 * moving, 0.75 + 0.5 * moving);
      holdLoop('wind', 0.5 * moving * moving, 0.9 + 0.3 * moving);
      holdLoop(coasting ? 'freewheel' : 'drivetrain', (coasting ? 0.32 : 0.2) * moving, 0.7 + 0.6 * moving);
    }
    // The sea is heard as the coast comes into view, moving or not.
    const coast = smooth(0.76, 0.95, share);
    if (coast > 0) holdLoop('sea', 0.34 * coast);
  };
}
