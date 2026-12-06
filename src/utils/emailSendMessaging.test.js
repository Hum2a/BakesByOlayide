import {
  EMAIL_SEND_UNCERTAINTY_NOTE,
  UNCERTAIN_EMAIL_OUTCOME_SNIPPET,
  appendUncertaintyToFailureMessage,
  emailApiErrorDetail,
  formatEmailSendHttpFailure,
  formatEmailSendNetworkError,
  isUncertainEmailOutcomeMessage,
  readEmailApiBody,
} from './emailSendMessaging';

describe('email failure messaging', () => {
  it('detects the uncertain-outcome lead', () => {
    expect(isUncertainEmailOutcomeMessage('')).toBe(false);
    expect(isUncertainEmailOutcomeMessage(null)).toBe(false);
    expect(isUncertainEmailOutcomeMessage(`x ${UNCERTAIN_EMAIL_OUTCOME_SNIPPET}`)).toBe(true);
  });

  it('explains network errors as possibly already sent', () => {
    const message = formatEmailSendNetworkError(new Error('Failed to fetch'));
    expect(message).toContain(UNCERTAIN_EMAIL_OUTCOME_SNIPPET);
    expect(message).toContain('Failed to fetch');
    expect(message).toContain(EMAIL_SEND_UNCERTAINTY_NOTE);
  });

  it('reads JSON, empty, and HTML bodies', async () => {
    await expect(readEmailApiBody({ text: async () => '{"error":"nope"}' })).resolves.toEqual({ error: 'nope' });
    await expect(readEmailApiBody({ text: async () => '   ' })).resolves.toEqual({});
    const html = await readEmailApiBody({ text: async () => '<html>bad</html>' });
    expect(html._nonJsonBody).toContain('<html>');
  });

  it('prefers the API error string, then non-JSON, then the status', () => {
    expect(emailApiErrorDetail({ error: '  missing token  ' }, { status: 400 })).toBe('missing token');
    expect(emailApiErrorDetail({ _nonJsonBody: '<html>' }, { status: 502 })).toBe(
      'Server returned non-JSON (HTTP 502).'
    );
    expect(emailApiErrorDetail({}, { status: 500 })).toBe('Request failed (HTTP 500).');
  });

  it('adds the uncertainty note for gateway timeouts and ordinary failures', () => {
    const gateway = formatEmailSendHttpFailure({ error: 'upstream' }, { status: 504 });
    expect(gateway.startsWith(UNCERTAIN_EMAIL_OUTCOME_SNIPPET)).toBe(true);
    expect(gateway).toContain('upstream');
    expect(gateway).toContain(EMAIL_SEND_UNCERTAINTY_NOTE);

    const normal = formatEmailSendHttpFailure({ error: 'basket empty' }, { status: 400 });
    expect(normal.startsWith(UNCERTAIN_EMAIL_OUTCOME_SNIPPET)).toBe(false);
    expect(normal).toContain('basket empty');
    expect(normal).toContain(EMAIL_SEND_UNCERTAINTY_NOTE);
  });

  it('does not soften definitive auth and configuration failures', () => {
    expect(appendUncertaintyToFailureMessage('ZEPTOMAIL 401 invalid api token')).toBe(
      'ZEPTOMAIL 401 invalid api token'
    );
    expect(appendUncertaintyToFailureMessage('ZOHO_ORDERS_USER is not configured')).toBe(
      'ZOHO_ORDERS_USER is not configured'
    );
    expect(appendUncertaintyToFailureMessage('Access denied')).toBe('Access denied');
    expect(appendUncertaintyToFailureMessage('')).toBe(EMAIL_SEND_UNCERTAINTY_NOTE);
    expect(appendUncertaintyToFailureMessage('Please wait before trying again')).toBe(
      'Please wait before trying again'
    );
  });
});
