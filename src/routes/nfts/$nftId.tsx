import { createFileRoute } from '@tanstack/react-router'
import { nftQueryOptions } from '@/features/catalog/api'
import { NftDetailPage } from '@/features/catalog/detail/NftDetailPage'

export const Route = createFileRoute('/nfts/$nftId')({
  // prefetch during nav; page owns loading/error UI
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(nftQueryOptions(params.nftId))
  },
  component: NftDetailRoute,
})

function NftDetailRoute() {
  const { nftId } = Route.useParams()
  return <NftDetailPage nftId={nftId} />
}
