import { catalogCards, expect, test } from './fixtures'

test.describe('Detalhe do NFT', () => {
  test('deep link abre o NFT e sobrevive a reload', async ({ app: page }) => {
    await page.goto('/nfts/nft_042')
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
    await expect(page.getByText('2.45 ETH').first()).toBeVisible()
    await expect(page.getByText('Disponível')).toBeVisible()
    await expect(page).toHaveTitle(/Emerald Ape #042/)

    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
  })

  test('card do catálogo leva ao detalhe e o voltar retorna à lista', async ({ app: page }) => {
    await page.locator('#catalogo article').first().getByRole('link', { name: /^Ver / }).click()
    await expect(page).toHaveURL(/\/nfts\/nft_/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL(/\/mercado/)
    await expect(catalogCards(page)).toHaveCount(9)
  })

  test('quantidade no seletor altera o total', async ({ app: page }) => {
    await page.goto('/nfts/nft_009')
    await expect(page.getByRole('heading', { level: 1, name: 'Sage Nomad #009' })).toBeVisible()
    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await expect(page.getByText('Total:')).toContainText('2.55 ETH')
    await expect(page.getByRole('button', { name: 'Diminuir quantidade' })).toBeEnabled()
  })

  test('NFT reservado aparece como indisponível', async ({ app: page }) => {
    await page.goto('/nfts/nft_150')
    await expect(page.getByRole('heading', { level: 1, name: 'Obsidian Ape #150' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Indisponível' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Adicionar ao carrinho' })).toBeDisabled()
  })

  test('NFT inexistente mostra 404 amigável', async ({ app: page }) => {
    await page.goto('/nfts/nft_nao_existe')
    await expect(page.getByText('NFT não encontrado')).toBeVisible()
    await page.getByRole('link', { name: 'Voltar ao catálogo' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(catalogCards(page)).toHaveCount(9)
  })

  test('rota inexistente mostra a página 404', async ({ app: page }) => {
    await page.goto('/uma/rota/que-nao-existe')
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
    await page.getByRole('link', { name: 'Voltar ao início' }).click()
    await expect(page).toHaveURL(/\/$/)
  })
})
