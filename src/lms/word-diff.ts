export type DiffPart = { text: string; op: 'same' | 'removed' | 'added' }

/** Words and the whitespace after them, so joining the parts gives the text back. */
function tokens(text: string) {
  return text.match(/\S+\s*|\s+/g) ?? []
}

/**
 * A word-level diff of two passages (longest common subsequence). Adjacent
 * parts with the same op are merged, so a changed phrase reads as one run.
 */
export function diffWords(before: string, after: string): DiffPart[] {
  const a = tokens(before)
  const b = tokens(after)
  const lengths = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0),
  )
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i][j] =
        a[i].trim() === b[j].trim()
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1])
    }
  }

  const parts: DiffPart[] = []
  const push = (text: string, op: DiffPart['op']) => {
    const last = parts.at(-1)
    if (last?.op === op) last.text += text
    else parts.push({ text, op })
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i].trim() === b[j].trim()) {
      push(b[j], 'same')
      i++
      j++
    } else if (lengths[i + 1][j] >= lengths[i][j + 1]) {
      push(a[i++], 'removed')
    } else {
      push(b[j++], 'added')
    }
  }
  while (i < a.length) push(a[i++], 'removed')
  while (j < b.length) push(b[j++], 'added')
  return parts
}

/** The parts one side of a side-by-side view shows. */
export function sideOf(parts: DiffPart[], side: 'before' | 'after') {
  return parts.filter(
    (part) => part.op === 'same' || part.op === (side === 'before' ? 'removed' : 'added'),
  )
}
