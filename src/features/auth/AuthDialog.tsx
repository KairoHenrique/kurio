import { useSearch } from '@tanstack/react-router'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { LoginForm, RegisterForm } from './AuthForms'
import { useAuthDialog } from './use-auth-dialog'

export function AuthDialog() {
  const { auth } = useSearch({ strict: false }) as { auth?: 'login' | 'register' }
  const { open, close } = useAuthDialog()

  return (
    <Dialog open={auth === 'login' || auth === 'register'} onOpenChange={(next) => !next && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{auth === 'register' ? 'Criar conta' : 'Entrar'}</DialogTitle>
          <DialogDescription>
            {auth === 'register'
              ? 'Crie sua conta para favoritar, comprar e conectar suas carteiras.'
              : 'Acesse sua conta Kurio para continuar.'}
          </DialogDescription>
        </DialogHeader>
        {auth === 'register' ? (
          <RegisterForm onSuccess={close} onSwitch={() => open('login')} />
        ) : (
          <LoginForm onSuccess={close} onSwitch={() => open('register')} />
        )}
      </DialogContent>
    </Dialog>
  )
}
