"use client";

// src/components/SidebarCustom/index.tsx
// The admin app sidebar (docs/design/admin/ADMIN_PANEL.md §3.1): EK brand
// header (logo lockup expanded / "EK" mark on the icon rail),
// permission-filtered nav groups, and the signed-in admin in the footer.
import Image from "next/image";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu
} from "@/components/ui/sidebar";
import { SidebarNavItem } from "@/components/SidebarSection";
import { NAV_GROUPS, type NavGroup } from "@/common/navigation";
import { hasPermission } from "@/common/permissions";
import { useAuthStore } from "@/store/auth.store";

// An item whose key is missing is NOT rendered (never disabled); a group
// whose items are all filtered out renders no group label either (spec §4).
const visibleGroups = (permissions: readonly string[]): NavGroup[] =>
  NAV_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hasPermission(permissions, item.permission))
    }))
    .filter((group) => group.items.length > 0);

const initialsOf = (name?: string | null) =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "—";

export function SidebarCustom() {
  const { admin, permissions } = useAuthStore();
  const groups = visibleGroups(permissions);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 overflow-hidden px-2 py-1.5">
          {/* Collapsed icon rail: EK text mark (no image cropping) */}
          <span className="hidden size-8 shrink-0 items-center justify-center rounded-md bg-primary font-heading text-xs font-bold text-primary-foreground group-data-[collapsible=icon]:flex">
            EK
          </span>
          {/* Expanded: logo lockup + "Admin" line */}
          <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <Image
              src="/images/brand/logo-full.png"
              alt="EK Print"
              width={120}
              height={28}
              priority
              className="h-7 w-auto"
            />
            <p className="text-xs text-muted-foreground">Admin</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="uppercase tracking-wide text-muted-foreground">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarNavItem key={item.title} item={item} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <div className="flex items-center gap-2.5 overflow-hidden px-2 py-1.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-xs font-semibold text-accent-foreground">
            {initialsOf(admin?.name)}
          </span>
          <div className="min-w-0 truncate leading-tight group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-medium">{admin?.name ?? "—"}</p>
            <p className="truncate text-xs text-muted-foreground capitalize">
              {admin?.role?.replace("_", " ") ?? ""}
            </p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
