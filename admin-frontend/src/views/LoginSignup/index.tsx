"use client";

// src/views/LoginSignup/index.tsx
// Login screen (docs/design/admin/ADMIN_PANEL.md §2): a single centered
// card on the surface band — logo, "Admin Panel", the form, and the
// internal-use footer line. No sidebar, no topbar, no split brand panel.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LoginForm } from "@/views/LoginSignup/components/LoginForm";
import { useAuthStore } from "@/store/auth.store";

export function LoginSignup() {
  const router = useRouter();
  const { hydrated, authenticated } = useAuthStore();

  // Already signed in — skip the form
  useEffect(() => {
    if (hydrated && authenticated) {
      router.replace("/dashboard");
    }
  }, [hydrated, authenticated, router]);

  return (
    <main className="grid min-h-screen place-items-center bg-muted p-6">
      <div className="w-full max-w-sm">
        <div className="rounded-lg border bg-card p-8 shadow-card">
          <div className="mb-6 flex flex-col items-center">
            <Image
              src="/images/brand/logo-full.png"
              alt="EK Print"
              width={140}
              height={36}
              priority
              className="mb-1 h-8 w-auto"
            />
            <p className="text-sm text-muted-foreground">Admin Panel</p>
          </div>
          <LoginForm />
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          © EK Print — internal use only
        </p>
      </div>
    </main>
  );
}
