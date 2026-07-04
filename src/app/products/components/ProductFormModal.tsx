'use client'

import React, { useState } from 'react'
import { X } from 'lucide-react'
import { Category } from '@/hooks/useCategories'
import { validateNumberInput } from '@/lib/fractions'

// Form values: minimumStock stays a string so users can type fractions like "1/2"
export interface ProductFormValues {
  name: string
  categoryId: string
  unit: string
  minimumStock: string
  description: string
}

const EMPTY_FORM: ProductFormValues = {
  name: '',
  categoryId: '',
  unit: '',
  minimumStock: '',
  description: '',
}

interface ProductFormModalProps {
  title: string
  submitLabel: string
  categories: Category[]
  initialValues?: ProductFormValues
  isSubmitting?: boolean
  submittingLabel?: string
  onSubmit: (values: ProductFormValues) => Promise<boolean>
  onClose: () => void
}

const ProductFormModal: React.FC<ProductFormModalProps> = ({
  title,
  submitLabel,
  categories,
  initialValues,
  isSubmitting = false,
  submittingLabel,
  onSubmit,
  onClose,
}) => {
  const [form, setForm] = useState<ProductFormValues>(initialValues || EMPTY_FORM)
  const [minimumStockError, setMinimumStockError] = useState<string | null>(null)

  const handleMinimumStockChange = (value: string) => {
    setForm({ ...form, minimumStock: value })

    if (value.trim() === '') {
      setMinimumStockError(null)
      return
    }

    const validation = validateNumberInput(value)
    setMinimumStockError(validation.isValid ? null : validation.error || null)
  }

  const handleSubmit = async () => {
    const success = await onSubmit(form)
    if (success) {
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-4 sm:p-6 w-full max-w-md border border-gray-300 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-black">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-black"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">ชื่อสินค้า</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 bg-gray-100 border border-gray-300 text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none"
              placeholder="ชื่อสินค้า"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">หมวดหมู่</label>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full px-3 py-2 bg-gray-100 border border-gray-300 text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none"
            >
              <option value="">เลือกหมวดหมู่</option>
              {categories.map((cat: Category) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">หน่วย</label>
            <input
              type="text"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="w-full px-3 py-2 bg-gray-100 border border-gray-300 text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none"
              placeholder="เช่น กิโลกรัม, ลิตร, ชิ้น"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">จำนวนขั้นต่ำ</label>
            <input
              type="text"
              value={form.minimumStock}
              onChange={(e) => handleMinimumStockChange(e.target.value)}
              className={`w-full px-3 py-2 bg-gray-100 border text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none ${
                minimumStockError ? 'border-red-400' : 'border-gray-300'
              }`}
              placeholder="กรุณาระบุจำนวน"
            />
            {minimumStockError && (
              <p className="mt-1 text-xs text-red-600">{minimumStockError}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">รายละเอียด</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-gray-100 border border-gray-300 text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none"
              placeholder="รายละเอียดสินค้า (ไม่บังคับ)"
              rows={3}
            />
          </div>
        </div>

        <div className="flex space-x-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-black rounded-lg transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex-1 px-4 py-2 bg-white hover:bg-gray-100 text-black rounded-lg transition-colors border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting && submittingLabel ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                <span>{submittingLabel}</span>
              </div>
            ) : (
              submitLabel
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProductFormModal
