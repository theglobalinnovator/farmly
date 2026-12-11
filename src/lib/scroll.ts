// src/lib/scroll.ts
import { getLenis } from "@/components/providers/SmoothScroll";

/** Smoothly scrolls to an element by id, leaving room for the floating navbar. */
export function scrollToId(id: string, offset = -104) {
  const el = document.getElementById(id);
  if (!el) return false;
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(el, { offset });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: "smooth" });
  }
  return true;
}

export function scrollToTop() {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(0);
  else window.scrollTo({ top: 0, behavior: "smooth" });
}