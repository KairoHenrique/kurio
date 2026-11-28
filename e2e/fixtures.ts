import { expect, test as base, type Locator, type Page } from '@playwright/test'

export const DEMO = { email: 'kairo@kurio.test', password: 'kurio123', name: 'Kairo' } as const
export const LOW_BALANCE = { email: 'leo@kurio.test', password: 'kurio456' } as const

type KurioMockWindow = Window & {
  kurioMock?: {
    applyScenario: (name: string) => unknown
    setConditions: (patch: Record<string, unknown>) => unknown
    triggerPriceChange: (id: string, price: string) => unknown
    triggerStatusChange: (id: string, status: string) => unknown
    triggerDuplicateEvent: (id: string, price: string) => unknown
    triggerOutOfOrderChange: (id: string, older: string, newer: string) => unknown
  }
}

// clear localStorage + reload so every test starts from pristine fixtures
async function resetApp(page: Page): Promise<void> {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.reload()
  await page.waitForFunction(() => !!(window as KurioMockWindow).kurioMock)
  // catalog lives on /mercado now
  await page.goto('/mercado')
  await expect(page.locator('#catalogo article').first()).toBeVisible()
}

export const test = base.extend<{ app: Page }>({
  app: async ({ page }, use) => {
    await resetApp(page)
    await use(page)
  },
})

export { expect }

export async function mock(page: Page, method: keyof NonNullable<KurioMockWindow['kurioMock']>, ...args: unknown[]): Promise<void> {
  await page.waitForFunction(() => !!(window as KurioMockWindow).kurioMock)
  await page.evaluate(
    ({ method, args }) => {
      const api = (window as KurioMockWindow).kurioMock as unknown as Record<string, (...a: unknown[]) => unknown>
      api[method]!(...args)
    },
    { method, args },
  )
}

// header "Entrar" (mobile nav / form have others with the same name)
export function headerSignIn(page: Page): Locator {
  return page.locator('header').getByRole('button', { name: 'Entrar', exact: true })
}

export async function submitLogin(scope: Page | Locator): Promise<void> {
  await scope.getByRole('form', { name: 'Entrar' }).getByRole('button', { name: 'Entrar' }).click()
}

export async function login(page: Page, credentials: { email: string; password: string } = DEMO): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('E-mail', { exact: true }).fill(credentials.email)
  await page.getByLabel('Senha').fill(credentials.password)
  await submitLogin(page)
  // token is the reliable signal across desktop / tablet / mobile chrome
  await expect.poll(async () => page.evaluate(() => localStorage.getItem('kurio_token'))).toBeTruthy()
  await expect(headerSignIn(page)).toHaveCount(0)
}

// header cart: "Carrinho, N item(ns)" — avoid the mobile bottom-nav link
export function cartLink(page: Page): Locator {
  return page.getByRole('link', { name: /^Carrinho, \d+ ite/ })
}

export function nftCard(page: Page, name: string): Locator {
  return page.locator('#catalogo article').filter({ has: page.getByRole('heading', { name }) })
}

export async function openFilters(page: Page): Promise<void> {
  const toggle = page.getByRole('button', { name: 'Filtros', exact: true })
  if ((await toggle.isVisible()) && (await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click()
}

export async function addToCartFromDetail(page: Page, nftId: string): Promise<void> {
  await page.goto(`/nfts/${nftId}`)
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('button', { name: 'Atualizar carrinho' })).toBeVisible()
}

export const catalogCards = (page: Page) => page.locator('#catalogo article')
