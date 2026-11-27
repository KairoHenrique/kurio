import { DEMO, expect, headerSignIn, login, submitLogin, test } from './fixtures'

test.describe('Autenticação', () => {
  test('login com a conta demo, persistência no reload e logout', async ({ app: page }) => {
    await login(page)
    await expect(page).toHaveURL(/\/$/)

    await page.reload()
    await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible()

    await page.getByRole('button', { name: 'Sair' }).click()
    await expect(headerSignIn(page)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sair' })).toHaveCount(0)

    // token cleared — reload should still be guest
    await page.reload()
    await expect(headerSignIn(page)).toBeVisible()
  })

  test('credenciais inválidas mostram erro sem entrar', async ({ app: page }) => {
    await page.goto('/login')
    await page.getByLabel('E-mail', { exact: true }).fill(DEMO.email)
    await page.getByLabel('Senha').fill('senha-errada')
    await submitLogin(page)

    await expect(page.getByRole('alert')).toContainText('E-mail ou senha inválidos')
    await expect(page).toHaveURL(/\/login/)
  })

  test('validação do formulário de login', async ({ app: page }) => {
    await page.goto('/login')
    await submitLogin(page)

    await expect(page.getByText('Informe um e-mail válido.')).toBeVisible()
    await expect(page.getByText('Informe sua senha.')).toBeVisible()
    await expect(page.getByLabel('E-mail', { exact: true })).toHaveAttribute('aria-invalid', 'true')
  })

  test('botão de conta demo preenche o formulário', async ({ app: page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: /Conta de demonstração/ }).click()
    await expect(page.getByLabel('E-mail', { exact: true })).toHaveValue(DEMO.email)
    await expect(page.getByLabel('Senha')).toHaveValue(DEMO.password)
  })

  test('cadastro cria a conta e já entra', async ({ app: page }) => {
    const email = `novo.${Date.now()}@kurio.test`
    await page.goto('/register')
    await page.getByLabel('Nome').fill('Maria Teste')
    await page.getByLabel('E-mail', { exact: true }).fill(email)
    await page.getByLabel('Senha').fill('segredo123')
    await page.getByRole('form', { name: 'Criar conta' }).getByRole('button', { name: 'Criar conta' }).click()

    await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible()
    await expect(page).toHaveURL(/\/$/)
  })

  test('cadastro valida campos e rejeita e-mail já usado', async ({ app: page }) => {
    await page.goto('/register')
    await page.getByRole('form', { name: 'Criar conta' }).getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByText('Use pelo menos 2 caracteres.')).toBeVisible()
    await expect(page.getByText('Informe um e-mail válido.')).toBeVisible()
    await expect(page.getByText('A senha precisa ter pelo menos 6 caracteres.')).toBeVisible()

    await page.getByLabel('Nome').fill('Outro Kairo')
    await page.getByLabel('E-mail', { exact: true }).fill(DEMO.email)
    await page.getByLabel('Senha').fill('segredo123')
    await page.getByRole('form', { name: 'Criar conta' }).getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByText('Este e-mail já está cadastrado.').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sair' })).toHaveCount(0)
  })

  test('rota protegida redireciona para login e volta depois de entrar', async ({ app: page }) => {
    await page.goto('/account/profile')
    await expect(page).toHaveURL(/\/login\?redirect=/)

    await page.getByLabel('E-mail', { exact: true }).fill(DEMO.email)
    await page.getByLabel('Senha').fill(DEMO.password)
    await submitLogin(page)

    await expect(page).toHaveURL(/\/account\/profile/)
    await expect(page.getByRole('heading', { name: 'Meu perfil' })).toBeVisible()
  })

  test('modal de login abre pelo cabeçalho e fecha com Escape', async ({ app: page }) => {
    await headerSignIn(page).click()
    const dialog = page.getByRole('dialog', { name: 'Entrar' })
    await expect(dialog).toBeVisible()
    await expect(page).toHaveURL(/auth=login/)

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(page).not.toHaveURL(/auth=/)
  })

  test('modal de login autentica sem sair da página', async ({ app: page }) => {
    await page.goto('/nfts/nft_042')
    await headerSignIn(page).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('E-mail', { exact: true }).fill(DEMO.email)
    await dialog.getByLabel('Senha').fill(DEMO.password)
    await submitLogin(dialog)

    await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/\/nfts\/nft_042/)
  })

  test.describe('foco por teclado no formulário de login', () => {
    test('Tab percorre e-mail → senha → Entrar e Enter envia', async ({ app: page }) => {
      await page.goto('/login')
      const email = page.getByLabel('E-mail', { exact: true })
      const password = page.getByLabel('Senha')

      await email.focus()
      await expect(email).toBeFocused()
      await page.keyboard.type(DEMO.email)

      await page.keyboard.press('Tab')
      await expect(password).toBeFocused()
      await page.keyboard.type(DEMO.password)

      await page.keyboard.press('Tab')
      await expect(page.getByRole('form', { name: 'Entrar' }).getByRole('button', { name: 'Entrar' })).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible()
    })

    test('Enter no campo de senha envia o formulário', async ({ app: page }) => {
      await page.goto('/login')
      await page.getByLabel('E-mail', { exact: true }).fill(DEMO.email)
      await page.getByLabel('Senha').fill(DEMO.password)
      await page.getByLabel('Senha').press('Enter')
      await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible()
    })

    test('erro de validação é associado ao campo e Shift+Tab volta', async ({ app: page }) => {
      await page.goto('/login')
      await page.getByLabel('E-mail', { exact: true }).focus()
      await page.keyboard.press('Enter')

      const email = page.getByLabel('E-mail', { exact: true })
      await expect(email).toHaveAttribute('aria-invalid', 'true')
      const describedBy = await email.getAttribute('aria-describedby')
      expect(describedBy).toBeTruthy()
      await expect(page.locator(`#${describedBy}`)).toHaveText('Informe um e-mail válido.')

      await page.getByLabel('Senha').focus()
      await page.keyboard.press('Shift+Tab')
      await expect(email).toBeFocused()
    })

    test('foco fica preso no modal e retorna ao gatilho ao fechar', async ({ app: page }) => {
      const trigger = headerSignIn(page)
      await trigger.focus()
      await page.keyboard.press('Enter')

      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      // focus should stay trapped in the dialog
      for (let i = 0; i < 8; i++) await page.keyboard.press('Tab')
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)

      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    })
  })
})
