/** How the ride's scroll position maps to the road, shared by the scene, the page and the sound. */

export const ROAD_LENGTH = 460; // metres, from the start to the far end of the scene
export const SET_OFF = 0.1; // the rider waits on the line until here
export const ARRIVE = 0.95;
export const FINISH = 0.93; // the finish gantry, as a share of the road
const OVERRUN = 0.02; // how far past the gantry the ride ends
const START = 0.004;

/** How far along the road the rider is (0..1 of its length) at scroll position `p`. */
export function roadShare(p) {
  const travel = Math.min(1, Math.max(0, (p - SET_OFF) / (ARRIVE - SET_OFF))) ** 1.04;
  return START + (FINISH + OVERRUN - START) * travel;
}

/** Stretches of road (as shares) where the rider stops pedalling: the long descent, and after the line. */
export const COAST = [[0.56, 0.66], [FINISH, 1]];
export const isCoasting = (share) => COAST.some(([from, to]) => share >= from && share < to);

/** The rear tyre trails the rider by this much, so both wheels are over the line only after it. */
export const REAR_WHEEL = 0.56;
export const CLEARED = FINISH + REAR_WHEEL / ROAD_LENGTH;

/** The scroll position at which both wheels have crossed the finish. */
export const CROSSING = SET_OFF + (ARRIVE - SET_OFF) * ((CLEARED - START) / (FINISH + OVERRUN - START)) ** (1 / 1.04);
