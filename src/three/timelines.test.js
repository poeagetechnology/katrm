import { expect, test } from 'vitest';
import { CLEARED, CROSSING, FINISH, ROAD_LENGTH, REAR_WHEEL, isCoasting, roadShare } from './rideTimeline';
import { EXPLORE, STOPS, markerShown } from './treeTimeline';

test('all three business markers are fully visible where Explore and Replay stop', () => {
  expect(STOPS.at(-1)).toBe(EXPLORE);
  [0, 1, 2].forEach((i) => expect(markerShown(EXPLORE, i)).toBeCloseTo(1));
});

test('the finish is reached only when the rear wheel is past the line', () => {
  expect(roadShare(CROSSING)).toBeCloseTo(CLEARED, 6);
  expect((roadShare(CROSSING) - FINISH) * ROAD_LENGTH).toBeCloseTo(REAR_WHEEL, 3);
});

test('the rider freewheels down the long descent and after the line', () => {
  expect(isCoasting(0.3)).toBe(false);
  expect(isCoasting(0.6)).toBe(true);
  expect(isCoasting(CLEARED)).toBe(true);
});
