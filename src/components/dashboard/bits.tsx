// src/components/dashboard/bits.tsx: small pieces shared by /account and /sell
"use client";

import type { Icon } from "@phosphor-icons/react";
import type { OrderTrack } from "@/app/context/AppContext";
import { cn } from "@/lib/utils";

export const card = "rounded-[1.75rem] border border-line bg-surface";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-harvest px-6 py-3 text-sm font-bold text-on-harvest transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0";
export const btnQuiet =
  "inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-surface-2";
export const field =
  "w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-harvest";

export const isImageUrl = (src?: string) => !!src && (src.startsWith("http") || src.startsWith("data:"));

export const formatDate = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
};

export function ProductThumb({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden bg-surface-2", className)}>
      {isImageUrl(src) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <span className="grid h-full w-full place-items-center text-3xl" aria-hidden>{src || "📦"}</span>
      )}
    </div>
  );
}

// What each stored status means to a person, and how far along the order is
const STATUS: Record<OrderTrack["status"], { label: string; step: number; tone: string }> = {
  Processing: { label: "Being prepared", step: 0, tone: "bg-harvest/15 text-harvest-deep" },
  "In-Transit": { label: "On the way", step: 1, tone: "bg-harvest/15 text-harvest-deep" },
  Delivered: { label: "Delivered", step: 2, tone: "bg-leaf/15 text-leaf" },
  Verified: { label: "Completed", step: 2, tone: "bg-leaf/15 text-leaf" },
};
const statusOf = (s: string) => STATUS[s as OrderTrack["status"]] ?? STATUS.Processing;

export function StatusPill({ status }: { status: string }) {
  const s = statusOf(status);
  return <span className={cn("inline-block rounded-full px-3 py-1 text-xs font-bold", s.tone)}>{s.label}</span>;
}

export function OrderProgress({ status, className }: { status: string; className?: string }) {
  const steps = ["Order placed", "On the way", "Delivered"];
  const current = statusOf(status).step;
  return (
    <ol className={cn("grid grid-cols-3 gap-2", className)} aria-label={`Progress: ${statusOf(status).label}`}>
      {steps.map((label, i) => (
        <li key={label}>
          <div className={cn("h-1.5 rounded-full", i <= current ? "bg-leaf" : "bg-line")} />
          <p className={cn("mt-2 text-xs font-semibold", i <= current ? "text-ink" : "text-muted")}>{label}</p>
        </li>
      ))}
    </ol>
  );
}

export function EmptyState({
  icon: IconCmp,
  title,
  text,
  action,
}: {
  icon: Icon;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={cn(card, "flex flex-col items-center gap-3 px-6 py-14 text-center")}>
      <span className="grid h-16 w-16 place-items-center rounded-full bg-surface-2 text-harvest-deep">
        <IconCmp size={32} weight="duotone" />
      </span>
      <p className="font-display text-xl font-bold">{title}</p>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}