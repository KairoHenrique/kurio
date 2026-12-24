<p align="center"><a href="README.md">🇧🇷 Português</a> · <a href="README.en.md">🇺🇸 English</a> · <b>🇪🇸 Español</b></p>

# KURIO — Marketplace de NFTs

> Desafío Frontend — [Jungle Gaming](https://github.com/junglegaming/frontend-challenge)  
> Diseño de referencia: [Figma — Frontend Challenge](https://www.figma.com/design/Ff0SksUi7UFtPWUO8kyNtw/Frontend-Challenge)  
> Decisiones de arquitectura: [ARCHITECTURE.md](./ARCHITECTURE.md)  
> Demo: [kurio-coral.vercel.app](https://kurio-coral.vercel.app) · Código: [github.com/KairoHenrique/kurio](https://github.com/KairoHenrique/kurio)

Marketplace de NFTs en **React + TypeScript**: descubrimiento, compra y cuenta de coleccionista, en escritorio y móvil. Toda la API (**REST** y **Socket.IO**) está **simulada con MSW** — incluso en el build publicado. No hay blockchain real, extensión de billetera ni pasarela de pago.

---

## Introducción

El enunciado pide un front-end completo que **parezca y se comporte como un producto real**, pero con back-end 100% simulado en la capa de red. Quien evalúa necesita:

1. Navegar el catálogo con búsqueda, filtros, ordenación y paginación **en la URL**
2. Armar un carrito, aplicar cupón y cerrar el pedido con **idempotencia**
3. Ver precio/disponibilidad cambiar en **tiempo real** vía Socket.IO
4. Autenticar, editar perfil/billeteras y recuperar la sesión tras recargar
5. Ejecutar pruebas E2E y auditoría Lighthouse desde un checkout limpio

Este repositorio cumple con este alcance con el **stack obligatorio** del desafío y mocks deterministas (escenarios de éxito y fallo).

---

## Descripción del proyecto

| Área | Qué se entregó |
| --- | --- |
| **Pantallas** | Inicio, Detalle del NFT, Carrito, Pago, Confirmación, Inicio de sesión, Registro, Perfil, Billeteras (+ Mercado, Creadores, Aprende) |
| **Estado remoto** | TanStack Query + Axios; loading / vacío / error / reintento |
| **Enrutamiento** | TanStack Router (file-based); search params; rutas privadas |
| **Mock** | MSW (REST) + `@mswjs/socket.io-binding` (Socket.IO); store persistido; reinicio de escenario |
| **Tiempo real** | `nft.updated` y `order.updated` con `version`, dedupe y reconciliación REST |
| **Calidad** | Playwright (escritorio + móvil), Lighthouse, typecheck, lint |

> **Importante:** la UI **nunca** inventa éxito de negocio. Toda acción pasa por Axios → MSW (o Socket.IO → binding). La confirmación de compra solo aparece si el pedido se confirma en la simulación.

---

## Stack

| Responsabilidad | Tecnología |
| --- | --- |
| Interfaz | React 19 |
| Lenguaje | TypeScript |
| Build | Vite |
| Enrutamiento | TanStack Router |
| Estado remoto | TanStack Query |
| HTTP | Axios |
| Tiempo real | Socket.IO client |
| Estilos | Tailwind CSS 4 + componentes estilo shadcn/ui |
| Contratos | Zod + decimal.js (ETH como string) |
| Mocking | MSW 2.x + `@mswjs/socket.io-binding` |
| E2E | Playwright |
| Rendimiento | Lighthouse (`scripts/lighthouse.mjs`) |

---

## Estructura general del proyecto

```
kurio/
├── README.md                 # Este archivo
├── ARCHITECTURE.md           # Contratos, caché, sesión, REST × Socket, desviaciones
├── package.json
├── vite.config.ts
├── playwright.config.ts
├── vercel.json               # Rewrite SPA (deep links en el despliegue)
├── .env.example
├── public/
│   ├── images/               # Assets de los NFTs (vista previa)
│   └── mockServiceWorker.js  # Worker de MSW (dev + demo)
├── scripts/
│   └── lighthouse.mjs
├── e2e/                      # Playwright (12 flujos del enunciado)
└── src/
    ├── app/                  # Providers, router, RealtimeProvider
    ├── domain/               # Zod, paths, eventos, money (ETH)
    ├── features/             # auth, catalog, cart, checkout, favorites, account, editorial
    ├── mocks/                # Handlers REST/WS, store, fixtures, escenarios
    ├── routes/               # Rutas file-based (TanStack Router)
    └── shared/               # http, socket, UI, layout
```

---

## Flujo de la aplicación

```mermaid
flowchart TD
  UI["UI de React"] --> Axios["Axios /api"]
  UI --> SIO["socket.io-client"]
  Axios --> MSW["MSW REST handlers"]
  SIO --> Bind["MSW Socket.IO binding"]
  MSW --> Store["Store en memoria"]
  Bind --> Store
  Store --> LS["localStorage kurio_msw_store"]
  UI --> Query["TanStack Query cache"]
  Bind --> Query
```

**Compra de extremo a extremo (todo simulado):**

1. Catálogo / detalle → `POST /cart/items`
2. Cupón opcional → `POST /cart/coupon` (`VALID10` o `EXPIRED`)
3. Checkout autenticado → `POST /orders/quote` → `POST /orders` (+ `Idempotency-Key`)
4. Pedido `pending` → `processing` → `completed` vía `order.updated`
5. Recibo en `/orders/:id` (snapshot inmutable)

---

## Instalación y configuración

**Prerrequisitos:** Node.js **20+**, npm **10+**.

```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) variables locales
cp .env.example .env.local

# 3. Desarrollo con mocks
npm run dev
# → http://localhost:5173

# 4. Chromium de Playwright (1.ª vez)
npx playwright install chromium
```

### Variables de entorno

| Variable | Por defecto | Descripción |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Base REST (los handlers MSW respetan este path) |
| `VITE_ENABLE_MSW` | `true` | `false` desactiva el mock (requiere API real) |
| `VITE_SOCKET_URL` | *(vacío)* | Socket.IO; vacío = mismo origen |

---

## Credenciales de demostración

| Cuenta | Correo | Contraseña | Observación |
| --- | --- | --- | --- |
| **Kairo** | `kairo@kurio.test` | `kurio123` | Dos billeteras (12.5 ETH y 3.2 ETH) |
| **Leo Costa** | `leo@kurio.test` | `kurio456` | Saldo bajo (0.5 ETH) → `INSUFFICIENT_FUNDS` |

- En el inicio de sesión está el botón **“Cuenta de demostración”** (completa con Kairo).
- Nuevo registro en `/register`.
- **Cupón válido:** `VALID10` (10%). **Expirado:** `EXPIRED`.

> Las contraseñas de los fixtures están en texto plano **solo en el mock** — nunca uses este patrón en producción.

---

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Vite + MSW en `:5173` |
| `npm run build` | `tsc -b` + build de producción (`dist/`) |
| `npm run preview` | Sirve el build en `:4173` |
| `npm run typecheck` | Verificación de tipos |
| `npm run lint` | Oxlint |
| `npm run test:e2e` | Playwright (escritorio 1440×900 + móvil 390×844) |
| `npm run test:e2e:ui` | Playwright UI |
| `npm run lighthouse` | Auditoría Inicio + detalle NFT (móvil y escritorio) |

Informe de Playwright: `npx playwright show-report`.  
Informes de Lighthouse: `reports/lighthouse/`.

```bash
npm run lighthouse
npm run lighthouse -- --runs=3
npm run lighthouse -- --build
npm run lighthouse -- --only=mobile
```

---

## Escenarios del mock (fallos y latencia)

Actívalo por URL o por consola. Cada escenario reinicia las condiciones antes de aplicarse; el estado persiste en `localStorage`.

| Escenario | Cómo activarlo | Efecto |
| --- | --- | --- |
| Predeterminado | `/?scenario=default` | Latencia ligera, todo saludable |
| Catálogo vacío | `/?scenario=empty` | Sin NFTs |
| Lento (skeletons) | `/?scenario=slow` | 2–4 s por petición |
| Inestable | `/?scenario=flaky` | ~30% de errores 500 |
| No disponible | `/?scenario=serverError` | 503 (excepto auth) |
| Sesión expirada | `/?scenario=sessionExpired` | 401 `SESSION_EXPIRED` |
| Cupón expirado | `/?scenario=couponExpired` | 422 `COUPON_EXPIRED` |
| Pago rechazado | `/?scenario=paymentFail` | 422 `PAYMENT_FAILED` |
| Precio cambió | `/?scenario=priceChange` | 409 `PRICE_CHANGED` en el pedido |

### Consola (`window.kurioMock`)

```js
kurioMock.applyScenario('paymentFail')
kurioMock.setConditions({ latencyMs: 3000, errorRate: 0.2 })
kurioMock.resetStore()
kurioMock.triggerPriceChange('nft_042', '3.1')
kurioMock.triggerOutOfOrderChange('nft_042', '2.0', '2.2')
kurioMock.triggerDuplicateEvent('nft_042', '2.9')
kurioMock.triggerStatusChange('nft_042', 'sold')
```

Reinicio manual: `localStorage.clear()` + recargar.

### Checklist rápido de fallos (enunciado)

| Flujo | Cómo reproducir |
| --- | --- |
| Cupón inválido/expirado | Carrito → código `EXPIRED` o `XYZ` |
| Sesión expirada en checkout | Autenticado → `kurioMock.applyScenario('sessionExpired')` → acción autenticada |
| El precio cambia en el carrito | Artículo en el carrito → `kurioMock.triggerPriceChange('nft_042', '9.9')` |
| Timeout / idempotencia | Checkout con red lenta (`slow`) + clic repetido en confirmar |
| Pago rechazado | `paymentFail` → confirmar compra |
| Favorito con fallo | `flaky` / `serverError` + marcar favorito (optimista + rollback) |

---

## Tiempo real (Socket.IO)

| Evento | Comportamiento |
| --- | --- |
| `nft.updated` | Actualiza catálogo, detalle y carrito (versión monotónica) |
| `order.updated` | Actualiza pedido → confirmación o rechazo |

- Cliente: `src/shared/api/socket.ts` (solo WebSocket; importación dinámica **después** de MSW).
- Provider: `src/app/realtime.tsx` — conecta también para **visitantes** (`nft.updated` público).
- Dedupe por `id`; ignora `version` antigua; tras reconexión invalida catálogo (REST).

---

## Pruebas E2E (Playwright)

Las pruebas usan el **mismo MSW de la app** (sin mock paralelo). El fixture `app` limpia el almacenamiento entre casos.  
Proyectos Chromium: **escritorio 1440×900**, **tablet 768×1024**, **móvil 390×844**. Informe: `npx playwright show-report`. Trazas en fallo (`on-first-retry`).

Mapeo de los **12 flujos del enunciado**:

| # | Requisito | Dónde |
| --- | --- | --- |
| 1 | Búsqueda, filtros, ordenación, paginación, historial | `catalog.spec.ts` |
| 2 | Deep link + NFT inexistente | `nft-detail.spec.ts` |
| 3 | Registro, inicio de sesión, sesión, cierre de sesión, redirección | `auth.spec.ts` |
| 4 | Favoritos + fallo/rollback optimista | `favorites.spec.ts` |
| 5 | Carrito, cantidad, cupón, persistencia, fusión | `cart.spec.ts` |
| 6 | Compra completa hasta el recibo | `checkout.spec.ts` |
| 7 | Fallo de pago / revalidación de precio | `checkout.spec.ts` |
| 8 | Perfil (avatar, contraseña), billeteras | `account.spec.ts` |
| 9 | Precio/disponibilidad vía Socket en el flujo | `realtime-scenarios.spec.ts` + `checkout.spec.ts` |
| 10 | Eventos duplicados/antiguos | `realtime-scenarios.spec.ts` |
| 11 | Teclado, foco de modal, formularios | `auth.spec.ts` |
| 12 | Skeletons lentos + error/reintento | `realtime-scenarios.spec.ts` (`slow`, `serverError`) |

**Regresión visual** (`visual.spec.ts`): líneas base en `e2e/visual.spec.ts-snapshots/` (inicio, detalle, carrito, pago × 3 viewports). Regenerar: `npx playwright test e2e/visual.spec.ts --update-snapshots`.

---

## Despliegue (obligatorio)

| | |
| --- | --- |
| **Demo pública** | https://kurio-coral.vercel.app |
| **Repositorio** | https://github.com/KairoHenrique/kurio |

SPA estática; `vercel.json` reescribe rutas a `index.html` (deep link + recarga).  
MSW activado en el build (`VITE_ENABLE_MSW=true`). Socket.IO + escenarios `?scenario=` / `window.kurioMock` funcionan en la demo.

```bash
npm run build
npm run preview   # prueba rápida local del artefacto de despliegue
```

---

## Checklist del enunciado (§12)

Lo que pide el README de entrega — y dónde está:

| Requisito del enunciado | Estado |
| --- | --- |
| Configuración + Node | § Instalación y configuración |
| Variables de entorno | § Variables de entorno + `.env.example` |
| Credenciales ficticias | § Credenciales de demostración |
| Selección/reinicio de escenarios | § Escenarios del mock + `kurioMock` |
| Comandos (dev, build, preview, typecheck, lint, e2e, lighthouse) | § Comandos |
| Cómo reproducir fallos | § Checklist rápido de fallos |
| Contratos REST + eventos Socket | [ARCHITECTURE.md](./ARCHITECTURE.md) §§2–3 |
| Sesión, carrito, caché, REST×Socket | [ARCHITECTURE.md](./ARCHITECTURE.md) §§4–6 |
| Limitaciones / desviaciones de Figma | [ARCHITECTURE.md](./ARCHITECTURE.md) §§7–8 |
| Despliegue + URL pública | § Despliegue (arriba) |
| Stack obligatorio efectivo | § Stack (Router, Query, Axios, Socket, Tailwind/shadcn, MSW, Playwright, Lighthouse) |
| Avatar + contraseña en el perfil | UI + `POST /profile/password` + E2E |
| Regresión visual | `visual.spec.ts` + snapshots versionados |
| Viewport 768 | proyecto Playwright `tablet` |

---

## Recursos utilizados

`React` · `TypeScript` · `Vite` · `TanStack Router` · `TanStack Query` · `Axios` · `Socket.IO` · `Tailwind CSS` · `Zod` · `decimal.js` · `MSW` · `Playwright` · `Lighthouse` · `Vercel`

---

## Autor

Desarrollado por **Kairo Henrique Ferreira Martins** como entrega del desafío frontend de Jungle Gaming.

- Demo: [kurio-coral.vercel.app](https://kurio-coral.vercel.app)
- Repositorio: [github.com/KairoHenrique/kurio](https://github.com/KairoHenrique/kurio)
- GitHub: [github.com/KairoHenrique](https://github.com/KairoHenrique)
