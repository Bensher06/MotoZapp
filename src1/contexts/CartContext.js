import React, { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  getCartItems,
  upsertCartItem,
  removeCartItem as removeCartItemAPI,
  clearCartItems,
} from '../utils/supabaseRest';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch cart from Supabase when user logs in
  const fetchCart = useCallback(async () => {
    if (!user?.email) {
      setItems([]);
      return;
    }
    
    try {
      setLoading(true);
      const cartData = await getCartItems(user.email);
      if (cartData && Array.isArray(cartData)) {
        // Map Supabase data to local cart format
        const mappedItems = cartData.map(item => ({
          id: item.product_id,
          name: item.product_name,
          price: item.product_price,
          image: item.product_image,
          shopId: item.shop_id,
          shopName: item.shop_name,
          brand: item.brand,
          category: item.category,
          quantity: item.quantity,
        }));
        setItems(mappedItems);
      }
    } catch (error) {
      console.warn('Failed to fetch cart:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (product, quantity = 1) => {
    // Update local state immediately for responsiveness
    setItems((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: i.quantity + quantity } : i,
        );
      }
      return [...prev, { ...product, quantity }];
    });

    // Sync with Supabase if user is logged in
    if (user?.email) {
      try {
        const existingItem = items.find(i => i.id === product.id);
        const newQuantity = existingItem ? existingItem.quantity + quantity : quantity;
        
        await upsertCartItem({
          customer_email: user.email,
          product_id: product.id,
          product_name: product.name,
          product_price: product.price,
          product_image: product.image,
          shop_id: product.shopId,
          shop_name: product.shopName,
          brand: product.brand,
          category: product.category,
          quantity: newQuantity,
        });
      } catch (error) {
        console.warn('Failed to sync cart item to Supabase:', error);
      }
    }
  };

  const updateQuantity = async (productId, newQuantity) => {
    if (newQuantity <= 0) {
      return removeFromCart(productId);
    }

    // Update local state
    setItems((prev) =>
      prev.map((i) =>
        i.id === productId ? { ...i, quantity: newQuantity } : i
      )
    );

    // Sync with Supabase
    if (user?.email) {
      try {
        const item = items.find(i => i.id === productId);
        if (item) {
          await upsertCartItem({
            customer_email: user.email,
            product_id: productId,
            product_name: item.name,
            product_price: item.price,
            product_image: item.image,
            shop_id: item.shopId,
            shop_name: item.shopName,
            brand: item.brand,
            category: item.category,
            quantity: newQuantity,
          });
        }
      } catch (error) {
        console.warn('Failed to update cart item quantity:', error);
      }
    }
  };

  const removeFromCart = async (productId) => {
    // Update local state
    setItems((prev) => prev.filter((i) => i.id !== productId));

    // Sync with Supabase
    if (user?.email) {
      try {
        await removeCartItemAPI(user.email, productId);
      } catch (error) {
        console.warn('Failed to remove cart item from Supabase:', error);
      }
    }
  };

  const clearCart = async () => {
    // Update local state
    setItems([]);

    // Sync with Supabase
    if (user?.email) {
      try {
        await clearCartItems(user.email);
      } catch (error) {
        console.warn('Failed to clear cart in Supabase:', error);
      }
    }
  };

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{
        items,
        loading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        fetchCart,
        total,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
