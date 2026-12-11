// src/app/template.tsx
"use client";

import { motion, useReducedMotion } from "motion/react";

// A template re-mounts on every navigation, which is what triggers the fade.
// Opacity only: a transform here would break fixed elements and GSAP pinning (Phase 5).
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}