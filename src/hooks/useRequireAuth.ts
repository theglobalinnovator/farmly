// src/hooks/useRequireAuth.ts
"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/app/context/AppContext";
import { loginHref } from "@/lib/redirect";

/**
 * Put this at the top of a page that needs a particular kind of account.
 *   useRequireAuth()          // buyers only (the default)
 *   useRequireAuth("vendor")  // the seller only
 *   useRequireAuth("admin")   // the admin only
 * Guests are sent to the right login page and come back afterwards. Someone logged in
 * with the wrong kind of account is sent to their own page (a seller can't open the
 * buyer area: they log out and log in as a buyer first).
 * Show a loading screen until `ready` is true.
 */
export function useRequireAuth(need: "buyer" | "vendor" | "admin" = "buyer") {
  const { userRole, isAuthLoading } = useApp();
  const router = useRouter();
  const pathname = usePathname();

  const allowed =
    need === "buyer" ? userRole === "consumer" : need === "vendor" ? userRole === "vendor" : userRole === "admin";

  useEffect(() => {
    if (isAuthLoading || allowed) return;
    if (userRole === "guest") {
      router.replace(need === "buyer" ? loginHref(pathname) : `/staff?next=${encodeURIComponent(pathname)}`);
    } else {
      router.replace(userRole === "vendor" ? "/sell" : userRole === "admin" ? "/admin" : "/");
    }
  }, [isAuthLoading, allowed, userRole, need, pathname, router]);

  return { ready: !isAuthLoading && allowed };
}