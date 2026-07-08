'use client'

import React from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const VARIANTS: Record<Variant, string> = {
  // ดำสนิท + เงานุ่ม = ปุ่มหลัก monochrome แบบเดิมของเว็บ
  primary:
    'bg-black text-white shadow-md shadow-black/25 ' +
    'hover:bg-zinc-800 hover:shadow-lg hover:shadow-black/25',
  secondary:
    'bg-card text-foreground border-2 border-border shadow-sm ' +
    'hover:border-ink hover:bg-muted',
  dark:
    'bg-ink text-white shadow-md shadow-black/20 hover:bg-ink-soft',
  ghost:
    'text-muted-foreground hover:bg-muted hover:text-foreground',
  danger:
    'bg-gradient-to-b from-red-500 to-red-600 text-white shadow-md shadow-red-600/25 ' +
    'hover:from-red-600 hover:to-red-700',
}

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-sm gap-2',       // 44px — touch-friendly
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'h-11 w-11',                    // touch-friendly icon button
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  loadingText?: string
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading = false, loadingText, className, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center rounded-xl font-semibold',
          'transition-all duration-150 active:scale-[0.97]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
          VARIANTS[variant],
          SIZES[size],
          className
        )}
        {...props}
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            {loadingText && <span>{loadingText}</span>}
          </>
        ) : (
          children
        )}
      </button>
    )
  }
)
Button.displayName = 'Button'

export default Button
