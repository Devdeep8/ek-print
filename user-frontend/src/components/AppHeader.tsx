"use client";

// src/components/AppHeader.tsx
// Compact app-shell header for the signed-in area: logo, user, logout.
// Language switching lives in the storefront footer only.
import Link from "next/link";
import Image from "next/image";
import { LogOut } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { authStore, useAuthStore } from "@/store/auth.store";

export function AppHeader() {
  const { t } = useLanguage();
  const { user } = useAuthStore();

  return (
    <header className="sticky top-0 z-10 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-3 rounded-md focus-visible:outline-2">
          <Image src="/images/brand/logo-full.png" alt="EK Print" width={122} height={34} priority className="h-7 w-auto" />
          {user?.name ? <span className="truncate text-sm text-muted-foreground">{user.name}</span> : null}
        </Link>

        <Link
          href="/"
          className="ml-auto hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:block"
        >
          {t("header.continueShopping")}
        </Link>

        <button
          type="button"
          onClick={() => authStore.logout()}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={t("header.logout")}
          title={t("header.logout")}
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </header>
  );
}
