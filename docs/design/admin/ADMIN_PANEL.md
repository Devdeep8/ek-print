# EK Print — Admin Panel Design Spec (Sprint 1, task D1)

**Status:** Approved for implementation · **Owner:** Designer · **Implementer:** Frontend Dev 1 (`admin-frontend/**`)
**Backend counterpart:** Backend Dev 1 (BE1 — auth + RBAC APIs, §6)

Sources this spec is derived from (read-only inputs):

- `docs/ecommerce/TEAM_AND_SPRINTS.md` — roles, standing rules (esp. rule 4: permissions drive the admin UI; rule 6: colors from `globals.css` tokens only), §4 permission registry
- `docs/ecommerce/SYSTEM_DESIGN_FRONTEND.md` §1–2 — EK Brand design direction and tokens
- `user-frontend/src/app/globals.css` — **the single color source**. Every color in this doc refers to tokens defined there
- `admin-frontend/src/**` — existing stack: Next.js 16 App Router, React 19, Tailwind v4, shadcn v4 primitives (`@base-ui/react` + cva), Tabler icons, `DataTable`/`FilterBar`/form controls, cookie-based auth via `services/api.service.ts`

**Rebrand note:** the admin app currently carries boilerplate "Boat Booking" branding (login metadata, sidebar wordmark, anchor icon, `oklch` default palette). Sprint 1 replaces all of it with EK Print brand per this spec. Admin UI language is English only in Sprint 1 (the en+hi i18n rule applies to `user-frontend` only).

---

## 1. Design language — EK Brand, compact admin chrome

One sentence: the storefront's EK Brand system on a dense, quiet, light-theme admin chassis — white surfaces, hairline borders, EK Green reserved for actions and active state, EK Orange for accents only, no decorative color.

### 1.1 Token port (prerequisite, do first)

`admin-frontend/src/app/globals.css` still holds the default shadcn `oklch` palette. Replace its `:root` and `.dark` variable blocks with the **EK Brand mapping from `user-frontend/src/app/globals.css` verbatim** (the RGB-triplet values): `--primary: 0 168 89` (EK Green), `--primary-foreground: 255 255 255`, `--secondary: 245 134 52` (EK Orange) with `--secondary-foreground: 37 43 40` (charcoal on orange, never white), `--muted: 245 247 246` (surface), `--muted-foreground: 104 115 109`, `--accent: 234 246 239` (brand tint) with `--accent-foreground: 23 76 55` (forest), `--destructive: 220 38 38`, `--border`/`--input: 227 233 229`, `--ring: 0 168 89`, `--radius: 0.625rem`, and the `--sidebar*` set (sidebar white, sidebar-primary EK Green, sidebar-accent brand tint, sidebar-accent-foreground forest). Also copy the brand `@theme` block **verbatim, nothing dropped** — the brand tokens (`--color-brand`, `--color-brand-dark`, `--color-brand-tint`, `--color-ek-orange`, `--color-ek-orange-soft`, `--color-forest`, `--color-forest-tint`, `--color-surface`, `--color-ink`, `--color-ink-soft`, `--color-line`), the functional tokens (`--color-success`, `--color-danger`, `--color-warning`, `--color-info`), `--transition-fast/normal/slow`, and both shadows (`--shadow-card`, `--shadow-press` — the stamp stays login-only per §1.3). This spec references several of these below (e.g. `--shadow-card` in §2.1/§5.4, `--color-info` in §1.2); a partial port breaks them. Fonts: load **Poppins (headings) + Inter (body)** via `next/font` exactly as user-frontend does, replacing the current Roboto/Nunito/Geist font setup in `src/app/layout.tsx` (drop the unused `--font-geist-mono` wiring with it). Dark mode stays disabled — `.dark` mirrors `:root`, light theme only.

**Boat-boilerplate scrub list** (verified locations; `grep -ri boat admin-frontend/src` must return zero after rebrand): `src/app/layout.tsx` (title/description metadata), `src/app/login/page.tsx` (login metadata), `src/views/LoginSignup/index.tsx` (brand panel wordmark + hero copy "Manage your fleet…" + footer ©), `src/views/LoginSignup/components/LoginForm.tsx` (`admin@boatbooking.com` placeholder), `src/components/SidebarCustom/index.tsx` (wordmark + `IconAnchor` — replace with the EK logo lockup / text mark per §3.1). Also retire the fleet-themed login brand panel entirely — the Sprint 1 login is the single centered card of §2, not a two-panel split.

### 1.2 Semantic color usage in the admin (token names only — no raw hex anywhere)

| Surface / element | Token |
|---|---|
| Page background, cards, sidebar, dialogs | `--background` / `--card` (white) |
| Table header row, input fills, hover fill, page band | `--muted` (surface `#f5f7f6` via token) |
| Primary button, active nav, switch "on", links, focus ring | `--primary` (EK Green); hover `--color-brand-dark` |
| Selected/active nav fill, role chip tint, avatar fill | `--accent` (brand tint) + `--accent-foreground` (forest text) |
| Secondary/accent button, warning badges, "soon" dot | `--secondary` (EK Orange) — charcoal text |
| Deep band accents (login edge, super-admin chip) | `--color-forest` |
| Body / heading text | `--foreground` (charcoal `#252b28` via token) |
| Metadata, captions, disabled text | `--muted-foreground` (`#68736d` via token) |
| Hairlines: table borders, card borders, input borders, dividers | `--border` (`#e3e9e5` via token) |
| Errors, destructive confirm | `--destructive` |
| Toast/info | `--destructive` for error toasts; `--primary` for success; `--color-info` for neutral notices |

### 1.3 Control scale — compact and dense

- Body base size `text-sm` (14px) everywhere in the app shell; `text-xs` (12px) for metadata, chips, table headers.
- Control heights: **36px (`h-9`) standard** — buttons (default size), inputs, selects; 32px (`h-8`) for in-table row actions and topbar buttons; 40px (`h-10`) only on the login form and primary dialog footers. Nothing taller.
- Chips/badges: `h-6 px-2 text-xs rounded-sm`. Table rows: `py-2.5` on `text-sm` (≈48px row). Topbar: `h-14` sticky. Table header: `text-xs uppercase tracking-wide text-muted-foreground` on `bg-muted`.
- Radius: controls `rounded-md`, chips `rounded-sm`, cards/panels `rounded-lg`, dialogs `rounded-lg`.
- Shadows: `--shadow-card` on cards/dialogs only. **The press-stamp (`--shadow-press`) is NOT used in admin chrome** — dense tables can't carry a 4px offset shadow. Single exception: the login button keeps the stamp press-down hover (translate 1px + shadow collapse) as the one brand moment.
- Focus: existing rule — `outline: 2px solid` ring token (EK Green), `outline-offset: 2px`, on every interactive element.
- Typography: Poppins 600 for page titles (`text-lg`) and group labels; Inter 400/500/600 for everything else. Titles are modest — hierarchy in an admin comes from layout, not scale.
- Motion: 150ms transitions only (hover fills, dialog in/out). No page transitions. Respect `prefers-reduced-motion`.

### 1.4 Standard states (shared by every screen)

- **Loading (first load):** skeleton rows matching table geometry (existing `DataTable` behavior — `table-fixed`, 8 rows). Refetch with existing data: rows dim in place, no layout shift.
- **Error:** inline alert above the table — `border-destructive/30 bg-destructive/10 text-destructive text-sm rounded-md px-3 py-2` + a Retry outline button. Never a blank screen, never a swallowed error.
- **Empty:** centered `py-12` block — Tabler icon (`size-8 text-muted-foreground`), `text-sm font-medium` title, `text-sm text-muted-foreground` sub-line, optional CTA button.
- **403 despite UI hiding (defense in depth):** error toast "You don't have permission to do that." — screen stays intact; the API is the authority.
- **Session expiry mid-action:** existing `api.service` refresh-retry handles it; if refresh fails, redirect to `/login` (store already does this).

---

## 2. Login screen — `/login`

### 2.1 Layout

Full-viewport `bg-muted` (surface band). Single card centered both axes: `w-full max-w-sm` (384px), `bg-card border rounded-lg shadow-card p-8`. Nothing else on the page — no sidebar, no topbar.

### 2.2 Brand logo placement

- Top-center of the card: the EK Print logo lockup (`/images/brand/logo-full.png`, copy the asset from user-frontend's public folder) at `h-8 w-auto`, centered, `mb-1`.
- Directly under it: `text-sm text-muted-foreground` line — "Admin Panel" (Poppins 600, charcoal, `text-base` is the heading; keep the sub-line Inter).
- Card footer line, `text-xs text-muted-foreground` centered: "© EK Print — internal use only".

### 2.3 Fields

| Field | Control | Spec |
|---|---|---|
| Email | `InputControl` | `h-10`, label "Email", placeholder `name@ekprint.in`, `autoComplete="email"`, `autoFocus`, `type="email"` |
| Password | `PasswordInputControl` | `h-10`, label "Password", `autoComplete="current-password"`, reveal toggle |

Submit: primary button `h-10 w-full` — "Sign in". No "forgot password" link in Sprint 1 (super admin resets credentials via backend; show nothing rather than a dead link). Client validation: email format + non-empty password; errors `text-xs text-destructive` under the field.

### 2.4 States

| State | Behavior |
|---|---|
| **Idle** | Fields enabled, button "Sign in" |
| **Field invalid** | Inline `text-xs` error under the offending field; submit blocked |
| **Loading** | Button disabled + spinner + "Signing in…", both fields disabled. No label-only spinners |
| **Error 401** | Form-level alert above the button: "Invalid email or password." (never say which one) |
| **Error 429** | Form-level alert with the backend rate-limit message ("Too many login attempts. Please try again in a few minutes.") |
| **Network error** | Form-level alert: "Unable to reach the server. Please check your connection." |
| **Success** | Store the session (admin + `permissions[]`), redirect to `/dashboard` (or the route the user was bounced from) |

---

## 3. App shell

Structure already exists (`app/(admin)/layout.tsx` = `SidebarProvider` → `SidebarCustom` + `SidebarInset` → `Header` → content). Keep the composition; restyle and re-nav per below.

### 3.1 Left sidebar — fixed, collapsible

- Collapsible to icon rail (`collapsible="icon"`): expanded `w-64` (256px), collapsed 48px icon rail; state persisted (shadcn cookie default). `bg-sidebar` (white) with `border-r` hairline.
- **Header:** logo lockup — expanded: `logo-full.png` at `h-7 w-auto` + second line `text-xs text-muted-foreground` "Admin"; collapsed rail: `size-8 rounded-md bg-primary` square with "EK" in Poppins 700 white `text-xs` (text mark, no image cropping).
- **Groups and items** (Sprint 1 nav, registry-driven):

```
OVERVIEW
  Dashboard            /dashboard          LIVE
PEOPLE & ACCESS
  Users                /system/users       LIVE
  Roles & Permissions  /system/roles       LIVE
COMMERCE  (future sprints)
  Catalog              —                   greyed "next sprints"
  Orders               —                   greyed
  Quotes               —                   greyed
  Reviews              —                   greyed
  Content              —                   greyed
  Coupons              —                   greyed
```

- Group labels: `text-xs uppercase tracking-wide text-muted-foreground`, `px-2`. Items: `h-9 rounded-md text-sm` with Tabler `size-4` icon; hover `bg-muted`; **active route** = `bg-accent` (brand tint) + `text-accent-foreground` (forest) + `font-medium`.
- **Future-sprint placeholders** (Commerce group): item rendered at 60% opacity — `text-muted-foreground` icon+label, no hover fill, not focusable/clickable, `aria-disabled="true"`, trailing `text-xs` chip "Soon" (`bg-ek-orange-soft` soft-orange fill, charcoal text — the one orange accent in the shell). Tooltip on hover (expanded mode): "Coming in an upcoming sprint."
- **Footer:** signed-in admin — `size-7 rounded-full bg-accent text-accent-foreground` initials circle + name (`text-sm font-medium`) + role (`text-xs text-muted-foreground`, capitalized), plus the collapse toggle.

### 3.2 Topbar

Sticky `h-14`, `bg-background/95 backdrop-blur`, `border-b` hairline.

- **Left:** `SidebarTrigger` (mobile + collapse) + vertical `Separator`.
- **Search:** input `h-9 w-64` (grows to `w-80` on focus), leading `IconSearch size-4 text-muted-foreground`, placeholder **"Search users, roles…"**, `Cmd/Ctrl+K` focuses it. Sprint 1 behavior: submitting navigates to `/system/users?q=<term>` (searches what the admin can see — Users list only). Slash-key shortcut optional; do not advertise it in UI.
- **Right:** admin identity — `name · role` (`text-sm text-muted-foreground`, role capitalized), then Logout (`variant="outline" size="sm"`, logout icon + "Logout"). Logout calls the API then routes to `/login` (existing behavior).

### 3.3 Content container

`SidebarInset` scrolls; inner padding `p-4 md:p-6`. Every screen starts with a **PageHeader**: Poppins 600 `text-lg` title, optional `text-sm text-muted-foreground` description, action buttons right-aligned (primary action `h-9`). Content sits on white; lists are cards (`bg-card border rounded-lg shadow-card`).

---

## 4. Permission-driven sidebar mapping

Permission keys are exactly the registry in `TEAM_AND_SPRINTS.md` §4 — this spec adds none.

| Module | Route | Permission key | Sprint 1 |
|---|---|---|---|
| Dashboard | `/dashboard` | `admin.dashboard.view` | Live |
| Users | `/system/users` | `admin.users.manage` | Live |
| Roles & Permissions | `/system/roles` | `admin.roles.manage` | Live |
| Catalog | — | `catalog.view` | Placeholder (greyed) |
| Orders | — | `orders.view` | Placeholder (greyed) |
| Quotes | — | `quotes.manage` | Placeholder (greyed) |
| Reviews | — | `reviews.moderate` | Placeholder (greyed) |
| Content | — | `content.manage` | Placeholder (greyed) |
| Coupons | — | `coupons.manage` | Placeholder (greyed) |

`admin.login` gates the login endpoint itself — it is never a sidebar entry.

**The rule (non-negotiable, from the team contract):**

1. The signed-in admin's `permissions[]` comes from login / `/auth/me` (§6). It is the only input for nav visibility — no role-name checks in the UI (`super_admin` simply holds every key).
2. A module whose key is **missing → the item is NOT RENDERED at all.** Never disabled, never greyed-for-missing-permission. (Defense in depth: the API rejects the call independently — a hidden module must also 403/404 on direct URL entry; route guards redirect to `/dashboard`.)
3. **Greyed means exactly one thing: future sprint.** A future-sprint placeholder renders (greyed) only when the admin *has* its key; without the key it is not rendered either.
4. A group whose items are all filtered out renders no group label.

```ts
// render logic, verbatim
const visible = NAV.filter((m) => permissions.includes(m.key));
visible.map((m) =>
  m.future ? <PlaceholderItem label={m.title} /> : <ActiveLink item={m} />
);
```

Legacy screens not in the registry (Audit Logs, App Users, Blogs) keep their current nav entries and keys until later sprints absorb them (`content.manage` will take Blogs; Designer will extend this table then). Do not invent interim keys.

---

## 5. Screen specs — Sprint 1

### 5.1 Users list — `/system/users`

**PageHeader:** "Users" · "Admin accounts and what they can access." · action: **[Invite admin]** (primary, `h-9`; visible only with `admin.users.manage` — the whole screen is, so always).

**Toolbar (existing `FilterBar`, above the table card):**
- Search: placeholder "Search by name or email", `w-64`, debounced 300ms, synced to URL `?q=` (URL is state: `q`, `page`, `role` all live in search params).
- Role filter: Select "All roles" + one option per role from `GET /admin-roles`.

**Table (existing `DataTable`):**

| Column | Cell |
|---|---|
| Admin | `size-7` initials circle (`bg-accent text-accent-foreground`) + name (`text-sm font-medium`, truncate) with email as subtext (`text-xs text-muted-foreground`) |
| Role | chips, max 2 shown + `+n` overflow chip; chip styles: super-admin → `bg-forest text-white`; other system role → `bg-accent text-accent-foreground`; custom role → `bg-muted border text-foreground` |
| Status | active toggle (below) |
| Last login | date `text-sm text-muted-foreground`; never logged in → "—" |
| Created | date, same style |
| Actions | "Edit" (`h-8` outline, icon+text) → user dialog (5.2) |

**Active toggle:** small switch per row — on = active (track EK Green). Toggle fires `PATCH /admin-users/:id { isActive }` **optimistically**; on failure roll back and toast "Couldn't update status — try again." (destructive toast). The signed-in admin's own row: switch disabled + tooltip "You can't deactivate your own account."

**Invite admin** opens the create dialog (5.2 in create mode). No delete action in Sprint 1.

**States:** loading = 8 skeleton rows; refetch = dimmed rows; error = standard alert + Retry (also toasts nothing — the alert is enough); 403 variant per §1.4. **Empty:** with `q`/role filter → "No admins match your search" + [Clear filters]; otherwise → "No admins yet" + "Invite your first admin." + [Invite admin].

**Pagination footer:** "Showing 1–10 of 42" + page-size select (10/20/50) + prev/next (always rendered, disabled at bounds — existing `DataTable`).

### 5.2 User create / edit — dialog (`AdminUserFormDialog` pattern)

`max-w-md` dialog, `rounded-lg`. Header: "Invite admin" (create) / "Edit admin" (edit).

**Fields:**

| Field | Spec |
|---|---|
| Name | text, `h-9`, required |
| Email | create: text `h-9`, required, email format. edit: **read-only** — value in `text-muted-foreground`, helper "Email can't be changed" |
| Password | create only: password control, required, min 8 chars, helper "Share this temporarily — the admin signs in with it." |
| Roles | multi-select: popover listing every role as a checkbox row (role name `text-sm font-medium` + description `text-xs text-muted-foreground`); shows selected roles as chips; inline search when > 8 roles |
| Active | edit only: switch, default on |

**Inherited permissions panel (edit mode, below Roles):** read-only. Header "Effective permissions" + caption "Inherited from roles — edit them in Roles & Permissions." Content: the union of permission keys across the admin's roles, grouped by module (same groups as §5.4), each key a disabled-checked checkbox + label. Empty state: "No permissions from these roles yet." If the viewer also holds `admin.roles.manage`, a text link "Manage roles" → `/system/roles`. This panel updates live as roles are toggled in the dialog.

**Footer:** [Cancel] (outline) + [Send invite] / [Save changes] (primary, loading disables both buttons). Dirty guard: closing with unsaved changes asks "Discard changes?" (confirm dialog).

**Errors:** field-level validation inline; create 409 (email exists) → error under Email "An admin with this email already exists."; 403/network → form-level alert per §1.4.

### 5.3 Roles list — `/system/roles`

**PageHeader:** "Roles & Permissions" · "Group permissions into roles, assign roles to admins." · action: **[Create role]** (primary — screen requires `admin.roles.manage`).

**Create role:** small dialog — Name (required, text `h-9`), Description (optional, textarea, "What this role is for"). Submit `POST /admin-roles`, then navigate to the new role's editor.

**Table:**

| Column | Cell |
|---|---|
| Role | name `text-sm font-medium` + description subtext `text-xs text-muted-foreground`; super-admin gets a shield icon |
| Type | chip: System (`bg-accent text-accent-foreground`) / Custom (`bg-muted border`) |
| Members | count, `text-sm` ("12 admins") |
| Permissions | "8 of 12 keys" `text-sm text-muted-foreground` |
| Updated | date |
| Actions | "Edit permissions" (`h-8` outline) → `/system/roles/:id` |

**System-role rules:** `super_admin` row shows no Actions (its access is implicit and total); its Permissions cell reads "All". Other system roles are editable (permissions only). No delete anywhere in Sprint 1.

**States:** standard skeleton/alert/empty per §1.4. Empty: "No roles yet" + "Create a role to group permissions." + [Create role].

### 5.4 Role editor — `/system/roles/:id` (page, not a dialog — the matrix needs width)

**PageHeader:** back link "← Roles & Permissions", then the role name (Poppins 600 `text-lg`) + Type chip + description `text-sm text-muted-foreground`.

**Meta is read-only in Sprint 1** (name/description are set at creation; only the permissions endpoint exists). System roles show a lock note: "System role — name and description are fixed."

**Permission matrix** (the editable card, `bg-card border rounded-lg shadow-card`):

- Data: registry from `GET /admin-roles/permissions`, grouped by `group` field, rendered in registry order:

| Group (header) | Keys (rows) |
|---|---|
| Dashboard | `admin.dashboard.view` — "View dashboard" |
| People & access | `admin.users.manage` — "Manage admin users" · `admin.roles.manage` — "Manage roles & permissions" |
| Catalog | `catalog.view` — "View catalog" · `catalog.manage` — "Manage catalog" |
| Orders | `orders.view` — "View orders" · `orders.manage` — "Manage orders" |
| Quotes | `quotes.manage` — "Manage quotes" |
| Reviews | `reviews.moderate` — "Moderate reviews" |
| Content | `content.manage` — "Manage content pages" |
| Coupons | `coupons.manage` — "Manage coupons" |

- **Group header row:** module label (`text-sm font-medium`, Poppins 600) + count badge ("2 / 2") + a tri-state "Select all" checkbox (checked / indeterminate / empty).
- **Key row:** `h-10`, checkbox + human label (`text-sm`) + the literal key in `text-xs text-muted-foreground font-mono` (admins think in keys; the registry is the contract). Row hover `bg-muted`.
- **super_admin role:** every checkbox checked and disabled; banner above the matrix: "Super admin implicitly has every permission." (`bg-ek-orange-soft` fill, charcoal text).
- **Sticky footer bar** (bottom of viewport while the card scrolls): "2 changes" (`text-sm text-muted-foreground`) + [Reset] (outline, restores loaded state) + [Save permissions] (primary, disabled at 0 changes; loading state while PATCH runs). Success toast "Permissions updated."; failure keeps the bar dirty + error toast.

**States:** loading = skeleton group headers + rows; error = standard alert + Retry (with back link intact); unknown `:id` = empty state "Role not found" + [Back to roles].

---

## 6. API contract the UI expects (BE1)

All calls go through the existing `services/api.service.ts` client: base `NEXT_PUBLIC_API_URL` (default `http://localhost:3006`), envelope `{ success: true, message?, data }` / `{ success: false, errors: { code, statusCode, message } }`, auth via httpOnly cookies + in-memory Bearer, single-flight 401→refresh→retry. New endpoints follow the existing kebab-case resource convention (`/api/v1/admin-users`, not `/api/v1/admin/users`) — so the sprint's shorthand "admin/roles" lands as **`/api/v1/admin-roles`**, and "admin/users" is the **existing** `/api/v1/admin-users`. Frontend isolates every path in `services/*.service.ts`, so a backend rename is a one-file change.

### 6.1 Endpoints

| # | Method & path | Permission | Request | `data` response |
|---|---|---|---|---|
| 1 | `POST /api/v1/auth/login` | public (rate-limited 10/15min) | `{ email, password }` | `LoginResponse` — sets httpOnly `accessToken`/`refreshToken` cookies |
| 2 | `POST /api/v1/auth/refresh` | public (refresh cookie) | — | `LoginResponse` |
| 3 | `GET /api/v1/auth/me` | `admin.login` | — | `{ admin: AdminProfile, permissions: string[] }` |
| 4 | `POST /api/v1/auth/logout` | `admin.login` | — | `{}` (clears cookies) |
| 5 | `GET /api/v1/admin-roles/permissions` | `admin.roles.manage` | — | `{ items: PermissionDef[] }` (full registry, grouped) |
| 6 | `GET /api/v1/admin-roles` | `admin.roles.manage` | — | `{ items: Role[] }` (no pagination — < 50 roles) |
| 7 | `POST /api/v1/admin-roles` | `admin.roles.manage` | `{ name, description? }` | `Role` |
| 8 | `PATCH /api/v1/admin-roles/:id/permissions` | `admin.roles.manage` | `{ permissionKeys: string[] }` (full set, replaces) | `Role` |
| 9 | `GET /api/v1/admin-users` | `admin.users.manage` | `?page&limit&q&roleId` | `{ items: AdminUser[], pagination }` |
| 10 | `POST /api/v1/admin-users` | `admin.users.manage` | `{ name, email, password, roleIds: string[], isActive }` | `AdminUser` |
| 11 | `PATCH /api/v1/admin-users/:id` | `admin.users.manage` | `{ name?, roleIds?, isActive? }` | `AdminUser` |

Existing and unchanged: `GET /admin-users/:id`, `DELETE /admin-users/:id` (Sprint 1 UI does not call DELETE). Rows 1–4 already exist in shape; **the Sprint 1 delta is `permissions[]` in login/refresh/me and RBAC rejection (403 `FORBIDDEN`) on rows 5–11 when the key is missing.**

### 6.2 Shapes (what FE1 types against)

```ts
interface AdminProfile {
  id: string;
  name: string;
  email: string;
  roles: RoleSummary[];        // was single `role: string` — BE1 migration
  isActive: boolean;
  lastLoginAt: string | null;
}

interface LoginResponse {
  admin: AdminProfile;
  permissions: string[];        // NEW — effective keys, drives the sidebar
  accessToken: string;          // also set as httpOnly cookie; kept for Bearer
  refreshToken: string;
}

interface RoleSummary { id: string; name: string; isSystem: boolean }

interface Role {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  permissionKeys: string[];
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

interface PermissionDef { key: string; label: string; group: string }

interface AdminUser extends AdminProfile { createdAt: string; updatedAt: string }

interface Pagination { page: number; limit: number; totalItems: number; totalPages: number }
```

Error codes the UI distinguishes: `INVALID_CREDENTIALS` (401 → login alert), rate-limit 429 (message passthrough), `FORBIDDEN` (403 → §1.4 toast), `SESSION_EXPIRED` (401 after refresh → `/login`), email-exists conflict on create (409 → field error), `NETWORK_ERROR`.

---

## 7. "No new colors" checklist (for Frontend Dev 1)

Before opening a PR, confirm every line:

- [ ] `admin-frontend/src/app/globals.css` contains **zero `oklch` values and zero raw hex** — only the ported EK token block from `user-frontend/src/app/globals.css`, values untouched.
- [ ] No Tailwind default-palette classes (`bg-gray-*`, `text-slate-*`, `bg-zinc-*`, …) anywhere in new code — only semantic classes (`bg-background`, `text-muted-foreground`, `border`, `bg-primary`, `bg-accent`, …) and the brand `@theme` tokens (`bg-forest`, `bg-brand-tint`, `bg-ek-orange-soft`, …).
- [ ] No inline `style={{ color/background/borderColor }}` with literals; inline styles may only reference `var(--…)` tokens.
- [ ] EK Green appears only as: primary buttons, active nav, switch-on, links, focus ring. Never as body text fill, never as large background.
- [ ] White text never sits on EK Orange — orange surfaces always carry charcoal (`--secondary-foreground`).
- [ ] White text on EK Green only at `text-sm font-semibold` or larger (login/primary buttons); smaller white text uses `--color-brand-dark` background.
- [ ] The press-stamp shadow exists only on the login button — nowhere in the app shell.
- [ ] Greyed sidebar placeholders use opacity + `text-muted-foreground` + the soft-orange "Soon" chip — no new grey invented, no disabled-looking live items.
- [ ] Danger is always `--destructive`; success feedback always `--primary`; nothing gets its own status hue.
- [ ] Screenshots of login, shell, Users, and Role editor side-by-side with the storefront read as one brand — if a pixel looks like a different product, a token was missed.
