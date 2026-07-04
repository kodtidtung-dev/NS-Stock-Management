'use client'

import React from 'react'
import { X, Edit, Eye, EyeOff, Trash2 } from 'lucide-react'
import { Category } from '@/hooks/useCategories'

interface CategoryManagementModalProps {
  categories: Category[]
  onEdit: (category: Category) => void
  onToggleStatus: (id: number) => void
  onDelete: (id: number, force: boolean) => void
  onClose: () => void
}

const CategoryManagementModal: React.FC<CategoryManagementModalProps> = ({
  categories,
  onEdit,
  onToggleStatus,
  onDelete,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-4 sm:p-6 w-full max-w-2xl border border-gray-300 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-black">จัดการหมวดหมู่</h3>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-black"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {categories.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              ไม่มีหมวดหมู่
            </div>
          ) : (
            categories.map((category) => (
              <div key={category.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium text-black">{category.name}</h4>
                      {category.active === false && (
                        <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                          ปิดใช้งาน
                        </span>
                      )}
                    </div>
                    {category.description && (
                      <p className="text-sm text-gray-600 mt-1">{category.description}</p>
                    )}
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                      {category.productCount !== undefined && (
                        <span>สินค้า: {category.productCount} รายการ</span>
                      )}
                      {category.createdBy && (
                        <span>สร้างโดย: {category.createdBy}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => onEdit(category)}
                      className="p-2 text-gray-600 hover:text-black hover:bg-gray-100 rounded-lg transition-colors"
                      title="แก้ไข"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onToggleStatus(category.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        category.active !== false
                          ? 'text-gray-600 hover:text-black hover:bg-gray-100'
                          : 'text-gray-600 hover:text-gray-600 hover:bg-gray-100'
                      }`}
                      title={category.active !== false ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                    >
                      {category.active !== false ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>

                    {(category.productCount || 0) === 0 ? (
                      <button
                        onClick={() => onDelete(category.id, false)}
                        className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                        title="ลบหมวดหมู่"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <div className="flex space-x-1">
                        <button
                          onClick={() => onDelete(category.id, false)}
                          className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                          title="ลบหมวดหมู่ (ได้เฉพาะเมื่อไม่มีสินค้า)"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(category.id, true)}
                          className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                          title="ลบทั้งหมด (หมวดหมู่ + สินค้าทั้งหมด)"
                        >
                          ลบทั้งหมด
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-black rounded-lg transition-colors"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  )
}

export default CategoryManagementModal
