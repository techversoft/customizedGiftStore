'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../utils/api';
import { formatPrice } from '../../utils/format';
import { Trash2, Loader2, Heart, X, AlertTriangle, Star } from 'lucide-react';
import Link from 'next/link';

export default function WishlistPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Wishlist State
  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  
  // Custom Confirmation Popup state
  const [confirmModal, setConfirmModal] = useState({ show: false, productId: null });

  // Protect page: Redirect to login if user is not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login?callbackUrl=/wishlist');
    }
  }, [status]);

  // Fetch Wishlist Items with real-time Cache check and silent background validation (SWR)
  const fetchWishlist = async () => {
    const cacheKey = 'api_cache_/auth/wishlist';
    let hasLocalData = false;

    // 1. Try to load from cache first to render instantly
    if (typeof window !== 'undefined') {
      const cachedItem = sessionStorage.getItem(cacheKey);
      if (cachedItem) {
        try {
          const { value } = JSON.parse(cachedItem);
          if (value && Array.isArray(value)) {
            setWishlist(value);
            setWishlistLoading(false);
            hasLocalData = true;
          }
        } catch (e) {}
      }
    }

    // If no cache present, show the spinner
    if (!hasLocalData) {
      setWishlistLoading(true);
    }

    try {
      // 2. Fetch fresh data silently in background
      const { data } = await api.get('/auth/wishlist');
      setWishlist(data);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(cacheKey, JSON.stringify({
          value: data,
          expiry: Date.now() + 15000
        }));
      }
    } catch (err) {
      console.error('Error fetching wishlist dynamically:', err);
    } finally {
      setWishlistLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'authenticated') {
      fetchWishlist();
    }
  }, [status]);

  // Custom Confirmation Modal triggers
  const handleRemoveClick = (productId) => {
    setConfirmModal({ show: true, productId });
  };

  const confirmRemove = async () => {
    const { productId } = confirmModal;
    setConfirmModal({ show: false, productId: null });
    if (productId) {
      await handleRemoveWishlist(productId);
    }
  };

  // Remove Item from Wishlist Cache update
  const handleRemoveWishlist = async (productId) => {
    try {
      await api.delete(`/auth/wishlist/${productId}`);
      const updatedList = wishlist.filter(item => item._id !== productId);
      setWishlist(updatedList);
      
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('api_cache_/auth/wishlist', JSON.stringify({
          value: updatedList,
          expiry: Date.now() + 15000
        }));
      }
    } catch (err) {
      alert('Failed to remove item from wishlist.');
    }
  };

  if (status === 'loading') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex justify-center items-center">
        <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[70vh] font-sans">
      
      {/* Page Header */}
      <div className="border-b border-slate-100 pb-4 mb-6">
        <div className="space-y-1 text-left">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 flex items-center gap-2">
            <Heart className="h-6 w-6 text-pink-600 fill-pink-500" />
            My Wishlist
          </h2>
          <p className="text-xs text-slate-400 font-medium">Items you have saved to buy later</p>
        </div>
      </div>

      {/* Wishlist Items List (on Mobile) or Grid (on Desktop/Tablet) */}
      {wishlistLoading ? (
        <div className="py-20 flex justify-center items-center">
          <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
        </div>
      ) : wishlist.length === 0 ? (
        <div className="py-24 max-w-md mx-auto text-center space-y-8 flex flex-col items-center select-none">
          {/* Floating Premium Pulse Ring Graphic */}
          <div className="relative w-36 h-36 flex items-center justify-center">
            {/* Glowing Rings */}
            <div className="absolute inset-0 bg-pink-100 rounded-full animate-ping opacity-25" />
            <div className="absolute inset-2 bg-pink-50 rounded-full opacity-60 animate-pulse" />
            
            {/* Inner Heart container */}
            <div className="absolute inset-5 bg-white border border-pink-100/80 rounded-full shadow-lg flex items-center justify-center transform hover:scale-105 transition-transform duration-500">
              <Heart className="h-10 w-10 text-pink-600 fill-pink-500 animate-pulse" />
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-lg font-black text-slate-800 tracking-tight">Your Wishlist is Empty</h3>
            <p className="text-xs text-slate-400 font-semibold max-w-xs mx-auto leading-relaxed">
              Tap the heart icon on your favorite personalized products to save them here for later surprises!
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4.5 text-left">
          {wishlist.map((prod) => {
            // Calculate discount percentage
            const discount = prod.compareAtPrice && prod.compareAtPrice > prod.price
              ? Math.round(((prod.compareAtPrice - prod.price) / prod.compareAtPrice) * 100)
              : 0;

            return (
              <div 
                key={prod._id} 
                className="bg-white border border-slate-200/60 rounded-xl overflow-hidden hover:shadow-md transition-all flex flex-row sm:flex-col group relative p-3 sm:p-0 gap-4 sm:gap-0 h-full"
              >
                {/* Mobile "X" Close Button */}
                <button
                  type="button"
                  onClick={() => handleRemoveClick(prod._id)}
                  className="block sm:hidden absolute top-3 right-3 text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg border border-slate-100 transition-colors cursor-pointer z-10"
                  title="Remove from wishlist"
                >
                  <X className="h-4 w-4" />
                </button>

                {/* Image (Thumbnail on Mobile, Shorter Aspect 4/3.3 on Desktop/Tablet matching request) */}
                <Link 
                  href={`/products/${prod.slug}`} 
                  className="block w-20 h-20 sm:w-full sm:h-auto sm:aspect-[4/3.3] relative bg-slate-50 overflow-hidden border border-slate-100 sm:border-0 sm:border-b sm:border-slate-100 rounded-lg sm:rounded-none shrink-0"
                >
                  <img 
                    src={prod.images?.[0] || '/images/products/corporate_gift_set.png'} 
                    alt={prod.name} 
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                  />
                </Link>

                {/* Details Wrapper */}
                <div className="flex-grow flex flex-col justify-between p-0 sm:p-3.5 space-y-2">
                  <div className="space-y-1 text-left">
                    {/* Title */}
                    <Link 
                      href={`/products/${prod.slug}`}
                      className="text-xs font-semibold text-slate-500 line-clamp-2 sm:truncate sm:block hover:text-pink-600 transition-colors leading-snug"
                    >
                      {prod.name}
                    </Link>

                    {/* Price details */}
                    <div className="flex items-baseline gap-1.5 pt-0.5">
                      <span className="text-sm sm:text-base font-extrabold text-slate-800">{formatPrice(prod.price)}</span>
                      {prod.compareAtPrice > prod.price && (
                        <>
                          <span className="text-[10px] text-slate-400 line-through font-semibold">{formatPrice(prod.compareAtPrice)}</span>
                          <span className="text-[9.5px] font-extrabold text-pink-500">{discount}% off</span>
                        </>
                      )}
                    </div>

                    {/* Free Delivery Label */}
                    <div className="flex items-center gap-1 text-[9.5px] text-slate-400 font-bold pt-0.5">
                      <span className="inline-block w-3.5 h-3.5 bg-emerald-50 text-emerald-600 rounded-full text-center text-[8px] font-black leading-3.5 shrink-0">%</span>
                      <span className="truncate">Free Delivery | Secure Check</span>
                    </div>

                    {/* Rating stars & Stock status */}
                    <div className="flex items-center justify-between pt-1.5 w-full">
                      <div className="flex gap-0.5 text-amber-500">
                        {[1, 2, 3, 4, 5].map((num) => (
                          <Star
                            key={num}
                            className={`h-3 w-3 ${
                              num <= Math.round(prod.rating || 4.5) ? 'fill-amber-500 text-amber-500' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className={`text-[9px] font-extrabold uppercase tracking-wider ${prod.stock > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                        {prod.stock > 0 ? 'In Stock' : 'Not Available'}
                      </span>
                    </div>
                  </div>
                  
                  {/* Desktop/Tablet Wide Red Remove Button */}
                  <button
                    onClick={() => handleRemoveClick(prod._id)}
                    className="hidden sm:block mt-2.5 text-center w-full py-1.5 border border-red-200 bg-red-50 hover:bg-red-600 text-[11px] font-bold text-red-600 hover:text-white rounded-lg transition-all duration-200 cursor-pointer shadow-xs"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Evrly Premium Gift Modal Dialog */}
      {confirmModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl p-7 max-w-sm w-full border border-pink-100 shadow-xl shadow-pink-100/30 text-center space-y-6 animate-scale-up relative overflow-hidden">
            {/* Top luxury brand gradient ribbon bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 absolute top-0 left-0" />
            
            {/* Beautiful gift-store icon container */}
            <div className="w-16 h-16 bg-pink-50 rounded-full flex items-center justify-center mx-auto text-pink-600 shadow-inner relative mt-2">
              <Heart className="h-7 w-7 text-pink-600 fill-pink-500/20 hover:scale-110 transition-transform duration-300" />
              {/* Little X Badge */}
              <span className="absolute -top-0.5 -right-0.5 w-5.5 h-5.5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] font-black border-2 border-white">
                ✕
              </span>
            </div>

            {/* Custom Brand Messaging */}
            <div className="space-y-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-pink-500 bg-pink-50 px-2.5 py-1 rounded-full">
                Evrly saved gifts
              </span>
              <h4 className="text-base font-black text-slate-800 tracking-tight pt-1">
                Remove from Saved Items?
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-semibold max-w-[260px] mx-auto">
                Would you like to remove this customized gift from your wishlist? You can always find and customize it again later!
              </p>
            </div>

            {/* Customized Capsule Buttons */}
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmModal({ show: false, productId: null })}
                className="flex-1 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 text-xs font-black tracking-wider uppercase rounded-full transition-all duration-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRemove}
                className="flex-1 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-black tracking-wider uppercase rounded-full shadow-md shadow-pink-200/50 transition-all duration-200 cursor-pointer active:scale-97"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
