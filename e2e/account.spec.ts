import { expect, login, test } from './fixtures'

test.describe('Perfil', () => {
  test.beforeEach(async ({ app: page }) => {
    await login(page)
    await page.goto('/account/profile')
    await expect(page.getByRole('heading', { name: 'Meu perfil' })).toBeVisible()
  })

  test('mostra os dados atuais e mantém salvar desabilitado até editar', async ({ app: page }) => {
    await expect(page.getByLabel('Nome')).toHaveValue('Kairo')
    await expect(page.getByLabel('Usuário')).toHaveValue('kairo')
    await expect(page.locator('#p-email')).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Salvar alterações' })).toBeDisabled()
  })

  test('edita nome, bio e localização e reflete no menu da conta', async ({ app: page }) => {
    await page.getByLabel('Nome').fill('Kairo Henrique')
    await page.getByLabel('Localização').fill('Recife, BR')
    await page.getByLabel('Bio').fill('Colecionadora de NFTs.')
    await page.getByRole('button', { name: 'Salvar alterações' }).click()

    await expect(page.getByText('Perfil atualizado.')).toBeVisible()
    await expect(page.getByRole('complementary', { name: 'Menu da conta' }).getByText('Kairo Henrique')).toBeVisible()

    await page.reload()
    await expect(page.getByLabel('Nome')).toHaveValue('Kairo Henrique')
    await expect(page.getByLabel('Localização')).toHaveValue('Recife, BR')
    await expect(page.getByLabel('Bio')).toHaveValue('Colecionadora de NFTs.')
  })

  test('valida nome e usuário no cliente', async ({ app: page }) => {
    await page.getByLabel('Nome').fill('A')
    await page.getByLabel('Usuário').fill('X Y')
    await page.getByRole('button', { name: 'Salvar alterações' }).click()

    await expect(page.getByText('Use entre 2 e 40 caracteres.')).toBeVisible()
    await expect(page.getByText('Use 3-20 letras minúsculas, números ou _.')).toBeVisible()
  })

  test('usuário já em uso é rejeitado pelo servidor', async ({ app: page }) => {
    await page.getByLabel('Usuário').fill('leocosta')
    await page.getByRole('button', { name: 'Salvar alterações' }).click()
    await expect(page.getByText('Este nome de usuário já está em uso.').first()).toBeVisible()
  })

  test('navega entre Perfil e Carteiras', async ({ app: page }) => {
    await page.getByRole('navigation', { name: 'Conta' }).getByRole('link', { name: 'Carteiras' }).click()
    await expect(page).toHaveURL(/\/account\/wallets/)
    await expect(page.getByRole('heading', { name: 'Carteiras' })).toBeVisible()
  })

  test('altera a senha com validação e senha atual errada', async ({ app: page }) => {
    const form = page.getByRole('form', { name: 'Alterar senha' })
    await form.getByLabel('Senha atual').fill('errada')
    await form.getByLabel('Nova senha', { exact: true }).fill('nova123')
    await form.getByLabel('Confirmar nova senha').fill('nova123')
    await form.getByRole('button', { name: 'Alterar senha' }).click()
    await expect(page.getByText(/senha atual|incorreta|credenciais/i).first()).toBeVisible()

    await form.getByLabel('Senha atual').fill('kurio123')
    await form.getByLabel('Nova senha', { exact: true }).fill('kurio999')
    await form.getByLabel('Confirmar nova senha').fill('kurio999')
    await form.getByRole('button', { name: 'Alterar senha' }).click()
    await expect(page.getByText('Senha alterada.')).toBeVisible()

    // only drop the session — clearing all storage would reset the mock store (and the new password)
    await page.evaluate(() => localStorage.removeItem('kurio_token'))
    await login(page, { email: 'kairo@kurio.test', password: 'kurio999' })
  })

  test('mostra controles de avatar', async ({ app: page }) => {
    await expect(page.getByLabel('Avatar')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Trocar foto' })).toBeVisible()
  })
})

test.describe('Carteiras', () => {
  const ADDRESS = '0xAbCdEf0123456789aBcDeF0123456789AbCdEf01'

  test.beforeEach(async ({ app: page }) => {
    await login(page)
    await page.goto('/account/wallets')
    await expect(page.getByRole('heading', { name: 'Carteiras' })).toBeVisible()
  })

  test('lista as carteiras da conta demo', async ({ app: page }) => {
    await expect(page.getByText('Main Wallet')).toBeVisible()
    await expect(page.getByText('Polygon Stash')).toBeVisible()
    await expect(page.getByText('12.50 ETH')).toBeVisible()
  })

  test('conecta uma nova carteira', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Conectar carteira' }).click()
    const dialog = page.getByRole('dialog', { name: 'Conectar carteira' })

    await dialog.getByLabel('Nome').fill('Cofre')
    await dialog.getByLabel('Endereço').fill(ADDRESS)
    await dialog.getByRole('button', { name: 'Conectar carteira' }).click()

    await expect(page.getByText('Carteira conectada.')).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(page.getByText('Cofre', { exact: true })).toBeVisible()
    await expect(page.getByText(ADDRESS)).toBeVisible()
  })

  test('valida nome e endereço da carteira', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Conectar carteira' }).click()
    const dialog = page.getByRole('dialog', { name: 'Conectar carteira' })

    await dialog.getByRole('button', { name: 'Conectar carteira' }).click()
    await expect(dialog.getByText('Dê um nome à carteira.')).toBeVisible()
    await expect(dialog.getByText(/Endereço inválido/)).toBeVisible()

    await dialog.getByLabel('Nome').fill('Cofre')
    await dialog.getByLabel('Endereço').fill('0x123')
    await dialog.getByRole('button', { name: 'Conectar carteira' }).click()
    await expect(dialog.getByText(/Endereço inválido/)).toBeVisible()
  })

  test('endereço duplicado é recusado', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Conectar carteira' }).click()
    const dialog = page.getByRole('dialog', { name: 'Conectar carteira' })
    await dialog.getByLabel('Nome').fill('Duplicada')
    await dialog.getByLabel('Endereço').fill('0x71C7656EC7ab88b098defB751B7401B5f6d8976F')
    await dialog.getByRole('button', { name: 'Conectar carteira' }).click()

    await expect(dialog.getByText('Esta carteira já está conectada.')).toBeVisible()
  })

  test('define outra carteira como padrão', async ({ app: page }) => {
    const polygon = page.getByRole('listitem').filter({ hasText: 'Polygon Stash' })
    await polygon.getByRole('button', { name: 'Tornar padrão' }).click()

    await expect(page.getByText('Polygon Stash agora é a carteira padrão.')).toBeVisible()
    await expect(polygon.getByText('Padrão', { exact: true })).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Main Wallet' }).getByText('Padrão', { exact: true })).toHaveCount(0)
  })

  test('desconecta uma carteira', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Desconectar Polygon Stash' }).click()
    await expect(page.getByText('Carteira desconectada.')).toBeVisible()
    await expect(page.getByText('Polygon Stash')).toHaveCount(0)
    await expect(page.getByText('Main Wallet')).toBeVisible()
  })
})
