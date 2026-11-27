import type { ManagerOptions, Socket, SocketOptions } from 'socket.io-client'
import type { ServerToClientEvents } from '@/domain/events'
import { env } from '@/shared/config/env'
import { tokenStorage } from './storage'

export type KurioSocket = Socket<ServerToClientEvents>

let socket: KurioSocket | null = null
let pending: Promise<KurioSocket> | null = null

// lazy + dynamic import so socket.io-client grabs WebSocket *after* MSW patches it
// websocket-only: MSW can't intercept long-polling
export function getSocket(): Promise<KurioSocket> {
  if (socket) return Promise.resolve(socket)

  pending ??= import('socket.io-client').then(({ io }) => {
    const options: Partial<ManagerOptions & SocketOptions> = {
      autoConnect: false,
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5_000,
      // re-read token on every (re)connect
      auth: (cb) => cb({ token: tokenStorage.get() }),
    }
    socket = env.socketUrl ? io(env.socketUrl, options) : io(options)
    return socket
  })

  return pending
}

export async function connectSocket(): Promise<KurioSocket> {
  const s = await getSocket()
  if (!s.connected && !s.active) s.connect()
  return s
}

export function disconnectSocket(): void {
  socket?.disconnect()
}

// after login/logout so the handshake carries the new token
export async function reconnectSocket(): Promise<KurioSocket> {
  const s = await getSocket()
  s.disconnect()
  s.connect()
  return s
}
