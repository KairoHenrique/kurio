import { mulEth, normalizeEth, percentOfEth, subEth, sumEth, eqEth } from '@/domain/money'
import type { Cart, CartItem, Nft, Order, Quote, Session, User, Wallet } from '@/domain/schemas'
import type { Favorite } from '@/domain/schemas'
import { createNftFixtures } from './fixtures/nfts'
import { createUserFixtures, createWalletFixtures, type UserRecord } from './fixtures/users'

// in-memory mock DB; mirrored to localStorage so reloads keep state

export const STORE_STORAGE_KEY = 'kurio_msw_store'
// bump when fixtures/shape change so stale persisted state is dropped
const STORE_VERSION = 3

/* ----------------------------- record types ------------------------------ */

export interface SessionRecord {
  token: string
  userId: string
  createdAt: string
  expiresAt: string
}

export interface FavoriteRecord {
  id: string
  nftId: string
  createdAt: string
}

export interface CartItemRecord {
  id: string
  nftId: string
  quantity: number
  priceAtAdd: string
  versionAtAdd: number
  addedAt: string
}

export interface CartRecord {
  id: string
  // null = guest cart (keyed by X-Cart-Id)
  userId: string | null
  items: CartItemRecord[]
  couponCode: string | null
  version: number
  updatedAt: string
}

export interface QuoteRecord extends Quote {
  userId: string
}

export interface Coupon {
  code: string
  percentOff: number
  // ISO date, or null = never expires
  expiresAt: string | null
  active: boolean
}

// scenario knobs for bad network / backend conditions
export interface NetworkConditions {
  latencyMs: number
  jitterMs: number
  errorRate: number
  forcedStatus: number | null
  sessionExpired: boolean
  couponExpired: boolean
  paymentFail: boolean
  // one-shot price bump before the next POST /orders
  priceChangeOnCheckout: boolean
  emptyCatalog: boolean
}

export const DEFAULT_CONDITIONS: NetworkConditions = {
  latencyMs: 250,
  jitterMs: 150,
  errorRate: 0,
  forcedStatus: null,
  sessionExpired: false,
  couponExpired: false,
  paymentFail: false,
  priceChangeOnCheckout: false,
  emptyCatalog: false,
}

export interface StoreState {
  version: number
  users: UserRecord[]
  sessions: Record<string, SessionRecord>
  nfts: Nft[]
  favorites: Record<string, FavoriteRecord[]>
  carts: Record<string, CartRecord>
  quotes: Record<string, QuoteRecord>
  orders: Order[]
  wallets: Record<string, Wallet[]>
  coupons: Coupon[]
  // Idempotency-Key → order id
  idempotency: Record<string, string>
  conditions: NetworkConditions
}

/* -------------------------------- fixtures ------------------------------- */

export function createCouponFixtures(): Coupon[] {
  return [
    { code: 'VALID10', percentOff: 10, expiresAt: '2099-12-31T23:59:59.000Z', active: true },
    { code: 'EXPIRED', percentOff: 20, expiresAt: '2020-01-01T00:00:00.000Z', active: true },
  ]
}

function createFreshState(): StoreState {
  return {
    version: STORE_VERSION,
    users: createUserFixtures(),
    sessions: {},
    nfts: createNftFixtures(),
    favorites: {},
    carts: {},
    quotes: {},
    orders: [],
    wallets: createWalletFixtures(),
    coupons: createCouponFixtures(),
    idempotency: {},
    conditions: { ...DEFAULT_CONDITIONS },
  }
}

/* ------------------------------ persistence ------------------------------ */

function loadPersisted(): StoreState | null {
  try {
    const raw = localStorage.getItem(STORE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoreState>
    if (parsed.version !== STORE_VERSION) return null
    const fresh = createFreshState()
    return {
      ...fresh,
      ...parsed,
      conditions: { ...fresh.conditions, ...parsed.conditions },
    }
  } catch {
    return null
  }
}

export const store: StoreState = loadPersisted() ?? createFreshState()

export function persist(): void {
  try {
    localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* quota exceeded or storage unavailable: the in-memory state still works */
  }
}

export function resetStore(): void {
  Object.assign(store, createFreshState())
  persist()
}

/* --------------------------------- helpers ------------------------------- */

let idCounter = 0

export function newId(prefix: string): string {
  idCounter += 1
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14)
  return `${prefix}_${rand}${idCounter.toString(36)}`
}

export const nowIso = () => new Date().toISOString()

export function toPublicUser(user: UserRecord): User {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    handle: user.handle,
    avatarUrl: user.avatarUrl,
  }
}

export function toPublicProfile(user: UserRecord) {
  const { password: _password, ...profile } = user
  return profile
}

export const SESSION_TTL_MS = 60 * 60 * 1000

export function createSession(user: UserRecord): Session {
  const now = Date.now()
  const record: SessionRecord = {
    token: `tok_${newId('s')}`,
    userId: user.id,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  }
  store.sessions[record.token] = record
  persist()
  return { token: record.token, expiresAt: record.expiresAt, user: toPublicUser(user) }
}

export function findUserByEmail(email: string): UserRecord | undefined {
  const needle = email.trim().toLowerCase()
  return store.users.find((u) => u.email.toLowerCase() === needle)
}

export function findUserById(id: string): UserRecord | undefined {
  return store.users.find((u) => u.id === id)
}

export function findNft(id: string): Nft | undefined {
  return store.nfts.find((n) => n.id === id)
}

export function getFavorites(userId: string): FavoriteRecord[] {
  return (store.favorites[userId] ??= [])
}

export function getWallets(userId: string): Wallet[] {
  return (store.wallets[userId] ??= [])
}

export function toFavorite(record: FavoriteRecord): Favorite | null {
  const nft = findNft(record.nftId)
  return nft ? { id: record.id, nftId: record.nftId, createdAt: record.createdAt, nft } : null
}

/* --------------------------------- coupons ------------------------------- */

export type CouponStatus = 'valid' | 'expired' | 'unknown'

export function findCoupon(code: string): Coupon | undefined {
  const needle = code.trim().toUpperCase()
  return store.coupons.find((c) => c.code === needle && c.active)
}

export function couponStatus(code: string): CouponStatus {
  const coupon = findCoupon(code)
  if (!coupon) return 'unknown'
  if (store.conditions.couponExpired) return 'expired'
  if (coupon.expiresAt && Date.parse(coupon.expiresAt) < Date.now()) return 'expired'
  return 'valid'
}

/* ----------------------------------- cart -------------------------------- */

export function createCartRecord(userId: string | null): CartRecord {
  const cart: CartRecord = {
    id: newId('cart'),
    userId,
    items: [],
    couponCode: null,
    version: 0,
    updatedAt: nowIso(),
  }
  store.carts[cart.id] = cart
  return cart
}

export function touchCart(cart: CartRecord): void {
  cart.version += 1
  cart.updatedAt = nowIso()
  persist()
}

export function buildCart(record: CartRecord): Cart {
  const items: CartItem[] = []

  for (const line of record.items) {
    const nft = findNft(line.nftId)
    if (!nft) continue
    const lineTotal = mulEth(nft.price, line.quantity)
    items.push({
      id: line.id,
      nftId: line.nftId,
      quantity: line.quantity,
      nft,
      priceAtAdd: line.priceAtAdd,
      unitPrice: nft.price,
      lineTotal,
      priceChanged: !eqEth(nft.price, line.priceAtAdd),
      available: nft.status === 'available',
      addedAt: line.addedAt,
    })
  }

  const subtotal = sumEth(items.filter((i) => i.available).map((i) => i.lineTotal))

  let coupon: Cart['coupon'] = null
  let discount = '0'
  if (record.couponCode) {
    const found = findCoupon(record.couponCode)
    const valid = couponStatus(record.couponCode) === 'valid'
    if (found) {
      coupon = { code: found.code, percentOff: found.percentOff, valid }
      if (valid) discount = percentOfEth(subtotal, found.percentOff)
    }
  }

  return {
    id: record.id,
    userId: record.userId,
    items,
    coupon,
    subtotal,
    discount,
    total: normalizeEth(subEth(subtotal, discount)),
    version: record.version,
    updatedAt: record.updatedAt,
  }
}

/* ------------------------------ nft mutations ---------------------------- */

export function updateNft(id: string, patch: Partial<Pick<Nft, 'price' | 'status' | 'likes'>>): Nft | undefined {
  const nft = findNft(id)
  if (!nft) return undefined
  Object.assign(nft, patch)
  nft.version += 1
  nft.updatedAt = nowIso()
  persist()
  return nft
}
