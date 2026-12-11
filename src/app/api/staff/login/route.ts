// src/app/api/staff/login/route.ts: the seller and the admin log in here with a passcode
import { roleForPasscode, setStaffCookie, staffConfigured, staffUser } from "@/lib/staff";
import { clearSessionCookies } from "@/lib/session";
import { fail, ok, readJson } from "@/lib/auth-api";

// Slows down passcode guessing: 5 wrong tries per address, then a 10 minute wait
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_TRIES = 5;
const WINDOW_MS = 10 * 60 * 1000;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const entry = attempts.get(ip);
  if (entry && entry.resetAt > now && entry.count >= MAX_TRIES) {
    return fail("Too many wrong tries. Wait 10 minutes and try again.", 429);
  }

  if (!staffConfigured()) {
    const missing = ["STAFF_SESSION_SECRET", "ADMIN_PASSCODE", "SELLER_PASSCODE"].filter((k) => !process.env[k]);
    console.error("[staff login] missing settings:", missing.join(", "));
    const dev = process.env.NODE_ENV !== "production" || process.env.FARMLY_DEBUG_AUTH === "true";
    return fail(
      dev
        ? `Staff login isn't set up. Add ${missing.join(", ")} to .env.local and restart the server.`
        : "Staff login isn't available right now.",
      500
    );
  }

  const body = await readJson<{ passcode: string }>(req);
  const role = roleForPasscode((body.passcode ?? "").trim());

  if (!role) {
    const fresh = entry && entry.resetAt > now ? entry : { count: 0, resetAt: now + WINDOW_MS };
    fresh.count += 1;
    attempts.set(ip, fresh);
    return fail("That passcode isn't right.", 401);
  }

  attempts.delete(ip);
  await clearSessionCookies(); // one account at a time: logging in as staff logs the buyer account out
  await setStaffCookie(role);
  return ok({ user: staffUser(role) });
}