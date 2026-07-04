'use client'

import React, { useState } from 'react'
import { X } from 'lucide-react'

export interface CategoryFormValues {
  name: string
  description: string
  active?: boolean
}

interface CategoryFormModalProps {
  title: string
  submitLabel: string
  initialValues?: CategoryFormValues
  showActiveToggle?: boolean
  onSubmit: (values: CategoryFormValues) => Promise<boolean>
  onClose: () => void
}

const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  title,
  submitLabel,
  initialValues,
  showActiveToggle = false,
  onSubmit,
  onClose,
}) => {
  const [form, setForm] = useState<CategoryFormValues>(
    initialValues || { name: '', description: '' }
  )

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
            <label className="block text-sm font-medium text-gray-700 mb-2">ชื่อหมวดหมู่</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 bg-gray-100 border border-gray-300 text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none"
              placeholder="ชื่อหมวดหมู่"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">รายละเอียด</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-gray-100 border border-gray-300 text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none"
              placeholder="รายละเอียดหมวดหมู่ (ไม่บังคับ)"
              rows={3}
            />
          </div>

          {showActiveToggle && (
            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={form.active !== false}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="rounded border-gray-300 text-black focus:ring-black"
                />
                <span className="text-sm font-medium text-gray-700">เปิดใช้งาน</span>
              </label>
            </div>
          )}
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
            className="flex-1 px-4 py-2 bg-white hover:bg-gray-100 text-black rounded-lg transition-colors"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default CategoryFormModal
