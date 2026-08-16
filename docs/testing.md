# Security Scenario Validation Manual

This document details verification methods to validate portal boundaries.

## Scenario 1: Unauthenticated Portal Entry
* **Goal**: Validate that unauthenticated users are redirected to login pages.
* **Test Steps**:
  1. Open a private/incognito browser tab.
  2. Navigate to `http://localhost:3000/seller/dashboard`.
     - *Expected Result*: Redirected immediately to `http://localhost:3000/seller/login`.
  3. Navigate to `http://localhost:3000/admin/dashboard`.
     - *Expected Result*: Redirected immediately to `http://localhost:3000/admin/login`.
  4. Navigate to `http://localhost:3000/seller`.
     - *Expected Result*: Redirected immediately to `http://localhost:3000/seller/login`.
  5. Navigate to `http://localhost:3000/admin`.
     - *Expected Result*: Redirected immediately to `http://localhost:3000/admin/login`.

---

## Scenario 2: Customer Bypassing Boundaries
* **Goal**: Validate that a user authenticated as a Customer is denied access to Admin and Seller portals.
* **Test Steps**:
  1. Log in to the Customer Portal using a standard customer account.
  2. In the same browser tab, manually type `http://localhost:3000/seller/dashboard` in the address bar and press Enter.
     - *Expected Result*: The middleware intercepts the request and redirects to `http://localhost:3000/seller/login` (or register).
  3. Manually type `http://localhost:3000/admin/dashboard` in the address bar and press Enter.
     - *Expected Result*: Redirected immediately to `http://localhost:3000/admin/login` (access denied).

---

## Scenario 3: Horizontal Privilege Escalation
* **Goal**: Validate that Seller A cannot view or modify Seller B's products.
* **Test Steps**:
  1. Register two separate seller accounts: Seller A and Seller B.
  2. Under Seller A, create a product and note its product database ID (e.g. `60d5ec4b1234567890abcdef`).
  3. Log in as Seller B.
  4. Use an API client (like Postman or cURL) to send a PUT request to update that product:
     - URL: `http://localhost:5000/api/products/60d5ec4b1234567890abcdef`
     - Header: `Authorization: Bearer <Seller_B_JWT>`
     - Body: `{"name": "Tampered Product"}`
     - *Expected Result*: Server returns `403 Forbidden` with a message `Not authorized to update this product`.

---

## Scenario 4: Payout Limit Manipulation
* **Goal**: Validate that a seller cannot withdraw more than their available balance.
* **Test Steps**:
  1. Log in as Seller A (with an available balance of, say, ₹1,000).
  2. Send a POST request to request a settlement:
     - URL: `http://localhost:5000/api/seller/payouts/request`
     - Header: `Authorization: Bearer <Seller_A_JWT>`
     - Body: `{"amount": 5000, "bankDetails": {...}}`
     - *Expected Result*: Server rejects request with `400 Bad Request` and returns `Insufficient available balance`.

---

## Scenario 5: Active Session Portal Lock Bypass Attempts
* **Goal**: Validate that an active session context blocks direct URL swaps in the same tab.
* **Test Steps**:
  1. Log in as Seller.
  2. Navigate directly to `http://localhost:3000/admin/dashboard` in the address bar.
     - *Expected Result*: Intercepted by middleware and redirected to `http://localhost:3000/session-lock?role=seller&target=%2Fadmin%2Fdashboard`.
  3. Verify warning card reads "Seller Session Active".
  4. Click **Stay in Seller Portal**.
     - *Expected Result*: Forwarded back to `/seller/dashboard`.
  5. Repeat step 2, but click **Logout & Continue**.
     - *Expected Result*: Session is destroyed, redirected to `/admin/dashboard` which, being now unauthenticated, redirects to `/admin/login`.

