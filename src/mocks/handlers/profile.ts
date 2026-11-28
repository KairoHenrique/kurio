import { http, HttpResponse } from 'msw'
import { API_ROUTES } from '@/domain/api-paths'
import { ChangePasswordInputSchema, UpdateProfileInputSchema, type Profile } from '@/domain/schemas'
import { nowIso, persist, store, toPublicProfile } from '../store'
import { api, errorResponse, parseBody, route } from './utils'

export const profileHandlers = [
  http.get(
    api(API_ROUTES.profile.root),
    route({ auth: 'required' }, ({ user }) => HttpResponse.json<Profile>(toPublicProfile(user!))),
  ),

  // 200 updated, 409 stale version / handle taken, 422 invalid fields.
  http.patch(
    api(API_ROUTES.profile.root),
    route({ auth: 'required' }, async ({ request, user }) => {
      const parsed = await parseBody(request, UpdateProfileInputSchema)
      if ('response' in parsed) return parsed.response
      const { version, ...changes } = parsed.data

      if (version !== user!.version) {
        return errorResponse(409, 'VERSION_CONFLICT', 'Your profile was changed elsewhere. Reload and try again', {
          details: { currentVersion: user!.version },
        })
      }

      if (changes.handle && store.users.some((u) => u.id !== user!.id && u.handle === changes.handle)) {
        return errorResponse(409, 'HANDLE_TAKEN', 'This handle is already taken', {
          fieldErrors: { handle: ['Handle already taken'] },
        })
      }

      const target = store.users.find((u) => u.id === user!.id)!
      for (const [key, value] of Object.entries(changes)) {
        if (value !== undefined) (target as unknown as Record<string, unknown>)[key] = value
      }
      target.version += 1
      target.updatedAt = nowIso()
      persist()

      return HttpResponse.json<Profile>(toPublicProfile(target))
    }),
  ),

  // 204 ok, 401 wrong current password, 422 validation
  http.post(
    api(API_ROUTES.profile.password),
    route({ auth: 'required' }, async ({ request, user }) => {
      const parsed = await parseBody(request, ChangePasswordInputSchema)
      if ('response' in parsed) return parsed.response

      const target = store.users.find((u) => u.id === user!.id)!
      if (parsed.data.currentPassword !== target.password) {
        return errorResponse(401, 'INVALID_CREDENTIALS', 'Current password is incorrect', {
          fieldErrors: { currentPassword: ['Senha atual incorreta'] },
        })
      }

      if (parsed.data.newPassword === target.password) {
        return errorResponse(422, 'VALIDATION_ERROR', 'New password must be different', {
          fieldErrors: { newPassword: ['Escolha uma senha diferente da atual'] },
        })
      }

      target.password = parsed.data.newPassword
      target.updatedAt = nowIso()
      persist()

      return new HttpResponse(null, { status: 204 })
    }),
  ),
]
