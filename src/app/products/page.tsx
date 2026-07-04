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

import ProductPageHeader from './components/ProductPageHeader'
import ProductList from './components/ProductList'
import ProductFormModal, { ProductFormValues } from './components/ProductFormModal'
import CategoryFormModal, { CategoryFormValues } from './components/CategoryFormModal'
import CategoryManagementModal from './components/CategoryManagementModal'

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

  // Modal visibility
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [showCategoryManagement, setShowCategoryManagement] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [showInactive, setShowInactive] = useState(false)

  // Check authentication and redirect if needed
  useEffect(() => {
    if (!authLoading && !isAuthenticated && !isLoggingOut) {
      // Only redirect if not during logout process
      router.push('/login')
      return
    }
    if (isAuthenticated && !isLoggingOut) {
      fetchCategories()
    }
  }, [authLoading, isAuthenticated, isLoggingOut, router, fetchCategories])

  const filteredProducts = useMemo(() =>
    products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.category?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === 'all' || product.categoryId?.toString() === selectedCategory
      const matchesActive = showInactive || product.active

      return matchesSearch && matchesCategory && matchesActive
    }), [products, searchTerm, selectedCategory, showInactive])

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
      // Error handling is done in the mutation hook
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
        // Revert on error
        mutate(originalProducts)
        toast.error(data.message || 'เกิดข้อผิดพลาดในการแก้ไขสถานะสินค้า')
      }
    } catch (error) {
      logger.error('Error toggling product status:', error)
      // Revert on error
      mutate(products)
      toast.error('เกิดข้อผิดพลาดในการแก้ไขสถานะสินค้า')
    }
  }

  const deleteProduct = async (id: number) => {
    try {
      const product = products.find(p => p.id === id)
      if (!product || !confirm(`คุณต้องการลบสินค้า "${product.name}" หรือไม่?`)) {
        return
      }

      // Use the optimistic delete mutation
      await deleteProductMutation(id)
    } catch (error) {
      logger.error('Error deleting product:', error)
      // Error handling is done in the mutation hook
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
      refetch() // รีเฟรชสินค้าด้วยเพราะอาจมีสินค้าถูกลบ
    }
  }

  if (authLoading || productsLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-black">กำลังโหลด...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-black">กำลังเปลี่ยนเส้นทางไปหน้าเข้าสู่ระบบ...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <ProductPageHeader
          categories={categories}
          searchTerm={searchTerm}
          onSearchTermChange={setSearchTerm}
          selectedCategory={selectedCategory}
          onSelectedCategoryChange={setSelectedCategory}
          showInactive={showInactive}
          onShowInactiveChange={setShowInactive}
          onBack={() => router.push('/dashboard')}
          onAddProduct={() => setShowAddProduct(true)}
          onAddCategory={() => setShowAddCategory(true)}
          onManageCategories={() => setShowCategoryManagement(true)}
        />

        <ProductList
          products={filteredProducts}
          isDeleting={isDeletingProduct}
          onEdit={setEditingProduct}
          onDelete={deleteProduct}
          onToggleStatus={toggleProductStatus}
        />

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
    </div>
  )
}

export default ProductManagement
