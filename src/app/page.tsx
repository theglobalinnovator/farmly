"use client";

// PHASE 1c: plain-language copy. Layout and styling are unchanged; the visual redesign comes later.

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, ArrowRight, MapPin, Star, Shield, Users, Layers, Sparkles, X,
  Globe, ShieldCheck, Heart
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useApp, Product } from "./context/AppContext";
import { useUI } from "@/components/providers/UIProvider";
import { loginHref } from "@/lib/redirect";

function RotatingTypingText() {
  const words = ["from farms.", "at farm prices."];
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentText, setCurrentText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    const fullWord = words[currentWordIndex];
    const typingSpeed = isDeleting ? 40 : 80;

    if (!isDeleting && currentText === fullWord) {
      timer = setTimeout(() => setIsDeleting(true), 2500);
    } else if (isDeleting && currentText === "") {
      setIsDeleting(false);
      setCurrentWordIndex((prev) => (prev + 1) % words.length);
    } else {
      timer = setTimeout(() => {
        setCurrentText(
          isDeleting
            ? fullWord.substring(0, currentText.length - 1)
            : fullWord.substring(0, currentText.length + 1)
        );
      }, typingSpeed);
    }
    return () => clearTimeout(timer);
  }, [currentText, isDeleting, currentWordIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className="relative inline-block min-w-[280px] sm:min-w-[400px] text-left">
      {/* Screen readers get the full phrase once instead of letter-by-letter typing */}
      <span className="sr-only">straight from farms, at farm prices.</span>
      <span aria-hidden className="bg-gradient-to-r bg-clip-text text-transparent from-emerald-600 via-emerald-500 to-teal-500 dark:from-emerald-400 dark:via-emerald-400 dark:to-teal-300">
        {currentText}
      </span>
      <span aria-hidden className="absolute -mr-1 inline-block w-[3px] h-[80%] bottom-2 ml-1 bg-emerald-500 animate-pulse" />
    </span>
  );
}

function ScrollRevealSection({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      {children}
    </motion.section>
  );
}

export default function Home() {
  const {
    theme, userRole, products,
    addToCart, favorites, toggleFavorite, reviews
  } = useApp();

  const router = useRouter();
  const { openCart } = useUI();
  const handledAdd = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [howItWorksIndex, setHowItWorksIndex] = useState(0);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");

  useEffect(() => { setMounted(true); }, []);

  // Guest tapped "Add to basket" → logged in → came back with ?add=<id>: finish the job
  useEffect(() => {
    if (userRole !== "consumer" || products.length === 0 || handledAdd.current) return;
    const id = new URLSearchParams(window.location.search).get("add");
    if (!id) return;
    handledAdd.current = true;
    const product = products.find((p) => p.id === id);
    router.replace("/", { scroll: false });
    if (product) {
      addToCart(product);
      toast.success(`${product.name} added to basket`);
      openCart();
    }
  }, [products, userRole]); // eslint-disable-line react-hooks/exhaustive-deps

  const isDark = theme === "dark";

  const howItWorksSlides = [
    {
      title: "1. Skip the busy market",
      desc: "No more losing half a day in crowded markets or guessing what prices will be today. Browse what local farms have and order from your phone.",
      illustration: <Layers className="w-12 h-12 text-emerald-800 dark:text-emerald-400" />
    },
    {
      title: "2. Buy a crate, or share one",
      desc: "Buy a whole crate at the farm price, or split it with other buyers and pay only for your share.",
      illustration: <Users className="w-12 h-12 text-emerald-800 dark:text-emerald-400" />
    },
    {
      title: "3. Your money is held safely",
      desc: "We hold your payment until your order reaches you. Then the farm gets paid.",
      illustration: <Shield className="w-12 h-12 text-emerald-800 dark:text-emerald-400" />
    }
  ];

  useEffect(() => {
    const slideInterval = setInterval(() => {
      setHowItWorksIndex((prev) => (prev + 1) % howItWorksSlides.length);
    }, 6000);
    return () => clearInterval(slideInterval);
  }, [howItWorksSlides.length]);

  if (!mounted) return null;

  // Filter products based on search query
  const filteredProducts = products ? products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())) : [];

  const featuredProducts = filteredProducts.slice(0, 4);
  const recentlyAddedProducts = [...filteredProducts].reverse().slice(0, 4);

  const handleAddToCart = (p: Product) => {
    if (userRole === "guest") {
      toast("Log in to add this to your basket");
      router.push(loginHref(`/?add=${p.id}`));
      return;
    }
    // The seller and the admin can't shop. They log out and log in as a buyer first.
    if (userRole === "vendor" || userRole === "admin") {
      toast.error("Log out of this account and log in as a buyer to shop.");
      return;
    }
    addToCart(p);
    toast.success(`${p.name} added to basket`);
  };

  const handleNewsletter = () => {
    if (!newsletterEmail.includes("@")) {
      toast.error("Enter a valid email address.");
      return;
    }
    // No mailing list yet, so don't pretend to subscribe anyone
    toast("Weekly price emails are coming soon.");
  };

  const renderProductCard = (p: Product) => {
    const isFav = favorites.includes(p.id);
    return (
      <div key={p.id} className={`p-4 border rounded-2xl relative ${isDark ? "bg-[#010803]/80 border-emerald-950/50" : "bg-white border-zinc-200"}`}>
        <div className="h-36 rounded-xl bg-zinc-50 dark:bg-emerald-950/20 flex items-center justify-center overflow-hidden relative">
          {p.image && (p.image.startsWith("http") || p.image.startsWith("data:")) ? (
            <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
          ) : (
            <span className="text-4xl">{p.image || "📦"}</span>
          )}
          <button
            onClick={() => toggleFavorite(p.id)}
            aria-label={isFav ? `Remove ${p.name} from saved` : `Save ${p.name}`}
            aria-pressed={isFav}
            className={`absolute top-2.5 right-2.5 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md cursor-pointer transition-all ${isFav ? "bg-rose-500 text-white" : "bg-zinc-950/60 text-zinc-300 hover:text-white"}`}
          >
            <Heart className={`w-4 h-4 ${isFav ? "fill-current" : ""}`} />
          </button>
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start z-10">
            {p.isCluster && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500 text-white shadow-md">Buy together</span>}
            {p.tag === "distress" && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-zinc-950 shadow-md">Clearance</span>}
          </div>
        </div>
        <h4 className="font-bold text-sm truncate mt-3">{p.name}</h4>
        <p className="text-[11px] text-zinc-400 truncate mt-0.5 flex items-center gap-1"><MapPin className="w-3 h-3 text-emerald-500" /> {p.location || "Ipata Market"}</p>
        <div className="flex flex-col gap-2 mt-3 pt-2 border-t dark:border-emerald-950/20">
          <span className="font-mono font-black text-emerald-500 text-sm">
            ₦{p.price.toLocaleString()}
            {p.stockUnit && <span className="font-sans font-semibold text-zinc-400 text-xs"> per {p.stockUnit.toLowerCase()}</span>}
          </span>
          <button onClick={() => handleAddToCart(p)} className="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer transition-all">Add to basket</button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col overflow-x-hidden antialiased font-sans">

      <div className="w-full flex flex-col flex-1">
        <section className="text-center py-16 md:py-20 px-6 max-w-4xl mx-auto space-y-8">
          <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold border ${isDark ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-emerald-50 text-emerald-800 border-emerald-200"}`}>
            <Sparkles className="w-3.5 h-3.5" /> From farms around Ilorin and Ogbomosho
          </span>
          <h1 className={`font-bricolage text-5xl md:text-8xl font-extrabold tracking-tight leading-[1.1] ${isDark ? "text-white" : "text-zinc-900"}`}>
            Fresh produce,<br />
            <RotatingTypingText />
          </h1>
          <p className="text-zinc-400 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
            Buy crates of fresh produce directly from local farms. Take a whole crate, or share one with other buyers and pay only for your part.
          </p>

          {/* SEARCH BAR & ALL PRODUCE BUTTON */}
          <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center gap-3 pt-4">
            <div className={`relative flex-1 w-full rounded-2xl border shadow-lg ${isDark ? "bg-[#010803]/90 border-emerald-950" : "bg-white border-zinc-200"}`}>
              <Search className="absolute inset-y-0 left-4 my-auto h-4 w-4 text-zinc-400" />
              <input
                type="search"
                aria-label="Search produce"
                placeholder="Search for tomatoes, yam, pepper..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setShowAllProducts(false); }}
                className="w-full pl-11 pr-10 py-3.5 bg-transparent text-xs outline-none font-medium"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} aria-label="Clear search" className="absolute inset-y-0 right-4 my-auto text-zinc-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              onClick={() => { setShowAllProducts(!showAllProducts); setSearchQuery(""); }}
              className={`px-6 py-3.5 rounded-2xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${showAllProducts ? "bg-emerald-600 text-white border-emerald-500 shadow-md" : isDark ? "bg-emerald-950/30 border-emerald-900 text-emerald-400 hover:bg-emerald-900/40" : "bg-zinc-100 border-zinc-200 text-zinc-700 hover:bg-zinc-200"}`}
            >
              {showAllProducts ? "Showing all produce" : "See all produce"}
            </button>
          </div>

          <div className="flex justify-center gap-4 pt-2">
            <Link
              href={userRole === "guest" ? "/login" : userRole === "vendor" ? "/sell" : userRole === "admin" ? "/admin" : "/account"}
              className="bg-emerald-600 hover:bg-emerald-700 px-8 py-4 rounded-xl text-white text-sm font-bold shadow-lg shadow-emerald-500/10"
            >
              {userRole === "guest" ? "Log in or sign up" : userRole === "vendor" ? "Go to my shop" : userRole === "admin" ? "Go to admin" : "Go to my account"} <ArrowRight className="w-4 h-4 inline-block ml-1" />
            </Link>
          </div>
        </section>

        {/* ALL PRODUCE OR SEARCH RESULTS */}
        {showAllProducts || searchQuery ? (
          <ScrollRevealSection id="all-products-view">
            <div className="max-w-7xl mx-auto px-6 py-12 border-t border-zinc-200/50 dark:border-emerald-950/40 w-full">
              <div className="mb-8 flex justify-between items-center">
                <h3 className="font-bricolage text-2xl font-extrabold">
                  {searchQuery ? `Results for "${searchQuery}"` : "All produce"}
                </h3>
                <button onClick={() => { setShowAllProducts(false); setSearchQuery(""); }} className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer">
                  {searchQuery ? "Clear search" : "Back to featured"}
                </button>
              </div>

              {filteredProducts.length > 0 ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredProducts.map(renderProductCard)}
                </div>
              ) : (
                <div className="py-24 text-center space-y-3">
                  <p className="font-bricolage text-2xl font-black text-zinc-300">No produce matches "{searchQuery}"</p>
                  <p className="text-xs text-zinc-500">Try a different word, or check back after farms restock.</p>
                  <button onClick={() => { setSearchQuery(""); setShowAllProducts(true); }} className="mt-4 px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                    See all produce
                  </button>
                </div>
              )}
            </div>
          </ScrollRevealSection>
        ) : (
          <>
            {/* FEATURED PRODUCE */}
            <ScrollRevealSection id="featured-products">
              <div className="max-w-7xl mx-auto px-6 py-12 border-t border-zinc-200/50 dark:border-emerald-950/40 w-full">
                <div className="mb-8"><h3 className="font-bricolage text-2xl font-extrabold">Featured produce</h3></div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {featuredProducts.map(renderProductCard)}
                  {featuredProducts.length === 0 && <div className="col-span-full py-12 text-center text-zinc-500 text-xs">No produce for sale right now. Check back soon.</div>}
                </div>
              </div>
            </ScrollRevealSection>

            {/* JUST ADDED */}
            <ScrollRevealSection id="recently-added">
              <div className="max-w-7xl mx-auto px-6 py-12 border-t border-zinc-200/50 dark:border-emerald-950/40 w-full">
                <div className="mb-8"><h3 className="font-bricolage text-2xl font-extrabold">Just added</h3></div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {recentlyAddedProducts.map(renderProductCard)}
                  {recentlyAddedProducts.length === 0 && <div className="col-span-full py-12 text-center text-zinc-500 text-xs">No new produce yet.</div>}
                </div>
              </div>
            </ScrollRevealSection>
          </>
        )}

        {/* REVIEWS */}
        {reviews && reviews.length > 0 && (
          <ScrollRevealSection id="customer-reviews-section">
            <div className={`py-20 px-6 border-t overflow-hidden ${isDark ? "bg-[#010602] border-emerald-950/60" : "bg-zinc-100 border-zinc-200"}`}>
              <div className="max-w-7xl mx-auto space-y-10">
                <div className="text-center space-y-2">
                  <h3 className="font-bricolage text-3xl font-black">What buyers say</h3>
                  <p className="text-xs text-zinc-400 max-w-xl mx-auto">Reviews from people who shop on Farmly.</p>
                </div>

                <div className="relative w-full overflow-hidden py-4">
                  <div className="flex gap-6 overflow-x-auto pb-4 no-scrollbar">
                    {reviews.map((r, i) => (
                      <div
                        key={r.id ?? i}
                        className={`w-80 p-6 border rounded-3xl space-y-3 shadow-xl shrink-0 ${isDark ? "bg-[#031508]/90 border-emerald-950/60" : "bg-white border-zinc-200"}`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-sm">{r.name}</span>
                          <div className="flex text-amber-500" aria-label={`${r.stars} out of 5 stars`}>
                            {[...Array(r.stars)].map((_, idx) => (
                              <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-zinc-400 italic leading-relaxed">"{r.comment}"</p>
                        <span className="block text-[11px] text-zinc-500">{r.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </ScrollRevealSection>
        )}

        {/* HOW IT WORKS */}
        <ScrollRevealSection id="how-it-works">
          <div className={`py-20 border-y ${isDark ? "bg-[#010602] border-emerald-950/60" : "bg-zinc-50 border-zinc-200"}`}>
            <div className="mx-auto max-w-3xl px-6 text-center">
              <h2 className="font-bricolage text-3xl font-black">How Farmly works</h2>
              <div className={`relative mt-12 overflow-hidden rounded-3xl px-8 py-10 flex flex-col justify-center h-64 border ${isDark ? "bg-[#041208]/40 border-emerald-900/30" : "bg-white border-zinc-200"}`}>
                <AnimatePresence mode="wait">
                  <motion.div key={howItWorksIndex} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col items-center w-full">
                    <div className="mb-4">{howItWorksSlides[howItWorksIndex].illustration}</div>
                    <h4 className="font-bricolage text-base font-bold text-emerald-400">{howItWorksSlides[howItWorksIndex].title}</h4>
                    <p className="text-zinc-400 text-xs mt-2 max-w-md leading-relaxed">{howItWorksSlides[howItWorksIndex].desc}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </ScrollRevealSection>
      </div>

      {/* FOOTER */}
      <footer className={`border-t py-16 px-6 mt-20 ${isDark ? "border-emerald-950/60 bg-[#010602] text-zinc-300" : "border-zinc-200 bg-white text-zinc-600"}`}>
        <div className="max-w-7xl mx-auto grid gap-10 md:grid-cols-4 items-start">
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2">
              <Image src="/logo-icon.png" alt="" width={24} height={24} />
              <span className="font-bricolage text-xl font-bold tracking-tight text-emerald-500">farmly</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Fresh produce straight from local farms, at fair prices.
            </p>
          </div>

          <div className="space-y-3">
            <h5 className="text-sm font-bold text-emerald-500">Shop</h5>
            <ul className="space-y-2 text-xs">
              <li><a href="#featured-products" className="hover:text-emerald-400 transition-colors">Featured produce</a></li>
              <li><a href="#recently-added" className="hover:text-emerald-400 transition-colors">Just added</a></li>
              <li><a href="#how-it-works" className="hover:text-emerald-400 transition-colors">How it works</a></li>
              {reviews && reviews.length > 0 && <li><a href="#customer-reviews-section" className="hover:text-emerald-400 transition-colors">Reviews</a></li>}
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="text-sm font-bold text-emerald-500">Buying safely</h5>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Payment held until your order arrives</li>
              <li className="flex items-center gap-1.5"><Globe className="w-3.5 h-3.5 text-emerald-500" /> Farms around Ilorin and Ogbomosho</li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-1">
            <h5 className="text-sm font-bold text-emerald-500">Weekly prices</h5>
            <p className="text-xs text-zinc-400">Get this week's produce prices by email.</p>
            <div className="flex gap-2 pt-1">
              <input
                type="email"
                aria-label="Your email address"
                placeholder="you@example.com"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="flex-1 min-w-0 p-2.5 rounded-xl border text-xs bg-transparent dark:border-emerald-950/80 outline-none"
              />
              <button onClick={handleNewsletter} className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all">Subscribe</button>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 pt-6 border-t dark:border-emerald-950/40 border-zinc-100 flex flex-col sm:flex-row justify-between items-center text-[11px] text-zinc-500">
          <p>&copy; 2026 Farmly. Built by the DInnovators Team.</p>
          <div className="flex gap-4 mt-2 sm:mt-0">
            <span>Privacy</span>
            <span>Terms</span>
          </div>
        </div>
      </footer>
    </div>
  );
}