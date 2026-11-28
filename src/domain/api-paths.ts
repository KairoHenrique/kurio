// relative to VITE_API_URL (/api). API_ROUTES = MSW patterns; API_PATHS = concrete URLs

export const API_ROUTES = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    logout: '/auth/logout',
    session: '/auth/session',
  },
  nfts: {
    list: '/nfts',
    detail: '/nfts/:id',
  },
  favorites: {
    list: '/favorites',
    remove: '/favorites/:nftId',
  },
  cart: {
    root: '/cart',
    items: '/cart/items',
    item: '/cart/items/:itemId',
    coupon: '/cart/coupon',
  },
  orders: {
    quote: '/orders/quote',
    list: '/orders',
    detail: '/orders/:id',
  },
  profile: {
    root: '/profile',
    password: '/profile/password',
  },
  wallets: {
    list: '/wallets',
    detail: '/wallets/:id',
    default: '/wallets/:id/default',
  },
} as const

export const API_PATHS = {
  auth: {
    login: () => '/auth/login',
    register: () => '/auth/register',
    logout: () => '/auth/logout',
    session: () => '/auth/session',
  },
  nfts: {
    list: () => '/nfts',
    detail: (id: string) => `/nfts/${encodeURIComponent(id)}`,
  },
  favorites: {
    list: () => '/favorites',
    remove: (nftId: string) => `/favorites/${encodeURIComponent(nftId)}`,
  },
  cart: {
    root: () => '/cart',
    items: () => '/cart/items',
    item: (itemId: string) => `/cart/items/${encodeURIComponent(itemId)}`,
    coupon: () => '/cart/coupon',
  },
  orders: {
    quote: () => '/orders/quote',
    list: () => '/orders',
    detail: (id: string) => `/orders/${encodeURIComponent(id)}`,
  },
  profile: {
    root: () => '/profile',
    password: () => '/profile/password',
  },
  wallets: {
    list: () => '/wallets',
    detail: (id: string) => `/wallets/${encodeURIComponent(id)}`,
    default: (id: string) => `/wallets/${encodeURIComponent(id)}/default`,
  },
} as const

export const HEADERS = {
  authorization: 'Authorization',
  cartId: 'X-Cart-Id',
  idempotencyKey: 'Idempotency-Key',
} as const

export const SOCKET_EVENTS = {
  nftUpdated: 'nft.updated',
  orderUpdated: 'order.updated',
} as const
