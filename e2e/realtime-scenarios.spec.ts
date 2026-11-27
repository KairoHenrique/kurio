import { catalogCards, expect, login, mock, nftCard, test } from './fixtures'

test.describe('Tempo real (nft.updated)', () => {
  test('visitante recebe atualização de preço no catálogo', async ({ app: page }) => {
    await expect(nftCard(page, 'Ivory Baron #088').getByText('4.80 ETH')).toBeVisible()
    // wait for guest socket handshake
    await page.waitForTimeout(500)

    await mock(page, 'triggerPriceChange', 'nft_088', '3.33')
    await expect(nftCard(page, 'Ivory Baron #088').getByText('3.33 ETH')).toBeVisible()
  })

  test('detalhe atualiza o preço e o status ao vivo', async ({ app: page }) => {
    await page.goto('/nfts/nft_009')
    await expect(page.getByRole('heading', { level: 1, name: 'Sage Nomad #009' })).toBeVisible()
    await page.waitForTimeout(500)

    await mock(page, 'triggerPriceChange', 'nft_009', '1.11')
    await expect(page.getByText('1.11 ETH').first()).toBeVisible()

    await mock(page, 'triggerStatusChange', 'nft_009', 'sold')
    await expect(page.getByRole('button', { name: 'Indisponível' })).toBeDisabled()
  })

  test('eventos fora de ordem e duplicados mantêm a versão mais nova', async ({ app: page }) => {
    await page.waitForTimeout(500)
    await mock(page, 'triggerOutOfOrderChange', 'nft_207', '1.0', '2.0')
    await expect(nftCard(page, 'Golden Beat #207').getByText('2.00 ETH')).toBeVisible()
    // older event arrives ~300ms later — must be ignored
    await page.waitForTimeout(800)
    await expect(nftCard(page, 'Golden Beat #207').getByText('2.00 ETH')).toBeVisible()
  })

  test('item no carrinho avisa quando o preço muda', async ({ app: page }) => {
    await login(page)
    await page.goto('/nfts/nft_314')
    await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
    await expect(page.getByRole('button', { name: 'Atualizar carrinho' })).toBeVisible()
    await page.goto('/cart')
    await expect(page.getByText('Violet Nomad #314').first()).toBeVisible()
    await page.waitForTimeout(500)

    await mock(page, 'triggerPriceChange', 'nft_314', '0.9')
    await expect(page.getByText(/Preço mudou · era 0.62 ETH/)).toBeVisible()
  })
})

test.describe('Cenários (?scenario=)', () => {
  test('empty: catálogo vazio', async ({ app: page }) => {
    await page.goto('/?scenario=empty')
    await expect(page.getByText('Nenhum NFT encontrado')).toBeVisible()
    await expect(page.getByText('O catálogo está vazio no momento.')).toBeVisible()
    await expect(catalogCards(page)).toHaveCount(0)
  })

  test('serverError: erro com tentativa de novo que se recupera', async ({ app: page }) => {
    await page.goto('/?scenario=serverError')
    await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível carregar' }).first()).toBeVisible({
      timeout: 20_000,
    })

    await mock(page, 'applyScenario', 'default')
    await page.getByRole('button', { name: 'Tentar novamente' }).first().click()
    await expect(catalogCards(page)).toHaveCount(9)
  })

  test('sessionExpired: sessão derrubada avisa e volta a visitante', async ({ app: page }) => {
    await login(page)
    await mock(page, 'applyScenario', 'sessionExpired')
    await page.goto('/account/profile')

    await expect(page).toHaveURL(/\/login/)
  })

  test('slow: mostra skeletons enquanto carrega', async ({ app: page }) => {
    await mock(page, 'applyScenario', 'slow')
    await page.goto('/')
    await expect(page.getByText('Carregando…')).toBeVisible()
    await expect(catalogCards(page)).toHaveCount(9, { timeout: 20_000 })
  })
})
