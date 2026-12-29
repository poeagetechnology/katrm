import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import GroupHome from './GroupHome';

test('links every branch of the tree to its business, even without 3D', () => {
  const { container } = render(<MemoryRouter><GroupHome /></MemoryRouter>);

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/rooted in\s*purpose/i);
  expect(container.querySelector('.stage')).toHaveClass('is-still');

  const links = within(screen.getByRole('navigation', { name: 'KATRM businesses' })).getAllByRole('link');
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/construction', '/sports-club-cycling', '/photography',
  ]);
});

test('tells the header when a 3D section is on the page and cleans up after', () => {
  const { unmount } = render(<MemoryRouter><GroupHome /></MemoryRouter>);
  expect(document.documentElement.dataset.stage).toBeDefined();
  unmount();
  expect(document.documentElement.dataset.stage).toBeUndefined();
});
