import { useRef, useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Profile } from '@/domain/schemas'
import { errorMessage, fieldErrorsOf } from '@/shared/lib/errors'
import { usePageTitle } from '@/shared/lib/use-page-title'
import { Avatar } from '@/shared/ui/avatar'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Input, Textarea } from '@/shared/ui/input'
import { Separator } from '@/shared/ui/separator'
import { Skeleton } from '@/shared/ui/skeleton'
import { ErrorState } from '@/shared/ui/state'
import { useChangePassword, useProfile, useUpdateProfile } from './api'

const HANDLE_RE = /^[a-z0-9_]{3,20}$/
const AVATAR_SIZE = 128

async function fileToAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_SIZE
  canvas.height = AVATAR_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const scale = Math.max(AVATAR_SIZE / bitmap.width, AVATAR_SIZE / bitmap.height)
  const w = bitmap.width * scale
  const h = bitmap.height * scale
  ctx.drawImage(bitmap, (AVATAR_SIZE - w) / 2, (AVATAR_SIZE - h) / 2, w, h)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}

function AvatarEditor({ profile }: { profile: Profile }) {
  const update = useUpdateProfile()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const saveAvatar = (avatarUrl: string | null) => {
    update.mutate(
      { version: profile.version, avatarUrl },
      {
        onSuccess: () => toast.success(avatarUrl ? 'Avatar atualizado.' : 'Avatar removido.'),
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  }

  const onPick = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Escolha uma imagem (JPG, PNG ou WebP).')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Imagem muito grande (máx. 5 MB).')
      return
    }
    setBusy(true)
    try {
      const dataUrl = await fileToAvatarDataUrl(file)
      saveAvatar(dataUrl)
    } catch {
      toast.error('Não foi possível processar a imagem.')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4" aria-label="Avatar">
      <Avatar name={profile.displayName} src={profile.avatarUrl} className="size-20 text-xl" />
      <div className="grid gap-2">
        <p className="text-xs text-muted-foreground">JPG, PNG ou WebP · redimensionado para 128×128</p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id="p-avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => void onPick(e.target.files?.[0])}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || update.isPending}
            onClick={() => inputRef.current?.click()}
          >
            {(busy || update.isPending) && <Loader2 className="animate-spin" />}
            Trocar foto
          </Button>
          {profile.avatarUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy || update.isPending}
              onClick={() => saveAvatar(null)}
            >
              Remover
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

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
      <AvatarEditor key={`avatar-${profile.version}`} profile={profile} />
      <Separator />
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

function PasswordForm() {
  const change = useChangePassword()
  const [currentPassword, setCurrent] = useState('')
  const [newPassword, setNew] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!currentPassword) next.currentPassword = 'Informe a senha atual.'
    if (newPassword.length < 6) next.newPassword = 'Mínimo de 6 caracteres.'
    if (newPassword !== confirm) next.confirm = 'As senhas não coincidem.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          toast.success('Senha alterada.')
          setCurrent('')
          setNew('')
          setConfirm('')
          setErrors({})
        },
        onError: (error) => {
          const server = fieldErrorsOf(error)
          setErrors({
            currentPassword: server.currentPassword || (!server.newPassword ? errorMessage(error) : ''),
            newPassword: server.newPassword || '',
          })
          toast.error(errorMessage(error))
        },
      },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5" aria-label="Alterar senha">
      <Field id="p-current" label="Senha atual" error={errors.currentPassword}>
        <Input
          id="p-current"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrent(e.target.value)}
          aria-invalid={!!errors.currentPassword}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="p-new" label="Nova senha" error={errors.newPassword} hint="Mínimo 6 caracteres">
          <Input
            id="p-new"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNew(e.target.value)}
            aria-invalid={!!errors.newPassword}
          />
        </Field>
        <Field id="p-confirm" label="Confirmar nova senha" error={errors.confirm}>
          <Input
            id="p-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={!!errors.confirm}
          />
        </Field>
      </div>
      <Button type="submit" disabled={change.isPending}>
        {change.isPending && <Loader2 className="animate-spin" />}
        Alterar senha
      </Button>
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
          <ProfileForm key={profile.version} profile={profile} />
        )}
      </div>
      <div className="rounded-lg border border-border bg-surface p-6">
        <h2 className="mb-5 text-sm font-bold uppercase tracking-widest text-accent">Senha</h2>
        <PasswordForm />
      </div>
    </div>
  )
}
