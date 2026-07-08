import React from 'react'
import { cn } from '@/lib/cn'

export type StockStatus = 'ok' | 'low' | 'out'

type BadgeVariant = StockStatus | 'neutral' | 'brand'

const VARIANTS: Record<BadgeVariant, { chip: string; dot: string }> = {
  ok: { chip: 'bg-success-soft text-green-800', dot: 'bg-success' },
  low: { chip: 'bg-warning-soft text-amber-800', dot: 'bg-warning' },
  out: { chip: 'bg-danger-soft text-red-800', dot: 'bg-danger' },
  neutral: { chip: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  brand: { chip: 'bg-primary-soft text-zinc-900', dot: 'bg-primary' },
}

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  ok: 'ปกติ',
  low: 'ใกล้หมด',
  out: 'หมด',
}

interface BadgeProps {
  variant?: BadgeVariant
  showDot?: boolean
  className?: string
  children: React.ReactNode
}

const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', showDot = true, className, children }) => {
  const styles = VARIANTS[variant]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap',
        styles.chip,
        className
      )}
    >
      {showDot && <span className={cn('w-1.5 h-1.5 rounded-full', styles.dot)} />}
      {children}
    </span>
  )
}

// Convenience: stock status badge with standard Thai labels
export const StockBadge: React.FC<{ status: StockStatus; className?: string }> = ({ status, className }) => (
  <Badge variant={status} className={className}>
    {STOCK_STATUS_LABELS[status]}
  </Badge>
)

export default Badge
