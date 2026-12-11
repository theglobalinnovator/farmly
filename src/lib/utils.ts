// src/lib/utils.ts
// `cn` merges Tailwind classes safely. Components copied from Aceternity, Magic UI
// and React Bits import it from "@/lib/utils".
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatNaira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;