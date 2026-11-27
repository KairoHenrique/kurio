export const TOKEN_KEY = 'kurio_token'
export const CART_ID_KEY = 'kurio_cart_id'

export const UNAUTHORIZED_EVENT = 'kurio:unauthorized'
export const TOKEN_CHANGE_EVENT = 'kurio:token-change'

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage unavailable (private mode, SSR) */
  }
}

export const tokenStorage = {
  get: () => safeGet(TOKEN_KEY),
  set(token: string) {
    safeSet(TOKEN_KEY, token)
    window.dispatchEvent(new Event(TOKEN_CHANGE_EVENT))
  },
  clear() {
    safeSet(TOKEN_KEY, null)
    window.dispatchEvent(new Event(TOKEN_CHANGE_EVENT))
  },
}

export const cartIdStorage = {
  get: () => safeGet(CART_ID_KEY),
  set: (id: string) => safeSet(CART_ID_KEY, id),
  clear: () => safeSet(CART_ID_KEY, null),
}
