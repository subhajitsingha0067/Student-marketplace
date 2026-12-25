# Backend flow review
low priority are commented



## Flow / architecture questions

- [ ] Buyer/seller registration: should anyone be able to choose `role: "seller"` at registration, or should seller access require approval or a separate seller onboarding step? Current public registration accepts a requested role.
- [ ] Buyer/seller account model: can one account buy and sell, or is every account exactly one role? If dual-role users are allowed, the current single-role enum and `requireRole` checks need a different model.
- [ ] Checkout and order lifecycle: is the next buyer flow checkout → order → payment → fulfillment/cancellation? There are no order or checkout routes/models yet, so cart stock checks do not reserve inventory and multiple buyers can hold the same last item in their carts.
- [ ] Cart policy: may buyers add their own products, unavailable/zero-stock products, or products from multiple sellers? Current add-to-cart does not prevent adding one's own listing, and there is no multi-seller shipping/order policy.
- [ ] Product deletion after purchase: once orders exist, should a seller be allowed to hard-delete a listing, or should it be archived/soft-deleted to preserve order history? Current product deletion cascades through images (and would complicate future order references).

- [ ] Seller product response: should `get-my-products` include image rows like the public product endpoints? It currently returns products without images.
- [ ] Should listing endpoints be paginated/filterable? `viewProducts` currently fetches every product and every image, then filters images in memory for every product.

## Observed flow risks (beyond request validation)

- [ ] Make product creation plus image upload/database writes recoverable. A Cloudinary or later database failure currently leaves a product and/or some uploaded images behind; use cleanup/compensation or a pending-product flow.
- [ ] Delete Cloudinary assets when a product/image is removed. Product deletion currently cascades database rows only, leaving remote files orphaned.
- [ ] Make cart add/update safe under concurrent requests. Stock is checked before writes and is not reserved/decremented atomically; concurrent buyers can exceed stock at checkout unless checkout rechecks and reserves/decrements within a transaction.
- [ ] Return a 404 when `getProductById` finds no product. It currently responds 200 with an object containing only `images`.
<!-- - [ ] Decide whether expired unverified registrations are cleaned up and whether an unverified user can request a fresh verification email. Existing unverified rows are deleted only when registering again. -->
<!-- - [ ] Set an explicit access-token expiry and consider refresh/revocation behavior. Tokens are currently signed without `expiresIn`.
- [ ] Review auth error handling: `verifyJWT` converts every failure (including database errors) into 401, which hides server-side failures as authentication failures.
- [ ] Add a final 404 handler and avoid returning internal error messages for unexpected 500 errors; unknown routes currently fall through to Express's default response. -->

## Suggested basic flow to complete next

1. Register → verify email → login → fetch current user.
2. Seller creates listing → uploads images → lists/updates/deletes only owned listings.
3. Buyer browses listing → adds/updates/removes cart items → sees current price/stock.
4. Define checkout/order behavior before claiming stock is protected; recheck price and stock atomically at order creation.
