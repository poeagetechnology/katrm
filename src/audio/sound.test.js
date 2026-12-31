import { beforeEach, expect, test, vi } from 'vitest';
import createAmbience from './ambience';
import { holdLoop, playCue, setSound, setSoundPage } from './sound';

const engine = { play: vi.fn(), effect: vi.fn(), pause: vi.fn(), loop: vi.fn(), prepare: vi.fn(), setMood: vi.fn() };
vi.mock('./ambience', () => ({ default: vi.fn(() => engine) }));

beforeEach(() => vi.clearAllMocks());

test('plays nothing, and creates no audio, until sound is turned on', () => {
  playCue({ sound: 'shutter' });
  holdLoop('tyre', 1);
  expect(createAmbience).not.toHaveBeenCalled();
  expect(engine.effect).not.toHaveBeenCalled();
});

test('muting silences effects and loops, and one engine is reused', () => {
  setSoundPage(true);
  setSound(true);
  playCue({ sound: 'shutter' });
  setSound(false);
  playCue({ sound: 'shutter' });
  holdLoop('tyre', 1);
  setSound(true);
  setSound(false);
  expect(engine.effect).toHaveBeenCalledTimes(1);
  expect(engine.effect).toHaveBeenCalledWith('shutter', { sound: 'shutter' });
  expect(engine.pause).toHaveBeenCalledTimes(2);
  expect(engine.loop).not.toHaveBeenCalled();
  expect(createAmbience).toHaveBeenCalledTimes(1); // switching off and on again makes no second one
});

test('is silent away from the tree page', () => {
  setSoundPage(false);
  setSound(true);
  playCue({ sound: 'shutter' });
  holdLoop('tyre', 1);
  expect(engine.play).not.toHaveBeenCalled();
  expect(engine.effect).not.toHaveBeenCalled();
  expect(engine.loop).not.toHaveBeenCalled();
});
