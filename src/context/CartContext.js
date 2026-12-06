import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { cartLineId } from '../utils/cartLine';

const CartContext = createContext();
const CART_OWNER_KEY = 'cart-owner';

export const useCart = () => {
  return useContext(CartContext);
};

function readLocalCart() {
  try {
    const savedCart = localStorage.getItem('cart');
    if (!savedCart) return [];
    const parsedCart = JSON.parse(savedCart);
    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch (error) {
    console.error('Error loading cart from localStorage:', error);
    return [];
  }
}

function lineQuantity(item) {
  const qty = Math.round(Number(item?.quantity));
  return Number.isFinite(qty) && qty > 0 ? qty : 1;
}

function mergeLines(primary, extra, mode) {
  const merged = primary.map((item) => ({ ...item }));
  extra.forEach((item) => {
    const id = item.id;
    const index = merged.findIndex((existing) => existing.id === id);
    if (index < 0) {
      merged.push({ ...item });
      return;
    }
    const nextQty =
      mode === 'sum'
        ? lineQuantity(merged[index]) + lineQuantity(item)
        : Math.max(lineQuantity(merged[index]), lineQuantity(item));
    merged[index] = { ...merged[index], quantity: nextQty };
  });
  return merged;
}

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => readLocalCart());
  const [totalItems, setTotalItems] = useState(0);
  const [totalPrice, setTotalPrice] = useState(0);
  const [loading, setLoading] = useState(true);
  const cartRef = useRef(cart);
  const hydratedRef = useRef(false);
  const lastSavedRef = useRef('');

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const saveCart = async (cartItems, userId) => {
    try {
      localStorage.setItem('cart', JSON.stringify(cartItems));
      if (userId) {
        localStorage.setItem(CART_OWNER_KEY, userId);
        try {
          await setDoc(doc(db, 'userCarts', userId), { items: cartItems }, { merge: true });
        } catch (error) {
          console.log('Firebase cart sync failed, using localStorage only:', error.message);
        }
      } else {
        localStorage.setItem(CART_OWNER_KEY, 'guest');
      }
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      try {
        const localCart = readLocalCart();
        const owner = localStorage.getItem(CART_OWNER_KEY);
        const current = cartRef.current || [];

        if (user) {
          let firebaseCart = [];
          let firebaseOk = false;
          try {
            const cartDoc = await getDoc(doc(db, 'userCarts', user.uid));
            firebaseOk = true;
            if (cartDoc.exists() && Array.isArray(cartDoc.data().items)) {
              firebaseCart = cartDoc.data().items;
            }
          } catch (error) {
            console.log('Firebase cart sync failed, using localStorage:', error.message);
          }

          let next = firebaseOk && firebaseCart.length ? firebaseCart : localCart;
          if (firebaseOk && owner !== user.uid) {
            next = mergeLines(firebaseCart, localCart, 'sum');
            next = mergeLines(next, current, 'max');
          } else if (firebaseOk) {
            next = mergeLines(next, current, 'max');
          }

          if (!cancelled) {
            lastSavedRef.current = JSON.stringify(next);
            setCart(next);
          }
          if (firebaseOk) {
            await saveCart(next, user.uid);
          }
        } else if (!cancelled) {
          const next = current.length ? current : localCart;
          lastSavedRef.current = JSON.stringify(next);
          setCart(next);
        }
      } catch (error) {
        console.error('Error loading cart:', error);
        if (!cancelled) setCart(readLocalCart());
      } finally {
        if (!cancelled) {
          hydratedRef.current = true;
          setLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const items = cart.reduce((total, item) => total + lineQuantity(item), 0);
    const price = cart.reduce((total, item) => total + (Number(item.price) || 0) * lineQuantity(item), 0);
    setTotalItems(items);
    setTotalPrice(price);

    if (!hydratedRef.current) return;
    const serialized = JSON.stringify(cart);
    if (serialized === lastSavedRef.current) return;
    lastSavedRef.current = serialized;
    saveCart(cart, auth.currentUser?.uid);
  }, [cart]);

  const addToCart = (item) => {
    const qty = lineQuantity(item);
    const id = cartLineId(item);
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === id);
      if (existingItem) {
        return prevCart.map((cartItem) =>
          cartItem.id === id
            ? { ...cartItem, ...item, id, quantity: lineQuantity(cartItem) + qty }
            : cartItem
        );
      }
      return [...prevCart, { ...item, id, quantity: qty }];
    });
  };

  const removeFromCart = (itemId) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== itemId));
  };

  const updateQuantity = (itemId, quantity) => {
    if (quantity < 1) {
      removeFromCart(itemId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => (item.id === itemId ? { ...item, quantity } : item))
    );
  };

  const clearCart = async () => {
    setCart([]);
    localStorage.removeItem('cart');
    const user = auth.currentUser;
    if (user) {
      localStorage.setItem(CART_OWNER_KEY, user.uid);
      try {
        await setDoc(doc(db, 'userCarts', user.uid), { items: [] }, { merge: true });
      } catch (error) {
        console.error('Error clearing cart in Firebase:', error);
      }
    } else {
      localStorage.setItem(CART_OWNER_KEY, 'guest');
    }
  };

  const value = {
    cart,
    totalItems,
    totalPrice,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    loading,
    setCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
