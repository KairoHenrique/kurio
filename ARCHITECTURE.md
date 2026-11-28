# Arquitetura

Este documento descreve como o front-end do KURIO está organizado e por que algumas decisões foram tomadas. Para instalação e comandos, veja o [README](./README.md).

## 1. Camadas

```
┌──────────────────────────────────────────────────────────────┐
│ routes/         Rotas por arquivo (TanStack Router): guards, │
│                 validação de search params, code splitting   │
├──────────────────────────────────────────────────────────────┤
│ features/*      Telas e hooks por domínio (catalog, cart,    │
│                 checkout, auth, favorites, account)          │
├──────────────────────────────────────────────────────────────┤
│ app/            Providers, QueryClient, router, Realtime     │
├──────────────────────────────────────────────────────────────┤
│ shared/         http (axios), socket, storage, UI base       │
│                 (Radix + Tailwind), layout, utilitários      │
├──────────────────────────────────────────────────────────────┤
│ domain/         Schemas Zod, paths da API, eventos, dinheiro │
│                 (decimal.js). Sem dependência de React       │
├──────────────────────────────────────────────────────────────┤
│ mocks/          Back-end simulado (MSW + Socket.IO mock)     │
└──────────────────────────────────────────────────────────────┘
```

Regras de dependência:

- `domain` não importa nada de React nem de `features`; é o contrato compartilhado com o back-end.
- `features` importam de `domain` e `shared`. Dependências entre features existem apenas onde há acoplamento real (ex.: o checkout reaproveita `SummaryRow` do carrinho e as chaves de query do carrinho).
- `mocks` é carregado dinamicamente em `main.tsx` **só** quando `VITE_ENABLE_MSW` está ligado e **antes** de renderizar o app, para que nenhuma requisição saia antes do mock estar pronto.
- Toda resposta da API passa por `Schema.parse` (Zod) na borda de cada query/mutation; um contrato quebrado falha cedo e de forma visível.
- **Dinheiro nunca é `number`:** valores em ETH trafegam como strings decimais e toda conta passa por `domain/money.ts` (decimal.js). `formatEth` é só para exibição.

## 2. Contratos REST (resumo)

Base: `VITE_API_URL` (padrão `/api`). Cabeçalhos: `Authorization: Bearer <token>`, `X-Cart-Id` (carrinho de visitante), `Idempotency-Key` (checkout). Erros seguem `{ code, message, fieldErrors?, details? }`.

| Recurso | Endpoints | Notas |
| --- | --- | --- |
| Auth | `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `GET /auth/session` | 401 `INVALID_CREDENTIALS`, 409 `EMAIL_TAKEN`. Login/cadastro devolvem `X-Cart-Id` do carrinho já mesclado |
| NFTs | `GET /nfts` (`q`, `collection`, `network`, `status`, `minPrice`, `maxPrice`, `sort`, `page`, `pageSize`), `GET /nfts/:id` | Lista traz `total`, `totalPages` e `facets`. 404 `NOT_FOUND`, 422 em query inválida |
| Favoritos | `GET /favorites`, `POST /favorites`, `DELETE /favorites/:nftId` | Exigem sessão. 409 se já favoritado |
| Carrinho | `GET /cart`, `POST /cart/items`, `DELETE /cart/items/:itemId`, `POST`/`DELETE /cart/coupon` | Aceita visitante (`X-Cart-Id`). Toda mutação devolve o carrinho inteiro com totais. 409 `ALREADY_IN_CART`/`NFT_UNAVAILABLE`, 422 `COUPON_INVALID`/`COUPON_EXPIRED` |
| Checkout | `POST /orders/quote`, `POST /orders`, `GET /orders`, `GET /orders/:id` | Cotação válida por 2 min. `POST /orders` com `Idempotency-Key`: 201 criado, 200 replay, 409 `QUOTE_EXPIRED`/`PRICE_CHANGED`/`NFT_UNAVAILABLE`, 422 `INSUFFICIENT_FUNDS`/`PAYMENT_FAILED` |
| Perfil | `GET /profile`, `PATCH /profile` | `PATCH` exige `version` (controle otimista): 409 `VERSION_CONFLICT`/`HANDLE_TAKEN` |
| Carteiras | `GET /wallets`, `POST /wallets`, `DELETE /wallets/:id`, `POST /wallets/:id/default` | 409 `WALLET_DUPLICATE` |

Mudar a quantidade de um item não tem `PATCH`: o front remove e adiciona de novo com a nova quantidade (as duas chamadas respondem com o carrinho completo).

## 3. Eventos Socket.IO

Transporte: **somente `websocket`**. Todos os eventos têm `id` (único), `type`, `resourceId`, `version` (monotônica por recurso), `occurredAt` e `data`.

| Evento | Quem recebe | `data` | Efeito no cliente |
| --- | --- | --- | --- |
| `nft.updated` | todos, inclusive visitantes | `price`, `previousPrice`, `status` | Patch no detalhe, nas listas, nos favoritos; refetch do carrinho se o NFT estiver nele (com toast de aviso) |
| `order.updated` | usuário autenticado | `status`, `txHash`, `failureReason` | Patch no pedido em cache; toast de concluído/falhou |

Garantias do cliente (`src/app/realtime.tsx`):

- **Deduplicação** por `id` (janela dos últimos 300 eventos).
- **Ordem:** o evento só é aplicado se `event.version > cache.version`; eventos atrasados são ignorados.
- **Reconexão:** ao reconectar, `['nfts']` e `['nft']` são invalidados para cobrir eventos perdidos.
- **Falha é silenciosa:** sem socket, o app continua correto via HTTP.

## 4. Política de sessão e carrinho

**Sessão**

- O token fica em `localStorage` (`kurio_token`). A query `['session']` valida o token no boot (`GET /auth/session`, `staleTime` de 5 min).
- Qualquer 401 com token armazenado limpa o token, dispara o evento `kurio:unauthorized` e o `SessionBootstrap` zera a sessão e os caches do usuário, reconecta o socket como visitante e mostra o aviso "Sua sessão expirou".
- Mudanças de token em outra aba (`storage` event) sincronizam a sessão desta aba.
- Rotas protegidas (`/account/*`, `/checkout`, `/orders/:id`) usam `requireAuth` no `beforeLoad` e redirecionam para `/login?redirect=<destino>`. O `redirect` só aceita caminhos internos (`safeRedirect`), evitando open redirect.
- No mock a sessão dura 1 h.

**Carrinho**

- **Visitante:** o servidor cria um carrinho e devolve `X-Cart-Id`; o interceptor do axios o guarda em `localStorage` (`kurio_cart_id`) e o reenvia. O carrinho sobrevive a reloads.
- **Login/cadastro:** o carrinho do visitante é **mesclado** ao do usuário (itens duplicados são ignorados, o cupom do visitante é mantido se o usuário não tinha um) e o `X-Cart-Id` é atualizado.
- **Logout:** `kurio_cart_id` é limpo; o próximo carrinho começa vazio.
- Um NFT aparece uma vez no carrinho (`ALREADY_IN_CART`), com quantidade de 1 a 5.
- O carrinho guarda `priceAtAdd`; a UI mostra "Preço mudou · era X" quando o preço atual difere.
- No checkout, **cotação + carteira + `Idempotency-Key`** formam a chave de uma tentativa: clique duplo ou retry devolve o mesmo pedido em vez de comprar duas vezes.

## 5. Estratégia de cache (TanStack Query)

| Query | Chave | `staleTime` | Observações |
| --- | --- | --- | --- |
| Sessão | `['session']` | 5 min | `null` para visitante |
| Lista de NFTs | `['nfts','list',params]` | 30 s (padrão) | `keepPreviousData` na paginação/filtros; os params vêm da URL, então voltar/avançar reutiliza o cache |
| Detalhe | `['nft', id]` | 30 s | Atualizado por socket |
| Carrinho | `['cart']` | 10 s | Mutations gravam a resposta direto no cache (`setQueryData`) |
| Favoritos | `['favorites']` | 30 s | Só habilitada com sessão; toggle otimista com rollback |
| Pedido | `['order', id]` | 30 s | Atualizado por `order.updated` |

Padrões do `QueryClient`: `gcTime` de 5 min, sem refetch ao focar a janela e **retry apenas para erros de rede/5xx** (máx. 2 tentativas com backoff); 4xx nunca é repetido. Mutations não têm retry.

Ao entrar/sair, as chaves do usuário (`favorites`, `cart`, `profile`, `wallets`, `order(s)`, `quote`) são removidas para nunca exibir dados de outra conta.

O estado de navegação do catálogo (busca, filtros, ordenação, aba e página) vive na **URL** (search params validados por Zod, com fallback para `undefined`), o que dá deep links, o botão voltar funcionando e uma única fonte de verdade.

## 6. Reconciliação REST × Socket

REST e socket descrevem o mesmo recurso e podem chegar em qualquer ordem. A regra é única: **vence a maior `version`**.

1. Todo `Nft`/`Order` carrega `version` e `updatedAt`.
2. O patch do socket só aplica se `event.version > cache.version` (`patchNft`/`applyOrderUpdated`). Uma resposta REST mais nova é gravada como está (ela já traz a versão atual); um evento mais velho depois dela é descartado.
3. O evento do socket traz só os campos que mudam (`price`, `status`); o restante do objeto vem do REST, então o patch nunca "apaga" dados.
4. O carrinho tem totais calculados pelo servidor, então o socket **não** recalcula nada: se o NFT está no carrinho, o cache é invalidado e o refetch traz os totais corretos.
5. No checkout, a verdade final é do servidor: se o preço mudou entre cotação e pedido, `POST /orders` responde 409 `PRICE_CHANGED`; o app gera uma nova cotação e exige uma nova confirmação.
6. Depois de uma reconexão, o cliente invalida o catálogo em vez de confiar que não perdeu eventos.

## 7. Desvios em relação ao Figma / enunciado

- **Início × Mercado:** o enunciado concentra catálogo no Início; aqui o Início é um panorama (hero + pulse) e o catálogo completo com busca/filtros/ordenação/paginação vive em `/mercado` (mesmos search params).
- **Criadores / Aprenda:** páginas editoriais leves (fora do escopo estrito do enunciado, mas com comportamento coerente — não fingem sucesso de API).
- **Galeria do detalhe:** a API expõe uma única imagem por NFT; as miniaturas são recortes (zoom) da mesma arte.
- **Avaliações:** a API não tem reviews. A nota é derivada de `likes` e a aba "Avaliações" mostra estado vazio.
- **"Em alta":** não existe sort por likes na API; o front busca página larga (48) e ordena localmente.
- **Avatar e alteração de senha** no perfil ainda não estão na UI (o schema de perfil já tem `avatarUrl`; senha só no cadastro/login).
- **Regressão visual Playwright** (baselines versionadas de início/detalhe/carrinho/pagamento) ainda não está na suíte — os E2E cobrem comportamento, não pixel-diff.
- **Compartilhar** ("Copiar link"/"Redes sociais") mostra toast "em breve".
- **Hero** destaca NFT de maior preço (não conteúdo editorial separado).
- **Filtros no mobile** atrás de botão "Filtros"; barra inferior para navegação principal.
- **Quantidade:** limite fixo de 5 por item.

## 8. Limitações conhecidas

- **Tudo é simulado.** O "servidor" roda no navegador: o estado é por navegador (`localStorage`), não há multiusuário e o "tempo real" só reflete eventos gerados localmente. Senhas dos usuários mockados ficam em texto puro (somente demo).
- **Sem long-polling:** o MSW não intercepta HTTP long-polling, então o Socket.IO usa apenas WebSocket. Com um back-end real atrás de proxies que bloqueiam WebSocket não há fallback.
- **Token em `localStorage`** é suscetível a XSS; em produção o ideal é cookie `HttpOnly` + CSRF.
- **Atualização de quantidade não é atômica:** é "remover + adicionar"; uma falha entre as duas chamadas pode deixar o item fora do carrinho até o refetch.
- **Cotação expira em 2 min** e a progressão do pedido no mock é por `setTimeout` na página; fechar a aba no meio é recuperado no próximo carregamento (`resumePendingOrders`), mas não há processamento em segundo plano.
- **Sem testes unitários**; a cobertura é E2E (Playwright, Chromium). Não há suíte para Firefox/WebKit.
- **Acessibilidade:** há foco, rótulos e `aria-*` nos fluxos principais, mas não foi feita auditoria completa com leitor de tela; o Lighthouse cobre apenas a checagem automática.
- **Internacionalização:** textos fixos em pt-BR e valores em ETH; não há troca de idioma/moeda.
