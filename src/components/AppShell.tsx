'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import BottomNav from './BottomNav'

// หน้าที่ไม่ต้องแสดง navigation
const BARE_PATHS = ['/', '/login']

const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth()
  const pathname = usePathname()

  const showNav = !!user && !BARE_PATHS.includes(pathname)

  return (
    <>
      {/* เผื่อพื้นที่ด้านล่างไม่ให้ BottomNav บังเนื้อหา */}
      <div className={showNav ? 'pb-20' : undefined}>{children}</div>
      {showNav && <BottomNav />}
    </>
  )
}

export default AppShell
