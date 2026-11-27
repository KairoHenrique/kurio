import { z } from 'zod'
import { SOCKET_EVENTS } from './api-paths'
import { EthStringSchema, IsoDateSchema, NftStatusSchema, OrderStatusSchema } from './schemas'

// id = dedupe redeliveries; version = ignore stale/out-of-order events

export const NftUpdatedEventSchema = z.object({
  id: z.string(),
  type: z.literal(SOCKET_EVENTS.nftUpdated),
  resourceId: z.string(),
  version: z.number().int().nonnegative(),
  occurredAt: IsoDateSchema,
  data: z.object({
    price: EthStringSchema,
    previousPrice: EthStringSchema.nullable(),
    status: NftStatusSchema,
  }),
})
export type NftUpdatedEvent = z.infer<typeof NftUpdatedEventSchema>

export const OrderUpdatedEventSchema = z.object({
  id: z.string(),
  type: z.literal(SOCKET_EVENTS.orderUpdated),
  resourceId: z.string(),
  version: z.number().int().nonnegative(),
  occurredAt: IsoDateSchema,
  data: z.object({
    status: OrderStatusSchema,
    txHash: z.string().nullable(),
    failureReason: z.string().nullable(),
  }),
})
export type OrderUpdatedEvent = z.infer<typeof OrderUpdatedEventSchema>

export type ServerEvent = NftUpdatedEvent | OrderUpdatedEvent

export interface ServerToClientEvents {
  'nft.updated': (event: NftUpdatedEvent) => void
  'order.updated': (event: OrderUpdatedEvent) => void
}