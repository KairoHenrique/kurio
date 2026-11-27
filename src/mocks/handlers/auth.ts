import { http, HttpResponse } from 'msw'
import { API_ROUTES } from '@/domain/api-paths'
import { LoginInputSchema, RegisterInputSchema } from '@/domain/schemas'
import type { Session } from '@/domain/schemas'
import type { UserRecord } from '../fixtures/users'
import { createSession, findUserByEmail, newId, nowIso, persist, store, toPublicUser } from '../store'
import { api, errorResponse, parseBody, readBearer, route } from './utils'
import { mergeGuestCartIntoUser } from './cart'

export const authHandlers = [
  http.post(
    api(API_ROUTES.auth.login),
    route({ auth: 'none', faults: false }, async ({ request }) => {
      const parsed = await parseBody(request, LoginInputSchema)
      if ('response' in parsed) return parsed.response

      const user = findUserByEmail(parsed.data.email)
      // same message for unknown email / wrong password (no enumeration)
      if (!user || user.password !== parsed.data.password) {
        return errorResponse(401, 'INVALID_CREDENTIALS', 'Invalid email or password')
      }

      const session = createSession(user)
      const response = HttpResponse.json<Session>(session)
      const cartId = mergeGuestCartIntoUser(user.id, request.headers.get('X-Cart-Id'))
      if (cartId) response.headers.set('X-Cart-Id', cartId)
      return response
    }),
  ),

  http.post(
    api(API_ROUTES.auth.register),
    route({ auth: 'none', faults: false }, async ({ request }) => {
      const parsed = await parseBody(request, RegisterInputSchema)
      if ('response' in parsed) return parsed.response

      if (findUserByEmail(parsed.data.email)) {
        return errorResponse(409, 'EMAIL_TAKEN', 'This email is already registered', {
          fieldErrors: { email: ['Email already in use'] },
        })
      }

      const timestamp = nowIso()
      const handleBase = parsed.data.email.split('@')[0]!.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 14)
      const user: UserRecord = {
        id: newId('user'),
        email: parsed.data.email,
        password: parsed.data.password,
        displayName: parsed.data.displayName,
        handle: `${handleBase || 'user'}${Math.floor(Math.random() * 90 + 10)}`,
        avatarUrl: null,
        bio: '',
        location: null,
        version: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      store.users.push(user)
      store.wallets[user.id] = []
      persist()

      const session = createSession(user)
      const response = HttpResponse.json<Session>(session, { status: 201 })
      const cartId = mergeGuestCartIntoUser(user.id, request.headers.get('X-Cart-Id'))
      if (cartId) response.headers.set('X-Cart-Id', cartId)
      return response
    }),
  ),

  http.get(
    api(API_ROUTES.auth.session),
    route({ auth: 'required', faults: false }, ({ token, user }) => {
      const record = store.sessions[token!]!
      const session: Session = {
        token: record.token,
        expiresAt: record.expiresAt,
        user: toPublicUser(user!),
      }
      return HttpResponse.json(session)
    }),
  ),

  http.post(
    api(API_ROUTES.auth.logout),
    route({ auth: 'none', faults: false }, ({ request }) => {
      const token = readBearer(request)
      if (token) {
        delete store.sessions[token]
        persist()
      }
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]
