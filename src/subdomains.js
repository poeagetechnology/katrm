import { site } from './siteConfig';

/*
 * Optional: give each business its own subdomain. This is off unless VITE_ROOT_DOMAIN is set
 * (for example in .env.production: VITE_ROOT_DOMAIN=katrm.com). Without it every page stays
 * on one domain, and canonical links use site.url.
 */
const rootDomain = import.meta.env.VITE_ROOT_DOMAIN || '';

/** Subdomain name → the page it serves. */
export const subdomains = {
  construction: '/construction',
  cycling: '/sports-club-cycling',
  photography: '/photography',
};

/** The page to show at "/" on this host, or null for the group site. */
export function businessForHost(hostname = window.location.hostname, root = rootDomain) {
  if (!root || !hostname.endsWith(`.${root}`)) return null;
  return subdomains[hostname.slice(0, -root.length - 1)] || null;
}

export function canonicalUrl(path, root = rootDomain) {
  const name = Object.keys(subdomains).find((key) => subdomains[key] === path);
  return root && name ? `https://${name}.${root}/` : `${site.url}${path}`;
}
