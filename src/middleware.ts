// src/middleware.ts
// Server-side page protection. Runs on the Edge runtime, so JWT verification
// uses `jose` (the `jsonwebtoken` package used by API routes is Node-only).
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

interface TokenPayload {
  userId: number
  username: string
  role: 'STAFF' | 'OWNER'
  name: string
}

async function verifyTokenEdge(token: string): Promise<TokenPayload | null> {
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET)
    const { payload } = await jwtVerify(token, secret)
    return payload as unknown as TokenPayload
  } catch {
    return null
  }
}

function clearAuthCookie(response: NextResponse): NextResponse {
  response.cookies.set('auth-token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return response
}

// Pages that require login (any role)
const PROTECTED_ROUTES = [
  '/dashboard',
  '/products',
  '/staff',
  '/daily-usage',
  '/weekly-report',
  '/stock-alerts',
  '/stock-history',
  '/user-management',
]

// Pages that require the OWNER role
const OWNER_ONLY_ROUTES = ['/dashboard', '/products', '/user-management']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const token = request.cookies.get('auth-token')?.value
  const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route))
  const isLoginPage = pathname === '/login'

  // Already logged in and visiting /login → send to the right home page
  if (isLoginPage && token) {
    const user = await verifyTokenEdge(token)
    if (user) {
      const redirectUrl = user.role === 'OWNER' ? '/dashboard' : '/staff'
      return NextResponse.redirect(new URL(redirectUrl, request.url))
    }
    // Invalid token: clear it and let them see the login page
    return clearAuthCookie(NextResponse.next())
  }

  if (isProtectedRoute) {
    // Not logged in → login page, remember where they came from
    if (!token) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirectTo', pathname)
      return NextResponse.redirect(loginUrl)
    }

    const user = await verifyTokenEdge(token)

    // Invalid/expired token → clear cookie and go to login
    if (!user) {
      return clearAuthCookie(NextResponse.redirect(new URL('/login', request.url)))
    }

    // Role-based access (the staff page is used by both roles — OWNER records stock too)
    if (user.role !== 'OWNER' && OWNER_ONLY_ROUTES.some(route => pathname.startsWith(route))) {
      return NextResponse.redirect(new URL('/staff', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/products/:path*',
    '/staff/:path*',
    '/daily-usage/:path*',
    '/weekly-report/:path*',
    '/stock-alerts/:path*',
    '/stock-history/:path*',
    '/user-management/:path*',
    '/login',
  ],
}
