import { DEFAULT_CONDITIONS, persist, store, type NetworkConditions } from './store'

// named scenarios — each resets conditions first so they never stack
// apply via applyScenario(), kurioMock, or ?scenario=slow

export const SCENARIO_NAMES = [
  'default',
  'empty',
  'slow',
  'flaky',
  'serverError',
  'sessionExpired',
  'couponExpired',
  'paymentFail',
  'priceChange',
] as const

export type ScenarioName = (typeof SCENARIO_NAMES)[number]

export interface Scenario {
  label: string
  description: string
  conditions: Partial<NetworkConditions>
  setup?: () => void
}

export const scenarios: Record<ScenarioName, Scenario> = {
  default: {
    label: 'Default',
    description: 'Fast, healthy backend with the standard fixtures.',
    conditions: {},
  },
  empty: {
    label: 'Empty',
    description: 'Empty catalog and no favorites, carts or orders.',
    conditions: { emptyCatalog: true },
    setup() {
      store.favorites = {}
      store.carts = {}
      store.quotes = {}
      store.orders = []
    },
  },
  slow: {
    label: 'Slow network',
    description: 'Every request takes 2-4 seconds.',
    conditions: { latencyMs: 2_000, jitterMs: 2_000 },
  },
  flaky: {
    label: 'Flaky backend',
    description: '30% of requests fail with a random 500.',
    conditions: { errorRate: 0.3 },
  },
  serverError: {
    label: 'Server down',
    description: 'Every request (except auth) answers 503.',
    conditions: { forcedStatus: 503 },
  },
  sessionExpired: {
    label: 'Session expired',
    description: 'Any authenticated request answers 401 SESSION_EXPIRED.',
    conditions: { sessionExpired: true },
  },
  couponExpired: {
    label: 'Coupon expired',
    description: 'Every coupon (including VALID10) is expired: 422 COUPON_EXPIRED.',
    conditions: { couponExpired: true },
  },
  paymentFail: {
    label: 'Payment failure',
    description: 'POST /orders answers 422 PAYMENT_FAILED.',
    conditions: { paymentFail: true },
  },
  priceChange: {
    label: 'Price changes at checkout',
    description: 'The next POST /orders sees a +10% price move first: 409 PRICE_CHANGED (one-shot).',
    conditions: { priceChangeOnCheckout: true },
  },
}

export function isScenarioName(value: string | null | undefined): value is ScenarioName {
  return !!value && (SCENARIO_NAMES as readonly string[]).includes(value)
}

export function applyScenario(name: ScenarioName): Scenario {
  const scenario = scenarios[name]
  store.conditions = { ...DEFAULT_CONDITIONS, ...scenario.conditions }
  scenario.setup?.()
  persist()
  return scenario
}

export function setConditions(patch: Partial<NetworkConditions>): NetworkConditions {
  store.conditions = { ...store.conditions, ...patch }
  persist()
  return store.conditions
}
