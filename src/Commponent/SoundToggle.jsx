import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { setSoundPage, useSound } from '../audio/sound';

export default function SoundToggle({ className = '' }) {
  const [playing, setPlaying] = useSound();
  const { pathname } = useLocation();
  useEffect(() => { setSoundPage(pathname); }, [pathname, playing]);
  return (
    <button
      type="button"
      className={`sound-toggle${playing ? ' is-on' : ''} ${className}`}
      aria-pressed={playing}
      aria-label={playing ? 'Turn sound off' : 'Turn sound on'}
      onClick={() => setPlaying(!playing)}
    >
      <span className="sound-bars" aria-hidden="true"><i /><i /><i /><i /></span>
      <span>Sound {playing ? 'on' : 'off'}</span>
    </button>
  );
}
