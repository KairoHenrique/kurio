import type { Profile, Wallet } from '@/domain/schemas'

export interface UserRecord extends Profile {
  // mock only — plain text on purpose
  password: string
}

export const DEMO_CREDENTIALS = {
  kairo: { email: 'kairo@kurio.test', password: 'kurio123' },
  leo: { email: 'leo@kurio.test', password: 'kurio456' },
} as const

const CREATED_AT = '2026-01-01T09:00:00.000Z'

export function createUserFixtures(): UserRecord[] {
  return [
    {
      id: 'user_kairo',
      email: DEMO_CREDENTIALS.kairo.email,
      password: DEMO_CREDENTIALS.kairo.password,
      displayName: 'Kairo',
      handle: 'kairo',
      avatarUrl: null,
      bio: 'Collector of jungle things. Ape maximalist since block one.',
      location: 'Brasil',
      version: 1,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
    {
      id: 'user_leo',
      email: DEMO_CREDENTIALS.leo.email,
      password: DEMO_CREDENTIALS.leo.password,
      displayName: 'Leo Costa',
      handle: 'leocosta',
      avatarUrl: null,
      bio: 'Casual buyer. Low balance, big dreams.',
      location: 'Sao Paulo, BR',
      version: 1,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  ]
}

// Leo's balance is low on purpose (INSUFFICIENT_FUNDS demo).
export function createWalletFixtures(): Record<string, Wallet[]> {
  return {
    user_kairo: [
      {
        id: 'wallet_kairo_main',
        label: 'Main Wallet',
        address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
        network: 'ethereum',
        balance: '12.5',
        isDefault: true,
        createdAt: CREATED_AT,
      },
      {
        id: 'wallet_kairo_poly',
        label: 'Polygon Stash',
        address: '0x2f4e7B3a9c1D5E8f0A6b4C2d9E1F3a5B7c8D0e12',
        network: 'polygon',
        balance: '3.2',
        isDefault: false,
        createdAt: CREATED_AT,
      },
    ],
    user_leo: [
      {
        id: 'wallet_leo_main',
        label: 'Leo Wallet',
        address: '0x9a8B7c6D5e4F3a2B1c0D9e8F7a6B5c4D3e2F1a0B',
        network: 'ethereum',
        balance: '0.5',
        isDefault: true,
        createdAt: CREATED_AT,
      },
    ],
  }
}
