# Evrly Portal Isolation & Security Architecture Documentation

Welcome to the Evrly security and portal architecture design document repository. This directory contains detailed specifications of the logical security and isolation barriers enforced across the three platform portals.

## Portals Overview
Evrly consists of three independent portals built within a unified codebase for seamless deployment, sharing a database and API server, but strictly isolated in terms of roles, navigation, session scopes, and route boundaries.

1. **Customer Portal** (Root Namespace `/*`): Public e-commerce site where customers browse custom gifts, manage their cart, create wishlists, and buy personalized surprises.
2. **Seller Portal** (Namespace `/seller/*`): Dedicated seller panel workspace for partners to populate inventories, modify details, monitor orders, and request payouts.
3. **Admin Portal** (Namespace `/admin/*`): Secured administration terminal for platform managers to verify seller shops, moderate catalogs, configure fees, and authorize settlements.

---

## Index of Security Specifications

* [`architecture.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/architecture.md): Application logical boundaries, routing layout constraints, and dependency isolation.
* [`authentication.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/authentication.md): Centralized NextAuth flow, credential encryption, login throttles, and logout lifecycles.
* [`authorization.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/authorization.md): Role hierarchy matrix, default-deny architecture, and database resource ownership check rules.
* [`portal-isolation.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/portal-isolation.md): Cross-portal boundaries, layout restrictions, tab mechanics, and direct URL tampering defenses.
* [`session-security.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/session-security.md): JWT Bearer tokens configuration, session rotation, idle timeouts, and local storage constraints.
* [`api-security.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/api-security.md): Backend endpoint middleware defenses, rate limiters, CSRF self-defense, and secure error boundaries.
* [`data-access-security.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/data-access-security.md): MongoDB scoping patterns, prevention of horizontal/vertical privilege escalations, and ID parameter tampering guards.
* [`security-checklist.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/security-checklist.md): Core list of security assertions based on OWASP standards.
* [`testing.md`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/docs/testing.md): Automated and manual test scenarios to validate portal boundaries.

---

## Core Security Principle

```text
       Incoming HTTP Request
                 │
                 ▼
     [ Authentication check ] (jwt verify, extract user context)
                 │
                 ▼
        [ Portal Context ] (path validation: /admin, /seller, root)
                 │
                 ▼
     [ Role / Permission Check ] (verify role meets path/API requirement)
                 │
                 ▼
    [ Resource Ownership Check ] (validate resource belongs to caller)
                 │
                 ▼
        [ Input Validation ] (validate parameters, bounds, sanitize)
                 │
                 ▼
         [ Safe Action ]
```

Every incoming request that changes state or requests private information must pass through this sequence. If any step fails, the request is immediately denied.
