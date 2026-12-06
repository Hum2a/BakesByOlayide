import { TEST_EMAIL_PRESETS, getPresetBodies } from './testEmailPresets';

describe('test email presets', () => {
  it('covers every mailbox the admin tool can exercise', () => {
    expect(TEST_EMAIL_PRESETS.map((preset) => preset.id)).toEqual([
      'simple_orders',
      'order_confirmation',
      'enquiry_reply',
      'order_enquiry',
      'marketing_style',
      'marketing_broadcast',
    ]);
    TEST_EMAIL_PRESETS.forEach((preset) => {
      expect(preset.label).toEqual(expect.any(String));
      expect(preset.route).toMatch(/^POST \/api\//);
      expect(preset.smtp).toEqual(expect.any(String));
      expect(preset.description.length).toBeGreaterThan(10);
    });
    expect(TEST_EMAIL_PRESETS.filter((preset) => preset.dangerous).map((preset) => preset.id)).toEqual([
      'marketing_broadcast',
    ]);
  });

  it('builds a body for each composed preset and nothing for an unknown id', () => {
    expect(getPresetBodies('simple_orders')).toBeNull();
    expect(getPresetBodies('unknown')).toBeNull();
    expect(getPresetBodies('order_confirmation').subject).toContain('Order confirmation');
    expect(getPresetBodies('order_confirmation').html).toContain('/api/send-order-confirmation');
    expect(getPresetBodies('enquiry_reply').html).toContain('/api/send-enquiry-reply');
    const enquiry = getPresetBodies('order_enquiry');
    expect(enquiry.shopSubject).toContain('order enquiry');
    expect(enquiry.customerSubject).toContain('received');
    expect(enquiry.shopHtml).toContain('/api/send-order-enquiry');
    expect(getPresetBodies('marketing_style').html).toContain('marketing-layout');
    expect(getPresetBodies('marketing_broadcast').subject).toContain('Newsletter');
  });
});
