'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { usePwa } from '../../context/PwaContext';
import { useCart } from '../../context/CartContext';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Home, Search, ShoppingBag, User, ArrowLeft, Sparkles } from 'lucide-react';

export default function PwaShellWrapper({ children }) {
  const { isPwa } = usePwa();
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount } = useCart();
  const { data: session } = useSession();

  // If not in PWA standalone launch mode, return layout children unmodified
  if (!isPwa) {
    return <>{children}</>;
  }

  // Standalone Header Title Resolver
  const getHeaderTitle = () => {
    if (pathname === '/') return 'Evrly App';
    if (pathname.startsWith('/products')) {
      if (pathname === '/products') return 'Explore Gifts';
      return 'Gift Details';
    }
    if (pathname === '/cart') return 'My Cart';
    if (pathname === '/checkout') return 'Checkout';
    if (pathname === '/profile') return 'My Profile';
    if (pathname === '/login') return 'Sign In';
    if (pathname === '/register') return 'Create Account';
    if (pathname.startsWith('/orders')) return 'My Orders';
    if (pathname.startsWith('/admin')) return 'Admin Panel';
    if (pathname.startsWith('/seller')) return 'Seller Studio';
    return 'Evrly';
  };

  const showBackButton = pathname !== '/' && pathname !== '/profile' && pathname !== '/products';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 antialiased selection:bg-pink-100">
      
      {/* PWA Standalone Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 h-14 flex items-center justify-between shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          {showBackButton ? (
            <button
              onClick={() => router.back()}
              className="p-1.5 hover:bg-slate-100 rounded-full transition-colors cursor-pointer border-none bg-transparent"
              style={{ outline: 'none' }}
            >
              <ArrowLeft className="h-5 w-5 text-slate-600" />
            </button>
          ) : (
            <div className="w-8 h-8 rounded-xl overflow-hidden border border-slate-100 flex items-center justify-center bg-white">
              <img src="/logo.png" alt="Evrly Logo" className="w-full h-full object-cover" />
            </div>
          )}
          <span className="font-black text-base text-slate-800 tracking-tight">
            {getHeaderTitle()}
          </span>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2">
          {pathname !== '/cart' && (
            <Link href="/cart" className="p-2 hover:bg-slate-100 rounded-full transition-colors relative">
              <ShoppingBag className="h-5 w-5 text-slate-600" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-pink-500 text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-white">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
        </div>
      </header>

      {/* Content Area */}
      <main className="flex-grow w-full flex flex-col pb-24 overflow-x-hidden">
        
        {/* Custom PWA Home Hero banner */}
        {pathname === '/' && (
          <div className="p-4 space-y-4">
            <div className="bg-gradient-to-r from-pink-500 to-rose-500 rounded-3xl p-5 text-white shadow-md relative overflow-hidden">
              <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-4 translate-y-4">
                <Sparkles className="w-36 h-36" />
              </div>
              <p className="text-[10px] font-black uppercase tracking-wider text-pink-100">
                Exclusive PWA Experience
              </p>
              <h1 className="text-xl font-black mt-1 leading-tight">
                Craft Personalized Surprises
              </h1>
              <p className="text-[11px] text-pink-50 font-bold mt-1.5 opacity-90 max-w-[200px] leading-relaxed">
                Create custom mugs, photo frames, and customized surprise packages.
              </p>
              <Link 
                href="/products" 
                className="mt-3.5 inline-block bg-white text-pink-600 text-[10px] font-black px-4.5 py-2 rounded-xl shadow-sm hover:scale-105 transition-transform"
              >
                Start Gifting
              </Link>
            </div>
          </div>
        )}

        <div className="flex-grow w-full">
          {children}
        </div>
      </main>

      {/* App Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-4px_16px_rgba(0,0,0,0.02)] h-16 flex items-center justify-around px-2 shrink-0">
        
        {/* Home */}
        <Link 
          href="/" 
          className="flex flex-col items-center justify-center flex-1 h-full gap-1 group transition-colors"
        >
          <Home className={`h-5 w-5 transition-transform group-active:scale-90 ${pathname === '/' ? 'text-pink-500' : 'text-slate-400 font-bold'}`} />
          <span className={`text-[9px] font-black ${pathname === '/' ? 'text-pink-500' : 'text-slate-400 font-bold'}`}>
            Home
          </span>
        </Link>

        {/* Explore */}
        <Link 
          href="/products" 
          className="flex flex-col items-center justify-center flex-1 h-full gap-1 group transition-colors"
        >
          <Search className={`h-5 w-5 transition-transform group-active:scale-90 ${pathname.startsWith('/products') ? 'text-pink-500' : 'text-slate-400 font-bold'}`} />
          <span className={`text-[9px] font-black ${pathname.startsWith('/products') ? 'text-pink-500' : 'text-slate-400 font-bold'}`}>
            Explore
          </span>
        </Link>

        {/* Cart */}
        <Link 
          href="/cart" 
          className="flex flex-col items-center justify-center flex-1 h-full gap-1 group transition-colors relative"
        >
          <ShoppingBag className={`h-5 w-5 transition-transform group-active:scale-90 ${pathname === '/cart' ? 'text-pink-500' : 'text-slate-400 font-bold'}`} />
          {cartCount > 0 && (
            <span className="absolute top-2.5 right-6 bg-pink-500 text-white text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center">
              {cartCount}
            </span>
          )}
          <span className={`text-[9px] font-black ${pathname === '/cart' ? 'text-pink-500' : 'text-slate-400 font-bold'}`}>
            Cart
          </span>
        </Link>

        {/* Profile */}
        <Link 
          href={session ? '/profile' : '/login'} 
          className="flex flex-col items-center justify-center flex-1 h-full gap-1 group transition-colors"
        >
          <User className={`h-5 w-5 transition-transform group-active:scale-90 ${pathname === '/profile' || pathname === '/login' ? 'text-pink-500' : 'text-slate-400 font-bold'}`} />
          <span className={`text-[9px] font-black ${pathname === '/profile' || pathname === '/login' ? 'text-pink-500' : 'text-slate-400 font-bold'}`}>
            Account
          </span>
        </Link>

      </nav>

    </div>
  );
}
