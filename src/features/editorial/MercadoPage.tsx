import { CatalogBrowse } from '@/features/catalog/CatalogBrowse'
import type { HomeSearch } from '@/features/catalog/search'
import { usePageTitle } from '@/shared/lib/use-page-title'

interface MercadoPageProps {
  search: HomeSearch
  onSearchChange: (patch: Partial<HomeSearch>, options?: { keepPage?: boolean }) => void
}

export function MercadoPage({ search, onSearchChange }: MercadoPageProps) {
  usePageTitle('Mercado')

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <CatalogBrowse search={search} onSearchChange={onSearchChange} />
    </div>
  )
}
