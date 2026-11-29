import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { businessPages } from './BusinessPage';
import PhotographyPage from './PhotographyPage';

jest.mock('react-router-dom', () => {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
  return jest.requireActual('react-router');
});

function renderPhotography() {
  render(
    <MemoryRouter initialEntries={['/photography']}>
      <PhotographyPage business={businessPages.photography} />
    </MemoryRouter>,
  );
}

test('covers only vlogs, travel and business picks', () => {
  renderPhotography();

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/keep what\s*matters/i);
  expect(screen.getByText(/not a client studio/i)).toBeInTheDocument();
  const collections = screen.getByRole('navigation', { name: 'Photography collections' });
  expect(collections).toHaveTextContent('Personal vlogs');
  expect(collections).toHaveTextContent('Travel');
  expect(collections).toHaveTextContent('Our business picks');
  expect(screen.getAllByText(/Kamadhenarasar’s Day Dreams/).length).toBeGreaterThan(0);
});

test('business picks link to their business pages', () => {
  renderPhotography();

  expect(screen.getByRole('link', { name: 'Sports Club & Cycling: On the saddle' })).toHaveAttribute('href', '/sports-club-cycling');
  expect(screen.getByRole('link', { name: 'Construction: Residential builds' })).toHaveAttribute('href', '/construction');
  expect(screen.getByRole('link', { name: /get in touch/i })).toHaveAttribute('href', '/contact?business=photography');
});
