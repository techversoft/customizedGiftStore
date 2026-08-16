# Data Access Security and Database Scoping

This document specifies how Evrly isolates data records in MongoDB to prevent cross-account access and horizontal privilege escalation.

## ID and Parameter Manipulation Prevention

Under no circumstances should the system fetch or mutate a record solely based on a client-supplied ID without verifying ownership.

### Seller Resource Isolation
Sellers must only query documents that belong to their specific seller ID.

* **Product Query / Update**:
  - Direct URL: `/api/products/:id`
  - Query Pattern: The handler finds the product by ID, then verifies:
    ```javascript
    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    ```
  - This ensures Seller A cannot change details of Seller B's product by guessing the product's ObjectID.
* **Order Query / Status Update**:
  - Direct URL: `/api/seller/orders/:orderId/item/:productId`
  - Query Pattern: The backend verifies the order contains the product and that the seller of that product matches the authenticated seller:
    ```javascript
    const item = order.items.find(
      (i) => i.product.toString() === productId.toString() && i.seller.toString() === req.user._id.toString()
    );
    if (!item) {
      return res.status(404).json({ message: 'Product not found in this order for this seller' });
    }
    ```
* **Payout Transactions Scoping**:
  - Direct URL: `/api/seller/payouts`
  - Query Pattern: The query is hardcoded to retrieve records matching `req.user._id`:
    ```javascript
    const requests = await PayoutRequest.find({ seller: req.user._id }).sort({ createdAt: -1 });
    ```
  - Since `sellerId` is derived from the JWT context rather than query parameters, sellers cannot manipulate parameters to inspect payouts belonging to other sellers.

---

## Payout Processing Security Rules

Payout transactions are critical and require validation against race conditions and balance tampering:

1. **Balance Validation**:
   The backend retrieves the seller's profile directly from the database to read their verified current balance:
   ```javascript
   const profile = await SellerProfile.findOne({ user: req.user._id });
   if (amount > profile.availableBalance) {
     return res.status(400).json({ message: 'Insufficient available balance' });
   }
   ```
2. **State Mutability Lock**:
   - The payout amount is validated server-side.
   - Payout requests are initiated with a state of `pending`. Only administrators can change the state of a payout request to `approved` or `rejected`.
   - Admin routes `/api/admin/payouts/:id/approve` enforce strict validation checks before adjusting balance tables.
