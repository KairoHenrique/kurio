import { useEffect } from 'react'

const BASE = 'Kurio — Marketplace de NFTs'

export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} — Kurio` : BASE
  }, [title])
}
