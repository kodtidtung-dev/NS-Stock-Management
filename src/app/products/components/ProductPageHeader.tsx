'use client'

import React from 'react'
import { Package, Search, Tag, SlidersHorizontal, X } from 'lucide-react'
import { Category } from '@/hooks/useCategories'
import { cn } from '@/lib/cn'
import PageHeader from '@/components/ui/PageHeader'

interface Chip {
  key: string
  label: string
  count?: number
}

interface ProductPageHeaderProps {
  categories: Category[]
  counts: { total: number; problem: number; inactive: number }
  searchTerm: string
  onSearchTermChange: (value: string) => void
  selectedCategory: string
  onSelectedCategoryChange: (value: string) => void
  problemOnly: boolean
  onProblemOnlyChange: (value: boolean) => void
  showInactive: boolean
  onShowInactiveChange: (value: boolean) => void
  onAddCategory: () => void
  onManageCategories: () => void
}

const ProductPageHeader: React.FC<ProductPageHeaderProps> = ({
  categories,
  counts,
  searchTerm,
  onSearchTermChange,
  selectedCategory,
  onSelectedCategoryChange,
  problemOnly,
  onProblemOnlyChange,
  showInactive,
  onShowInactiveChange,
  onAddCategory,
  onManageCategories,
}) => {
  const categoryChips: Chip[] = [
    { key: 'all', label: 'ทั้งหมด', count: counts.total },
    ...categories.map((cat) => ({
      key: cat.id.toString(),
      label: cat.name,
      count: cat.productCount,
    })),
  ]

  return (
    <PageHeader
      title="จัดการสินค้า"
      subtitle={`${counts.total} รายการ · มีปัญหา ${counts.problem} · ปิดใช้งาน ${counts.inactive}`}
      icon={Package}
      actions={
        <>
          <button
            onClick={onAddCategory}
            className="p-2.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
            title="เพิ่มหมวดหมู่"
          >
            <Tag className="w-5 h-5" />
          </button>
          <button
            onClick={onManageCategories}
            className="p-2.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
            title="จัดการหมวดหมู่"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            inputMode="search"
            placeholder="ค้นหาสินค้า..."
            value={searchTerm}
            onChange={(e) => onSearchTermChange(e.target.value)}
            className="w-full h-11 pl-10 pr-10 bg-white/10 border border-white/15 text-white rounded-xl placeholder:text-zinc-500 outline-none focus:border-white/40 focus:ring-2 focus:ring-white/20 transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => onSearchTermChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-white rounded-full"
              title="ล้างคำค้นหา"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category chips — เลื่อนแนวนอนบนมือถือ */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categoryChips.map((chip) => {
            const active = selectedCategory === chip.key
            return (
              <button
                key={chip.key}
                onClick={() => onSelectedCategoryChange(chip.key)}
                className={cn(
                  'flex-shrink-0 h-9 px-3.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap',
                  active
                    ? 'bg-white text-black'
                    : 'border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500'
                )}
              >
                {chip.label}
                {chip.count !== undefined && (
                  <span className={cn('ml-1.5 text-xs', active ? 'text-zinc-500' : 'text-zinc-600')}>
                    {chip.count}
                  </span>
                )}
              </button>
            )
          })}

          {/* ตัวกรองพิเศษ */}
          <button
            onClick={() => onProblemOnlyChange(!problemOnly)}
            className={cn(
              'flex-shrink-0 h-9 px-3.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap',
              problemOnly
                ? 'bg-danger text-white'
                : 'border border-zinc-700 text-red-400 hover:border-zinc-500'
            )}
          >
            ● มีปัญหา {counts.problem}
          </button>
          <button
            onClick={() => onShowInactiveChange(!showInactive)}
            className={cn(
              'flex-shrink-0 h-9 px-3.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap',
              showInactive
                ? 'bg-zinc-600 text-white'
                : 'border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500'
            )}
          >
            ปิดใช้งาน {counts.inactive}
          </button>
        </div>
      </div>
    </PageHeader>
  )
}

export default ProductPageHeader
