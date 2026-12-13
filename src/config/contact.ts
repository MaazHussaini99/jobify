// Single source for public contact details shown across the site.
// Email and phone confirmed valid by the business (2026-12-13).
export const CONTACT = {
  email: 'info@nextonnect.com',
  phoneDisplay: '826-255-8238',
  phoneTel: '+18262558238',
  // Company page, confirmed correct by the business (2026-12-13).
  linkedInUrl: 'https://www.linkedin.com/company/109815811/',
} as const;

export const mailtoHref = `mailto:${CONTACT.email}`;
export const telHref = `tel:${CONTACT.phoneTel}`;
