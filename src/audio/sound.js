import { useEffect, useSyncExternalStore } from 'react';
import createAmbience from './ambience';
import { CUES } from './cues';

/**
 * One soundscape for the whole site. Silent until the visitor turns it on;
 * the choice is remembered for next time.
 */
const KEY = 'katrm-sound';
const listeners = new Set();
let ambience = null;
let on = false;

const stored = () => {
  try {
    return window.localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
};

export function setSound(next) {
  if (next) {
    ambience ??= createAmbience();
    ambience.play();
  } else {
    ambience?.pause();
  }
  on = next;
  try {
    window.localStorage.setItem(KEY, next ? 'on' : 'off');
  } catch {
    // Private windows may refuse storage; the button still works.
  }
  listeners.forEach((listener) => listener());
}

/** Each page has its own balance of wind and birds, and its own effects. */
export function setSoundPage(path) {
  ambience?.setMood(path);
  if (!on) return;
  const story = { '/': 'home', '/construction': 'construction', '/sports-club-cycling': 'cycling', '/photography': 'photography' }[path];
  if (story) ambience?.prepare([...new Set(CUES[story].map((cue) => cue.sound))]);
  if (story === 'cycling') ambience?.prepare(['tyre', 'wind', 'drivetrain', 'freewheel', 'sea']);
}

/** A one-off effect, heard only while sound is on. */
export function playCue(cue) {
  if (on) ambience?.effect(cue.sound, cue);
}

/** Keeps a looping bed at `gain`; it fades by itself when no longer called. */
export function holdLoop(name, gain, rate) {
  if (on) ambience?.loop(name, gain, rate);
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSound() {
  const playing = useSyncExternalStore(subscribe, () => on);
  // Browsers only allow sound after a click or key press, so a saved "on" waits for one.
  useEffect(() => {
    if (on || !stored()) return undefined;
    const resume = (event) => {
      if (!event.target.closest?.('.sound-toggle')) setSound(true);
      stop();
    };
    const stop = () => {
      window.removeEventListener('pointerdown', resume);
      window.removeEventListener('keydown', resume);
    };
    window.addEventListener('pointerdown', resume);
    window.addEventListener('keydown', resume);
    return stop;
  }, []);
  return [playing, setSound];
}
