# Authorization and Resource Ownership Protection

Authorization is enforced server-side. Frontend route guards are UX conveniences and are not trusted as security boundaries.

## Role Definition Matrix

Evrly defines three explicit client user roles:

1. **`customer`**:
   - Access: Read-only access to products & categories; write access to their own cart, addresses, wishlist, and profile settings.
   - Restrict: Forbidden from calling seller APIs (`/api/seller/*`) and admin APIs (`/api/admin/*`).
2. **`seller`**:
   - Access: Write access to create/update draft products, update their own shop settings, and update shipping status on their own order items.
   - Restrict: Forbidden from accessing admin APIs or other sellers' products/orders.
3. **`admin`**:
   - Access: Master read/write authority to verify sellers, moderate catalog, manage orders status, configure commissions, and handle payouts.

---

## Deny-by-Default Design Pattern

To prevent vertical and horizontal privilege escalations, the API server follows a strict deny-by-default architecture:

1. **Authenticated Session Requirement**:
   All state-changing or private API routes are wrapped in the `protect` middleware (`server/middlewares/authMiddleware.js`), which verifies the signature of the Bearer JWT. If the token is invalid or missing, the request is instantly rejected with `401 Unauthorized`.
2. **Role Verification Middleware**:
   - Routes under `/api/seller/*` are guarded by the `seller` (or `approvedSeller`) middleware.
   - Routes under `/api/admin/*` are guarded by the `admin` middleware.
   - Any user attempting to bypass namespaces (e.g. a customer trying to query `/api/seller/dashboard`) receives `403 Forbidden`.

---

## Server-Side Resource Ownership Enforcement

Knowing a database document ID is never sufficient to access it. The backend controllers explicitly check the ownership relationship between the caller and the resource:

* **Product Updates**:
  ```javascript
  if (product.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to update this product' });
  }
  ```
* **Order Tracking**:
  Sellers can only fetch orders they have items in. When querying orders, the backend filters the item list to return only the items where `item.seller` matches the logged-in seller.
* **Order Item Status Updates**:
  ```javascript
  const item = order.items.find(
    (i) => i.product.toString() === productId.toString() && i.seller.toString() === req.user._id.toString()
  );
  if (!item) {
    return res.status(404).json({ message: 'Product not found in this order for this seller' });
  }
  ```
* **Deriving Identity**:
  The application never parses or trusts a `sellerId` query parameter sent from the frontend. Instead, the seller's identity is retrieved from `req.user._id`, which is extracted from the verified server-side JWT.
