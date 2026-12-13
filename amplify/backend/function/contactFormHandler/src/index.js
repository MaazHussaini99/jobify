// AppSync resolver for Mutation.sendContactMessage.
// Validates the website contact form and emails it to the company inbox via
// Amazon SES. The visitor's address goes in Reply-To, never in From, so
// replies reach them while the message is still sent from our own domain.
const { SESv2Client, SendEmailCommand } = require('@aws-sdk/client-sesv2');

const ses = new SESv2Client({ region: process.env.REGION });

const LIMITS = { name: 100, email: 254, company: 200, phone: 40, service: 50, message: 5000 };
const SERVICES = new Set(['', 'talent', 'technology', 'compliance', 'training', 'other']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SUCCESS = { success: true, message: 'Thanks. Your message has been sent.' };

// Collapse whitespace (including CR/LF) for single-line fields such as the
// subject, so user input cannot add lines or headers.
const oneLine = (value) => String(value || '').replace(/\s+/g, ' ').trim();

const fail = (message) => ({ success: false, message });

exports.handler = async (event) => {
  const input = (event && event.arguments && event.arguments.input) || {};

  // Honeypot: a hidden field real visitors never fill. Pretend success so
  // bots get no signal.
  if (oneLine(input.website)) {
    console.log('Contact form: honeypot triggered');
    return SUCCESS;
  }

  const data = {
    name: oneLine(input.name),
    email: oneLine(input.email).toLowerCase(),
    company: oneLine(input.company),
    phone: oneLine(input.phone),
    service: oneLine(input.service).toLowerCase(),
    message: String(input.message || '').replace(/\r\n?/g, '\n').trim(),
  };

  if (!data.name) return fail('Please enter your full name.');
  if (!EMAIL_RE.test(data.email)) return fail('Please enter a valid email address.');
  if (!data.message) return fail('Please enter a message.');
  if (!SERVICES.has(data.service)) return fail('Please choose a valid service.');
  for (const [field, max] of Object.entries(LIMITS)) {
    if (data[field].length > max) return fail(`The ${field} field is too long (max ${max} characters).`);
  }

  const envTag = process.env.ENV === 'dev' ? '' : `[${String(process.env.ENV || 'unknown').toUpperCase()}] `;
  const subject = `${envTag}Website contact: ${data.name}${data.company ? ` (${data.company})` : ''}`;
  const body = [
    'New message from the nextonnect.com contact form.',
    '',
    `Name:     ${data.name}`,
    `Email:    ${data.email}`,
    `Company:  ${data.company || '-'}`,
    `Phone:    ${data.phone || '-'}`,
    `Service:  ${data.service || '-'}`,
    '',
    'Message:',
    data.message,
    '',
    '---',
    'Reply to this email to answer the sender directly.',
  ].join('\n');

  try {
    await ses.send(new SendEmailCommand({
      FromEmailAddress: `Nextonnect Website <${process.env.CONTACT_FROM_EMAIL}>`,
      Destination: { ToAddresses: [process.env.CONTACT_TO_EMAIL] },
      ReplyToAddresses: [data.email],
      Content: {
        Simple: {
          Subject: { Data: subject.slice(0, 200), Charset: 'UTF-8' },
          Body: { Text: { Data: body, Charset: 'UTF-8' } },
        },
      },
    }));
    // Log metadata only; the message content stays out of the logs.
    console.log('Contact form: sent', { service: data.service || 'none', length: data.message.length });
    return SUCCESS;
  } catch (err) {
    console.error('Contact form: SES send failed', err && err.name, err && err.message);
    return fail('We could not send your message right now. Please email us directly.');
  }
};
