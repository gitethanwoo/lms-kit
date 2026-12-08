import type { DiffPart } from '@/lms/word-diff'
import { cn } from '@/lib/utils'

/**
 * One side of a word diff: removed words struck through in red, added words
 * in green, the rest as they are. `marks` instead highlights whatever differs
 * in one neutral colour, for comparing two versions where neither is older.
 */
export function DiffText({
  parts,
  marks = false,
  className,
}: {
  parts: DiffPart[]
  marks?: boolean
  className?: string
}) {
  return (
    <p className={cn('leading-relaxed', className)}>
      {parts.map((part, index) =>
        part.op === 'same' ? (
          <span key={index}>{part.text}</span>
        ) : marks ? (
          <mark
            key={index}
            className="rounded-sm bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100"
          >
            {part.text}
          </mark>
        ) : part.op === 'removed' ? (
          <del
            key={index}
            className="rounded-sm bg-red-100 text-red-900 decoration-red-400 dark:bg-red-950 dark:text-red-200"
          >
            {part.text}
          </del>
        ) : (
          <ins
            key={index}
            className="rounded-sm bg-emerald-100 text-emerald-900 no-underline dark:bg-emerald-950 dark:text-emerald-200"
          >
            {part.text}
          </ins>
        ),
      )}
    </p>
  )
}
