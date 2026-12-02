// src/app/(site)/layout.tsx
// Public storefront shell — the design editor uses its own full-screen workspace.
import { SiteShell } from "@/components/site/SiteShell";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <SiteShell>{children}</SiteShell>
    </div>
  );
}
