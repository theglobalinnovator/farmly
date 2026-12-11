// src/app/api/auth/logout/route.ts
import { cookies } from "next/headers";
import { GlobalSignOutCommand } from "@aws-sdk/client-cognito-identity-provider";
import { cognito } from "@/lib/cognito";
import { ACCESS_COOKIE, clearSessionCookies } from "@/lib/session";
import { ok } from "@/lib/auth-api";

export async function POST() {
  const store = await cookies();
  const access = store.get(ACCESS_COOKIE)?.value;

  // Also end the session on AWS's side, so a copied token stops working. Fine if this fails.
  if (access) {
    try {
      await cognito.send(new GlobalSignOutCommand({ AccessToken: access }));
    } catch {
      /* token already expired or revoked */
    }
  }

  await clearSessionCookies();
  return ok();
}