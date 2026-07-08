'use client'

import React from 'react'
import { cn } from '@/lib/cn'

// สไตล์กลางของช่องกรอก: focus เป็นวงส้มมองเห็นชัด (แก้ปัญหา focus ring สีขาวเดิม)
const FIELD_BASE =
  'w-full rounded-xl border-2 bg-card text-foreground placeholder:text-muted-foreground/70 ' +
  'transition-colors focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25 ' +
  'disabled:opacity-50 disabled:cursor-not-allowed'

interface FieldWrapperProps {
  label?: string
  error?: string | null
  hint?: string
  required?: boolean
  className?: string
  children: React.ReactNode
}

export const FieldWrapper: React.FC<FieldWrapperProps> = ({ label, error, hint, required, className, children }) => (
  <div className={className}>
    {label && (
      <label className="block text-sm font-semibold text-foreground mb-1.5">
        {label}
        {required && <span className="text-danger ml-0.5">*</span>}
      </label>
    )}
    {children}
    {error ? (
      <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>
    ) : hint ? (
      <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
    ) : null}
  </div>
)

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string | null
  hint?: string
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, required, className, ...props }, ref) => (
    <FieldWrapper label={label} error={error} hint={hint} required={required} className={className}>
      <input
        ref={ref}
        required={required}
        className={cn(FIELD_BASE, 'h-11 px-3.5', error ? 'border-danger' : 'border-border')}
        {...props}
      />
    </FieldWrapper>
  )
)
Input.displayName = 'Input'

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string | null
  hint?: string
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, required, className, rows = 3, ...props }, ref) => (
    <FieldWrapper label={label} error={error} hint={hint} required={required} className={className}>
      <textarea
        ref={ref}
        rows={rows}
        required={required}
        className={cn(FIELD_BASE, 'px-3.5 py-2.5', error ? 'border-danger' : 'border-border')}
        {...props}
      />
    </FieldWrapper>
  )
)
Textarea.displayName = 'Textarea'

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string | null
  hint?: string
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, required, className, children, ...props }, ref) => (
    <FieldWrapper label={label} error={error} hint={hint} required={required} className={className}>
      <select
        ref={ref}
        required={required}
        className={cn(FIELD_BASE, 'h-11 px-3', error ? 'border-danger' : 'border-border')}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  )
)
Select.displayName = 'Select'
