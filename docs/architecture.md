# Portal Architecture and Logical Boundaries

This document details the logical application boundaries, routing schemes, and layout isolation rules within the Evrly application.

## Logical Architecture Layout

```mermaid
graph TD
    subgraph Client Application [Next.js Client app]
        R[Root layout.js] --> CS[ConditionalShell.js]
        CS --> |root /*| CL[Customer Navbar / Footer]
        CS --> |/seller/*| SL[Seller Sidebar / Shell]
        CS --> |/admin/*| AL[Admin Sidebar / Shell]
    end

    subgraph API Backend [Express Server]
        RH[server.js] --> |/api/auth/*| AU[authRoutes.js]
        RH --> |/api/seller/*| SR[sellerRoutes.js]
        RH --> |/api/admin/*| AR[adminRoutes.js]
        RH --> |/api/products/*| PR[productRoutes.js]
    end

    CL --> |Public browsing / Checkout| API[Express API /api/*]
    SL --> |Seller operations| SR
    AL --> |Admin commands| AR
```

## Route Namespace Specification

The routing namespaces are strictly separated to prevent visual or functional bleeding between portal contexts:

1. **Customer Namespace** (`/*`):
   - Scope: Catalog, product details, shopping cart (`/cart`), checkout flow (`/checkout`), customer profile (`/profile`), and order history (`/orders`).
   - Shell: Renders with the Customer Navbar and Footer wrapper inside `ConditionalShell`.
2. **Seller Namespace** (`/seller/*`):
   - Scope: Workspace dashboard (`/seller/dashboard`), drafts & active catalog (`/seller/products`), payouts panel (`/seller/payouts`), incoming orders tracker (`/seller/orders`), account settings (`/seller/settings`).
   - Shell: Bypasses customer components. Renders the solid white Seller navigation sidebar.
3. **Admin Namespace** (`/admin/*`):
   - Scope: Management panel (`/admin/dashboard`), database user roles panel (`/admin/users`), seller shop verification (`/admin/sellers`), payout requests settlement (`/admin/payouts`), general platform configs (`/admin/settings`).
   - Shell: Bypasses customer/seller components. Renders the slate-900 Admin management sidebar.

## Component & Layout Isolation Rules

To enforce strict boundary checks, Next.js page shells and routing wrappers must respect the following rules:

* **No Shared Viewport Components**: Neither the customer navigation bar nor the footer should ever render on `/seller` or `/admin` routes. This is implemented via `ConditionalShell.js` which strips the customer header/footer for these paths.
* **No Navigational Bleed**: The Seller sidebar should never list or link to Admin pages or Customer pages (with the exception of logout workflows). The Admin sidebar must contain only admin links.
* **Isolated Next.js Layouts**:
  * `client/src/app/seller/layout.js` defines the layout context for all seller pages.
  * `client/src/app/admin/layout.js` defines the layout context for all admin pages.
  * Attempting to navigate between these routes triggers the middleware to tear down the old layout shell and compile the correct portal layout before loading page contents.
