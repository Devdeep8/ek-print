# EK Print — MVP Task List

Phased build order for the e-commerce MVP. Each phase ships something demoable.
Conventions: every task follows [SYSTEM_DESIGN_BACKEND.md](./SYSTEM_DESIGN_BACKEND.md) §2 (one service = one file) and [SYSTEM_DESIGN_FRONTEND.md](./SYSTEM_DESIGN_FRONTEND.md) §2 (design tokens).

## Phase 0 — Template baseline (mostly done)

- [x] Strip stone-crusher code from user-backend + user-frontend (auth skeleton kept, auth split per-file)
- [x] Planning docs (PRD, backend design, frontend design, task list)
- [ ] `git init` fresh repo + first commit (`.git` was lost — start clean history; `.gitignore` already exists per app)
- [ ] Rename `user-backend/package.json` name → `ek-print-user-backend` (+ lockfile regen), verify `user-frontend` env vars documented in `.env.example`
- [ ] Apply EK Brand tokens to `user-frontend/src/app/globals.css` (EK Green `#00a859`, EK Orange `#f58634`, Forest `#174c37`, Soft Orange `#fff3e8`, surface `#f5f7f6`, text `#252b28`, border `#e3e9e5`) + retint `ui/` primitives (button, badge, input focus states); add **Inter** via `next/font` (body/buttons/prices), keep Poppins for headings
- [ ] Fix pre-existing ESLint `set-state-in-effect` in `src/lib/i18n/index.tsx`

## Phase 1 — Catalog (backend + storefront)

Backend (each: model → seed → schema → service file → controller → route):
- [ ] Models: categories (families A–F + photo), products (artworkMethods, leadTimeDaysMin/Max), option_groups (inputType select/text/number + inputUnit for custom sizes), options, variants, price_tiers, serviceable_pincodes (+ associations in `db/models/index.js`)
- [ ] Services: `listCategories`, `getCategoryBySlug`, `listProducts` (filter/sort/paginate), `getProductBySlug`, `estimateDelivery`, `pricing.util` (tier lookup + customisation-charge breakdown)
- [ ] Redis product cache (`cache:product:{slug}`), busted on write
- [ ] Seed script: A–F categories (stationery, marketing, identity, packaging, labels, custom printing) + photo → 8–12 demo products with variants + tiers — flagship demo: Visiting Cards with full client option set (size, paper, GSM, printing, sides, finish, lamination, corners, quantities)
- [ ] Tests: pricing tier lookup + customisation breakdown, listProducts pagination/filters, delivery estimate math

Storefront:
- [ ] `HomeView` per client §3 (hero + 2 CTAs, big search with suggestion chips, popular categories, bestsellers, how-it-works, business band, why-EK, portfolio strip, policy footer) + SiteHeader/SiteFooter
- [ ] `CategoryView` with `FilterSidebar` + `ProductCard` grid (URL search params)
- [ ] `ProductView` with `StepConfigurator` (§8 of frontend design: 7 steps, only supported specs shown), `TierPriceTable`, `PriceBreakdown`, `DeliveryEstimate`, and `ArtworkMethodChooser` (Design Online opens the implemented editor; direct artwork upload and add-to-cart remain Phase 2)
- [x] Product-specific online editor MVP: text, images, shapes, layers, undo/redo, multi-surface documents, bleed/safe guides, basic preflight, SVG/proof export, account save/reopen, variant-aware product return
- [ ] `SearchView` + `SearchBar` (debounced, suggestion chips), `Breadcrumbs`
- [ ] i18n keys en+hi for all of the above

## Phase 2 — Cart + artwork

- [ ] Models: carts, cart_items, artwork_files; `storage.util` (disk abstraction)
- [ ] Move editor asset bytes from Postgres to Cloudinary; service/API are implemented, but the schema migration still needs to be applied
- [ ] Services: `getOrCreateCart` (guest token cookie), `getCart`, `addToCart`, `updateCartItem`, `removeCartItem`, `clearCart`, `mergeGuestCart`, `cartTotals`
- [ ] Services: `uploadArtwork` (multer + MIME/size validation), `getArtwork`, `deleteArtwork`
- [ ] Print production handoff: deterministic server-generated PDF with embedded fonts/assets, validated trim/bleed dimensions, and output preflight against printer requirements
- [ ] `auth/`: `registerUser.service.js` + register page (cart merge on register)
- [ ] Frontend: `cart.store` (Zustand), `CartDrawer`, `CartView`, `CartLineItem`, `PriceSummary` (GST breakdown), `ArtworkUploader` fully wired (progress, preview, errors)
- [ ] Tests: guest→user cart merge, totals math (tier + GST), upload validation rejects

## Phase 3 — Addresses + checkout + payments

- [ ] Models: addresses, orders, order_items, payments, order_events
- [ ] Services: addresses CRUD (`listAddresses`, `createAddress`, `updateAddress`, `deleteAddress`, `setDefaultAddress`)
- [ ] Checkout: `createOrder` (freeze prices, Razorpay order create, transactional), `verifyPayment`, `handlePaymentWebhook` (raw-body HMAC + Redis idempotency), `cancelUnpaidOrder`, `orderNumber.util`
- [ ] Order transitions: `markOrderPaid`, `markOrderInProduction`, `markOrderReady`, `markOrderShipped`, `markOrderDelivered` (+ `order_events` rows + events)
- [ ] Customer services: `listOrders`, `getOrder`, `cancelOrder`, `requestOrderRefund`, `trackOrderStatus` (public: order number + phone suffix, rate-limited)
- [ ] Frontend: `CheckoutView` (address select/create → review → Razorpay checkout), `PaymentStatusView` (success/failure/pending), `OrdersView`, `OrderDetailView` with `OrderTracker` stepper, `/track` public page + `TrackOrderView`
- [ ] Razorpay sandbox end-to-end test + webhook replay test
- [ ] Tests: webhook idempotency, totals freeze on price change after order, cancel-allowed states

## Phase 4 — Coupons + invoices + notifications

- [ ] Models: coupons, coupon_redemptions, invoices, notification_outbox, quote_requests, reviews, content_pages
- [ ] Services: `validateCoupon`, `applyCouponToCart`, `removeCouponFromCart` (+ redemption enforcement)
- [ ] B2B/quotes: `createQuoteRequest` (+ `QUOTE_REQUESTED` event → internal alert email), `trackQuoteStatus` (reference + phone); `/bulk-orders` + `/business-solutions` pages with `QuoteForm` + `QuoteStatusView`
- [ ] Reviews: `listProductReviews`, `createProductReview` (delivered orders only, moderation queue); `ReviewSummary`/`ReviewList`/`ReviewForm` on PDP; portfolio strip populated
- [ ] Content: `getContentPage` + `/pages/[slug]` — about, contact, FAQs, shipping, returns, privacy, terms, GST info (footer links live)
- [ ] Workers: `email` (registration, order placed, payment confirmed, status changed, quote received/responded), `invoice` (GST PDF → `generateInvoicePdf`, `getInvoice` + download route)
- [ ] Worker: `orderAutomation` cron — cancel unpaid orders after 30 min, flag abandoned carts
- [ ] Frontend: `CouponBox` in cart + checkout, invoice download button on order detail
- [ ] Tests: coupon limit math, invoice numbering sequence, cron transitions, review "delivered orders only" rule, quote reference+phone lookup

## Phase 5 — Polish + launch prep

- [ ] Search: Postgres `pg_trgm` index + ranked `searchProducts`
- [ ] Home marketing strips, empty/error states audit, skeletons audit
- [ ] SEO: metadata templates, `sitemap.ts` for catalog, product JSON-LD (Product/Offer)
- [ ] Security pass: rate limits per route group, ownership-check audit, `npm audit`, CSP headers
- [ ] Load test checkout path; Lighthouse ≥ 90 on home/PDP
- [ ] Deploy: docker-compose (executor/ updated for ek-print names), envs, Razorpay live keys, monitoring (pino + health checks exist)

## Standing rules (every phase)

- New behavior = new service file; never edit an existing service to change behavior
- ajv schema for every new route; ownership checks inside services
- en + hi i18n keys added together; identical key sets
- Tests with each phase (80%+ on services); `node --check` + `npm run build` stay green
- Money in paise integers only, server-computed
