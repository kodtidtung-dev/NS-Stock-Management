import { describe, it, expect } from 'vitest'
import { getCurrentDateThailand, toThailandDateString } from '../timezone'

describe('getCurrentDateThailand', () => {
  it('returns a YYYY-MM-DD string', () => {
    expect(getCurrentDateThailand()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('toThailandDateString', () => {
  it('converts UTC times to the Thailand calendar day (UTC+7)', () => {
    // 2026-01-01 18:00 UTC = 2026-01-02 01:00 in Bangkok
    expect(toThailandDateString(new Date('2026-01-01T18:00:00Z'))).toBe('2026-01-02')
    // 2026-01-01 10:00 UTC = 2026-01-01 17:00 in Bangkok
    expect(toThailandDateString(new Date('2026-01-01T10:00:00Z'))).toBe('2026-01-01')
  })

  it('accepts date strings', () => {
    expect(toThailandDateString('2026-06-15T20:00:00Z')).toBe('2026-06-16')
  })
})
