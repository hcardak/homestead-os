import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  checkRateLimit,
  getIdentifier,
  getRateLimitHeaders,
  rateLimitPresets,
} from "./lib/rate-limit";

// Rate limit sensitive routes (auth endpoints)
const authRateLimitRoutes = ["/login", "/signup", "/forgot-password"];

// ============================================
// Security Headers
// ============================================

const securityHeaders = {
  // Prevent clickjacking
  "X-Frame-Options": "DENY",

  // Prevent MIME type sniffing
  "X-Content-Type-Options": "nosniff",

  // Enable XSS protection (legacy browsers)
  "X-XSS-Protection": "1; mode=block",

  // Control referrer information
  "Referrer-Policy": "strict-origin-when-cross-origin",

  // DNS prefetch control
  "X-DNS-Prefetch-Control": "on",

  // Permissions Policy (formerly Feature Policy)
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), interest-cohort=()",

  // Content Security Policy
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://*.firebaseapp.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.googleusercontent.com https://*.google.com https://firebasestorage.googleapis.com",
    "connect-src 'self' https://*.googleapis.com https://*.google.com https://*.firebaseio.com https://*.cloudfunctions.net wss://*.firebaseio.com",
    "frame-src 'self' https://*.firebaseapp.com https://*.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; "),

  // Strict Transport Security (HSTS)
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
};

// ============================================
// Helper Functions
// ============================================

function getClientIp(request: NextRequest): string {
  // Vercel
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    return xForwardedFor.split(",")[0].trim();
  }

  // Cloudflare
  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp) return cfConnectingIp;

  // Real IP
  const xRealIp = request.headers.get("x-real-ip");
  if (xRealIp) return xRealIp;

  return "unknown";
}

function applySecurityHeaders(response: NextResponse): NextResponse {
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

// ============================================
// Proxy (renamed from Middleware in Next.js 16)
// ============================================

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = getClientIp(request);

  // ============================================
  // Rate Limiting
  // ============================================

  // Only rate limit POST requests to auth routes (actual login/signup attempts)
  // GET requests (page loads) use the general rate limit instead
  const isAuthRateLimitRoute = authRateLimitRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isAuthRateLimitRoute && request.method === "POST") {
    const identifier = getIdentifier(ip, undefined, pathname);
    const result = checkRateLimit(identifier, rateLimitPresets.auth);

    if (!result.success) {
      const response = NextResponse.json(
        {
          error: "Too many requests",
          message: "Please try again later",
          retryAfter: Math.ceil((result.resetAt - Date.now()) / 1000),
        },
        { status: 429 }
      );

      const headers = getRateLimitHeaders(result);
      Object.entries(headers).forEach(([key, value]) => {
        response.headers.set(key, value);
      });

      return applySecurityHeaders(response);
    }
  }

  // Skip rate limiting in development mode
  const isDev = process.env.NODE_ENV === "development";

  // General rate limit for page routes only (not assets/api)
  // Only apply in production
  if (!isDev) {
    const generalIdentifier = getIdentifier(ip);
    const generalResult = checkRateLimit(
      generalIdentifier,
      rateLimitPresets.pageView
    );

    if (!generalResult.success) {
      const response = NextResponse.json(
        {
          error: "Too many requests",
          message: "Please slow down",
          retryAfter: Math.ceil((generalResult.resetAt - Date.now()) / 1000),
        },
        { status: 429 }
      );

      const headers = getRateLimitHeaders(generalResult);
      Object.entries(headers).forEach(([key, value]) => {
        response.headers.set(key, value);
      });

      return applySecurityHeaders(response);
    }
  }

  // ============================================
  // Authentication Checks
  // ============================================
  // NOTE: Authentication is handled client-side by AuthGuard/GuestGuard components
  // because Firebase auth state is managed in the browser, not via cookies.
  // The proxy only handles rate limiting and security headers.

  // ============================================
  // Success Response with Headers
  // ============================================

  const response = NextResponse.next();
  return applySecurityHeaders(response);
}

export const config = {
  matcher: [
    /*
     * Match only page routes, exclude:
     * - _next (all Next.js internals)
     * - api (API routes handle their own rate limiting)
     * - static files (icons, images, fonts, etc.)
     */
    "/((?!_next|api|icons|screenshots|.*\\.(?:svg|png|jpg|jpeg|gif|ico|webp|woff|woff2|ttf|otf|css|js|json|xml)$).*)",
  ],
};
