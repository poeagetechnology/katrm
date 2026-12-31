/** The scroll points of the Home story, shared by the scene and the words drawn over it. */

/** From here the businesses can be chosen: all three names are fully shown. */
export const EXPLORE = 0.8;

/** The end of the scroll: the grown tree can be turned all the way round. */
export const ORBIT = 0.985;

/** The dew and soil, then eight symbolic years of growth, then "explore", then the 360° view. */
export const STOPS = [0.04, 0.27, 0.335, 0.4, 0.465, 0.53, 0.595, 0.66, 0.725, EXPLORE, ORBIT];

/** How visible the marker of business `i` is (0..1) at scroll position `p`. */
export function markerShown(p, i) {
  const from = EXPLORE - 0.07 + i * 0.015;
  const t = Math.min(1, Math.max(0, (p - from) / 0.04));
  return t * t * (3 - 2 * t);
}
