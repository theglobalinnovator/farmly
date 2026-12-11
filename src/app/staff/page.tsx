// src/app/staff/page.tsx: passcode login for the seller (Farmly LTD) and the admin (Farmly HQ)
"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeSlash, ArrowLeft } from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { useApp, type SessionUser } from "@/app/context/AppContext";
import { safeNext } from "@/lib/redirect";
import { cn } from "@/lib/utils";

function StaffForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { userRole, isAuthLoading, setSessionUser } = useApp();

  const [passcode, setPasscode] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const next = safeNext(searchParams.get("next"));

  // Already logged in as staff: go straight to the right dashboard
  useEffect(() => {
    if (isAuthLoading) return;
    if (userRole === "vendor" || userRole === "admin") {
      router.replace(next ?? (userRole === "admin" ? "/admin" : "/sell"));
    }
  }, [isAuthLoading, userRole]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!passcode.trim()) return setError("Enter the passcode.");

    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.user) {
        setError(data?.error ?? "We couldn't log you in. Please try again.");
        return;
      }
      setSessionUser(data.user as SessionUser);
      toast.success(`Welcome, ${(data.user as SessionUser).name}`);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "w-full rounded-2xl border border-line bg-surface-2 px-4 py-3.5 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-harvest";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Link href="/" className="mb-8 inline-flex items-center gap-2 self-start rounded-full py-1 pr-3 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} weight="bold" /> Back to the store
      </Link>

      <div className="mb-6 flex items-center gap-2">
        <Image src="/logo-icon.png" alt="" width={36} height={36} className="rounded-full" />
        <span className="font-display text-2xl font-extrabold tracking-tight">farmly</span>
      </div>

      <h1 className="font-display text-3xl font-extrabold tracking-tight">Staff login</h1>
      <p className="mt-1 text-muted">For the Farmly seller and admin accounts. Shoppers log in on the main login page.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3" noValidate>
        <div className="relative">
          <input
            className={cn(field, "pr-12")}
            type={show ? "text" : "password"}
            placeholder="Passcode"
            aria-label="Passcode"
            autoComplete="current-password"
            autoFocus
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide passcode" : "Show passcode"}
            className="absolute inset-y-0 right-2 my-auto grid h-9 w-9 place-items-center rounded-full text-muted hover:text-ink"
          >
            {show ? <EyeSlash size={20} /> : <Eye size={20} />}
          </button>
        </div>

        {error && <p role="alert" className="text-sm font-semibold text-chili">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-harvest py-4 text-base font-bold text-on-harvest transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {busy ? "Please wait..." : "Log in"}
        </button>
      </form>
    </main>
  );
}

// useSearchParams needs a Suspense boundary or `next build` fails
export default function StaffPage() {
  return (
    <Suspense fallback={null}>
      <StaffForm />
    </Suspense>
  );
}