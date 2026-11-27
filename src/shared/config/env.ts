function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback
  return !['false', '0', 'off', 'no'].includes(value.toLowerCase())
}

function readString(value: string | undefined, fallback: string): string {
  return value === undefined || value === '' ? fallback : value
}

const raw = import.meta.env

export const env = {
  apiUrl: readString(raw.VITE_API_URL, '/api').replace(/\/+$/, ''),
  enableMsw: readBoolean(raw.VITE_ENABLE_MSW, true),
  socketUrl: readString(raw.VITE_SOCKET_URL, ''),
  isDev: raw.DEV,
} as const
