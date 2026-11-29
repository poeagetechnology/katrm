import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import Footer from './Commponent/Footer';
import Header from './Commponent/Header';
import { pageMeta, sitemapPaths, site, socials } from './siteConfig';

jest.mock('react-router-dom', () => {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
  return jest.requireActual('react-router');
});

beforeAll(() => {
  window.scrollTo = jest.fn();
});

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

const metaContent = (selector) => document.head.querySelector(selector)?.getAttribute('content');

test.each(Object.keys(pageMeta))('%s has its own title, description and canonical link', (path) => {
  const { unmount } = renderAt(path);

  expect(document.title).toBe(pageMeta[path].title);
  expect(metaContent('meta[name="description"]')).toBe(pageMeta[path].description);
  expect(metaContent('meta[property="og:title"]')).toBe(pageMeta[path].title);
  expect(metaContent('meta[property="og:image"]')).toBe(`${site.url}${site.ogImage}`);
  expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', `${site.url}${path === '/' ? '/' : path}`);
  unmount();
});

test('updates the static head tags instead of adding duplicates', () => {
  document.head.innerHTML = `
    <title>Static</title>
    <meta name="description" content="static">
    <link rel="canonical" href="https://www.katrm.com/">
    <meta property="og:title" content="static">`;

  const { unmount } = renderAt('/construction');

  expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(document.head.querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
  expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', `${site.url}/construction`);
  unmount();
});

test('describes the organization for search engines', () => {
  renderAt('/');

  const data = JSON.parse(document.querySelector('#ld-organization').textContent);
  expect(data['@type']).toBe('Organization');
  expect(data.telephone).toBe('+916385737678');
  expect(data.sameAs).toEqual(socials.map((social) => social.href));
});

test('every route is listed in the sitemap file', () => {
  const fs = require('fs');
  const sitemap = fs.readFileSync(`${__dirname}/../public/sitemap.xml`, 'utf8');

  sitemapPaths.forEach((path) => {
    expect(sitemap).toContain(`<loc>${site.url}${path === '/' ? '/' : path}</loc>`);
  });
});

test('header shows contact details and safe social links', () => {
  render(<MemoryRouter><Header /></MemoryRouter>);

  expect(screen.getAllByRole('link', { name: '+91 63857 37678' })[0]).toHaveAttribute('href', 'tel:+916385737678');
  socials.forEach((social) => {
    const link = screen.getAllByRole('link', { name: `KATRM Groups on ${social.label}` })[0];
    expect(link).toHaveAttribute('href', social.href);
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAttribute('target', '_blank');
  });
});

test('footer credits Poeage Groups and links to every social page', () => {
  render(<MemoryRouter><Footer /></MemoryRouter>);

  const footer = screen.getByRole('contentinfo');
  expect(footer).toHaveTextContent('Crafted by Poeage Groups');
  expect(footer).toHaveTextContent(`© ${new Date().getFullYear()} KATRM Groups`);
  expect(within(footer).getByText(site.location)).toBeInTheDocument();
  socials.forEach((social) => {
    expect(within(footer).getAllByRole('link', { name: `KATRM Groups on ${social.label}` })[0]).toHaveAttribute('href', social.href);
  });
});
