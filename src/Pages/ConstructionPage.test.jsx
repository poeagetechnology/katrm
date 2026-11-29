import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Contact from '../Commponent/Contact';
import { businessPages } from './BusinessPage';
import ConstructionPage from './ConstructionPage';

jest.mock('react-router-dom', () => {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
  return jest.requireActual('react-router');
});

function renderConstruction() {
  render(
    <MemoryRouter initialEntries={['/construction']}>
      <Routes>
        <Route path="/construction" element={<ConstructionPage business={businessPages.construction} />} />
        <Route path="/contact" element={<Contact />} />
      </Routes>
    </MemoryRouter>,
  );
}

test('shows the indicative range and separately quoted package options', () => {
  renderConstruction();

  expect(screen.getAllByText(/₹1,900–₹2,600/)).toHaveLength(2);
  expect(screen.getAllByText('Price on request')).toHaveLength(4);
  expect(screen.getByText(/not guaranteed inclusions/)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /inspection & handover/i })).toBeInTheDocument();
});

test.each([
  ['Enquire about Pro+', /Pro\+ construction package/],
  ['Enquire about labour supply', /labour supply/],
  ['Discuss a tender', /construction tender/],
])('%s carries the enquiry to the contact form', (link, message) => {
  renderConstruction();
  fireEvent.click(screen.getByRole('link', { name: link }));

  expect(screen.getByRole('radio', { name: /^Construction/ })).toBeChecked();
  expect(screen.getByLabelText('A little more about it').value).toMatch(message);
});

test('ignores unknown enquiry topics', () => {
  render(
    <MemoryRouter initialEntries={['/contact?business=construction&interest=toString']}>
      <Contact />
    </MemoryRouter>,
  );

  expect(screen.getByLabelText('A little more about it')).toHaveValue('');
});
