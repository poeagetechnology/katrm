import { useState } from 'react';

/** The same view of the plot, before and after. Drag, touch or use the arrow keys. */
export default function BeforeAfter() {
  const [split, setSplit] = useState(50);
  return (
    <section className="compare wrap" aria-labelledby="compare-title">
      <div className="head">
        <div>
          <p className="eyebrow">Same land, same view</p>
          <h2 id="compare-title">Before <em>and after.</em></h2>
        </div>
        <p>Drag the divider to see the empty plot become a finished home. This is an illustration drawn in 3D, not a completed KATRM project.</p>
      </div>
      <div className="compare-frame" style={{ '--split': `${split}%` }}>
        <img src="/stills/construction-after.webp" alt="Illustration of a finished two-storey home with a garden on the plot" loading="lazy" />
        <img className="compare-before" src="/stills/construction-before.webp" alt="Illustration of the same plot before any building work" loading="lazy" />
        <span className="compare-label compare-label-before">Before</span>
        <span className="compare-label compare-label-after">After</span>
        <span className="compare-line" aria-hidden="true"><i>‹ ›</i></span>
        <input
          type="range"
          min="0"
          max="100"
          value={split}
          aria-label="Move the divider between before and after"
          onChange={(event) => setSplit(Number(event.target.value))}
        />
      </div>
      <button type="button" className="text-button compare-replay" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Replay construction</button>
    </section>
  );
}
