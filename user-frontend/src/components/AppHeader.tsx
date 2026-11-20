"use client";

import Link from "next/link";
import Image from "next/image";
import { LogOut } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { authStore, useAuthStore } from "@/store/auth.store";

// App header: brand logo, signed-in user, UI language toggle and logout.
// Add navigation links here as new storefront pages are introduced.
export function AppHeader() {
  const { t, lang, setLang } = useLanguage();
  const { user } = useAuthStore();

  return (
    <header className="sticky top-0 z-10 border-b bg-background">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2 sm:max-w-6xl">
        {/* Brand tap returns to the dashboard */}
        <Link href="/dashboard" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-2">
          <Image
            src="/images/brand/logo-full.png"
            alt="EK Print"
            width={122}
            height={34}
            priority
            className="h-9 w-auto"
          />
          {user?.name ? <span className="truncate text-sm text-muted-foreground">{user.name}</span> : null}
        </Link>

        <button
          type="button"
          onClick={() => setLang(lang === "hi" ? "en" : "hi")}
          className="flex min-h-12 shrink-0 items-center rounded-xl border px-3 text-base font-semibold text-brand hover:bg-brand-tint active:bg-accent sm:px-4"
          aria-label="Switch language"
        >
          {t("common.languageName")}
        </button>

        <button
          type="button"
          onClick={() => authStore.logout()}
          className="flex size-12 shrink-0 items-center justify-center rounded-xl border text-muted-foreground hover:bg-muted"
          aria-label={t("header.logout")}
          title={t("header.logout")}
        >
          <LogOut className="size-6" />
        </button>
      </div>
    </header>
  );
}
