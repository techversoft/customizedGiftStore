'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingBag,
  Users,
  CreditCard,
  LogOut,
  ShieldAlert,
  Menu,
  X,
  Loader2,
  ChevronRight,
  Settings
} from 'lucide-react';

import EvrlyLoader from '../../components/common/EvrlyLoader';

const navItems = [
  { label: 'Dashboard',  href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Sellers',    href: '/admin/sellers',   icon: Store },
  { label: 'Products',   href: '/admin/products',  icon: Package },
  { label: 'Orders',     href: '/admin/orders',    icon: ShoppingBag },
  { label: 'Users',      href: '/admin/users',     icon: Users },
  { label: 'Payouts',    href: '/admin/payouts',   icon: CreditCard },
  { label: 'Settings',   href: '/admin/settings',  icon: Settings },
];

const SIDEBAR_W = 240; // px

function AdminShell({ children }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  // Both /admin and /admin/login are login-related pages
  const isLoginPage = pathname === '/admin/login' || pathname === '/admin';

  useEffect(() => {
    if (isLoginPage) return; // never redirect away from login page
    if (status === 'loading') return;
    if (status === 'unauthenticated') router.replace('/admin/login');
    else if (status === 'authenticated' && session?.user?.role !== 'admin') router.replace('/admin/login');
  }, [status, session, isLoginPage]);

  /* ── Always render login page, regardless of auth status ── */
  if (isLoginPage) {
    return (
      <div style={{ minHeight: '100vh', background: '#020617', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </div>
    );
  }

  /* ── Show spinner while auth is loading ── */
  if (status === 'loading') {
    return (
      <div style={{ minHeight: '100vh', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <EvrlyLoader />
      </div>
    );
  }

  /* ── Show spinner while redirect is in progress ── */
  if (!session || session.user.role !== 'admin') {
    return (
      <div style={{ minHeight: '100vh', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <EvrlyLoader />
      </div>
    );
  }

  const initials = session.user.name?.charAt(0).toUpperCase() ?? 'A';

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#ffffff' }}>

      {/* ── Mobile backdrop ── */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)',
            zIndex: 40, display: 'block',
          }}
          className="lg:hidden"
        />
      )}

      {/* ════════════════════════════════════
          SIDEBAR  — fixed, full height
      ════════════════════════════════════ */}
      <aside
        className={`${sidebarOpen ? '' : 'sidebar-hidden'}`}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100vh',
          width: SIDEBAR_W,
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 50,
          flexShrink: 0,
          transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1)',
          borderRight: '1px solid #f1f5f9',
        }}
      >
        {/* Logo block */}
        <div style={{
          padding: '20px 20px 18px',
          borderBottom: '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: '#ec4899',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, boxShadow: '0 2px 6px rgba(236,72,153,0.2)',
          }}>
            <ShieldAlert style={{ width: 18, height: 18, color: '#fff' }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 13, fontWeight: 800, color: '#1e293b', lineHeight: 1.2, letterSpacing: '-0.02em' }}>Admin Panel</p>
            <p style={{ fontSize: 10, color: '#64748b', fontWeight: 600, marginTop: 1 }}>Evrly Platform</p>
          </div>
          {/* Mobile close */}
          <button
            onClick={() => setSidebarOpen(false)}
            style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 4 }}
            className="lg:hidden"
          >
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 12px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <p style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '4px 10px 8px' }}>
            Navigation
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 12,
                  fontSize: 12,
                  fontWeight: 700,
                  color: active ? '#fff' : '#64748b',
                  background: active ? 'linear-gradient(135deg, #ec4899, #db2777)' : 'transparent',
                  boxShadow: active ? '0 4px 12px rgba(236,72,153,0.18)' : 'none',
                  transition: 'all 0.2s',
                  textDecoration: 'none'
                }}
                className={active ? '' : 'hover:bg-slate-50 hover:text-slate-900'}
              >
                <Icon style={{ width: 16, height: 16, flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{item.label}</span>
                <ChevronRight style={{ width: 12, height: 12, opacity: active ? 0.8 : 0.2 }} />
              </Link>
            );
          })}
        </nav>

        {/* User info + logout */}
        <div style={{
          padding: '14px 16px',
          borderTop: '1px solid #f1f5f9',
          background: '#ffffff',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'linear-gradient(135deg, #ec4899, #db2777)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 800, color: '#fff', flexShrink: 0,
            }}>
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {session.user.name}
              </p>
              <p style={{ fontSize: 9, color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                {session.user.email}
              </p>
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/admin/login' })}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 10px', borderRadius: 8, border: 'none',
              background: 'rgba(239,68,68,0.05)', color: '#ef4444',
              fontSize: 11, fontWeight: 700, cursor: 'pointer',
              transition: 'all 0.18s ease',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.05)'}
          >
            <LogOut style={{ width: 13, height: 13 }} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ════════════════════════════════════
          MAIN CONTENT — offset by sidebar width, scrollable
      ════════════════════════════════════ */}
      <div
        style={{
          marginLeft: SIDEBAR_W,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          overflow: 'hidden',
          minWidth: 0,
        }}
        className="main-content-area"
      >
        {/* ── Top header bar ── */}
        <header style={{
          height: 56,
          background: '#fff',
          borderBottom: '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          padding: '0 24px',
          gap: 12,
          flexShrink: 0,
        }}>
          {/* Mobile hamburger */}
          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
            style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 4 }}
          >
            <Menu style={{ width: 20, height: 20 }} />
          </button>

          {/* Current page badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 7,
              background: 'linear-gradient(135deg, #ec4899, #db2777)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(236,72,153,0.2)',
            }}>
              <ShieldAlert style={{ width: 14, height: 14, color: '#fff' }} />
            </div>
            <div>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#1e293b', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Admin Control Panel
              </span>
              <span style={{ fontSize: 9, color: '#64748b', fontWeight: 600, display: 'block', letterSpacing: '0.04em' }}>
                Evrly · Platform Management
              </span>
            </div>
          </div>

          {/* Right side — logged in email */}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600 }} className="hidden sm:block">
              Logged in as:
            </span>
            <span style={{
              fontSize: 10, fontWeight: 800, color: '#db2777',
              background: 'linear-gradient(135deg, #fdf2f8, #fce7f3)',
              border: '1px solid #fbcfe8', borderRadius: 20,
              padding: '4px 10px',
            }}>
              {session.user.email}
            </span>
          </div>
        </header>

        {/* ── Scrollable page content ── */}
        <main style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 22px',
          background: '#ffffff',
        }}>
          {children}
        </main>
      </div>

      {/* Mobile sidebar CSS override */}
      <style>{`
        @media (max-width: 1023px) {
          .sidebar-hidden {
            transform: translateX(-100%) !important;
          }
        }
        @media (min-width: 1024px) {
          .sidebar-hidden {
            transform: translateX(0) !important;
          }
          .main-content-area {
            margin-left: ${SIDEBAR_W}px !important;
          }
        }
        @media (max-width: 1023px) {
          .main-content-area {
            margin-left: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}

export default function AdminLayout({ children }) {
  return (
    <>
      <head>
        <meta name="robots" content="noindex, nofollow" />
      </head>
      <AdminShell>{children}</AdminShell>
    </>
  );
}
