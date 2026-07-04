'use client'

import React from 'react'
import { Edit, Eye, EyeOff, Package, Trash2 } from 'lucide-react'
import { Product } from '@/hooks/useProducts'
import { parseFraction, formatWithUnit } from '@/lib/fractions'

type StockStatus = 'ok' | 'low' | 'out'

export function getStockStatus(currentStock: number, minStock: number | string): StockStatus {
  if (currentStock === 0) return 'out'
  const minStockValue = typeof minStock === 'string' ? parseFraction(minStock).value : minStock
  if (currentStock <= minStockValue) return 'low'
  return 'ok'
}

export function formatMinimumStock(minStock: number | string, unit: string): string {
  const value = typeof minStock === 'string' ? parseFraction(minStock).value : minStock
  return formatWithUnit(value, unit)
}

const getStatusColor = (status: StockStatus): string => {
  switch (status) {
    case 'ok': return 'text-black bg-green-300'
    case 'low': return 'text-black bg-yellow-300'
    case 'out': return 'text-black bg-red-400'
    default: return 'text-gray-600 bg-gray-100'
  }
}

const getStatusText = (status: StockStatus): string => {
  switch (status) {
    case 'ok': return 'ปกติ'
    case 'low': return 'ใกล้หมด'
    case 'out': return 'หมด'
    default: return 'ไม่ทราบ'
  }
}

interface ProductListProps {
  products: Product[]
  isDeleting: boolean
  onEdit: (product: Product) => void
  onDelete: (id: number) => void
  onToggleStatus: (id: number) => void
}

const ProductList: React.FC<ProductListProps> = ({
  products,
  isDeleting,
  onEdit,
  onDelete,
  onToggleStatus,
}) => {
  return (
    <div className="bg-white rounded-xl border border-gray-300 shadow-sm overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-gray-300 bg-black">
        <h2 className="text-lg font-semibold text-white">รายการสินค้า ({products.length})</h2>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12 text-gray-600">
          <Package className="w-12 h-12 mx-auto mb-4 text-gray-500" />
          <p>ไม่พบสินค้าที่ค้นหา</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200">
          {products.map((product: Product) => {
            const status = getStockStatus(product.currentStock || 0, product.minimumStock)
            return (
              <div key={product.id} className={`p-4 sm:p-6 ${!product.active ? 'bg-gray-100 opacity-75' : ''}`}>
                {/* Mobile Layout */}
                <div className="block md:hidden space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="text-base font-semibold text-black truncate">{product.name}</h3>
                        {!product.active && (
                          <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded-full whitespace-nowrap">
                            ปิดใช้งาน
                          </span>
                        )}
                      </div>

                      <div className="text-sm text-gray-600 mb-2">
                        {product.category?.name || 'ไม่มีหมวดหมู่'}
                      </div>

                      {product.description && (
                        <p className="text-xs text-gray-500 mb-2 line-clamp-2">{product.description}</p>
                      )}
                    </div>

                    <div className="flex flex-col items-end space-y-1 ml-3">
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => onEdit(product)}
                          className="p-1.5 text-gray-600 hover:text-black hover:bg-gray-100 rounded transition-colors"
                          title="แก้ไขสินค้า"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => onDelete(product.id)}
                          disabled={isDeleting}
                          className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-gray-100 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="ลบสินค้า"
                        >
                          {isDeleting ? (
                            <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          onClick={() => onToggleStatus(product.id)}
                          className={`p-1.5 rounded transition-colors ${
                            product.active
                              ? 'text-gray-600 hover:text-black hover:bg-gray-100'
                              : 'text-gray-600 hover:text-gray-600 hover:bg-gray-100'
                          }`}
                          title={product.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                        >
                          {product.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="text-center p-2 bg-gray-100 rounded">
                      <p className="text-gray-600 mb-1">หน่วย</p>
                      <p className="font-medium text-black">{product.unit}</p>
                    </div>
                    <div className="text-center p-2 bg-gray-100 rounded">
                      <p className="text-gray-600 mb-1">ขั้นต่ำ</p>
                      <p className="font-medium text-black">{formatMinimumStock(product.minimumStock, product.unit)}</p>
                    </div>
                    <div className="text-center p-2 bg-gray-100 rounded">
                      <p className="text-gray-600 mb-1">คงเหลือ</p>
                      <div className="flex flex-col items-center space-y-1">
                        <span className="font-medium text-black">{formatWithUnit(product.currentStock || 0, product.unit)}</span>
                        <span className={`px-1.5 py-0.5 text-xs rounded ${getStatusColor(status)}`}>
                          {getStatusText(status)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Desktop Layout */}
                <div className="hidden md:flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-black">{product.name}</h3>
                      {!product.active && (
                        <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded-full">
                          ปิดใช้งาน
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">หมวดหมู่</p>
                        <p className="font-medium text-black">{product.category?.name || 'ไม่มีหมวดหมู่'}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">หน่วย</p>
                        <p className="font-medium text-black">{product.unit}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">ขั้นต่ำ</p>
                        <p className="font-medium text-black">{formatMinimumStock(product.minimumStock, product.unit)}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">คงเหลือ</p>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-black">{formatWithUnit(product.currentStock || 0, product.unit)}</span>
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(status)}`}>
                            {getStatusText(status)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {product.description && (
                      <div className="mt-2">
                        <p className="text-gray-600 text-sm">{product.description}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => onEdit(product)}
                      className="p-2 text-gray-600 hover:text-black hover:bg-gray-100 rounded-lg transition-colors"
                      title="แก้ไขสินค้า"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onDelete(product.id)}
                      disabled={isDeleting}
                      className="p-2 text-gray-600 hover:text-red-400 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title="ลบสินค้า"
                    >
                      {isDeleting ? (
                        <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      onClick={() => onToggleStatus(product.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        product.active
                          ? 'text-gray-600 hover:text-black hover:bg-gray-100'
                          : 'text-gray-600 hover:text-gray-600 hover:bg-gray-100'
                      }`}
                      title={product.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                    >
                      {product.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ProductList
