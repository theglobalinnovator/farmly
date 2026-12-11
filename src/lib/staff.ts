// src/lib/staff.ts  (server only)
// Passcode logins for the two staff accounts: the seller (Farmly LTD) and the admin (Farmly HQ).
// The passcodes live in environment variables, never in the code:
//   ADMIN_PASSCODE, SELLER_PASSCODE, STAFF_SESSION_SECRET (and optionally SELLER_DISPLAY_NAME)
import crypto from "crypto";
import { cookies } from "next/headers";

export type StaffRole = "seller" | "admin";

export const STAFF_COOKIE = "farmly_staff";
const MAX_AGE = 60 * 60 * 12; // staff stay logged in for 12 hours

export const SELLER_ID = "farmly-seller";
export const ADMIN_ID = "farmly-admin";
export const sellerName = () => process.env.SELLER_DISPLAY_NAME || "Farmly LTD";

const secret = () => process.env.STAFF_SESSION_SECRET || "";
const sha = (s: string) => crypto.createHash("sha256").update(s).digest();
// Compares in constant time, so the response speed gives nothing away
const same = (a: string, b: string) => crypto.timingSafeEqual(sha(a), sha(b));
const sign = (value: string) => crypto.createHmac("sha256", secret()).update(value).digest("base64url");

export const staffConfigured = () =>
  !!(secret() && (process.env.ADMIN_PASSCODE || process.env.SELLER_PASSCODE));

/** Which staff account this passcode opens, or null. */
export function roleForPasscode(passcode: string): StaffRole | null {
  const admin = process.env.ADMIN_PASSCODE;
  const seller = process.env.SELLER_PASSCODE;
  if (admin && same(passcode, admin)) return "admin";
  if (seller && same(passcode, seller)) return "seller";
  return null;
}

export async function setStaffCookie(role: StaffRole) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `${role}.${exp}`;
  const store = await cookies();
  store.set(STAFF_COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearStaffCookie() {
  const store = await cookies();
  store.delete(STAFF_COOKIE);
}

/** The staff account logged in right now, or null. The cookie is signed, so it can't be faked. */
export async function getStaff(): Promise<StaffRole | null> {
  if (!secret()) return null;
  const store = await cookies();
  const raw = store.get(STAFF_COOKIE)?.value;
  if (!raw) return null;

  const [role, exp, sig] = raw.split(".");
  if (!role || !exp || !sig) return null;
  const expected = sign(`${role}.${exp}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return role === "admin" || role === "seller" ? role : null;
}

/** What the app sees for a staff account (same shape as a buyer from /api/auth/me). */
export function staffUser(role: StaffRole) {
  return role === "seller"
    ? { id: SELLER_ID, email: "", name: sellerName(), role: "vendor" as const, farmName: sellerName() }
    : { id: ADMIN_ID, email: "", name: "Farmly HQ", role: "admin" as const };
}