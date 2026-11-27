import { useState, type FormEvent } from 'react'
import { Loader2, Plus, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { formatEth } from '@/domain/money'
import { NetworkSchema, type Network } from '@/domain/schemas'
import { NETWORK_LABEL } from '@/features/catalog/NftCard'
import { errorMessage, fieldErrorsOf } from '@/shared/lib/errors'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState, ErrorState } from '@/shared/ui/state'
import { useAddWallet, useRemoveWallet, useSetDefaultWallet, useWallets } from './api'

const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/

function AddWalletForm({ onDone }: { onDone: () => void }) {
  const add = useAddWallet()
  const [label, setLabel] = useState('')
  const [address, setAddress] = useState('')
  const [network, setNetwork] = useState<Network>('ethereum')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!label.trim()) next.label = 'Dê um nome à carteira.'
    else if (label.trim().length > 30) next.label = 'Máximo de 30 caracteres.'
    if (!ADDRESS_RE.test(address.trim())) next.address = 'Endereço inválido (0x + 40 caracteres hexadecimais).'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    add.mutate(
      { label: label.trim(), address: address.trim(), network },
      {
        onSuccess: () => {
          toast.success('Carteira conectada.')
          onDone()
        },
        onError: (error) => {
          const server = fieldErrorsOf(error)
          if (server.address) server.address = errorMessage(error)
          setErrors(server)
          if (Object.keys(server).length === 0) toast.error(errorMessage(error))
        },
      },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4" aria-label="Conectar carteira">
      <Field id="w-label" label="Nome" error={errors.label}>
        <Input id="w-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Minha carteira" aria-invalid={!!errors.label} />
      </Field>
      <Field id="w-address" label="Endereço" error={errors.address}>
        <Input id="w-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x…" aria-invalid={!!errors.address} spellCheck={false} />
      </Field>
      <Field id="w-network" label="Rede">
        <Select value={network} onValueChange={(v) => setNetwork(NetworkSchema.parse(v))}>
          <SelectTrigger id="w-network">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {NetworkSchema.options.map((n) => (
              <SelectItem key={n} value={n}>
                {NETWORK_LABEL[n]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Button type="submit" disabled={add.isPending}>
        {add.isPending && <Loader2 className="animate-spin" />}
        Conectar carteira
      </Button>
    </form>
  )
}

export function WalletsPage() {
  usePageTitle('Carteiras')
  const { data, isPending, isError, error, refetch } = useWallets()
  const setDefault = useSetDefaultWallet()
  const remove = useRemoveWallet()
  const [open, setOpen] = useState(false)
  const wallets = data?.items ?? []

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-accent">Conta</p>
          <h1 className="text-2xl font-extrabold uppercase tracking-tight">Carteiras</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus /> Conectar carteira
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Conectar carteira</DialogTitle>
              <DialogDescription>Informe o endereço público da carteira que você quer usar nas compras.</DialogDescription>
            </DialogHeader>
            <AddWalletForm onDone={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {isPending ? (
        <div className="grid gap-3">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : wallets.length === 0 ? (
        <EmptyState title="Nenhuma carteira conectada" description="Conecte uma carteira para poder finalizar compras." />
      ) : (
        <ul className="grid gap-3">
          {wallets.map((wallet) => (
            <li key={wallet.id} className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold">{wallet.label}</p>
                  {wallet.isDefault && <Badge variant="solid">Padrão</Badge>}
                  <Badge variant="outline">{NETWORK_LABEL[wallet.network]}</Badge>
                </div>
                <p className="mt-1 break-all text-xs text-muted-foreground">{wallet.address}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Saldo</p>
                <p className="text-sm font-extrabold tabular-nums text-accent">{formatEth(wallet.balance)}</p>
              </div>
              <div className="flex gap-2">
                {!wallet.isDefault && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={setDefault.isPending}
                    onClick={() =>
                      setDefault.mutate(wallet.id, {
                        onSuccess: () => toast.success(`${wallet.label} agora é a carteira padrão.`),
                        onError: (e) => toast.error(errorMessage(e)),
                      })
                    }
                  >
                    <Star /> Tornar padrão
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Desconectar ${wallet.label}`}
                  disabled={remove.isPending}
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() =>
                    remove.mutate(wallet.id, {
                      onSuccess: () => toast.success('Carteira desconectada.'),
                      onError: (e) => toast.error(errorMessage(e)),
                    })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
