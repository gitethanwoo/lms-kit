import { describe, expect, it } from 'vitest'

import { safeReturnTo } from '@/auth/returnTo'

describe('safeReturnTo', () => {
  it('keeps same-origin paths', () => {
    expect(safeReturnTo('/admin/collections/users')).toBe('/admin/collections/users')
  })

  it('rejects other origins', () => {
    expect(safeReturnTo('https://evil.example')).toBe('/')
    expect(safeReturnTo('//evil.example')).toBe('/')
    expect(safeReturnTo('/\\evil.example')).toBe('/')
    expect(safeReturnTo(null, '/admin')).toBe('/admin')
  })
})
