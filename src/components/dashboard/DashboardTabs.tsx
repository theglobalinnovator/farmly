// src/components/dashboard/DashboardTabs.tsx
"use client";

import { motion } from "motion/react";
import type { Icon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface DashTab<T extends string> {
  id: T;
  label: string;
  icon: Icon;
  count?: number;
}

/** Pill tab bar for the dashboards. Scrolls sideways on small phones instead of wrapping. */
export default function DashboardTabs<T extends string>({
  tabs,
  active,
  onChange,
  layoutId,
}: {
  tabs: DashTab<T>[];
  active: T;
  onChange: (id: T) => void;
  layoutId: string;
}) {
  return (
    <div className="no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <div role="tablist" aria-label="Sections" className="inline-flex gap-1 rounded-full border border-line bg-surface p-1">
        {tabs.map((t) => {
          const isActive = active === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(t.id)}
              className={cn(
                "relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors",
                isActive ? "text-on-harvest" : "text-muted hover:text-ink"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-full bg-harvest"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <t.icon size={18} weight={isActive ? "fill" : "duotone"} className="relative" />
              <span className="relative whitespace-nowrap">{t.label}</span>
              {!!t.count && (
                <span className="relative rounded-full bg-surface-2 px-1.5 text-xs tabular-nums text-ink">{t.count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}