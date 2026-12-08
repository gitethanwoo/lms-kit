import { describe, expect, it } from 'vitest'

import { diffWords, sideOf } from '@/lms/word-diff'

const join = (parts: { text: string }[]) => parts.map((part) => part.text).join('')

describe('diffWords', () => {
  it('rebuilds both passages from their sides', () => {
    const before = 'Follow the edge where sunlight meets shade.'
    const after = 'Trace the boundary between the lit wall and the steps.'
    const parts = diffWords(before, after)
    expect(join(sideOf(parts, 'before'))).toBe(before)
    expect(join(sideOf(parts, 'after'))).toBe(after)
  })

  it('marks only the words that changed, merging runs', () => {
    expect(diffWords('Light falls on the stairs.', 'Light falls across the stairs.')).toEqual([
      { text: 'Light falls ', op: 'same' },
      { text: 'on ', op: 'removed' },
      { text: 'across ', op: 'added' },
      { text: 'the stairs.', op: 'same' },
    ])
  })

  it('treats identical passages as unchanged', () => {
    expect(diffWords('Same words here', 'Same words here')).toEqual([
      { text: 'Same words here', op: 'same' },
    ])
  })
})
