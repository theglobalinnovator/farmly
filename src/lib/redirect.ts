// src/lib/redirect.ts

/** Only allow paths inside our own site, so a crafted ?next= link can't send people elsewhere. */
export function safeNext(next?: string | null): string | null {
  if (!next) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

/** Link to the login page that returns the person to `next` afterwards. */
export const loginHref = (next?: string) =>
  next ? `/login?next=${encodeURIComponent(next)}` : "/login";