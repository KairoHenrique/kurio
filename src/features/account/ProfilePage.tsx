import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Profile } from '@/domain/schemas'
import { errorMessage, fieldErrorsOf } from '@/shared/lib/errors'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Input, Textarea } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { ErrorState } from '@/shared/ui/state'
import { useProfile, useUpdateProfile } from './api'

const HANDLE_RE = /^[a-z0-9_]{3,20}$/

function ProfileForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile()
  const [displayName, setDisplayName] = useState(profile.displayName)
  const [handle, setHandle] = useState(profile.handle)
  const [bio, setBio] = useState(profile.bio)
  const [location, setLocation] = useState(profile.location ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const dirty =
    displayName.trim() !== profile.displayName ||
    handle.trim() !== profile.handle ||
    bio !== profile.bio ||
    location.trim() !== (profile.location ?? '')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    const name = displayName.trim()
    if (name.length < 2 || name.length > 40) next.displayName = 'Use entre 2 e 40 caracteres.'
    if (!HANDLE_RE.test(handle.trim())) next.handle = 'Use 3-20 letras minúsculas, números ou _.'
    if (bio.length > 280) next.bio = 'Máximo de 280 caracteres.'
    if (location.length > 60) next.location = 'Máximo de 60 caracteres.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    update.mutate(
      {
        version: profile.version,
        displayName: name,
        handle: handle.trim(),
        bio,
        location: location.trim() === '' ? null : location.trim(),
      },
      {
        onSuccess: () => toast.success('Perfil atualizado.'),
        onError: (error) => {
          const server = fieldErrorsOf(error)
          if (server.handle) server.handle = errorMessage(error)
          setErrors(server)
          toast.error(errorMessage(error))
        },
      },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5" aria-label="Editar perfil">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="p-name" label="Nome" error={errors.displayName}>
          <Input id="p-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} aria-invalid={!!errors.displayName} />
        </Field>
        <Field id="p-handle" label="Usuário" error={errors.handle}>
          <Input id="p-handle" value={handle} onChange={(e) => setHandle(e.target.value)} aria-invalid={!!errors.handle} />
        </Field>
      </div>
      <Field id="p-email" label="E-mail" hint="O e-mail não pode ser alterado.">
        <Input id="p-email" value={profile.email} readOnly disabled />
      </Field>
      <Field id="p-location" label="Localização" error={errors.location}>
        <Input id="p-location" value={location} onChange={(e) => setLocation(e.target.value)} aria-invalid={!!errors.location} />
      </Field>
      <Field id="p-bio" label="Bio" error={errors.bio} hint={`${bio.length}/280`}>
        <Textarea id="p-bio" value={bio} onChange={(e) => setBio(e.target.value)} aria-invalid={!!errors.bio} rows={4} />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!dirty || update.isPending}>
          {update.isPending && <Loader2 className="animate-spin" />}
          Salvar alterações
        </Button>
        <p className="text-[11px] text-muted-foreground">Versão do perfil: v{profile.version}</p>
      </div>
    </form>
  )
}

export function ProfilePage() {
  usePageTitle('Meu perfil')
  const { data: profile, isPending, isError, error, refetch } = useProfile()

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-accent">Conta</p>
        <h1 className="text-2xl font-extrabold uppercase tracking-tight">Meu perfil</h1>
      </div>
      <div className="rounded-lg border border-border bg-surface p-6">
        {isPending ? (
          <div className="grid gap-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState error={error} onRetry={() => void refetch()} className="py-6" />
        ) : (
          // remount on version bump so the form picks up fresh server data
          <ProfileForm key={profile.version} profile={profile} />
        )}
      </div>
    </div>
  )
}
