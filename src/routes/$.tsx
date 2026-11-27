import { createFileRoute } from '@tanstack/react-router'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { NotFoundPage } from '@/shared/ui/layout/NotFoundPage'

export const Route = createFileRoute('/$')({
  component: NotFound,
})

function NotFound() {
  usePageTitle('Página não encontrada')
  return <NotFoundPage />
}
