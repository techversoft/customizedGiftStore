'use client';
 
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useCart } from '../../context/CartContext';
import api from '../../utils/api';
import {
  Search,
  ShoppingCart,
  User,
  Gift,
  LogOut,
  LayoutDashboard,
  Package,
  Sliders,
  ChevronDown,
  Menu
} from 'lucide-react';
 
import { usePwa } from '../../context/PwaContext';
 
export default function Navbar() {
  const { isPwa } = usePwa();
  const { data: session } = useSession();
  const { cartCount } = useCart();

  if (isPwa) return null;
  const router = useRouter();
  const searchParams = useSearchParams();
 
  const [keyword, setKeyword] = useState('');
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showCatDropdown, setShowCatDropdown] = useState(false);
  const [selectedCatSlug, setSelectedCatSlug] = useState('');
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
 
  const [categories, setCategories] = useState([
    { name: 'Birthday Gifts', slug: 'birthday-gifts' },
    { name: 'Anniversary Gifts', slug: 'anniversary-gifts' },
    { name: 'Corporate Gifts', slug: 'corporate-gifts' },
    { name: 'Personalized Mugs', slug: 'personalized-mugs' },
    { name: 'Custom Frames', slug: 'custom-frames' },
    { name: 'Surprise Boxes', slug: 'surprise-boxes' },
    { name: 'Custom Keychains', slug: 'custom-keychains' },
    { name: 'Photo Cushions', slug: 'photo-cushions' },
    { name: 'Wooden Plaques', slug: 'wooden-plaques' },
    { name: 'Chocolate Hampers', slug: 'chocolate-hampers' },
    { name: 'Magic LED Lamps', slug: 'magic-led-lamps' },
    { name: 'Handmade Cards', slug: 'handmade-cards' }
  ]);
 
  // Load categories from database dynamically on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await api.get('/categories');
        if (data && data.length > 0) {
          setCategories(data);
        }
      } catch (err) {
        console.error('Error fetching categories in navbar:', err);
      }
    };
    fetchCategories();
  }, []);
 
  // Sync states with URL search query
  useEffect(() => {
    setKeyword(searchParams.get('keyword') || '');
    setSelectedCatSlug(searchParams.get('category') || '');
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (selectedCatSlug) params.set('category', selectedCatSlug);
    router.push(`/products?${params.toString()}`);
  };

  const selectSearchCategory = (slug) => {
    setSelectedCatSlug(slug);
    setShowCatDropdown(false);
  };

  const getSelectedCatName = () => {
    if (!selectedCatSlug) return 'All Categories';
    const found = categories.find(c => c.slug === selectedCatSlug);
    return found ? found.name : 'All Categories';
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-900 text-white shadow-md border-b border-slate-800">

      {/* Top Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-4">

          {/* Logo (Evrly - Your Customized GiftStore) */}
          <div className="flex-shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMobileDrawer(true)}
              className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded-full transition-colors cursor-pointer border-none bg-transparent"
              style={{ outline: 'none' }}
            >
              <Menu className="h-6 w-6" />
            </button>
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md shadow-pink-500/20 group-hover:scale-105 transition-transform duration-200 bg-white flex items-center justify-center border border-gray-100">
                <img src="/logo.png" alt="Evrly - Your Customized GiftStore Logo" className="w-full h-full object-cover" />
              </div>
              <span className="text-xl sm:text-2xl font-black tracking-tight text-white group-hover:text-pink-400 transition-colors hidden sm:inline-block">
                Evrly - Your Customized GiftStore
              </span>
              <span className="text-xl font-black tracking-tight text-white group-hover:text-pink-400 transition-colors sm:hidden">
                Evrly
              </span>
            </Link>
          </div>

          {/* Search bar + Category Dropdown combo */}
          <form
            onSubmit={handleSearch}
            className="hidden lg:flex flex-grow max-w-2xl items-center bg-white rounded-lg border-2 border-transparent focus-within:border-pink-500 text-gray-800 shadow-sm relative z-30"
          >
            {/* Category selection dropdown */}
            <div className="relative border-r border-gray-200 bg-gray-50 flex-shrink-0 h-11 hidden sm:flex items-center rounded-l-lg">
              <button
                type="button"
                onClick={() => setShowCatDropdown(!showCatDropdown)}
                className="px-4 text-xs font-bold text-gray-600 hover:text-gray-900 flex items-center gap-1.5 h-full cursor-pointer bg-transparent border-0 rounded-l-lg"
                style={{ border: 'none', background: 'transparent', boxShadow: 'none', outline: 'none' }}
              >
                <span className="truncate max-w-[120px]">{getSelectedCatName()}</span>
                <ChevronDown className="h-3 w-3 flex-shrink-0 text-gray-400" />
              </button>

              {showCatDropdown && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setShowCatDropdown(false)} />
                  <div className="absolute left-0 top-full mt-1 w-64 rounded-xl bg-white border border-gray-100 shadow-xl z-40 py-1.5 text-xs text-gray-700 max-h-80 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => selectSearchCategory('')}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 font-bold text-gray-900"
                    >
                      All Categories
                    </button>
                    {categories.map((c) => (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => selectSearchCategory(c.slug)}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-50 font-semibold ${selectedCatSlug === c.slug ? 'text-pink-600 bg-pink-50/50' : 'text-gray-600'
                          }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Input Search */}
            <input
              type="text"
              placeholder="Search 200+ personalized gifts, mugs, surprise boxes, frames..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="flex-grow px-4 py-2.5 text-sm outline-none bg-transparent text-gray-800 border-0 focus:outline-none focus:ring-0 focus:border-transparent"
              style={{ border: 'none', background: 'transparent', borderRadius: '0', boxShadow: 'none', outline: 'none' }}
            />

            {/* Submit */}
            <button
              type="submit"
              className="h-11 px-6 bg-gradient-to-r from-pink-500 to-rose-500 hover:opacity-95 text-white flex items-center justify-center cursor-pointer transition-opacity rounded-r-lg"
              style={{ border: 'none', outline: 'none' }}
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Action buttons */}
          <div className="flex items-center gap-3 sm:gap-6">

            {/* Cart Button */}
            <Link
              href="/cart"
              className="relative p-2 text-slate-300 hover:text-pink-400 transition-colors group flex items-center gap-1.5"
            >
              <div className="relative">
                <ShoppingCart className="h-6 w-6 group-hover:scale-105 transition-transform" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-pink-500 text-[10px] font-extrabold text-white ring-2 ring-slate-900">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-slate-300 group-hover:text-white hidden lg:block">Cart</span>
            </Link>

            {/* Account Profile drop menu */}
            {session ? (
              <div className="relative">
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center gap-2 p-1 rounded-full hover:bg-slate-800 transition-colors text-left cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-pink-500 to-indigo-500 text-white flex items-center justify-center text-sm font-bold shadow-sm">
                    {session.user.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left hidden lg:block leading-none">
                    <p className="text-[10px] text-slate-400 font-semibold">Hello, Sign In</p>
                    <p className="text-xs font-bold text-slate-200 flex items-center gap-0.5 mt-0.5">
                      {session.user.name.split(' ')[0]}
                      <ChevronDown className="h-3 w-3 text-slate-400" />
                    </p>
                  </div>
                </button>

                {showProfileDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowProfileDropdown(false)}
                    />
                    <div className="absolute right-0 mt-2.5 w-56 rounded-2xl bg-white border border-gray-100 shadow-xl z-50 py-2 divide-y divide-gray-50 text-gray-700">
                      <div className="px-4 py-2.5">
                        <p className="text-xs text-gray-400">Signed in as</p>
                        <p className="text-sm font-bold text-gray-800 truncate">{session.user.email}</p>
                        <span className="inline-block mt-1 px-2.5 py-0.5 bg-pink-50 text-[10px] font-bold text-pink-600 rounded-full capitalize">
                          {session.user.role}
                        </span>
                      </div>

                      <div className="py-1">
                        <Link
                          href="/profile"
                          onClick={() => setShowProfileDropdown(false)}
                          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-pink-600 transition-all"
                        >
                          <User className="h-4 w-4 text-gray-400" />
                          My Profile
                        </Link>

                        <Link
                          href="/orders"
                          onClick={() => setShowProfileDropdown(false)}
                          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-pink-600 transition-all"
                        >
                          <Package className="h-4 w-4 text-gray-400" />
                          My Orders
                        </Link>



                        {session.user.role === 'admin' && (
                          <Link
                            href="/admin/dashboard"
                            onClick={() => setShowProfileDropdown(false)}
                            className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-pink-600 transition-all"
                          >
                            <Sliders className="h-4 w-4 text-pink-500" />
                            Admin Dashboard
                          </Link>
                        )}
                      </div>

                      <div className="py-1">
                        <button
                          onClick={() => {
                            setShowProfileDropdown(false);
                            signOut({ callbackUrl: '/' });
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 transition-all"
                        >
                          <LogOut className="h-4 w-4 text-red-400" />
                          Log Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-pink-500 to-indigo-600 hover:opacity-95 shadow-md shadow-pink-500/20 hover:shadow-lg transition-all rounded-full flex items-center gap-1.5"
              >
                <User className="h-4 w-4" />
                Sign In
              </Link>
            )}

          </div>
        </div>

        {/* Mobile Search Row (Only visible on mobile and tablet, lg:hidden) */}
        <div className="pb-3 lg:hidden px-1">
          <form
            onSubmit={handleSearch}
            className="w-full flex items-center bg-white rounded-xl border border-slate-200 text-gray-850 shadow-sm"
          >
            <input
              type="text"
              placeholder="Search 200+ personalized gifts, mugs, surprise boxes, frames..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="flex-grow px-4 py-2.5 text-xs outline-none bg-transparent text-gray-800 border-0 focus:outline-none focus:ring-0 focus:border-transparent font-semibold"
              style={{ border: 'none', background: 'transparent', borderRadius: '0', boxShadow: 'none', outline: 'none' }}
            />
            <button
              type="submit"
              className="h-9 px-4 bg-gradient-to-r from-pink-500 to-rose-500 hover:opacity-95 text-white flex items-center justify-center cursor-pointer transition-opacity rounded-r-xl border-none"
              style={{ border: 'none', outline: 'none' }}
            >
              <Search className="h-4 w-4" />
            </button>
          </form>
        </div>

      </div>

      {/* Row 2: Amazon-like sub-navbar categories menu bar */}
      <div className="bg-slate-800 text-xs font-bold text-slate-300 border-t border-slate-700/60 hidden sm:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 h-10 overflow-x-auto whitespace-nowrap scrollbar-hide">
          <Link href="/products" className="hover:text-white transition-colors flex items-center gap-1">
            <Menu className="h-4 w-4" />
            All Custom Gifts
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/products?category=${c.slug}`}
              className={`hover:text-white transition-colors ${selectedCatSlug === c.slug ? 'text-pink-400 font-extrabold border-b-2 border-pink-400 h-10 flex items-center' : 'h-10 flex items-center'
                }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Mobile Drawer Sidebar */}
      {showMobileDrawer && (
        <>
          {/* Overlay background */}
          <div
            className="fixed inset-0 bg-slate-900/60 z-50 backdrop-blur-xs transition-opacity duration-300"
            onClick={() => setShowMobileDrawer(false)}
          />
          
          {/* Drawer content */}
          <div className="fixed inset-y-0 left-0 max-w-xs w-full bg-white z-50 shadow-2xl p-5 flex flex-col justify-between text-left transform transition-transform duration-300 animate-slide-in">
            <div className="space-y-6">
              
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-100 flex items-center justify-center bg-white">
                    <img src="/logo.png" alt="Evrly Logo" className="w-full h-full object-cover" />
                  </div>
                  <span className="text-lg font-black text-slate-800 tracking-tight">Evrly</span>
                </div>
                <button
                  onClick={() => setShowMobileDrawer(false)}
                  className="p-1 text-slate-400 hover:text-slate-650 hover:bg-slate-50 rounded-full border-none bg-transparent cursor-pointer"
                  style={{ outline: 'none' }}
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Drawer Navigation Links */}
              <div className="space-y-1.5 flex flex-col font-bold text-slate-700 text-sm">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-extrabold pb-1">Shop Categories</p>
                <Link
                  href="/products"
                  onClick={() => setShowMobileDrawer(false)}
                  className="px-3.5 py-2.5 rounded-xl hover:bg-pink-50 hover:text-pink-650 transition-colors"
                >
                  All Custom Gifts
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/products?category=${cat.slug}`}
                    onClick={() => setShowMobileDrawer(false)}
                    className="px-3.5 py-2.5 rounded-xl hover:bg-pink-50 hover:text-pink-650 transition-colors capitalize"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>

            </div>

            {/* Drawer Footer / Account actions */}
            <div className="border-t border-slate-100 pt-4 mt-auto space-y-3.5">
              {session ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 px-1.5">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-pink-500 to-indigo-500 text-white flex items-center justify-center font-bold text-sm">
                      {session.user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="leading-tight text-left">
                      <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">{session.user.role}</p>
                      <p className="text-sm font-black text-slate-800">{session.user.name}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-center text-xs font-bold">
                    <Link
                      href="/profile"
                      onClick={() => setShowMobileDrawer(false)}
                      className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-150 text-slate-700 block"
                    >
                      Profile
                    </Link>
                    <button
                      onClick={() => {
                        setShowMobileDrawer(false);
                        signOut({ callbackUrl: '/' });
                      }}
                      className="py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-650 border-none cursor-pointer"
                    >
                      Log Out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-400 font-semibold text-center">Sign in to customize products and track orders</p>
                  <Link
                    href="/login"
                    onClick={() => setShowMobileDrawer(false)}
                    className="w-full py-3 bg-pink-500 hover:bg-pink-600 text-white font-black text-xs text-center rounded-xl block shadow-md shadow-pink-500/10"
                  >
                    Login to Account
                  </Link>
                </div>
              )}
            </div>

          </div>
        </>
      )}
    </header>
  );
}
