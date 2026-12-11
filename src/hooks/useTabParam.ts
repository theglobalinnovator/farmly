// src/hooks/useTabParam.ts
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Keeps the open dashboard tab in the URL (?tab=orders), so links like
 * /account?tab=favorites open the right tab and the back button works.
 * Pages using this need a <Suspense> boundary (useSearchParams requires it).
 */
export function useTabParam<T extends string>(ids: readonly T[], fallback: T) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const fromUrl = searchParams.get("tab") as T | null;
  const tab: T = fromUrl && ids.includes(fromUrl) ? fromUrl : fallback;

  const setTab = (next: T) => {
    router.replace(`${pathname}?tab=${next}`, { scroll: false });
  };

  return [tab, setTab] as const;
}