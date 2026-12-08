import { Photo } from '@/components/lms/photo'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDateTime } from '@/lms/format'
import type { Attempt } from '@/lms/types'

function attemptTab(number: number) {
  return number === 1 ? 'Original' : `Revision ${number - 1}`
}

function attemptCaption(number: number) {
  return number === 1 ? 'First submission' : 'Resubmitted'
}

function AttemptFigure({ attempt, priority }: { attempt: Attempt; priority?: boolean }) {
  return (
    <figure className="flex flex-col gap-3">
      <Photo image={attempt.file.image} fit="contain" ratio="4/3" priority={priority} />
      <figcaption className="flex flex-col gap-0.5">
        <span className="font-medium">{attempt.file.name}</span>
        <span className="text-sm text-muted-foreground">
          {attemptCaption(attempt.number)} · {formatDateTime(attempt.submittedAt)}
        </span>
        {attempt.note && <span className="mt-2 text-sm">“{attempt.note}”</span>}
      </figcaption>
    </figure>
  )
}

/** The submitted photograph, whole; tabs when there is more than one attempt. */
export function AttemptViewer({ attempts }: { attempts: Attempt[] }) {
  const latest = attempts[attempts.length - 1]
  if (attempts.length === 1) return <AttemptFigure attempt={latest} priority />

  return (
    <Tabs defaultValue={String(latest.number)} className="gap-4">
      <TabsList variant="line" aria-label="Attempts">
        {attempts.map((attempt) => (
          <TabsTrigger key={attempt.number} value={String(attempt.number)}>
            {attemptTab(attempt.number)}
          </TabsTrigger>
        ))}
      </TabsList>
      {attempts.map((attempt) => (
        <TabsContent key={attempt.number} value={String(attempt.number)}>
          <AttemptFigure attempt={attempt} priority={attempt === latest} />
        </TabsContent>
      ))}
    </Tabs>
  )
}
