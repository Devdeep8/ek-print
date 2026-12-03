# EK Print — Frontend System Design (Storefront)

Next.js 16 App Router + React 19 + Tailwind v4 (tokens in `src/app/globals.css` via `@theme`) + shadcn-style ui primitives (`@base-ui/react` + cva) + custom i18n (en/hi) + Zustand. The stone-crusher theme is gone — this document defines the **entire new design system** and the storefront structure.

## 1. Design direction — "EK Brand" (official client palette)

Clean, fresh, fast-growing print commerce: white and light-grey surfaces, **EK Green as the single action color**, **EK Orange as the warm accent** (secondary CTA, offers, highlights), and deep **Forest Green** for the footer and strong bands. Light theme only for MVP. Hierarchy comes from scale contrast (poster headlines vs. quiet metadata) and forest-green bands — never from extra colors.

## 2. Design tokens (replace the `@theme` block in `globals.css`)

### Color — official EK PRINT brand palette

| Role | Token | Value | Usage |
|---|---|---|---|
| Ground | `--color-background` | `#ffffff` | page background |
| Surface | `--color-surface` | `#f5f7f6` | section bands, table heads, input fills |
| Card | `--color-card` | `#ffffff` | cards, sheets sit on the light-grey band |
| **Primary action** | `--color-brand` | `#00a859` **EK Green** | primary buttons, links, active states, price accents |
| Brand hover | `--color-brand-dark` | `#008044` (derived) | hover / pressed — also AA-safe for small white text |
| Brand tint | `--color-brand-tint` | `#eaf6ef` | selected option pill, success-tinted fills |
| **Accent** | `--color-accent` | `#f58634` **EK Orange** | secondary buttons (charcoal text), offers, badges, highlights |
| Accent tint | `--color-accent-tint` | `#fff3e8` **Soft Orange** | highlight backgrounds, coupon boxes |
| Deep band | `--color-forest` | `#174c37` **Forest Green** | footer, header band option, press-stamp edge |
| Text primary | `--color-text` | `#252b28` **Charcoal** | headings, body |
| Text secondary | `--color-text-soft` | `#68736d` | captions, metadata |
| Border | `--color-border` | `#e3e9e5` | hairlines, input borders |
| Success | `--color-success` | `#00a859` | delivered, in-stock (brand green) |
| Danger | `--color-danger` | `#dc2626` | errors, destructive |
| Warning | `--color-warning` | `#f58634` | pending states (accent orange) |
| Info | `--color-info` | `#0284c7` | neutral notices |

Contrast rules: white on EK Green `#00a859` is 3.1:1 — **use white text ≥15px semibold on green buttons** (large-text AA), and `--color-brand-dark` `#008044` (5.0:1) wherever small white text is unavoidable · **charcoal on EK Orange** 5.7:1 ✓ (never white on orange) · white on Forest `#174c37` ✓ · charcoal on white/surface ✓.

### Typography — Poppins headings, Inter everything else (client spec)

| Token | Value | Use |
|---|---|---|
| `--font-display` | **Poppins** 600/700 (existing font) | all headings, hero, category posters |
| `--font-sans` | **Inter** 400/500 (add via `next/font` in root layout) | body, buttons (600), forms |
| `--text-display` | `clamp(2.25rem, 5vw, 3.75rem)`, Poppins 700, -0.03em | hero / category posters |
| `--text-h1` | 1.875rem Poppins 700 | page titles |
| `--text-h2` | 1.375rem Poppins 600 | section heads, card titles |
| `--text-body` | 0.9375rem Inter 400, 1.6 line-height | body |
| `--text-meta` | 0.8125rem Inter 500, `--color-text-soft` | captions, specs |
| `--text-price` | 1.25rem **Inter 700**, `font-variant-numeric: tabular-nums` | prices everywhere |

Prices always `Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 })` via `lib/format.ts`.

### Borders, radius, shadows — the "press" signature

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | `6px` | inputs, chips, badges |
| `--radius-md` | `10px` | buttons, option pills |
| `--radius-lg` | `14px` | cards |
| `--radius-xl` | `22px` | sheets/drawers, hero media |
| `--border` | `1px solid var(--color-border)` (`#e3e9e5`) | default hairline |
| `--border-strong` | `2px solid var(--color-forest)` | emphasis: active option, press cards |
| `--shadow-card` | `0 1px 2px rgb(37 43 40 / 0.06), 0 4px 12px rgb(37 43 40 / 0.06)` | cards |
| `--shadow-press` | `4px 4px 0 var(--color-forest)` | primary CTA + selected variant — the stamped edge |
| focus | `outline: 2px solid var(--color-brand); outline-offset: 2px` | all interactive elements |

Primary button recipe: `bg-brand (#00a859) text-white rounded-md border-2 border-forest shadow-press` → on hover `translate-x/y(1px)` + `shadow-none` — the "stamp press down" micro-interaction. `--shadow-press` is never used on secondary elements.
Secondary (accent) button: `bg-accent (#f58634) text-charcoal` — charcoal text, never white.

### Spacing & motion

- 4px base grid; `--spacing-section: 4.5rem` desktop / `3rem` mobile
- `--transition-fast 150ms` · `--normal 300ms` · `--slow 500ms`; ease `cubic-bezier(0.16,1,0.3,1)`
- `prefers-reduced-motion`: press-stamp becomes a color change only

## 3. Route map

```
(site) — public, server-rendered, cacheable
  /                          home — client blueprint §3: header, hero, admin-managed promotion banners,
                             big search + suggestions,
                             popular categories, bestsellers, how-it-works, business printing band,
                             why-EK strip, portfolio + reviews, policy footer
  /categories/[slug]         category grid + filters
  /products/[slug]           PDP: gallery, STEP configurator (see §8), delivery estimate, add-to-cart
  /search                    search results (same grid)
  /track                     public order tracking — order number + phone, no login
  /bulk-orders · /business-solutions   B2B landing pages + QuoteForm (custom quote request)
  /pages/[slug]              published, admin-editable rich-content pages: about, contact, FAQs, shipping,
                             return & refund, privacy, terms, GST & company info
  /login · /register         auth (login exists)
(app) — customer area, client-heavy
  /dashboard                 overview: recent orders, quick reorder
  /cart                      full cart (drawer is the quick view)
  /checkout                  address → coupon → review → pay
  /orders · /orders/[number] history + tracker stepper + invoice download
  /profile · /addresses      account management
```

## 4. Folder structure (feature-organized, mirrors backend domains)

```
src/
├── app/(site) · app/(app)          # thin route files → views
├── views/<feature>/                # page-level compositions
│   ├── catalog/    HomeView, CategoryView, ProductView, SearchView
│   ├── cart/       CartView · checkout/ CheckoutView, PaymentStatusView
│   ├── orders/     OrdersView, OrderDetailView
│   ├── track/      TrackOrderView (public) · quotes/ QuoteRequestView · pages/ ContentPageView
├── components/
│   ├── ui/                         # primitives (existing + sheet, dialog, select, tabs, toast, skeleton)
│   ├── catalog/    ProductCard, CategoryCard, StepConfigurator (§8), TierPriceTable, FilterSidebar,
│   │               SearchBar (+ suggestions), Breadcrumbs, PriceBreakdown (subtotal + customisation +
│   │               GST + shipping), DeliveryEstimate (pincode → date range)
│   ├── artwork/    ArtworkMethodChooser (Upload / Design Online / Design Assistance), ArtworkUploader
│   ├── editor/     DesignEditorView (Fabric canvas, product print setup, saved projects, SVG/proof export)
│   ├── cart/       CartDrawer, CartLineItem, PriceSummary, CouponBox
│   ├── checkout/   AddressForm, AddressCard, ReviewLine
│   ├── orders/     OrderTracker (status stepper), OrderLine, InvoiceButton
│   ├── reviews/    ReviewSummary (rating bars), ReviewList, ReviewForm
│   ├── marketing/  HowItWorks, WhyEkStrip, PortfolioStrip, BusinessBand (B2B CTA)
│   └── quotes/     QuoteForm, QuoteStatusView
├── services/                       # one file per backend domain (api wrapper exists)
│   ├── catalog.service.ts · cart.service.ts · checkout.service.ts
│   ├── orders.service.ts · addresses.service.ts · artwork.service.ts · coupons.service.ts
│   ├── track.service.ts · quotes.service.ts · reviews.service.ts · content.service.ts
├── store/                          # auth.store (exists) + cart.store (line count, drawer open, optimistic lines)
├── hooks/                          # useCart, useDebounce, useUpload
└── lib/                            # utils, format (INR), i18n, api client
```

## 5. Data flow

- **Reads (catalog, orders):** React Server Components fetch through `services/*.service.ts` — no client fetch waterfalls on first paint.
- **Interactions (cart, upload, checkout):** client components → services → backend; `cart.store` (Zustand) holds line count + drawer state for optimistic badge/line updates, reconciled by server responses.
- **URL is state:** filters, sort, page, search query live in search params — shareable and SSR-friendly.
- Loading: `loading.tsx` per route + Skeleton primitives; errors: `error.tsx` with retry; empty states designed, never blank.

## 6. i18n & localization

- Existing `lib/i18n` (en/hi) — every new string lands in both `en.json` and `hi.json` with identical key sets
- INR formatting with Indian digit grouping (1,23,456), en-IN dates, phone/pincode inputs in IN formats

## 7. Performance & a11y budgets

- LCP < 2.5s: product images via `next/image` (AVIF/WebP), explicit dimensions, `fetchpriority="high"` on PDP hero only
- App-route JS budget < 300 KB gzipped; PDP < 200 KB
- Uploads: direct POST, progress via XHR, ≤ 5 files × 50 MB, client-side MIME check (server re-validates)
- WCAG AA: 4.5:1 text contrast, visible brand focus rings, keyboard-reachable option pills and drawer, alt text on all product media, `aria-live` for cart badge and upload status

## 8. Client blueprint mapping — homepage & PDP configurator

**The EK Brand design system (§1–2) governs all visuals — this section adds functional structure only; every new element uses the brand tokens.**

### Home page sections (client §3, top to bottom)

1. Header — logo, product search, category nav, account, cart badge, support link
2. Hero — headline + subline + two CTAs: *Explore Products* (→ categories) and *Get Custom Quote* (→ /bulk-orders)
3. Big search — "What would you like to print today?" with suggestion chips (Visiting Cards, ID Cards, Lanyards, Brochures, Stickers, Packaging)
4. Popular Categories — `CategoryCard` grid with product photography
5. Bestsellers — `ProductCard` grid: image, name, starting price, options count, *Customise* button
6. How It Works — 5 steps (choose → customise → upload/create → approve & pay → we print & deliver)
7. Business Printing — `BusinessBand`: corporate printing, ID cards, bulk stationery, custom packaging, recurring orders → *Request a Business Quote*
8. Why EK Print — 6 quality pillars strip
9. Portfolio + Reviews — printed-work gallery + `ReviewSummary`/`ReviewList` (verified reviews)
10. Footer — about, contact, categories, bulk orders, FAQs + all policy links (→ /pages/[slug]) + GST & company info

### PDP step-by-step configurator (client §4)

`StepConfigurator` = a stepper on the PDP (mobile) / two-column summary rail (desktop):

| Step | Content | Rule |
|---|---|---|
| 1 | Size (standard / A4 / A5 / custom — custom shows a text/number input with unit) | only groups the product actually has are rendered |
| 2 | Material / paper / GSM | single-select pills |
| 3 | Printing (single/double side, colour/B&W) | single-select pills |
| 4 | Finishing (lamination, spot UV, emboss, foiling…) | pills; multi-select where the option group allows |
| 5 | Quantity — `TierPriceTable` buttons, per-piece price updates live | at least one tier required |
| 6 | Artwork method — Upload / Design Online editor / Get Design Assistance | Online editor is live; direct upload and order attachment are pending |
| 7 | Summary — `PriceBreakdown` (product subtotal + customisation charges + GST + shipping) + `DeliveryEstimate` + *Add to Cart* | all amounts server-confirmed |

- Left rail (desktop): image gallery, mockups, uploaded-artwork preview
- "Only show specifications actually supported for the selected product" = render strictly from the product's option groups returned by `getProductBySlug`
- Steps with a single option auto-select and collapse; invalid combos (future dependency rules) disable with an inline note
