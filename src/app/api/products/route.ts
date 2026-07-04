// src/app/api/products/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { API_MESSAGES, HTTP_STATUS } from '@/lib/constants'
import { withAuth, withRoleAuth, AuthenticatedRequest, noCacheJson } from '@/lib/apiAuth'
import { productSchema, firstZodError } from '@/lib/validation'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const GET = withAuth(async (_request: AuthenticatedRequest) => {
  try {
    // Get products with optimized query - use compound index for better performance
    const products = await prisma.product.findMany({
      where: {
        active: true, // Filter for active products first (uses compound index)
      },
      include: {
        category: {
          select: { name: true }
        },
      },
      orderBy: [
        { name: 'asc' }
      ]
    })

    // Get latest stock for each product in a separate query
    const productIds = products.map(p => p.id)
    const stockLogs = await prisma.stockLog.findMany({
      where: {
        productId: { in: productIds }
      },
      orderBy: { date: 'desc' },
      distinct: ['productId'],
    })

    // Create a map for faster lookup
    const stockMap = new Map(stockLogs.map(stock => [stock.productId, stock]))

    // Transform data to include current stock and alert status
    const productsWithStock = products.map(product => {
      const latestStock = stockMap.get(product.id)
      const currentStock = latestStock?.quantityRemaining || 0
      const isLowStock = currentStock <= product.minimumStock

      return {
        id: product.id,
        name: product.name,
        category: product.category,
        categoryId: product.categoryId,
        unit: product.unit,
        minimumStock: product.minimumStock,
        currentStock,
        isLowStock,
        active: product.active,
        lastUpdated: latestStock?.date || null,
        lastUpdatedBy: latestStock?.createdBy || null,
      }
    })

    // Per-user data: no CDN/browser caching (client-side caching handled by useApiCache)
    return noCacheJson({ products: productsWithStock }, { status: HTTP_STATUS.OK })
  } catch (error) {
    console.error('Get products error:', error)
    return NextResponse.json(
      { error: API_MESSAGES.GENERAL.INTERNAL_ERROR },
      { status: HTTP_STATUS.INTERNAL_ERROR }
    )
  }
})

export const POST = withRoleAuth(['OWNER'])(async (request: AuthenticatedRequest) => {
  try {
    const parsed = productSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: firstZodError(parsed.error) },
        { status: HTTP_STATUS.BAD_REQUEST }
      )
    }
    const { name, unit, minimumStock, categoryId, description } = parsed.data

    // Check for duplicate product name
    const existingProduct = await prisma.product.findFirst({
      where: { name, active: true },
    })

    if (existingProduct) {
      return NextResponse.json(
        { error: API_MESSAGES.PRODUCTS.DUPLICATE_NAME },
        { status: HTTP_STATUS.CONFLICT }
      )
    }

    // Validate category if provided
    if (categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId, active: true }
      })

      if (!category) {
        return NextResponse.json(
          { error: 'ไม่พบหมวดหมู่ที่ระบุ' },
          { status: HTTP_STATUS.BAD_REQUEST }
        )
      }
    }

    // Create new product
    const product = await prisma.product.create({
      data: {
        name,
        unit,
        minimumStock,
        categoryId: categoryId || null,
        description: description || null,
        createdBy: request.user.userId,
      },
    })

    return noCacheJson(
      {
        message: API_MESSAGES.PRODUCTS.CREATED_SUCCESS,
        product,
      },
      { status: HTTP_STATUS.CREATED }
    )
  } catch (error) {
    console.error('Create product error:', error)
    return NextResponse.json(
      { error: API_MESSAGES.GENERAL.INTERNAL_ERROR },
      { status: HTTP_STATUS.INTERNAL_ERROR }
    )
  }
})
