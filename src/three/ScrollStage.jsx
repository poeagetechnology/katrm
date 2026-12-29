import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import createStorySound from '../audio/storySound';

// Scroll progress of stages marked `remember`, kept while the visitor browses the site.
const remembered = new Map();

const prefersLessMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function supports3d() {
  if (!window.WebGL2RenderingContext) return false;
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

function deviceQuality() {
  const small = window.innerWidth < 820 || window.matchMedia?.('(pointer: coarse)').matches;
  return small || (navigator.hardwareConcurrency || 4) <= 4 ? 'low' : 'high';
}

/**
 * A tall section whose content stays pinned to the screen while scrolling
 * drives a 3D scene from 0 to 1.
 *
 * - `load`   imports a scene module (its default export builds the scene)
 * - `stops`  progress values at which `step` moves to the next number
 * - `behind` content drawn behind the 3D scene
 * - `sound`  name of the story's cue sheet (see audio/cues.js)
 * - children receive { step, still, ready, world, goTo }
 *
 * Without WebGL the section is one screen tall and shows `poster`.
 */
export default function ScrollStage({ load, screens, stops, poster, className, sceneOptions, behind, children, remember, sound, ...sectionProps }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const optionsRef = useRef(sceneOptions);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState('loading');

  // The header is transparent over the scene and solid after it (see styles/base.css).
  useLayoutEffect(() => {
    const root = document.documentElement;
    const mark = () => {
      const box = sectionRef.current?.getBoundingClientRect();
      if (!box) return;
      root.dataset.stage = box.bottom > 90 ? 'active' : 'past';
      if (remember) remembered.set(remember, window.scrollY);
    };
    const back = remember && remembered.get(remember);
    if (back) window.scrollTo({ top: back, behavior: 'instant' });
    root.dataset.stage = 'active';
    window.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    return () => {
      window.removeEventListener('scroll', mark);
      window.removeEventListener('resize', mark);
      delete root.dataset.stage;
    };
  }, [remember]);

  useEffect(() => {
    const section = sectionRef.current;
    const heard = sound ? createStorySound(sound) : null;
    const settle = (progress, target) => {
      if (target !== undefined) heard?.(progress, target);
      section.style.setProperty('--p', progress.toFixed(4));
      setStep(stops.filter((stop) => progress >= stop).length);
    };
    if (!supports3d()) {
      setMode('still');
      settle(1);
      return undefined;
    }

    let running;
    let cancelled = false;
    const getTarget = () => {
      const box = section.getBoundingClientRect();
      return Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)));
    };
    const isVisible = () => {
      const box = section.getBoundingClientRect();
      return !document.hidden && box.bottom > 0 && box.top < window.innerHeight;
    };

    Promise.all([load(), import('./runScene')])
      .then(([scene, { default: runScene }]) => {
        if (cancelled) return;
        return runScene({
          canvas: canvasRef.current,
          create: scene.default,
          options: { quality: deviceQuality(), calm: prefersLessMotion(), ...optionsRef.current },
          getTarget,
          isVisible,
          onFrame: settle,
        }).then((started) => {
          // The visitor may have left while textures were loading.
          if (cancelled) {
            started.dispose();
            return;
          }
          running = started;
          worldRef.current = started.world;
          setMode('live');
        });
      })
      .catch((error) => {
        console.error('3D scene could not start', error);
        if (cancelled) return;
        setMode('still');
        settle(1);
      });

    return () => {
      cancelled = true;
      worldRef.current = null;
      running?.dispose();
    };
    // The scene is built once per visit to the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (progress) => {
    const section = sectionRef.current;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + progress * (section.offsetHeight - window.innerHeight),
      behavior: prefersLessMotion() ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      {...sectionProps}
      ref={sectionRef}
      className={`stage ${className} is-${mode}`}
      style={{ '--screens': screens }}
      data-step={step}
    >
      <div className="stage-pin">
        {poster && <img className="stage-poster" src={poster} alt="" aria-hidden="true" />}
        {behind}
        {mode !== 'still' && <canvas className="stage-canvas" ref={canvasRef} aria-hidden="true" />}
        {children({ step, still: mode === 'still', ready: mode === 'live', world: worldRef, goTo })}
      </div>
    </section>
  );
}
