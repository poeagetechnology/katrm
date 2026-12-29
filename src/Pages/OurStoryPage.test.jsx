import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import OurStoryPage from './OurStoryPage';

function renderStory() {
  render(
    <MemoryRouter initialEntries={['/about']}>
      <OurStoryPage />
    </MemoryRouter>,
  );
}

test('tells the group story through its journeys in order', () => {
  renderStory();

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/one group\.\s*many journeys/i);
  const titles = within(screen.getByRole('region', { name: /from jorhat to\s*kanyakumari/i }))
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent);
  expect(titles).toEqual([
    'KATRM Groups begins',
    'A ride begins in Jorhat',
    'Tawang to Kanyakumari',
    'Twenty-four hours to Salem',
    'One group, three businesses',
  ]);
});

test('links to all three businesses and the contact page', () => {
  renderStory();

  ['/construction', '/sports-club-cycling', '/photography'].forEach((path) => {
    expect(document.querySelector(`a[href="${path}"]`)).toBeInTheDocument();
  });
  expect(screen.getAllByRole('link', { name: /contact katrm|talk to katrm/i }).length).toBeGreaterThan(0);
});
