import { businessForHost, canonicalUrl } from './subdomains';

test('is off until a root domain is configured', () => {
  expect(businessForHost('construction.katrm.com', '')).toBeNull();
  expect(canonicalUrl('/construction', '')).toBe('https://www.katrm.com/construction');
});

test('maps each subdomain to its business page', () => {
  expect(businessForHost('construction.katrm.com', 'katrm.com')).toBe('/construction');
  expect(businessForHost('cycling.katrm.com', 'katrm.com')).toBe('/sports-club-cycling');
  expect(businessForHost('photography.localhost', 'localhost')).toBe('/photography');
  expect(businessForHost('www.katrm.com', 'katrm.com')).toBeNull();
  expect(businessForHost('katrm.com', 'katrm.com')).toBeNull();
  expect(businessForHost('construction.example.com', 'katrm.com')).toBeNull();
});

test('points the canonical link of a business page at its subdomain', () => {
  expect(canonicalUrl('/photography', 'katrm.com')).toBe('https://photography.katrm.com/');
  expect(canonicalUrl('/about', 'katrm.com')).toBe('https://www.katrm.com/about');
});
