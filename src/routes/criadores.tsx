import { createFileRoute } from '@tanstack/react-router'
import { CriadoresPage } from '@/features/editorial/CriadoresPage'

export const Route = createFileRoute('/criadores')({
  component: CriadoresPage,
})
