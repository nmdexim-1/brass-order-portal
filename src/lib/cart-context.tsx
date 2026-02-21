"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { CartItem } from "./types";

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (recordId: string) => void;
  updateQuantity: (recordId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("brass_cart");
    if (stored) {
      try {
        setItems(JSON.parse(stored));
      } catch {
        localStorage.removeItem("brass_cart");
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("brass_cart", JSON.stringify(items));
  }, [items]);

  const addItem = (item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.recordId === item.recordId);
      if (existing) {
        return prev.map((i) =>
          i.recordId === item.recordId
            ? { ...i, quantity: i.quantity + item.quantity }
            : i
        );
      }
      return [...prev, item];
    });
  };

  const removeItem = (recordId: string) => {
    setItems((prev) => prev.filter((i) => i.recordId !== recordId));
  };

  const updateQuantity = (recordId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(recordId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.recordId === recordId ? { ...i, quantity } : i))
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
}
