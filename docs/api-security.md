# API Endpoint Protection and Defenses

Every API endpoint is protected server-side by a series of middleware functions that intercept requests before executing business logic.

## Router-Level Middleware Application

Backend route configurations strictly group routes by portal context:

* **`/api/seller/*` Routes** (`server/routes/sellerRoutes.js`):
  ```javascript
  router.use(protect);
  router.use(seller); // or approvedSeller
  ```
* **`/api/admin/*` Routes** (`server/routes/adminRoutes.js`):
  ```javascript
  router.use(protect);
  router.use(admin);
  ```

This ensures that no unauthenticated user or user with an invalid role can reach dashboard, user list, commission rate, product approval, or payout endpoints.

---

## CSRF Defensive Architecture

Because Evrly uses a **token-based Bearer authentication model** (where credentials are not sent in cookies but in the HTTP `Authorization` header), CSRF is mitigated:

* Browser automatic cookie attachment does not apply to the `Authorization` header.
* Third-party malicious sites cannot force a user's browser to send the Bearer header, preventing CSRF execution on state-changing operations (such as creating products, approving payouts, or modifying commission settings).

---

## Rate Limiting and Brute-Force Controls

Rate limits are applied at the middleware level in `server/server.js`:

1. **Global API Limiter**:
   Guards `/api/*` endpoints, permitting at most 100 requests per 15 minutes per IP address (10,000 in dev).
2. **Auth Limiter**:
   Guards auth routes (login, register, reset-password), permitting at most 20 requests per 15 minutes per IP address (5,000 in dev).

---

## HTTP Security Response Headers

The Express application sets security headers on all responses via a custom middleware:

```javascript
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  next();
});
```

* **`X-Content-Type-Options: nosniff`**: Prevents browsers from MIME-sniffing responses away from their declared Content-Type.
* **`X-Frame-Options: DENY`**: Protects the site against clickjacking by preventing it from being embedded in iframes on external domains.
* **`Strict-Transport-Security`**: Forces HTTPS connection usage in production environments.

---

## Secure Error Boundary

* Production environments restrict error details returned in responses.
* Stack traces, file system paths, and Mongoose database connection strings are captured by the global error handler (`server/middlewares/errorMiddleware.js`) and logged on the server.
* Clients receive a generic message (e.g. `Server Error`).
