const { smtpFailureMessage } = require('./mail/smtpFailureMessage');
const {
  staffBccFor,
  orderEnquiryShopCcAndBcc,
  contactEnquiryInboxBcc,
  enquiryReplyBcc,
  newReviewInboxBcc,
} = require('./mail/emailNotifyBcc');

const MAIL_KEYS = [
  'RENDER',
  'EMAIL_NOTIFY_BCC_ORDERS',
  'EMAIL_NOTIFY_BCC_ENQUIRIES',
  'EMAIL_NEW_ORDER_NOTIFY_TO',
  'EMAIL_NEW_CONTACT_ENQUIRY_NOTIFY_TO',
  'EMAIL_NEW_REVIEW_NOTIFY_TO',
  'ZOHO_ENQUIRIES_USER',
];

describe('smtp failure messages', () => {
  const originalRender = process.env.RENDER;

  afterEach(() => {
    if (originalRender === undefined) delete process.env.RENDER;
    else process.env.RENDER = originalRender;
  });

  it('leaves ordinary and non-SMTP errors unchanged', () => {
    process.env.RENDER = 'true';
    expect(smtpFailureMessage(new Error('invalid login'))).toBe('invalid login');
    delete process.env.RENDER;
    expect(smtpFailureMessage(new Error('Connection timeout'))).toBe('Connection timeout');
    expect(smtpFailureMessage(null)).toBe('');
  });

  it('explains a Render SMTP timeout', () => {
    process.env.RENDER = 'true';
    const message = smtpFailureMessage(new Error('Connection timeout'));
    expect(message).toContain('Connection timeout');
    expect(message).toContain('block outbound SMTP');
    expect(message).toContain('ZeptoMail');
  });
});

describe('staff notification copies', () => {
  const saved = Object.fromEntries(MAIL_KEYS.map((key) => [key, process.env[key]]));

  beforeEach(() => {
    MAIL_KEYS.forEach((key) => {
      delete process.env[key];
    });
  });

  afterEach(() => {
    MAIL_KEYS.forEach((key) => {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    });
  });

  it('drops a BCC that is already the recipient', () => {
    process.env.EMAIL_NOTIFY_BCC_ORDERS = 'Baker@Example.com; other@example.com';
    expect(staffBccFor('EMAIL_NOTIFY_BCC_ORDERS', 'baker@example.com')).toEqual(['other@example.com']);
    expect(staffBccFor('EMAIL_NOTIFY_BCC_ORDERS', 'baker@example.com', ['other@example.com'])).toBeUndefined();
    expect(staffBccFor('EMAIL_NOTIFY_BCC_MISSING', 'a@b.co')).toBeUndefined();
  });

  it('copies the shop enquiry to the default inbox without duplicating the orders address', () => {
    const copies = orderEnquiryShopCcAndBcc('orders@example.com');
    expect(copies.cc).toEqual(['bakedbyolayide@gmail.com']);
    expect(copies.bcc).toBeUndefined();

    process.env.EMAIL_NEW_ORDER_NOTIFY_TO = '';
    process.env.EMAIL_NOTIFY_BCC_ORDERS = 'hidden@example.com, bakedbyolayide@gmail.com';
    const hidden = orderEnquiryShopCcAndBcc('orders@example.com');
    expect(hidden.cc).toEqual(['bakedbyolayide@gmail.com']);
    expect(hidden.bcc).toEqual(['hidden@example.com']);
  });

  it('uses the default shop address for contact, review, and enquiry replies', () => {
    expect(contactEnquiryInboxBcc('enquiries@example.com')).toEqual(['bakedbyolayide@gmail.com']);
    expect(newReviewInboxBcc('enquiries@example.com')).toEqual(['bakedbyolayide@gmail.com']);
    expect(enquiryReplyBcc('customer@example.com')).toEqual(['bakedbyolayide@gmail.com']);
    expect(enquiryReplyBcc('bakedbyolayide@gmail.com')).toBeUndefined();
  });

  it('honours an explicit notify list and never BCC the customer', () => {
    process.env.EMAIL_NEW_CONTACT_ENQUIRY_NOTIFY_TO = 'staff@example.com, customer@example.com';
    process.env.ZOHO_ENQUIRIES_USER = 'enquiries@example.com';
    expect(contactEnquiryInboxBcc('enquiries@example.com')).toEqual([
      'staff@example.com',
      'customer@example.com',
    ]);
    expect(enquiryReplyBcc('customer@example.com', ['staff@example.com'])).toEqual([
      'bakedbyolayide@gmail.com',
    ]);
  });
});
