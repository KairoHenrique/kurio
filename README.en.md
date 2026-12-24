<p align="center"><a href="README.md">🇧🇷 Português</a> · <b>🇺🇸 English</b> · <a href="README.es.md">🇪🇸 Español</a></p>

# KURIO — NFT Marketplace

> Frontend Challenge — [Jungle Gaming](https://github.com/junglegaming/frontend-challenge)  
> Reference layout: [Figma — Frontend Challenge](https://www.figma.com/design/Ff0SksUi7UFtPWUO8kyNtw/Frontend-Challenge)  
> Architecture decisions: [ARCHITECTURE.md](./ARCHITECTURE.md)  
> Demo: [kurio-coral.vercel.app](https://kurio-coral.vercel.app) · Code: [github.com/KairoHenrique/kurio](https://github.com/KairoHenrique/kurio)

NFT marketplace built with **React + TypeScript**: discovery, purchase, and collector account, on desktop and mobile. The entire API (**REST** and **Socket.IO**) is **mocked with MSW** — including in the published build. There is no real blockchain, wallet extension, or payment gateway.

---

## Introduction

The challenge requires a complete front-end that **looks and behaves like a real product**, with a 100% mocked back-end at the network layer. The reviewer needs to:

1. Browse the catalog with search, filters, sorting, and pagination **in the URL**
2. Build a cart, apply a coupon, and place an order with **idempotency**
3. See price/availability change in **real time** via Socket.IO
4. Authenticate, edit profile/wallets, and recover the session after a refresh
5. Run E2E tests and a Lighthouse audit from a clean checkout

This repository fulfills this scope with the **mandatory stack** from the challenge and deterministic mocks (success and failure scenarios).

---

## Project overview

| Area | What was delivered |
| --- | --- |
| **Screens** | Home, NFT Detail, Cart, Payment, Confirmation, Login, Sign Up, Profile, Wallets (+ Market, Creators, Learn) |
| **Remote state** | TanStack Query + Axios; loading / empty / error / retry |
| **Routing** | TanStack Router (file-based); search params; private routes |
| **Mock** | MSW (REST) + `@mswjs/socket.io-binding` (Socket.IO); persisted store; scenario reset |
| **Real-time** | `nft.updated` and `order.updated` with `version`, dedupe, and REST reconciliation |
| **Quality** | Playwright (desktop + mobile), Lighthouse, typecheck, lint |

> **Important:** the UI **never** fabricates business success. Every action goes through Axios → MSW (or Socket.IO → binding). Purchase confirmation only appears if the order is confirmed in the simulation.

---

## Stack

| Responsibility | Technology |
| --- | --- |
| Interface | React 19 |
| Language | TypeScript |
| Build | Vite |
| Routing | TanStack Router |
| Remote state | TanStack Query |
| HTTP | Axios |
| Real-time | Socket.IO client |
| Styling | Tailwind CSS 4 + shadcn/ui-style components |
| Contracts | Zod + decimal.js (ETH as string) |
| Mocking | MSW 2.x + `@mswjs/socket.io-binding` |
| E2E | Playwright |
| Performance | Lighthouse (`scripts/lighthouse.mjs`) |

---

## Project structure

```
kurio/
├── README.md                 # This file
├── ARCHITECTURE.md           # Contracts, cache, session, REST × Socket, deviations
├── package.json
├── vite.config.ts
├── playwright.config.ts
├── vercel.json               # SPA rewrite (deep links on deploy)
├── .env.example
├── public/
│   ├── images/               # NFT assets (preview)
│   └── mockServiceWorker.js  # MSW worker (dev + demo)
├── scripts/
│   └── lighthouse.mjs
├── e2e/                      # Playwright (12 challenge flows)
└── src/
    ├── app/                  # Providers, router, RealtimeProvider
    ├── domain/               # Zod, paths, events, money (ETH)
    ├── features/             # auth, catalog, cart, checkout, favorites, account, editorial
    ├── mocks/                # REST/WS handlers, store, fixtures, scenarios
    ├── routes/               # File-based routes (TanStack Router)
    └── shared/               # http, socket, UI, layout
```

---

## Application flow

```mermaid
flowchart TD
  UI["React UI"] --> Axios["Axios /api"]
  UI --> SIO["socket.io-client"]
  Axios --> MSW["MSW REST handlers"]
  SIO --> Bind["MSW Socket.IO binding"]
  MSW --> Store["In-memory store"]
  Bind --> Store
  Store --> LS["localStorage kurio_msw_store"]
  UI --> Query["TanStack Query cache"]
  Bind --> Query
```

**End-to-end purchase (all mocked):**

1. Catalog / detail → `POST /cart/items`
2. Optional coupon → `POST /cart/coupon` (`VALID10` or `EXPIRED`)
3. Authenticated checkout → `POST /orders/quote` → `POST /orders` (+ `Idempotency-Key`)
4. Order `pending` → `processing` → `completed` via `order.updated`
5. Receipt at `/orders/:id` (immutable snapshot)

---

## Installation and setup

**Prerequisites:** Node.js **20+**, npm **10+**.

```bash
# 1. Install dependencies
npm install

# 2. (Optional) local environment variables
cp .env.example .env.local

# 3. Development with mocks
npm run dev
# → http://localhost:5173

# 4. Playwright Chromium (1st time)
npx playwright install chromium
```

### Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | REST base (MSW handlers respect this path) |
| `VITE_ENABLE_MSW` | `true` | `false` disables the mock (requires a real API) |
| `VITE_SOCKET_URL` | *(empty)* | Socket.IO; empty = same origin |

---

## Demo credentials

| Account | Email | Password | Note |
| --- | --- | --- | --- |
| **Kairo** | `kairo@kurio.test` | `kurio123` | Two wallets (12.5 ETH and 3.2 ETH) |
| **Leo Costa** | `leo@kurio.test` | `kurio456` | Low balance (0.5 ETH) → `INSUFFICIENT_FUNDS` |

- On login there is a **“Demo account”** button (fills in Kairo).
- New registration at `/register`.
- **Valid coupon:** `VALID10` (10%). **Expired:** `EXPIRED`.

> Fixture passwords are stored in plain text **only in the mock** — never use this pattern in production.

---

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite + MSW on `:5173` |
| `npm run build` | `tsc -b` + production build (`dist/`) |
| `npm run preview` | Serves the build on `:4173` |
| `npm run typecheck` | Type checking |
| `npm run lint` | Oxlint |
| `npm run test:e2e` | Playwright (desktop 1440×900 + mobile 390×844) |
| `npm run test:e2e:ui` | Playwright UI |
| `npm run lighthouse` | Home + NFT detail audit (mobile and desktop) |

Playwright report: `npx playwright show-report`.  
Lighthouse reports: `reports/lighthouse/`.

```bash
npm run lighthouse
npm run lighthouse -- --runs=3
npm run lighthouse -- --build
npm run lighthouse -- --only=mobile
```

---

## Mock scenarios (failures and latency)

Activate via URL or console. Each scenario resets conditions before applying; state persists in `localStorage`.

| Scenario | How to activate | Effect |
| --- | --- | --- |
| Default | `/?scenario=default` | Light latency, everything healthy |
| Empty catalog | `/?scenario=empty` | No NFTs |
| Slow (skeletons) | `/?scenario=slow` | 2–4 s per request |
| Flaky | `/?scenario=flaky` | ~30% 500 errors |
| Unavailable | `/?scenario=serverError` | 503 (except auth) |
| Session expired | `/?scenario=sessionExpired` | 401 `SESSION_EXPIRED` |
| Coupon expired | `/?scenario=couponExpired` | 422 `COUPON_EXPIRED` |
| Payment declined | `/?scenario=paymentFail` | 422 `PAYMENT_FAILED` |
| Price changed | `/?scenario=priceChange` | 409 `PRICE_CHANGED` on order |

### Console (`window.kurioMock`)

```js
kurioMock.applyScenario('paymentFail')
kurioMock.setConditions({ latencyMs: 3000, errorRate: 0.2 })
kurioMock.resetStore()
kurioMock.triggerPriceChange('nft_042', '3.1')
kurioMock.triggerOutOfOrderChange('nft_042', '2.0', '2.2')
kurioMock.triggerDuplicateEvent('nft_042', '2.9')
kurioMock.triggerStatusChange('nft_042', 'sold')
```

Manual reset: `localStorage.clear()` + reload.

### Quick failure checklist (challenge brief)

| Flow | How to reproduce |
| --- | --- |
| Invalid/expired coupon | Cart → code `EXPIRED` or `XYZ` |
| Session expired at checkout | Logged in → `kurioMock.applyScenario('sessionExpired')` → authenticated action |
| Price changes in cart | Item in cart → `kurioMock.triggerPriceChange('nft_042', '9.9')` |
| Timeout / idempotency | Checkout on slow network (`slow`) + repeated click on confirm |
| Payment declined | `paymentFail` → confirm purchase |
| Failing favorite | `flaky` / `serverError` + favorite (optimistic + rollback) |

---

## Real-time (Socket.IO)

| Event | Behavior |
| --- | --- |
| `nft.updated` | Updates catalog, detail, and cart (monotonic version) |
| `order.updated` | Updates order → confirmation or refusal |

- Client: `src/shared/api/socket.ts` (WebSocket only; dynamic import **after** MSW).
- Provider: `src/app/realtime.tsx` — also connects for **guests** (public `nft.updated`).
- Dedupe by `id`; ignores older `version`; after reconnect invalidates catalog (REST).

---

## E2E tests (Playwright)

Tests use the **same MSW as the app** (no parallel mock). The `app` fixture clears storage between cases.  
Chromium projects: **desktop 1440×900**, **tablet 768×1024**, **mobile 390×844**. Report: `npx playwright show-report`. Traces on failure (`on-first-retry`).

Mapping of the **12 challenge flows**:

| # | Requirement | Where |
| --- | --- | --- |
| 1 | Search, filters, sorting, pagination, history | `catalog.spec.ts` |
| 2 | Deep link + non-existent NFT | `nft-detail.spec.ts` |
| 3 | Sign up, login, session, logout, redirect | `auth.spec.ts` |
| 4 | Favorites + failure/optimistic rollback | `favorites.spec.ts` |
| 5 | Cart, qty, coupon, persistence, merge | `cart.spec.ts` |
| 6 | Complete purchase through receipt | `checkout.spec.ts` |
| 7 | Payment failure / price revalidation | `checkout.spec.ts` |
| 8 | Profile (avatar, password), wallets | `account.spec.ts` |
| 9 | Price/availability via Socket in flow | `realtime-scenarios.spec.ts` + `checkout.spec.ts` |
| 10 | Duplicate/stale events | `realtime-scenarios.spec.ts` |
| 11 | Keyboard, modal focus, forms | `auth.spec.ts` |
| 12 | Slow skeletons + error/retry | `realtime-scenarios.spec.ts` (`slow`, `serverError`) |

**Visual regression** (`visual.spec.ts`): baselines in `e2e/visual.spec.ts-snapshots/` (home, detail, cart, payment × 3 viewports). Regenerate: `npx playwright test e2e/visual.spec.ts --update-snapshots`.

---

## Deployment (required)

| | |
| --- | --- |
| **Public demo** | https://kurio-coral.vercel.app |
| **Repository** | https://github.com/KairoHenrique/kurio |

Static SPA; `vercel.json` rewrites routes to `index.html` (deep link + refresh).  
MSW enabled in build (`VITE_ENABLE_MSW=true`). Socket.IO + `?scenario=` / `window.kurioMock` scenarios work in the demo.

```bash
npm run build
npm run preview   # local smoke test of the deployment artifact
```

---

## Challenge checklist (§12)

What the submission README asks for — and where it is:

| Challenge requirement | Status |
| --- | --- |
| Setup + Node | § Installation and setup |
| Environment variables | § Environment variables + `.env.example` |
| Dummy credentials | § Demo credentials |
| Scenario selection/reset | § Mock scenarios + `kurioMock` |
| Commands (dev, build, preview, typecheck, lint, e2e, lighthouse) | § Commands |
| How to reproduce failures | § Quick failure checklist |
| REST contracts + Socket events | [ARCHITECTURE.md](./ARCHITECTURE.md) §§2–3 |
| Session, cart, cache, REST×Socket | [ARCHITECTURE.md](./ARCHITECTURE.md) §§4–6 |
| Limitations / Figma deviations | [ARCHITECTURE.md](./ARCHITECTURE.md) §§7–8 |
| Deployment + public URL | § Deployment (above) |
| Effective mandatory stack | § Stack (Router, Query, Axios, Socket, Tailwind/shadcn, MSW, Playwright, Lighthouse) |
| Avatar + password in profile | UI + `POST /profile/password` + E2E |
| Visual regression | `visual.spec.ts` + versioned snapshots |
| Viewport 768 | Playwright `tablet` project |

---

## Technologies used

`React` · `TypeScript` · `Vite` · `TanStack Router` · `TanStack Query` · `Axios` · `Socket.IO` · `Tailwind CSS` · `Zod` · `decimal.js` · `MSW` · `Playwright` · `Lighthouse` · `Vercel`

---

## Author

Developed by **Kairo Henrique Ferreira Martins** as a submission for the Jungle Gaming frontend challenge.

- Demo: [kurio-coral.vercel.app](https://kurio-coral.vercel.app)
- Repository: [github.com/KairoHenrique/kurio](https://github.com/KairoHenrique/kurio)
- GitHub: [github.com/KairoHenrique](https://github.com/KairoHenrique)
