// src/lib/validation.ts
// Zod schemas for API request bodies.
// Numeric fields accept both number and string because HTML forms send strings;
// parsing mirrors the previous parseFloat/parseInt behavior to stay backward compatible.
import { z } from 'zod'

const numericInput = z
  .union([z.number(), z.string()])
  .transform((v) => (typeof v === 'number' ? v : parseFloat(v)))
  .refine((v) => !isNaN(v), { message: 'จำนวนไม่ถูกต้อง' })

export const nonNegativeNumber = numericInput.refine((v) => v >= 0, {
  message: 'จำนวนต้องมากกว่าหรือเท่ากับ 0',
})

// Empty string / 0 / null / undefined are treated as "no id" (matches old `categoryId || null`)
const optionalId = z.preprocess(
  (v) => (!v ? null : v),
  z
    .union([z.number(), z.string()])
    .transform((v) => (typeof v === 'number' ? v : parseInt(v, 10)))
    .refine((v) => Number.isInteger(v) && v > 0, { message: 'ID ไม่ถูกต้อง' })
    .nullable()
)

const requiredId = z
  .union([z.number(), z.string()])
  .transform((v) => (typeof v === 'number' ? v : parseInt(String(v), 10)))
  .refine((v) => Number.isInteger(v) && v > 0, { message: 'ID ไม่ถูกต้อง' })

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1, 'กรุณาใส่ชื่อหมวดหมู่'),
  description: z.string().trim().nullish(),
})

export const categoryUpdateSchema = categoryCreateSchema.extend({
  active: z.boolean().optional(),
})

export const categoryPatchSchema = z.object({
  active: z.boolean(),
})

export const productSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกข้อมูลให้ครบถ้วน'),
  unit: z.string().trim().min(1, 'กรุณากรอกข้อมูลให้ครบถ้วน'),
  minimumStock: nonNegativeNumber,
  categoryId: optionalId.optional(),
  description: z.string().trim().nullish(),
})

export const productUpdateSchema = productSchema.extend({
  active: z.boolean().optional(),
})

export const productPatchSchema = z.object({
  active: z.boolean(),
})

export const stockLogItemSchema = z.object({
  productId: requiredId,
  quantityRemaining: nonNegativeNumber,
  notes: z.string().nullish(),
})

export const bulkStockLogsSchema = z.object({
  stockLogs: z.array(stockLogItemSchema).min(1, 'No stock data provided'),
})

export const singleStockLogSchema = stockLogItemSchema.extend({
  date: z.string().min(1),
})

export const stockLogEditSchema = z.object({
  quantityRemaining: nonNegativeNumber,
  editReason: z.string().nullish(),
})

export const userCreateSchema = z.object({
  username: z.string().min(3, 'Username ต้องมีอย่างน้อย 3 ตัวอักษร'),
  name: z.string().min(1, 'กรุณากรอกข้อมูลให้ครบถ้วน'),
  password: z.string().min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
  role: z.enum(['OWNER', 'STAFF']).optional(),
  active: z.boolean().optional().default(true),
})

export const userUpdateSchema = z.object({
  name: z.string().min(1, 'กรุณากรอกชื่อ-นามสกุล'),
  role: z.enum(['OWNER', 'STAFF']).optional(),
  // Empty string means "keep current password" (matches old `if (password)` check)
  password: z.union([z.string().min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'), z.literal('')]).nullish(),
  active: z.boolean().optional(),
})

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message || 'คำขอไม่ถูกต้อง'
}
