"use client";

// src/components/Header/index.tsx
// Topbar (docs/design/admin/ADMIN_PANEL.md §3.2): sidebar trigger, global
// search (Sprint 1 scope: the Users list — only shown when the admin can
// manage users), signed-in admin identity and logout.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { IconLogout, IconSearch } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { authStore, useAuthStore } from "@/store/auth.store";
import { hasPermission } from "@/common/permissions";

export function Header() {
  const router = useRouter();
  const { admin, permissions } = useAuthStore();
  const [term, setTerm] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const canSearchUsers = hasPermission(permissions, "admin.users.manage");

  // Cmd/Ctrl+K focuses the search input (spec §3.2)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Sprint 1 search behavior: submit navigates to the Users list with ?q=
  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = term.trim();
    router.push(q ? `/system/users?q=${encodeURIComponent(q)}` : "/system/users");
  };

  const handleLogout = async () => {
    await authStore.logout();
    router.replace("/login");
  };

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur">
      <SidebarTrigger />
      <Separator orientation="vertical" className="data-[orientation=vertical]:h-4" />

      {canSearchUsers && (
        <form onSubmit={submitSearch} className="relative hidden sm:block">
          <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search users, roles…"
            aria-label="Search users"
            className="h-9 w-64 pl-8 transition-[width] duration-150 focus-visible:w-80"
          />
        </form>
      )}

      <div className="ml-auto flex items-center gap-3">
        {admin && (
          <span className="hidden text-sm text-muted-foreground md:inline">
            {admin.name} · <span className="capitalize">{admin.role.replace("_", " ")}</span>
          </span>
        )}
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <IconLogout />
          Logout
        </Button>
      </div>
    </header>
  );
}
