// src/common/navigation.ts
// Sidebar registry (docs/design/admin/ADMIN_PANEL.md §3.1 + §4): every item
// maps 1:1 to a permission key — the sidebar filters by the signed-in
// admin's effective permissions, and an item whose key is missing is NOT
// rendered at all (never disabled). Future-sprint placeholders (Commerce)
// render greyed with a "Soon" chip, and only when the admin holds the key.
// Legacy screens (Blogs, Audit Logs, App Users) keep their pre-registry
// keys until later sprints absorb them — do not invent interim keys.
import {
  IconArticle,
  IconClipboardText,
  IconFileText,
  IconLayoutDashboard,
  IconNotes,
  IconPackages,
  IconShieldLock,
  IconShoppingCart,
  IconStar,
  IconTicket,
  IconUser,
  IconUsers
} from "@tabler/icons-react";
import type { AnyPermission } from "./permissions";

export type NavIcon = React.ComponentType<{ className?: string }>;

export type NavItem = {
  title: string;
  /** Absent on future-sprint placeholders — there is no page yet. */
  url?: string;
  icon?: NavIcon;
  permission: AnyPermission;
  /** Next-sprint module — greyed "Soon", not clickable, not focusable. */
  future?: boolean;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: IconLayoutDashboard,
        permission: "admin.dashboard.view"
      }
    ]
  },
  {
    label: "People & Access",
    items: [
      {
        title: "Users",
        url: "/system/users",
        icon: IconUsers,
        permission: "admin.users.manage"
      },
      {
        title: "Roles & Permissions",
        url: "/system/roles",
        icon: IconShieldLock,
        permission: "admin.roles.manage"
      }
    ]
  },
  {
    label: "Commerce",
    items: [
      {
        title: "Categories",
        url: "/commerce/categories",
        icon: IconPackages,
        permission: "catalog.view"
      },
      {
        title: "Products",
        url: "/commerce/products",
        icon: IconPackages,
        permission: "catalog.manage"
      },
      {
        title: "Customers",
        url: "/commerce/customers",
        icon: IconUsers,
        permission: "users.view"
      },
      {
        title: "Orders",
        url: "/commerce/orders",
        icon: IconShoppingCart,
        permission: "orders.view"
      },
      {
        title: "Carts",
        url: "/commerce/carts",
        icon: IconShoppingCart,
        permission: "orders.view"
      },
      {
        title: "Abandoned Carts",
        url: "/commerce/abandoned-carts",
        icon: IconShoppingCart,
        permission: "orders.view"
      },
      {
        title: "Quotes",
        icon: IconClipboardText,
        permission: "quotes.manage",
        future: true
      },
      {
        title: "Reviews",
        icon: IconStar,
        permission: "reviews.moderate",
        future: true
      },
      {
        title: "Content",
        icon: IconFileText,
        permission: "content.manage",
        future: true
      },
      {
        title: "Coupons",
        icon: IconTicket,
        permission: "coupons.manage",
        future: true
      }
    ]
  },
  {
    label: "CMS",
    items: [
      {
        title: "Blogs",
        url: "/cms/blogs",
        icon: IconArticle,
        permission: "cms.blogs.view"
      },
      {
        title: "Banners",
        url: "/cms/banners",
        icon: IconFileText,
        permission: "content.manage"
      },
      {
        title: "Content Pages",
        url: "/cms/content",
        icon: IconFileText,
        permission: "content.manage"
      },
      {
        title: "Enquiry Leads",
        url: "/cms/enquiries",
        icon: IconNotes,
        permission: "content.manage"
      },
      {
        title: "Message Templates",
        url: "/cms/templates",
        icon: IconArticle,
        permission: "content.manage"
      }
    ]
  },
  {
    label: "System",
    items: [
      {
        title: "Audit Logs",
        url: "/system/audit-logs",
        icon: IconNotes,
        permission: "audit.view"
      },
      {
        title: "App Users",
        url: "/system/app-users",
        icon: IconUser,
        permission: "users.view"
      }
    ]
  }
];
