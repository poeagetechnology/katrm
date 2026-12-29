import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SocialLinks from './SocialLinks';

const PHONE_DISPLAY = '+91 63857 37678';
const PHONE_DIGITS = '916385737678';
const LOCATION = 'Erode, Tamil Nadu, India';

const businessLabels = {
  construction: 'Construction',
  sports: 'Sports Club & Cycling',
  photography: 'Photography',
};

const categories = [
  { value: 'Construction', note: 'Homes, buildings, labour and tenders' },
  { value: 'Sports Club & Cycling', note: 'The club and Anbu’s journey' },
  { value: 'Photography', note: 'Vlogs, travel and our picks' },
  { value: 'General enquiry', note: 'Anything else' },
];

const constructionInterests = new Map([
  ['basic', ['Basic package', 'I would like a quotation and detailed specifications for the Basic construction package.']],
  ['premium', ['Premium package', 'I would like a quotation and detailed specifications for the Premium construction package.']],
  ['pro', ['Pro package', 'I would like a quotation and detailed specifications for the Pro construction package.']],
  ['pro+', ['Pro+ package', 'I would like a quotation and detailed specifications for the Pro+ construction package.']],
  ['labour', ['Labour supply', 'I would like to enquire about labour supply for my construction project.']],
  ['tender', ['Tender', 'I would like to discuss a construction tender.']],
]);

const detailFields = {
  Construction: [
    {
      name: 'enquiry',
      label: 'What do you need?',
      options: ['Basic package', 'Premium package', 'Pro package', 'Pro+ package', 'Labour supply', 'Tender', 'Something else'],
    },
    {
      name: 'building',
      label: 'Type of building',
      options: ['Individual home or villa', 'Apartment or multi-storey', 'Commercial building', 'Renovation or extension'],
    },
    { name: 'area', label: 'Approximate area (sq. ft.)', placeholder: 'For example 1,500' },
    { name: 'site', label: 'Site location', placeholder: 'Town or district' },
  ],
  'Sports Club & Cycling': [
    {
      name: 'enquiry',
      label: 'What are you interested in?',
      options: ['The Sports Club', 'Cycling', 'Anbu’s journey', 'Something else'],
    },
  ],
  Photography: [
    {
      name: 'enquiry',
      label: 'What are you interested in?',
      options: ['Personal vlogs', 'Travel photographs', 'Our business picks', 'Something else'],
    },
  ],
};

const icons = {
  call: <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />,
  chat: <path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-4.3 3.6A.5.5 0 0 1 4 20.2V17a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />,
  pin: <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />,
};

const channels = [
  { label: 'Call', value: PHONE_DISPLAY, href: `tel:+${PHONE_DIGITS}`, icon: 'call' },
  { label: 'WhatsApp', value: 'Message us directly', href: `https://wa.me/${PHONE_DIGITS}`, icon: 'chat', external: true },
  { label: 'Based in', value: LOCATION, icon: 'pin' },
];

export default function Contact() {
  const [searchParams] = useSearchParams();
  const requestedBusiness = searchParams.get('business');
  const interest = requestedBusiness === 'construction' ? constructionInterests.get(searchParams.get('interest')) : undefined;

  const [business, setBusiness] = useState(businessLabels[requestedBusiness] || '');
  const [status, setStatus] = useState('');

  const fields = detailFields[business] || [];

  const buildMessage = (form) => {
    const data = new FormData(form);
    const lines = ['KATRM Groups enquiry', ''];
    const add = (label, value) => value && lines.push(`${label}: ${value}`);

    add('Name', data.get('name'));
    add('Phone', data.get('phone'));
    add('Email', data.get('email'));
    add('Business', business);
    fields.forEach((field) => add(field.label, data.get(field.name)));
    lines.push('', data.get('message'));

    return { name: data.get('name'), text: lines.join('\n') };
  };

  const prepare = (form) => {
    if (!form.reportValidity()) return null;
    const data = new FormData(form);
    if (!data.get('phone') && !data.get('email')) {
      setStatus('Please add a phone number or an email address so we can reply.');
      return null;
    }
    return buildMessage(form);
  };

  const sendWhatsApp = (event) => {
    event.preventDefault();
    const message = prepare(event.currentTarget);
    if (!message) return;
    window.open(`https://wa.me/${PHONE_DIGITS}?text=${encodeURIComponent(message.text)}`, '_blank', 'noopener,noreferrer');
    setStatus('WhatsApp should open with your enquiry ready to send.');
  };

  const prepareEmail = (event) => {
    const message = prepare(event.currentTarget.form);
    if (!message) return;
    const subject = encodeURIComponent(`KATRM Groups enquiry — ${business} — ${message.name}`);
    window.location.href = `mailto:?subject=${subject}&body=${encodeURIComponent(message.text)}`;
    setStatus('Your email app should open with your enquiry ready to send.');
  };

  return (
    <section className="contact-page">
      <div className="contact-intro">
        <p className="eyebrow"><span className="eyebrow-dot" /> Let&apos;s make it happen</p>
        <h1>Let&apos;s talk<br />about <span>KATRM.</span></h1>
        <p className="contact-lead">
          Get in touch about Construction, Sports Club &amp; Cycling, Photography, or a general
          question. Choose a category, tell us a little, and we&apos;ll help you get started.
        </p>
        <ul className="contact-channels">
          {channels.map((channel) => (
            <li key={channel.label}>
              <span className="contact-channel-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">{icons[channel.icon]}</svg>
              </span>
              <div>
                <small>{channel.label}</small>
                {channel.href ? (
                  <a href={channel.href} {...(channel.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{channel.value}</a>
                ) : (
                  <span>{channel.value}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="contact-follow">
          <small>Follow KATRM Groups</small>
          <SocialLinks showLabels />
        </div>
        <div className="contact-aside-note"><span className="note-line" /> Good projects start with a good conversation.</div>
      </div>

      <div className="contact-form-panel">
        <p className="contact-form-kicker">01 — YOUR ENQUIRY</p>
        <h2>Let&apos;s start with the basics.</h2>
        <form className="contact-form" onSubmit={sendWhatsApp}>
          <fieldset className="contact-categories">
            <legend>Which part of KATRM Groups?</legend>
            <div>
              {categories.map((category) => (
                <label key={category.value} className="contact-category">
                  <input
                    type="radio"
                    name="business"
                    value={category.value}
                    checked={business === category.value}
                    onChange={() => setBusiness(category.value)}
                    required
                  />
                  <span><strong>{category.value}</strong><small>{category.note}</small></span>
                </label>
              ))}
            </div>
          </fieldset>

          {fields.length > 0 && (
            <div className="contact-details" key={business}>
              <p className="contact-details-title">More about your {business === 'Construction' ? 'project' : 'interest'}</p>
              <div className="contact-row">
                {fields.map((field) => (
                  <label key={field.name}>
                    {field.label}
                    {field.options ? (
                      <select name={field.name} defaultValue={field.name === 'enquiry' && interest ? interest[0] : ''}>
                        <option value="">Select</option>
                        {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    ) : (
                      <input name={field.name} type="text" placeholder={field.placeholder} />
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="contact-row">
            <label>
              Your name
              <input name="name" type="text" autoComplete="name" placeholder="How should we address you?" required />
            </label>
            <label>
              Phone number
              <input name="phone" type="tel" autoComplete="tel" placeholder="So we can call or WhatsApp you" />
            </label>
          </div>
          <label>
            Email address (optional)
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" />
          </label>
          <label>
            A little more about it
            <textarea name="message" rows="4" defaultValue={interest ? interest[1] : ''} placeholder="Tell us what you have in mind — we'd love to hear it." required />
          </label>

          <div className="contact-actions">
            <button className="button button-dark contact-submit" type="submit">
              Send on WhatsApp <span aria-hidden="true">↗</span>
            </button>
            <button className="contact-email" type="button" onClick={prepareEmail}>
              Or prepare an email
            </button>
          </div>
          <p className="form-note" role="status">
            {status || 'This opens WhatsApp with your details ready to send. Nothing is sent until you press send there.'}
          </p>
        </form>
      </div>
    </section>
  );
}
