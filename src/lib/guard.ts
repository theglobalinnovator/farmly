// src/lib/guard.ts  (server only)
import { NextResponse } from "next/server";
import { getSessionWithRefresh } from "./session";
import { getProfile, type Role, type UserProfile } from "./users";
import { fail } from "./auth-api";

type Result = { profile: UserProfile } | { error: NextResponse };

export async function requireUser(role?: Role): Promise<Result> {
  const session = await getSessionWithRefresh();
  if (!session) return { error: fail("Log in to continue.", 401) };

  const profile = await getProfile(session.userId);
  if (!profile) return { error: fail("We couldn't find your account.", 401) };

  if (role && profile.role !== role) {
    return { error: fail("You don't have access to this.", 403) };
  }
  return { profile };
}