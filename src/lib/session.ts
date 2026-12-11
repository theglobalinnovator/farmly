// src/lib/session.ts  (server only)
// The login session lives in httpOnly cookies, so page scripts can never read the tokens.
import { cookies } from "next/headers";
import { InitiateAuthCommand } from "@aws-sdk/client-cognito-identity-provider";
import { cognito, CLIENT_ID, getVerifier } from "./cognito";

export const ACCESS_COOKIE = "farmly_access";
export const REFRESH_COOKIE = "farmly_refresh";

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function setSessionCookies(t: { access: string; refresh?: string; expiresIn: number }) {
  const store = await cookies();
  store.set(ACCESS_COOKIE, t.access, { ...base, maxAge: t.expiresIn });
  if (t.refresh) store.set(REFRESH_COOKIE, t.refresh, { ...base, maxAge: 60 * 60 * 24 * 30 });
}

export async function clearSessionCookies() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export interface Session {
  userId: string;
}

async function verify(token?: string): Promise<Session | null> {
  if (!token) return null;
  try {
    const payload = await getVerifier().verify(token);
    return { userId: payload.sub };
  } catch {
    return null;
  }
}

/** Who is logged in right now? null = nobody. Safe to call from pages and API routes. */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return verify(store.get(ACCESS_COOKIE)?.value);
}

/**
 * Same as getSession, but if the short-lived access cookie has expired it quietly gets a
 * new one using the refresh cookie. Only call this from API routes (they may set cookies).
 */
export async function getSessionWithRefresh(): Promise<Session | null> {
  const existing = await getSession();
  if (existing) return existing;

  const store = await cookies();
  const refresh = store.get(REFRESH_COOKIE)?.value;
  if (!refresh) return null;

  try {
    const res = await cognito.send(
      new InitiateAuthCommand({
        ClientId: CLIENT_ID,
        AuthFlow: "REFRESH_TOKEN_AUTH",
        AuthParameters: { REFRESH_TOKEN: refresh },
      })
    );
    const result = res.AuthenticationResult;
    if (!result?.AccessToken) return null;
    await setSessionCookies({ access: result.AccessToken, expiresIn: result.ExpiresIn ?? 3600 });
    return verify(result.AccessToken);
  } catch {
    await clearSessionCookies();
    return null;
  }
}