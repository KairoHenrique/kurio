import { expect, login, mock, nftCard, test } from './fixtures'

const NAME = 'Mint Ape #005'

test.describe('Favoritos', () => {
  test('visitante é convidado a entrar ao favoritar', async ({ app: page }) => {
    await nftCard(page, NAME).getByRole('button', { name: `Favoritar ${NAME}` }).click()

    await expect(page.getByRole('dialog', { name: 'Entrar' })).toBeVisible()
    await expect(page).toHaveURL(/auth=login/)
  })

  test('favoritar é otimista: reflete na hora, mesmo com servidor lento', async ({ app: page }) => {
    await login(page)
    await page.goto('/')
    await expect(nftCard(page, NAME)).toBeVisible()
    await mock(page, 'setConditions', { latencyMs: 4000, jitterMs: 0 })

    const card = nftCard(page, NAME)
    await card.getByRole('button', { name: `Favoritar ${NAME}` }).click()

    // optimistic — UI flips before the slow response
    await expect(card.getByRole('button', { name: `Remover ${NAME} dos favoritos` })).toHaveAttribute('aria-pressed', 'true', {
      timeout: 1500,
    })
    await mock(page, 'setConditions', { latencyMs: 0, jitterMs: 0 })
  })

  test('favorito persiste no reload e pode ser removido', async ({ app: page }) => {
    await login(page)
    await page.goto('/')
    const card = nftCard(page, NAME)
    await card.getByRole('button', { name: `Favoritar ${NAME}` }).click()
    await expect(page.getByText('Adicionado aos favoritos.')).toBeVisible()

    await page.reload()
    const pressed = nftCard(page, NAME).getByRole('button', { name: `Remover ${NAME} dos favoritos` })
    await expect(pressed).toHaveAttribute('aria-pressed', 'true')

    await pressed.click()
    await expect(nftCard(page, NAME).getByRole('button', { name: `Favoritar ${NAME}` })).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByText('Removido dos favoritos.')).toBeVisible()
  })

  test('falha do servidor desfaz a atualização otimista', async ({ app: page }) => {
    await login(page)
    await page.goto('/')
    await expect(nftCard(page, NAME)).toBeVisible()
    await mock(page, 'setConditions', { forcedStatus: 500, latencyMs: 0, jitterMs: 0 })

    const card = nftCard(page, NAME)
    await card.getByRole('button', { name: `Favoritar ${NAME}` }).click()

    await expect(page.getByText('Algo deu errado do nosso lado. Tente novamente.').first()).toBeVisible()
    await expect(card.getByRole('button', { name: `Favoritar ${NAME}` })).toHaveAttribute('aria-pressed', 'false')
  })

  test('botão Favoritar do detalhe alterna o estado', async ({ app: page }) => {
    await login(page)
    await page.goto('/nfts/nft_009')
    await page.getByRole('button', { name: 'Favoritar', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Favoritado' })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Favoritado' }).click()
    await expect(page.getByRole('button', { name: 'Favoritar', exact: true })).toHaveAttribute('aria-pressed', 'false')
  })
})
