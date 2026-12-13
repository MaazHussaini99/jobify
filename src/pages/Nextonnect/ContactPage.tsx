import React, { useState } from 'react';
import { generateClient } from 'aws-amplify/api';
import Hero from '../../components/Nextonnect/ui/Hero';
import PublicLayout from '../../components/Nextonnect/layout/PublicLayout';
import { CONTACT, mailtoHref, telHref } from '../../config/contact';
import { useAuth } from '../../contexts/AuthContext';
import { sendContactMessage } from '../../graphql/mutations';

const client = generateClient();

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.75rem 1rem',
  border: '1px solid #d1d5db',
  borderRadius: '8px',
  fontSize: '1rem',
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.875rem',
  fontWeight: 500,
  color: '#374151',
  marginBottom: '0.5rem',
};

const SEND_FAILED = `We could not send your message right now. Please email us at ${CONTACT.email}.`;

const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    service: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [btnHovered, setBtnHovered] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sendError, setSendError] = useState('');
  const { isAuthenticated } = useAuth();

  const fieldStyle = (field: string): React.CSSProperties =>
    errors[field] ? { ...inputStyle, borderColor: '#dc2626' } : inputStyle;

  const errorText = (field: string) =>
    errors[field] ? (
      <p id={`${field}-error`} role="alert" style={{ color: '#dc2626', fontSize: '0.875rem', marginTop: '0.375rem' }}>
        {errors[field]}
      </p>
    ) : null;

  const validate = () => {
    const next: Record<string, string> = {};
    if (!formData.name.trim()) next.name = 'Please enter your full name.';
    if (!formData.email.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!formData.message.trim()) next.message = 'Please enter a message.';
    return next;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (['name', 'email', 'message'] as const).find(f => nextErrors[f]);
    if (firstInvalid) {
      // Focus (and scroll to) the first problem instead of leaving the user guessing.
      const el = e.currentTarget.elements.namedItem(firstInvalid) as HTMLElement | null;
      el?.focus();
      return;
    }
    setIsSubmitting(true);
    setSendError('');
    try {
      const honeypot = (e.currentTarget.elements.namedItem('website') as HTMLInputElement | null)?.value || '';
      const response: any = await client.graphql({
        query: sendContactMessage,
        variables: { input: { ...formData, website: honeypot } },
        authMode: isAuthenticated ? 'userPool' : 'identityPool',
      });
      const result = response.data?.sendContactMessage;
      if (result?.success) {
        setSubmitted(true);
      } else {
        setSendError(result?.message || SEND_FAILED);
      }
    } catch (err) {
      console.error('Contact form submit failed:', (err as any)?.name || err);
      setSendError(SEND_FAILED);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => {
        const { [name]: _removed, ...rest } = prev;
        return rest;
      });
    }
  };

  return (
    <PublicLayout>
      <Hero
        title="Contact Us"
        subtitle="Ready to transform your business? Get in touch with our team to discuss how we can help."
        showLearnMore={false}
        ctaText="Call Us"
        ctaLink={telHref}
      />

      <section style={{ padding: '5rem 0', backgroundColor: 'white' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 1rem' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
            gap: '3rem'
          }}>
            {/* Contact Form */}
            <div>
              <h2 style={{ fontSize: '1.875rem', fontWeight: 'bold', color: '#111827', marginBottom: '1.5rem' }}>
                Send Us a Message
              </h2>
              {submitted ? (
                <div style={{
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: '8px',
                  padding: '2rem',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>✓</div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#166534', marginBottom: '0.5rem' }}>
                    Thank You!
                  </h3>
                  <p style={{ color: '#15803d' }}>
                    We've received your message and will get back to you within 24 hours.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  {sendError && (
                    <div role="alert" style={{
                      backgroundColor: '#fee2e2',
                      border: '1px solid #fca5a5',
                      color: '#b91c1c',
                      borderRadius: '8px',
                      padding: '0.75rem 1rem',
                      marginBottom: '1.5rem',
                      fontSize: '0.9rem'
                    }}>
                      {sendError}
                    </div>
                  )}
                  {/* Honeypot for bots: hidden from people and screen readers. */}
                  <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: '1px', height: '1px', overflow: 'hidden' }}>
                    <label htmlFor="contact-website">Website</label>
                    <input id="contact-website" type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                    <div>
                      <label htmlFor="contact-name" style={labelStyle}>Full Name *</label>
                      <input
                        id="contact-name"
                        type="text"
                        name="name"
                        required
                        aria-invalid={!!errors.name}
                        aria-describedby={errors.name ? 'name-error' : undefined}
                        value={formData.name}
                        onChange={handleChange}
                        style={fieldStyle('name')}
                      />
                      {errorText('name')}
                    </div>
                    <div>
                      <label htmlFor="contact-email" style={labelStyle}>Email Address *</label>
                      <input
                        id="contact-email"
                        type="email"
                        name="email"
                        required
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? 'email-error' : undefined}
                        value={formData.email}
                        onChange={handleChange}
                        style={fieldStyle('email')}
                      />
                      {errorText('email')}
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                    <div>
                      <label style={labelStyle}>Company</label>
                      <input
                        type="text"
                        name="company"
                        value={formData.company}
                        onChange={handleChange}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Phone Number</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        style={inputStyle}
                      />
                    </div>
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={labelStyle}>Service Interest</label>
                    <select
                      name="service"
                      value={formData.service}
                      onChange={handleChange}
                      style={inputStyle}
                    >
                      <option value="">Select a service</option>
                      <option value="talent">Talent Solutions</option>
                      <option value="technology">Technology Solutions</option>
                      <option value="compliance">Compliance Management</option>
                      <option value="training">Training & Development</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label htmlFor="contact-message" style={labelStyle}>Message *</label>
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      rows={5}
                      aria-invalid={!!errors.message}
                      aria-describedby={errors.message ? 'message-error' : undefined}
                      value={formData.message}
                      onChange={handleChange}
                      style={{ ...fieldStyle('message'), resize: 'vertical' }}
                      placeholder="Tell us about your needs..."
                    />
                    {errorText('message')}
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      width: '100%',
                      padding: '1rem 2rem',
                      backgroundColor: btnHovered ? '#1e3a8a' : '#1e40af',
                      color: 'white',
                      fontWeight: 500,
                      borderRadius: '8px',
                      border: 'none',
                      fontSize: '1rem',
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting ? 0.5 : 1,
                      transition: 'background-color 0.2s'
                    }}
                    onMouseOver={() => setBtnHovered(true)}
                    onMouseOut={() => setBtnHovered(false)}
                  >
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>

            {/* Contact Info */}
            <div>
              <h2 style={{ fontSize: '1.875rem', fontWeight: 'bold', color: '#111827', marginBottom: '1.5rem' }}>
                Get in Touch
              </h2>
              <div>
                {[
                  {
                    icon: (
                      <svg style={{ width: '24px', height: '24px', color: '#1e40af' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    ),
                    title: 'Email',
                    value: CONTACT.email,
                    href: mailtoHref
                  },
                  {
                    icon: (
                      <svg style={{ width: '24px', height: '24px', color: '#1e40af' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    ),
                    title: 'Phone',
                    value: CONTACT.phoneDisplay,
                    href: telHref
                  },
                  {
                    icon: (
                      <svg style={{ width: '24px', height: '24px', color: '#1e40af' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    ),
                    title: 'Location',
                    value: 'United States',
                    href: undefined as string | undefined
                  },
                ].map((item) => (
                  <div key={item.title} style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '2rem' }}>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      backgroundColor: '#dbeafe',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {item.icon}
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#111827' }}>{item.title}</h3>
                      {item.href ? (
                        <a href={item.href} style={{ color: '#1e40af', textDecoration: 'underline' }}>
                          {item.value}
                        </a>
                      ) : (
                        <p style={{ color: '#4b5563' }}>{item.value}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{
                marginTop: '3rem',
                padding: '1.5rem',
                backgroundColor: '#f9fafb',
                borderRadius: '8px'
              }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#111827', marginBottom: '0.5rem' }}>
                  Business Hours
                </h3>
                <p style={{ color: '#4b5563' }}>Monday - Friday: 9:00 AM - 6:00 PM CST</p>
                <p style={{ color: '#4b5563' }}>Saturday - Sunday: Closed</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default ContactPage;
