import { createFileRoute } from '@tanstack/react-router'
import { AprendaPage } from '@/features/editorial/AprendaPage'

export const Route = createFileRoute('/aprenda')({
  component: AprendaPage,
})