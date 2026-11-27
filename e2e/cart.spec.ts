import { addToCartFromDetail, cartLink, expect, login, nftCard, test } from './fixtures'

test.describe('Carrinho', () => {
  test('adiciona pelo card do catálogo e atualiza o contador do cabeçalho', async ({ app: page }) => {
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 0 itens')

    await nftCard(page, 'Solar Nomad #466').getByRole('button', { name: 'Adicionar Solar Nomad #466 ao carrinho' }).click()
    await expect(page.getByText('Solar Nomad #466 adicionado ao carrinho.')).toBeVisible()
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 1 item')

    // same NFT again — notice, no duplicate
    await nftCard(page, 'Solar Nomad #466').getByRole('button', { name: 'Solar Nomad #466 já está no carrinho' }).click()
    await expect(page.getByText('Este NFT já está no seu carrinho.').first()).toBeVisible()
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 1 item')
  })

  test('carrinho vazio mostra estado vazio com atalho para o catálogo', async ({ app: page }) => {
    await page.goto('/cart')
    await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
    await page.getByRole('link', { name: 'Explorar NFTs' }).click()
    await expect(page).toHaveURL(/\/$/)
  })

  test('altera quantidade e recalcula subtotal e total', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_009')
    await page.goto('/cart')

    const summary = page.getByRole('complementary', { name: 'Resumo do pedido' })
    await expect(summary.getByText('0.85 ETH').first()).toBeVisible()

    await page.getByRole('button', { name: 'Aumentar', exact: true }).click()
    await expect(summary.getByText('1.70 ETH').first()).toBeVisible()

    await page.getByRole('button', { name: 'Aumentar', exact: true }).click()
    await expect(summary.getByText('2.55 ETH').first()).toBeVisible()
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 3 itens')

    await page.getByRole('button', { name: 'Diminuir', exact: true }).click()
    await expect(summary.getByText('1.70 ETH').first()).toBeVisible()
  })

  test('limita a quantidade a 5 por item', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_377')
    await page.goto('/cart')
    const plus = page.getByRole('button', { name: 'Aumentar', exact: true })
    for (let i = 2; i <= 5; i++) {
      await plus.click()
      await expect(cartLink(page)).toHaveAccessibleName(`Carrinho, ${i} itens`)
    }
    await expect(plus).toBeDisabled()
  })

  test('remove o item e volta ao estado vazio', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_009')
    await page.goto('/cart')
    await page.getByRole('button', { name: 'Remover', exact: true }).click()
    await expect(page.getByText('Sage Nomad #009 removido do carrinho.')).toBeVisible()
    await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
  })

  test('cupom VALID10 aplica 10% de desconto e pode ser removido', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_042') // 2.45 ETH
    await page.goto('/cart')

    await page.getByLabel('Cupom de desconto').fill('valid10')
    await page.getByRole('button', { name: 'Aplicar' }).click()

    const summary = page.getByRole('complementary', { name: 'Resumo do pedido' })
    await expect(summary.getByText('VALID10')).toBeVisible()
    await expect(summary.getByText('10% off')).toBeVisible()
    await expect(summary.getByText('− 0.245 ETH')).toBeVisible()
    await expect(summary.getByText('2.205 ETH')).toBeVisible()

    await page.getByRole('button', { name: 'Remover cupom' }).click()
    await expect(summary.getByText('Desconto', { exact: true })).toHaveCount(0)
    await expect(page.getByLabel('Cupom de desconto')).toBeVisible()
  })

  test('cupom inexistente e campo vazio mostram erro', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_009')
    await page.goto('/cart')

    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Digite um código de cupom.' })).toBeVisible()

    await page.getByLabel('Cupom de desconto').fill('NAOEXISTE')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Cupom inválido.' })).toBeVisible()
  })

  test('cenário couponExpired recusa VALID10', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_009')
    await page.goto('/cart?scenario=couponExpired')
    await expect(page.getByText('Sage Nomad #009').first()).toBeVisible()

    await page.getByLabel('Cupom de desconto').fill('VALID10')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Este cupom expirou.' })).toBeVisible()
  })

  test('carrinho de visitante persiste após reload (com cupom)', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_314')
    await page.goto('/cart')
    await page.getByLabel('Cupom de desconto').fill('VALID10')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText('10% off')).toBeVisible()

    await page.reload()
    await expect(page.getByText('Violet Nomad #314').first()).toBeVisible()
    await expect(page.getByText('10% off')).toBeVisible()
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 1 item')
  })

  test('carrinho do visitante é mesclado à conta ao entrar', async ({ app: page }) => {
    await addToCartFromDetail(page, 'nft_314')
    await login(page)

    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 1 item')
    await page.goto('/cart')
    await expect(page.getByText('Violet Nomad #314').first()).toBeVisible()
  })

  test('"Comprar" no detalhe adiciona e vai direto ao checkout', async ({ app: page }) => {
    await login(page)
    await page.goto('/nfts/nft_314')
    await page.getByRole('button', { name: 'Comprar', exact: true }).click()
    await expect(page).toHaveURL(/\/checkout/)
    await expect(page.getByRole('heading', { name: 'Finalizar compra' })).toBeVisible()
  })
})
