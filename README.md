<p align="center"><b>🇧🇷 Português</b> · <a href="README.en.md">🇺🇸 English</a> · <a href="README.es.md">🇪🇸 Español</a></p>

# KURIO — Marketplace de NFTs

> Desafio Frontend — [Jungle Gaming](https://github.com/junglegaming/frontend-challenge)  
> Layout de referência: [Figma — Frontend Challenge](https://www.figma.com/design/Ff0SksUi7UFtPWUO8kyNtw/Frontend-Challenge)  
> Decisões de arquitetura: [ARCHITECTURE.md](./ARCHITECTURE.md)  
> Demo: [kurio-coral.vercel.app](https://kurio-coral.vercel.app) · Código: [github.com/KairoHenrique/kurio](https://github.com/KairoHenrique/kurio)

Marketplace de NFTs em **React + TypeScript**: descoberta, compra e conta do colecionador, em desktop e mobile. Toda a API (**REST** e **Socket.IO**) é **simulada com MSW** — inclusive no build publicado. Não há blockchain real, extensão de carteira nem gateway de pagamento.

---

## Introdução

O enunciado pede um front-end completo que **pareça e se comporte como um produto real**, mas com back-end 100% mockado na camada de rede. O avaliador precisa:

1. Navegar catálogo com busca, filtros, ordenação e paginação **na URL**
2. Montar carrinho, aplicar cupom e fechar pedido com **idempotência**
3. Ver preço/disponibilidade mudarem em **tempo real** via Socket.IO
4. Autenticar, editar perfil/carteiras e recuperar sessão após refresh
5. Rodar testes E2E e auditoria Lighthouse a partir de um checkout limpo

Este repositório atende a esse escopo com a **stack obrigatória** do desafio e mocks determinísticos (cenários de sucesso e falha).

---

## Descrição do projeto

| Área | O que foi entregue |
| --- | --- |
| **Telas** | Início, Detalhe do NFT, Carrinho, Pagamento, Confirmação, Login, Cadastro, Perfil, Carteiras (+ Mercado, Criadores, Aprenda) |
| **Estado remoto** | TanStack Query + Axios; loading / vazio / erro / retry |
| **Roteamento** | TanStack Router (file-based); search params; rotas privadas |
| **Mock** | MSW (REST) + `@mswjs/socket.io-binding` (Socket.IO); store persistida; reset de cenário |
| **Tempo real** | `nft.updated` e `order.updated` com `version`, dedupe e reconciliação REST |
| **Qualidade** | Playwright (desktop + mobile), Lighthouse, typecheck, lint |

> **Importante:** a UI **nunca** inventa sucesso de negócio. Toda ação passa por Axios → MSW (ou Socket.IO → binding). Confirmação de compra só aparece se o pedido for confirmado na simulação.

---

## Stack

| Responsabilidade | Tecnologia |
| --- | --- |
| Interface | React 19 |
| Linguagem | TypeScript |
| Build | Vite |
| Roteamento | TanStack Router |
| Estado remoto | TanStack Query |
| HTTP | Axios |
| Tempo real | Socket.IO client |
| Estilo | Tailwind CSS 4 + componentes no padrão shadcn/ui |
| Contratos | Zod + decimal.js (ETH como string) |
| Mocking | MSW 2.x + `@mswjs/socket.io-binding` |
| E2E | Playwright |
| Performance | Lighthouse (`scripts/lighthouse.mjs`) |

---

## Estrutura geral do projeto

```
kurio/
├── README.md                 # Este arquivo
├── ARCHITECTURE.md           # Contratos, cache, sessão, REST × Socket, desvios
├── package.json
├── vite.config.ts
├── playwright.config.ts
├── vercel.json               # SPA rewrite (deep links no deploy)
├── .env.example
├── public/
│   ├── images/               # Assets dos NFTs (preview)
│   └── mockServiceWorker.js  # Worker do MSW (dev + demo)
├── scripts/
│   └── lighthouse.mjs
├── e2e/                      # Playwright (12 fluxos do enunciado)
└── src/
    ├── app/                  # Providers, router, RealtimeProvider
    ├── domain/               # Zod, paths, eventos, money (ETH)
    ├── features/             # auth, catalog, cart, checkout, favorites, account, editorial
    ├── mocks/                # Handlers REST/WS, store, fixtures, cenários
    ├── routes/               # Rotas file-based (TanStack Router)
    └── shared/               # http, socket, UI, layout
```

---

## Fluxo da aplicação

```mermaid
flowchart TD
  UI["UI React"] --> Axios["Axios /api"]
  UI --> SIO["socket.io-client"]
  Axios --> MSW["MSW REST handlers"]
  SIO --> Bind["MSW Socket.IO binding"]
  MSW --> Store["Store em memória"]
  Bind --> Store
  Store --> LS["localStorage kurio_msw_store"]
  UI --> Query["TanStack Query cache"]
  Bind --> Query
```

**Compra ponta a ponta (tudo mockado):**

1. Catálogo / detalhe → `POST /cart/items`
2. Cupom opcional → `POST /cart/coupon` (`VALID10` ou `EXPIRED`)
3. Checkout autenticado → `POST /orders/quote` → `POST /orders` (+ `Idempotency-Key`)
4. Pedido `pending` → `processing` → `completed` via `order.updated`
5. Recibo em `/orders/:id` (snapshot imutável)

---

## Instalação e configuração

**Pré-requisitos:** Node.js **20+**, npm **10+**.

```bash
# 1. Instalar dependências
npm install

# 2. (Opcional) variáveis locais
cp .env.example .env.local

# 3. Desenvolvimento com mocks
npm run dev
# → http://localhost:5173

# 4. Chromium do Playwright (1ª vez)
npx playwright install chromium
```

### Variáveis de ambiente

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Base REST (handlers MSW respeitam este path) |
| `VITE_ENABLE_MSW` | `true` | `false` desliga o mock (exige API real) |
| `VITE_SOCKET_URL` | *(vazio)* | Socket.IO; vazio = mesma origem |

---

## Credenciais de demonstração

| Conta | E-mail | Senha | Observação |
| --- | --- | --- | --- |
| **Kairo** | `kairo@kurio.test` | `kurio123` | Duas carteiras (12.5 ETH e 3.2 ETH) |
| **Leo Costa** | `leo@kurio.test` | `kurio456` | Saldo baixo (0.5 ETH) → `INSUFFICIENT_FUNDS` |

- No login há o botão **“Conta de demonstração”** (preenche Kairo).
- Cadastro novo em `/register`.
- **Cupom válido:** `VALID10` (10%). **Expirado:** `EXPIRED`.

> Senhas das fixtures ficam em texto puro **somente no mock** — nunca use esse padrão em produção.

---

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Vite + MSW em `:5173` |
| `npm run build` | `tsc -b` + build de produção (`dist/`) |
| `npm run preview` | Serve o build em `:4173` |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | Oxlint |
| `npm run test:e2e` | Playwright (desktop 1440×900 + mobile 390×844) |
| `npm run test:e2e:ui` | Playwright UI |
| `npm run lighthouse` | Auditoria Início + detalhe NFT (mobile e desktop) |

Relatório Playwright: `npx playwright show-report`.  
Relatórios Lighthouse: `reports/lighthouse/`.

```bash
npm run lighthouse
npm run lighthouse -- --runs=3
npm run lighthouse -- --build
npm run lighthouse -- --only=mobile
```

---

## Cenários do mock (falhas e latência)

Ative pela URL ou pelo console. Cada cenário reseta condições antes de aplicar; estado persiste no `localStorage`.

| Cenário | Como ativar | Efeito |
| --- | --- | --- |
| Padrão | `/?scenario=default` | Latência leve, tudo saudável |
| Catálogo vazio | `/?scenario=empty` | Sem NFTs |
| Lento (skeletons) | `/?scenario=slow` | 2–4 s por request |
| Instável | `/?scenario=flaky` | ~30% de 500 |
| Indisponível | `/?scenario=serverError` | 503 (exceto auth) |
| Sessão expirada | `/?scenario=sessionExpired` | 401 `SESSION_EXPIRED` |
| Cupom expirado | `/?scenario=couponExpired` | 422 `COUPON_EXPIRED` |
| Pagamento recusado | `/?scenario=paymentFail` | 422 `PAYMENT_FAILED` |
| Preço mudou | `/?scenario=priceChange` | 409 `PRICE_CHANGED` no pedido |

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

Reset manual: `localStorage.clear()` + reload.

### Checklist rápido de falhas (enunciado)

| Fluxo | Como reproduzir |
| --- | --- |
| Cupom inválido/expirado | Carrinho → código `EXPIRED` ou `XYZ` |
| Sessão expirada no checkout | Logado → `kurioMock.applyScenario('sessionExpired')` → ação autenticada |
| Preço muda no carrinho | Item no carrinho → `kurioMock.triggerPriceChange('nft_042', '9.9')` |
| Timeout / idempotência | Checkout com rede lenta (`slow`) + clique repetido em confirmar |
| Pagamento recusado | `paymentFail` → confirmar compra |
| Favorito com falha | `flaky` / `serverError` + favoritar (optimistic + rollback) |

---

## Tempo real (Socket.IO)

| Evento | Comportamento |
| --- | --- |
| `nft.updated` | Atualiza catálogo, detalhe e carrinho (versão monotônica) |
| `order.updated` | Atualiza pedido → confirmação ou recusa |

- Cliente: `src/shared/api/socket.ts` (só WebSocket; import dinâmico **depois** do MSW).
- Provider: `src/app/realtime.tsx` — conecta também para **visitantes** (`nft.updated` público).
- Dedupe por `id`; ignora `version` antiga; pós-reconnect invalida catálogo (REST).

---

## Testes E2E (Playwright)

Os testes usam o **mesmo MSW do app** (sem mock paralelo). Fixture `app` limpa storage entre casos.  
Projetos Chromium: **desktop 1440×900**, **tablet 768×1024**, **mobile 390×844**. Relatório: `npx playwright show-report`. Traces em falha (`on-first-retry`).

Mapeamento dos **12 fluxos do enunciado**:

| # | Requisito | Onde |
| --- | --- | --- |
| 1 | Busca, filtros, ordenação, paginação, histórico | `catalog.spec.ts` |
| 2 | Deep link + NFT inexistente | `nft-detail.spec.ts` |
| 3 | Cadastro, login, sessão, logout, redirect | `auth.spec.ts` |
| 4 | Favoritos + falha/rollback otimista | `favorites.spec.ts` |
| 5 | Carrinho, qty, cupom, persistência, merge | `cart.spec.ts` |
| 6 | Compra completa até recibo | `checkout.spec.ts` |
| 7 | Falha de pagamento / revalidação de preço | `checkout.spec.ts` |
| 8 | Perfil (avatar, senha), carteiras | `account.spec.ts` |
| 9 | Preço/disponibilidade via Socket no fluxo | `realtime-scenarios.spec.ts` + `checkout.spec.ts` |
| 10 | Eventos duplicados/antigos | `realtime-scenarios.spec.ts` |
| 11 | Teclado, foco de modal, formulários | `auth.spec.ts` |
| 12 | Skeletons lentos + erro/retry | `realtime-scenarios.spec.ts` (`slow`, `serverError`) |

**Regressão visual** (`visual.spec.ts`): baselines em `e2e/visual.spec.ts-snapshots/` (início, detalhe, carrinho, pagamento × 3 viewports). Regenerar: `npx playwright test e2e/visual.spec.ts --update-snapshots`.

---

## Deploy (obrigatório)

| | |
| --- | --- |
| **Demo pública** | https://kurio-coral.vercel.app |
| **Repositório** | https://github.com/KairoHenrique/kurio |

SPA estática; `vercel.json` reescreve rotas para `index.html` (deep link + refresh).  
MSW ligado no build (`VITE_ENABLE_MSW=true`). Socket.IO + cenários `?scenario=` / `window.kurioMock` funcionam na demo.

```bash
npm run build
npm run preview   # smoke local do artefato de deploy
```

---

## Checklist do enunciado (§12)

O que o README da entrega pede — e onde está:

| Pedido do enunciado | Status |
| --- | --- |
| Setup + Node | § Instalação |
| Variáveis de ambiente | § Variáveis + `.env.example` |
| Credenciais fictícias | § Credenciais de demonstração |
| Seleção/reset de cenários | § Cenários do mock + `kurioMock` |
| Comandos (dev, build, preview, typecheck, lint, e2e, lighthouse) | § Comandos |
| Como reproduzir falhas | § Checklist rápido de falhas |
| Contratos REST + eventos Socket | [ARCHITECTURE.md](./ARCHITECTURE.md) §§2–3 |
| Sessão, carrinho, cache, REST×Socket | [ARCHITECTURE.md](./ARCHITECTURE.md) §§4–6 |
| Limitações / desvios Figma | [ARCHITECTURE.md](./ARCHITECTURE.md) §§7–8 |
| Deploy + URL pública | § Deploy (acima) |
| Stack obrigatória efetiva | § Stack (Router, Query, Axios, Socket, Tailwind/shadcn, MSW, Playwright, Lighthouse) |
| Avatar + senha no perfil | UI + `POST /profile/password` + E2E |
| Regressão visual | `visual.spec.ts` + snapshots versionados |
| Viewport 768 | projeto Playwright `tablet` |

---

## Recursos utilizados

`React` · `TypeScript` · `Vite` · `TanStack Router` · `TanStack Query` · `Axios` · `Socket.IO` · `Tailwind CSS` · `Zod` · `decimal.js` · `MSW` · `Playwright` · `Lighthouse` · `Vercel`

---

## Autor

Desenvolvido por **Kairo Henrique Ferreira Martins** como entrega do desafio frontend Jungle Gaming.

- Demo: [kurio-coral.vercel.app](https://kurio-coral.vercel.app)
- Repositório: [github.com/KairoHenrique/kurio](https://github.com/KairoHenrique/kurio)
- GitHub: [github.com/KairoHenrique](https://github.com/KairoHenrique)
