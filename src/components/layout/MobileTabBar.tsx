// src/components/layout/MobileTabBar.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { House, Storefront, ShoppingCartSimple, Heart, UserCircle, type Icon } from "@phosphor-icons/react";
import { useApp } from "@/app/context/AppContext";
import { useUI } from "@/components/providers/UIProvider";
import { scrollToId, scrollToTop } from "@/lib/scroll";
import { loginHref } from "@/lib/redirect";
import { cn } from "@/lib/utils";

type TabKey = "home" | "shop" | "cart" | "saved" | "account";

function TabInner({ k, active, icon: TabIcon, label, badge }: { k: TabKey; active: TabKey; icon: Icon; label: string; badge?: number }) {
  return (
    <>
      {active === k && (
        <motion.span
          layoutId="tab-active"
          className="absolute inset-0 rounded-2xl bg-harvest/15"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      )}
      <span className="relative">
        <TabIcon size={24} weight={active === k ? "fill" : "regular"} className={active === k ? "text-harvest-deep" : "text-ink/70"} />
        <AnimatePresence>
          {!!badge && (
            <motion.span
              key={badge}
              initial={{ scale: 0.4 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              className="absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-harvest px-1 text-[10px] font-bold text-on-harvest"
            >
              {badge}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className={cn("relative", active === k ? "text-ink" : "text-ink/60")}>{label}</span>
    </>
  );
}

export default function MobileTabBar() {
  const { userRole, cart } = useApp();
  const { cartOpen, openCart } = useUI();
  const pathname = usePathname();
  const [pastHero, setPastHero] = useState(false);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setPastHero(y > window.innerHeight * 0.6));

  const isGuest = userRole === "guest";
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const accountHref = isGuest ? "/login" : userRole === "vendor" ? "/sell" : "/account";
  // Saved items live in the Favorites tab of /account. Guests log in first and land there.
  const savedHref = isGuest ? loginHref("/account?tab=favorites") : "/account?tab=favorites";
  const active: TabKey = cartOpen ? "cart" : pastHero ? "shop" : "home";

  const tabClass = "relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold";

  return (
    <nav aria-label="Quick navigation" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-safe md:hidden">
      <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-0.5 rounded-[1.75rem] border border-line bg-surface/90 p-1.5 shadow-[0_-8px_32px_-16px_rgba(18,64,43,0.35)] backdrop-blur-xl">
        <Link
          href="/"
          onClick={(e) => {
            if (pathname === "/") {
              e.preventDefault();
              scrollToTop();
            }
          }}
          className={tabClass}
        >
          <TabInner active={active} k="home" icon={House} label="Home" />
        </Link>
        <Link
          href="/#featured-products"
          onClick={(e) => {
            if (pathname === "/") {
              e.preventDefault();
              scrollToId("featured-products");
            }
          }}
          className={tabClass}
        >
          <TabInner active={active} k="shop" icon={Storefront} label="Shop" />
        </Link>
        <button type="button" onClick={openCart} className={tabClass} aria-label={`Basket, ${cartCount} items`}>
          <TabInner active={active} k="cart" icon={ShoppingCartSimple} label="Basket" badge={cartCount} />
        </button>
        <Link href={savedHref} className={tabClass}>
          <TabInner active={active} k="saved" icon={Heart} label="Saved" />
        </Link>
        <Link href={accountHref} className={tabClass}>
          <TabInner active={active} k="account" icon={UserCircle} label={isGuest ? "Log in" : "Account"} />
        </Link>
      </div>
    </nav>
  );
}