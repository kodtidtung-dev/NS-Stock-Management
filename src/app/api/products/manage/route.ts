import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withRoleAuth, AuthenticatedRequest } from '@/lib/apiAuth'
import { productSchema, firstZodError } from '@/lib/validation'

// GET: ดูสินค้าทั้งหมดสำหรับการจัดการ (เจ้าของร้านเท่านั้น)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const GET = withRoleAuth(['OWNER'])(async (_request: AuthenticatedRequest) => {
  try {
    const products = await prisma.product.findMany({
      select: {
        id: true,
        name: true,
        categoryId: true,
        unit: true,
        minimumStock: true,
        description: true,
        active: true,
        createdAt: true,
        updatedAt: true,
        category: { select: { name: true } },
        creator: { select: { name: true } },
        stockLogs: {
          select: {
            quantityRemaining: true,
            date: true
          },
          orderBy: { date: 'desc' },
          take: 1
        }
      },
      orderBy: [
        { active: 'desc' }, // Active products first
        { name: 'asc' }
      ]
    })

    const productsWithStock = products.map(product => {
      const latestStock = product.stockLogs[0]
      return {
        id: product.id,
        name: product.name,
        category: product.category?.name || 'ไม่มีหมวดหมู่',
        categoryId: product.categoryId,
        unit: product.unit,
        minimumStock: product.minimumStock,
        description: product.description,
        active: product.active,
        currentStock: latestStock?.quantityRemaining || 0,
        lastStockUpdate: latestStock?.date || null,
        createdBy: product.creator.name,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      }
    })

    return NextResponse.json({
      success: true,
      data: productsWithStock
    })

  } catch (error) {
    console.error('Products manage GET error:', error)
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาด' },
      { status: 500 }
    )
  }
})

// POST: เพิ่มสินค้าใหม่
export const POST = withRoleAuth(['OWNER'])(async (request: AuthenticatedRequest) => {
  try {
    const parsed = productSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: firstZodError(parsed.error) },
        { status: 400 }
      )
    }
    const { name, categoryId, unit, minimumStock, description } = parsed.data

    // ตรวจสอบว่า category มีอยู่จริงหรือไม่
    if (categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId, active: true }
      })

      if (!category) {
        return NextResponse.json(
          { success: false, message: 'ไม่พบหมวดหมู่ที่ระบุ' },
          { status: 400 }
        )
      }
    }

    const product = await prisma.product.create({
      data: {
        name,
        categoryId: categoryId || null,
        unit,
        minimumStock,
        description: description || null,
        createdBy: request.user.userId
      },
      select: {
        id: true,
        name: true,
        categoryId: true,
        unit: true,
        minimumStock: true,
        description: true,
        active: true,
        createdAt: true,
        category: { select: { name: true } },
        creator: { select: { name: true } }
      }
    })

    return NextResponse.json({
      success: true,
      message: 'เพิ่มสินค้าสำเร็จ',
      data: {
        id: product.id,
        name: product.name,
        category: product.category?.name || 'ไม่มีหมวดหมู่',
        categoryId: product.categoryId,
        unit: product.unit,
        minimumStock: product.minimumStock,
        description: product.description,
        active: product.active,
        createdBy: product.creator.name,
        createdAt: product.createdAt
      }
    })

  } catch (error) {
    console.error('Products manage POST error:', error)
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาด' },
      { status: 500 }
    )
  }
})
