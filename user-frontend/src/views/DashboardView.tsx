"use client";

// src/views/DashboardView.tsx
// Customer dashboard — greeting, quick actions and recent orders. The orders
// backend lands in Phase 3, so order-related surfaces render a coming-soon
// empty state instead of live data.
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Package,
  PackageOpen,
  Plus,
  Truck,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useAuthStore } from "@/store/auth.store";

type QuickAction = {
  id: string;
  icon: LucideIcon;
  label: string;
  /** Present only for live actions — placeholders render as static cards. */
  href?: string;
};

const ACTION_CARD_CLASS = "flex h-full flex-col rounded-xl border bg-card p-4";

export function DashboardView() {
  const { t } = useLanguage();
  const { user } = useAuthStore();

  const actions: QuickAction[] = [
    { id: "explore", icon: Compass, label: t("dashboard.actionExplore"), href: "/" },
    { id: "new-order", icon: Plus, label: t("dashboard.actionNew"), href: "/search" },
    { id: "orders", icon: Package, label: t("dashboard.actionOrders") },
    { id: "track", icon: Truck, label: t("dashboard.actionTrack") },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      {/* Greeting */}
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          {t("dashboard.welcome", { name: user?.name || "" })}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("dashboard.subtitle")}</p>
      </header>

      {/* Quick actions — 2 up on mobile, 4 up on desktop */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {actions.map((action) => {
          const Icon = action.icon;
          const chip = (
            <span className="flex size-9 items-center justify-center rounded-lg bg-brand-tint text-brand">
              <Icon className="size-[18px]" aria-hidden="true" />
            </span>
          );

          if (action.href) {
            return (
              <Link
                key={action.id}
                href={action.href}
                className={`${ACTION_CARD_CLASS} group transition-all hover:border-primary/50 hover:shadow-[var(--shadow-card)]`}
              >
                <div className="flex items-start justify-between">
                  {chip}
                  <ArrowRight
                    className="mt-2.5 size-4 text-muted-foreground transition-colors group-hover:text-brand"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-3 text-sm font-medium leading-snug">{action.label}</p>
              </Link>
            );
          }

          // Orders backend arrives in Phase 3 — static card + coming-soon badge
          return (
            <div key={action.id} className={ACTION_CARD_CLASS}>
              {chip}
              <p className="mt-3 text-sm font-medium leading-snug">{action.label}</p>
              <span className="mt-2 self-start rounded-full bg-ek-orange-soft px-2.5 py-1 text-xs font-medium leading-snug text-secondary-foreground">
                {t("dashboard.comingSoon")}
              </span>
            </div>
          );
        })}
      </div>

      {/* Recent orders — empty state until the Phase 3 orders API */}
      <section className="mt-8 rounded-xl border bg-card">
        <div className="border-b px-5 py-4">
          <h2 className="font-display text-base font-semibold tracking-tight">
            {t("dashboard.recentOrders")}
          </h2>
        </div>
        <div className="flex flex-col items-center px-5 py-10 text-center">
          <PackageOpen className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium">{t("dashboard.noOrders")}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {t("dashboard.noOrdersHint")}
          </p>
          <span className="mt-4 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
            {t("dashboard.comingSoon")}
          </span>
        </div>
      </section>
    </main>
  );
}
