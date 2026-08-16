'use client';

import React from 'react';
import Link from 'next/link';
import { Star, Heart } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/format';
import api from '../../utils/api';

export default function ProductCard({ product }) {
  const { data: session } = useSession();
  const { showToast } = useToast();
  const [showWishlistModal, setShowWishlistModal] = React.useState(false);
  const [wishlistModalType, setWishlistModalType] = React.useState('success');
  const [isWishlisted, setIsWishlisted] = React.useState(false);
  const { _id, name, slug, price, compareAtPrice, images, rating, numReviews } = product;

  // Check if item is in wishlist on mount/session update using cached api utility
  React.useEffect(() => {
    const checkWishlistStatus = async () => {
      if (session) {
        try {
          const { data } = await api.getCached('/auth/wishlist', 15000);
          const exists = data.some(item => (item._id === _id || item === _id));
          setIsWishlisted(exists);
        } catch (err) {
          console.error('Error verifying product wishlist state:', err);
        }
      }
    };
    checkWishlistStatus();
  }, [session, _id]);

  // Calculate discount percentage
  const discount = compareAtPrice && compareAtPrice > price
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

  const mockRating = rating || 4.5;

  return (
    <div className="group bg-white border border-slate-200 rounded-md overflow-hidden hover:shadow-md transition-all flex flex-col h-full relative text-left select-none">
      
      {/* Wishlist Icon - Styled larger and filled when active */}
      <button
        type="button"
        onClick={async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!session) {
            setWishlistModalType('auth');
            setShowWishlistModal(true);
          } else {
            try {
              await api.post('/auth/wishlist', { productId: _id });
              const nextVal = !isWishlisted;
              setIsWishlisted(nextVal);

              // Update cache in real-time
              if (typeof window !== 'undefined') {
                let currentCache = [];
                const cachedItem = sessionStorage.getItem('api_cache_/auth/wishlist');
                if (cachedItem) {
                  try {
                    const parsed = JSON.parse(cachedItem);
                    currentCache = parsed.value || [];
                  } catch (e) {}
                }

                let updatedCache;
                if (nextVal) {
                  const exists = currentCache.some(item => (item._id === _id || item === _id));
                  updatedCache = exists ? currentCache : [...currentCache, product];
                } else {
                  updatedCache = currentCache.filter(item => (item._id !== _id && item !== _id));
                }

                sessionStorage.setItem('api_cache_/auth/wishlist', JSON.stringify({
                  value: updatedCache,
                  expiry: Date.now() + 15000
                }));
              }

              setWishlistModalType(nextVal ? 'success' : 'removed');
              setShowWishlistModal(true);
            } catch (err) {
              console.error('Failed to toggle item wishlist status:', err);
              showToast('Failed to update wishlist status.', 'error');
            }
          }
        }}
        className="absolute top-2.5 right-2.5 z-10 w-9 h-9 bg-white rounded-full flex items-center justify-center border border-slate-100 hover:scale-105 transition-all cursor-pointer shadow-sm active:scale-95"
      >
        <Heart className={`h-4.5 w-4.5 transition-colors ${isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
      </button>

      {/* Product Image */}
      <Link href={`/products/${slug}`} className="block aspect-[3/4] overflow-hidden bg-slate-50 relative border-b border-slate-100 shrink-0">
        <img
          src={images[0] || '/images/products/corporate_gift_set.png'}
          alt={name}
          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
          loading="lazy"
        />
      </Link>

      {/* Card Info */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-1">
        <div className="space-y-1">
          {/* Title - Single line clamped exactly like Meesho */}
          <span className="text-xs font-semibold text-slate-500 truncate block leading-snug">
            {name}
          </span>

          {/* Price Details */}
          <div className="flex items-baseline gap-1.5 pt-0.5">
            <span className="text-sm sm:text-base font-extrabold text-slate-800">{formatPrice(price)}</span>
            {compareAtPrice > price && (
              <>
                <span className="text-[10px] text-slate-400 line-through font-semibold">{formatPrice(compareAtPrice)}</span>
                <span className="text-[9.5px] font-extrabold text-pink-500">{discount}% off</span>
              </>
            )}
          </div>

          {/* District Offer Trust Row */}
          <div className="flex items-center gap-1 text-[9.5px] text-slate-400 font-bold pt-0.5">
            <span className="inline-block w-3.5 h-3.5 bg-emerald-50 text-emerald-600 rounded-full text-center text-[8px] font-black leading-3.5 shrink-0">%</span>
            <span className="truncate">Free Delivery | Secure Check</span>
          </div>
        </div>

        {/* Rating Badge Row (Simple Filled Stars & Stock status) */}
        <div className="flex items-center justify-between pt-1.5 w-full">
          <div className="flex gap-0.5 text-amber-500">
            {[1, 2, 3, 4, 5].map((num) => (
              <Star
                key={num}
                className={`h-3 w-3 ${
                  num <= Math.round(mockRating) ? 'fill-amber-500 text-amber-500' : 'text-slate-200'
                }`}
              />
            ))}
          </div>
          <span className={`text-[9px] font-extrabold uppercase tracking-wider ${product.stock > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
            {product.stock > 0 ? 'In Stock' : 'Not Available'}
          </span>
        </div>
      </div>

      {/* Wishlist Beautiful Modal Popup */}
      {showWishlistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl p-7 max-w-sm w-full border border-pink-100 shadow-xl shadow-pink-100/30 text-center space-y-6 animate-scale-up relative overflow-hidden">
            {/* Top luxury brand gradient ribbon bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 absolute top-0 left-0" />

            {wishlistModalType === 'auth' ? (
              <>
                <div className="w-16 h-16 bg-pink-50 rounded-full flex items-center justify-center mx-auto text-pink-600 shadow-inner relative mt-2 animate-bounce">
                  <Star className="h-7 w-7 text-pink-600 fill-pink-500/20" />
                </div>
                <div className="space-y-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-pink-500 bg-pink-50 px-2.5 py-1 rounded-full">
                    Authentication
                  </span>
                  <h4 className="text-base font-black text-slate-800 tracking-tight pt-1">Please Login First</h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-semibold max-w-[260px] mx-auto">
                    You need to be signed in to save customized gift items to your wishlist list.
                  </p>
                </div>
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowWishlistModal(false);
                      window.location.href = '/login';
                    }}
                    className="w-full py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-black tracking-wider uppercase rounded-full shadow-md shadow-pink-200/50 transition-all duration-200 cursor-pointer active:scale-97"
                  >
                    Log In Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowWishlistModal(false)}
                    className="text-[10px] text-slate-400 hover:underline hover:text-slate-600 block mx-auto font-bold tracking-wide uppercase pt-1"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : wishlistModalType === 'removed' ? (
              <>
                <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto text-rose-600 shadow-inner relative mt-2">
                  <Heart className="h-7 w-7 text-rose-500" />
                  <span className="absolute -top-0.5 -right-0.5 w-5.5 h-5.5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] font-black border-2 border-white">
                    ✕
                  </span>
                </div>
                <div className="space-y-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-pink-500 bg-pink-50 px-2.5 py-1 rounded-full">
                    Evrly saved gifts
                  </span>
                  <h4 className="text-base font-black text-slate-800 tracking-tight pt-1">Removed from Wishlist</h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-semibold max-w-[260px] mx-auto">
                    This customized gift was successfully removed from your saved list.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWishlistModal(false)}
                  className="w-full py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-black tracking-wider uppercase rounded-full shadow-md shadow-pink-200/50 transition-all duration-200 cursor-pointer active:scale-97"
                >
                  Okay
                </button>
              </>
            ) : (
              <>
                <div className="w-16 h-16 bg-pink-50 rounded-full flex items-center justify-center mx-auto text-pink-600 shadow-inner relative mt-2">
                  <Heart className="h-7 w-7 text-pink-600 fill-pink-500/20 animate-pulse" />
                  <span className="absolute -top-0.5 -right-0.5 w-5.5 h-5.5 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[10px] font-black border-2 border-white">
                    ✓
                  </span>
                </div>
                <div className="space-y-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-pink-500 bg-pink-50 px-2.5 py-1 rounded-full">
                    Evrly saved gifts
                  </span>
                  <h4 className="text-base font-black text-slate-800 tracking-tight pt-1">Added to Wishlist!</h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-semibold max-w-[260px] mx-auto">
                    This customized gift was successfully saved to your wishlist.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWishlistModal(false)}
                  className="w-full py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-black tracking-wider uppercase rounded-full shadow-md shadow-pink-200/50 transition-all duration-200 cursor-pointer active:scale-97"
                >
                  Okay
                </button>
              </>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
