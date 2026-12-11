// src/lib/guard.ts  (server only)
import { NextResponse } from "next/server";
import { getSessionWithRefresh } from "./session";
import { getProfile, type UserProfile } from "./users";
import { getStaff, type StaffRole } from "./staff";
import { fail } from "./auth-api";

type BuyerResult = { profile: UserProfile } | { error: NextResponse };

/** A logged-in buyer. Staff accounts are turned away: they must log out to shop. */
export async function requireUser(): Promise<BuyerResult> {
  if (await getStaff()) return { error: fail("You're logged in as Farmly staff. Log out to shop.", 403) };

  const session = await getSessionWithRefresh();
  if (!session) return { error: fail("Log in to continue.", 401) };

  const profile = await getProfile(session.userId);
  if (!profile) return { error: fail("We couldn't find your account.", 401) };
  return { profile };
}

/** The seller or the admin, logged in with their passcode. */
export async function requireStaff(role: StaffRole): Promise<{ ok: true } | { error: NextResponse }> {
  const staff = await getStaff();
  if (!staff) return { error: fail("Log in with the staff passcode to continue.", 401) };
  if (staff !== role) return { error: fail("You don't have access to this.", 403) };
  return { ok: true };
}