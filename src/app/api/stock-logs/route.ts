// src/app/api/stock-logs/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { API_MESSAGES, HTTP_STATUS } from '@/lib/constants'
import { logger } from '@/lib/logger'
import { getCurrentDateThailand, toThailandDateString } from '@/lib/timezone'
import { withAuth, AuthenticatedRequest, noCacheJson } from '@/lib/apiAuth'
import { bulkStockLogsSchema, singleStockLogSchema, firstZodError } from '@/lib/validation'

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(request.url)
    const productId = searchParams.get('productId')
    const limit = parseInt(searchParams.get('limit') || '10')

    const where: { productId?: number } = {}
    if (productId) {
      where.productId = parseInt(productId)
    }

    const stockLogs = await prisma.stockLog.findMany({
      where,
      include: {
        product: {
          select: {
            name: true,
            unit: true,
          },
        },
        user: {
          select: {
            name: true,
            username: true,
          },
        },
      },
      orderBy: { date: 'desc' },
      take: limit,
    })

    return noCacheJson({ stockLogs }, { status: HTTP_STATUS.OK })
  } catch (error) {
    console.error('Get stock logs error:', error)
    return NextResponse.json(
      { error: API_MESSAGES.GENERAL.INTERNAL_ERROR },
      { status: HTTP_STATUS.INTERNAL_ERROR }
    )
  }
})

export const POST = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const body = await request.json()
    logger.debug('POST /api/stock-logs: Request body:', JSON.stringify(body, null, 2))

    // Handle bulk stock data submission (from staff page)
    if (body.stockLogs && Array.isArray(body.stockLogs)) {
      const parsed = bulkStockLogsSchema.safeParse(body)
      if (!parsed.success) {
        const details = parsed.error.issues.map(
          (issue) => `${issue.path.join('.')}: ${issue.message}`
        )
        console.error('POST /api/stock-logs: Validation failed:', details)
        return NextResponse.json(
          {
            error: 'Validation failed',
            details,
            totalItems: body.stockLogs.length
          },
          { status: HTTP_STATUS.BAD_REQUEST }
        )
      }

      const { stockLogs } = parsed.data
      const stockDate = getCurrentDateThailand() // Use Thailand timezone

      try {
        // Check all products in one query instead of one query per item
        const productIds = stockLogs.map(item => item.productId)
        const existingProducts = await prisma.product.findMany({
          where: { id: { in: productIds }, active: true },
          select: { id: true },
        })
        const existingIds = new Set(existingProducts.map(p => p.id))

        const errors = stockLogs
          .filter(item => !existingIds.has(item.productId))
          .map(item => `Product with ID ${item.productId} not found`)

        const validItems = stockLogs.filter(item => existingIds.has(item.productId))

        // Upsert all valid items atomically (all succeed or none written)
        const createdLogs = validItems.length > 0
          ? await prisma.$transaction(
              validItems.map(({ productId, quantityRemaining, notes }) =>
                prisma.stockLog.upsert({
                  where: {
                    productId_date: {
                      productId,
                      date: stockDate
                    }
                  },
                  create: {
                    productId,
                    date: stockDate,
                    quantityRemaining,
                    createdBy: request.user.userId,
                    notes: notes || null,
                  },
                  update: {
                    quantityRemaining,
                    notes: notes || null,
                  }
                })
              )
            )
          : []

        return noCacheJson(
          {
            message: `Successfully processed ${createdLogs.length} stock logs`,
            stockLogs: createdLogs,
            processed: createdLogs.length,
            total: stockLogs.length,
            errors: errors.length > 0 ? errors : undefined
          },
          { status: createdLogs.length > 0 ? HTTP_STATUS.CREATED : HTTP_STATUS.BAD_REQUEST }
        )
      } catch (error) {
        console.error('Bulk stock log error:', error)
        return NextResponse.json(
          {
            error: 'Failed to process bulk stock data',
            details: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString()
          },
          { status: HTTP_STATUS.INTERNAL_ERROR }
        )
      }
    }

    // Handle single stock log creation (legacy)
    const parsedSingle = singleStockLogSchema.safeParse(body)
    if (!parsedSingle.success) {
      return NextResponse.json(
        { error: firstZodError(parsedSingle.error) },
        { status: HTTP_STATUS.BAD_REQUEST }
      )
    }
    const { productId, date, quantityRemaining, notes } = parsedSingle.data

    const stockDate = new Date(date)
    if (isNaN(stockDate.getTime())) {
      return NextResponse.json(
        { error: API_MESSAGES.STOCK.INVALID_DATE },
        { status: HTTP_STATUS.BAD_REQUEST }
      )
    }

    // Convert to Thailand timezone string format
    const stockDateString = toThailandDateString(stockDate)

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId, active: true },
    })

    if (!product) {
      return NextResponse.json(
        { error: API_MESSAGES.PRODUCTS.NOT_FOUND },
        { status: HTTP_STATUS.NOT_FOUND }
      )
    }

    try {
      // Create stock log (will fail if duplicate productId + date)
      const stockLog = await prisma.stockLog.create({
        data: {
          productId,
          date: stockDateString,
          quantityRemaining,
          createdBy: request.user.userId,
          notes: notes || null,
        },
        include: {
          product: {
            select: {
              name: true,
              unit: true,
            },
          },
          user: {
            select: {
              name: true,
            },
          },
        },
      })

      return noCacheJson(
        {
          message: API_MESSAGES.STOCK.LOG_CREATED,
          stockLog,
        },
        { status: HTTP_STATUS.CREATED }
      )
    } catch (error: unknown) {
      // Handle unique constraint violation
      const prismaError = error as { code?: string }
      if (prismaError.code === 'P2002') {
        return NextResponse.json(
          { error: API_MESSAGES.STOCK.DUPLICATE_LOG },
          { status: HTTP_STATUS.CONFLICT }
        )
      }
      throw error
    }
  } catch (error) {
    console.error('Create stock log error:', error)
    return NextResponse.json(
      { error: API_MESSAGES.GENERAL.INTERNAL_ERROR },
      { status: HTTP_STATUS.INTERNAL_ERROR }
    )
  }
})
