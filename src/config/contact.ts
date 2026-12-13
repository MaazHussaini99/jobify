// Single source for public contact details shown across the site.
// TODO(owner): confirm the phone number. QA reported that area code 826 is
// not in service.
export const CONTACT = {
  email: 'info@nextonnect.com',
  phoneDisplay: '826-255-8238',
  phoneTel: '+18262558238',
  // Company page (ID from the Nextonnect LinkedIn page). TODO(owner): swap
  // for the vanity URL, e.g. https://www.linkedin.com/company/<name>/, if any.
  linkedInUrl: 'https://www.linkedin.com/company/109815811/',
} as const;

export const mailtoHref = `mailto:${CONTACT.email}`;
export const telHref = `tel:${CONTACT.phoneTel}`;
