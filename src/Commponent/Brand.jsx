import HomeLink from './HomeLink';

export default function Brand({ className = '', onClick }) {
  return (
    <HomeLink className={`brand ${className}`} aria-label="KATRM home" onClick={onClick}>
      <svg viewBox="0 0 34 34" aria-hidden="true">
        <path d="M3 29V5h6v10L19 5h8L15 17l13 12h-9L9 18v11H3Z" />
        <path className="brand-bar" d="M26 5h5v24h-5z" />
      </svg>
      <span>KATRM<i>.</i>GROUPS</span>
    </HomeLink>
  );
}
