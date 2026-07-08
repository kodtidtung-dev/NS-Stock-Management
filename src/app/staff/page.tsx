'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useProducts } from '@/hooks/useProducts'
import { useStockLogs } from '@/hooks/useStockLogs'
import { parseFraction, validateNumberInput, formatWithUnit } from '@/lib/fractions'
import { Coffee, Package, Save, LogOut, User, CheckCircle2, AlertCircle, Clock, History } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/cn'
import PageHeader from '@/components/ui/PageHeader'
import { Card, CardBody } from '@/components/ui/Card'
import { Select, Textarea } from '@/components/ui/Field'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'

export default function StaffPage() {
  const { user, logout } = useAuth()
  const { products, refetch: refetchProducts } = useProducts()
  const { submitStockData, loading: submitting } = useStockLogs()
  const router = useRouter()

  const [stockData, setStockData] = useState<Record<number, string>>({})
  const [stockErrors, setStockErrors] = useState<Record<number, string>>({})
  const [notes, setNotes] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ทั้งหมด')

  const handleInputChange = (productId: number, value: string) => {
    setStockData(prev => ({
      ...prev,
      [productId]: value
    }))

    // Validate input for fractions
    if (value.trim() === '') {
      setStockErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[productId]
        return newErrors
      })
      return
    }

    const validation = validateNumberInput(value)
    setStockErrors(prev => ({
      ...prev,
      [productId]: validation.isValid ? '' : (validation.error || 'รูปแบบไม่ถูกต้อง')
    }))
  }

  const getCurrentDate = () => {
    const today = new Date()
    return today.toLocaleDateString('th-TH', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStockStatus = (currentValue: string, minStock: number) => {
    if (currentValue === '') return 'empty'

    const parseResult = parseFraction(currentValue)
    if (!parseResult.isValid) return 'error'

    const value = parseResult.value
    if (value === 0) return 'out'
    if (value <= minStock) return 'low'
    return 'ok'
  }

  const getStockIcon = (status: string) => {
    switch (status) {
      case 'ok': return <CheckCircle2 className="w-5 h-5 text-success" />
      case 'low': return <AlertCircle className="w-5 h-5 text-warning" />
      case 'out': return <AlertCircle className="w-5 h-5 text-danger" />
      default: return <Package className="w-5 h-5 text-muted-foreground" />
    }
  }

  const getInputStatusClasses = (status: string) => {
    switch (status) {
      case 'ok': return 'border-success focus:border-success focus:ring-success/25'
      case 'low': return 'border-warning focus:border-warning focus:ring-warning/25'
      case 'out': return 'border-danger focus:border-danger focus:ring-danger/25'
      case 'error': return 'border-danger focus:border-danger focus:ring-danger/25'
      default: return 'border-border focus:border-primary focus:ring-primary/25'
    }
  }

  const handleSave = async () => {
    // Validate that at least some fields are filled
    const filledItems = Object.entries(stockData).filter(([, value]) => value !== '')
    if (filledItems.length === 0) {
      toast.error('กรุณากรอกข้อมูลอย่างน้อย 1 รายการ')
      return
    }

    // Validate all inputs before saving
    const invalidItems = filledItems.filter(([, value]) => {
      const parseResult = parseFraction(value)
      return !parseResult.isValid
    })

    if (invalidItems.length > 0) {
      toast.error('กรุณาแก้ไขข้อมูลที่ไม่ถูกต้องก่อนบันทึก')
      return
    }

    // Prepare data for API
    const today = new Date().toISOString().split('T')[0]
    const stockDataArray = filledItems.map(([productId, value]) => {
      const parseResult = parseFraction(value)
      return {
        productId: parseInt(productId),
        quantityRemaining: parseResult.value
      }
    })

    const result = await submitStockData(today, stockDataArray, notes)

    if (result.success) {
      toast.success('บันทึกสำเร็จ!', {
        description: `อัปเดตข้อมูลสต็อก ${stockDataArray.length} รายการแล้ว`
      })

      // Show warning if there were partial errors
      if (result.error) {
        toast.warning(result.error)
      }

      // Refresh products to get updated stock levels
      refetchProducts()
      // Reset form
      setStockData({})
      setStockErrors({})
      setNotes('')
    } else {
      toast.error('เกิดข้อผิดพลาด', {
        description: result.error || 'กรุณาลองใหม่'
      })
    }
  }

  // Count only valid entries
  const completedCount = Object.entries(stockData).filter(([, value]) => {
    if (value === '') return false
    const parseResult = parseFraction(value)
    return parseResult.isValid
  }).length
  const totalCount = products.filter(p => p.active).length

  // Get all categories for filter dropdown
  const allCategories = ['ทั้งหมด', ...Array.from(new Set(
    products.filter(p => p.active).map(p => p.category?.name || 'ไม่มีหมวดหมู่')
  )).sort((a, b) => {
    if (a === 'ไม่มีหมวดหมู่') return 1
    if (b === 'ไม่มีหมวดหมู่') return -1
    return a.localeCompare(b, 'th')
  })]

  // Filter products based on selected category
  const filteredProducts = products.filter(p => {
    if (!p.active) return false
    if (selectedCategory === 'ทั้งหมด') return true
    const productCategory = p.category?.name || 'ไม่มีหมวดหมู่'
    return productCategory === selectedCategory
  })

  // Group filtered products by category
  const groupedProducts = filteredProducts.reduce((acc, product) => {
    const categoryName = product.category?.name || 'ไม่มีหมวดหมู่'
    if (!acc[categoryName]) {
      acc[categoryName] = []
    }
    acc[categoryName].push(product)
    return acc
  }, {} as Record<string, typeof products>)

  // Sort categories alphabetically, but put "ไม่มีหมวดหมู่" at the end
  const sortedCategoryNames = Object.keys(groupedProducts).sort((a, b) => {
    if (a === 'ไม่มีหมวดหมู่') return 1
    if (b === 'ไม่มีหมวดหมู่') return -1
    return a.localeCompare(b, 'th')
  })

  // Update completed count based on filtered products
  const filteredCompletedCount = Object.entries(stockData).filter(([productId, value]) => {
    const product = products.find(p => p.id === parseInt(productId))
    if (!product || !filteredProducts.includes(product) || value === '') return false
    const parseResult = parseFraction(value)
    return parseResult.isValid
  }).length

  const filteredTotalCount = filteredProducts.length

  const progressPercent = selectedCategory === 'ทั้งหมด'
    ? (totalCount > 0 ? (completedCount / totalCount) * 100 : 0)
    : (filteredTotalCount > 0 ? (filteredCompletedCount / filteredTotalCount) * 100 : 0)

  if (!user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-3xl mx-auto px-4 py-4 sm:py-6">
        <PageHeader
          title="บันทึกสต็อกประจำวัน"
          subtitle={getCurrentDate()}
          icon={Coffee}
          actions={
            <>
              <button
                onClick={() => router.push('/stock-history')}
                className="p-2.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                title="ดูประวัติและแก้ไขสต็อก"
              >
                <History className="w-5 h-5" />
              </button>
              <button
                onClick={logout}
                className="p-2.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                title="ออกจากระบบ"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </>
          }
        >
          {/* Filter + Progress ในแถบหัวดำ */}
          <div className="space-y-3">
            <Select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="[&_select]:bg-white/10 [&_select]:border-white/15 [&_select]:text-white [&_select]:h-10 [&_option]:text-zinc-900"
            >
              {allCategories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </Select>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-zinc-400 font-medium">
                  ความคืบหน้า {selectedCategory !== 'ทั้งหมด' && `(${selectedCategory})`}
                </span>
                <span className="text-xs font-bold text-white">
                  {selectedCategory === 'ทั้งหมด'
                    ? `${completedCount}/${totalCount}`
                    : `${filteredCompletedCount}/${filteredTotalCount}`}
                </span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-2">
                <div
                  className="bg-white h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </PageHeader>

        {/* Stock Items - Grouped by Category */}
        <div className="space-y-6">
          {sortedCategoryNames.length === 0 ? (
            <Card>
              <EmptyState
                icon={Package}
                title={`ไม่พบสินค้าในหมวดหมู่ "${selectedCategory}"`}
                description={'ลองเลือกหมวดหมู่อื่น หรือเลือก "ทั้งหมด" เพื่อดูสินค้าทั้งหมด'}
              />
            </Card>
          ) : (
            sortedCategoryNames.map((categoryName, categoryIndex) => (
              <div key={categoryName} className="anim-rise" style={{ animationDelay: `${150 + Math.min(categoryIndex, 4) * 90}ms` }}>
                {/* Category Header */}
                <div className="flex items-center gap-3 mb-3">
                  <h2 className="text-sm font-bold text-black bg-white px-3.5 py-1.5 rounded-full">
                    {categoryName}
                  </h2>
                  <span className="text-xs text-zinc-400 font-medium">
                    {groupedProducts[categoryName].length} รายการ
                  </span>
                  <div className="h-px bg-zinc-800 flex-1" />
                </div>

                {/* Products in this category */}
                <div className="space-y-3">
                  {groupedProducts[categoryName].map((product, productIndex) => {
                    const currentValue = stockData[product.id] || ''
                    const status = getStockStatus(currentValue, product.minimumStock)
                    return (
                      <Card
                        key={product.id}
                        className="anim-rise transition-shadow hover:shadow-md"
                        style={{ animationDelay: `${200 + Math.min(categoryIndex, 4) * 90 + Math.min(productIndex, 6) * 50}ms` }}
                      >
                        <CardBody className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 mt-1">
                              {getStockIcon(status)}
                            </div>

                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-foreground mb-0.5">{product.name}</h3>
                              <p className="text-xs text-muted-foreground mb-3">
                                หน่วย: {product.unit} • ขั้นต่ำ: {formatWithUnit(product.minimumStock, product.unit)}
                                {product.currentStock > 0 && (
                                  <span> • เหลือเดิม: {formatWithUnit(product.currentStock, product.unit)}</span>
                                )}
                              </p>

                              <div className="relative">
                                <input
                                  type="text"
                                  value={currentValue}
                                  onChange={(e) => handleInputChange(product.id, e.target.value)}
                                  className={cn(
                                    'w-full px-4 py-3 border-2 rounded-xl text-lg font-bold text-center bg-muted text-foreground',
                                    'placeholder:text-muted-foreground/60 placeholder:text-sm placeholder:font-normal',
                                    'transition-colors outline-none focus:ring-2',
                                    getInputStatusClasses(status)
                                  )}
                                  placeholder="กรุณาระบุจำนวน"
                                />

                                {/* Status chip */}
                                {currentValue !== '' && !stockErrors[product.id] && (status === 'low' || status === 'out') && (
                                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                    <span className={cn(
                                      'text-xs px-2 py-1 rounded-full font-bold',
                                      status === 'low' ? 'bg-warning-soft text-amber-800' : 'bg-danger-soft text-red-800'
                                    )}>
                                      {status === 'low' ? 'ใกล้หมด' : 'หมดแล้ว'}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {stockErrors[product.id] && (
                                <p className="mt-1.5 text-xs font-medium text-danger">
                                  {stockErrors[product.id]}
                                </p>
                              )}
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Notes Section */}
        <Card className="mt-6 anim-rise" style={{ animationDelay: '350ms' }}>
          <CardBody className="p-4">
            <Textarea
              label="หมายเหตุเพิ่มเติม (ไม่บังคับ)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="เช่น มีของเสียหาย, พบของเพิ่มในตู้เย็น..."
            />
          </CardBody>
        </Card>
      </div>

      {/* Bottom Action Bar (ลอยเหนือ BottomNav) */}
      <div className="sticky bottom-20 z-30 px-4 pb-3 anim-rise" style={{ animationDelay: '250ms' }}>
        <div className="max-w-3xl mx-auto bg-card/95 backdrop-blur rounded-2xl border border-border shadow-lg p-4">
          <div className="flex items-center justify-between mb-3 text-xs text-muted-foreground font-medium">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              อัปเดตล่าสุด: {getCurrentTime()}
            </span>
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              {user.name}
            </span>
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={handleSave}
            disabled={completedCount === 0}
            loading={submitting}
            loadingText="กำลังบันทึก..."
          >
            <Save className="w-5 h-5" />
            บันทึกข้อมูล ({completedCount}/{totalCount})
          </Button>
        </div>
      </div>
    </div>
  )
}
