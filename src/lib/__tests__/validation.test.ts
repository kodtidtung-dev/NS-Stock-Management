import { describe, it, expect } from 'vitest'
import {
  loginSchema,
  categoryCreateSchema,
  productSchema,
  stockLogItemSchema,
  bulkStockLogsSchema,
  userCreateSchema,
  userUpdateSchema,
} from '../validation'

describe('loginSchema', () => {
  it('accepts username and password', () => {
    expect(loginSchema.safeParse({ username: 'a', password: 'b' }).success).toBe(true)
  })

  it('rejects missing fields', () => {
    expect(loginSchema.safeParse({ username: 'a' }).success).toBe(false)
    expect(loginSchema.safeParse({ username: '', password: 'b' }).success).toBe(false)
  })
})

describe('categoryCreateSchema', () => {
  it('trims the name', () => {
    const result = categoryCreateSchema.safeParse({ name: '  เนื้อสัตว์  ' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.name).toBe('เนื้อสัตว์')
  })

  it('rejects empty name', () => {
    expect(categoryCreateSchema.safeParse({ name: '   ' }).success).toBe(false)
  })
})

describe('productSchema', () => {
  it('accepts minimumStock as number or numeric string (form input)', () => {
    const base = { name: 'หมู', unit: 'กก.' }
    const asNumber = productSchema.safeParse({ ...base, minimumStock: 2.5 })
    const asString = productSchema.safeParse({ ...base, minimumStock: '2.5' })
    expect(asNumber.success && asNumber.data.minimumStock).toBe(2.5)
    expect(asString.success && asString.data.minimumStock).toBe(2.5)
  })

  it('rejects negative minimumStock', () => {
    expect(productSchema.safeParse({ name: 'หมู', unit: 'กก.', minimumStock: -1 }).success).toBe(false)
  })

  it('treats empty/absent categoryId as null (no category)', () => {
    const result = productSchema.safeParse({ name: 'หมู', unit: 'กก.', minimumStock: 1, categoryId: '' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.categoryId).toBeNull()
  })

  it('coerces string categoryId to number', () => {
    const result = productSchema.safeParse({ name: 'หมู', unit: 'กก.', minimumStock: 1, categoryId: '3' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.categoryId).toBe(3)
  })
})

describe('stock log schemas', () => {
  it('accepts a valid bulk payload', () => {
    const result = bulkStockLogsSchema.safeParse({
      stockLogs: [
        { productId: 1, quantityRemaining: 5 },
        { productId: '2', quantityRemaining: '0.5', notes: 'ครึ่งถัง' },
      ],
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.stockLogs[1].productId).toBe(2)
      expect(result.data.stockLogs[1].quantityRemaining).toBe(0.5)
    }
  })

  it('rejects empty bulk payload', () => {
    expect(bulkStockLogsSchema.safeParse({ stockLogs: [] }).success).toBe(false)
  })

  it('rejects negative quantities', () => {
    expect(stockLogItemSchema.safeParse({ productId: 1, quantityRemaining: -1 }).success).toBe(false)
  })
})

describe('user schemas', () => {
  it('enforces username and password length on create', () => {
    expect(userCreateSchema.safeParse({ username: 'ab', name: 'A', password: '123456' }).success).toBe(false)
    expect(userCreateSchema.safeParse({ username: 'abc', name: 'A', password: '12345' }).success).toBe(false)
    expect(userCreateSchema.safeParse({ username: 'abc', name: 'A', password: '123456' }).success).toBe(true)
  })

  it('allows empty password on update (keep current)', () => {
    expect(userUpdateSchema.safeParse({ name: 'A', password: '' }).success).toBe(true)
    expect(userUpdateSchema.safeParse({ name: 'A' }).success).toBe(true)
    expect(userUpdateSchema.safeParse({ name: 'A', password: '123' }).success).toBe(false)
  })
})
