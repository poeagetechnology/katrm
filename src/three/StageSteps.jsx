/** The caption for the current step, plus a progress bar naming every step. */
export default function StageSteps({ steps, stops, step, goTo, label }) {
  return (
    <>
      <div className="stage-captions" aria-live="polite">
        {steps.map((item, i) => (
          <div className={`stage-caption${step === i + 1 ? ' is-on' : ''}`} key={item.title} aria-hidden={step !== i + 1}>
            {item.kicker && <span>{item.kicker}</span>}
            <strong>{item.title}</strong>
            <p>{item.text}</p>
          </div>
        ))}
      </div>
      <nav className="stage-steps" aria-label={label}>
        {steps.map((item, i) => {
          const end = stops[i + 1] ?? 1;
          return (
            <button
              type="button"
              key={item.title}
              aria-current={step === i + 1 ? 'step' : undefined}
              onClick={() => goTo(stops[i] + (end - stops[i]) * 0.85)}
              style={{ '--from': stops[i], '--to': end }}
            >
              <i />
              <span>{item.short || item.title}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
