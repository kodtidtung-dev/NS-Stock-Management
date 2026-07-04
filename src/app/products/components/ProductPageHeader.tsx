'use client'

import React from 'react'
import { ArrowLeft, Edit, Package, Plus, Search, Tag } from 'lucide-react'
import { Category } from '@/hooks/useCategories'

interface ProductPageHeaderProps {
  categories: Category[]
  searchTerm: string
  onSearchTermChange: (value: string) => void
  selectedCategory: string
  onSelectedCategoryChange: (value: string) => void
  showInactive: boolean
  onShowInactiveChange: (value: boolean) => void
  onBack: () => void
  onAddProduct: () => void
  onAddCategory: () => void
  onManageCategories: () => void
}

const ProductPageHeader: React.FC<ProductPageHeaderProps> = ({
  categories,
  searchTerm,
  onSearchTermChange,
  selectedCategory,
  onSelectedCategoryChange,
  showInactive,
  onShowInactiveChange,
  onBack,
  onAddProduct,
  onAddCategory,
  onManageCategories,
}) => {
  return (
    <div className="bg-white rounded-xl p-4 sm:p-6 border border-gray-300 shadow-sm mb-6">
      {/* Mobile Header */}
      <div className="block md:hidden mb-4">
        <div className="flex items-center space-x-3 mb-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            title="กลับไปหน้า Dashboard"
          >
            <ArrowLeft className="w-5 h-5 text-black" />
          </button>
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-300">
            <Package className="w-5 h-5 text-black" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">จัดการสินค้า</h1>
          </div>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={onAddCategory}
            className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-black rounded-lg transition-colors text-sm border border-gray-300"
          >
            <Tag className="w-4 h-4" />
            <span className="hidden sm:inline">เพิ่มหมวดหมู่</span>
            <span className="sm:hidden">หมวดหมู่</span>
          </button>

          <button
            onClick={onManageCategories}
            className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-black rounded-lg transition-colors text-sm border border-gray-300"
          >
            <Edit className="w-4 h-4" />
            <span className="hidden sm:inline">จัดการหมวดหมู่</span>
            <span className="sm:hidden">จัดการ</span>
          </button>

          <button
            onClick={onAddProduct}
            className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-white hover:bg-gray-100 text-black rounded-lg transition-colors text-sm border-2 border-gray-300"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">เพิ่มสินค้าใหม่</span>
            <span className="sm:hidden">สินค้า</span>
          </button>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden md:flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            title="กลับไปหน้า Dashboard"
          >
            <ArrowLeft className="w-5 h-5 text-black" />
          </button>
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-300">
            <Package className="w-5 h-5 text-black" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">จัดการสินค้า</h1>
            <p className="text-gray-700">เพิ่ม แก้ไข และจัดการสินค้าในร้าน</p>
          </div>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={onAddCategory}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-black rounded-lg transition-colors border border-gray-300"
          >
            <Tag className="w-4 h-4" />
            <span>เพิ่มหมวดหมู่</span>
          </button>

          <button
            onClick={onManageCategories}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-black rounded-lg transition-colors border border-gray-300"
          >
            <Edit className="w-4 h-4" />
            <span>จัดการหมวดหมู่</span>
          </button>

          <button
            onClick={onAddProduct}
            className="flex items-center space-x-2 px-4 py-2 bg-white hover:bg-gray-100 text-black rounded-lg transition-colors border-2 border-gray-300"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มสินค้าใหม่</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-3 md:gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-600" />
          <input
            type="text"
            placeholder="ค้นหาสินค้า..."
            value={searchTerm}
            onChange={(e) => onSearchTermChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-100 border border-gray-300 text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none placeholder-gray-400"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => onSelectedCategoryChange(e.target.value)}
          className="w-full px-4 py-2 bg-gray-100 border border-gray-300 text-black rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none"
        >
          <option value="all">ทั้งหมด</option>
          {categories.map((cat: Category) => (
            <option key={cat.id} value={cat.id.toString()}>
              {cat.name}
            </option>
          ))}
        </select>

        <label className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => onShowInactiveChange(e.target.checked)}
            className="w-4 h-4 text-black border-gray-300 rounded focus:ring-white bg-gray-100"
          />
          <span className="text-sm text-gray-800">แสดงสินค้าที่ปิดใช้งาน</span>
        </label>
      </div>
    </div>
  )
}

export default ProductPageHeader
