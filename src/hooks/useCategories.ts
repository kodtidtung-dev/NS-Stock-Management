// src/hooks/useCategories.ts
'use client'

import { useState, useCallback } from 'react'
import { toast } from 'sonner'
import { logger } from '@/lib/logger'

export interface Category {
  id: number
  name: string
  description?: string
  productCount?: number
  createdBy?: string
  createdAt?: string
  active?: boolean
}

export interface CategoryInput {
  name: string
  description: string
}

const JSON_HEADERS = { 'Content-Type': 'application/json' }

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([])

  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch('/api/categories')
      if (response.ok) {
        const data = await response.json()
        setCategories(data.data || [])
      }
    } catch (error) {
      logger.error('Error fetching categories:', error)
      setCategories([])
    }
  }, [])

  const createCategory = async (input: CategoryInput): Promise<boolean> => {
    if (!input.name) {
      toast.error('กรุณาใส่ชื่อหมวดหมู่')
      return false
    }

    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(input),
      })

      const data = await response.json()

      if (response.ok) {
        await fetchCategories()
        toast.success('เพิ่มหมวดหมู่สำเร็จ!')
        return true
      }
      toast.error(data.message || 'เกิดข้อผิดพลาดในการเพิ่มหมวดหมู่')
      return false
    } catch (error) {
      logger.error('Error adding category:', error)
      toast.error('เกิดข้อผิดพลาดในการเพิ่มหมวดหมู่')
      return false
    }
  }

  const updateCategory = async (category: Category): Promise<boolean> => {
    if (!category.name) {
      toast.error('กรุณาใส่ชื่อหมวดหมู่')
      return false
    }

    try {
      const response = await fetch(`/api/categories/${category.id}`, {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          name: category.name,
          description: category.description,
          active: category.active,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        await fetchCategories()
        toast.success('แก้ไขหมวดหมู่สำเร็จ!')
        return true
      }
      toast.error(data.message || 'เกิดข้อผิดพลาดในการแก้ไขหมวดหมู่')
      return false
    } catch (error) {
      logger.error('Error editing category:', error)
      toast.error('เกิดข้อผิดพลาดในการแก้ไขหมวดหมู่')
      return false
    }
  }

  // Returns true when the category was deleted (caller should refresh products for force delete)
  const deleteCategory = async (id: number, force: boolean = false): Promise<boolean> => {
    try {
      const category = categories.find(c => c.id === id)
      if (!category) return false

      const confirmMessage = force
        ? `⚠️ คุณต้องการลบหมวดหมู่ "${category.name}" พร้อมกับสินค้าทั้งหมด ${category.productCount || 0} รายการหรือไม่?\n\n🚨 การกระทำนี้ไม่สามารถย้อนกลับได้!`
        : `คุณต้องการลบหมวดหมู่ "${category.name}" หรือไม่?`

      if (!confirm(confirmMessage)) {
        return false
      }

      const url = force ? `/api/categories/${id}?force=true` : `/api/categories/${id}`
      const response = await fetch(url, {
        method: 'DELETE',
        headers: JSON_HEADERS,
      })

      const data = await response.json()
      if (response.ok && data.success) {
        await fetchCategories()
        toast.success(data.message)
        return true
      }
      toast.error(data.message || 'เกิดข้อผิดพลาดในการลบหมวดหมู่')
      return false
    } catch (error) {
      logger.error('Error deleting category:', error)
      toast.error('เกิดข้อผิดพลาดในการลบหมวดหมู่')
      return false
    }
  }

  const toggleCategoryStatus = async (id: number): Promise<boolean> => {
    try {
      const category = categories.find(c => c.id === id)
      if (!category) return false

      const response = await fetch(`/api/categories/${id}`, {
        method: 'PATCH',
        headers: JSON_HEADERS,
        body: JSON.stringify({ active: !category.active }),
      })

      const data = await response.json()
      if (response.ok && data.success) {
        await fetchCategories()
        toast.success(data.message)
        return true
      }
      toast.error(data.message || 'เกิดข้อผิดพลาดในการแก้ไขสถานะหมวดหมู่')
      return false
    } catch (error) {
      logger.error('Error toggling category status:', error)
      toast.error('เกิดข้อผิดพลาดในการแก้ไขสถานะหมวดหมู่')
      return false
    }
  }

  return {
    categories,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryStatus,
  }
}
