// src/app/api/auth/me/route.ts: "who am I?" The app calls this on every page load.
import { NextResponse } from "next/server";
import { getSessionWithRefresh } from "@/lib/session";
import { getProfile, toPublicUser } from "@/lib/users";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const session = await getSessionWithRefresh();
    if (!session) return NextResponse.json({ user: null }, { headers });

    const profile = await getProfile(session.userId);
    return NextResponse.json({ user: profile ? toPublicUser(profile) : null }, { headers });
  } catch (e) {
    console.error("/api/auth/me error:", e);
    return NextResponse.json({ user: null }, { headers });
  }
}