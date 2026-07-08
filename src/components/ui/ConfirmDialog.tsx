'use client'

import React, { useEffect } from 'react'
import { AlertTriangle, Trash2, HelpCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import Button from './Button'

interface ConfirmDialogProps {
  title: string
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** danger = การลบ/ทำลายข้อมูล (ปุ่มแดง), warning = เตือน, default = ยืนยันทั่วไป */
  tone?: 'danger' | 'warning' | 'default'
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

const TONE = {
  danger: { icon: Trash2, iconWrap: 'bg-danger-soft text-danger', button: 'danger' as const },
  warning: { icon: AlertTriangle, iconWrap: 'bg-warning-soft text-amber-600', button: 'primary' as const },
  default: { icon: HelpCircle, iconWrap: 'bg-primary-soft text-primary', button: 'primary' as const },
}

// ใช้แทน confirm() ของ browser ทุกจุด
const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  description,
  confirmLabel = 'ยืนยัน',
  cancelLabel = 'ยกเลิก',
  tone = 'default',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const { icon: Icon, iconWrap, button } = TONE[tone]

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onCancel])

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-in fade-in duration-150"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="bg-card rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-in fade-in zoom-in-95 duration-150"
      >
        <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4', iconWrap)}>
          <Icon className="w-7 h-7" />
        </div>

        <h3 className="text-lg font-bold text-foreground mb-1.5">{title}</h3>
        {description && <div className="text-sm text-muted-foreground mb-6">{description}</div>}

        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={button} className="flex-1" onClick={onConfirm} loading={loading} loadingText="กำลังทำ...">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
