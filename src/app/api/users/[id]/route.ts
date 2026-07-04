import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { Role } from '@prisma/client'
import { withRoleAuth, AuthenticatedRequest } from '@/lib/apiAuth'
import { userUpdateSchema, firstZodError } from '@/lib/validation'

type RouteContext = { params: Promise<{ id: string }> }

// Helper function to check user dependencies
async function checkUserDependencies(userId: number) {
  const [stockLogsCount, productsCount, categoriesCount] = await Promise.all([
    prisma.stockLog.count({
      where: { createdBy: userId }
    }),
    prisma.product.count({
      where: { createdBy: userId }
    }),
    prisma.category.count({
      where: { createdBy: userId }
    })
  ])

  return {
    stockLogs: stockLogsCount,
    products: productsCount,
    categories: categoriesCount,
    hasAnyData: stockLogsCount > 0 || productsCount > 0 || categoriesCount > 0
  }
}

export const GET = withRoleAuth(['OWNER'])(async (
  _request: AuthenticatedRequest,
  { params }: RouteContext
) => {
  try {
    const { id } = await params
    const userId = parseInt(id)

    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'ID ผู้ใช้ไม่ถูกต้อง' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        active: true,
        createdAt: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'ไม่พบผู้ใช้' },
        { status: 404 }
      )
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error('Get user error:', error)
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้' },
      { status: 500 }
    )
  }
})

export const PUT = withRoleAuth(['OWNER'])(async (
  request: AuthenticatedRequest,
  { params }: RouteContext
) => {
  try {
    const { id } = await params
    const userId = parseInt(id)

    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'ID ผู้ใช้ไม่ถูกต้อง' },
        { status: 400 }
      )
    }

    const parsed = userUpdateSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: firstZodError(parsed.error) },
        { status: 400 }
      )
    }
    const { name, role, password, active } = parsed.data

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!existingUser) {
      return NextResponse.json(
        { error: 'ไม่พบผู้ใช้' },
        { status: 404 }
      )
    }

    // Prepare update data
    const updateData: {
      name: string
      role: Role
      active: boolean
      password?: string
    } = {
      name,
      role: (role as Role) || existingUser.role,
      active: active !== undefined ? active : existingUser.active
    }

    // Hash new password if provided
    if (password) {
      updateData.password = await bcrypt.hash(password, 10)
    }

    // Update user
    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        active: true,
        createdAt: true
      }
    })

    return NextResponse.json(user)
  } catch (error) {
    console.error('Update user error:', error)
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการอัปเดตผู้ใช้' },
      { status: 500 }
    )
  }
})

export const DELETE = withRoleAuth(['OWNER'])(async (
  _request: AuthenticatedRequest,
  { params }: RouteContext
) => {
  try {
    const { id } = await params
    const userId = parseInt(id)

    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'ID ผู้ใช้ไม่ถูกต้อง' },
        { status: 400 }
      )
    }

    // Don't allow deleting the main owner (user ID 1)
    if (userId === 1) {
      return NextResponse.json(
        { error: 'ไม่สามารถลบเจ้าของร้านหลักได้' },
        { status: 403 }
      )
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!existingUser) {
      return NextResponse.json(
        { error: 'ไม่พบผู้ใช้' },
        { status: 404 }
      )
    }

    // Check if user has any related data (to prevent data integrity issues)
    const dependencies = await checkUserDependencies(userId)

    if (dependencies.hasAnyData) {
      // Instead of deleting, deactivate the user to preserve data integrity
      await prisma.user.update({
        where: { id: userId },
        data: { active: false }
      })

      // Provide detailed information about why user cannot be deleted
      const relatedDataInfo = []
      if (dependencies.stockLogs > 0) relatedDataInfo.push(`ประวัติสต็อก ${dependencies.stockLogs} รายการ`)
      if (dependencies.products > 0) relatedDataInfo.push(`สินค้า ${dependencies.products} รายการ`)
      if (dependencies.categories > 0) relatedDataInfo.push(`หมวดหมู่ ${dependencies.categories} รายการ`)

      return NextResponse.json({
        success: true,
        message: `ผู้ใช้มีข้อมูลที่เกี่ยวข้อง (${relatedDataInfo.join(', ')}) จึงทำการปิดใช้งานแทนการลบ`,
        data: {
          userId,
          action: 'deactivated',
          relatedData: dependencies
        }
      })
    } else {
      // Safe to delete if no related data
      await prisma.user.delete({
        where: { id: userId }
      })

      return NextResponse.json({
        success: true,
        message: 'ลบผู้ใช้เรียบร้อยแล้ว',
        data: {
          userId,
          action: 'deleted'
        }
      })
    }
  } catch (error) {
    console.error('Delete user error:', error)
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการลบผู้ใช้' },
      { status: 500 }
    )
  }
})
