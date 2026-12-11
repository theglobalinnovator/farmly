// src/components/layout/BecomeSellerModal.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { X } from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { useApp } from "@/app/context/AppContext";

/** Lets a logged-in shopper open a shop. Opened with setShowVendorLoginModal(true). */
export default function BecomeSellerModal() {
  const router = useRouter();
  const { showVendorLoginModal, setShowVendorLoginModal, userRole, isAuthLoading, setSessionUser } = useApp();
  const [farm, setFarm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = showVendorLoginModal && userRole === "consumer";

  // The window only makes sense for a logged-in shopper. Reset the flag in any other case.
  useEffect(() => {
    if (showVendorLoginModal && !isAuthLoading && userRole !== "consumer") {
      setShowVendorLoginModal(false);
    }
  }, [showVendorLoginModal, isAuthLoading, userRole, setShowVendorLoginModal]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShowVendorLoginModal(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setShowVendorLoginModal]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const farmName = farm.trim();
    if (!farmName) return setError("Enter your farm or business name.");

    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/become-seller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ farmName }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.user) {
        setError(data?.error ?? "We couldn't open your shop. Please try again.");
        return;
      }
      setSessionUser(data.user);
      setShowVendorLoginModal(false);
      toast.success("Your shop is ready");
      router.push("/sell");
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-field/60 px-4 backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && setShowVendorLoginModal(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="seller-title"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            className="w-full max-w-md rounded-[2rem] border border-line bg-surface p-6 text-ink shadow-2xl md:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="seller-title" className="font-display text-2xl font-extrabold tracking-tight">
                  Open your shop
                </h2>
                <p className="mt-1 text-sm text-muted">Tell us the name buyers will see on your produce.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowVendorLoginModal(false)}
                aria-label="Close"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2 hover:bg-line"
              >
                <X size={18} weight="bold" />
              </button>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-3" noValidate>
              <input
                id="farm-name"
                autoFocus
                aria-label="Farm or business name"
                placeholder="Farm or business name"
                value={farm}
                onChange={(e) => setFarm(e.target.value)}
                className="w-full rounded-2xl border border-line bg-surface-2 px-4 py-3.5 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-harvest"
              />
              {error && <p role="alert" className="text-sm font-semibold text-chili">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-harvest py-4 text-base font-bold text-on-harvest transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {busy ? "Opening your shop..." : "Open my shop"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}