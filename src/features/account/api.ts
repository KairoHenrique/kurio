import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { API_PATHS } from '@/domain/api-paths'
import {
  ProfileSchema,
  WalletListResponseSchema,
  WalletSchema,
  type ChangePasswordInput,
  type CreateWalletInput,
  type Profile,
  type UpdateProfileInput,
  type Wallet,
  type WalletListResponse,
} from '@/domain/schemas'
import { authKeys, useSession } from '@/features/auth/api'
import { http } from '@/shared/api/http'

export const accountKeys = {
  profile: ['profile'] as const,
  wallets: ['wallets'] as const,
}

/* --------------------------------- profile -------------------------------- */

export function useProfile() {
  const { data: session } = useSession()
  return useQuery({
    queryKey: accountKeys.profile,
    enabled: !!session,
    queryFn: async ({ signal }): Promise<Profile> => {
      const { data } = await http.get(API_PATHS.profile.root(), { signal })
      return ProfileSchema.parse(data)
    },
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpdateProfileInput): Promise<Profile> => {
      const { data } = await http.patch(API_PATHS.profile.root(), input)
      return ProfileSchema.parse(data)
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(accountKeys.profile, profile)
      void queryClient.invalidateQueries({ queryKey: authKeys.session })
    },
    onError: () => {
      // VERSION_CONFLICT → cached version is stale
      void queryClient.invalidateQueries({ queryKey: accountKeys.profile })
    },
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: ChangePasswordInput): Promise<void> => {
      await http.post(API_PATHS.profile.password(), input)
    },
  })
}

/* --------------------------------- wallets -------------------------------- */

export function useWallets() {
  const { data: session } = useSession()
  return useQuery({
    queryKey: accountKeys.wallets,
    enabled: !!session,
    queryFn: async ({ signal }): Promise<WalletListResponse> => {
      const { data } = await http.get(API_PATHS.wallets.list(), { signal })
      return WalletListResponseSchema.parse(data)
    },
  })
}

export function useAddWallet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateWalletInput): Promise<Wallet> => {
      const { data } = await http.post(API_PATHS.wallets.list(), input)
      return WalletSchema.parse(data)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.wallets }),
  })
}

export function useSetDefaultWallet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string): Promise<WalletListResponse> => {
      const { data } = await http.put(API_PATHS.wallets.default(id))
      return WalletListResponseSchema.parse(data)
    },
    onSuccess: (list) => queryClient.setQueryData(accountKeys.wallets, list),
  })
}

export function useRemoveWallet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(API_PATHS.wallets.detail(id))
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.wallets }),
  })
}
