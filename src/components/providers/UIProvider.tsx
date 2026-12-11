// src/components/providers/UIProvider.tsx
"use client";

import { createContext, useCallback, useContext, useState } from "react";

/** App-wide UI state that isn't data: which drawers/sheets are open. */
interface UIContextType {
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  openCart: () => void;
  closeCart: () => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [cartOpen, setCartOpen] = useState(false);
  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  return (
    <UIContext.Provider value={{ cartOpen, setCartOpen, openCart, closeCart }}>
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used inside a UIProvider");
  return ctx;
}