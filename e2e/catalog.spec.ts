import { catalogCards, expect, openFilters, test } from './fixtures'

test.describe('Catálogo', () => {
  test('lista a primeira página com paginação', async ({ app: page }) => {
    await expect(catalogCards(page)).toHaveCount(9)
    await expect(page.getByText('14 NFTs encontrados')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Paginação' })).toBeVisible()
  })

  test('busca pelo cabeçalho atualiza a URL e filtra', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Buscar', exact: true }).click()
    await page.getByRole('searchbox', { name: 'Buscar' }).or(page.getByLabel('Buscar', { exact: true })).fill('Nomad')
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL(/[?&]q=Nomad/)
    await expect(page.getByText('3 NFTs encontrados')).toBeVisible()
    await expect(catalogCards(page)).toHaveCount(3)
    await expect(page.getByText('Busca: Nomad')).toBeVisible()
  })

  test('busca sem resultado mostra estado vazio e limpa filtros', async ({ app: page }) => {
    await page.goto('/mercado?q=zzzz-nada')
    await expect(page.getByText('Nenhum NFT encontrado')).toBeVisible()

    await page.getByRole('button', { name: 'Limpar filtros' }).first().click()
    await expect(catalogCards(page)).toHaveCount(9)
    await expect(page).not.toHaveURL(/q=/)
  })

  test('filtro por coleção e botão voltar do navegador', async ({ app: page }) => {
    await openFilters(page)
    await page.getByRole('checkbox', { name: 'Kurio Apes' }).click()

    await expect(page).toHaveURL(/collection=kurio-apes/)
    await expect(page.getByText('5 NFTs encontrados')).toBeVisible()
    await expect(catalogCards(page)).toHaveCount(5)

    await page.goBack()
    await expect(page).not.toHaveURL(/collection=/)
    await expect(page.getByText('14 NFTs encontrados')).toBeVisible()
    await expect(catalogCards(page)).toHaveCount(9)

    await page.goForward()
    await expect(page.getByText('5 NFTs encontrados')).toBeVisible()
  })

  test('filtro por rede', async ({ app: page }) => {
    await openFilters(page)
    await page.getByRole('radio', { name: 'Solana' }).click()

    await expect(page).toHaveURL(/network=solana/)
    await expect(page.getByText('4 NFTs encontrados')).toBeVisible()
    for (const name of ['Cosmic Bloom #118', 'Crimson Drift #021', 'Solar Nomad #466', 'Ember Bloom #899']) {
      await expect(page.locator('#catalogo article').getByRole('heading', { name })).toBeVisible()
    }
  })

  test('filtros combinados via URL e remoção por chip', async ({ app: page }) => {
    await page.goto('/?collection=kurio-apes&network=ethereum')
    await expect(page.getByText('4 NFTs encontrados')).toBeVisible()

    await page.getByRole('button', { name: /Remover filtro Ethereum/ }).click()
    await expect(page.getByText('5 NFTs encontrados')).toBeVisible()
    await expect(page).not.toHaveURL(/network=/)
  })

  test('ordenação por menor preço', async ({ app: page }) => {
    await page.getByRole('combobox', { name: /Ordenar por/ }).click()
    await page.getByRole('option', { name: 'Menor preço' }).click()

    await expect(page).toHaveURL(/sort=price_asc/)
    await expect(catalogCards(page).first().getByRole('heading')).toHaveText('Ember Bloom #899')

    await page.getByRole('combobox', { name: /Ordenar por/ }).click()
    await page.getByRole('option', { name: 'Maior preço' }).click()
    await expect(catalogCards(page).first().getByRole('heading')).toHaveText('Ivory Baron #088')
  })

  test('paginação preserva a página na URL e no voltar', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Página 2' }).click()

    await expect(page).toHaveURL(/page=2/)
    await expect(catalogCards(page)).toHaveCount(5)

    await page.goBack()
    await expect(page).not.toHaveURL(/page=2/)
    await expect(catalogCards(page)).toHaveCount(9)
  })

  test('deep link com filtros, ordenação e página restaura o estado', async ({ app: page }) => {
    await page.goto('/mercado?sort=price_desc&page=2')
    await expect(catalogCards(page)).toHaveCount(5)
    await expect(page.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page')
    await expect(catalogCards(page).first().getByRole('heading')).not.toHaveText('Ivory Baron #088')
  })

  test('abas Novos e Em alta', async ({ app: page }) => {
    await page.getByRole('tab', { name: 'Em alta' }).click()
    await expect(page).toHaveURL(/tab=em-alta/)
    await expect(catalogCards(page).first().getByRole('heading')).toHaveText('Ivory Baron #088')

    await page.getByRole('tab', { name: 'Novos' }).click()
    await expect(page).toHaveURL(/tab=novos/)
    // reserved NFTs are hidden from "Novos"
    await expect(page.getByText('13 NFTs encontrados')).toBeVisible()
  })
})
