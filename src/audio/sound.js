import { useEffect, useSyncExternalStore } from 'react';
import createAmbience from './ambience';
import { CUES } from './cues';

/**
 * Sound belongs to the tree (home) page; every other page is silent. Every visit starts
 * with it on, and the button mutes it until the page is loaded again.
 */
const listeners = new Set();
let ambience = null;
let on = true;
let onTree = false; // the tree page is showing
let audible = false; // the browser has actually let the sound start

/** Plays or pauses to match the button and the page. */
function apply() {
  if (!on || !onTree) {
    ambience?.pause();
    return;
  }
  try {
    ambience ??= createAmbience();
    Promise.resolve(ambience.play()).then(() => { audible = true; });
    ambience.prepare([...new Set(CUES.home.map((cue) => cue.sound))]);
  } catch (error) {
    console.warn('Sound is unavailable.', error);
  }
}

export function setSound(next) {
  on = next;
  apply();
  listeners.forEach((listener) => listener());
}

/** Sound is wanted, but the browser is still holding it back for a first click or key press. */
export const soundWaiting = () => on && !audible;

export function setSoundPage(tree) {
  onTree = tree;
  apply();
}

/** A one-off effect, heard only on the tree page while sound is on. */
export function playCue(cue) {
  if (on && onTree) ambience?.effect(cue.sound, cue);
}

/** Keeps a looping bed at `gain`; it fades by itself when no longer called. */
export function holdLoop(name, gain, rate) {
  if (on && onTree) ambience?.loop(name, gain, rate);
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSound() {
  const playing = useSyncExternalStore(subscribe, () => on);
  // Start at once where the browser allows it, otherwise at the first click, tap or key press.
  useEffect(() => {
    const events = ['pointerdown', 'pointerup', 'keydown'];
    const stop = () => events.forEach((name) => window.removeEventListener(name, start));
    function start(event) {
      if (audible || !on) stop();
      // The sound button handles its own clicks.
      else if (!event?.target.closest?.('.sound-toggle')) setSound(true);
    }
    events.forEach((name) => window.addEventListener(name, start));
    start();
    return stop;
  }, []);
  return [playing, setSound];
}
