'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingBag,
  CreditCard,
  LogOut,
  Menu,
  X,
  Loader2,
  ChevronRight,
  ExternalLink,
  Search,
  Bell
} from 'lucide-react';
import EvrlyLoader from '../../components/common/EvrlyLoader';

const navItems = [
  { label: 'Dashboard',  href: '/seller/dashboard', icon: LayoutDashboard },
  { label: 'Products',   href: '/seller/products',  icon: Package },
  { label: 'Orders',     href: '/seller/orders',    icon: ShoppingBag },
  { label: 'Payouts',    href: '/seller/payouts',   icon: CreditCard },
];

const SIDEBAR_W = 240; // px

function SellerShell({ children }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Paths /seller, /seller/login and /seller/register are open access or self-handling
  const isPortalEntry = pathname === '/seller' || pathname === '/seller/login' || pathname === '/seller/register';

  useEffect(() => {
    if (isPortalEntry) return; // never redirect away from entry pages
    if (status === 'loading') return;
    if (status === 'unauthenticated') router.replace('/seller/login');
    else if (status === 'authenticated' && session?.user?.role !== 'seller') router.replace('/seller/login');
  }, [status, session, isPortalEntry]);

  /* ── Direct render for register/login entry ── */
  if (isPortalEntry) {
    return <>{children}</>;
  }

  /* ── Show spinner while loading auth ── */
  if (status === 'loading') {
    return (
      <div style={{ minHeight: '100vh', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <EvrlyLoader />
      </div>
    );
  }

  /* ── Show spinner while redirect in progress ── */
  if (!session || session.user.role !== 'seller') {
    return (
      <div style={{ minHeight: '100vh', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <EvrlyLoader />
      </div>
    );
  }

  /* ── Intercept pending/unapproved sellers and render a Waiting page ── */
  if (!session.user.sellerApproved) {
    return (
      <div className="w-full min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden text-left font-sans">
        {/* Glow Blur Blobs */}
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-pink-100/50 rounded-full blur-[120px] opacity-40 pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-rose-50/50 rounded-full blur-[100px] opacity-35 pointer-events-none" />

        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xl relative z-10 space-y-6">
          
          {/* Brand header */}
          <div className="flex items-center gap-3 justify-center pb-2 border-b border-slate-100">
            <img src="/logo.png" alt="Evrly Logo" className="w-8 h-8 object-contain" />
            <span className="text-lg font-black tracking-tight text-slate-850">
              Evrly <span className="text-pink-650 font-medium">Partner</span>
            </span>
          </div>

          {/* Warning Icon & Title */}
          <div className="text-center space-y-3 pt-2">
            <div className="inline-flex w-16 h-16 rounded-2xl bg-amber-50 border border-amber-100 items-center justify-center shadow-sm relative">
              <span className="absolute inset-0 rounded-2xl bg-amber-400 animate-ping opacity-15" />
              <Store className="w-8 h-8 text-amber-500" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Store Verification Pending
            </h1>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed px-2">
              Thank you for registering as an Evrly Partner! Your store profile is currently under review by our administrative team. We verify all stores to keep our customization network premium and secure.
            </p>
          </div>

          {/* Shop stats status details */}
          <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl space-y-2.5 text-xs font-semibold text-slate-600">
            <div className="flex justify-between">
              <span className="text-slate-400">Registered Email:</span>
              <span className="text-slate-700 font-bold">{session.user.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Store Status:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[10px] tracking-wide uppercase">
                Under Admin Review
              </span>
            </div>
          </div>

          {/* Alert Notice */}
          <p className="text-[10px] text-slate-450 leading-relaxed font-semibold text-center">
            Note: We will send an email confirmation to <strong className="text-slate-500 font-bold">{session.user.email}</strong> once verification is complete. Reviews typically take less than 24 hours.
          </p>

          {/* Actions */}
          <div className="pt-2">
            <button
              onClick={() => signOut({ callbackUrl: '/seller/login' })}
              className="w-full h-11 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-2"
            >
              <LogOut className="h-4 w-4 text-red-600" />
              Sign Out & Check Later
            </button>
          </div>

        </div>
      </div>
    );
  }

  const initials = session.user.name?.charAt(0).toUpperCase() ?? 'S';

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
            <Store style={{ width: 18, height: 18, color: '#fff' }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 13, fontWeight: 800, color: '#1e293b', lineHeight: 1.2, letterSpacing: '-0.02em' }}>Seller Portal</p>
            <p style={{ fontSize: 10, color: '#64748b', fontWeight: 600, marginTop: 1 }}>Evrly Partner</p>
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

        {/* Footer profile link to Account Settings (Sign Out removed) */}
        <Link href="/seller/settings" style={{
          padding: '12px 14px',
          background: '#ffffff',
          borderTop: '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          textDecoration: 'none',
          cursor: 'pointer',
        }} className="hover:bg-slate-50 transition-colors">
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'linear-gradient(135deg, #ec4899, #db2777)',
            color: '#fff', fontSize: 12, fontWeight: 800,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>
              Account
            </p>
          </div>
        </Link>
      </aside>

      {/* ════════════════════════════════════
          MAIN CONTENT AREA
      ════════════════════════════════════ */}
      <div
        className="main-content-area"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          overflow: 'hidden',
          transition: 'margin-left 0.3s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        {/* Mobile top header bar for responsive view sidebar trigger */}
        <div className="lg:hidden flex items-center px-6 h-14 bg-white border-b border-gray-100 flex-shrink-0 w-full">
          <button
            onClick={() => setSidebarOpen(true)}
            style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', padding: 4 }}
          >
            <Menu style={{ width: 20, height: 20 }} />
          </button>
          <span className="text-xs font-bold text-gray-800 ml-3">Seller Portal</span>
        </div>

        {/* Scrollable page content */}
        <main style={{
          flex: 1,
          overflowY: 'auto',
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

export default function SellerLayout({ children }) {
  return (
    <>
      <head>
        <meta name="robots" content="noindex, nofollow" />
      </head>
      <SellerShell>{children}</SellerShell>
    </>
  );
}
