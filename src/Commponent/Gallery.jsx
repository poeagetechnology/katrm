import { useEffect, useRef } from 'react';

/** Full-screen photo viewer: arrows, swipe and Escape. `index` is null while closed. */
export default function Gallery({ photos, index, onChange }) {
  const dialog = useRef(null);
  const swipe = useRef(null);
  const open = index !== null;

  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  const move = (by) => onChange((index + by + photos.length) % photos.length);
  const photo = open ? photos[index] : null;

  return (
    <dialog
      className="gallery"
      ref={dialog}
      aria-label="Photo gallery"
      onClose={() => onChange(null)}
      onClick={(event) => event.target === dialog.current && onChange(null)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') move(1);
        if (event.key === 'ArrowLeft') move(-1);
      }}
    >
      {photo && (
        <>
          <figure
            onPointerDown={(event) => { swipe.current = event.clientX; }}
            onPointerUp={(event) => {
              const moved = swipe.current === null ? 0 : event.clientX - swipe.current;
              swipe.current = null;
              if (Math.abs(moved) > 45) move(moved < 0 ? 1 : -1);
            }}
            onPointerCancel={() => { swipe.current = null; }}
          >
            <img src={photo.src} alt={photo.alt} draggable="false" />
            <figcaption>
              <strong>{photo.title}</strong>
              <span>{photo.place}</span>
              <span>{index + 1} of {photos.length}</span>
            </figcaption>
          </figure>
          <div className="gallery-thumbs">
            {photos.map((item, i) => (
              <button type="button" key={item.title} aria-label={`Show ${item.title}`} aria-current={i === index ? 'true' : undefined} onClick={() => onChange(i)}>
                <img src={item.src} alt="" />
              </button>
            ))}
          </div>
          <button type="button" className="gallery-previous" aria-label="Previous photo" onClick={() => move(-1)}>←</button>
          <button type="button" className="gallery-next" aria-label="Next photo" onClick={() => move(1)}>→</button>
          <button type="button" className="gallery-close" onClick={() => onChange(null)}>Close</button>
        </>
      )}
    </dialog>
  );
}
