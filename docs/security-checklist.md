# OWASP Portal Security Assertion Checklist

This checklist tracks the compliance of the portal application against standard security requirements.

## 1. Authentication & Session Management
* [x] **Secure Route Guards**: Redirect rules for entry paths `/admin` and `/seller` are configured in `middleware.js`.
* [x] **No Auto-Upgrade Sessions**: Customers cannot bypass login to access seller dashboards.
* [x] **HttpOnly Session Cookies**: Session state managed by NextAuth with secure cookie constraints.
* [x] **Secure Logouts**: Clicking sign out clears client tokens and redirects users back to login page.
* [x] **Idle Timeout**: NextAuth session ages are restricted.
* [x] **No localStorage Secrets**: Private tokens are not persisted in vulnerable client storages.
* [x] **Rate Throttles**: Throttles are enforced on login, register, and reset password API endpoints.

## 2. API & Access Controls
* [x] **Role Verification**: Admin-only and Seller-only endpoints verify caller permissions.
* [x] **Deny-by-Default**: Routes reject requests by default if auth verification fails.
* [x] **CSRF Mitigation**: State-changing requests use Header-based authentication.
* [x] **HTTP Security Headers**: Express server returns `nosniff`, `DENY` frame-options, and `HSTS`.
* [x] **Mute Stack Traces**: Production environment prevents database stack leaks in client responses.

## 3. Data & Resource Isolation
* [x] **ID Parameter Verification**: Request params are validated against session credentials.
* [x] **Seller Resource Scoping**: MongoDB queries scope products and orders strictly to the caller's seller ID.
* [x] **No Client-side sellerId trust**: Identifiers are derived from server-side JWT context.
* [x] **Payout Request Security**: Available balances are retrieved and checked on the database before creating settlements.
