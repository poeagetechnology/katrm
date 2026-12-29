import { expect, test } from 'vitest';
import { CUES, createCueTracker } from './cues';
import { CROSSING } from '../three/rideTimeline';

/** Scrolls smoothly from `from` to `to` and returns the ids that sounded. */
function scroll(tracker, from, to, clock) {
  const heard = [];
  const steps = Math.ceil(Math.abs(to - from) / 0.004);
  for (let i = 1; i <= steps; i += 1) {
    const p = from + ((to - from) * i) / steps;
    clock.now += 0.05;
    heard.push(...tracker.update(p, p, clock.now).map((cue) => cue.id));
  }
  return heard;
}

const story = () => {
  const tracker = createCueTracker(CUES.cycling);
  const clock = { now: 0 };
  tracker.update(0, 0, 0);
  return { tracker, clock };
};

test('the finish bell sounds once, when both wheels have crossed', () => {
  const { tracker, clock } = story();
  expect(scroll(tracker, 0, CROSSING - 0.003, clock)).toEqual([]);
  expect(scroll(tracker, CROSSING - 0.003, 1, clock)).toEqual(['finish']);
});

test('rewinding is silent, a small wobble does not repeat, a full rewind rearms', () => {
  const { tracker, clock } = story();
  scroll(tracker, 0, 1, clock);
  expect(scroll(tracker, 1, CROSSING - 0.01, clock)).toEqual([]);
  expect(scroll(tracker, CROSSING - 0.01, 1, clock)).toEqual([]);
  expect(scroll(tracker, 1, 0.5, clock)).toEqual([]);
  expect(scroll(tracker, 0.5, 1, clock)).toEqual(['finish']);
});

test('jumps and restored scroll positions do not burst', () => {
  const restored = createCueTracker(CUES.photography);
  expect(restored.update(0.9, 0.9, 1)).toEqual([]);
  expect(scroll(restored, 0.9, 0.92, { now: 1 })).toEqual([]);

  const jumped = createCueTracker(CUES.photography);
  jumped.update(0, 0, 0);
  expect(jumped.update(0.5, 0.95, 1)).toEqual([]); // still catching up with a jump
  expect(jumped.update(0.8, 0.95, 2)).toEqual([]);
});

test('every cue names a sound and a moment inside the story', () => {
  Object.values(CUES).flat().forEach((cue) => {
    expect(cue.sound).toBeTruthy();
    expect(cue.at).toBeGreaterThan(0);
    expect(cue.at).toBeLessThan(1);
  });
});
