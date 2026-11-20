"use client";

// src/views/LoginView.tsx
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useLanguage } from "@/lib/i18n";
import { authStore, useAuthStore } from "@/store/auth.store";
import { Input } from "@/components/ui/input";

export function LoginView() {
  const { t, lang, setLang } = useLanguage();
  const router = useRouter();
  const { hydrated, authenticated } = useAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already signed in (e.g. navigated back to /login) -> straight to the dashboard
  useEffect(() => {
    if (hydrated && authenticated) router.replace("/dashboard");
  }, [hydrated, authenticated, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await authStore.login({ email: email.trim(), password });
      router.replace("/dashboard");
    } catch {
      setError(t("login.error"));
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Image
            src="/images/brand/logo-full.png"
            alt="EK Print"
            width={183}
            height={51}
            priority
            className="mx-auto mb-4 h-12 w-auto"
          />
          <h1 className="text-2xl font-bold text-foreground">{t("common.appName")}</h1>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)]"
        >
          <h2 className="mb-1 text-2xl font-bold text-foreground">{t("login.title")}</h2>
          <p className="mb-6 text-base text-muted-foreground">{t("login.subtitle")}</p>

          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-lg font-semibold text-foreground">
                {t("login.email")}
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-lg font-semibold text-foreground">
                {t("login.password")}
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error ? (
            <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-lg font-semibold text-destructive">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 h-16 w-full rounded-xl bg-primary text-2xl font-bold text-primary-foreground hover:bg-brand-dark disabled:opacity-60"
          >
            {submitting ? t("login.submitting") : t("login.submit")}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => setLang(lang === "hi" ? "en" : "hi")}
            className="min-h-12 rounded-xl border bg-card px-6 text-lg font-semibold text-foreground hover:bg-muted"
          >
            {t("common.languageName")}
          </button>
        </div>
      </div>
    </main>
  );
}
