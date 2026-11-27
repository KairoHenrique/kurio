import { Link } from '@tanstack/react-router'
import { AlertTriangle, Check, CircleDashed, Loader2 } from 'lucide-react'
import { formatEth } from '@/domain/money'
import type { Order, OrderStatus } from '@/domain/schemas'
import { SummaryRow } from '@/features/cart/CartPage'
import { isApiError } from '@/shared/api/http'
import { cn } from '@/shared/lib/cn'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState, ErrorState } from '@/shared/ui/state'
import { useOrder } from './api'

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pendente',
  processing: 'Processando',
  completed: 'Concluído',
  failed: 'Falhou',
  cancelled: 'Cancelado',
}

const STATUS_VARIANT = {
  pending: 'warning',
  processing: 'default',
  completed: 'success',
  failed: 'destructive',
  cancelled: 'outline',
} as const

const STEPS: Array<{ status: OrderStatus; label: string; hint: string }> = [
  { status: 'pending', label: 'Pedido recebido', hint: 'Pagamento autorizado na carteira.' },
  { status: 'processing', label: 'Confirmando na rede', hint: 'Aguardando confirmação do bloco.' },
  { status: 'completed', label: 'NFTs transferidos', hint: 'Os NFTs agora pertencem à sua carteira.' },
]

function Timeline({ order }: { order: Order }) {
  const failed = order.status === 'failed' || order.status === 'cancelled'
  const reached = STEPS.findIndex((s) => s.status === order.status)

  return (
    <ol className="grid gap-4" aria-label="Progresso do pedido">
      {STEPS.map((step, index) => {
        const done = !failed && (index < reached || order.status === 'completed')
        const current = !failed && index === reached && order.status !== 'completed'
        return (
          <li key={step.status} className="flex gap-3">
            <span
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full border',
                done && 'border-success bg-success/15 text-success',
                current && 'border-accent bg-accent-soft text-accent',
                !done && !current && 'border-border-strong text-muted-foreground',
              )}
              aria-hidden="true"
            >
              {done ? <Check className="size-4" /> : current ? <Loader2 className="size-4 animate-spin" /> : <CircleDashed className="size-4" />}
            </span>
            <div>
              <p className={cn('text-sm font-bold', !done && !current && 'text-muted-foreground')}>{step.label}</p>
              <p className="text-xs text-muted-foreground">{step.hint}</p>
            </div>
          </li>
        )
      })}
      {failed && (
        <li className="flex gap-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full border border-destructive bg-destructive/15 text-destructive" aria-hidden="true">
            <AlertTriangle className="size-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-destructive">{STATUS_LABEL[order.status]}</p>
            <p className="text-xs text-muted-foreground">{order.failureReason ?? 'O pedido não pôde ser concluído.'}</p>
          </div>
        </li>
      )}
    </ol>
  )
}

export function OrderPage({ orderId }: { orderId: string }) {
  usePageTitle('Pedido')
  const { data: order, isPending, isError, error, refetch } = useOrder(orderId)

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {isPending ? (
        <div className="grid gap-4">
          <Skeleton className="h-12 w-1/2" />
          <Skeleton className="h-64" />
        </div>
      ) : isError && isApiError(error) && error.status === 404 ? (
        <EmptyState
          title="Pedido não encontrado"
          description="Não encontramos este pedido na sua conta."
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/">Voltar ao início</Link>
            </Button>
          }
        />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-accent">Confirmação do pedido</p>
              <h1 className="text-3xl font-extrabold uppercase tracking-tight">
                {order.status === 'completed' ? 'Compra concluída' : order.status === 'failed' ? 'Pedido com falha' : 'Pedido em andamento'}
              </h1>
              <p className="mt-1 break-all text-xs text-muted-foreground">#{order.id}</p>
            </div>
            <Badge variant={STATUS_VARIANT[order.status]} aria-live="polite">
              {STATUS_LABEL[order.status]}
            </Badge>
          </div>

          <div className="grid items-start gap-6 md:grid-cols-[1fr_360px]">
            <div className="grid gap-6">
              <section className="grid gap-4 rounded-lg border border-border bg-surface p-6" aria-labelledby="order-progress">
                <h2 id="order-progress" className="text-sm font-bold uppercase tracking-widest">
                  Progresso
                </h2>
                <Timeline order={order} />
                {order.txHash && (
                  <div className="rounded-md border border-border bg-surface-2 p-3">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Hash da transação</p>
                    <p className="break-all text-xs font-semibold text-accent">{order.txHash}</p>
                  </div>
                )}
              </section>

              <section className="grid gap-3 rounded-lg border border-border bg-surface p-6" aria-labelledby="order-items">
                <h2 id="order-items" className="text-sm font-bold uppercase tracking-widest">
                  Itens
                </h2>
                <ul className="grid gap-3">
                  {order.items.map((item) => (
                    <li key={item.nftId} className="flex items-center gap-3">
                      <img src={item.image} alt="" className="size-14 rounded-md bg-surface-2 object-cover" />
                      <div className="min-w-0 flex-1">
                        <Link to="/nfts/$nftId" params={{ nftId: item.nftId }} className="block truncate text-sm font-bold hover:text-accent">
                          {item.name}
                        </Link>
                        <p className="text-[11px] text-muted-foreground">
                          {item.quantity} × {formatEth(item.unitPrice)}
                        </p>
                      </div>
                      <span className="text-sm font-bold tabular-nums">{formatEth(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <aside className="grid gap-4 rounded-lg border border-border bg-surface p-6" aria-label="Resumo do pedido">
              <h2 className="text-sm font-bold uppercase tracking-widest">Resumo</h2>
              <dl className="grid gap-2.5">
                <SummaryRow label="Subtotal" value={formatEth(order.subtotal)} />
                {order.discount !== '0' && (
                  <SummaryRow label={`Desconto${order.couponCode ? ` (${order.couponCode})` : ''}`} value={`− ${formatEth(order.discount)}`} />
                )}
                <SummaryRow label="Taxa de serviço" value={formatEth(order.serviceFee, { maxFractionDigits: 6 })} />
                <SummaryRow label="Taxa de rede (gás)" value={formatEth(order.networkFee, { maxFractionDigits: 6 })} />
                <Separator className="my-1" />
                <SummaryRow strong label="Total" value={formatEth(order.total, { maxFractionDigits: 6 })} />
              </dl>
              <Button asChild size="lg" className="w-full">
                <Link to="/">Continuar explorando</Link>
              </Button>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
