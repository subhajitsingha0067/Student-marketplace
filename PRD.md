# Product Requirements Document: Campus Marketplace

**Version:** 1.0  
**Status:** Product direction / implementation planning  
**Product type:** College or university community marketplace  
**Current repository:** React/Vite frontend and Express/PostgreSQL backend

## 1. Product summary

Campus Marketplace helps students at one college or university buy and sell pre-owned belongings within their campus community. A student can publish a listing with photos, description, condition, and an asking price. Interested students can submit offers; the seller can accept, reject, or counter. After both sides agree, they coordinate an in-person exchange on campus and mark the transaction complete.

The product supports affordable reuse and convenient local exchange. It is a listings and negotiation marketplace, not an online checkout store: the MVP does not process payments, arrange shipping, or guarantee the physical exchange.

## 2. Goals and success measures

- Let a student discover relevant, available campus listings quickly.
- Let a student create and manage a complete second-hand listing.
- Support a clear, auditable offer and counteroffer conversation with a mutually agreed price.
- Help both parties coordinate and confirm an on-campus handoff.
- Restrict access to the selected campus community.

Suggested MVP measures: verified student accounts, active listings, listing-to-offer rate, offer acceptance rate, and deals marked completed. Establish baselines before setting numeric targets.

## 3. Users and permissions

- **Student:** A verified member of the selected campus. Every student can browse, make offers, sell items, and buy items from the same account.
- **Moderator (later phase):** Reviews reports and removes prohibited listings or abusive accounts. MVP can begin with an operational admin process if moderation tools are not built.

There should not be mutually exclusive buyer and seller account types. Each account has both capabilities. A student cannot make offers on their own listings or respond as seller to their own offer.

## 4. MVP scope

### Included

- Campus-specific account eligibility and student verification.
- Student profile with display name and campus affiliation; expose only contact details needed for a chosen exchange method.
- Listing creation, editing, archiving, and browsing.
- Listing photos, title, description, category, condition, asking price, and availability.
- Search, category/condition filters, sorting, and pagination.
- Offer, reject, accept, and counteroffer actions with history and timestamps.
- Notifications or an in-app inbox for new offers and offer responses.
- Agreed transaction record, meetup coordination, and buyer/seller completion confirmation.
- Report listing/user and basic moderation process.
- Responsive web interface for phone and desktop.

### Excluded from MVP

- Online payments, escrow, shipping, delivery, and automated refunds.
- Multi-campus discovery or inter-campus sales.
- Auctions, bidding timers, subscriptions, promoted listings, and seller storefronts.
- Public exposure of student email addresses or precise real-time location.

## 5. Core user journeys

### 5.1 Join the campus

1. Student creates an account using an approved campus credential (for example, a college email address or institution-issued verification code).
2. The system verifies eligibility and records the student's campus.
3. Student signs in and can use both buyer and seller features.

Campus identity must be configurable. Product owner must select the initial institution and its verification method before implementation. An email suffix alone is not sufficient if the institution does not control or issue that domain reliably.

### 5.2 List an item

1. Student creates a listing with title, description, category, condition, asking price, and one or more photos.
2. Listing is published as available and appears in campus search.
3. Owner can edit it, mark it unavailable/sold, or archive it. Archiving must not erase prior offer or transaction history.

### 5.3 Negotiate and agree

1. Buyer opens an available listing and submits an offer amount with an optional message.
2. Seller accepts, rejects, or responds with a counteroffer.
3. Buyer accepts or rejects the counteroffer, or sends another counter while the negotiation remains open.
4. Every response is recorded. A deal is formed only when one side accepts the other side's current offer.
5. On acceptance, record the agreed amount and prevent parallel accepted deals for the same single item. Notify both students.

Offer expiration and the exact counteroffer limit are product decisions. MVP default: offers remain open until rejected, superseded, withdrawn, or the listing becomes unavailable; allow a new counter after each response and retain the full history.

### 5.4 Exchange and completion

1. Buyer and seller use the deal conversation to agree on a public campus meetup point and time. Do not require sharing a home address.
2. Either party may propose or update meetup details; changes are visible to both.
3. Each party independently marks the exchange complete. The deal is completed only after both confirmations.
4. Either party can report a problem. Disputed or unconfirmed deals remain unresolved and can be reviewed by a moderator.

## 6. Functional requirements

### Accounts and campus boundary

- Accounts must be verified for the configured campus before they can create listings or offers.
- All listings, offers, and deals are scoped to one campus. Requests must not expose another campus's records.
- Authentication and authorization are checked server-side for every private action.
- Student can sign out and revoke/expire active credentials. Sensitive contact information is not included in public listing responses.

### Listings

- Listing fields: owner, campus, title, description, category, condition, asking price, currency, photos, status, created/updated timestamps.
- Condition options: `new_with_tags`, `like_new`, `good`, `fair`, `for_parts` (labels may be adjusted for the target campus).
- Listing status: `available`, `reserved` (after deal acceptance), `sold`, `withdrawn`.
- One-of-a-kind items are the default. If quantity is supported, it must be explicit and deal acceptance must safely prevent overselling.
- Search results show title, price, condition, thumbnail, and listing status. Owners can manage only their own listings.

### Offers and deals

- Offer fields: listing, buyer, seller, amount, optional message, status, parent offer/counter reference, timestamps.
- Offer status: `pending`, `accepted`, `rejected`, `countered`, `withdrawn`, `expired`.
- Only the recipient can accept, reject, or counter a pending offer. Only the sender can withdraw it while pending.
- Amount must be a positive value in the listing currency. An accepted offer snapshots the agreed price.
- Only one accepted deal can reserve a single-item listing. Deal creation/listing reservation must be atomic to prevent two buyers winning concurrently.
- Offer history is append-only for the parties and moderators; users cannot rewrite prior offers or responses.

### Meetup and completion

- Deal includes status `awaiting_meetup`, `meetup_planned`, `awaiting_confirmation`, `completed`, `cancelled`, or `disputed`.
- Meetup details are visible only to the two participants and authorized moderators.
- Either party may cancel before completion, with a reason. Cancellation returns the listing to available only when the seller confirms it remains available.
- Completion requires confirmation from both parties. No payment status is implied by completion.

### Safety and moderation

- Students can report a listing or user with a reason.
- Moderators can hide a listing, review reports, and suspend accounts; actions are logged.
- Provide basic safety guidance: meet in public campus locations, inspect items, and do not share passwords or sensitive identity documents.
- Rate-limit account, offer, and report actions; validate uploaded file type, size, and count.

## 7. Non-functional requirements

- Responsive, accessible UI with keyboard-operable forms and clear offer/deal status.
- Enforce campus ownership and record ownership in backend queries, not only in the UI.
- Use database transactions for offer acceptance, listing reservation, and completion state changes where concurrent actions can conflict.
- Paginate listing and offer history endpoints; do not load the full catalog into memory.
- Keep an audit trail for offers, deal state changes, and moderation actions.
- Store money as integer minor units and render using the configured campus currency.
- Protect student data, limit public profile details, and document retention/deletion behavior.
- Provide understandable empty, loading, validation, unavailable-listing, and conflict states.

## 8. Proposed data model changes

Adapt existing records rather than recreating the whole application:

- `users`: add campus association and verification state/details; move from one `role` to student capabilities (or remove role-specific gating for buyer/seller actions).
- `campuses`: institution identifier, display name, approved email domains or verification configuration, active state.
- `products` → rename conceptually or physically to `listings`; add `condition`, `status`, and currency; retain seller/owner, description, price, category, timestamps.
- `product_images`: retain relationship to listings and image ordering.
- `offers`: listing, buyer, seller, amount, message, current status, optional parent offer, timestamps.
- `deals`: accepted offer, participants, agreed amount snapshot, status, meetup details, completion confirmations, cancellation/dispute fields.
- `offer_events` or immutable offer rows: preserve every offer, counter, and response for a full negotiation history.
- `reports` and `moderation_actions`: record safety reports and moderator decisions.

Cart, checkout, `orders`, and inventory decrement are not central to this product. Retire them from the primary journey. Preserve historical data during migration until it is intentionally reviewed; do not drop or repurpose tables as part of an initial feature implementation.

## 9. API and frontend direction

Likely API areas (exact routes can follow existing conventions):

- `GET/POST/PATCH` listings; listing search supports query, category, condition, status, sort, page/cursor.
- `POST` offers; `GET` offers for the current user/listing; `POST` accept/reject/counter/withdraw actions.
- `GET` current user's deals; `GET/PATCH` deal meetup/status; `POST` completion confirmation or report.
- `POST` safety reports and moderator-only report/listing/account actions.

The frontend should replace the retail storefront vocabulary and flows (collection, quick add, bag, checkout, seller fulfillment) with campus discovery, listing details, condition, make-an-offer, negotiation inbox, and meetup/deal views. Keep account access, image display/upload, product discovery foundations, and responsive shell where useful.

## 10. Existing codebase assessment and recommendation

### Recommendation: evolve this repository; do not start a new codebase

The core domain change is substantial, but the existing stack and much of the product foundation remain useful. A new repository would duplicate working authentication, database setup, image upload, listing/catalog, validation, and React foundations without removing the need to redesign the main flows. Treat this as a product pivot with a planned domain migration, not as a cosmetic rename.

### Reusable foundations found in the current code

- `backend2`: Express, Drizzle ORM, PostgreSQL connection, JWT authentication, email verification, role middleware, request validators, Cloudinary image upload.
- `schema.js`: users, products, product images, timestamps, product owner relationship.
- Product controller/routes: listing creation, public browse/detail, seller-owned management, and soft unavailability by setting stock to zero.
- `frontend2`: React/Vite app, API helper, login/register, listing feed, search, seller listing form, image rendering, responsive styling.

### Existing parts that conflict with the new product

- Fixed-price cart and inventory behavior (`cart` routes/controllers) should leave the primary buyer flow.
- Checkout creates orders, decrements stock, and tracks fulfillment statuses. This does not model negotiation or physical handoff.
- Account schema uses one `buyer` or `seller` role, and the UI/API gate shopping and selling by role. Campus members need both abilities.
- Listings currently lack condition, campus ownership, listing lifecycle status, and student verification.
- No offer/counteroffer, negotiation history, accepted-deal reservation, meetup coordination, completion confirmation, or report/moderation workflow exists.
- Current catalog endpoint loads every product and image, and frontend filters the returned collection in memory. Add server-side pagination/filtering before growth.
- Frontend branding and wording describe a retail store; the current interface has quick-add/cart, bag/subtotal, and seller order fulfillment elements.
- JWT is stored in browser local storage and logout does not revoke it server-side. Review session lifetime/revocation and token storage as part of campus-data access work.

### Suggested change sequence

1. Confirm first campus, student verification method, currency, and whether the MVP is explicitly one-item listings.
2. Define migration and compatibility plan: preserve existing users/listings/orders; add campus and student verification; make buyer/seller capabilities dual-purpose.
3. Add listing condition/status and server-side pagination/filtering; update public listing payloads and forms.
4. Implement offer and counteroffer records with recipient authorization, immutable history, notifications, and atomic acceptance/reservation.
5. Implement deal/meetup coordination and both-party completion; add cancellation/dispute and reporting basics.
6. Replace cart/checkout/fulfillment UI with listing details, offer inbox, and deal views. Decommission unused cart/order routes only after data and clients are accounted for.
7. Add moderation operations, rate limits, audit logging, accessibility, and privacy review before a campus pilot.

## 11. Open decisions before implementation

1. Which college is the initial campus, and how exactly will student eligibility be verified?
2. Can alumni/staff participate, or are accounts limited to currently enrolled students?
3. Which currency and campus-approved meetup locations should be shown?
4. Can a seller accept only one buyer at a time, or allow multiple quantities/deals for a listing?
5. What should happen when either party cancels after accepting an offer?
6. Should contact happen only in-app, or may students reveal email/phone voluntarily?
7. Who moderates reports during the pilot, and what response time is expected?
8. What retention/deletion policy applies to student accounts, offer history, and completed deals?

