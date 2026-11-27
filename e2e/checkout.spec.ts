import { addToCartFromDetail, cartLink, expect, LOW_BALANCE, login, mock, test } from './fixtures'

const confirm = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Confirmar pagamento' })

test.describe('Checkout e compra', () => {
  test('visitante é enviado ao login e volta ao checkout', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_314')
    await page.goto('/checkout')
    await expect(page).toHaveURL(/\/login\?redirect=%2Fcheckout|\/login\?redirect=\/checkout/)

    await page.getByLabel('E-mail', { exact: true }).fill('kairo@kurio.test')
    await page.getByLabel('Senha').fill('kurio123')
    await page.getByRole('form', { name: 'Entrar' }).getByRole('button', { name: 'Entrar' }).click()

    await expect(page).toHaveURL(/\/checkout/)
    await expect(page.getByRole('heading', { name: 'Finalizar compra' })).toBeVisible()
    await expect(page.getByText('Violet Nomad #314').first()).toBeVisible()
  })

  test('compra completa com cupom até a confirmação do pedido', async ({ app: page }) => {
    await login(page)
    await addToCartFromDetail(page, 'nft_314') // 0.62 ETH
    await page.goto('/cart')
    await page.getByLabel('Cupom de desconto').fill('VALID10')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText('10% off')).toBeVisible()

    await page.getByRole('link', { name: 'Finalizar compra' }).click()
    await expect(page).toHaveURL(/\/checkout/)

    const summary = page.getByRole('complementary', { name: 'Resumo do pagamento' })
    await expect(summary.getByText('Taxa de serviço')).toBeVisible()
    await expect(summary.getByText('Desconto (VALID10)')).toBeVisible()
    await expect(summary.getByText(/Cotação válida por/)).toBeVisible()
    await expect(page.getByRole('radio', { name: /Main Wallet/ })).toBeChecked()

    await confirm(page).click()

    await expect(page).toHaveURL(/\/orders\/order_/)
    await expect(page.getByText('Confirmação do pedido')).toBeVisible()
    await expect(page.getByText('Violet Nomad #314').first()).toBeVisible()

    // pending → processing → completed via socket
    await expect(page.getByRole('heading', { name: 'Compra concluída' })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('Hash da transação')).toBeVisible()
    await expect(page.getByText('NFTs transferidos')).toBeVisible()

    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 0 itens')
    await page.goto('/nfts/nft_314')
    await expect(page.getByRole('button', { name: 'Indisponível' })).toBeDisabled()
    await expect(page.getByText('Vendido').first()).toBeVisible()
  })

  test('pedido concluído continua acessível por deep link após reload', async ({ app: page }) => {
    await login(page)
    await addToCartFromDetail(page, 'nft_021')
    await page.goto('/checkout')
    await confirm(page).click()
    await expect(page).toHaveURL(/\/orders\/order_/)
    const url = page.url()

    await page.goto(url)
    await expect(page.getByText('Confirmação do pedido')).toBeVisible()
    await expect(page.getByText('Crimson Drift #021').first()).toBeVisible()
  })

  test('pedido inexistente mostra 404 amigável', async ({ app: page }) => {
    await login(page)
    await page.goto('/orders/order_nao_existe')
    await expect(page.getByText('Pedido não encontrado')).toBeVisible()
  })

  test('falha de pagamento mostra erro e permite tentar de novo', async ({ app: page }) => {
    await login(page)
    await addToCartFromDetail(page, 'nft_314')
    await page.goto('/checkout')
    await expect(confirm(page)).toBeEnabled()

    await mock(page, 'applyScenario', 'paymentFail')
    await confirm(page).click()

    await expect(page.getByRole('alert').filter({ hasText: 'O pagamento foi recusado pela rede' })).toBeVisible()
    await expect(page).toHaveURL(/\/checkout/)

    await mock(page, 'applyScenario', 'default')
    await confirm(page).click()
    await expect(page).toHaveURL(/\/orders\/order_/)
  })

  test('mudança de preço no checkout gera nova cotação e exige reconfirmar', async ({ app: page }) => {
    await login(page)
    await addToCartFromDetail(page, 'nft_314') // 0.62 -> 0.682
    await page.goto('/checkout')
    await expect(confirm(page)).toBeEnabled()

    await mock(page, 'applyScenario', 'priceChange')
    await confirm(page).click()

    await expect(page.getByText('Os preços mudaram desde a cotação. Revise e confirme novamente.').first()).toBeVisible()
    await expect(page).toHaveURL(/\/checkout/)
    await expect(page.getByText('1 × 0.682 ETH')).toBeVisible()

    await expect(confirm(page)).toBeEnabled()
    await confirm(page).click()
    await expect(page).toHaveURL(/\/orders\/order_/)
  })

  test('saldo insuficiente bloqueia a confirmação', async ({ app: page }) => {
    await login(page, LOW_BALANCE) // 0.5 ETH
    await addToCartFromDetail(page, 'nft_042') // 2.45 ETH
    await page.goto('/checkout')

    await expect(page.getByText(/Saldo insuficiente em Leo Wallet/)).toBeVisible()
    await expect(confirm(page)).toBeDisabled()
  })

  test('trocar de carteira com saldo suficiente libera o pagamento', async ({ app: page }) => {
    await login(page)
    await addToCartFromDetail(page, 'nft_088') // 4.8 ETH (+ fees) fits in Main (12.5) and Polygon (3.2)? no: Polygon has 3.2
    await page.goto('/checkout')

    await page.getByRole('radio', { name: /Polygon Stash/ }).click()
    await expect(page.getByText(/Saldo insuficiente em Polygon Stash/)).toBeVisible()
    await expect(confirm(page)).toBeDisabled()

    await page.getByRole('radio', { name: /Main Wallet/ }).click()
    await expect(confirm(page)).toBeEnabled()
  })

  test('carrinho vazio no checkout mostra "Nada para pagar"', async ({ app: page }) => {
    await login(page)
    await page.goto('/checkout')
    await expect(page.getByText('Nada para pagar')).toBeVisible()
  })

  test('sem carteiras conectadas o checkout orienta a conectar uma', async ({ app: page }) => {
    await login(page)
    await page.goto('/account/wallets')
    for (const label of ['Main Wallet', 'Polygon Stash']) {
      await page.getByRole('button', { name: `Desconectar ${label}` }).click()
      await expect(page.getByText(label)).toHaveCount(0)
    }
    await addToCartFromDetail(page, 'nft_314')
    await page.goto('/checkout')
    await expect(page.getByText('Nenhuma carteira conectada').first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Conectar carteira' })).toBeVisible()
  })
})
