'use client'

import React from 'react'
import { ArrowLeft, LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

interface PageHeaderProps {
  title: string
  subtitle?: string
  icon?: LucideIcon
  onBack?: () => void
  /** ปุ่ม/ตัวกรองด้านขวา */
  actions?: React.ReactNode
  /** เนื้อหาแถวล่าง เช่น search bar + filters */
  children?: React.ReactNode
  className?: string
}

// แถบหัวหน้าจอ: พื้นดำ gradient + ไอคอนขาว = เอกลักษณ์ monochrome ของแอป
const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, icon: Icon, onBack, actions, children, className }) => (
  <div className={cn('bg-black rounded-2xl border border-zinc-800 mb-6 overflow-hidden anim-rise', className)}>
    {/* เส้นเงินบาง ๆ ด้านบน */}
    <div className="h-1 bg-gradient-to-r from-zinc-600 via-zinc-300 to-zinc-600" />

    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 -ml-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors flex-shrink-0"
              title="ย้อนกลับ"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          {Icon && (
            <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center shadow-md shadow-black/30 flex-shrink-0">
              <Icon className="w-5 h-5 text-zinc-900" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold text-white truncate">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">{subtitle}</p>}
          </div>
        </div>

        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </div>

      {children && <div className="mt-4">{children}</div>}
    </div>
  </div>
)

export default PageHeader
