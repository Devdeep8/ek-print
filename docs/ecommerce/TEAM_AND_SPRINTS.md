# EK Print — Agent Team & Agile Sprint Board

The build runs as a 5-agent agile team (+1 orchestrator acting as lead, taking product decisions). This file is the team contract — every agent brief derives from it.

## 1. Roles & ownership (cardinality: 1 designer, 2 frontend, 2 backend)

| Agent | Owns (exclusively) | Never touches |
|---|---|---|
| **Designer** | `docs/design/**` — design specs (tokens, layout, screens, states) | Any code |
| **Frontend Dev 1** | `admin-frontend/**` | user-*, admin-backend |
| **Backend Dev 1** | `admin-backend/**` + **ALL DB migrations** | user-*, admin-frontend |
| **Frontend Dev 2** | `user-frontend/**` | admin-*, user-backend |
| **Backend Dev 2** | `user-backend/**` | admin-*, user-frontend |

**Lead (orchestrator):** splits tasks, reviews merges into main branch, accepts/rejects sprint results, decides conflicts. A second designer may be added when design throughput bottlenecks.

## 2. Standing rules (from the product owner, non-negotiable)

1. **Migrations & rules live ONLY on admin-backend** — it is the single owner of schema changes and business-rule definitions for the shared database. Other apps read/write via their models, never define DDL.
2. **Workers run on BOTH admin-backend and user-backend** (BullMQ consumers each app needs locally).
3. **All data comes from the backend** — frontends render API responses; no hardcoded catalogs, no placeholder data in shipped features (placeholder fallback allowed only while an API is not yet live, clearly marked).
4. **Permissions drive the admin UI**: if the signed-in admin lacks a permission key, the feature does not appear in the sidebar at all — and the API independently rejects the call (defense in depth).
5. Backend code follows the repo law: **one service = one file** (`src/services/<domain>/<verb><Noun>.service.js`, BaseHandler subclasses); behavior change = new service file.
6. Frontend colors come from `globals.css` tokens only (EK Green `#00A859`, EK Orange `#f58634`, forest/surface/text/border tokens) — never raw hex, never Tailwind default-palette classes.
7. Definition of Done: `node --check` clean (backends) / `npm run build` green (frontends), i18n keys in en+hi for user-frontend, no secrets, no console.log, report with file list.

## 3. Sprint board

### Sprint 1 — Foundations (in flight)
- [ ] **D1** Designer: admin panel design spec — login, shell/sidebar, permission-driven nav mapping, users-roles-permissions screens, e-commerce module placeholders → `docs/design/admin/`
- [ ] **BE1** Backend 1 (admin-backend): admin auth (login/refresh/me) + RBAC — roles, permissions, role-permissions, admin-users; permission registry; `hasPermission` middleware; super-admin seed; migrations
- [ ] **BE2** Backend 2 (user-backend): catalog API — categories (A–F + photo), products, option groups/options, variants, price tiers; filters + pagination; seed incl. flagship Visiting Cards full option set
- [ ] **FE2** Frontend 2 (user-frontend): storefront goes dynamic — home categories/bestsellers from the catalog API (skeleton loading, graceful fallback), search wired to API
- [ ] **FE1** Frontend 1 (admin-frontend): implement D1 (starts when D1 lands) — login, shell with permission-filtered sidebar, users/roles/permissions screens against BE1 APIs

### Sprint 2 — Catalog admin + PDP (planned)
Catalog CRUD in admin (per D1 e-commerce module spec) · PDP with step configurator + tier pricing on the storefront · artwork upload.

### Sprint 3 — Cart & checkout · Sprint 4 — Orders, payments (Razorpay), tracking · Sprint 5 — Quotes, reviews, invoices, content pages · Sprint 6 — Editor (online design + share-to-team)

## 4. Permission registry (Sprint 1 seed — extend per sprint)

`admin.login` · `admin.dashboard.view` · `admin.users.manage` · `admin.roles.manage` · `catalog.view` · `catalog.manage` · `orders.view` · `orders.manage` · `quotes.manage` · `reviews.moderate` · `content.manage` · `coupons.manage`

Sidebar modules map 1:1 to permission keys; a module without its key is not rendered, not merely disabled.
