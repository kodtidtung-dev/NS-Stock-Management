import { describe, it, expect } from 'vitest'
import { parseFraction, formatAsFraction, smartFormat, validateNumberInput, formatWithUnit } from '../fractions'

describe('parseFraction', () => {
  it('parses plain integers and decimals', () => {
    expect(parseFraction('5')).toEqual({ value: 5, isValid: true })
    expect(parseFraction('0.25')).toEqual({ value: 0.25, isValid: true })
    expect(parseFraction('2.5')).toEqual({ value: 2.5, isValid: true })
    expect(parseFraction('0')).toEqual({ value: 0, isValid: true })
  })

  it('parses simple fractions', () => {
    expect(parseFraction('1/4')).toEqual({ value: 0.25, isValid: true })
    expect(parseFraction('3/4')).toEqual({ value: 0.75, isValid: true })
    expect(parseFraction('1/2')).toEqual({ value: 0.5, isValid: true })
  })

  it('parses mixed numbers', () => {
    expect(parseFraction('1 1/2')).toEqual({ value: 1.5, isValid: true })
    expect(parseFraction('2 3/4')).toEqual({ value: 2.75, isValid: true })
  })

  it('trims whitespace', () => {
    expect(parseFraction('  1/2  ')).toEqual({ value: 0.5, isValid: true })
  })

  it('rejects empty input', () => {
    expect(parseFraction('').isValid).toBe(false)
    expect(parseFraction('   ').isValid).toBe(false)
  })

  it('rejects non-numeric input', () => {
    expect(parseFraction('abc').isValid).toBe(false)
    expect(parseFraction('a/b').isValid).toBe(false)
  })

  it('rejects negative numbers', () => {
    expect(parseFraction('-1').isValid).toBe(false)
    expect(parseFraction('-1/2').isValid).toBe(false)
  })

  it('rejects division by zero', () => {
    expect(parseFraction('1/0').isValid).toBe(false)
  })

  it('rejects malformed fractions', () => {
    expect(parseFraction('1/2/3').isValid).toBe(false)
    expect(parseFraction('1 2 3/4').isValid).toBe(false)
  })
})

describe('formatAsFraction', () => {
  it('formats whole numbers as-is', () => {
    expect(formatAsFraction(0)).toBe('0')
    expect(formatAsFraction(3)).toBe('3')
  })

  it('formats common fractions', () => {
    expect(formatAsFraction(0.25)).toBe('1/4')
    expect(formatAsFraction(0.5)).toBe('1/2')
    expect(formatAsFraction(0.75)).toBe('3/4')
  })

  it('formats mixed numbers', () => {
    expect(formatAsFraction(1.5)).toBe('1 1/2')
    expect(formatAsFraction(2.25)).toBe('2 1/4')
  })
})

describe('smartFormat', () => {
  it('shows simple fractions for values under 1', () => {
    expect(smartFormat(0.5)).toBe('1/2')
    expect(smartFormat(0.75)).toBe('3/4')
  })

  it('shows mixed numbers', () => {
    expect(smartFormat(1.5)).toBe('1 1/2')
  })

  it('shows whole numbers plainly', () => {
    expect(smartFormat(10)).toBe('10')
    expect(smartFormat(0)).toBe('0')
  })
})

describe('validateNumberInput', () => {
  it('accepts valid inputs', () => {
    expect(validateNumberInput('1/2').isValid).toBe(true)
    expect(validateNumberInput('2.5').isValid).toBe(true)
  })

  it('rejects invalid inputs with an error message', () => {
    const result = validateNumberInput('abc')
    expect(result.isValid).toBe(false)
    expect(result.error).toBeTruthy()
  })
})

describe('formatWithUnit', () => {
  it('appends the unit', () => {
    expect(formatWithUnit(0.5, 'ถัง')).toBe('1/2 ถัง')
    expect(formatWithUnit(3, 'ชิ้น')).toBe('3 ชิ้น')
  })
})
