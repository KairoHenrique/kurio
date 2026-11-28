import axios, { AxiosError, type AxiosInstance } from 'axios'
import { HEADERS } from '@/domain/api-paths'
import { ApiErrorBodySchema, type ApiErrorBody } from '@/domain/schemas'
import { env } from '@/shared/config/env'
import { cartIdStorage, tokenStorage, UNAUTHORIZED_EVENT } from './storage'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors?: Record<string, string[]>
  readonly details?: Record<string, unknown>

  constructor(status: number, body: ApiErrorBody) {
    super(body.message)
    this.name = 'ApiError'
    this.status = status
    this.code = body.code
    this.fieldErrors = body.fieldErrors
    this.details = body.details
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

function toApiError(error: AxiosError): ApiError {
  const status = error.response?.status ?? 0
  const parsed = ApiErrorBodySchema.safeParse(error.response?.data)
  if (parsed.success) return new ApiError(status, parsed.data)

  return new ApiError(status, {
    code: status === 0 ? 'NETWORK_ERROR' : 'INTERNAL_ERROR',
    message: status === 0 ? 'Network error. Check your connection.' : error.message,
  })
}

export const http: AxiosInstance = axios.create({
  baseURL: env.apiUrl,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
})

http.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.set(HEADERS.authorization, `Bearer ${token}`)

  const cartId = cartIdStorage.get()
  if (cartId) config.headers.set(HEADERS.cartId, cartId)

  return config
})

http.interceptors.response.use(
  (response) => {
    // keep local X-Cart-Id in sync with whatever the server used
    const cartId = response.headers['x-cart-id']
    if (typeof cartId === 'string' && cartId.length > 0 && cartId !== cartIdStorage.get()) {
      cartIdStorage.set(cartId)
    }
    return response
  },
  (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error)

    // leave cancels as AxiosError so callers can detect them
    if (axios.isCancel(error)) return Promise.reject(error)

    const apiError = toApiError(error)
    // wrong password on /profile/password is 401 INVALID_CREDENTIALS — keep the session
    if (
      apiError.status === 401 &&
      tokenStorage.get() &&
      (apiError.code === 'SESSION_EXPIRED' || apiError.code === 'UNAUTHORIZED')
    ) {
      tokenStorage.clear()
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: { code: apiError.code } }))
    }
    return Promise.reject(apiError)
  },
)
