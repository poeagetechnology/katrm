import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { setSoundPage, soundWaiting, useSound } from '../audio/sound';
import { businessForHost } from '../subdomains';

export default function SoundToggle({ className = '' }) {
  const [playing, setPlaying] = useSound();
  const { pathname } = useLocation();
  // On a business subdomain "/" is that business, not the tree.
  const tree = pathname === '/' && !businessForHost();
  useEffect(() => { setSoundPage(tree); }, [tree]);
  if (!tree) return null;
  return (
    <button
      type="button"
      className={`sound-toggle${playing ? ' is-on' : ''} ${className}`}
      aria-pressed={playing}
      aria-label={playing ? 'Turn sound off' : 'Turn sound on'}
      // While the browser is still holding the sound back, a press starts it instead of muting it.
      onClick={() => setPlaying(soundWaiting() || !playing)}
    >
      <span className="sound-bars" aria-hidden="true"><i /><i /><i /><i /></span>
      <span>Sound {playing ? 'on' : 'off'}</span>
    </button>
  );
}
