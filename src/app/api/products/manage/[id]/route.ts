import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withRoleAuth, AuthenticatedRequest, noCacheJson } from '@/lib/apiAuth'
import { productUpdateSchema, productPatchSchema, firstZodError } from '@/lib/validation'

type RouteContext = { params: Promise<{ id: string }> }

function parseProductId(id: string): number | null {
  const productId = parseInt(id)
  return isNaN(productId) ? null : productId
}

const invalidIdResponse = () =>
  NextResponse.json(
    { success: false, message: 'ID สินค้าไม่ถูกต้อง' },
    { status: 400 }
  )

const notFoundResponse = () =>
  NextResponse.json(
    { success: false, message: 'ไม่พบสินค้าที่ระบุ' },
    { status: 404 }
  )

// PUT: แก้ไขสินค้า
export const PUT = withRoleAuth(['OWNER'])(async (
  request: AuthenticatedRequest,
  { params }: RouteContext
) => {
  try {
    const { id } = await params
    const productId = parseProductId(id)
    if (productId === null) return invalidIdResponse()

    const parsed = productUpdateSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: firstZodError(parsed.error) },
        { status: 400 }
      )
    }
    const { name, categoryId, unit, minimumStock, description, active } = parsed.data

    // ตรวจสอบว่าสินค้ามีอยู่จริง
    const existingProduct = await prisma.product.findUnique({
      where: { id: productId }
    })

    if (!existingProduct) return notFoundResponse()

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

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: {
        name,
        categoryId: categoryId || null,
        unit,
        minimumStock,
        description: description || null,
        active: active !== undefined ? active : existingProduct.active,
        updatedAt: new Date()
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
        updatedAt: true,
        category: { select: { name: true } },
        creator: { select: { name: true } }
      }
    })

    return noCacheJson({
      success: true,
      message: 'แก้ไขสินค้าสำเร็จ',
      data: {
        id: updatedProduct.id,
        name: updatedProduct.name,
        category: updatedProduct.category?.name || 'ไม่มีหมวดหมู่',
        categoryId: updatedProduct.categoryId,
        unit: updatedProduct.unit,
        minimumStock: updatedProduct.minimumStock,
        description: updatedProduct.description,
        active: updatedProduct.active,
        createdBy: updatedProduct.creator.name,
        createdAt: updatedProduct.createdAt,
        updatedAt: updatedProduct.updatedAt
      }
    })

  } catch (error) {
    console.error('Products manage PUT error:', error)
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาด' },
      { status: 500 }
    )
  }
})

// DELETE: ลบสินค้า (hard delete พร้อมประวัติสต็อก)
export const DELETE = withRoleAuth(['OWNER'])(async (
  _request: AuthenticatedRequest,
  { params }: RouteContext
) => {
  try {
    const { id } = await params
    const productId = parseProductId(id)
    if (productId === null) return invalidIdResponse()

    // ตรวจสอบว่าสินค้ามีอยู่จริง
    const existingProduct = await prisma.product.findUnique({
      where: { id: productId }
    })

    if (!existingProduct) return notFoundResponse()

    // Hard delete - ลบข้อมูลที่เกี่ยวข้องก่อนแล้วลบสินค้า
    // 1. ลบ StockLog ที่เกี่ยวข้องกับสินค้านี้ก่อน
    await prisma.stockLog.deleteMany({
      where: { productId: productId }
    })

    // 2. ลบสินค้า
    const deletedProduct = await prisma.product.delete({
      where: { id: productId },
      select: {
        id: true,
        name: true
      }
    })

    return noCacheJson({
      success: true,
      message: 'ลบสินค้าสำเร็จ',
      data: deletedProduct
    })

  } catch (error) {
    console.error('Products manage DELETE error:', error)
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาด' },
      { status: 500 }
    )
  }
})

// PATCH: เปลี่ยนสถานะสินค้า (active/inactive)
export const PATCH = withRoleAuth(['OWNER'])(async (
  request: AuthenticatedRequest,
  { params }: RouteContext
) => {
  try {
    const { id } = await params
    const productId = parseProductId(id)
    if (productId === null) return invalidIdResponse()

    const parsed = productPatchSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: firstZodError(parsed.error) },
        { status: 400 }
      )
    }
    const { active } = parsed.data

    // ตรวจสอบว่าสินค้ามีอยู่จริง
    const existingProduct = await prisma.product.findUnique({
      where: { id: productId }
    })

    if (!existingProduct) return notFoundResponse()

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: {
        active: active,
        updatedAt: new Date()
      },
      select: {
        id: true,
        name: true,
        active: true,
        updatedAt: true
      }
    })

    return noCacheJson({
      success: true,
      message: active ? 'เปิดใช้งานสินค้าสำเร็จ' : 'ปิดใช้งานสินค้าสำเร็จ',
      data: updatedProduct
    })

  } catch (error) {
    console.error('Products manage PATCH error:', error)
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาด' },
      { status: 500 }
    )
  }
})
