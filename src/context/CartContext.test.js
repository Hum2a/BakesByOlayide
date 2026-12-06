import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { cartLineId } from '../utils/cartLine';

const mockGetDoc = jest.fn();
const mockSetDoc = jest.fn(() => Promise.resolve());
const mockAuth = { user: null, listeners: [] };

jest.mock('firebase/firestore', () => ({
  doc: (...args) => ({ path: args.slice(1).join('/') }),
  getDoc: (...args) => mockGetDoc(...args),
  setDoc: (...args) => mockSetDoc(...args),
}));

jest.mock('../firebase/firebase', () => ({
  db: {},
  auth: {
    get currentUser() {
      return mockAuth.user;
    },
    onAuthStateChanged(callback) {
      mockAuth.listeners.push(callback);
      return () => {
        mockAuth.listeners = mockAuth.listeners.filter((listener) => listener !== callback);
      };
    },
  },
}));

const { CartProvider, useCart } = require('./CartContext');

function Probe() {
  const cart = useCart();
  return (
    <div>
      <span data-testid="lines">{cart.cart.map((item) => `${item.id}:${item.quantity}`).join('|')}</span>
      <span data-testid="count">{cart.totalItems}</span>
      <span data-testid="price">{cart.totalPrice}</span>
      <span data-testid="loading">{String(cart.loading)}</span>
      <button type="button" onClick={() => cart.addToCart({ id: 'cake-1', cakeId: 'cake-1', name: 'Cake', price: 10, quantity: 3, notes: 'hi' })}>
        add
      </button>
      <button type="button" onClick={() => cart.addToCart({ id: 'cake-1', cakeId: 'cake-1', name: 'Cake', price: 10, quantity: 0, notes: 'plain' })}>
        add-plain
      </button>
      <button type="button" onClick={() => cart.updateQuantity(cart.cart[0]?.id, 0)}>
        zero
      </button>
      <button type="button" onClick={() => cart.removeFromCart(cart.cart[0]?.id)}>
        remove
      </button>
      <button type="button" onClick={() => cart.clearCart()}>
        clear
      </button>
    </div>
  );
}

function line(notes, quantity, price = 10) {
  const item = { id: 'cake-1', cakeId: 'cake-1', notes, price, quantity };
  return { ...item, id: cartLineId(item) };
}

async function settle(user) {
  const view = render(
    <CartProvider>
      <Probe />
    </CartProvider>
  );
  await act(async () => {
    await mockAuth.listeners[0](user);
  });
  await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
  return view;
}

describe('CartProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    mockAuth.user = null;
    mockAuth.listeners = [];
    mockGetDoc.mockReset();
    mockSetDoc.mockReset();
    mockSetDoc.mockResolvedValue(undefined);
  });

  it('keeps a guest basket that was already in localStorage', async () => {
    const saved = line('', 2, 5);
    localStorage.setItem('cart', JSON.stringify([saved]));
    await settle(null);
    expect(screen.getByTestId('lines')).toHaveTextContent(`${saved.id}:2`);
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(screen.getByTestId('price')).toHaveTextContent('10');
    expect(JSON.parse(localStorage.getItem('cart'))).toEqual([saved]);
  });

  it('ignores a corrupt saved basket', async () => {
    localStorage.setItem('cart', '{');
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await settle(null);
    expect(screen.getByTestId('lines')).toHaveTextContent('');
    error.mockRestore();
  });

  it('adds the requested quantity and keeps a different note as another line', async () => {
    await settle(null);
    fireEvent.click(screen.getByText('add'));
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('3'));
    fireEvent.click(screen.getByText('add'));
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('6'));
    fireEvent.click(screen.getByText('add-plain'));
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('7'));
    expect(screen.getByTestId('lines').textContent.split('|')).toHaveLength(2);
    expect(screen.getByTestId('price')).toHaveTextContent('70');
  });

  it('does not double a basket on refresh when it already belongs to the signed-in user', async () => {
    const saved = line('hi', 2);
    localStorage.setItem('cart', JSON.stringify([saved]));
    localStorage.setItem('cart-owner', 'user-1');
    mockAuth.user = { uid: 'user-1' };
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ items: [saved] }),
    });
    await settle({ uid: 'user-1' });
    expect(screen.getByTestId('lines')).toHaveTextContent(`${saved.id}:2`);
    expect(mockSetDoc).toHaveBeenCalled();
  });

  it('adds a guest basket into the account basket on sign-in', async () => {
    const saved = line('hi', 1);
    localStorage.setItem('cart', JSON.stringify([saved]));
    localStorage.setItem('cart-owner', 'guest');
    mockAuth.user = { uid: 'user-1' };
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ items: [{ ...saved, quantity: 1 }] }),
    });
    await settle({ uid: 'user-1' });
    expect(screen.getByTestId('lines')).toHaveTextContent(`${saved.id}:2`);
    expect(localStorage.getItem('cart-owner')).toBe('user-1');
  });

  it('keeps the local basket when the account cart cannot be read', async () => {
    const saved = line('', 4, 3);
    localStorage.setItem('cart', JSON.stringify([saved]));
    mockAuth.user = { uid: 'user-1' };
    mockGetDoc.mockRejectedValue(new Error('offline'));
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    await settle({ uid: 'user-1' });
    expect(screen.getByTestId('lines')).toHaveTextContent(`${saved.id}:4`);
    expect(mockSetDoc).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('removes a line when the quantity drops below 1 or the line is deleted', async () => {
    await settle(null);
    fireEvent.click(screen.getByText('add'));
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('3'));
    fireEvent.click(screen.getByText('zero'));
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('0'));
    fireEvent.click(screen.getByText('add'));
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('3'));
    fireEvent.click(screen.getByText('remove'));
    await waitFor(() => expect(screen.getByTestId('lines')).toHaveTextContent(''));
  });

  it('clears a guest basket and a signed-in basket', async () => {
    localStorage.setItem('cart', JSON.stringify([line('', 1)]));
    const guest = await settle(null);
    fireEvent.click(screen.getByText('clear'));
    await waitFor(() => expect(localStorage.getItem('cart')).toBe('[]'));
    expect(localStorage.getItem('cart-owner')).toBe('guest');
    guest.unmount();

    mockAuth.user = { uid: 'user-1' };
    mockGetDoc.mockResolvedValue({ exists: () => false, data: () => ({}) });
    mockAuth.listeners = [];
    await settle({ uid: 'user-1' });
    fireEvent.click(screen.getByText('clear'));
    await waitFor(() => expect(localStorage.getItem('cart-owner')).toBe('user-1'));
    expect(mockSetDoc).toHaveBeenCalledWith(
      { path: 'userCarts/user-1' },
      { items: [] },
      { merge: true }
    );
  });
});
