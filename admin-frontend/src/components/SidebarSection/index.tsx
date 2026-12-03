"use client";

// src/components/SidebarSection/index.tsx
// Renders a single nav item from common/navigation.ts:
// an active-route link, or a future-sprint placeholder (greyed "Soon"
// chip, not clickable, not focusable — spec §3.1/§4).
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { NavItem } from "@/common/navigation";

const isItemActive = (url: string, pathname: string) =>
  pathname === url || pathname.startsWith(`${url}/`);

type SidebarNavItemProps = {
  item: NavItem;
};

export function SidebarNavItem({ item }: SidebarNavItemProps) {
  const pathname = usePathname();
  const Icon = item.icon;

  // Future-sprint placeholder — greyed, never rendered without the key
  if (item.future || !item.url) {
    return (
      <SidebarMenuItem>
        <Tooltip>
          <TooltipTrigger
            render={
              <div
                aria-disabled="true"
                className="flex h-9 w-full cursor-default items-center gap-2 rounded-md px-2 text-sm text-muted-foreground opacity-60 select-none"
              >
                {Icon && <Icon className="size-4 shrink-0" />}
                <span className="truncate group-data-[collapsible=icon]:hidden">{item.title}</span>
                <SidebarMenuBadge className="h-6 rounded-sm bg-ek-orange-soft px-2 text-sidebar-foreground">
                  Soon
                </SidebarMenuBadge>
              </div>
            }
          />
          <TooltipContent side="right">Coming in an upcoming sprint.</TooltipContent>
        </Tooltip>
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={<Link href={item.url} />}
        isActive={isItemActive(item.url, pathname)}
        tooltip={item.title}
      >
        {Icon && <Icon />}
        <span>{item.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
