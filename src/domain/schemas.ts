import { z } from 'zod'

/* -------------------------------------------------------------------------- */
/*  Primitives                                                                */
/* -------------------------------------------------------------------------- */

export const EthStringSchema = z.string().regex(/^\d+(\.\d{1,18})?$/, 'Invalid ETH amount')

export const IsoDateSchema = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date')

export const NetworkSchema = z.enum(['ethereum', 'polygon', 'solana'])
export type Network = z.infer<typeof NetworkSchema>

/* -------------------------------------------------------------------------- */
/*  Errors                                                                    */
/* -------------------------------------------------------------------------- */

export const ERROR_CODES = [
  'UNAUTHORIZED',
  'SESSION_EXPIRED',
  'INVALID_CREDENTIALS',
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'EMAIL_TAKEN',
  'HANDLE_TAKEN',
  'ALREADY_FAVORITED',
  'ALREADY_IN_CART',
  'NFT_UNAVAILABLE',
  'COUPON_INVALID',
  'COUPON_EXPIRED',
  'CART_EMPTY',
  'QUOTE_EXPIRED',
  'PRICE_CHANGED',
  'INSUFFICIENT_FUNDS',
  'PAYMENT_FAILED',
  'WALLET_DUPLICATE',
  'VERSION_CONFLICT',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
] as const

export const ApiErrorCodeSchema = z.enum(ERROR_CODES)
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>

export const ApiErrorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
})
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>

/* -------------------------------------------------------------------------- */
/*  Users, profile, session                                                   */
/* -------------------------------------------------------------------------- */

export const UserSchema = z.object({
  id: z.string(),
  email: z.email(),
  displayName: z.string(),
  handle: z.string(),
  avatarUrl: z.string().nullable(),
})
export type User = z.infer<typeof UserSchema>

export const ProfileSchema = UserSchema.extend({
  bio: z.string(),
  location: z.string().nullable(),
  // optimistic concurrency — send back on PATCH
  version: z.number().int().nonnegative(),
  createdAt: IsoDateSchema,
  updatedAt: IsoDateSchema,
})
export type Profile = z.infer<typeof ProfileSchema>

export const UpdateProfileInputSchema = z
  .object({
    displayName: z.string().trim().min(2, 'Min 2 characters').max(40, 'Max 40 characters').optional(),
    handle: z
      .string()
      .trim()
      .regex(/^[a-z0-9_]{3,20}$/, 'Use 3-20 lowercase letters, numbers or _')
      .optional(),
    bio: z.string().max(280, 'Max 280 characters').optional(),
    location: z.string().max(60).nullable().optional(),
    avatarUrl: z.string().max(400_000, 'Avatar too large').nullable().optional(),
    version: z.number().int().nonnegative(),
  })
  .refine((v) => Object.keys(v).some((k) => k !== 'version'), { message: 'Nothing to update' })
export type UpdateProfileInput = z.infer<typeof UpdateProfileInputSchema>

export const ChangePasswordInputSchema = z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword: z.string().min(6, 'Min 6 characters').max(72, 'Max 72 characters'),
})
export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>

export const LoginInputSchema = z.object({
  email: z.email('Invalid email'),
  // required only — wrong password is 401, not 422
  password: z.string().min(1, 'Required'),
})
export type LoginInput = z.infer<typeof LoginInputSchema>

export const RegisterInputSchema = LoginInputSchema.extend({
  password: z.string().min(6, 'Min 6 characters'),
  displayName: z.string().trim().min(2, 'Min 2 characters').max(40),
})
export type RegisterInput = z.infer<typeof RegisterInputSchema>

export const SessionSchema = z.object({
  token: z.string(),
  expiresAt: IsoDateSchema,
  user: UserSchema,
})
export type Session = z.infer<typeof SessionSchema>

/* -------------------------------------------------------------------------- */
/*  NFTs                                                                      */
/* -------------------------------------------------------------------------- */

export const NftStatusSchema = z.enum(['available', 'reserved', 'sold'])
export type NftStatus = z.infer<typeof NftStatusSchema>

export const NftRaritySchema = z.enum(['common', 'rare', 'epic', 'legendary'])
export type NftRarity = z.infer<typeof NftRaritySchema>

export const CollectionSchema = z.object({
  id: z.string(),
  name: z.string(),
})
export type Collection = z.infer<typeof CollectionSchema>

export const NftSchema = z.object({
  id: z.string(),
  tokenId: z.string(),
  name: z.string(),
  description: z.string(),
  image: z.string(),
  collection: CollectionSchema,
  network: NetworkSchema,
  currency: z.literal('ETH'),
  price: EthStringSchema,
  edition: z.object({
    number: z.number().int().positive(),
    total: z.number().int().positive(),
  }),
  creator: z.string(),
  rarity: NftRaritySchema,
  status: NftStatusSchema,
  likes: z.number().int().nonnegative(),
  // bumped on every change (price, status, …)
  version: z.number().int().nonnegative(),
  createdAt: IsoDateSchema,
  updatedAt: IsoDateSchema,
})
export type Nft = z.infer<typeof NftSchema>

export const NFT_SORTS = ['recent', 'price_asc', 'price_desc', 'name'] as const
export const NftSortSchema = z.enum(NFT_SORTS)
export type NftSort = z.infer<typeof NftSortSchema>

export const NftListParamsSchema = z.object({
  q: z.string().trim().optional(),
  collection: z.string().optional(),
  network: NetworkSchema.optional(),
  status: NftStatusSchema.optional(),
  minPrice: EthStringSchema.optional(),
  maxPrice: EthStringSchema.optional(),
  /** filter to the authenticated user's favorites */
  favoritesOnly: z
    .preprocess((v) => (v === true || v === 'true' || v === '1' ? true : undefined), z.literal(true).optional())
    .optional(),
  sort: NftSortSchema.default('recent'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
})
export type NftListParams = z.input<typeof NftListParamsSchema>
export type NftListQuery = z.output<typeof NftListParamsSchema>

export const NftListResponseSchema = z.object({
  items: z.array(NftSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  facets: z
    .object({
      collections: z.array(CollectionSchema),
      networks: z.array(NetworkSchema),
    })
    .optional(),
})
export type NftListResponse = z.infer<typeof NftListResponseSchema>

/* -------------------------------------------------------------------------- */
/*  Favorites                                                                 */
/* -------------------------------------------------------------------------- */

export const FavoriteSchema = z.object({
  id: z.string(),
  nftId: z.string(),
  createdAt: IsoDateSchema,
  nft: NftSchema,
})
export type Favorite = z.infer<typeof FavoriteSchema>

export const FavoriteListResponseSchema = z.object({
  items: z.array(FavoriteSchema),
})
export type FavoriteListResponse = z.infer<typeof FavoriteListResponseSchema>

export const AddFavoriteInputSchema = z.object({ nftId: z.string().min(1) })
export type AddFavoriteInput = z.infer<typeof AddFavoriteInputSchema>

/* -------------------------------------------------------------------------- */
/*  Cart                                                                      */
/* -------------------------------------------------------------------------- */

export const CartItemSchema = z.object({
  id: z.string(),
  nftId: z.string(),
  quantity: z.number().int().min(1),
  nft: NftSchema,
  priceAtAdd: EthStringSchema,
  unitPrice: EthStringSchema,
  lineTotal: EthStringSchema,
  // live price !== priceAtAdd
  priceChanged: z.boolean(),
  available: z.boolean(),
  addedAt: IsoDateSchema,
})
export type CartItem = z.infer<typeof CartItemSchema>

export const CartCouponSchema = z.object({
  code: z.string(),
  percentOff: z.number().min(0).max(100),
  valid: z.boolean(),
})
export type CartCoupon = z.infer<typeof CartCouponSchema>

export const CartSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  items: z.array(CartItemSchema),
  coupon: CartCouponSchema.nullable(),
  subtotal: EthStringSchema,
  discount: EthStringSchema,
  total: EthStringSchema,
  version: z.number().int().nonnegative(),
  updatedAt: IsoDateSchema,
})
export type Cart = z.infer<typeof CartSchema>

export const AddCartItemInputSchema = z.object({
  nftId: z.string().min(1),
  quantity: z.number().int().min(1).max(5).default(1),
})
export type AddCartItemInput = z.input<typeof AddCartItemInputSchema>

export const UpdateCartItemInputSchema = z.object({
  quantity: z.number().int().min(1).max(5),
})
export type UpdateCartItemInput = z.infer<typeof UpdateCartItemInputSchema>

export const ApplyCouponInputSchema = z.object({
  code: z.string().trim().min(1, 'Enter a coupon code'),
})
export type ApplyCouponInput = z.infer<typeof ApplyCouponInputSchema>

/* -------------------------------------------------------------------------- */
/*  Quote & Orders                                                            */
/* -------------------------------------------------------------------------- */

export const QuoteItemSchema = z.object({
  nftId: z.string(),
  name: z.string(),
  image: z.string(),
  quantity: z.number().int().min(1),
  unitPrice: EthStringSchema,
  lineTotal: EthStringSchema,
  // nft.version at quote time — used to detect PRICE_CHANGED
  nftVersion: z.number().int().nonnegative(),
})
export type QuoteItem = z.infer<typeof QuoteItemSchema>

export const QuoteSchema = z.object({
  id: z.string(),
  cartId: z.string(),
  items: z.array(QuoteItemSchema),
  couponCode: z.string().nullable(),
  subtotal: EthStringSchema,
  discount: EthStringSchema,
  networkFee: EthStringSchema,
  serviceFee: EthStringSchema,
  total: EthStringSchema,
  createdAt: IsoDateSchema,
  expiresAt: IsoDateSchema,
})
export type Quote = z.infer<typeof QuoteSchema>

export const OrderStatusSchema = z.enum(['pending', 'processing', 'completed', 'failed', 'cancelled'])
export type OrderStatus = z.infer<typeof OrderStatusSchema>

export const OrderItemSchema = z.object({
  nftId: z.string(),
  name: z.string(),
  image: z.string(),
  quantity: z.number().int().min(1),
  unitPrice: EthStringSchema,
  lineTotal: EthStringSchema,
})
export type OrderItem = z.infer<typeof OrderItemSchema>

export const OrderSchema = z.object({
  id: z.string(),
  userId: z.string(),
  quoteId: z.string(),
  walletId: z.string(),
  status: OrderStatusSchema,
  items: z.array(OrderItemSchema),
  couponCode: z.string().nullable(),
  subtotal: EthStringSchema,
  discount: EthStringSchema,
  networkFee: EthStringSchema,
  serviceFee: EthStringSchema,
  total: EthStringSchema,
  txHash: z.string().nullable(),
  failureReason: z.string().nullable(),
  version: z.number().int().nonnegative(),
  createdAt: IsoDateSchema,
  updatedAt: IsoDateSchema,
})
export type Order = z.infer<typeof OrderSchema>

export const OrderListResponseSchema = z.object({
  items: z.array(OrderSchema),
})
export type OrderListResponse = z.infer<typeof OrderListResponseSchema>

export const CreateOrderInputSchema = z.object({
  quoteId: z.string().min(1),
  walletId: z.string().min(1),
})
export type CreateOrderInput = z.infer<typeof CreateOrderInputSchema>

/* -------------------------------------------------------------------------- */
/*  Wallets                                                                   */
/* -------------------------------------------------------------------------- */

export const WalletSchema = z.object({
  id: z.string(),
  label: z.string(),
  address: z.string(),
  network: NetworkSchema,
  balance: EthStringSchema,
  isDefault: z.boolean(),
  createdAt: IsoDateSchema,
})
export type Wallet = z.infer<typeof WalletSchema>

export const WalletListResponseSchema = z.object({
  items: z.array(WalletSchema),
})
export type WalletListResponse = z.infer<typeof WalletListResponseSchema>

export const CreateWalletInputSchema = z.object({
  label: z.string().trim().min(1, 'Required').max(30),
  address: z.string().trim().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid wallet address'),
  network: NetworkSchema,
})
export type CreateWalletInput = z.infer<typeof CreateWalletInputSchema>
