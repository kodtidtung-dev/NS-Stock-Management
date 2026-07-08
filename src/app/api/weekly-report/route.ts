import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth, AuthenticatedRequest } from '@/lib/apiAuth'

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(request.url)
    const weekOffset = parseInt(searchParams.get('week') || '0')

    // Calculate week dates
    const now = new Date()
    const currentWeekStart = new Date(now)
    currentWeekStart.setDate(now.getDate() - now.getDay() - (weekOffset * 7))
    currentWeekStart.setHours(0, 0, 0, 0)

    const currentWeekEnd = new Date(currentWeekStart)
    currentWeekEnd.setDate(currentWeekStart.getDate() + 6)
    currentWeekEnd.setHours(23, 59, 59, 999)

    // Previous week for comparison
    const prevWeekStart = new Date(currentWeekStart)
    prevWeekStart.setDate(currentWeekStart.getDate() - 7)
    
    const prevWeekEnd = new Date(currentWeekEnd)
    prevWeekEnd.setDate(currentWeekEnd.getDate() - 7)

    // Get all products
    const products = await prisma.product.findMany({
      where: { active: true },
      include: {
        stockLogs: {
          where: {
            date: {
              gte: prevWeekStart.toISOString().split('T')[0],
              lte: currentWeekEnd.toISOString().split('T')[0]
            }
          },
          orderBy: { date: 'asc' }
        }
      }
    })

    // Index stock quantities by product + day for O(1) lookups
    // (replaces repeated .find() scans over every log for every product × day)
    const stockByProductDay = new Map<string, number>()
    for (const product of products) {
      for (const log of product.stockLogs) {
        const logDate = new Date(log.date)
        logDate.setHours(0, 0, 0, 0)
        stockByProductDay.set(`${product.id}:${logDate.getTime()}`, log.quantityRemaining)
      }
    }

    const getUsedOnDay = (productId: number, day: Date): number | null => {
      const yesterday = new Date(day)
      yesterday.setDate(day.getDate() - 1)

      const todayQty = stockByProductDay.get(`${productId}:${day.getTime()}`)
      const yesterdayQty = stockByProductDay.get(`${productId}:${yesterday.getTime()}`)

      if (todayQty === undefined || yesterdayQty === undefined) return null
      const used = yesterdayQty - todayQty
      return used > 0 ? used : null
    }

    // Calculate weekly usage for current week
    const currentWeekUsage = new Map<string, number>()
    const prevWeekUsage = new Map<string, number>()
    const dailyUsage: Array<{
      date: string
      totalItems: number
      products: Array<{
        name: string
        used: number
        unit: string
      }>
    }> = []

    // Process each day of current week
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(currentWeekStart)
      currentDate.setDate(currentWeekStart.getDate() + i)
      currentDate.setHours(0, 0, 0, 0)

      const dayProducts: Array<{
        name: string
        used: number
        unit: string
      }> = []

      for (const product of products) {
        const used = getUsedOnDay(product.id, currentDate)
        if (used !== null) {
          dayProducts.push({
            name: product.name,
            used: used,
            unit: product.unit
          })

          // Add to weekly totals
          currentWeekUsage.set(product.name, (currentWeekUsage.get(product.name) || 0) + used)
        }
      }

      if (dayProducts.length > 0) {
        dailyUsage.push({
          date: currentDate.toISOString().split('T')[0],
          totalItems: dayProducts.length,
          products: dayProducts.sort((a, b) => b.used - a.used)
        })
      }
    }

    // Calculate previous week usage for trends
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(prevWeekStart)
      currentDate.setDate(prevWeekStart.getDate() + i)
      currentDate.setHours(0, 0, 0, 0)

      for (const product of products) {
        const used = getUsedOnDay(product.id, currentDate)
        if (used !== null) {
          prevWeekUsage.set(product.name, (prevWeekUsage.get(product.name) || 0) + used)
        }
      }
    }

    // Convert usage maps to arrays with product info
    const currentWeekArray = Array.from(currentWeekUsage.entries()).map(([name, totalUsed]) => {
      const product = products.find(p => p.name === name)
      return {
        name,
        totalUsed: totalUsed as number,
        unit: product?.unit || '',
        dailyAverage: (totalUsed as number) / 7
      }
    })

    // Sort and get top/bottom products
    const mostUsedProducts = currentWeekArray
      .sort((a, b) => b.totalUsed - a.totalUsed)
      .slice(0, 5)

    const leastUsedProducts = currentWeekArray
      .sort((a, b) => a.totalUsed - b.totalUsed)
      .slice(0, 5)

    // Calculate trends
    const trends = Array.from(currentWeekUsage.entries()).map(([name, currentUsed]) => {
      const prevUsed = prevWeekUsage.get(name) || 0
      const percentage = prevUsed > 0 ? ((currentUsed as number - prevUsed) / prevUsed) * 100 : 0
      
      let trend: 'up' | 'down' | 'stable' = 'stable'
      if (percentage > 5) trend = 'up'
      else if (percentage < -5) trend = 'down'

      return {
        productName: name,
        trend,
        percentage,
        currentWeek: currentUsed as number,
        previousWeek: prevUsed
      }
    })

    // Calculate total usage
    const totalUsage = Array.from(currentWeekUsage.values()).reduce((sum, usage) => sum + (usage as number), 0)

    const responseData = {
      weekStart: currentWeekStart.toISOString().split('T')[0],
      weekEnd: currentWeekEnd.toISOString().split('T')[0],
      summary: {
        totalUsage,
        totalProducts: currentWeekArray.length,
        mostUsedProducts,
        leastUsedProducts
      },
      dailyUsage: dailyUsage.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
      trends: trends.sort((a, b) => Math.abs(b.percentage) - Math.abs(a.percentage))
    }

    return NextResponse.json(responseData)
  } catch (error) {
    console.error('Weekly report API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})