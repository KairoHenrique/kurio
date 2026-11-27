import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'
import { resumePendingOrders } from './handlers/orders'
import {
  emitNftUpdated,
  emitOrderUpdated,
  setLiveMarket,
  triggerDuplicateEvent,
  triggerOutOfOrderChange,
  triggerPriceChange,
  triggerPriceShift,
  triggerRandomPriceMove,
  triggerStatusChange,
} from './handlers/socket'
import { applyScenario, isScenarioName, scenarios, setConditions } from './scenarios'
import { resetStore, store } from './store'

export const worker = setupWorker(...handlers)

// window.kurioMock — console helpers for scenarios / live triggers
export const kurioMock = {
  store,
  scenarios,
  resetStore,
  applyScenario,
  setConditions,
  emitNftUpdated,
  emitOrderUpdated,
  triggerPriceChange,
  triggerPriceShift,
  triggerStatusChange,
  triggerDuplicateEvent,
  triggerOutOfOrderChange,
  triggerRandomPriceMove,
  setLiveMarket,
}

declare global {
  interface Window {
    kurioMock?: typeof kurioMock
  }
}

// await before first render so no request escapes unmocked
export async function startMocking(): Promise<void> {
  await worker.start({
    onUnhandledRequest: 'bypass',
    quiet: !import.meta.env.DEV,
  })

  window.kurioMock = kurioMock
  resumePendingOrders()

  const scenario = new URLSearchParams(window.location.search).get('scenario')
  if (isScenarioName(scenario)) applyScenario(scenario)
}
