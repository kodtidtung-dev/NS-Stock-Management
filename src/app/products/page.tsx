'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useProducts, Product } from '@/hooks/useProducts'
import { useProductMutations } from '@/hooks/useProductMutations'
import { useCategories, Category } from '@/hooks/useCategories'
import { parseFraction } from '@/lib/fractions'
import { logger } from '@/lib/logger'
import { toast } from 'sonner'
import { Plus, Edit, Eye, EyeOff, Trash2 } from 'lucide-react'

import ProductPageHeader from './components/ProductPageHeader'
import ProductList from './components/ProductList'
import ProductFormModal, { ProductFormValues } from './components/ProductFormModal'
import CategoryFormModal, { CategoryFormValues } from './components/CategoryFormModal'
import CategoryManagementModal from './components/CategoryManagementModal'
import BottomSheet from '@/components/ui/BottomSheet'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Button from '@/components/ui/Button'

const ProductManagement = () => {
  const { loading: authLoading, isAuthenticated, isLoggingOut } = useAuth()
  const router = useRouter()

  const { products, loading: productsLoading, refetch, mutate } = useProducts()
  const {
    createProduct,
    deleteProduct: deleteProductMutation,
    isCreatingProduct,
    isDeletingProduct
  } = useProductMutations()
  const {
    categories,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryStatus,
  } = useCategories()

  // Modal / sheet visibility
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [showCategoryManagement, setShowCategoryManagement] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [actionProduct, setActionProduct] = useState<Product | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [showInactive, setShowInactive] = useState(false)
  const [problemOnly, setProblemOnly] = useState(false)

  // Check authentication and redirect if needed
  useEffect(() => {
    if (!authLoading && !isAuthenticated && !isLoggingOut) {
      router.push('/login')
      return
    }
    if (isAuthenticated && !isLoggingOut) {
      fetchCategories()
    }
  }, [authLoading, isAuthenticated, isLoggingOut, router, fetchCategories])

  const counts = useMemo(() => {
    const active = products.filter(p => p.active)
    return {
      total: active.length,
      problem: active.filter(p => p.isLowStock || (p.currentStock || 0) === 0).length,
      inactive: products.length - active.length,
    }
  }, [products])

  const filteredProducts = useMemo(() =>
    products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.category?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === 'all' || product.categoryId?.toString() === selectedCategory
      const matchesActive = showInactive ? true : product.active
      const matchesProblem = !problemOnly || product.isLowStock || (product.currentStock || 0) === 0

      return matchesSearch && matchesCategory && matchesActive && matchesProblem
    }), [products, searchTerm, selectedCategory, showInactive, problemOnly])

  // --- Product handlers ---

  const validateProductForm = (form: ProductFormValues): number | null => {
    if (!form.name || !form.unit || !form.minimumStock) {
      toast.error('กรุณากรอกข้อมูลให้ครบถ้วน')
      return null
    }

    const minimumStockResult = parseFraction(form.minimumStock)
    if (!minimumStockResult.isValid) {
      toast.error(minimumStockResult.error || 'จำนวนขั้นต่ำไม่ถูกต้อง')
      return null
    }

    return minimumStockResult.value
  }

  const handleAddProduct = async (form: ProductFormValues): Promise<boolean> => {
    const minimumStock = validateProductForm(form)
    if (minimumStock === null) return false

    try {
      await createProduct({
        name: form.name,
        categoryId: parseInt(form.categoryId) || undefined,
        unit: form.unit,
        minimumStock,
        description: form.description,
      })
      return true
    } catch (error) {
      logger.error('Error adding product:', error)
      return false
    }
  }

  const handleEditProduct = async (form: ProductFormValues): Promise<boolean> => {
    if (!editingProduct) return false

    const minimumStock = validateProductForm(form)
    if (minimumStock === null) return false

    const categoryId = form.categoryId ? parseInt(form.categoryId) : null

    // Optimistic update - update UI immediately, revert on failure
    const originalProducts = products
    const optimisticProducts = products.map(p =>
      p.id === editingProduct.id ? {
        ...p,
        name: form.name,
        categoryId: categoryId ?? undefined,
        unit: form.unit,
        minimumStock,
        description: form.description,
        updatedAt: new Date().toISOString()
      } as Product : p
    )
    mutate(optimisticProducts)

    try {
      const response = await fetch(`/api/products/manage/${editingProduct.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          name: form.name,
          categoryId,
          unit: form.unit,
          minimumStock,
          description: form.description,
        }),
      })

      const data = await response.json()
      if (response.ok && data.success) {
        toast.success(data.message)
        return true
      }
      toast.error(data.message || 'เกิดข้อผิดพลาดในการแก้ไขสินค้า')
      mutate(originalProducts)
      return false
    } catch (error) {
      logger.error('Error editing product:', error)
      toast.error('เกิดข้อผิดพลาดในการแก้ไขสินค้า')
      mutate(originalProducts)
      return false
    }
  }

  const toggleProductStatus = async (id: number) => {
    try {
      const product = products.find(p => p.id === id)
      if (!product) return

      // Optimistic update
      const originalProducts = products
      const optimisticProducts = products.map(p =>
        p.id === id ? { ...p, active: !p.active } : p
      )
      mutate(optimisticProducts)

      const response = await fetch(`/api/products/manage/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          active: !product.active,
        }),
      })

      const data = await response.json()
      if (response.ok && data.success) {
        toast.success(data.message)
      } else {
        mutate(originalProducts)
        toast.error(data.message || 'เกิดข้อผิดพลาดในการแก้ไขสถานะสินค้า')
      }
    } catch (error) {
      logger.error('Error toggling product status:', error)
      mutate(products)
      toast.error('เกิดข้อผิดพลาดในการแก้ไขสถานะสินค้า')
    }
  }

  const confirmDeleteProduct = async () => {
    if (!deleteTarget) return
    try {
      await deleteProductMutation(deleteTarget.id)
      setDeleteTarget(null)
    } catch (error) {
      logger.error('Error deleting product:', error)
      setDeleteTarget(null)
    }
  }

  // --- Category handlers ---

  const handleAddCategory = (values: CategoryFormValues) =>
    createCategory({ name: values.name, description: values.description })

  const handleEditCategory = async (values: CategoryFormValues): Promise<boolean> => {
    if (!editingCategory) return false
    return updateCategory({ ...editingCategory, ...values })
  }

  const handleDeleteCategory = async (id: number, force: boolean) => {
    const deleted = await deleteCategory(id, force)
    if (deleted) {
      refetch()
    }
  }

  if (authLoading || productsLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">กำลังเปลี่ยนเส้นทางไปหน้าเข้าสู่ระบบ...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-5xl mx-auto px-4 py-4 sm:py-6">
        <ProductPageHeader
          categories={categories}
          counts={counts}
          searchTerm={searchTerm}
          onSearchTermChange={setSearchTerm}
          selectedCategory={selectedCategory}
          onSelectedCategoryChange={setSelectedCategory}
          problemOnly={problemOnly}
          onProblemOnlyChange={setProblemOnly}
          showInactive={showInactive}
          onShowInactiveChange={setShowInactive}
          onAddCategory={() => setShowAddCategory(true)}
          onManageCategories={() => setShowCategoryManagement(true)}
        />

        <ProductList products={filteredProducts} onSelect={setActionProduct} />
      </div>

      {/* FAB: เพิ่มสินค้า (ลอยเหนือ bottom nav ในระยะนิ้วโป้ง) */}
      <button
        onClick={() => setShowAddProduct(true)}
        className="fixed bottom-24 right-4 z-30 w-14 h-14 bg-white text-black rounded-2xl shadow-xl shadow-black/40 flex items-center justify-center hover:bg-zinc-200 active:scale-95 transition-all anim-rise"
        title="เพิ่มสินค้าใหม่"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Action sheet: แตะสินค้าแล้วเลือกทำอะไร */}
      {actionProduct && (
        <BottomSheet title={actionProduct.name} onClose={() => setActionProduct(null)}>
          <div className="space-y-2">
            <Button
              variant="secondary"
              size="lg"
              className="w-full justify-start"
              onClick={() => {
                setEditingProduct(actionProduct)
                setActionProduct(null)
              }}
            >
              <Edit className="w-5 h-5" />
              แก้ไขสินค้า
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className="w-full justify-start"
              onClick={() => {
                toggleProductStatus(actionProduct.id)
                setActionProduct(null)
              }}
            >
              {actionProduct.active ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              {actionProduct.active ? 'ปิดใช้งานสินค้า' : 'เปิดใช้งานสินค้า'}
            </Button>
            <Button
              variant="danger"
              size="lg"
              className="w-full justify-start"
              onClick={() => {
                setDeleteTarget(actionProduct)
                setActionProduct(null)
              }}
            >
              <Trash2 className="w-5 h-5" />
              ลบสินค้า
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="w-full"
              onClick={() => setActionProduct(null)}
            >
              ยกเลิก
            </Button>
          </div>
        </BottomSheet>
      )}

      {/* ยืนยันการลบ (แทน confirm() ของ browser) */}
      {deleteTarget && (
        <ConfirmDialog
          tone="danger"
          title={`ลบสินค้า "${deleteTarget.name}"?`}
          description="ประวัติสต็อกของสินค้านี้จะถูกลบไปด้วย และไม่สามารถย้อนกลับได้"
          confirmLabel="ลบสินค้า"
          loading={isDeletingProduct}
          onConfirm={confirmDeleteProduct}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {showAddProduct && (
        <ProductFormModal
          title="เพิ่มสินค้าใหม่"
          submitLabel="เพิ่มสินค้า"
          submittingLabel="กำลังเพิ่ม..."
          categories={categories}
          isSubmitting={isCreatingProduct}
          onSubmit={handleAddProduct}
          onClose={() => setShowAddProduct(false)}
        />
      )}

      {editingProduct && (
        <ProductFormModal
          title="แก้ไขสินค้า"
          submitLabel="บันทึกการแก้ไข"
          categories={categories}
          initialValues={{
            name: editingProduct.name,
            categoryId: editingProduct.categoryId?.toString() || '',
            unit: editingProduct.unit,
            minimumStock: editingProduct.minimumStock?.toString() || '',
            description: editingProduct.description || '',
          }}
          onSubmit={handleEditProduct}
          onClose={() => setEditingProduct(null)}
        />
      )}

      {showAddCategory && (
        <CategoryFormModal
          title="เพิ่มหมวดหมู่ใหม่"
          submitLabel="เพิ่มหมวดหมู่"
          onSubmit={handleAddCategory}
          onClose={() => setShowAddCategory(false)}
        />
      )}

      {showCategoryManagement && (
        <CategoryManagementModal
          categories={categories}
          onEdit={setEditingCategory}
          onToggleStatus={toggleCategoryStatus}
          onDelete={handleDeleteCategory}
          onClose={() => setShowCategoryManagement(false)}
        />
      )}

      {editingCategory && (
        <CategoryFormModal
          title="แก้ไขหมวดหมู่"
          submitLabel="บันทึกการแก้ไข"
          showActiveToggle
          initialValues={{
            name: editingCategory.name,
            description: editingCategory.description || '',
            active: editingCategory.active,
          }}
          onSubmit={handleEditCategory}
          onClose={() => setEditingCategory(null)}
        />
      )}
    </div>
  )
}

export default ProductManagement
