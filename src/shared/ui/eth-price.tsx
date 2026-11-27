import { useEffect, useRef, useState } from 'react'
import { formatEth } from '@/domain/money'
import { cn } from '@/shared/lib/cn'

interface EthPriceProps {
  value: string
  className?: string
  bare?: boolean
}

// flashes on live price changes (skips first render)
export function EthPrice({ value, className, bare }: EthPriceProps) {
  const previous = useRef(value)
  const [flashes, setFlashes] = useState(0)

  useEffect(() => {
    if (previous.current !== value) {
      previous.current = value
      setFlashes((n) => n + 1)
    }
  }, [value])

  return (
    <span key={flashes} className={cn('tabular-nums', flashes > 0 && 'price-flash', className)}>
      {formatEth(value, { symbol: !bare })}
    </span>
  )
}
