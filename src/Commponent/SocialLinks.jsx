import { socials } from '../siteConfig';

const icons = {
  facebook: (
    <path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.95.3-1.6 1.7-1.6h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.4v3.3h2.8V22h3.3z" fill="currentColor" />
  ),
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
    </>
  ),
};

export default function SocialLinks({ className = '', showLabels = false }) {
  return (
    <ul className={`social-links ${className}`.trim()} aria-label="KATRM Groups on social media">
      {socials.map((social) => (
        <li key={social.id}>
          <a href={social.href} target="_blank" rel="noopener noreferrer" aria-label={`KATRM Groups on ${social.label}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{icons[social.id]}</svg>
            {showLabels && <span>{social.label}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
