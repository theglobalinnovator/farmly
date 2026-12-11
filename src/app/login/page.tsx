// src/app/login/page.tsx
// Real login, sign up, email verification and password reset, all through /api/auth/*.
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

type View = "form" | "verify" | "forgot" | "reset";
type Mode = "login" | "signup";
type Role = "consumer" | "vendor";
type Reply = { ok: boolean; status?: number; error?: string; code?: string; user?: SessionUser };

async function post(url: string, body: object): Promise<Reply> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok && data?.ok !== false,
      status: res.status,
      error: data?.error,
      code: data?.code,
      user: data?.user,
    };
  } catch {
    return { ok: false, error: "We couldn't reach the server. Check your connection and try again." };
  }
}

// Same rule as the Cognito user pool, checked here first so people get an instant answer
const strongPassword = (p: string) =>
  p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);
const PASSWORD_HINT = "Use 8 or more characters with upper and lower case letters, a number and a symbol.";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { userRole, isAuthLoading, setSessionUser } = useApp();

  const [view, setView] = useState<View>("form");
  const [mode, setMode] = useState<Mode>(searchParams.get("mode") === "signup" ? "signup" : "login");
  const [role, setRole] = useState<Role>(searchParams.get("role") === "vendor" ? "vendor" : "consumer");
  const [name, setName] = useState("");
  const [farm, setFarm] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const next = safeNext(searchParams.get("next"));

  // Once the server says someone is logged in, go back to where they came from
  useEffect(() => {
    if (isAuthLoading || userRole === "guest") return;
    router.replace(next ?? (userRole === "vendor" ? "/sell" : "/"));
  }, [isAuthLoading, userRole]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (v: View, message = "") => {
    setView(v);
    setError("");
    setInfo(message);
    setCode("");
  };

  const logIn = async (mail: string, pass: string) => {
    const r = await post("/api/auth/login", { email: mail, password: pass });
    if (r.ok && r.user) {
      setSessionUser(r.user);
      toast.success("Welcome back");
      return;
    }
    if (r.code === "NOT_CONFIRMED") {
      await post("/api/auth/resend", { email: mail });
      go("verify", `Your email isn't verified yet. We sent a new code to ${mail}.`);
      return;
    }
    setError(r.error ?? "We couldn't log you in. Please try again.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setInfo("");
    const mail = email.trim();

    if (!mail.includes("@")) return setError("Enter a valid email address.");
    if (mode === "login") {
      if (!password) return setError("Enter your password.");
    } else {
      if (!name.trim()) return setError("Enter your name.");
      if (role === "vendor" && !farm.trim()) return setError("Enter your farm or business name.");
      if (!strongPassword(password)) return setError(PASSWORD_HINT);
    }

    setBusy(true);
    try {
      if (mode === "login") {
        await logIn(mail, password);
      } else {
        const r = await post("/api/auth/signup", {
          name: name.trim(),
          email: mail,
          password,
          role,
          farmName: farm.trim(),
        });
        if (r.ok) go("verify", `We emailed a 6-digit code to ${mail}. Enter it below.`);
        else setError(r.error ?? "We couldn't create your account. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (code.trim().length < 6) return setError("Enter the 6-digit code from your email.");

    setBusy(true);
    setError("");
    setInfo("");
    try {
      const mail = email.trim();
      const r = await post("/api/auth/confirm", { email: mail, code: code.trim() });
      if (!r.ok) return setError(r.error ?? "That code didn't work. Try again.");
      toast.success("Email verified");

      // The email is confirmed now. Try to log straight in with the password they typed.
      let l: Reply | null = null;
      if (password) {
        l = await post("/api/auth/login", { email: mail, password });
        if (l.ok && l.user) {
          setSessionUser(l.user);
          toast.success("Welcome back");
          return;
        }
      }

      // Verified, but the automatic login failed. Only blame the password if the server said so.
      setMode("login");
      setPassword("");
      const wrongPassword = l?.status === 401;
      go(
        "form",
        !password
          ? "Your email is verified. Log in to continue."
          : wrongPassword
            ? "Your email is verified, but that password doesn't match this account. Log in again, or choose Forgot your password."
            : "Your email is verified."
      );
      if (password && !wrongPassword && l?.error) setError(l.error);
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    const r = await post("/api/auth/resend", { email: email.trim() });
    setBusy(false);
    if (r.ok) setInfo(`We sent a new code to ${email.trim()}.`);
    else setError(r.error ?? "We couldn't send a new code. Try again in a minute.");
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const mail = email.trim();
    if (!mail.includes("@")) return setError("Enter a valid email address.");

    setBusy(true);
    setError("");
    const r = await post("/api/auth/forgot", { email: mail });
    setBusy(false);
    if (r.ok) {
      setPassword("");
      go("reset", `If ${mail} has an account, we sent a code to it.`);
    } else {
      setError(r.error ?? "We couldn't send a code. Try again in a minute.");
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (code.trim().length < 6) return setError("Enter the 6-digit code from your email.");
    if (!strongPassword(password)) return setError(PASSWORD_HINT);

    setBusy(true);
    setError("");
    const r = await post("/api/auth/reset", { email: email.trim(), code: code.trim(), password });
    setBusy(false);
    if (r.ok) {
      setPassword("");
      setMode("login");
      go("form", "Password changed. Log in with your new password.");
      toast.success("Password changed");
    } else {
      setError(r.error ?? "We couldn't change your password. Try again.");
    }
  };

  const field =
    "w-full rounded-2xl border border-line bg-surface-2 px-4 py-3.5 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-harvest";
  const primary =
    "w-full rounded-full bg-harvest py-4 text-base font-bold text-on-harvest transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0";
  const linkBtn = "text-sm font-semibold text-harvest-deep hover:underline disabled:opacity-60";

  const passwordInput = (placeholder: string, autoComplete: string) => (
    <div className="relative">
      <input
        id="password"
        className={cn(field, "pr-12")}
        type={showPassword ? "text" : "password"}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete={autoComplete}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button
        type="button"
        onClick={() => setShowPassword((s) => !s)}
        aria-label={showPassword ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-2 my-auto grid h-9 w-9 place-items-center rounded-full text-muted hover:text-ink"
      >
        {showPassword ? <EyeSlash size={20} /> : <Eye size={20} />}
      </button>
    </div>
  );

  const codeInput = (
    <input
      id="code"
      className={cn(field, "text-center tracking-[0.4em]")}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="123456"
      aria-label="6-digit code"
      value={code}
      onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
    />
  );

  const messages = (
    <>
      {info && <p role="status" className="text-sm font-semibold text-leaf">{info}</p>}
      {error && <p role="alert" className="text-sm font-semibold text-chili">{error}</p>}
    </>
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      {view === "form" ? (
        <Link href="/" className="mb-8 inline-flex items-center gap-2 self-start rounded-full py-1 pr-3 text-sm font-semibold text-muted hover:text-ink">
          <ArrowLeft size={16} weight="bold" /> Back to the store
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => go("form")}
          className="mb-8 inline-flex items-center gap-2 self-start rounded-full py-1 pr-3 text-sm font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft size={16} weight="bold" /> Back to log in
        </button>
      )}

      <div className="mb-6 flex items-center gap-2">
        <Image src="/logo-icon.png" alt="" width={36} height={36} className="rounded-full" />
        <span className="font-display text-2xl font-extrabold tracking-tight">farmly</span>
      </div>

      {view === "form" && (
        <>
          <div className="mb-6 grid grid-cols-2 rounded-full border border-line bg-surface p-1" role="tablist">
            {(["login", "signup"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => { setMode(m); setError(""); setInfo(""); }}
                className={cn(
                  "rounded-full py-2.5 text-sm font-bold transition-colors",
                  mode === m ? "bg-harvest text-on-harvest" : "text-muted hover:text-ink"
                )}
              >
                {m === "login" ? "Log in" : "Sign up"}
              </button>
            ))}
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1 text-muted">
            {mode === "login" ? "Log in to shop or manage your farm." : "It takes less than a minute."}
          </p>

          {mode === "signup" && (
            <div className="mt-6 grid grid-cols-2 gap-2">
              {([["consumer", "I want to shop"], ["vendor", "I want to sell"]] as [Role, string][]).map(([r, label]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  aria-pressed={role === r}
                  className={cn(
                    "rounded-2xl border px-3 py-3 text-sm font-bold transition-colors",
                    role === r ? "border-harvest bg-harvest/15 text-ink" : "border-line bg-surface text-muted hover:text-ink"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-3" noValidate>
            {mode === "signup" && (
              <input id="name" className={field} placeholder="Your full name" aria-label="Your full name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            )}
            {mode === "signup" && role === "vendor" && (
              <input id="farm" className={field} placeholder="Farm or business name" aria-label="Farm or business name" value={farm} onChange={(e) => setFarm(e.target.value)} />
            )}
            <input
              id="email"
              className={field}
              type="email"
              placeholder="Email address"
              aria-label="Email address"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {passwordInput("Password", mode === "login" ? "current-password" : "new-password")}
            {mode === "signup" && <p className="text-xs text-muted">{PASSWORD_HINT}</p>}

            {messages}

            <button type="submit" disabled={busy} className={primary}>
              {busy ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
            </button>

            {mode === "login" && (
              <div className="text-center">
                <button type="button" className={linkBtn} onClick={() => go("forgot")}>
                  Forgot your password?
                </button>
              </div>
            )}
          </form>
        </>
      )}

      {view === "verify" && (
        <>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Check your email</h1>
          <p className="mt-1 text-muted">Enter the 6-digit code to verify your account.</p>
          <form onSubmit={handleVerify} className="mt-6 space-y-3" noValidate>
            {codeInput}
            {messages}
            <button type="submit" disabled={busy} className={primary}>
              {busy ? "Please wait..." : "Verify email"}
            </button>
            <div className="text-center">
              <button type="button" className={linkBtn} onClick={handleResend} disabled={busy}>
                Send a new code
              </button>
            </div>
          </form>
        </>
      )}

      {view === "forgot" && (
        <>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Reset your password</h1>
          <p className="mt-1 text-muted">We will email you a code to set a new one.</p>
          <form onSubmit={handleForgot} className="mt-6 space-y-3" noValidate>
            <input
              id="email"
              className={field}
              type="email"
              placeholder="Email address"
              aria-label="Email address"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {messages}
            <button type="submit" disabled={busy} className={primary}>
              {busy ? "Please wait..." : "Send code"}
            </button>
          </form>
        </>
      )}

      {view === "reset" && (
        <>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Choose a new password</h1>
          <p className="mt-1 text-muted">Enter the code from your email and your new password.</p>
          <form onSubmit={handleReset} className="mt-6 space-y-3" noValidate>
            {codeInput}
            {passwordInput("New password", "new-password")}
            <p className="text-xs text-muted">{PASSWORD_HINT}</p>
            {messages}
            <button type="submit" disabled={busy} className={primary}>
              {busy ? "Please wait..." : "Change password"}
            </button>
          </form>
        </>
      )}
    </main>
  );
}

// useSearchParams needs a Suspense boundary or `next build` fails
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}