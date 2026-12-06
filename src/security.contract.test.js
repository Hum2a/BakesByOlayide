const fs = require('fs');
const path = require('path');

function read(relativePath) {
  return fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
}

describe('order and staff access contracts', () => {
  it('lets customers create orders but only staff rewrite them', () => {
    const rules = read('firestore.rules');
    const orders = rules.slice(rules.indexOf('match /orders/{orderId}'));
    expect(orders).toMatch(/allow create: if validOrderWrite\(\)/);
    expect(orders).toMatch(/allow update, delete: if isStaff\(\)/);
    expect(orders).toMatch(/match \/Orders\/\{orderId\}[\s\S]*allow update, delete: if isStaff\(\)/);
    expect(orders).toMatch(/match \/Invoices\/\{invoiceId\}[\s\S]*allow update, delete: if isStaff\(\)/);
  });

  it('keeps checkout mail public and staff mail behind a signed-in staff check', () => {
    const routes = read('backend/routes/email.js');
    expect(routes).toMatch(/router\.post\('\/send-order-enquiry', sendOrderEnquiry\)/);
    expect(routes).toMatch(/router\.post\('\/notify-contact-enquiry', notifyContactEnquiry\)/);
    expect(routes).toMatch(/router\.post\('\/notify-new-review', notifyNewReview\)/);
    [
      '/send-order-confirmation',
      '/send-enquiry-reply',
      '/send-marketing-email',
      '/test-email',
      '/test-marketing-email',
      '/resend-outbox-email',
    ].forEach((route) => {
      expect(routes).toMatch(new RegExp(`router\\.post\\('${route}', requireStaffAuth`));
    });

    const pages = read('functions/lib/handlers.ts');
    expect(pages).toContain("path === 'send-order-enquiry'");
    expect(pages).toContain('return sendOrderEnquiry(request, env)');
    ['send-order-confirmation', 'send-enquiry-reply', 'send-marketing-email', 'test-email', 'test-marketing-email'].forEach(
      (route) => {
        expect(pages).toContain(`path === '${route}'`);
      }
    );
    expect(pages).toContain('if (staffOnly)');
    expect(pages).toContain('requireStaffUid(request, env)');
  });

  it('uses the same order-id pattern in the browser helper and the Pages function', () => {
    const browser = read('src/utils/orderEnquiryId.js');
    const pages = read('functions/lib/orderEnquiryId.ts');
    const pattern = '/^ORD-[A-Za-z0-9-]+$/';
    expect(browser).toContain(pattern);
    expect(pages).toContain(pattern);
    expect(read('backend/controllers/emailController.js')).toContain("require('../../src/utils/orderEnquiryId')");
    expect(read('functions/lib/handlers.ts')).toContain("from './orderEnquiryId'");
  });
});
