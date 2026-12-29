/**
 * Which sound belongs to which moment of each story, in the same scroll progress (0..1)
 * that draws the picture. Sounds fire only while the story moves forward.
 */
import { CROSSING } from '../three/rideTimeline';

export const CUES = {
  home: [
    { id: 'drop', at: 0.19, sound: 'soil', gain: 0.9 }, // the drop reaches the soil
    { id: 'bird-1', at: 0.56, sound: 'bird', gain: 0.35, pass: [-0.8, 0.5] },
    { id: 'bird-2', at: 0.8, sound: 'bird', gain: 0.3, pass: [0.8, -0.4] },
  ],
  construction: [
    { id: 'dig-1', at: 0.12, sound: 'gravel', gain: 0.55, pan: -0.3 },
    { id: 'dig-2', at: 0.17, sound: 'gravel', gain: 0.45, pan: 0.3, rate: 0.9 },
    { id: 'rebar-1', at: 0.235, sound: 'clink', gain: 0.35, pan: -0.2 },
    { id: 'rebar-2', at: 0.275, sound: 'clink', gain: 0.28, pan: 0.25, rate: 1.12 },
    { id: 'brick-1', at: 0.5, sound: 'stone-1', gain: 0.5, pan: -0.25 },
    { id: 'brick-2', at: 0.64, sound: 'stone-2', gain: 0.45, pan: 0.2 },
    { id: 'frame-1', at: 0.785, sound: 'wood-1', gain: 0.45, pan: -0.15 },
    { id: 'frame-2', at: 0.86, sound: 'wood-2', gain: 0.35, pan: 0.2 },
  ],
  cycling: [
    { id: 'finish', at: CROSSING, sound: 'bell', gain: 0.7 },
  ],
  photography: [
    { id: 'focus-1', at: 0.015, sound: 'focus', gain: 0.6 },
    { id: 'focus-2', at: 0.06, sound: 'focus', gain: 0.5, rate: 0.85 },
    { id: 'iris', at: 0.125, sound: 'tick', gain: 0.6, rate: 1.3 },
    { id: 'exposure', at: 0.357, sound: 'shutter', gain: 0.9 }, // the print flashes up
    { id: 'latch', at: 0.39, sound: 'latch', gain: 0.6 },
    { id: 'door', at: 0.41, sound: 'hinge', gain: 0.7 },
    // One soft tick as each photograph passes the gate.
    ...Array.from({ length: 8 }, (_, i) => ({ id: `frame-${i + 1}`, at: 0.715 + i * 0.0175, sound: 'tick', gain: 0.35, rate: 0.75 })),
    { id: 'print-1', at: 0.87, sound: 'paper-1', gain: 0.6 },
    { id: 'print-2', at: 0.965, sound: 'paper-2', gain: 0.6 },
  ],
};

/** How far the story must go back before a sound may play again. */
export const REARM = 0.02;
/** A larger gap between where the page is and what is drawn means a jump, not a scroll. */
export const JUMP = 0.06;

/**
 * Turns displayed progress into the sounds to play. `update(p, target, now)` returns the
 * cues that were just crossed going forward. Rewinding, jumping ahead, reloading and
 * restoring a scroll position are all silent.
 */
export function createCueTracker(cues, cooldown = 0.3) {
  let armed = null;
  const played = new Map();
  return {
    update(p, target, now) {
      if (!armed) {
        armed = new Map(cues.map((cue) => [cue.id, p < cue.at]));
        return [];
      }
      const jumping = Math.abs(target - p) > JUMP;
      return cues.filter((cue) => {
        if (p < cue.at - REARM) {
          armed.set(cue.id, true);
          return false;
        }
        if (!armed.get(cue.id) || p < cue.at) return false;
        armed.set(cue.id, false);
        if (jumping || now - (played.get(cue.id) ?? -Infinity) < cooldown) return false;
        played.set(cue.id, now);
        return true;
      });
    },
  };
}
