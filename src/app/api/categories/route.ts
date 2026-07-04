import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth, withRoleAuth, AuthenticatedRequest } from '@/lib/apiAuth'
import { categoryCreateSchema, firstZodError } from '@/lib/validation'

// GET: ดูหมวดหมู่ทั้งหมด
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const GET = withAuth(async (_request: AuthenticatedRequest) => {
  try {
    const categories = await prisma.category.findMany({
      where: { active: true },
      include: {
        _count: {
          select: { products: true }
        },
        creator: {
          select: { name: true }
        }
      },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: categories.map(cat => ({
        id: cat.id,
        name: cat.name,
        description: cat.description,
        productCount: cat._count.products,
        createdBy: cat.creator.name,
        createdAt: cat.createdAt
      }))
    })

  } catch (error) {
    console.error('Categories GET error:', error)
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาด' },
      { status: 500 }
    )
  }
})

// POST: เพิ่มหมวดหมู่ใหม่ (เจ้าของร้านเท่านั้น)
export const POST = withRoleAuth(['OWNER'])(async (request: AuthenticatedRequest) => {
  try {
    const parsed = categoryCreateSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: firstZodError(parsed.error) },
        { status: 400 }
      )
    }
    const { name, description } = parsed.data

    // ตรวจสอบว่าชื่อซ้ำหรือไม่
    const existing = await prisma.category.findUnique({
      where: { name }
    })

    if (existing) {
      return NextResponse.json(
        { success: false, message: 'หมวดหมู่นี้มีอยู่แล้ว' },
        { status: 400 }
      )
    }

    const category = await prisma.category.create({
      data: {
        name,
        description: description || null,
        createdBy: request.user.userId
      },
      include: {
        creator: { select: { name: true } }
      }
    })

    return NextResponse.json({
      success: true,
      message: 'เพิ่มหมวดหมู่สำเร็จ',
      data: {
        id: category.id,
        name: category.name,
        description: category.description,
        createdBy: category.creator.name,
        createdAt: category.createdAt
      }
    })

  } catch (error) {
    console.error('Categories POST error:', error)
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาด' },
      { status: 500 }
    )
  }
})
