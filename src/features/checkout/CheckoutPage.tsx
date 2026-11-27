import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2, RefreshCw, Timer, Wallet as WalletIcon } from 'lucide-react'
import { toast } from 'sonner'
import { formatEth, gtEth } from '@/domain/money'
import type { Quote } from '@/domain/schemas'
import { useWallets } from '@/features/account/api'
import { cartKeys, useCart } from '@/features/cart/api'
import { SummaryRow } from '@/features/cart/CartPage'
import { NETWORK_LABEL } from '@/features/catalog/NftCard'
import { isApiError } from '@/shared/api/http'
import { errorMessage } from '@/shared/lib/errors'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio-group'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState, ErrorState } from '@/shared/ui/state'
import { newIdempotencyKey, useCreateOrder, useCreateQuote } from './api'

function useCountdown(expiresAt: string | undefined): number | null {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!expiresAt) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [expiresAt])
  if (!expiresAt) return null
  return Math.max(0, Date.parse(expiresAt) - now)
}

function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function CheckoutPage() {
  usePageTitle('Checkout')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const cartQuery = useCart()
  const walletsQuery = useWallets()
  const createQuote = useCreateQuote()
  const createOrder = useCreateOrder()

  const [quote, setQuote] = useState<Quote | null>(null)
  const [quoteError, setQuoteError] = useState<unknown>(null)
  const [walletId, setWalletId] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const requested = useRef(false)
  const idempotency = useRef<{ scope: string; key: string } | null>(null)

  const cart = cartQuery.data
  const wallets = walletsQuery.data?.items ?? []
  const selectedWalletId = walletId ?? wallets.find((w) => w.isDefault)?.id ?? wallets[0]?.id ?? null
  const selectedWallet = wallets.find((w) => w.id === selectedWalletId)
  const remaining = useCountdown(quote?.expiresAt)
  const expired = remaining !== null && remaining <= 0

  const { mutate: requestQuoteMutation } = createQuote
  const requestQuote = useCallback(() => {
    setQuoteError(null)
    setSubmitError(null)
    requestQuoteMutation(undefined, {
      onSuccess: (next) => setQuote(next),
      onError: (error) => {
        setQuote(null)
        setQuoteError(error)
      },
    })
  }, [requestQuoteMutation])

  // first quote once the cart has items
  const hasItems = !!cart && cart.items.length > 0
  useEffect(() => {
    if (hasItems && !requested.current) {
      requested.current = true
      requestQuote()
    }
  }, [hasItems, requestQuote])

  const insufficient = !!quote && !!selectedWallet && gtEth(quote.total, selectedWallet.balance)

  const confirm = () => {
    if (!quote || !selectedWalletId) return
    // same quote+wallet → same key (no double buy on retry)
    const scope = `${quote.id}:${selectedWalletId}`
    if (idempotency.current?.scope !== scope) idempotency.current = { scope, key: newIdempotencyKey() }
    setSubmitError(null)

    createOrder.mutate(
      { quoteId: quote.id, walletId: selectedWalletId, idempotencyKey: idempotency.current.key },
      {
        onSuccess: (order) => {
          toast.success('Pedido criado! Acompanhe a confirmação.')
          void navigate({ to: '/orders/$orderId', params: { orderId: order.id } })
        },
        onError: (error) => {
          const code = isApiError(error) ? error.code : ''
          if (code === 'PRICE_CHANGED' || code === 'QUOTE_EXPIRED') {
            toast.warning(errorMessage(error))
            void queryClient.invalidateQueries({ queryKey: cartKeys.all })
            requestQuote()
            return
          }
          if (code === 'NFT_UNAVAILABLE') {
            toast.error(errorMessage(error))
            void queryClient.invalidateQueries({ queryKey: cartKeys.all })
            void navigate({ to: '/cart' })
            return
          }
          setSubmitError(errorMessage(error))
        },
      },
    )
  }

  /* ------------------------------ render states ----------------------------- */

  if (cartQuery.isPending || walletsQuery.isPending) {
    return (
      <Shell>
        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <Skeleton className="h-80" />
          <Skeleton className="h-96" />
        </div>
      </Shell>
    )
  }
  if (cartQuery.isError) {
    return (
      <Shell>
        <ErrorState error={cartQuery.error} onRetry={() => void cartQuery.refetch()} />
      </Shell>
    )
  }
  if (!cart || cart.items.length === 0) {
    return (
      <Shell>
        <EmptyState
          title="Nada para pagar"
          description="Seu carrinho está vazio."
          action={
            <Button asChild>
              <Link to="/mercado">Explorar NFTs</Link>
            </Button>
          }
        />
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_400px]">
        <div className="grid gap-6">
          <section className="grid gap-4 rounded-lg border border-border bg-surface p-6" aria-labelledby="pay-wallet">
            <h2 id="pay-wallet" className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest">
              <WalletIcon className="size-4 text-accent" /> Carteira de pagamento
            </h2>

            {walletsQuery.isError ? (
              <ErrorState error={walletsQuery.error} onRetry={() => void walletsQuery.refetch()} className="py-6" />
            ) : wallets.length === 0 ? (
              <EmptyState
                title="Nenhuma carteira conectada"
                description="Conecte uma carteira para pagar este pedido."
                className="py-8"
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link to="/account/wallets">Conectar carteira</Link>
                  </Button>
                }
              />
            ) : (
              <RadioGroup value={selectedWalletId ?? ''} onValueChange={setWalletId} aria-label="Carteira">
                {wallets.map((wallet) => (
                  <Label
                    key={wallet.id}
                    htmlFor={`wallet-${wallet.id}`}
                    className="flex cursor-pointer items-center gap-3 rounded-md border border-border bg-surface-2 p-3 normal-case tracking-normal text-foreground transition-colors has-[[data-state=checked]]:border-accent has-[[data-state=checked]]:bg-accent-soft"
                  >
                    <RadioGroupItem value={wallet.id} id={`wallet-${wallet.id}`} />
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="truncate text-sm font-bold">
                        {wallet.label} {wallet.isDefault && <span className="text-[10px] text-accent">· PADRÃO</span>}
                      </span>
                      <span className="truncate text-[11px] text-muted-foreground">
                        {NETWORK_LABEL[wallet.network]} · {wallet.address.slice(0, 8)}…{wallet.address.slice(-6)}
                      </span>
                    </span>
                    <span className="text-right text-xs">
                      <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">Saldo</span>
                      <span className="font-bold tabular-nums">{formatEth(wallet.balance)}</span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
            )}
          </section>

          <section className="grid gap-4 rounded-lg border border-border bg-surface p-6" aria-labelledby="pay-items">
            <h2 id="pay-items" className="text-sm font-bold uppercase tracking-widest">
              Itens
            </h2>
            <ul className="grid gap-3">
              {(quote?.items ?? []).map((item) => (
                <li key={item.nftId} className="flex items-center gap-3">
                  <img src={item.image} alt="" className="size-14 rounded-md bg-surface-2 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.quantity} × {formatEth(item.unitPrice)}
                    </p>
                  </div>
                  <span className="text-sm font-bold tabular-nums">{formatEth(item.lineTotal)}</span>
                </li>
              ))}
              {!quote &&
                cart.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3">
                    <img src={item.nft.image} alt="" className="size-14 rounded-md bg-surface-2 object-cover" />
                    <p className="min-w-0 flex-1 truncate text-sm font-bold">{item.nft.name}</p>
                    <span className="text-sm font-bold tabular-nums">{formatEth(item.lineTotal)}</span>
                  </li>
                ))}
            </ul>
          </section>
        </div>

        <aside className="grid gap-5 rounded-lg border border-border bg-surface p-6 lg:sticky lg:top-24" aria-label="Resumo do pagamento">
          <h2 className="text-sm font-bold uppercase tracking-widest">Resumo</h2>

          {createQuote.isPending && !quote ? (
            <div className="grid gap-3" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-5" />
              ))}
            </div>
          ) : quoteError ? (
            <div className="grid gap-3">
              <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {errorMessage(quoteError)}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={requestQuote}>
                  <RefreshCw /> Tentar novamente
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/cart">Voltar ao carrinho</Link>
                </Button>
              </div>
            </div>
          ) : quote ? (
            <>
              <dl className="grid gap-2.5">
                <SummaryRow label="Subtotal" value={formatEth(quote.subtotal)} />
                {quote.discount !== '0' && (
                  <SummaryRow label={`Desconto${quote.couponCode ? ` (${quote.couponCode})` : ''}`} value={`− ${formatEth(quote.discount)}`} />
                )}
                <SummaryRow label="Taxa de serviço" value={formatEth(quote.serviceFee, { maxFractionDigits: 6 })} />
                <SummaryRow label="Taxa de rede (gás)" value={formatEth(quote.networkFee, { maxFractionDigits: 6 })} />
                <Separator className="my-1" />
                <SummaryRow strong label="Total" value={formatEth(quote.total, { maxFractionDigits: 6 })} />
              </dl>

              <div
                className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs ${expired ? 'border-destructive/40 text-destructive' : 'border-border text-muted-foreground'}`}
              >
                <span className="flex items-center gap-1.5">
                  <Timer className="size-4" />
                  {expired ? 'Cotação expirada' : 'Cotação válida por'}
                </span>
                {!expired && remaining !== null && (
                  <span className="font-bold tabular-nums text-foreground">{formatRemaining(remaining)}</span>
                )}
                {expired && (
                  <Button variant="outline" size="sm" onClick={requestQuote} disabled={createQuote.isPending}>
                    <RefreshCw /> Atualizar
                  </Button>
                )}
              </div>

              {insufficient && selectedWallet && (
                <p role="alert" className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
                  Saldo insuficiente em {selectedWallet.label} ({formatEth(selectedWallet.balance)}). Escolha outra carteira.
                </p>
              )}
              {submitError && (
                <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {submitError}
                </p>
              )}

              <Button
                size="lg"
                className="w-full"
                onClick={confirm}
                disabled={createOrder.isPending || expired || !selectedWalletId || insufficient}
              >
                {createOrder.isPending && <Loader2 className="animate-spin" />}
                Confirmar pagamento
              </Button>
              <p className="text-center text-[11px] text-muted-foreground">
                Ao confirmar, o valor é debitado da carteira selecionada.
              </p>
            </>
          ) : null}
        </aside>
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-[10px] uppercase tracking-widest text-accent">Checkout</p>
        <h1 className="text-3xl font-extrabold uppercase tracking-tight">Finalizar compra</h1>
      </div>
      {children}
    </div>
  )
}
