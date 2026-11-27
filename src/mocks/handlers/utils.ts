import { delay, HttpResponse, type HttpResponseResolver } from 'msw'
import type { ZodType } from 'zod'
import type { ApiErrorBody, ApiErrorCode } from '@/domain/schemas'
import { env } from '@/shared/config/env'
import type { UserRecord } from '../fixtures/users'
import { findUserById, persist, store, type SessionRecord } from '../store'

export function api(pattern: string): string {
  return `${env.apiUrl}${pattern}`
}

/* --------------------------------- errors -------------------------------- */

export function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  extra: Pick<ApiErrorBody, 'fieldErrors' | 'details'> = {},
): Response {
  const body: ApiErrorBody = { code, message, ...extra }
  return HttpResponse.json(body, { status })
}

export const unauthorized = (code: 'UNAUTHORIZED' | 'SESSION_EXPIRED' = 'UNAUTHORIZED', message = 'Authentication required') =>
  errorResponse(401, code, message)

export const notFound = (what = 'Resource') => errorResponse(404, 'NOT_FOUND', `${what} not found`)

export function validationError(fieldErrors: Record<string, string[]>, message = 'Validation failed'): Response {
  return errorResponse(422, 'VALIDATION_ERROR', message, { fieldErrors })
}

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<{ data: T } | { response: Response }> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return { response: validationError({ _root: ['Invalid JSON body'] }, 'Malformed request body') }
  }
  const result = schema.safeParse(raw)
  if (result.success) return { data: result.data }

  const fieldErrors: Record<string, string[]> = {}
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_root'
    ;(fieldErrors[key] ??= []).push(issue.message)
  }
  return { response: validationError(fieldErrors) }
}

/* --------------------------------- context ------------------------------- */

export interface RouteContext {
  request: Request
  params: Record<string, string>
  token: string | null
  userId: string | null
  user: UserRecord | null
}

export interface RouteOptions {
  // required | optional | none — auth routes usually set faults: false
  auth?: 'required' | 'optional' | 'none'
  faults?: boolean
}

export function readBearer(request: Request): string | null {
  const header = request.headers.get('Authorization')
  if (!header) return null
  const [scheme, value] = header.split(' ')
  return scheme?.toLowerCase() === 'bearer' && value ? value : null
}

function resolveSession(token: string | null): SessionRecord | 'expired' | null {
  if (!token) return null
  const session = store.sessions[token]
  if (!session) return null
  if (Date.parse(session.expiresAt) < Date.now()) {
    delete store.sessions[token]
    persist()
    return 'expired'
  }
  return session
}

async function applyLatency(): Promise<void> {
  const { latencyMs, jitterMs } = store.conditions
  const wait = latencyMs + Math.random() * jitterMs
  if (wait > 0) await delay(wait)
}

export function route(
  options: RouteOptions,
  handler: (ctx: RouteContext) => Response | Promise<Response>,
): HttpResponseResolver {
  const { auth = 'required', faults = true } = options

  return async ({ request, params }) => {
    await applyLatency()

    const { forcedStatus, errorRate, sessionExpired } = store.conditions
    if (faults) {
      if (forcedStatus !== null) {
        return errorResponse(forcedStatus, 'INTERNAL_ERROR', `Simulated server error (${forcedStatus})`)
      }
      if (errorRate > 0 && Math.random() < errorRate) {
        return errorResponse(500, 'INTERNAL_ERROR', 'Simulated random server error')
      }
    }

    const token = auth === 'none' ? null : readBearer(request)
    let userId: string | null = null

    if (auth !== 'none') {
      const session = resolveSession(token)

      if (token && sessionExpired) {
        return unauthorized('SESSION_EXPIRED', 'Your session has expired')
      }
      if (session === 'expired') return unauthorized('SESSION_EXPIRED', 'Your session has expired')

      if (session) userId = session.userId
      else if (auth === 'required') return unauthorized('UNAUTHORIZED')
      else if (token) return unauthorized('UNAUTHORIZED', 'Invalid token')
    }

    const user = userId ? (findUserById(userId) ?? null) : null
    if (auth === 'required' && !user) return unauthorized('UNAUTHORIZED')

    const flatParams: Record<string, string> = {}
    for (const [key, value] of Object.entries(params)) {
      flatParams[key] = Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '')
    }

    return handler({ request, params: flatParams, token, userId, user })
  }
}
