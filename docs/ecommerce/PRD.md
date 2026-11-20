# EK Print — MVP Product Requirements (PRD)

On-demand print e-commerce (Vistaprint-style) for the Indian market.
Stack decided: monolith backend (existing `user-backend` skeleton) + Next.js storefront, PostgreSQL + Redis, Razorpay, INR, GST, en/hi.

## 1. Vision

EK Print lets anyone order professional printing online — business cards to banners to photo gifts — with transparent quantity-based pricing, artwork upload, and live order tracking. Local print-shop quality with an online-storefront experience.

## 2. Target users

| Persona | Need |
|---|---|
| Small business owner (primary) | Reorder business cards, flyers, signage fast; GST invoice; bulk pricing |
| Individual / gifting | Personalized mugs, photo prints, invitations; easy upload from phone |
| Designer / reseller | Print-ready files, spec sheets, reliable color/finish options |

## 3. MVP scope (in)

**Catalog (client structure A–F, admin-configurable)**
- Categories: A Corporate Stationery (visiting cards, letterheads, envelopes, notepads, folders, company profiles) · B Marketing Materials (flyers, brochures, catalogues, posters, banners, standees) · C Corporate Identity (employee/student ID cards, PVC cards, access cards, lanyards, badge holders, membership cards) · D Packaging (product boxes, paper bags, sleeves, labels, custom packaging, coin & bullion packaging) · E Labels & Stickers (product, vinyl, paper, transparent, barcode, custom-shape) · F Custom Printing (custom size, special finishing, industrial, large quantity, special projects) · plus Photo & Personalization (photo prints, calendars, photo books, invitations)
- Category browsing; product detail = **step-by-step configurator** (size → material → printing → finishing → quantity → artwork method → price summary), showing only the specs that product supports
- Option groups fully configurable from admin (add/remove/modify options, GSM, lamination, corners, custom size inputs) — **no code changes per product**
- Quantity tiers with bulk pricing; instant price with breakdown (product subtotal + customisation charges + GST + shipping)
- Delivery estimate by pincode (production lead time per product + shipping days)
- Search (Postgres) + filters (category, price range, family)

**Artwork options (client requirement)**
- **Upload artwork** (MVP): multi-format, size limits, preview before ordering
- **Get Design Assistance** (MVP): request form → sales/design team contacts the customer (quote flow)
- **Design Online** (v2): entry point visible on PDP, routes to Design Assistance with a "coming soon" note until the editor ships

**Buying flow**
- Guest cart (cart token cookie), merges into account cart on login/register
- Address book (home + billing, GSTIN field for business)
- Coupons: percent / flat, min order, max discount, usage + per-user limits
- Checkout → Razorpay order (UPI/cards/netbanking) → webhook-confirmed payment
- Order status machine with customer-visible tracker: `pending_payment → paid → in_production → ready → shipped → delivered`, plus `cancelled / refunded`

**Account**
- Register/login (email + password), refresh tokens (existing auth skeleton), profile, addresses
- Order history + order detail + invoice download (PDF)
- **Public order tracking** (Track Order page: order number + registered phone — no login needed)

**B2B / Bulk (client requirement)**
- Bulk Orders + Business Solutions pages with **custom quote request** (company, GSTIN, product family, description, quantity, reference files) → sales pipeline in admin
- Quote statuses: new → contacted → quoted → won / lost
- Recurring/reorder support: reorder any past order in one click

**Social proof**
- Verified customer reviews (rating + text + photos; only delivered orders may review)
- Portfolio section (real printed work) on home page

**Content pages (footer, admin-editable)**
- About, Contact, FAQs, Shipping policy, Return & refund policy, Privacy, Terms, GST & company information

**Notifications**
- Email (and WhatsApp-ready queue) on: registration, order placed, payment confirmed, each status change, **quote request received (internal) + quote responded (customer)**

**Ops (admin-backend side — informs this design, built separately)**
- Product/variant/**option group**/coupon/category CRUD — adding a product spec option must never need a code change
- Order status transitions, artwork download for production
- Quote pipeline management, review moderation, content page editing

## 4. Non-goals for MVP (v2+)

- Online design editor (canvas) — the "Design Online" button is visible on the PDP but routes to Design Assistance until v2
- Wishlist — marked optional by client, v2
- AI design tools, mobile apps, international expansion — client's stated future scope, not MVP
- Multi-vendor / marketplace
- Loyalty, subscriptions, referrals
- Live product mockup rendering (v1 previews the uploaded file; on-mockup rendering in v2)

## 5. Key success metrics

- Conversion: guest → paid order ≥ 2%
- Checkout abandonment < 70%
- Time from artwork upload → order placed < 5 minutes median
- Payment webhook → order confirmed < 30 s (p99)
- Uptime 99.5% (monolith)

## 6. Constraints

- India-first: INR, 18% GST (printing services), GST invoice format, Razorpay only
- Languages: English + Hindi (existing i18n)
- Monolith with service-based internals (one service = one file) — no microservices
- Media stored on local disk in MVP behind a storage abstraction (S3-compatible later)
