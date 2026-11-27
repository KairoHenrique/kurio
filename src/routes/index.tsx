import { createFileRoute } from '@tanstack/react-router'
import { HomePage } from '@/features/catalog/home/HomePage'

export const Route = createFileRoute('/')({
  component: HomePage,
})
