import { useState, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { Minus, Plus, Tag, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { formatEth } from '@/domain/money'
import type { Cart, CartItem } from '@/domain/schemas'
import { NETWORK_LABEL } from '@/features/catalog/NftCard'
import { errorMessage } from '@/shared/lib/errors'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EthPrice } from '@/shared/ui/eth-price'
import { Input } from '@/shared/ui/input'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState, ErrorState } from '@/shared/ui/state'
import { useApplyCoupon, useCart, useRemoveCartItem, useRemoveCoupon, useUpdateCartItem } from './api'

const MAX_QUANTITY = 5

export function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? 'flex items-center justify-between text-base font-extrabold' : 'flex items-center justify-between text-xs'}>
      <dt className={strong ? '' : 'text-muted-foreground'}>{label}</dt>
      <dd className={strong ? 'text-accent' : 'font-semibold'}>{value}</dd>
    </div>
  )
}

function CartLine({ item, busy, onBusy }: { item: CartItem; busy: boolean; onBusy: (b: boolean) => void }) {
  const remove = useRemoveCartItem()
  const update = useUpdateCartItem()

  const changeQuantity = (quantity: number) => {
    onBusy(true)
    update.mutate(
      { itemId: item.id, nftId: item.nftId, quantity },
      {
        onError: (error) => toast.error(errorMessage(error)),
        onSettled: () => onBusy(false),
      },
    )
  }

  const removeItem = () => {
    onBusy(true)
    remove.mutate(item.id, {
      onSuccess: () => toast.success(`${item.nft.name} removido do carrinho.`),
      onError: (error) => toast.error(errorMessage(error)),
      onSettled: () => onBusy(false),
    })
  }

  return (
    <li className="grid grid-cols-[88px_1fr] gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-[104px_1fr_auto]">
      <Link to="/nfts/$nftId" params={{ nftId: item.nftId }} className="block overflow-hidden rounded-md bg-surface-2">
        <img src={item.nft.image} alt={item.nft.name} className="aspect-square size-full object-cover" />
      </Link>

      <div className="grid min-w-0 content-start gap-1.5">
        <p className="truncate text-[10px] uppercase tracking-widest text-muted-foreground">
          {item.nft.collection.name} · {NETWORK_LABEL[item.nft.network]}
        </p>
        <Link to="/nfts/$nftId" params={{ nftId: item.nftId }} className="truncate text-sm font-bold hover:text-accent">
          {item.nft.name}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <EthPrice value={item.unitPrice} className="text-sm font-semibold text-accent" />
          {item.priceChanged && (
            <Badge variant="warning" title={`Preço ao adicionar: ${formatEth(item.priceAtAdd)}`}>
              Preço mudou · era {formatEth(item.priceAtAdd)}
            </Badge>
          )}
          {!item.available && <Badge variant="destructive">Indisponível</Badge>}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-md border border-border-strong" role="group" aria-label={`Quantidade de ${item.nft.name}`}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Diminuir"
              disabled={busy || item.quantity <= 1}
              onClick={() => changeQuantity(item.quantity - 1)}
            >
              <Minus />
            </Button>
            <span className="min-w-8 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Aumentar"
              disabled={busy || item.quantity >= MAX_QUANTITY}
              onClick={() => changeQuantity(item.quantity + 1)}
            >
              <Plus />
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={removeItem} disabled={busy} className="text-muted-foreground hover:text-destructive">
            <Trash2 /> Remover
          </Button>
        </div>
      </div>

      <div className="col-span-2 flex items-center justify-between border-t border-border pt-3 sm:col-span-1 sm:block sm:border-0 sm:pt-0 sm:text-right">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Subtotal</p>
        <EthPrice value={item.lineTotal} className="text-base font-extrabold" />
      </div>
    </li>
  )
}

function CouponBox({ cart }: { cart: Cart }) {
  const apply = useApplyCoupon()
  const remove = useRemoveCoupon()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!code.trim()) {
      setError('Digite um código de cupom.')
      return
    }
    setError(null)
    apply.mutate(code.trim(), {
      onSuccess: () => {
        toast.success('Cupom aplicado!')
        setCode('')
      },
      onError: (e) => setError(errorMessage(e)),
    })
  }

  if (cart.coupon) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-accent/40 bg-accent-soft px-3 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <Tag className="size-4 text-accent" />
          <span>
            <span className="font-bold text-accent">{cart.coupon.code}</span> · {cart.coupon.percentOff}% off
            {!cart.coupon.valid && <span className="ml-2 text-destructive">(expirado)</span>}
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Remover cupom"
          disabled={remove.isPending}
          onClick={() => remove.mutate(undefined, { onError: (e) => toast.error(errorMessage(e)) })}
        >
          <X />
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="grid gap-2" noValidate>
      <label htmlFor="coupon" className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
        Cupom de desconto
      </label>
      <div className="flex gap-2">
        <Input
          id="coupon"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Ex.: VALID10"
          aria-invalid={!!error}
          aria-describedby={error ? 'coupon-error' : undefined}
          className="uppercase"
        />
        <Button type="submit" variant="outline" disabled={apply.isPending}>
          Aplicar
        </Button>
      </div>
      {error && (
        <p id="coupon-error" role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}

export function CartPage() {
  usePageTitle('Carrinho')
  const { data: cart, isPending, isError, error, refetch } = useCart()
  const [busy, setBusy] = useState(false)

  const unavailable = cart?.items.some((i) => !i.available) ?? false

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-[10px] uppercase tracking-widest text-accent">Carrinho</p>
        <h1 className="text-3xl font-extrabold uppercase tracking-tight">Seus NFTs</h1>
      </div>

      {isPending ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="grid gap-4">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-36" />
            ))}
          </div>
          <Skeleton className="h-72" />
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : cart.items.length === 0 ? (
        <EmptyState
          title="Seu carrinho está vazio"
          description="Explore o catálogo e adicione NFTs para começar."
          action={
            <Button asChild>
              <Link to="/mercado">Explorar NFTs</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <ul className="grid gap-4" aria-label="Itens do carrinho">
            {cart.items.map((item) => (
              <CartLine key={item.id} item={item} busy={busy} onBusy={setBusy} />
            ))}
          </ul>

          <aside className="grid gap-5 rounded-lg border border-border bg-surface p-6 lg:sticky lg:top-24" aria-label="Resumo do pedido">
            <h2 className="text-sm font-bold uppercase tracking-widest">Resumo</h2>
            <CouponBox cart={cart} />
            <Separator />
            <dl className="grid gap-2.5">
              <SummaryRow label="Subtotal" value={formatEth(cart.subtotal)} />
              {cart.discount !== '0' && <SummaryRow label="Desconto" value={`− ${formatEth(cart.discount)}`} />}
              <Separator className="my-1" />
              <SummaryRow strong label="Total" value={formatEth(cart.total)} />
            </dl>
            <p className="text-[11px] text-muted-foreground">Taxas de rede e serviço são calculadas no checkout.</p>
            {unavailable && (
              <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                Remova os itens indisponíveis para continuar.
              </p>
            )}
            <Button asChild size="lg" className="w-full" aria-disabled={unavailable}>
              <Link to="/checkout" disabled={unavailable}>
                Finalizar compra
              </Link>
            </Button>
          </aside>
        </div>
      )}
    </div>
  )
}
