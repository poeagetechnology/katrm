import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Contact from '../Commponent/Contact';
import { businessPages } from './BusinessPage';
import SportsPage from './SportsPage';

jest.mock('react-router-dom', () => {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
  return jest.requireActual('react-router');
});

function renderSports() {
  render(
    <MemoryRouter initialEntries={['/sports-club-cycling']}>
      <Routes>
        <Route path="/sports-club-cycling" element={<SportsPage business={businessPages.sports} />} />
        <Route path="/contact" element={<Contact />} />
      </Routes>
    </MemoryRouter>,
  );
}

test('presents the founder journey facts', () => {
  renderSports();

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/move with\s*purpose/i);
  expect(screen.getByRole('heading', { name: 'Anbu. 16,000 km.' })).toBeInTheDocument();
  expect(screen.getAllByText(/16,000/).length).toBeGreaterThan(0);
});

test('shows the 2023 Tawang to Kanyakumari ride with a safe source link', () => {
  renderSports();

  expect(screen.getByRole('heading', { level: 2, name: /tawang to\s*kanyakumari/i })).toBeInTheDocument();
  expect(screen.getAllByText(/22 days 5 hours 50 minutes/).length).toBeGreaterThan(0);
  expect(screen.getByText('437.12')).toBeInTheDocument();

  const source = screen.getByRole('link', { name: /read the full interview on omo bikes/i });
  expect(source).toHaveAttribute('href', expect.stringContaining('omobikes.com'));
  expect(source).toHaveAttribute('rel', 'noopener noreferrer');
});

test('contact links carry the Sports Club & Cycling business into the form', () => {
  renderSports();
  fireEvent.click(screen.getAllByRole('link', { name: /get in touch/i })[0]);

  expect(screen.getByRole('radio', { name: /^Sports Club & Cycling/ })).toBeChecked();
});
