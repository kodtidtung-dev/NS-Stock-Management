'use client'

import React, { useEffect } from 'react'
import { cn } from '@/lib/cn'

interface BottomSheetProps {
  title?: string
  onClose: () => void
  className?: string
  children: React.ReactNode
}

// แผ่นเลื่อนจากขอบล่าง สำหรับเมนู action บนมือถือ (แตะพื้นหลัง/ESC เพื่อปิด)
const BottomSheet: React.FC<BottomSheetProps> = ({ title, onClose, className, children }) => {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full sm:max-w-sm bg-card rounded-t-3xl sm:rounded-2xl shadow-2xl',
          'p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-4',
          'animate-in slide-in-from-bottom-8 sm:zoom-in-95 sm:slide-in-from-bottom-0 fade-in duration-200',
          className
        )}
      >
        {/* ขีดจับด้านบนตามแบบแอปมือถือ */}
        <div className="w-10 h-1 bg-border rounded-full mx-auto mb-3 sm:hidden" />
        {title && (
          <h3 className="text-base font-bold text-foreground text-center mb-3">{title}</h3>
        )}
        {children}
      </div>
    </div>
  )
}

export default BottomSheet
