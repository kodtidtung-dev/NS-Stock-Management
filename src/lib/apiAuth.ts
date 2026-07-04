// src/lib/apiAuth.ts
import { NextRequest, NextResponse } from 'next/server'
import { getTokenFromRequest, verifyToken, JWTPayload } from '@/lib/auth'
import { API_MESSAGES, HTTP_STATUS } from '@/lib/constants'

export interface AuthenticatedRequest extends NextRequest {
  user: JWTPayload
}

export function withAuth<T extends unknown[]>(
  handler: (request: AuthenticatedRequest, ...args: T) => Promise<NextResponse>
) {
  return async (request: NextRequest, ...args: T): Promise<NextResponse> => {
    try {
      // Get token from request
      const token = getTokenFromRequest(request)

      if (!token) {
        return NextResponse.json(
          { error: API_MESSAGES.AUTH.UNAUTHORIZED },
          { status: HTTP_STATUS.UNAUTHORIZED }
        )
      }

      // Verify token
      const payload = verifyToken(token)

      if (!payload) {
        return NextResponse.json(
          { error: API_MESSAGES.AUTH.TOKEN_EXPIRED },
          { status: HTTP_STATUS.UNAUTHORIZED }
        )
      }

      // Add user to request
      const authenticatedRequest = request as AuthenticatedRequest
      authenticatedRequest.user = payload

      // Call the actual handler
      return handler(authenticatedRequest, ...args)
    } catch (error) {
      console.error('Authentication error:', error)
      return NextResponse.json(
        { error: API_MESSAGES.GENERAL.INTERNAL_ERROR },
        { status: HTTP_STATUS.INTERNAL_ERROR }
      )
    }
  }
}

export function withRoleAuth(allowedRoles: Array<'OWNER' | 'STAFF'>) {
  return function <T extends unknown[]>(
    handler: (request: AuthenticatedRequest, ...args: T) => Promise<NextResponse>
  ) {
    return withAuth(async (request: AuthenticatedRequest, ...args: T) => {
      // Check if user role is allowed
      if (!allowedRoles.includes(request.user.role)) {
        return NextResponse.json(
          { error: API_MESSAGES.AUTH.FORBIDDEN },
          { status: HTTP_STATUS.FORBIDDEN }
        )
      }

      return handler(request, ...args)
    })
  }
}

// JSON response with headers that force clients/proxies to always fetch fresh data
export function noCacheJson<T>(data: T, init?: { status?: number }): NextResponse {
  const response = NextResponse.json(data, { status: init?.status ?? 200 })
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  response.headers.set('Pragma', 'no-cache')
  response.headers.set('Expires', '0')
  return response
}
