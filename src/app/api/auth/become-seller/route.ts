// src/app/api/auth/become-seller/route.ts: lets a logged-in shopper open a shop
import { getSessionWithRefresh } from "@/lib/session";
import { getProfile, putProfile, toPublicUser, type UserProfile } from "@/lib/users";
import { fail, ok, readJson } from "@/lib/auth-api";

export async function POST(req: Request) {
  const session = await getSessionWithRefresh();
  if (!session) return fail("Log in first.", 401);

  const body = await readJson<{ farmName: string }>(req);
  const farmName = body.farmName?.trim().slice(0, 80) ?? "";
  if (!farmName) return fail("Enter your farm or business name.");

  const profile = await getProfile(session.userId);
  if (!profile) return fail("We couldn't find your account.", 404);

  const updated: UserProfile = { ...profile, role: "vendor", farmName };
  await putProfile(updated);

  return ok({ user: toPublicUser(updated) });
}