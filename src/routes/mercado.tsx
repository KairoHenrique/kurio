import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { MercadoPage } from '@/features/editorial/MercadoPage'
import { parseHomeSearch, type HomeSearch } from '@/features/catalog/search'

export const Route = createFileRoute('/mercado')({
  validateSearch: (search: Record<string, unknown>): HomeSearch => parseHomeSearch(search),
  component: MercadoRoute,
})

function MercadoRoute() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/mercado' })

  const onSearchChange = (patch: Partial<HomeSearch>, options?: { keepPage?: boolean }) => {
    void navigate({
      search: (prev) => ({
        ...prev,
        ...patch,
        page: options?.keepPage ? patch.page : undefined,
      }),
      resetScroll: false,
    })
  }

  return <MercadoPage search={search} onSearchChange={onSearchChange} />
}
