import { useMemo } from 'react'
import { useNfts } from '../api'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Hero } from './Hero'
import { MarketPulse } from './MarketPulse'
import { MintDiary } from './Sections'

export function HomePage() {
  usePageTitle('Início')
  const spotlight = useNfts({ sort: 'price_desc', pageSize: 12 }, { keepPrevious: false })
  const heroNft = useMemo(() => {
    return (spotlight.data?.items ?? []).find((n) => n.status === 'available')
  }, [spotlight.data])

  return (
    <>
      <Hero featured={heroNft} loading={spotlight.isPending} />
      <div className="mx-auto grid max-w-7xl gap-14 px-4 py-12 sm:px-6">
        <MarketPulse />
        <MintDiary />
      </div>
    </>
  )
}
