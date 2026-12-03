# EK Print — Backend System Design

Monolith on the existing `user-backend` skeleton. No new frameworks — every module below plugs into the patterns that already exist: `context.middleware` → controller → service (`BaseHandler`) → `event.bus` → BullMQ producers/workers.

## 1. Request lifecycle (existing, unchanged)

```
client
  → helmet / cors / compression / cookie-parser / rate-limit
  → requestValidation.middleware   (ajv schema per route)
  → context.middleware(autoTx?)    (traceId, logger, models, sequelize tx)
  → isUserAuthenticated? / hasRole?
  → controller                     (thin: parse req, call ONE service, sendResponse)
  → service file                   (BaseHandler subclass — ALL business logic)
  → event.bus                      (emitEvent → queue producers → BullMQ workers)
  ← response envelope { success, data, message, meta }
```

Rules already enforced by the skeleton, kept for every new module:
- Controllers never touch `db` directly; services never touch `req/res`.
- Services read models from `this.context.models`, transactions from `this.context.transaction` (auto-commit/rollback by middleware on routes mounted with `contextMiddleware(true)`).
- Write routes (checkout, address, coupon apply) mount with automatic transactions; read routes mount without.

## 2. Service file convention (the law of this codebase)

**One service = one file. One operation = one service.** File lives in its domain folder:

```
src/services/<domain>/<verb><Noun>.service.js      → class VerbNounService extends BaseHandler
src/services/<domain>/<noun>.util.js               → pure helpers used only by that domain
```

- Need "register user"? New file `registerUser.service.js`. Need "update order status"? One file per transition: `markOrderPaid.service.js`, `markOrderInProduction.service.js`, `markOrderShipped.service.js`… **never edit an existing service to change behavior — add a new service file.**
- One service may call another via `this.callHandler(OtherService, args)` (shares context + transaction).
- File name = class name = what it does. No god-handlers, no `utils.js` dumping grounds.
- New route → new schema in `src/json-schemas/<domain>/` + domain routes file.

## 3. Module map

```
src/
├── services/
│   ├── auth/                  # EXISTS: loginUser, refreshUserToken, getUserProfile, authToken.util
│   │                          # ADD: registerUser, forgotPassword, resetPassword, changePassword
│   ├── addresses/             # listAddresses, createAddress, updateAddress, deleteAddress, setDefaultAddress
│   ├── catalog/
│   │   ├── listCategories, getCategoryBySlug
│   │   ├── listProducts (filter/sort/paginate), getProductBySlug, searchProducts
│   │   ├── estimateDelivery (pincode + product lead time → date range)
│   │   └── pricing.util (tier price lookup, customisation-charge breakdown — pure, shared)
│   ├── cart/
│   │   ├── getOrCreateCart (guest token → user merge), getCart, addToCart
│   │   ├── updateCartItem, removeCartItem, clearCart, mergeGuestCart
│   │   └── cartTotals.service (subtotal, discount, GST, shipping — used by cart + checkout)
│   ├── artwork/
│   │   ├── uploadArtwork (multer → storage abstraction, validate type/size, probe dims)
│   │   ├── getArtwork (signed URL), deleteArtwork
│   │   └── storage.util (disk now, S3 later — the only file that knows where media lives)
│   ├── designs/
│   │   ├── designProject.service (customer-owned saved editor documents)
│   │   └── cloudinary.service (signed image uploads; metadata in Postgres, bytes in Cloudinary; configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET on user-backend)
│   ├── coupons/               # validateCoupon, applyCouponToCart, removeCouponFromCart
│   ├── checkout/
│   │   ├── createOrder (from cart: freeze prices, create razorpay order — transactional)
│   │   ├── verifyPayment (client confirm path)
│   │   ├── handlePaymentWebhook (source of truth — signature verify + idempotency)
│   │   └── cancelUnpaidOrder
│   ├── orders/
│   │   ├── listOrders, getOrder, cancelOrder (customer-initiated, only before in_production)
│   │   ├── markOrderPaid / markOrderInProduction / markOrderReady / markOrderShipped / markOrderDelivered
│   │   ├── requestOrderRefund
│   │   └── orderNumber.util (EKP-2026-000123 style)
│   ├── payments/              # getPaymentStatus, initiateRefund (Razorpay API adapter)
│   ├── invoices/              # getInvoice, generateInvoicePdf (worker-called)
│   ├── notifications/         # queue workers only (sendEmail, sendWhatsapp templates)
│   ├── quotes/                # createQuoteRequest, trackQuoteStatus (customer self-serve view)
│   ├── reviews/               # listProductReviews, createProductReview (delivered orders only)
│   ├── content/               # getContentPage (policies / FAQ / about — admin edits, no deploy)
│   └── users/                 # updateProfile, uploadAvatar (getProfile stays in auth)
├── rest-resources/
│   ├── controllers/           # one per domain, thin static methods
│   └── routes/api/v1/         # one per domain
├── json-schemas/<domain>/     # ajv request schemas
├── db/models/                 # one file per table + index.js associations
├── events/                    # event.types.js (event list), event.registry.js (event→queue)
└── workers/                   # BullMQ consumers: email, whatsapp, invoice, artwork, orderAutomation
```

## 4. Data model (Postgres via Sequelize, UUID PKs, underscored, timestamps)

Existing tables kept: `users`, `sessions`, `audit_logs`, `admin_users`.
`users.role` ENUM changes to `('customer')` — staff/partner roles live in admin-backend only.

| Table | Key columns | Notes |
|---|---|---|
| `categories` | name, slug, family (corporate_stationery / marketing_materials / corporate_identity / packaging / labels_stickers / custom_printing / photo_personalization), parentId, imageUrl, isActive, sortOrder | self-referencing tree, 2 levels max |
| `products` | categoryId→, name, slug, description, specJson (JSONB), baseImage, imagesJson, artworkMethods (upload / design_assistance / design_online), leadTimeDaysMin, leadTimeDaysMax, isActive, isFeatured, ratingAvg, ratingCount | unique slug; lead time feeds delivery estimate |
| `option_groups` | productId→, code (size/paper/gsm/printing/finish/lamination/corners), label, inputType (select / text / number), inputUnit (mm/cm/in), isRequired, sortOrder | select renders pills; text/number supports **custom size** inputs |
| `options` | optionGroupId→, code, label, priceDeltaPaise, sortOrder | priceDeltaPaise int |
| `variants` | productId→, sku, optionComboJson (JSONB {size:'a5',paper:'matte'}), optionComboHash (unique w/ productId), pricePaise, compareAtPaise, weightGrams, isActive, stockStatus (in_stock/made_to_order) | |
| `price_tiers` | variantId→, minQty, pricePaise | bulk pricing: tier price replaces base from minQty up |
| `design_projects` | userId→, productId→, name, revision, documentJson | saved editor projects; customer-owned |
| `design_assets` | userId→, fileName, mimeType, byteSize, sha256, cloudinaryPublicId, url | image bytes stored in Cloudinary; authenticated asset route preserves user ownership |
| `carts` | userId→ nullable, token (guest uuid, indexed), couponId→ nullable, status active/converted/abandoned | token cookie `ekp_cart` |
| `cart_items` | cartId→, variantId→, quantity, artworkId→ nullable, notes | unique (cartId, variantId, artworkId) |
| `artwork_files` | userId→ nullable, cartToken, originalName, storageKey, mimeType, sizeBytes, widthPx, heightPx, status (uploaded/processing/ok/rejected), createdAt | binary never in DB |
| `addresses` | userId→, label, name, phone, line1, line2, city, state, pincode, country default 'IN', gstin nullable, isDefault | validate pincode 6-digit, GSTIN checksum |
| `coupons` | code unique, type percent/flat, percentOff / valuePaise, minOrderPaise, maxDiscountPaise, usageLimitTotal, usageLimitPerUser, startsAt, endsAt, isActive | |
| `coupon_redemptions` | couponId→, userId→, orderId→ | enforcement by count |
| `orders` | orderNumber unique, userId→, status ENUM, subtotalPaise, discountPaise, gstPaise, shippingPaise, totalPaise, couponId→, shippingAddressJson (snapshot), billingAddressJson, gstin, placedAt, cancelledAt, cancelReason | totals frozen at checkout |
| `order_items` | orderId→, variantId→, productSnapshotJson (name/options/sku frozen), unitPricePaise, quantity, lineTotalPaise, artworkId→ | never join live product data after purchase |
| `payments` | orderId→, gateway 'razorpay', razorpayOrderId, razorpayPaymentId, razorpaySignature, amountPaise, status (created/authorized/captured/failed/refunded), webhookEventId unique, rawPayloadJson | webhookEventId = idempotency key |
| `order_events` | orderId→, fromStatus, toStatus, actorType (customer/admin/system), note, createdAt | powers tracker UI + audit |
| `invoices` | orderId→, number unique (EKP/FY26/00001), gstRatePct 18, pdfStorageKey, generatedAt | |
| `notification_outbox` | channel email/whatsapp, template, toAddress, payloadJson, status queued/sent/failed, sentAt | written by workers |
| `quote_requests` | reference unique (EKQ-…), name, email, phone, company, gstin, family, productId→ nullable, description, quantity, referenceArtworkId→ nullable, status (new/contacted/quoted/won/lost), quotedAmountPaise nullable, assignedTo nullable | B2B / Bulk Orders / Custom Printing pipeline; customer tracks by reference + phone |
| `reviews` | productId→, userId→, orderId→, rating 1–5, title, body, imagesJson, isVerifiedPurchase, status (pending/approved/rejected) | creatable only for **delivered** orders of that reviewer; admin moderates |
| `banners` | placement, title, subtitle, content (sanitized HTML), image URLs, destination, active window, sort order | scheduled admin-managed storefront promotions |
| `content_pages` | slug unique, title, content (sanitized HTML), draft/published/archived status, SEO metadata, publishedAt | footer-linked public pages managed without deploys |
| `serviceable_pincodes` | pincode PK, city, state, shippingDays, isCodAvailable | delivery estimate = product lead time + shippingDays |

Money columns: **integer paise everywhere** (never float). Prices stored GST-exclusive; totals computed inclusive by `cartTotals.service` (18% printing services).

## 5. API surface `/api/v1`

| Method | Path | Auth | Service |
|---|---|---|---|
| POST | /auth/register, /auth/login, /auth/refresh, /auth/logout | – | auth services |
| POST | /auth/forgot-password, /auth/reset-password | – | auth services |
| GET | /auth/me | user | getUserProfile |
| PATCH | /users/me | user | updateProfile |
| GET/POST | /addresses · PATCH/DELETE /addresses/:id | user | addresses services |
| GET | /categories, /categories/:slug | – | catalog |
| GET | /banners?placement=home | – | active, scheduled banner content |
| GET | /pages, /pages/:slug | – | published CMS page listings and sanitized page content |
| POST | /enquiries | – (rate-limited) | create a customer enquiry for the Admin inbox |
| GET | /products?category=&family=&q=&minPrice=&maxPrice=&sort=&page= | – | listProducts |
| GET | /products/:slug | – | getProductBySlug (optionGroups→options→variants→tiers) |
| GET | /cart | cart token or user | getCart |
| POST/PATCH/DELETE | /cart/items, /cart/items/:id | cart/user | cart services |
| POST | /artwork | cart/user | uploadArtwork (multipart) |
| POST | /coupons/validate · POST/DELETE /cart/coupon | cart/user | coupon services |
| POST | /checkout/orders | user | createOrder |
| POST | /checkout/payments/verify | user | verifyPayment |
| POST | /payments/webhook/razorpay | signature | handlePaymentWebhook |
| GET | /orders, /orders/:orderNumber | user | orders services |
| POST | /orders/:orderNumber/cancel · /refund-request | user | cancelOrder / requestOrderRefund |
| GET | /invoices/:orderId/download | user | getInvoice |
| GET | /track/:orderNumber?phone= | – (rate-limited) | trackOrderStatus — public: order number + phone suffix match, no enumeration |
| POST | /quotes | – | createQuoteRequest (Bulk Orders / Business / Custom Printing) |
| GET | /quotes/:reference?phone= | – | trackQuoteStatus (customer self-serve) |
| GET / POST | /products/:slug/reviews | – / user | listProductReviews · createProductReview (delivered orders only) |
| GET | /delivery-estimate?pincode=&productId= | – | estimateDelivery |

## 6. State machines

```
order:    pending_payment → paid → in_production → ready → shipped → delivered
          pending_payment → cancelled (user, or cron 30 min unpaid)
          paid..ready     → refunded (admin only)
payment:  created → authorized → captured → refunded | failed
artwork:  uploaded → processing → ok | rejected (bad type / corrupt file)
quote:    new → contacted → quoted → won | lost   (admin-driven pipeline)
```

Every transition = dedicated service file + `order_events` row + `ORDER_STATUS_CHANGED` event + outbox notification. No scattered status-string edits.

## 7. Events & queues (existing event.bus + registry pattern)

| Event | Emitted by | Queue → worker action |
|---|---|---|
| USER_REGISTERED | registerUser | email → welcome |
| ORDER_CREATED | createOrder | email → "complete payment" |
| PAYMENT_CAPTURED | handlePaymentWebhook | invoice → generateInvoicePdf; email → confirmation |
| ORDER_STATUS_CHANGED | every markOrder* service | email (+whatsapp) → status template; artwork → stage files for production |
| PAYMENT_FAILED | handlePaymentWebhook | email → retry nudge |
| QUOTE_REQUESTED | createQuoteRequest | email → internal sales alert; email → customer "we received your request" |
| REVIEW_APPROVED | admin moderation (admin-backend) | email → reviewer "your review is live" |
| CART_ABANDONED | orderAutomation cron (active cart, 30 min idle, no order) | email → reminder (opt-in) |

## 8. Redis usage map

- BullMQ queues + workers (email, whatsapp, invoice, artwork, orderAutomation)
- Rate limiting (existing rate-limiter-flexible)
- Webhook idempotency: `SET webhook:{eventId} NX EX 86400`
- Product cache: `cache:product:{slug}` 5 min TTL, busted on admin save
- Redis holds nothing authoritative — Postgres is the single source of truth; a Redis flush must never lose an order.

## 9. Security checklist (per module)

- ajv schema on every write route; multipart validates MIME whitelist (pdf, png, jpg, webp, svg, zip; ≤ 50 MB each, ≤ 5 files per item) before accept
- Razorpay webhook: raw-body HMAC signature verify, constant-time compare, idempotent by `webhookEventId`
- Ownership checks inside services (`order.userId === ctx.user.id`), never only in routes
- Guest cart token: httpOnly, signed, SameSite=Lax
- All amounts server-computed; client totals display-only
- Uploads stored under randomized keys, served with safe `Content-Disposition`; no path traversal, no executable serving
- Public endpoints (order tracking, quote submit, reviews read, content) rate-limited aggressively; tracking requires order number + phone suffix match — no order enumeration
- Secrets via convict config + env only; `.env` never committed
