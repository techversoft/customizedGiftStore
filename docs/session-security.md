# Session Security and Storage Constraints

To comply with OWASP guidelines, Evrly restricts the storage of sensitive authentication credentials in vulnerable browser storages.

## Token-Based Bearer Authentication

Evrly utilizes JSON Web Tokens (JWT) for API request authorization:

1. **Token Generation**:
   Upon authentication, the Express backend generates a cryptographically signed JWT containing the user ID, role, and expiration date.
2. **NextAuth JWT Management**:
   The token is stored in the NextAuth JWT state and session object. NextAuth secures this session in a cookie, protected by options such as `HttpOnly`, `Secure` (in production), and `SameSite`.
3. **No localStorage for Tokens**:
   At no point are API bearer tokens stored in `localStorage` or `sessionStorage`. This prevents Cross-Site Scripting (XSS) attacks from reading the user's active session token.
4. **Header Injection**:
   The Axios instance (`client/src/utils/api.js`) dynamically retrieves the token from the active NextAuth session and inserts it into the `Authorization: Bearer <token>` header at request time.

## Session Fixation Prevention

* When a user logs in, logs out, or changes credentials (such as passwords), the backend generates a completely new JWT token.
* This ensures that pre-authentication session tokens cannot be exploited to hijack authenticated user contexts.

## Token Expiration Policy

* **JWT Lifetime**: Configured on the Express backend via `jsonwebtoken` signing parameters, set to a maximum lifetime of 30 days.
* **Client Synchronization**: When the token expires, subsequent Axios calls return `401 Unauthorized`. The API utility catches this and redirects the user to the portal login page to start a new authenticated session.

---

## Active Session Portal Lock

To prevent active session switching across browser pages in the same tab, Evrly implements a strict session-locking mechanism:

1. **Association**:
   An active NextAuth session JWT is permanently associated with its authorized portal role (`customer`, `seller`, `admin`).
2. **Tab Isolation**:
   When the user has an active session inside a specific portal (e.g. `seller`), they are confined to that namespace. Attempting to access other namespace paths in the same tab (e.g. `/` or `/admin`) triggers the middleware guard.
3. **Multi-Tab Synchronization**:
   Since NextAuth session cookies are shared across all browser tabs for the same origin, tabs automatically share the same active session credentials. This ensures that if Tab 1 has an active Seller session, attempting to manually load `/admin/dashboard` in Tab 2 will be blocked instantly by the middleware, redirecting the user to `/session-lock` with options to terminate the session. Conflicting role overwrites across multiple tabs are prevented.

