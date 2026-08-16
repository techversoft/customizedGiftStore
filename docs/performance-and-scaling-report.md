# Benchmark & Scaling Evaluation Report

This document records the scaling limits, database connections, and load testing benchmarks performed during pre-launch diagnostics.

---

## 1. Process Mode & Local Test Configuration
- **Process Mode**: Tests were executed against a **single Node.js process** (managed locally via `nodemon server.js`), NOT in PM2 cluster mode.
- **Connection Route**: Node.js executed on localhost, communicating with remote MongoDB Atlas over public network interface.

---

## 2. Tested Benchmarking Metrics (Fact-Based)

- **100 VUs: PASS** — Stable | Avg Latency: `1.63 s` | p95: `4.64 s` | error %: `0.00%` | RPS: `52.58 req/s`
- **250 VUs: PASS** — Degraded | Avg Latency: `3.01 s` | p95: `7.84 s` | error %: `0.00%` | RPS: `75.12 req/s` *(0% errors but very high latency)*
- **500 VUs: FAIL** — Overloaded | Avg Latency: `3.43 s` | p95: `12.93 s` | error %: **`36.41%`** *(timeouts)*

> [!IMPORTANT]
> **Important Note**: A capacity of **1,000 concurrent users** has NOT been demonstrated by the current test and is the target capacity to validate progressively after deployment/staging testing.

---

## 3. Database Connection Safety (MongoDB Atlas M0 Shared Tier)
- **Atlas M0 Connection Cap**: MongoDB Atlas shared free-tier (M0 Sandbox) enforces a hard limit of **500 concurrent connections**.
- **Mongoose Pool Configuration**: Configured `maxPoolSize: 15` and `minPoolSize: 2` per process in [`db.js`](file:///c:/Users/hp/OneDrive/Desktop/Evrly/server/config/db.js).
- **PM2 Connection Multiplication**:
  - Spawning 2 Node.js worker processes (2 vCPUs VM) will open a maximum of **30 connections** total.
  - Spawning 4 Node.js worker processes (4 vCPUs VM) will open a maximum of **60 connections** total.
  This ensures database connection footprint remains low and extremely safe.
