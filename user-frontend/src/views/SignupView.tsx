"use client";

// src/views/SignupView.tsx — compact, modern sign-up. Mirrors LoginView's
// card layout (no language toggle, no oversized controls).
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { authService } from "@/services/auth.service";
import { ApiError } from "@/services/api.service";
import { authStore, useAuthStore } from "@/store/auth.store";
import { Input } from "@/components/ui/input";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

// The shared Input primitive currently ships oversized operator styling
// (h-14 text-xl, slate/orange focus colors). This className — merged via the
// primitive's cn()/tailwind-merge — restores compact storefront sizing and
// re-binds every color to a design token.
const inputClassName =
  "h-10 rounded-md border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20";

function postAuthPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/products/visiting-cards";
}

export function SignupView() {
  const { t } = useLanguage();
  const router = useRouter();
  const { hydrated, authenticated } = useAuthStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already signed in -> open the seeded flagship product.
  useEffect(() => {
    if (hydrated && authenticated) router.replace(postAuthPath());
  }, [hydrated, authenticated, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    if (password !== confirmPassword) {
      setError(t("signup.passwordMismatch"));
      return;
    }
    if (name.trim() === "" || !EMAIL_PATTERN.test(email.trim()) || password.length < MIN_PASSWORD_LENGTH) {
      setError(t("signup.error"));
      return;
    }

    setSubmitting(true);
    try {
      await authService.register({ name: name.trim(), email: email.trim(), password });
      // Registering sets no session — sign in with the fresh credentials.
      await authStore.login({ email: email.trim(), password });
      router.replace(postAuthPath());
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : t("signup.error"));
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Image
            src="/images/brand/logo-full.png"
            alt="EK Print"
            width={183}
            height={51}
            priority
            className="mx-auto h-11 w-auto"
          />
        </div>

        <form onSubmit={handleSubmit} className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]">
          <h1 className="text-lg font-bold text-foreground">{t("signup.title")}</h1>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">{t("signup.subtitle")}</p>

          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-foreground">
                {t("signup.name")}
              </label>
              <Input
                id="name"
                type="text"
                autoComplete="name"
                className={inputClassName}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
                {t("signup.email")}
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                className={inputClassName}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-foreground">
                {t("signup.password")}
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                className={inputClassName}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-foreground">
                {t("signup.confirmPassword")}
              </label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                className={inputClassName}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 h-10 w-full rounded-md bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-dark disabled:opacity-60"
          >
            {submitting ? t("signup.submitting") : t("signup.submit")}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          {t("signup.haveAccount")}{" "}
          <Link href="/login" className="font-medium text-brand hover:text-brand-dark">
            {t("signup.loginLink")}
          </Link>
        </p>

        <p className="mt-2 text-center text-sm text-muted-foreground">
          <Link href="/" className="font-medium text-brand hover:text-brand-dark">
            {t("signup.backToStore")}
          </Link>
        </p>
      </div>
    </main>
  );
}
