import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [searchParams] = useSearchParams();
  const requestedBusiness = searchParams.get('business');
  const businessLabels = {
    construction: 'Construction',
    sports: 'Sports Club & Cycling',
    photography: 'Photography',
  };
  const initialBusiness = businessLabels[requestedBusiness] || '';

  const handleSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name');
    const email = formData.get('email');
    const business = formData.get('business');
    const message = formData.get('message');
    const subject = encodeURIComponent(`KATRM Groups enquiry — ${business} — ${name}`);
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nBusiness: ${business}\n\n${message}`,
    );

    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <section className="contact-page">
      <div className="contact-intro">
        <p className="eyebrow"><span className="eyebrow-dot" /> Let&apos;s make it happen</p>
        <h1>Let&apos;s talk<br />about <span>KATRM.</span></h1>
        <p className="contact-lead">
          Get in touch about Construction, Sports Club &amp; Cycling, Photography, or a general
          question. Tell us a little and we&apos;ll help you get started.
        </p>
        <div className="contact-aside-note"><span className="note-line" /> Good projects start with a good conversation.</div>
      </div>
      <div className="contact-form-panel">
        <p className="contact-form-kicker">01 — YOUR ENQUIRY</p>
        <h2>Let&apos;s start with the basics.</h2>
        <form className="contact-form" onSubmit={handleSubmit}>
          <label>
            Your name
            <input name="name" type="text" autoComplete="name" placeholder="How should we address you?" required />
          </label>
          <label>
            Email address
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          </label>
          <label>
            Which part of KATRM Groups?
            <select name="business" defaultValue={initialBusiness} required>
              <option value="" disabled>Select a business</option>
              <option value="Construction">Construction</option>
              <option value="Sports Club & Cycling">Sports Club &amp; Cycling</option>
              <option value="Photography">Photography</option>
              <option value="general enquiry">General enquiry</option>
            </select>
          </label>
          <label>
            A little more about it
            <textarea name="message" rows="4" placeholder="Tell us what you have in mind — we'd love to hear it." required />
          </label>
          <button className="button button-dark contact-submit" type="submit">
            Prepare your enquiry <span aria-hidden="true">↗</span>
          </button>
          <p className="form-note" role="status">
            {submitted
              ? 'Your email app should open with your enquiry ready to send.'
              : 'This opens your email app with the details pre-filled, so you can choose where to send it.'}
          </p>
        </form>
      </div>
    </section>
  );
}
