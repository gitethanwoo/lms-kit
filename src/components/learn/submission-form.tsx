'use client'

import { CheckIcon, ClockIcon, PauseIcon } from 'lucide-react'
import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import type { SubmissionFile } from '@/lms/types'

import { saveDraftAction, submitAssignmentAction } from './actions'
import { AttachmentSlot, photoAccept } from './attachment-slot'
import { ConnectionProvider, useConnection } from './connection'
import { clearLocalDraft, loadLocalDraft, saveLocalDraft, type LocalDraft } from './local-draft'

/**
 * A learner's unsent work on an assignment: the photograph, a note, and the
 * submit button. A chosen photograph is saved as a draft straight away, the
 * note when the learner leaves the field. Offline, both are kept on this
 * device and sent when the connection returns; submitting always goes to the
 * server.
 */

type Local = { file: File; url: string }
type SaveState = 'idle' | 'saving' | 'saved' | 'error'

type Form = {
  offline: boolean
  hasFile: boolean
  local?: Local
  note: string
  setNote: (note: string) => void
  saveNote: () => void
  choose: (file: File) => void
  saveState: SaveState
  error?: string
  submit: () => void
  submitting: boolean
}

const FormContext = React.createContext<Form | null>(null)

function useForm() {
  const form = React.useContext(FormContext)
  if (!form) throw new Error('Use inside <SubmissionForm>.')
  return form
}

const maxBytes = 20 * 1024 * 1024

function checkPhoto(file: File) {
  if (!photoAccept.split(',').includes(file.type)) {
    return 'Choose a JPG, PNG, WebP or HEIC photograph.'
  }
  if (file.size > maxBytes) return 'Choose a photograph under 20 MB.'
  return undefined
}

export function SubmissionForm({
  simulateOffline = false,
  ...props
}: {
  simulateOffline?: boolean
  storageKey: string
  courseSlug: string
  assignmentSlug: string
  hasDraftFile: boolean
  initialNote?: string
  children: React.ReactNode
}) {
  return (
    <ConnectionProvider simulateOffline={simulateOffline}>
      <FormState {...props} />
    </ConnectionProvider>
  )
}

function FormState({
  storageKey,
  courseSlug,
  assignmentSlug,
  hasDraftFile,
  initialNote = '',
  children,
}: {
  storageKey: string
  courseSlug: string
  assignmentSlug: string
  hasDraftFile: boolean
  initialNote?: string
  children: React.ReactNode
}) {
  const { offline } = useConnection()
  const [local, setLocal] = React.useState<Local>()
  const [note, setNote] = React.useState(initialNote)
  const [savedNote, setSavedNote] = React.useState(initialNote)
  const [saveState, setSaveState] = React.useState<SaveState>('idle')
  const [error, setError] = React.useState<string>()
  const [submitting, startSubmit] = React.useTransition()
  // Work waiting to reach the server, kept on this device.
  const [pending, setPending] = React.useState(false)

  React.useEffect(
    () => () => {
      if (local) URL.revokeObjectURL(local.url)
    },
    [local],
  )

  const keepLocally = React.useCallback(
    async (file: File | undefined, text: string) => {
      await saveLocalDraft(storageKey, { file, note: text, savedAt: new Date().toISOString() })
      setPending(true)
    },
    [storageKey],
  )

  const saveToServer = React.useCallback(
    async (file: File | undefined, text: string) => {
      setSaveState('saving')
      setError(undefined)
      const formData = new FormData()
      if (file) formData.set('file', file)
      formData.set('note', text)
      const result = await saveDraftAction(courseSlug, assignmentSlug, formData).catch(() => ({
        error: 'Your draft isn’t saved yet. Check your connection and try again.',
      }))
      if (result.error) {
        setSaveState('error')
        setError(result.error)
        return false
      }
      await clearLocalDraft(storageKey)
      setPending(false)
      setLocal(undefined)
      setSavedNote(text)
      setSaveState('saved')
      return true
    },
    [assignmentSlug, courseSlug, storageKey],
  )

  // Pick up work kept on this device by an earlier visit.
  React.useEffect(() => {
    let cancelled = false
    void loadLocalDraft(storageKey).then((draft) => {
      if (cancelled || !draft) return
      if (draft.file) setLocal({ file: draft.file, url: URL.createObjectURL(draft.file) })
      if (draft.note !== undefined) setNote(draft.note)
      setPending(true)
    })
    return () => {
      cancelled = true
    }
  }, [storageKey])

  // Send kept work once the connection is back.
  const flush = React.useEffectEvent((kept: LocalDraft | undefined) => {
    const file = kept?.file ?? local?.file
    if (file || hasDraftFile) void saveToServer(file, kept?.note ?? note)
  })
  React.useEffect(() => {
    if (!offline && pending) void loadLocalDraft(storageKey).then(flush)
  }, [offline, pending, storageKey])

  function choose(file: File) {
    const problem = checkPhoto(file)
    if (problem) {
      setError(problem)
      setSaveState('error')
      return
    }
    setLocal({ file, url: URL.createObjectURL(file) })
    if (offline) void keepLocally(file, note)
    else void saveToServer(file, note)
  }

  function saveNote() {
    if (note === savedNote) return
    if (offline) void keepLocally(local?.file, note)
    else if (local || hasDraftFile) void saveToServer(local?.file, note)
  }

  function submit() {
    setError(undefined)
    startSubmit(async () => {
      const formData = new FormData()
      if (local) formData.set('file', local.file)
      formData.set('note', note)
      const result = await submitAssignmentAction(courseSlug, assignmentSlug, formData).catch(
        () => ({ error: 'Your work wasn’t sent. Check your connection and try again.' }),
      )
      if (result?.error) setError(result.error)
      else await clearLocalDraft(storageKey)
    })
  }

  const value: Form = {
    offline,
    hasFile: Boolean(local) || hasDraftFile,
    local,
    note,
    setNote,
    saveNote,
    choose,
    saveState,
    error,
    submit,
    submitting,
  }

  return <FormContext value={value}>{children}</FormContext>
}

/** The photograph: the saved draft, or one chosen on this device. */
export function SubmissionAttachment({
  file,
  savedLabel,
  chooseLabel,
  sizes,
}: {
  file?: SubmissionFile
  savedLabel: string
  chooseLabel?: string
  sizes?: string
}) {
  const form = useForm()
  return (
    <AttachmentSlot
      file={file}
      local={form.local && { name: form.local.file.name, url: form.local.url }}
      onChoose={form.choose}
      chooseLabel={chooseLabel}
      disabled={form.submitting}
      sizes={sizes}
      caption={(file || form.local) && <DraftStatus savedLabel={savedLabel} />}
    />
  )
}

/** Where the draft stands: one line online, the full stack offline. */
function DraftStatus({ savedLabel }: { savedLabel: string }) {
  const { offline, saveState, local } = useForm()
  if (offline) {
    return (
      <ul className="flex flex-col gap-1">
        <li className="flex items-center gap-2">
          <CheckIcon aria-hidden className="size-3.5" />
          Draft saved on this device
        </li>
        <li className="flex items-center gap-2">
          <PauseIcon aria-hidden className="size-3.5" />
          Upload paused
        </li>
        <li className="flex items-center gap-2">
          <ClockIcon aria-hidden className="size-3.5" />
          Submission pending
        </li>
      </ul>
    )
  }
  if (saveState === 'saving') return <span aria-live="polite">Uploading…</span>
  if (local) return <span>Not uploaded yet</span>
  return (
    <span className="inline-flex items-center gap-1.5" aria-live="polite">
      <CheckIcon aria-hidden className="size-3.5" />
      {savedLabel}
    </span>
  )
}

export function SubmissionNote({ label }: { label: string }) {
  const form = useForm()
  return (
    <Field>
      <FieldLabel htmlFor="note">{label}</FieldLabel>
      <Textarea
        id="note"
        name="note"
        rows={3}
        maxLength={2000}
        value={form.note}
        disabled={form.submitting}
        onChange={(event) => form.setNote(event.target.value)}
        onBlur={form.saveNote}
      />
    </Field>
  )
}

/** Problems saving or sending, in words. */
export function SubmissionError() {
  const { error } = useForm()
  if (!error) return null
  return (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  )
}

/** The page's primary action: submit online, retry when offline. */
export function SubmitButton({ label }: { label: string }) {
  const form = useForm()
  const { retry } = useConnection()
  if (form.offline) {
    return (
      <Button type="button" size="lg" onClick={retry}>
        Retry connection
      </Button>
    )
  }
  return (
    <Button
      type="button"
      size="lg"
      disabled={!form.hasFile || form.submitting || form.saveState === 'saving'}
      onClick={form.submit}
    >
      {form.submitting ? 'Sending…' : label}
    </Button>
  )
}
