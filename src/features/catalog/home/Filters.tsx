import { useState } from 'react'
import type { NftListResponse } from '@/domain/schemas'
import { formatEth } from '@/domain/money'
import { useSession } from '@/features/auth/api'
import { useAuthDialog } from '@/features/auth/use-auth-dialog'
import { Checkbox } from '@/shared/ui/checkbox'
import { Label } from '@/shared/ui/label'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio-group'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'
import { Slider } from '@/shared/ui/slider'
import { NETWORK_LABEL } from '../NftCard'
import type { HomeSearch } from '../search'

const ALL_NETWORKS = '__all__'
const PRICE_STEP = 0.05

interface FiltersProps {
  search: HomeSearch
  facets?: NftListResponse['facets']
  priceCeiling: number | null
  onChange: (patch: Partial<HomeSearch>) => void
}

function toEthParam(value: number): string {
  return String(Number(value.toFixed(2)))
}

function PriceRange({
  ceiling,
  min,
  max,
  onCommit,
}: {
  ceiling: number
  min: number
  max: number
  onCommit: (min: number, max: number) => void
}) {
  const [draft, setDraft] = useState<[number, number]>([min, max])

  return (
    <div className="grid gap-3">
      <Slider
        min={0}
        max={ceiling}
        step={PRICE_STEP}
        value={draft}
        minStepsBetweenThumbs={1}
        onValueChange={(v) => setDraft([v[0] ?? 0, v[1] ?? ceiling])}
        onValueCommit={(v) => onCommit(v[0] ?? 0, v[1] ?? ceiling)}
        aria-label="Faixa de preço"
      />
      <div className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
        <span>{formatEth(draft[0], { symbol: false })} ETH</span>
        <span>{formatEth(draft[1], { symbol: false })} ETH</span>
      </div>
    </div>
  )
}

export function Filters({ search, facets, priceCeiling, onChange }: FiltersProps) {
  const { data: session } = useSession()
  const { open } = useAuthDialog()
  const min = search.minPrice ? Number(search.minPrice) : 0
  const max = search.maxPrice ? Number(search.maxPrice) : (priceCeiling ?? 0)

  return (
    <div className="grid gap-6 rounded-lg border border-border bg-surface p-5">
      <section aria-labelledby="f-favorites" className="grid gap-3">
        <h2 id="f-favorites" className="text-xs font-bold uppercase tracking-widest text-accent">
          Favoritos
        </h2>
        <div className="flex items-center gap-2.5">
          <Checkbox
            id="favorites-only"
            checked={search.favoritesOnly === true}
            onCheckedChange={(checked) => {
              if (checked !== true) {
                onChange({ favoritesOnly: undefined })
                return
              }
              if (!session) {
                open('login')
                return
              }
              onChange({ favoritesOnly: true })
            }}
          />
          <Label htmlFor="favorites-only" className="cursor-pointer text-xs normal-case tracking-normal text-foreground">
            Só favoritos
            <span className="mt-0.5 block text-[10px] text-muted-foreground">
              {session ? 'Mostra os NFTs que você curtiu' : 'Entre na conta para usar este filtro'}
            </span>
          </Label>
        </div>
      </section>

      <Separator />

      <section aria-labelledby="f-collections" className="grid gap-3">
        <h2 id="f-collections" className="text-xs font-bold uppercase tracking-widest text-accent">
          Coleções
        </h2>
        {!facets ? (
          <div className="grid gap-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-5" />
            ))}
          </div>
        ) : (
          <ul className="grid gap-2.5">
            {facets.collections.map((collection) => {
              const id = `collection-${collection.id}`
              return (
                <li key={collection.id} className="flex items-center gap-2.5">
                  <Checkbox
                    id={id}
                    checked={search.collection === collection.id}
                    onCheckedChange={(checked) => onChange({ collection: checked === true ? collection.id : undefined })}
                  />
                  <Label htmlFor={id} className="cursor-pointer text-xs normal-case tracking-normal text-foreground">
                    {collection.name}
                  </Label>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <Separator />

      <section aria-labelledby="f-price" className="grid gap-3">
        <h2 id="f-price" className="text-xs font-bold uppercase tracking-widest text-accent">
          Faixa de preço
        </h2>
        {priceCeiling === null ? (
          <Skeleton className="h-10" />
        ) : (
          <PriceRange
            key={`${min}-${max}-${priceCeiling}`}
            ceiling={priceCeiling}
            min={Math.min(min, priceCeiling)}
            max={Math.min(max, priceCeiling)}
            onCommit={(lo, hi) =>
              onChange({
                minPrice: lo > 0 ? toEthParam(lo) : undefined,
                maxPrice: hi < priceCeiling ? toEthParam(hi) : undefined,
              })
            }
          />
        )}
      </section>

      <Separator />

      <section aria-labelledby="f-status" className="grid gap-3">
        <h2 id="f-status" className="text-xs font-bold uppercase tracking-widest text-accent">
          Disponibilidade
        </h2>
        <div className="flex items-center gap-2.5">
          <Checkbox
            id="available-only"
            checked={search.availableOnly === true}
            onCheckedChange={(checked) => onChange({ availableOnly: checked === true ? true : undefined })}
          />
          <Label htmlFor="available-only" className="cursor-pointer text-xs normal-case tracking-normal text-foreground">
            Só disponíveis
            <span className="mt-0.5 block text-[10px] text-muted-foreground">Esconde reservados e vendidos</span>
          </Label>
        </div>
      </section>

      <Separator />

      <section aria-labelledby="f-network" className="grid gap-3">
        <h2 id="f-network" className="text-xs font-bold uppercase tracking-widest text-accent">
          Rede
        </h2>
        {!facets ? (
          <div className="grid gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-5" />
            ))}
          </div>
        ) : (
          <RadioGroup
            value={search.network ?? ALL_NETWORKS}
            onValueChange={(value) =>
              onChange({ network: value === ALL_NETWORKS ? undefined : (value as HomeSearch['network']) })
            }
            aria-labelledby="f-network"
          >
            <div className="flex items-center gap-2.5">
              <RadioGroupItem value={ALL_NETWORKS} id="network-all" />
              <Label htmlFor="network-all" className="cursor-pointer text-xs normal-case tracking-normal text-foreground">
                Todas as redes
              </Label>
            </div>
            {facets.networks.map((network) => (
              <div key={network} className="flex items-center gap-2.5">
                <RadioGroupItem value={network} id={`network-${network}`} />
                <Label
                  htmlFor={`network-${network}`}
                  className="cursor-pointer text-xs normal-case tracking-normal text-foreground"
                >
                  {NETWORK_LABEL[network]}
                </Label>
              </div>
            ))}
          </RadioGroup>
        )}
      </section>
    </div>
  )
}
