'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { LayoutDashboard, ClipboardEdit, Package, BarChart3, Users, History, LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

const OWNER_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'หน้าหลัก', icon: LayoutDashboard },
  { href: '/staff', label: 'บันทึก', icon: ClipboardEdit },
  { href: '/products', label: 'สินค้า', icon: Package },
  { href: '/weekly-report', label: 'รายงาน', icon: BarChart3 },
  { href: '/user-management', label: 'ผู้ใช้', icon: Users },
]

const STAFF_ITEMS: NavItem[] = [
  { href: '/staff', label: 'บันทึกสต็อก', icon: ClipboardEdit },
  { href: '/stock-history', label: 'ประวัติ', icon: History },
]

const BottomNav: React.FC = () => {
  const { user } = useAuth()
  const pathname = usePathname()

  const items = user?.role === 'OWNER' ? OWNER_ITEMS : STAFF_ITEMS

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-black border-t border-zinc-800 shadow-[0_-4px_16px_rgba(0,0,0,0.35)] pb-[env(safe-area-inset-bottom)] anim-rise">
      <div className="max-w-lg mx-auto flex items-stretch">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-[56px] transition-colors',
                active ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              )}
            >
              <span
                className={cn(
                  'flex items-center justify-center w-10 h-6 rounded-full transition-colors',
                  active && 'bg-white/15'
                )}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className={cn('text-[11px] leading-tight', active ? 'font-bold' : 'font-medium')}>
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export default BottomNav
