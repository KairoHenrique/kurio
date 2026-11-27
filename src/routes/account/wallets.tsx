import { createFileRoute } from '@tanstack/react-router'
import { WalletsPage } from '@/features/account/WalletsPage'

export const Route = createFileRoute('/account/wallets')({
  component: WalletsPage,
})
