import { useEffect } from 'react';
import { facts, pageMeta, site, socials } from '../siteConfig';
import { canonicalUrl } from '../subdomains';

const organization = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: site.name,
  url: `${site.url}/`,
  logo: `${site.url}${site.ogImage}`,
  ...(facts.foundedYear && { foundingDate: facts.foundedYear }),
  founder: { '@type': 'Person', name: facts.founder },
  telephone: `+${site.phoneDigits}`,
  address: {
    '@type': 'PostalAddress',
    addressLocality: site.locality,
    addressRegion: site.region,
    addressCountry: site.country,
  },
  sameAs: socials.map((social) => social.href),
};

// Reuse the tags from public/index.html so crawlers never see duplicates.
function upsert(tag, key, keyValue, attribute, value) {
  let element = document.head.querySelector(`${tag}[${key}="${keyValue}"]`);
  if (!element) {
    element = document.createElement(tag);
    element.setAttribute(key, keyValue);
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value);
}

export default function Seo({ pathname }) {
  const meta = pageMeta[pathname];

  useEffect(() => {
    if (!meta) return;

    const url = canonicalUrl(pathname);
    const image = `${site.url}${site.ogImage}`;

    document.title = meta.title;
    upsert('meta', 'name', 'description', 'content', meta.description);
    upsert('link', 'rel', 'canonical', 'href', url);
    upsert('meta', 'property', 'og:url', 'content', url);
    upsert('meta', 'property', 'og:title', 'content', meta.title);
    upsert('meta', 'property', 'og:description', 'content', meta.description);
    upsert('meta', 'property', 'og:image', 'content', image);
    upsert('meta', 'property', 'og:image:alt', 'content', site.ogImageAlt);
    upsert('meta', 'name', 'twitter:title', 'content', meta.title);
    upsert('meta', 'name', 'twitter:description', 'content', meta.description);
    upsert('meta', 'name', 'twitter:image', 'content', image);
  }, [meta, pathname]);

  return <script type="application/ld+json" id="ld-organization">{JSON.stringify(organization)}</script>;
}
