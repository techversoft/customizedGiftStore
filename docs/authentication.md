# Authentication Flows and Lifecycle Security

Evrly utilizes a unified backend identity store coupled with a role-based authentication check on both the frontend and backend.

## Centralized NextAuth Configuration

NextAuth is used on the client application (`client/src/app/api/auth/[...nextauth]/route.js`) with JWT session token persistence.

```
+---------------+      Google Login JWT      +------------------------+
| Client Browser| ─────────────────────────> | NextAuth route handler |
+---------------+                            +------------------------+
        │                                                │
        │ Send User Identity details                     │ Sync or register
        ▼                                                ▼
+---------------+  Bearer Token (JWT sign)   +------------------------+
| Express API   | <───────────────────────── | Express Auth Controller|
+---------------+                            +------------------------+
```

1. **NextAuth callbacks (`jwt` / `session`)**:
   - During credentials authorization or Google OAuth callback, NextAuth calls `/api/auth/google-login` on the Express API server to synchronize details.
   - The Express server returns a signed JWT token, user database ID, role, and verification status.
   - These parameters are saved within the client-side NextAuth session.
2. **Access token usage**:
   - The token returned by the Express server is attached to all subsequent request headers as `Authorization: Bearer <token>` by the client-side Axios wrapper (`client/src/utils/api.js`).

## Authentication & Entry Behavior

When a portal entry route is requested, the client-side Next.js middleware (`client/src/middleware.js`) performs pre-render auth evaluation:

### `/seller` Entry Rules
* **Unauthenticated user**: Redirected to `/seller/login`.
* **Authenticated as Customer (non-seller)**: Redirected to `/seller/login` (must authenticate as seller).
* **Authenticated as Seller**: Redirected to `/seller/dashboard`.

### `/admin` Entry Rules
* **Unauthenticated user**: Redirected to `/admin/login`.
* **Authenticated as Customer or Seller (non-admin)**: Redirected to `/admin/login` (access denied).
* **Authenticated as Admin**: Redirected to `/admin/dashboard`.

## Session Security Policies

* **Branded Logout Operations**:
  - Log out triggers MUST invalidate local sessions and redirect the user back to the portal's respective login page.
  - Seller Sign Out -> calls `signOut({ callbackUrl: '/seller/login' })`.
  - Admin Sign Out -> calls `signOut({ callbackUrl: '/admin/login' })`.
  - Client-side token storage is cleared instantly on logout.
* **Brute-Force & Rate Limiting**:
  - The backend endpoints `/api/auth/login`, `/api/auth/register`, and `/api/auth/google-login` are limited by `authLimiter` (`server/middlewares/rateLimiter.js`) allowing at most 20 attempts per 15 minutes per IP address.
* **Idle Timeout**: NextAuth session age is restricted to a maximum lifecycle of 30 days (`maxAge: 30 * 24 * 60 * 60`), prompting re-authentication when expired.
