'use client'

import React, { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'

interface ModalProps {
  title: string
  onClose: () => void
  /** ขนาดกล่อง: sm ฟอร์มสั้น / md ฟอร์มทั่วไป / lg รายการยาว */
  size?: 'sm' | 'md' | 'lg'
  /** ปุ่มท้ายกล่อง */
  footer?: React.ReactNode
  children: React.ReactNode
}

const SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
}

const Modal: React.FC<ModalProps> = ({ title, onClose, size = 'md', footer, children }) => {
  // ปิดด้วยปุ่ม ESC
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'bg-card rounded-2xl shadow-2xl w-full max-h-[90vh] flex flex-col overflow-hidden',
          'animate-in fade-in zoom-in-95 duration-150',
          SIZES[size]
        )}
      >
        {/* หัวกล่อง: เส้นดำตามเอกลักษณ์ monochrome */}
        <div className="flex-shrink-0">
          <div className="h-1 bg-ink" />
          <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border">
            <h3 className="text-base sm:text-lg font-bold text-foreground">{title}</h3>
            <button
              onClick={onClose}
              className="p-2 -mr-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors"
              title="ปิด"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>

        {footer && (
          <div className="flex-shrink-0 px-4 sm:px-6 py-4 border-t border-border bg-muted/50 flex gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

export default Modal
