// src/components/layout/CartDrawer.tsx
"use client";

import { useState } from "react";
import { Drawer } from "vaul";
import { AnimatePresence, motion } from "motion/react";
import { Basket, Minus, Plus, ShieldCheck, Trash, X } from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { useApp } from "@/app/context/AppContext";
import { useUI } from "@/components/providers/UIProvider";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { scrollToId } from "@/lib/scroll";
import { cn, formatNaira } from "@/lib/utils";

const isImageUrl = (src?: string) => !!src && (src.startsWith("http") || src.startsWith("data:"));

/**
 * The one basket for the whole app.
 * Phones: swipe-up sheet from the bottom. Tablet/desktop: floating panel on the right.
 */
export default function CartDrawer() {
  const { cart, updateCartQuantity, removeFromCart, clearCart, createOrder, userName } = useApp();
  const { cartOpen, setCartOpen, closeCart } = useUI();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const itemCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const total = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  // Same checkout logic as before, now in one place
  const handleCheckout = async () => {
    if (cart.length === 0 || isCheckingOut) return;
    setIsCheckingOut(true);
    const loadingToast = toast.loading("Placing your order...");
    const itemsSummary = cart.map((item) => `${item.product.name} (x${item.quantity})`).join(", ");

    try {
      const savedOrder = await createOrder({
        buyer: userName || "Consumer Buyer",
        items: itemsSummary,
        amount: total,
        status: "Processing",
      });
      if (!savedOrder) throw new Error("We couldn't place your order. Check your connection and try again.");

      clearCart();
      closeCart();
      toast.success(`Order placed. Your order number is ${savedOrder.id}.`, { id: loadingToast });
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error(error instanceof Error ? error.message : "Checkout failed. Try again.", { id: loadingToast });
    } finally {
      setIsCheckingOut(false);
    }
  };

  const browseProduce = () => {
    closeCart();
    setTimeout(() => scrollToId("featured-products"), 250);
  };

  return (
    <Drawer.Root open={cartOpen} onOpenChange={setCartOpen} direction={isDesktop ? "right" : "bottom"}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[60] bg-field/40 backdrop-blur-[2px]" />
        <Drawer.Content
          aria-describedby={undefined}
          style={isDesktop ? ({ "--initial-transform": "calc(100% + 12px)" } as React.CSSProperties) : undefined}
          className={cn(
            "fixed z-[70] flex flex-col bg-surface text-ink outline-none",
            isDesktop
              ? "bottom-3 right-3 top-3 w-[min(440px,calc(100vw-24px))] rounded-[2rem] border border-line shadow-2xl"
              : "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-[2rem] border-t border-line"
          )}
        >
          {!isDesktop && <div aria-hidden className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-line" />}

          {/* Header */}
          <div className="flex items-center justify-between px-5 pb-3 pt-4 md:px-6 md:pt-6">
            <div>
              <Drawer.Title className="font-display text-2xl font-extrabold tracking-tight">Your basket</Drawer.Title>
              <p className="text-sm text-muted">
                {itemCount === 0 ? "Nothing added yet" : `${itemCount} item${itemCount === 1 ? "" : "s"}`}
              </p>
            </div>
            <Drawer.Close
              aria-label="Close basket"
              className="grid h-10 w-10 place-items-center rounded-full bg-surface-2 text-ink transition-colors hover:bg-line"
            >
              <X size={18} weight="bold" />
            </Drawer.Close>
          </div>

          {/* Items */}
          <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 md:px-6">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <span className="grid h-20 w-20 place-items-center rounded-full bg-surface-2 text-harvest-deep">
                  <Basket size={40} weight="duotone" />
                </span>
                <p className="font-display text-xl font-bold">Your basket is empty</p>
                <p className="max-w-[16rem] text-sm text-muted">Add fresh produce from local farms and it will show up here.</p>
                <button
                  type="button"
                  onClick={browseProduce}
                  className="mt-2 rounded-full bg-harvest px-6 py-3 text-sm font-bold text-on-harvest"
                >
                  Browse produce
                </button>
              </div>
            ) : (
              <ul className="space-y-3">
                <AnimatePresence initial={false}>
                  {cart.map((item) => (
                    <motion.li
                      key={item.product.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                      className="flex gap-3 rounded-3xl border border-line bg-canvas/60 p-3"
                    >
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                        {isImageUrl(item.product.image) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.product.image} alt={item.product.name} className="h-full w-full object-cover" />
                        ) : (
                          <span className="grid h-full w-full place-items-center text-3xl">{item.product.image || "📦"}</span>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{item.product.name}</p>
                            <p className="text-sm text-muted">
                              {formatNaira(item.product.price)}
                              {item.product.stockUnit ? ` per ${item.product.stockUnit.toLowerCase()}` : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product.id)}
                            aria-label={`Remove ${item.product.name}`}
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-chili/10 hover:text-chili"
                          >
                            <Trash size={16} weight="duotone" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-line bg-surface">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="grid h-8 w-8 place-items-center rounded-full hover:bg-surface-2"
                            >
                              <Minus size={14} weight="bold" />
                            </button>
                            <span className="w-8 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="grid h-8 w-8 place-items-center rounded-full hover:bg-surface-2"
                            >
                              <Plus size={14} weight="bold" />
                            </button>
                          </div>
                          <span className="font-display text-base font-bold tabular-nums">
                            {formatNaira(item.product.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </div>

          {/* Footer */}
          {cart.length > 0 && (
            <div className="border-t border-line px-5 pb-safe pt-4 md:px-6 md:pb-6">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-muted">Subtotal</span>
                <span className="font-display text-2xl font-extrabold tabular-nums">{formatNaira(total)}</span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                <ShieldCheck size={14} weight="duotone" className="text-leaf" />
                Your payment is held safely until your order arrives.
              </p>
              <button
                type="button"
                onClick={handleCheckout}
                disabled={isCheckingOut}
                className="mt-4 w-full rounded-full bg-harvest py-4 text-base font-bold text-on-harvest transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {isCheckingOut ? "Placing order..." : "Checkout"}
              </button>
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}