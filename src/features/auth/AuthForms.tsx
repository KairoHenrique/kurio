import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { errorMessage, fieldErrorsOf } from '@/shared/lib/errors'
import { useSignIn, useSignUp } from './api'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const DEMO = { email: 'kairo@kurio.test', password: 'kurio123' }

type Errors = Record<string, string>

interface FormProps {
  onSuccess: () => void
  onSwitch?: () => void
}

export function LoginForm({ onSuccess, onSwitch }: FormProps) {
  const signIn = useSignIn()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: Errors = {}
    if (!EMAIL_RE.test(email.trim())) next.email = 'Informe um e-mail válido.'
    if (!password) next.password = 'Informe sua senha.'
    setErrors(next)
    setFormError(null)
    if (Object.keys(next).length > 0) return

    signIn.mutate(
      { email: email.trim(), password },
      {
        onSuccess: (session) => {
          toast.success(`Bem-vindo de volta, ${session.user.displayName}!`)
          onSuccess()
        },
        onError: (error) => {
          const server = fieldErrorsOf(error)
          if (Object.keys(server).length > 0) setErrors(server)
          setFormError(errorMessage(error))
        },
      },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4" aria-label="Entrar">
      <Field id="login-email" label="E-mail" error={errors.email}>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
        />
      </Field>
      <Field id="login-password" label="Senha" error={errors.password}>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          placeholder="Sua senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? 'login-password-error' : undefined}
        />
      </Field>

      {formError && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {formError}
        </p>
      )}

      <Button type="submit" disabled={signIn.isPending} className="w-full">
        {signIn.isPending && <Loader2 className="animate-spin" />}
        Entrar
      </Button>

      <button
        type="button"
        onClick={() => {
          setEmail(DEMO.email)
          setPassword(DEMO.password)
          setErrors({})
        }}
        className="rounded-md border border-dashed border-border-strong px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
      >
        Conta de demonstração: <span className="text-accent">{DEMO.email}</span> / {DEMO.password}
        <span className="block text-[10px] uppercase tracking-widest">Clique para preencher</span>
      </button>

      {onSwitch && (
        <p className="text-center text-xs text-muted-foreground">
          Novo por aqui?{' '}
          <button type="button" onClick={onSwitch} className="text-accent underline-offset-4 hover:underline">
            Criar conta
          </button>
        </p>
      )}
    </form>
  )
}

export function RegisterForm({ onSuccess, onSwitch }: FormProps) {
  const signUp = useSignUp()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: Errors = {}
    const name = displayName.trim()
    if (name.length < 2) next.displayName = 'Use pelo menos 2 caracteres.'
    else if (name.length > 40) next.displayName = 'Use no máximo 40 caracteres.'
    if (!EMAIL_RE.test(email.trim())) next.email = 'Informe um e-mail válido.'
    if (password.length < 6) next.password = 'A senha precisa ter pelo menos 6 caracteres.'
    setErrors(next)
    setFormError(null)
    if (Object.keys(next).length > 0) return

    signUp.mutate(
      { displayName: name, email: email.trim(), password },
      {
        onSuccess: (session) => {
          toast.success(`Conta criada. Olá, ${session.user.displayName}!`)
          onSuccess()
        },
        onError: (error) => {
          const server = fieldErrorsOf(error)
          if (server.email) server.email = errorMessage(error)
          setErrors(server)
          setFormError(errorMessage(error))
        },
      },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4" aria-label="Criar conta">
      <Field id="register-name" label="Nome" error={errors.displayName}>
        <Input
          id="register-name"
          autoComplete="name"
          placeholder="Seu nome"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          aria-invalid={!!errors.displayName}
        />
      </Field>
      <Field id="register-email" label="E-mail" error={errors.email}>
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!errors.email}
        />
      </Field>
      <Field id="register-password" label="Senha" error={errors.password} hint="Mínimo de 6 caracteres.">
        <Input
          id="register-password"
          type="password"
          autoComplete="new-password"
          placeholder="Sua senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={!!errors.password}
        />
      </Field>

      {formError && !errors.email && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {formError}
        </p>
      )}

      <Button type="submit" disabled={signUp.isPending} className="w-full">
        {signUp.isPending && <Loader2 className="animate-spin" />}
        Criar conta
      </Button>

      {onSwitch && (
        <p className="text-center text-xs text-muted-foreground">
          Já tem conta?{' '}
          <button type="button" onClick={onSwitch} className="text-accent underline-offset-4 hover:underline">
            Entrar
          </button>
        </p>
      )}
    </form>
  )
}
