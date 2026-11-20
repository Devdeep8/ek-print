"use client";

// src/app/(app)/layout.tsx
// Shell for every authenticated page: auth guard + compact header.
// Unauthenticated visitors land on /login. Language switching lives in the
// storefront footer only.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { useAuthStore } from "@/store/auth.store";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { hydrated, authenticated } = useAuthStore();

  useEffect(() => {
    if (hydrated && !authenticated) {
      router.replace("/login");
    }
  }, [hydrated, authenticated, router]);

  // Hold render until the session status is known (no login-page flash)
  if (!hydrated || !authenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface text-muted-foreground">
        <Loader2 className="size-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface">
      <AppHeader />
      {children}
    </div>
  );
}
