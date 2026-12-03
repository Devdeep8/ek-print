"use client";

// src/views/LoginSignup/components/LoginForm.tsx
import { IconLoader } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { InputControl, PasswordInputControl } from "@/components/form-control";
import { useLogin } from "@/views/LoginSignup/hooks/useLogin";

export function LoginForm() {
  const { values, errors, formError, submitting, handleChange, handleSubmit } = useLogin();

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <InputControl
        label="Email"
        name="email"
        type="email"
        placeholder="name@ekprint.in"
        autoComplete="email"
        autoFocus
        value={values.email}
        onChange={handleChange("email")}
        error={errors.email}
        disabled={submitting}
        className="h-10"
      />

      <PasswordInputControl
        label="Password"
        name="password"
        placeholder="••••••••"
        autoComplete="current-password"
        value={values.password}
        onChange={handleChange("password")}
        error={errors.password}
        disabled={submitting}
        className="h-10"
      />

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {formError}
        </div>
      )}

      {/* The one brand moment in admin chrome: the press-stamp button
          (spec §1.3) — offset forest edge that collapses on press. */}
      <Button
        type="submit"
        className="h-10 w-full shadow-press transition-all hover:translate-x-px hover:translate-y-px hover:shadow-none active:translate-x-[2px] active:translate-y-[2px]"
        disabled={submitting}
      >
        {submitting && <IconLoader className="animate-spin" />}
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
