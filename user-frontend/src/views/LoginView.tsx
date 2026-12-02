"use client";

// src/views/LoginView.tsx — compact, modern sign-in. No language toggle,
// no oversized controls (storefront footer owns language switching).
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { authStore, useAuthStore } from "@/store/auth.store";
import { ApiError } from "@/services/api.service";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Deliberately loose "looks like an email" check — the server stays the authority.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Compact restyle of the oversized base Input: h-10, text-sm, brand tokens only.
const FIELD_CLASS =
  "h-10 w-full rounded-md border border-border bg-card px-3 text-sm font-normal text-foreground shadow-none transition-colors placeholder:font-normal placeholder:text-muted-foreground focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50";

// Field-level "submitted while empty/invalid" outline.
const FIELD_INVALID_CLASS = "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20";

function postAuthPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/products/visiting-cards";
}

export function LoginView() {
  const { t } = useLanguage();
  const router = useRouter();
  const { hydrated, authenticated } = useAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Derived during render: the submit gate + per-field error hints.
  const isEmailPlausible = EMAIL_PATTERN.test(email.trim());
  const canSubmit = isEmailPlausible && password.length > 0;
  const emailInvalid = submitAttempted && !isEmailPlausible;
  const passwordInvalid = submitAttempted && password.length === 0;

  // Already signed in -> open the seeded flagship product.
  useEffect(() => {
    if (hydrated && authenticated) router.replace(postAuthPath());
  }, [hydrated, authenticated, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitAttempted(true);
    setError(null);
    if (!canSubmit) return; // outline the offending field(s), skip the API
    setSubmitting(true);
    try {
      await authStore.login({ email: email.trim(), password });
      router.replace(postAuthPath());
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : t("login.error"));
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
          <h1 className="text-lg font-bold text-foreground">{t("login.title")}</h1>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">{t("login.subtitle")}</p>

          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
                {t("login.email")}
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={cn(FIELD_CLASS, emailInvalid && FIELD_INVALID_CLASS)}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-foreground">
                {t("login.password")}
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(FIELD_CLASS, "pr-10", passwordInvalid && FIELD_INVALID_CLASS)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
                  className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <div className="mt-1.5 text-right">
                {/* Placeholder for the future reset flow — tooltip says so. */}
                <span
                  title="coming soon"
                  className="cursor-default text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-brand-dark hover:underline"
                >
                  {t("login.forgotPassword")}
                </span>
              </div>
            </div>
          </div>

          {error ? (
            <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || !canSubmit}
            className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                {t("login.submitting")}
              </>
            ) : (
              t("login.submit")
            )}
          </button>
        </form>

        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-1.5 text-center text-sm text-muted-foreground">
          <span>{t("login.noAccount")}</span>
          <Link href="/signup" className="font-medium text-brand hover:text-brand-dark">
            {t("login.signupLink")}
          </Link>
          <span aria-hidden="true" className="text-muted-foreground/60">·</span>
          <Link href="/" className="font-medium text-brand hover:text-brand-dark">
            {t("login.backToStore")}
          </Link>
        </p>
      </div>
    </main>
  );
}
