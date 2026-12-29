import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import PageTransition, { transitionClick } from './PageTransition';

test('the veil opens the next page and then clears itself', () => {
  vi.useFakeTimers();
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Link to="/next" onClick={transitionClick('/next', 'road')}>Go</Link>} />
        <Route path="/next" element={<h1>Next page</h1>} />
      </Routes>
      <PageTransition />
    </MemoryRouter>,
  );

  fireEvent.click(screen.getByRole('link', { name: 'Go' }));
  expect(document.querySelector('.page-transition')).not.toBeNull();
  act(() => vi.advanceTimersByTime(650));
  expect(screen.getByRole('heading', { name: 'Next page' })).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(800));
  expect(document.querySelector('.page-transition')).toBeNull();
  vi.useRealTimers();
});
