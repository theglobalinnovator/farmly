// src/components/providers/SmoothScroll.tsx
"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Shared instance so other components can scroll smoothly (see lib/scroll.ts)
let lenisInstance: Lenis | null = null;
export const getLenis = () => lenisInstance;

/**
 * Smooth scrolling for the whole app, kept in sync with GSAP ScrollTrigger.
 * Turned off for people who ask their device to reduce motion.
 * Add `data-lenis-prevent` to any inner scroll area (cart drawer, modals).
 */
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    lenisInstance = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);

  return <>{children}</>;
}