import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Contact from './Contact';

jest.mock('react-router-dom', () => {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
  return jest.requireActual('react-router');
});

function renderContact(url = '/contact') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Contact />
    </MemoryRouter>,
  );
}

test('shows the direct contact details', () => {
  renderContact();

  expect(screen.getByRole('link', { name: '+91 63857 37678' })).toHaveAttribute('href', 'tel:+916385737678');
  expect(screen.getByRole('link', { name: /message us directly/i })).toHaveAttribute('href', 'https://wa.me/916385737678');
  expect(screen.getByText('Erode, Tamil Nadu, India')).toBeInTheDocument();
});

test('shows advanced fields only for the chosen category', () => {
  renderContact();
  expect(screen.queryByLabelText('Approximate area (sq. ft.)')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('radio', { name: /^Construction/ }));
  expect(screen.getByLabelText('Approximate area (sq. ft.)')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('radio', { name: /^Photography/ }));
  expect(screen.queryByLabelText('Approximate area (sq. ft.)')).not.toBeInTheDocument();
  expect(screen.getByLabelText('What are you interested in?')).toBeInTheDocument();
});

test('sends the enquiry details to WhatsApp', () => {
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  renderContact('/contact?business=construction&interest=tender');

  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Ravi' } });
  fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '9876543210' } });
  fireEvent.change(screen.getByLabelText('Approximate area (sq. ft.)'), { target: { value: '1500' } });
  fireEvent.click(screen.getByRole('button', { name: /send on whatsapp/i }));

  expect(open).toHaveBeenCalledTimes(1);
  const [url] = open.mock.calls[0];
  expect(url).toContain('https://wa.me/916385737678?text=');
  const text = decodeURIComponent(url.split('text=')[1]);
  expect(text).toContain('Name: Ravi');
  expect(text).toContain('Business: Construction');
  expect(text).toContain('What do you need?: Tender');
  expect(text).toContain('Approximate area (sq. ft.): 1500');
  open.mockRestore();
});

test('asks for a phone number or email before sending', () => {
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  renderContact('/contact?business=sports');

  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Ravi' } });
  fireEvent.change(screen.getByLabelText('A little more about it'), { target: { value: 'Hello' } });
  fireEvent.click(screen.getByRole('button', { name: /send on whatsapp/i }));

  expect(open).not.toHaveBeenCalled();
  expect(screen.getByRole('status')).toHaveTextContent(/phone number or an email/i);
  open.mockRestore();
});
