import { expect, addToCartFromDetail, login, test } from './fixtures'

// Baselines versionadas em e2e/visual.spec.ts-snapshots/
// Regenerar: npx playwright test e2e/visual.spec.ts --update-snapshots

test.describe('Regressão visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  test('início', async ({ app: page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /arte digital/i })).toBeVisible()
    await expect(page.locator('img').first()).toBeVisible()
    await expect(page).toHaveScreenshot('inicio.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.03,
    })
  })

  test('detalhe do NFT', async ({ app: page }) => {
    await page.goto('/nfts/nft_088')
    await expect(page.getByRole('heading', { name: 'Ivory Baron #088' })).toBeVisible()
    await expect(page).toHaveScreenshot('detalhe.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.03,
    })
  })

  test('carrinho', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_042')
    await page.goto('/cart')
    await expect(page.getByRole('heading', { name: 'Seus NFTs' })).toBeVisible()
    await expect(page.getByText('Emerald Ape #042')).toBeVisible()
    await expect(page).toHaveScreenshot('carrinho.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.03,
    })
  })

  test('pagamento', async ({ app: page }) => {
    await login(page)
    await addToCartFromDetail(page, 'nft_042')
    await page.goto('/checkout')
    await expect(page.getByRole('heading', { name: 'Finalizar compra' })).toBeVisible()
    await expect(page).toHaveScreenshot('pagamento.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.03,
    })
  })
})
