import React from 'react'
import { cn } from '@/lib/cn'

interface CardProps {
  /** เส้นเน้นด้านบนสำหรับการ์ดที่อยากให้เด่น */
  accent?: boolean
  /** ยกการ์ดขึ้นเมื่อ hover (สำหรับการ์ดที่กดได้) */
  interactive?: boolean
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}

export const Card: React.FC<CardProps> = ({ accent = false, interactive = false, className, style, children }) => (
  <div
    style={style}
    className={cn(
      'bg-card rounded-2xl border border-border shadow-sm overflow-hidden',
      accent && 'border-t-4 border-t-primary',
      interactive && 'transition-all duration-150 hover:shadow-md hover:-translate-y-0.5',
      className
    )}
  >
    {children}
  </div>
)

interface CardHeaderProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  action?: React.ReactNode
  /** แถบหัวเข้ม (ดำ) แบบเอกลักษณ์เดิมของแอป */
  dark?: boolean
  className?: string
}

export const CardHeader: React.FC<CardHeaderProps> = ({ title, subtitle, action, dark = false, className }) => (
  <div
    className={cn(
      'px-4 sm:px-6 py-4 flex items-center justify-between gap-3',
      dark
        ? 'bg-black text-white'
        : 'border-b border-border',
      className
    )}
  >
    <div className="min-w-0">
      <h2 className={cn('text-base sm:text-lg font-bold truncate', dark ? 'text-white' : 'text-foreground')}>
        {title}
      </h2>
      {subtitle && (
        <p className={cn('text-xs sm:text-sm mt-0.5', dark ? 'text-zinc-400' : 'text-muted-foreground')}>
          {subtitle}
        </p>
      )}
    </div>
    {action && <div className="flex-shrink-0">{action}</div>}
  </div>
)

export const CardBody: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
  <div className={cn('p-4 sm:p-6', className)}>{children}</div>
)
