// src/app/api/auth/me/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { API_MESSAGES, HTTP_STATUS } from '@/lib/constants'
import { withAuth, AuthenticatedRequest } from '@/lib/apiAuth'
import { logger } from '@/lib/logger'

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    // Get fresh user data
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId, active: true },
      select: {
        id: true,
        username: true,
        role: true,
        name: true,
        createdAt: true,
        active: true,
      },
    })

    if (!user) {
      logger.debug('❌ User not found or inactive:', request.user.userId)
      return NextResponse.json(
        { error: API_MESSAGES.AUTH.UNAUTHORIZED },
        { status: HTTP_STATUS.UNAUTHORIZED }
      )
    }

    return NextResponse.json({ user }, { status: HTTP_STATUS.OK })
  } catch (error) {
    logger.error('Get user error:', error)
    return NextResponse.json(
      { error: API_MESSAGES.GENERAL.INTERNAL_ERROR },
      { status: HTTP_STATUS.INTERNAL_ERROR }
    )
  }
})
