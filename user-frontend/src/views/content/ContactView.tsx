"use client";

import { useState, type FormEvent } from "react";
import { siteContentService } from "@/services/site-content.service";

const inputClassName = "h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";
const labelClassName = "grid gap-1.5 text-sm font-medium";

export function ContactView() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError(null);
    setSubmitted(false);
    setSubmitting(true);

    const formData = new FormData(form);
    try {
      await siteContentService.submitEnquiry({
        name: String(formData.get("name") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim() || undefined,
        phone: String(formData.get("phone") ?? "").trim(),
        subject: String(formData.get("subject") ?? "").trim() || undefined,
        message: String(formData.get("message") ?? "").trim()
      });
      form.reset();
      setSubmitted(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to send your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto min-h-[60vh] max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm font-semibold text-brand">We’re here to help</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Contact EK Print</h1>
        <p className="mt-3 text-muted-foreground">
          Tell us what you need and our team will get back to you. For urgent help, email{" "}
          <a className="font-medium text-brand underline" href="mailto:hello@ekprint.in">hello@ekprint.in</a>.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 grid gap-5 rounded-xl border bg-card p-5 sm:p-7">
          {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {submitted && <p role="status" className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm text-foreground">Thanks — your enquiry has been received. We’ll be in touch soon.</p>}

          <label className={labelClassName}>
            Name
            <input name="name" autoComplete="name" required maxLength={150} className={inputClassName} />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className={labelClassName}>
              Email (optional)
              <input name="email" type="email" autoComplete="email" maxLength={255} className={inputClassName} />
            </label>
            <label className={labelClassName}>
              Phone
              <input name="phone" type="tel" autoComplete="tel" required minLength={7} maxLength={20} className={inputClassName} />
            </label>
          </div>

          <label className={labelClassName}>
            Subject (optional)
            <input name="subject" maxLength={200} className={inputClassName} />
          </label>

          <label className={labelClassName}>
            How can we help?
            <textarea name="message" required maxLength={10000} rows={6} className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30" />
          </label>

          <button type="submit" disabled={submitting} className="inline-flex h-11 w-fit items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? "Sending…" : "Send enquiry"}
          </button>
        </form>
      </div>
    </main>
  );
}
