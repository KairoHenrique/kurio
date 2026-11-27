import Decimal from 'decimal.js'

// ETH as decimal strings — never JS numbers (float math is cursed)

export type EthString = string

export const ETH_DECIMALS = 18
export const ETH_SYMBOL = 'ETH'
export const ZERO_ETH: EthString = '0'

// own clone so we don't mutate Decimal's global defaults
const D = Decimal.clone({
  precision: 60,
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: -30,
  toExpPos: 60,
})

type EthInput = string | number | Decimal

const ETH_REGEX = /^\d+(\.\d{1,18})?$/

export function isEthString(value: unknown): value is EthString {
  return typeof value === 'string' && ETH_REGEX.test(value)
}

export function toDecimal(value: EthInput): Decimal {
  const d = new D(value)
  if (!d.isFinite()) throw new RangeError(`Invalid ETH amount: ${String(value)}`)
  return d
}

export function normalizeEth(value: EthInput): EthString {
  return toDecimal(value).toDecimalPlaces(ETH_DECIMALS, Decimal.ROUND_HALF_UP).toFixed()
}

export function addEth(...values: EthInput[]): EthString {
  return normalizeEth(values.reduce<Decimal>((acc, v) => acc.plus(toDecimal(v)), new D(0)))
}

export function subEth(a: EthInput, b: EthInput): EthString {
  return normalizeEth(toDecimal(a).minus(toDecimal(b)))
}

export function mulEth(a: EthInput, factor: EthInput): EthString {
  return normalizeEth(toDecimal(a).times(toDecimal(factor)))
}

export function sumEth(values: readonly EthInput[]): EthString {
  return addEth(...values)
}

// pct is a percentage, e.g. 10 => 10%
export function percentOfEth(a: EthInput, pct: EthInput): EthString {
  return normalizeEth(toDecimal(a).times(toDecimal(pct)).div(100))
}

export function compareEth(a: EthInput, b: EthInput): -1 | 0 | 1 {
  return toDecimal(a).comparedTo(toDecimal(b)) as -1 | 0 | 1
}

export const eqEth = (a: EthInput, b: EthInput) => compareEth(a, b) === 0
export const gtEth = (a: EthInput, b: EthInput) => compareEth(a, b) === 1
export const gteEth = (a: EthInput, b: EthInput) => compareEth(a, b) >= 0
export const ltEth = (a: EthInput, b: EthInput) => compareEth(a, b) === -1
export const lteEth = (a: EthInput, b: EthInput) => compareEth(a, b) <= 0
export const isZeroEth = (a: EthInput) => toDecimal(a).isZero()

export function maxEth(a: EthInput, b: EthInput): EthString {
  return gteEth(a, b) ? normalizeEth(a) : normalizeEth(b)
}

export function minEth(a: EthInput, b: EthInput): EthString {
  return ltEth(a, b) ? normalizeEth(a) : normalizeEth(b)
}

export interface FormatEthOptions {
  minFractionDigits?: number
  maxFractionDigits?: number
  symbol?: boolean
}

// display only — don't parse this back into money math
export function formatEth(value: EthInput, options: FormatEthOptions = {}): string {
  const { minFractionDigits = 2, maxFractionDigits = 4, symbol = true } = options
  const fixed = toDecimal(value).toDecimalPlaces(maxFractionDigits, Decimal.ROUND_HALF_UP).toFixed(maxFractionDigits)
  const [intPart = '0', fracPart = ''] = fixed.split('.')

  let frac = fracPart
  while (frac.length > minFractionDigits && frac.endsWith('0')) frac = frac.slice(0, -1)

  const grouped = BigInt(intPart).toLocaleString('en-US')
  const body = frac.length > 0 ? `${grouped}.${frac}` : grouped
  return symbol ? `${body} ${ETH_SYMBOL}` : body
}
