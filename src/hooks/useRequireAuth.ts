// src/hooks/useRequireAuth.ts
"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/app/context/AppContext";
import { loginHref } from "@/lib/redirect";

/**
 * Put this at the top of a page that needs a logged-in person.
 *   const { ready } = useRequireAuth();          // any account
 *   const { ready } = useRequireAuth("vendor");  // sellers only
 * Guests are sent to /login and come back afterwards. Shoppers who open the
 * seller area are sent home with the "open your shop" window.
 * Show a loading screen until `ready` is true.
 */
export function useRequireAuth(need: "any" | "vendor" = "any") {
  const { userRole, isAuthLoading, setShowVendorLoginModal } = useApp();
  const router = useRouter();
  const pathname = usePathname();

  const allowed = userRole !== "guest" && (need === "any" || userRole === "vendor");

  useEffect(() => {
    if (isAuthLoading || allowed) return;
    if (userRole === "guest") {
      router.replace(loginHref(pathname));
    } else {
      router.replace("/");
      setShowVendorLoginModal(true);
    }
  }, [isAuthLoading, allowed, userRole, pathname, router, setShowVendorLoginModal]);

  return { ready: !isAuthLoading && allowed };
}