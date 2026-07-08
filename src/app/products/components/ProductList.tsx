'use client'

import React from 'react'
import { ChevronRight, PackageSearch } from 'lucide-react'
import { Product } from '@/hooks/useProducts'
import { parseFraction, smartFormat } from '@/lib/fractions'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import Badge, { StockBadge, StockStatus } from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'

export function getStockStatus(currentStock: number, minStock: number | string): StockStatus {
  if (currentStock === 0) return 'out'
  const minStockValue = typeof minStock === 'string' ? parseFraction(minStock).value : minStock
  if (currentStock <= minStockValue) return 'low'
  return 'ok'
}

// เปอร์เซ็นต์ของแถบสต็อก: เต็มหลอด = 2 เท่าของขั้นต่ำ (เผื่อ headroom ให้เห็นว่า "เกินขั้นต่ำแค่ไหน")
function stockPercent(currentStock: number, minStock: number): number {
  if (currentStock <= 0) return 0
  const target = minStock > 0 ? minStock * 2 : currentStock
  return Math.min(100, Math.round((currentStock / target) * 100))
}

const BAR_COLORS: Record<StockStatus, string> = {
  ok: 'bg-success',
  low: 'bg-warning',
  out: 'bg-danger',
}

interface ProductListProps {
  products: Product[]
  onSelect: (product: Product) => void
}

const ProductList: React.FC<ProductListProps> = ({ products, onSelect }) => {
  if (products.length === 0) {
    return (
      <Card className="anim-rise">
        <EmptyState
          icon={PackageSearch}
          title="ไม่พบสินค้า"
          description="ลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่อื่น"
        />
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {products.map((product, index) => {
        const status = getStockStatus(product.currentStock || 0, product.minimumStock)
        const percent = stockPercent(product.currentStock || 0, product.minimumStock)

        return (
          <button
            key={product.id}
            onClick={() => onSelect(product)}
            className="text-left anim-rise"
            style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
          >
            <Card
              interactive
              className={cn('h-full', !product.active && 'opacity-55')}
            >
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-foreground truncate">{product.name}</h3>
                    <p className="text-xs text-muted-foreground truncate">
                      {product.category?.name || 'ไม่มีหมวดหมู่'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {product.active ? (
                      <StockBadge status={status} />
                    ) : (
                      <Badge variant="neutral" showDot={false}>ปิดใช้งาน</Badge>
                    )}
                    <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
                  </div>
                </div>

                <p className="text-2xl font-bold text-foreground leading-tight">
                  {smartFormat(product.currentStock || 0)}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    / ขั้นต่ำ {smartFormat(
                      typeof product.minimumStock === 'string'
                        ? parseFraction(product.minimumStock).value
                        : product.minimumStock
                    )}{' '}
                    {product.unit}
                  </span>
                </p>

                {/* แถบระดับสต็อก */}
                <div className="mt-2.5 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      product.active ? BAR_COLORS[status] : 'bg-border'
                    )}
                    style={{ width: `${product.active ? percent : 100}%` }}
                  />
                </div>

                {product.description && (
                  <p className="mt-2 text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                )}
              </div>
            </Card>
          </button>
        )
      })}
    </div>
  )
}

export default ProductList
