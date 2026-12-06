const mockSetDoc = jest.fn(() => Promise.resolve());
const mockAuth = { user: null };

jest.mock('firebase/firestore', () => ({
  doc: (...args) => {
    if (args.length === 1 && args[0] && args[0].path) return args[0];
    const parts = args.slice(1);
    return { id: parts[parts.length - 1], path: parts.join('/') };
  },
  collection: () => ({ id: 'inv-auto', path: 'invoices/inv-auto' }),
  setDoc: (...args) => mockSetDoc(...args),
  Timestamp: { now: () => ({ seconds: 1 }) },
}));

jest.mock('../firebase/firebase', () => ({
  db: {},
  auth: {
    get currentUser() {
      return mockAuth.user;
    },
  },
}));

const { saveOrderAndInvoiceToFirebase } = require('./firebaseOrder');

const order = {
  orderId: 'ORD-1',
  items: [{ name: 'Cake', price: 10, quantity: 2 }],
  total: 20,
  guestInfo: { email: 'a@b.co', name: 'A' },
};

describe('saveOrderAndInvoiceToFirebase', () => {
  beforeEach(() => {
    mockSetDoc.mockClear();
    mockAuth.user = null;
  });

  it('does nothing when the order is incomplete', async () => {
    await saveOrderAndInvoiceToFirebase(null);
    await saveOrderAndInvoiceToFirebase({ orderId: 'ORD-1' });
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('writes the public order and invoice for a guest', async () => {
    await saveOrderAndInvoiceToFirebase(order);
    const paths = mockSetDoc.mock.calls.map((call) => call[0].path);
    expect(paths).toEqual(['orders/ORD-1', 'invoices/inv-auto', 'orders/ORD-1']);
    expect(mockSetDoc.mock.calls[0][1]).toMatchObject({
      orderId: 'ORD-1',
      status: 'confirmed',
      total: 20,
    });
    expect(mockSetDoc.mock.calls[1][1]).toMatchObject({
      amount: 20,
      status: 'unpaid',
      customerEmail: 'a@b.co',
      items: [{ total: 20 }],
    });
    expect(mockSetDoc.mock.calls[2][1]).toEqual({ invoiceRef: 'invoices/inv-auto' });
    expect(mockSetDoc.mock.calls[2][2]).toEqual({ merge: true });
  });

  it('also writes the signed-in customer copies', async () => {
    mockAuth.user = { uid: 'user-9' };
    await saveOrderAndInvoiceToFirebase({ ...order, status: 'pending' });
    const paths = mockSetDoc.mock.calls.map((call) => call[0].path);
    expect(paths).toEqual([
      'orders/ORD-1',
      'users/user-9/Orders/ORD-1',
      'invoices/inv-auto',
      'users/user-9/Invoices/inv-auto',
      'orders/ORD-1',
      'users/user-9/Orders/ORD-1',
    ]);
    expect(mockSetDoc.mock.calls[0][1].status).toBe('pending');
  });

  it('swallows Firestore errors', async () => {
    mockSetDoc.mockRejectedValueOnce(new Error('denied'));
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(saveOrderAndInvoiceToFirebase(order)).resolves.toBeUndefined();
    error.mockRestore();
  });
});
