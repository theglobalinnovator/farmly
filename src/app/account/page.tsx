// src/app/account/page.tsx: the shopper's dashboard
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Package, Heart, UsersThree, Star, Minus, Plus, X, MapPin } from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { useApp, type Product } from "@/app/context/AppContext";
import { useUI } from "@/components/providers/UIProvider";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useTabParam } from "@/hooks/useTabParam";
import DashboardTabs, { type DashTab } from "@/components/dashboard/DashboardTabs";
import {
  btnPrimary, btnQuiet, card, field, EmptyState, OrderProgress, ProductThumb, StatusPill, formatDate,
} from "@/components/dashboard/bits";
import { cn, formatNaira } from "@/lib/utils";

const TABS = ["orders", "favorites", "together", "review"] as const;
type Tab = (typeof TABS)[number];
const SHARES_PER_CRATE = 4;

function AccountDashboard() {
  const { userName, products, orders, favorites, toggleFavorite, addToCart, addReview } = useApp();
  const { openCart } = useUI();
  const { ready } = useRequireAuth();
  const [tab, setTab] = useTabParam(TABS, "orders");

  const [shareProduct, setShareProduct] = useState<Product | null>(null);
  const [shares, setShares] = useState(1);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [posting, setPosting] = useState(false);

  // Close the share window with Escape
  useEffect(() => {
    if (!shareProduct) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShareProduct(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shareProduct]);

  if (!ready) {
    return <p className="grid min-h-[60dvh] place-items-center text-muted">Loading your account...</p>;
  }

  const firstName = userName.split(" ")[0] || "there";
  const saved = products.filter((p) => favorites.includes(p.id));
  const shareable = products.filter((p) => p.isCluster || p.tag === "cluster");
  const sortedOrders = [...orders].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const tabs: DashTab<Tab>[] = [
    { id: "orders", label: "My orders", icon: Package, count: orders.length },
    { id: "favorites", label: "Saved", icon: Heart, count: saved.length },
    { id: "together", label: "Buy together", icon: UsersThree },
    { id: "review", label: "Write a review", icon: Star },
  ];

  const addOne = (p: Product) => {
    addToCart(p);
    toast.success(`${p.name} added to basket`);
    openCart();
  };

  const addShares = () => {
    if (!shareProduct) return;
    const sharePrice = shareProduct.price / SHARES_PER_CRATE;
    addToCart({
      ...shareProduct,
      // Same product + same number of shares stacks in the basket instead of adding a new line
      id: `${shareProduct.id}_share_${shares}`,
      name: `${shareProduct.name} (${shares} of ${SHARES_PER_CRATE} shares)`,
      price: sharePrice * shares,
    });
    toast.success("Your share is in the basket");
    setShareProduct(null);
    setShares(1);
    openCart();
  };

  const postReview = async () => {
    if (posting) return;
    if (!comment.trim()) {
      toast.error("Write a few words about your order.");
      return;
    }
    setPosting(true);
    try {
      await addReview({ name: userName, stars, comment: comment.trim(), date: new Date().toISOString().split("T")[0] });
      setComment("");
      setStars(5);
      toast.success("Review posted. Thank you!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "We couldn't post your review. Try again.");
    } finally {
      setPosting(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-10 pt-4 md:pt-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">Hi, {firstName}</h1>
          <p className="mt-1 text-muted">Your orders, saved produce and reviews in one place.</p>
        </div>
        <Link href="/" className={btnQuiet}>Keep shopping</Link>
      </header>

      <div className="mt-6">
        <DashboardTabs tabs={tabs} active={tab} onChange={setTab} layoutId="account-tab" />
      </div>

      <section className="mt-6" role="tabpanel">
        {/* ORDERS */}
        {tab === "orders" &&
          (sortedOrders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No orders yet"
              text="When you check out, your orders and how far along they are will show up here."
              action={<Link href="/#featured-products" className={btnPrimary}>Browse produce</Link>}
            />
          ) : (
            <ul className="space-y-3">
              {sortedOrders.map((o) => (
                <li key={o.id} className={cn(card, "p-5")}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-muted">Order {o.id}, placed {formatDate(o.date)}</p>
                      <p className="mt-1 font-semibold">{o.items}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-xl font-extrabold tabular-nums">{formatNaira(Number(o.amount))}</p>
                      <div className="mt-1"><StatusPill status={o.status} /></div>
                    </div>
                  </div>
                  <OrderProgress status={o.status} className="mt-5" />
                </li>
              ))}
            </ul>
          ))}

        {/* SAVED */}
        {tab === "favorites" &&
          (saved.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Nothing saved yet"
              text="Tap the heart on any product to keep it here for later."
              action={<Link href="/#featured-products" className={btnPrimary}>Browse produce</Link>}
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((p) => (
                <li key={p.id} className={cn(card, "flex flex-col p-3")}>
                  <ProductThumb src={p.image} alt={p.name} className="h-40 rounded-[1.25rem]" />
                  <div className="flex flex-1 flex-col px-2 pb-1 pt-3">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted">
                      <MapPin size={14} weight="duotone" className="shrink-0 text-leaf" /> {p.location}
                    </p>
                    <p className="mt-2 font-display text-lg font-bold tabular-nums">
                      {formatNaira(p.price)}
                      {p.stockUnit && <span className="font-sans text-sm font-medium text-muted"> per {p.stockUnit.toLowerCase()}</span>}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => addOne(p)} className={cn(btnPrimary, "flex-1 py-2.5")}>
                        Add to basket
                      </button>
                      <button
                        type="button"
                        onClick={() => { toggleFavorite(p.id); toast("Removed from saved"); }}
                        aria-label={`Remove ${p.name} from saved`}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-chili hover:bg-chili/10"
                      >
                        <Heart size={18} weight="fill" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {/* BUY TOGETHER */}
        {tab === "together" && (
          <div className="space-y-4">
            <div className={cn(card, "bg-surface-2 p-5")}>
              <p className="font-display text-lg font-bold">How buying together works</p>
              <p className="mt-1 max-w-2xl text-sm text-muted">
                Some crates are split into {SHARES_PER_CRATE} equal shares. Pick how many shares you want and pay only for those, while other buyers take the rest.
              </p>
            </div>
            {shareable.length === 0 ? (
              <EmptyState
                icon={UsersThree}
                title="No shared crates right now"
                text="When farms offer crates you can share with other buyers, they'll appear here."
              />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shareable.map((p) => (
                  <li key={p.id} className={cn(card, "flex flex-col p-3")}>
                    <ProductThumb src={p.image} alt={p.name} className="h-40 rounded-[1.25rem]" />
                    <div className="flex flex-1 flex-col px-2 pb-1 pt-3">
                      <p className="truncate font-semibold">{p.name}</p>
                      <p className="mt-2 font-display text-lg font-bold tabular-nums">
                        {formatNaira(p.price / SHARES_PER_CRATE)}
                        <span className="font-sans text-sm font-medium text-muted"> per share</span>
                      </p>
                      <p className="text-sm text-muted">
                        Whole {(p.stockUnit || "crate").toLowerCase()}: {formatNaira(p.price)}
                      </p>
                      <button
                        type="button"
                        onClick={() => { setShareProduct(p); setShares(1); }}
                        className={cn(btnPrimary, "mt-3 py-2.5")}
                      >
                        Choose your share
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* WRITE A REVIEW */}
        {tab === "review" && (
          <div className={cn(card, "max-w-xl p-6")}>
            <h2 className="font-display text-xl font-bold">How was your order?</h2>
            <p className="mt-1 text-sm text-muted">Your review appears on the Farmly home page with your name.</p>

            <div className="mt-5 flex gap-1" role="group" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStars(s)}
                  aria-label={`${s} star${s > 1 ? "s" : ""}`}
                  aria-pressed={s === stars}
                  className="grid h-11 w-11 place-items-center rounded-full text-harvest hover:bg-surface-2"
                >
                  <Star size={26} weight={s <= stars ? "fill" : "regular"} />
                </button>
              ))}
            </div>

            <label htmlFor="review-text" className="sr-only">Your review</label>
            <textarea
              id="review-text"
              rows={4}
              maxLength={1000}
              placeholder="Was the produce fresh? Did it arrive on time?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className={cn(field, "mt-4 resize-none")}
            />
            <button type="button" onClick={postReview} disabled={posting} className={cn(btnPrimary, "mt-4")}>
              {posting ? "Posting..." : "Post review"}
            </button>
          </div>
        )}
      </section>

      {/* CHOOSE YOUR SHARE */}
      <AnimatePresence>
        {shareProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-end justify-center bg-field/60 p-3 backdrop-blur-sm sm:items-center"
            onMouseDown={(e) => e.target === e.currentTarget && setShareProduct(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="share-title"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="w-full max-w-md rounded-[2rem] border border-line bg-surface p-6 text-ink shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 id="share-title" className="font-display text-2xl font-extrabold tracking-tight">Choose your share</h2>
                  <p className="mt-1 truncate text-sm text-muted">{shareProduct.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareProduct(null)}
                  aria-label="Close"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2 hover:bg-line"
                >
                  <X size={18} weight="bold" />
                </button>
              </div>

              <div className="mt-6 flex items-center justify-between rounded-2xl bg-surface-2 p-3">
                <button
                  type="button"
                  onClick={() => setShares((s) => Math.max(1, s - 1))}
                  disabled={shares <= 1}
                  aria-label="One share fewer"
                  className="grid h-11 w-11 place-items-center rounded-full bg-surface disabled:opacity-40"
                >
                  <Minus size={16} weight="bold" />
                </button>
                <p className="text-center font-semibold tabular-nums" aria-live="polite">
                  {shares} of {SHARES_PER_CRATE} shares
                </p>
                <button
                  type="button"
                  onClick={() => setShares((s) => Math.min(SHARES_PER_CRATE, s + 1))}
                  disabled={shares >= SHARES_PER_CRATE}
                  aria-label="One share more"
                  className="grid h-11 w-11 place-items-center rounded-full bg-surface disabled:opacity-40"
                >
                  <Plus size={16} weight="bold" />
                </button>
              </div>

              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-muted">You pay</span>
                <span className="font-display text-2xl font-extrabold tabular-nums">
                  {formatNaira((shareProduct.price / SHARES_PER_CRATE) * shares)}
                </span>
              </div>

              <button type="button" onClick={addShares} className={cn(btnPrimary, "mt-5 w-full py-4 text-base")}>
                Add to basket
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

// useSearchParams (inside useTabParam) needs a Suspense boundary
export default function AccountPage() {
  return (
    <Suspense fallback={null}>
      <AccountDashboard />
    </Suspense>
  );
}