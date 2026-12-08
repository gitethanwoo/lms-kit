'use client'

import Link from 'next/link'
import { useState, type FormEvent, type ReactNode } from 'react'

import { authClient } from '@/auth/client'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Result = { error: { message?: string } | null }

/** Runs a Better Auth call from a form, tracking pending state and the error to show. */
function useAuthForm(action: (form: FormData) => Promise<Result | void>) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      const result = await action(new FormData(event.currentTarget))
      if (result?.error) setError(result.error.message || 'Something went wrong. Please try again.')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return { error, onSubmit, pending }
}

type FieldProps = { action?: ReactNode; children: ReactNode; label: string; name: string }

function Field({ action, children, label, name }: FieldProps) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={name}>{label}</Label>
        {action}
      </div>
      {children}
    </div>
  )
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <Alert variant="destructive">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <Alert>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

const text = (form: FormData, name: string) => String(form.get(name) ?? '')

// A full navigation after sign-in, so server components and the Payload admin all
// render with the new session cookie.
const go = (path: string) => window.location.assign(path)

export function SignInForm({ returnTo }: { returnTo: string }) {
  const { error, onSubmit, pending } = useAuthForm(async (form) => {
    const result = await authClient.signIn.email({
      callbackURL: returnTo,
      email: text(form, 'email'),
      password: text(form, 'password'),
    })
    if (!result.error) go(returnTo)
    return result
  })

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <FormError message={error} />
      <Field label="Email" name="email">
        <Input autoComplete="email" id="email" name="email" required type="email" />
      </Field>
      <Field
        action={
          <Link
            className="text-muted-foreground text-xs underline-offset-4 hover:underline"
            href="/forgot-password"
          >
            Forgot password?
          </Link>
        }
        label="Password"
        name="password"
      >
        <Input
          autoComplete="current-password"
          id="password"
          name="password"
          required
          type="password"
        />
      </Field>
      <Button disabled={pending} size="lg" type="submit">
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}

export function SignUpForm({ returnTo }: { returnTo: string }) {
  const [checkEmail, setCheckEmail] = useState(false)
  const { error, onSubmit, pending } = useAuthForm(async (form) => {
    const result = await authClient.signUp.email({
      callbackURL: returnTo,
      email: text(form, 'email'),
      name: text(form, 'name'),
      password: text(form, 'password'),
    })
    if (result.error) return result
    // No session token means this deployment wants the email confirmed first.
    if (result.data?.token) go(returnTo)
    else setCheckEmail(true)
  })

  if (checkEmail) {
    return (
      <Notice>Check your email for a link to confirm your address, then you&apos;re in.</Notice>
    )
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <FormError message={error} />
      <Field label="Name" name="name">
        <Input autoComplete="name" id="name" name="name" required />
      </Field>
      <Field label="Email" name="email">
        <Input autoComplete="email" id="email" name="email" required type="email" />
      </Field>
      <Field label="Password" name="password">
        <Input
          autoComplete="new-password"
          id="password"
          minLength={8}
          name="password"
          required
          type="password"
        />
      </Field>
      <Button disabled={pending} size="lg" type="submit">
        {pending ? 'Creating account…' : 'Create account'}
      </Button>
    </form>
  )
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false)
  const { error, onSubmit, pending } = useAuthForm(async (form) => {
    const result = await authClient.requestPasswordReset({
      email: text(form, 'email'),
      redirectTo: '/reset-password',
    })
    if (!result.error) setSent(true)
    return result
  })

  if (sent) {
    return <Notice>If an account uses that email, a reset link is on its way.</Notice>
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <FormError message={error} />
      <Field label="Email" name="email">
        <Input autoComplete="email" id="email" name="email" required type="email" />
      </Field>
      <Button disabled={pending} size="lg" type="submit">
        {pending ? 'Sending…' : 'Send reset link'}
      </Button>
    </form>
  )
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false)
  const { error, onSubmit, pending } = useAuthForm(async (form) => {
    const result = await authClient.resetPassword({ newPassword: text(form, 'password'), token })
    if (!result.error) setDone(true)
    return result
  })

  if (done) {
    return (
      <Notice>
        Your password is changed.{' '}
        <Link className="underline underline-offset-4" href="/sign-in">
          Sign in
        </Link>
      </Notice>
    )
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <FormError message={error} />
      <Field label="New password" name="password">
        <Input
          autoComplete="new-password"
          id="password"
          minLength={8}
          name="password"
          required
          type="password"
        />
      </Field>
      <Button disabled={pending} size="lg" type="submit">
        {pending ? 'Saving…' : 'Set password'}
      </Button>
    </form>
  )
}
