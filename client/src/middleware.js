import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // Skip lock check for session lock page itself
    if (path === '/session-lock') {
      return NextResponse.next();
    }

    // ── ACTIVE SESSION PORTAL LOCK ──
    if (token) {
      if (token.role === 'seller') {
        // Seller session lock: block customer store routes (does not start with /seller and does not start with /admin)
        if (!path.startsWith('/seller') && !path.startsWith('/admin')) {
          return NextResponse.redirect(
            new URL(`/session-lock?role=seller&target=${encodeURIComponent(path)}`, req.url)
          );
        }
      } else if (token.role === 'customer') {
        // Customer session lock: block seller portal routes (starts with /seller)
        if (path.startsWith('/seller')) {
          return NextResponse.redirect(
            new URL(`/session-lock?role=customer&target=${encodeURIComponent(path)}`, req.url)
          );
        }
      }
      // Note: role === 'admin' bypasses the session lock completely.
    }

    // ── ENTRY ROUTING & STANDARD PORTAL GUARDS ──

    // Admin Root Entry Redirect
    if (path === '/admin') {
      if (token && token.role === 'admin') {
        return NextResponse.redirect(new URL('/admin/dashboard', req.url));
      } else {
        return NextResponse.redirect(new URL('/admin/login', req.url));
      }
    }

    // Seller Root Entry Redirect
    if (path === '/seller') {
      if (token && token.role === 'seller') {
        return NextResponse.redirect(new URL('/seller/dashboard', req.url));
      } else {
        return NextResponse.redirect(new URL('/seller/login', req.url));
      }
    }

    // Admin Route Protection
    if (path.startsWith('/admin')) {
      if (path === '/admin/login') {
        return NextResponse.next();
      }
      if (!token || token.role !== 'admin') {
        return NextResponse.redirect(new URL('/admin/login', req.url));
      }
    }

    // Seller Route Protection
    if (path.startsWith('/seller')) {
      if (path === '/seller/login' || path === '/seller/register') {
        return NextResponse.next();
      }
      if (!token || token.role !== 'seller') {
        return NextResponse.redirect(new URL('/seller/login', req.url));
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: () => true, // Let middleware handle all redirects dynamically
    },
  }
);

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * 1. /api routes (Express backend and NextAuth internal endpoints)
     * 2. Next.js internal assets, webpack, images, fonts, stylesheets, manifest, service workers, and file extensions
     */
    '/((?!api|_next|favicon.ico|logo.png|manifest.json|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2|ttf|css|js)$).*)',
  ],
};
