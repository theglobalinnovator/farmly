// src/components/layout/Navbar.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import {
  Storefront,
  CaretDown,
  Moon,
  ShoppingCartSimple,
  SignOut,
  SquaresFour,
  Sun,
} from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { useApp } from "@/app/context/AppContext";
import { useUI } from "@/components/providers/UIProvider";
import { scrollToId, scrollToTop } from "@/lib/scroll";
import { cn } from "@/lib/utils";

const sectionLinks = [
  { label: "Shop", id: "featured-products" },
  { label: "How it works", id: "how-it-works" },
  { label: "Reviews", id: "customer-reviews-section" },
];

export default function Navbar() {
  const {
    theme, setTheme, userRole, userName, vendorName, cart, setShowVendorLoginModal, logout,
  } = useApp();
  const { openCart } = useUI();
  const router = useRouter();
  const pathname = usePathname();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  const isDark = theme === "dark";
  const isGuest = userRole === "guest";
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const displayName = (userRole === "vendor" && vendorName ? vendorName : userName) || "Farmly user";
  const initials = displayName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  // Close the account menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const goToSection = (e: React.MouseEvent, id: string) => {
    if (pathname === "/") {
      e.preventDefault();
      scrollToId(id);
    }
  };

  const handleStartSelling = () => {
    setMenuOpen(false);
    setShowVendorLoginModal(true);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    router.push("/");
    await logout(); // clears the login cookies on the server, then the screen
    toast.success("You're logged out");
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 md:pt-4">
      <motion.nav
        aria-label="Main"
        initial={false}
        animate={{ maxWidth: scrolled ? 920 : 1200 }}
        transition={{ type: "spring", stiffness: 260, damping: 32 }}
        className={cn(
          "pointer-events-auto flex w-full items-center justify-between gap-2 rounded-full border px-2.5 py-2 md:px-3",
          "transition-[background-color,border-color,box-shadow] duration-300",
          scrolled
            ? "border-line bg-surface/85 shadow-[0_18px_40px_-24px_rgba(18,64,43,0.45)] backdrop-blur-xl"
            : "border-transparent bg-surface/55 backdrop-blur-md"
        )}
      >
        {/* Logo */}
        <Link
          href="/"
          onClick={(e) => {
            if (pathname === "/") {
              e.preventDefault();
              scrollToTop();
            }
          }}
          className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3"
        >
          <Image src="/logo-icon.png" alt="" width={34} height={34} priority className="rounded-full" />
          <span className="font-display text-xl font-extrabold tracking-tight text-ink md:text-2xl">farmly</span>
        </Link>

        {/* Section links (desktop) */}
        <ul className="hidden items-center md:flex" onMouseLeave={() => setHovered(null)}>
          {sectionLinks.map((link) => (
            <li key={link.id} className="relative">
              <Link
                href={`/#${link.id}`}
                onClick={(e) => goToSection(e, link.id)}
                onMouseEnter={() => setHovered(link.id)}
                className="relative z-10 block rounded-full px-4 py-2 text-sm font-semibold text-ink/80 transition-colors hover:text-ink"
              >
                {link.label}
              </Link>
              {hovered === link.id && (
                <motion.span
                  layoutId="nav-hover"
                  className="absolute inset-0 rounded-full bg-surface-2"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
            </li>
          ))}
          <li>
            {userRole === "consumer" ? (
              <button
                type="button"
                onClick={handleStartSelling}
                className="ml-1 block rounded-full px-4 py-2 text-sm font-semibold text-harvest-deep transition-colors hover:bg-harvest/10"
              >
                Sell on Farmly
              </button>
            ) : (
              <Link
                href={userRole === "vendor" ? "/sell" : "/login?mode=signup&role=vendor&next=%2Fsell"}
                className="ml-1 block rounded-full px-4 py-2 text-sm font-semibold text-harvest-deep transition-colors hover:bg-harvest/10"
              >
                Sell on Farmly
              </Link>
            )}
          </li>
        </ul>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="grid h-10 w-10 place-items-center overflow-hidden rounded-full text-ink transition-colors hover:bg-surface-2"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isDark ? "sun" : "moon"}
                initial={{ y: 14, opacity: 0, rotate: -40 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                exit={{ y: -14, opacity: 0, rotate: 40 }}
                transition={{ duration: 0.22 }}
              >
                {isDark ? <Sun size={20} weight="duotone" /> : <Moon size={20} weight="duotone" />}
              </motion.span>
            </AnimatePresence>
          </button>

          {/* Cart (desktop; on phones it lives in the bottom tab bar) */}
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open basket, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
            className="relative hidden h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-surface-2 md:grid"
          >
            <ShoppingCartSimple size={21} weight="duotone" />
            <AnimatePresence>
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22 }}
                  className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-harvest px-1 text-[11px] font-bold text-on-harvest"
                >
                  {cartCount}
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {isGuest ? (
            <Link
              href="/login"
              className="rounded-full bg-harvest px-4 py-2.5 text-sm font-bold text-on-harvest transition-transform hover:-translate-y-0.5 active:translate-y-0 md:px-5"
            >
              Log in
            </Link>
          ) : (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-surface-2"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-field text-sm font-bold text-sprout">
                  {initials}
                </span>
                <CaretDown
                  size={14}
                  weight="bold"
                  className={cn("text-muted transition-transform", menuOpen && "rotate-180")}
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 top-full mt-3 w-64 origin-top-right rounded-3xl border border-line bg-surface p-2 shadow-[0_24px_48px_-24px_rgba(18,64,43,0.45)]"
                  >
                    <div className="px-3 pb-3 pt-2">
                      <p className="truncate font-display text-base font-bold text-ink">{displayName}</p>
                      <p className="text-sm text-muted">
                        {userRole === "vendor" ? "Selling on Farmly" : "Shopping on Farmly"}
                      </p>
                    </div>
                    <div className="h-px bg-line" />
                    <div className="mt-2 space-y-0.5">
                      <Link
                        role="menuitem"
                        href="/account"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface-2"
                      >
                        <SquaresFour size={18} weight="duotone" className="text-leaf" />
                        My orders
                      </Link>
                      {userRole === "vendor" ? (
                        <Link
                          role="menuitem"
                          href="/sell"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface-2"
                        >
                          <Storefront size={18} weight="duotone" className="text-harvest-deep" />
                          My shop
                        </Link>
                      ) : (
                        <button
                          role="menuitem"
                          type="button"
                          onClick={handleStartSelling}
                          className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-ink hover:bg-surface-2"
                        >
                          <Storefront size={18} weight="duotone" className="text-harvest-deep" />
                          Start selling
                        </button>
                      )}
                      <button
                        role="menuitem"
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-chili hover:bg-chili/10"
                      >
                        <SignOut size={18} weight="duotone" />
                        Log out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </motion.nav>
    </header>
  );
}