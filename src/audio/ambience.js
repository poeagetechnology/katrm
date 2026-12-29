/**
 * The site's one soundscape: a single AudioContext with three buses (ambience, movement,
 * one-shot effects) into one master, so muting silences everything. Real recordings;
 * credits in public/assets/CREDITS.md. Must be started from a click or key press.
 * Nothing is downloaded until then.
 */
const FILES = '/assets/audio';
const BIRDS = 6;

/** How breezy and how birdy each page is. */
export const MOODS = {
  '/': { wind: 1, birds: 1 },
  '/about': { wind: 0.6, birds: 0.6 },
  '/construction': { wind: 0.55, birds: 0.7 },
  '/sports-club-cycling': { wind: 0.95, birds: 0.5 },
  '/photography': { wind: 0.06, birds: 0 }, // a quiet studio
  '/contact': { wind: 0.4, birds: 0.4 },
};
const DEFAULT_MOOD = { wind: 0.5, birds: 0.4 };

export default function createAmbience() {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const movement = context.createGain(); // loops that follow the story: tyres, air, sea
  movement.connect(master);
  const shots = context.createGain(); // one-off effects
  shots.connect(master);

  const breeze = context.createGain(); // strength of the current gust
  const page = context.createGain(); // strength of the current page
  const tone = context.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 5200;
  breeze.connect(tone).connect(page).connect(master);

  let mood = DEFAULT_MOOD;
  let started = false;
  let wanted = false;
  let disposed = false;
  const timers = new Set();
  const later = (action, delay) => {
    const id = setTimeout(() => { timers.delete(id); action(); }, delay);
    timers.add(id);
  };

  const clips = new Map(); // name → decoded buffer, or the promise of one
  const loops = new Map();
  const fx = (name) => {
    if (!clips.has(name)) {
      const loading = fetchClip(`fx/${name}`)
        .then((buffer) => { clips.set(name, buffer); return buffer; })
        .catch((error) => { console.warn('Sound effect unavailable.', error); return null; });
      clips.set(name, loading);
    }
    const clip = clips.get(name);
    return clip instanceof Promise ? null : clip;
  };
  let calls = null;

  const fetchClip = async (name) => {
    const response = await fetch(`${FILES}/${name}.wav`);
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return context.decodeAudioData(await response.arrayBuffer());
  };

  /** Two copies of the loop at different speeds, so the pattern never lines up with itself. */
  function rustle(buffer) {
    [[1, 0, 0.62], [0.83, 0.45, 0.45]].forEach(([rate, offset, level]) => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = rate;
      const gain = context.createGain();
      gain.gain.value = level;
      source.connect(gain).connect(breeze);
      source.start(0, buffer.duration * offset);
    });
  }

  function gust() {
    const strength = Math.random();
    const now = context.currentTime;
    const glide = 1.2 + Math.random() * 1.8;
    breeze.gain.setTargetAtTime(0.45 + strength * 0.75, now, glide);
    tone.frequency.setTargetAtTime(2800 + strength * 5200, now, glide);
    later(gust, 2400 + Math.random() * 3800);
  }

  function sing(calls) {
    if (context.state === 'running' && mood.birds > 0) {
      const pan = context.createStereoPanner();
      pan.pan.value = Math.random() * 1.6 - 0.8;
      const gain = context.createGain();
      gain.gain.value = (0.12 + Math.random() * 0.2) * mood.birds;
      pan.connect(gain).connect(master);
      let at = context.currentTime + 0.05;
      const count = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i += 1) {
        const source = context.createBufferSource();
        source.buffer = calls[Math.floor(Math.random() * calls.length)];
        source.playbackRate.value = 0.94 + Math.random() * 0.12;
        source.connect(pan);
        source.start(at);
        at += source.buffer.duration * 0.8 + Math.random() * 0.22;
      }
      later(() => gain.disconnect(), 4000);
    }
    // Quieter pages also leave longer silences.
    later(() => sing(calls), (2500 + Math.random() * 7500) / Math.max(0.35, mood.birds));
  }

  async function load() {
    try {
      const leaves = await fetchClip('leaves');
      if (disposed) return;
      rustle(leaves);
      gust();
      calls = await Promise.all(Array.from({ length: BIRDS }, (_, i) => fetchClip(`sparrow-${i + 1}`)));
      if (!disposed) later(() => sing(calls), 900);
    } catch (error) {
      console.warn('Ambient sound is unavailable.', error);
    }
  }

  const setMood = (path) => {
    mood = MOODS[path] || DEFAULT_MOOD;
    page.gain.setTargetAtTime(mood.wind, context.currentTime, 0.6);
  };
  setMood(window.location.pathname);

  const onVisibility = () => {
    if (document.hidden) context.suspend();
    else if (wanted) context.resume();
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    setMood,
    async play() {
      wanted = true;
      await context.resume();
      if (!started) {
        started = true;
        load();
      }
      master.gain.setTargetAtTime(0.8, context.currentTime, 0.9);
    },
    /** Downloads a page's effects ahead of the moment they are needed. */
    prepare(names) {
      names.filter((name) => name !== 'bird').forEach(fx);
    },
    /**
     * Plays one effect now. A clip that has not arrived yet is skipped, never played late.
     * `pass: [from, to]` moves it across the stereo field.
     */
    effect(name, { gain = 1, rate = 1, pan = 0, pass } = {}) {
      if (!wanted || context.state !== 'running') return;
      const buffer = name === 'bird' ? calls?.[Math.floor(Math.random() * calls.length)] : fx(name);
      if (!buffer) return;
      const now = context.currentTime;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const level = context.createGain();
      level.gain.value = gain;
      const side = context.createStereoPanner();
      side.pan.value = pass ? pass[0] : pan;
      if (pass) side.pan.linearRampToValueAtTime(pass[1], now + Math.max(0.4, buffer.duration));
      source.connect(level).connect(side).connect(shots);
      source.start();
      source.onended = () => side.disconnect();
    },
    /**
     * A looping bed whose level follows the story. Call it every frame: when the calls stop
     * (scrolling stopped, scene off screen, page left) it fades out by itself.
     */
    loop(name, gain, rate = 1) {
      if (!wanted || context.state !== 'running') return;
      let loop = loops.get(name);
      if (!loop) {
        const buffer = gain > 0.01 ? fx(name) : null;
        if (!buffer) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const level = context.createGain();
        level.gain.value = 0;
        source.connect(level).connect(movement);
        source.start(0, Math.random() * buffer.duration);
        loop = { source, level };
        loops.set(name, loop);
      }
      const now = context.currentTime;
      loop.level.gain.cancelScheduledValues(now);
      loop.level.gain.setTargetAtTime(gain, now, 0.18);
      loop.level.gain.setTargetAtTime(0, now + 0.3, 0.25);
      loop.source.playbackRate.setTargetAtTime(rate, now, 0.2);
    },
    pause() {
      wanted = false;
      master.gain.setTargetAtTime(0, context.currentTime, 0.25);
      later(() => { if (!wanted) context.suspend(); }, 1200);
    },
    dispose() {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibility);
      timers.forEach(clearTimeout);
      context.close();
    },
  };
}
