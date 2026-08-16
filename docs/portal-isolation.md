# Portal Isolation and UX Boundaries

This document describes how Evrly isolates the Customer, Seller, and Admin workspaces visually and contextually while running within the same origin.

## Portal Layout Enclosures

Each workspace operates in its own visual container, ensuring components from one portal do not bleed into another.

```
┌────────────────────────────────────────────────────────┐
│ Global RootLayout (Geist fonts, GA script)             │
│  ┌──────────────────────────────────────────────────┐  │
│  │ ConditionalShell (Determines layout on path)      │  │
│  │  ├─ Customer Namespace (/*): Navbar & Footer     │  │
│  │  ├─ Seller Namespace (/seller/*): SellerSidebar  │  │
│  │  └─ Admin Namespace (/admin/*): AdminSidebar     │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

* **No layout nesting**: The customer header/footer is stripped before loading seller or admin components.
* **No sidebar overlap**: Admin sidebars exist only under `/admin` routes. Seller sidebars exist only under `/seller` routes.

## Customer-to-Seller Transition Flow

To improve UX while maintaining state, transitioning from the Customer portal to the Seller workspace must open in a new tab:

1. **"Become a Seller" link in Navbar**:
   - Markup: `<a href="/seller" target="_blank" rel="noopener noreferrer">Become a Seller</a>`
   - Action: Opens the `/seller` root path in a new browser tab.
   - Requirement: The existing Customer tab remains active and unaffected.
2. **New Tab Security Disclaimer**:
   - Opening in a new tab is a **user experience (UX) enhancement** to keep the buyer's cart and checkout context active.
   - It is **not a security boundary**. Both tabs share the same origin, cookies, and session state. Access control is enforced server-side.

## Direct URL Access Isolation

If a user manually types a route into the browser address bar:

* A customer typing `/admin/dashboard` is blocked by NextAuth middleware and redirected to `/admin/login`.
* A seller typing `/admin/dashboard` is blocked and redirected to `/admin/login`.
* An admin typing `/seller/dashboard` is blocked and redirected to `/seller/login`.

This ensures that even if layouts are cached or loaded, actual page rendering is denied for unauthorized transitions.

---

## Active Session Portal Lock and Redirections

If a user has an active authenticated session inside a portal context, they are strictly locked to that portal context.

1. **Interception**:
   Any navigation attempt inside the same tab that points to a route belonging to another portal context will be blocked by the routing middleware.
2. **Redirection and Landing page**:
   The user is redirected to the `/session-lock` path. The URL holds the active user's session role (e.g. `seller`) and the target destination.
3. **No Automatic Logout**:
   The application does not log the user out automatically. It shows a warning screen identifying the active session portal (e.g. "Seller Session Active") and offers two choices:
   - **Logout & Continue**: Terminates the session (deletes cookies/local auth state) and forwards the user to the requested route (which prompts login if protected).
   - **Stay in Portal**: Returns the user back to their active dashboard/landing context.
4. **Browser History Controls**:
   If the user navigates using the browser's Back/Forward button into another portal context, the middleware intercepts the destination and forwards the user safely back to the `/session-lock` page, ensuring the lock remains intact.

