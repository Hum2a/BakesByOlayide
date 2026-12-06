import { buildCustomerEnquiryAckEmail, buildShopEnquiryEmail, shopEnquirySubject } from './orderEnquiryEmail';

const payload = {
  orderId: 'ORD-1-abc',
  items: [
    {
      name: 'Chocolate <script>',
      quantity: 2,
      price: 12.5,
      image: 'https://cdn.example/cake.png?a=1&b=2',
      selectedSize: { size: '6"' },
      selectedShape: { name: 'Heart' },
      selectedFinish: { name: 'Buttercream' },
      decorationStyle: 'Drip',
      occasion: 'Birthday',
      topper: 'Gold',
      addons: ['Candles', { name: 'Sprinkles' }],
      notes: 'Hi <b>Mum</b> & Dad',
      designInspiration: 'Pinterest',
      batchSize: '12',
    },
  ],
  subtotal: 30,
  total: 25,
  appliedDiscount: { code: 'SAVE5', description: 'Five off', amount: 5 },
  guestInfo: {
    name: 'Ada <Lovelace>',
    email: 'ada@example.com',
    phone: '07000',
    allergies: ['Nuts', 'Gluten'],
    allergyOther: 'No colourings',
    applyAllergiesToAllItems: true,
    fruitPreference: 'No fruit',
  },
  pickupDate: '2026-12-06',
  pickupTime: '14:00',
  enquiryNotes: 'Please call\nbefore noon',
};

describe('order enquiry emails', () => {
  it('escapes customer text and keeps the pickup on the chosen calendar day', () => {
    const html = buildShopEnquiryEmail(payload);
    expect(html).toContain('ORD-1-abc');
    expect(html).toContain('Sunday');
    expect(html).toContain('6');
    expect(html).toContain('December');
    expect(html).toContain('2026');
    expect(html).toContain('14:00');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).toContain('Ada &lt;Lovelace&gt;');
    expect(html).toContain('Hi &lt;b&gt;Mum&lt;/b&gt; &amp; Dad');
    expect(html).toContain('Please call<br/>before noon');
    expect(html).toContain('https://cdn.example/cake.png?a=1&amp;b=2');
    expect(html).toContain('6&quot;');
    expect(html).toContain('Candles, Sprinkles');
    expect(html).toContain('Nuts, Gluten');
    expect(html).toContain('No colourings');
    expect(html).toContain('apply dietary preferences');
    expect(html).toContain('No fruit');
    expect(html).toContain('Five off');
    expect(html).toContain('−£5.00');
    const codeOnly = buildShopEnquiryEmail({
      ...payload,
      appliedDiscount: { code: 'SAVE5', amount: 5 },
    });
    expect(codeOnly).toContain('SAVE5');
    expect(html).toContain('Subtotal: £30.00');
    expect(html).toContain('Total: £25.00');
  });

  it('omits optional blocks and still quotes a total', () => {
    const html = buildShopEnquiryEmail({
      orderId: 'ORD-2',
      items: [],
      total: 0,
      guestInfo: {},
    });
    expect(html).toContain('Pickup:</b> —');
    expect(html).toContain('Name:</b> —');
    expect(html).not.toContain('Discount:');
    expect(html).not.toContain('Customer message:');
    expect(html).toContain('Total: £0.00');
  });

  it('builds the shop subject and a short customer acknowledgement', () => {
    expect(shopEnquirySubject(payload)).toBe('[Order enquiry] ORD-1-abc — £25.00 — Ada <Lovelace>');
    const ack = buildCustomerEnquiryAckEmail({
      ...payload,
      items: Array.from({ length: 8 }, (_, index) => ({ name: `Cake ${index}`, quantity: 1, price: 1 })),
    });
    expect(ack).toContain('Hi Ada &lt;Lovelace&gt;');
    expect(ack).toContain('Reference: ORD-1-abc');
    expect(ack).toContain('Quoted total: £25.00');
    expect(ack).toContain('Cake 0');
    expect(ack).toContain('Cake 5');
    expect(ack).not.toContain('Cake 6');
    expect(ack).toContain('and 2 more line(s)');
    expect(ack).toContain('Sunday');
  });

  it('greets a nameless customer and skips the extra-lines note for a short basket', () => {
    const ack = buildCustomerEnquiryAckEmail({ items: [{ name: 'Brownie', quantity: 1 }], total: 4 });
    expect(ack).toContain('Hi there');
    expect(ack).not.toContain('more line');
    expect(ack).toContain('Quoted total: £4.00');
  });
});
