'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCart } from '../../../context/CartContext';
import { useToast } from '../../../context/ToastContext';
import api from '../../../utils/api';
import { formatPrice } from '../../../utils/format';
import CustomizationForm from '../../../components/product/CustomizationForm';
import ProductCard from '../../../components/product/ProductCard';
import { Star, ShoppingBag, ShoppingCart, ChevronsRight, Truck, RotateCcw, AlertTriangle, Check, Loader2, Award, ArrowRight, ShieldCheck, Heart, Store, ChevronDown, ChevronUp } from 'lucide-react';

export default function ProductDetailClient({ initialProduct, initialReviews, initialShopName, slug }) {
  const router = useRouter();
  const { data: session } = useSession();
  const { addItemToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(initialProduct);
  const [reviews, setReviews] = useState(initialReviews || []);
  const [shopName, setShopName] = useState(initialShopName || 'Seller');
  const [loading, setLoading] = useState(!initialProduct);
  const [activeImage, setActiveImage] = useState(initialProduct?.images?.[0] || '');
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [categoryProducts, setCategoryProducts] = useState([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');

  const [quantity, setQuantity] = useState(1);
  const [customizationValues, setCustomizationValues] = useState([]);
  const [addingToCart, setAddingToCart] = useState(false);

  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [reviewSubmitLoading, setReviewSubmitLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const [inWishlist, setInWishlist] = useState(false);
  const [nameError, setNameError] = useState('');
  const [messageError, setMessageError] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [recentlyViewedProducts, setRecentlyViewedProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('highlights');
  const [showAllDescription, setShowAllDescription] = useState(false);
  const [showHighlights, setShowHighlights] = useState(true);
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [showAdditional, setShowAdditional] = useState(false);

  // Dynamic reviews computation logic
  const totalReviewsCount = (reviews && Array.isArray(reviews)) ? reviews.length : 0;
  const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (reviews && Array.isArray(reviews)) {
    reviews.forEach(r => {
      const rVal = Math.round(r.rating) || 5;
      if (ratingCounts[rVal] !== undefined) {
        ratingCounts[rVal]++;
      }
    });
  }

  const averageRating = (totalReviewsCount > 0 && Array.isArray(reviews)) 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviewsCount).toFixed(1)
    : (product?.rating || 4.5).toFixed(1);

  const getPercentage = (ratingVal) => {
    if (totalReviewsCount === 0) return 0;
    return Math.round((ratingCounts[ratingVal] / totalReviewsCount) * 100);
  };

  const checkWishlistStatus = async () => {
    if (session && product?._id) {
      try {
        const { data } = await api.get('/auth/wishlist');
        const ids = data.map(item => item._id);
        setInWishlist(ids.includes(product._id));
      } catch (err) {
        console.error('Error fetching wishlist status:', err);
      }
    }
  };

  useEffect(() => {
    checkWishlistStatus();
  }, [session, product?._id]);

  const toggleWishlist = async () => {
    if (!session) {
      router.push(`/login?callbackUrl=/products/${slug}`);
      return;
    }
    try {
      // Get current cache
      let currentCache = [];
      if (typeof window !== 'undefined') {
        const cachedItem = sessionStorage.getItem('api_cache_/auth/wishlist');
        if (cachedItem) {
          try {
            const parsed = JSON.parse(cachedItem);
            currentCache = parsed.value || [];
          } catch (e) {}
        }
      }

      if (inWishlist) {
        await api.delete(`/auth/wishlist/${product._id}`);
        setInWishlist(false);
        showToast('Removed from wishlist', 'info');

        // Update cache locally (Remove)
        const updatedCache = currentCache.filter(item => (item._id !== product._id && item !== product._id));
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('api_cache_/auth/wishlist', JSON.stringify({
            value: updatedCache,
            expiry: Date.now() + 15000
          }));
        }
      } else {
        await api.post('/auth/wishlist', { productId: product._id });
        setInWishlist(true);
        showToast('Added to wishlist', 'surprises');

        // Update cache locally (Add)
        const exists = currentCache.some(item => (item._id === product._id || item === product._id));
        const updatedCache = exists ? currentCache : [...currentCache, product];
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('api_cache_/auth/wishlist', JSON.stringify({
            value: updatedCache,
            expiry: Date.now() + 15000
          }));
        }
      }
    } catch (err) {
      console.error('Error toggling wishlist:', err);
      showToast('Failed to update wishlist status.', 'error');
    }
  };

  const fetchProductDetails = async () => {
    try {
      if (!initialProduct) setLoading(true);
      const { data } = await api.getCached(`/products/${slug}`);
      setProduct(data.product);
      setReviews(data.reviews || []);
      setShopName(data.shopName || 'Gifts Seller');
      if (data.product && data.product.images?.length > 0) {
        setActiveImage(data.product.images[0]);
      }

      // Fetch related products
      if (data.product && data.product.category?.slug) {
        const { data: catData } = await api.getCached(`/products?category=${data.product.category.slug}&limit=41`);
        const filtered = (catData.products || []).filter(p => p._id !== data.product._id);
        setRelatedProducts(filtered.slice(0, 4));
        setCategoryProducts(filtered);
      }
    } catch (error) {
      console.error('Error fetching product details client side:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductDetails();
  }, [slug]);

  useEffect(() => {
    if (product && product._id) {
      try {
        const currentList = JSON.parse(localStorage.getItem('recently_viewed_gifts') || '[]');

        const updatedItem = {
          _id: product._id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          originalPrice: product.originalPrice,
          images: product.images,
          rating: product.rating || 5
        };

        const filteredList = currentList.filter(item => item._id !== product._id);
        const newList = [updatedItem, ...filteredList].slice(0, 5);

        localStorage.setItem('recently_viewed_gifts', JSON.stringify(newList));
        setRecentlyViewedProducts(filteredList.slice(0, 4));
      } catch (err) {
        console.error('Error caching recently viewed product:', err);
      }
    }
  }, [product]);

  const handleAddToCart = async () => {
    if (addingToCart) return;

    if (!product) return;

    if (!session) {
      router.push(`/login?callbackUrl=/products/${slug}`);
      return;
    }

    // Check if Name is required
    const isNameRequired = product.customizationFields?.some(f =>
      f.isRequired &&
      (f.fieldName.toLowerCase().includes('name') ||
        f.fieldName.toLowerCase().includes('text') ||
        f.fieldName.toLowerCase().includes('person'))
    ) || false;

    // Check if Message is required
    const isMessageRequired = product.customizationFields?.some(f =>
      f.isRequired &&
      (f.fieldName.toLowerCase().includes('message') ||
        f.fieldName.toLowerCase().includes('quote') ||
        f.fieldName.toLowerCase().includes('secret'))
    ) || false;

    const nameVal = customizationValues.find(v => v.fieldName === 'Name to be printed on gift')?.value || '';
    const messageVal = customizationValues.find(v => v.fieldName === 'Custom message')?.value || '';

    let hasError = false;
    let firstErrorId = '';

    if (isNameRequired && !nameVal.trim()) {
      setNameError('Name to be printed on gift is required.');
      hasError = true;
      if (!firstErrorId) firstErrorId = 'customization-name-input';
    } else {
      setNameError('');
    }

    if (isMessageRequired && !messageVal.trim()) {
      setMessageError('Custom message is required.');
      hasError = true;
      if (!firstErrorId) firstErrorId = 'customization-message-input';
    } else {
      setMessageError('');
    }

    if (hasError) {
      if (firstErrorId) {
        const inputEl = document.getElementById(firstErrorId);
        if (inputEl) {
          inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => {
            inputEl.focus({ preventScroll: true });
          }, 450);
        }
      }
      return;
    }

    try {
      setAddingToCart(true);
      await addItemToCart(product, quantity, customizationValues);
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to add to cart:', error);
      showToast('Failed to add item to cart. Please try again.', 'error');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!session) {
      router.push(`/login?callbackUrl=/products/${slug}`);
      return;
    }

    // Check if Name is required
    const isNameRequired = product.customizationFields?.some(f =>
      f.isRequired &&
      (f.fieldName.toLowerCase().includes('name') ||
        f.fieldName.toLowerCase().includes('text') ||
        f.fieldName.toLowerCase().includes('person'))
    ) || false;

    // Check if Message is required
    const isMessageRequired = product.customizationFields?.some(f =>
      f.isRequired &&
      (f.fieldName.toLowerCase().includes('message') ||
        f.fieldName.toLowerCase().includes('quote') ||
        f.fieldName.toLowerCase().includes('secret'))
    ) || false;

    const nameVal = customizationValues.find(v => v.fieldName === 'Name to be printed on gift')?.value || '';
    const messageVal = customizationValues.find(v => v.fieldName === 'Custom message')?.value || '';

    let hasError = false;
    let firstErrorId = '';

    if (isNameRequired && !nameVal.trim()) {
      setNameError('Name to be printed on gift is required.');
      hasError = true;
      if (!firstErrorId) firstErrorId = 'customization-name-input';
    } else {
      setNameError('');
    }

    if (isMessageRequired && !messageVal.trim()) {
      setMessageError('Custom message is required.');
      hasError = true;
      if (!firstErrorId) firstErrorId = 'customization-message-input';
    } else {
      setMessageError('');
    }

    if (hasError) {
      if (firstErrorId) {
        const inputEl = document.getElementById(firstErrorId);
        if (inputEl) {
          inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => {
            inputEl.focus({ preventScroll: true });
          }, 450);
        }
      }
      return;
    }

    try {
      const directItem = {
        product,
        quantity,
        customizationValues
      };
      sessionStorage.setItem('directCheckout', JSON.stringify(directItem));
      router.push('/checkout');
    } catch (error) {
      console.error('Failed to initiate direct checkout:', error);
      showToast('Failed to start checkout. Please try again.', 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (reviewSubmitLoading) return;
    if (!session) {
      router.push('/login');
      return;
    }

    try {
      setReviewSubmitLoading(true);
      setReviewError('');
      await api.post(`/products/${product._id}/reviews`, {
        rating: newRating,
        comment: newComment,
      });

      setNewComment('');
      fetchProductDetails();
    } catch (error) {
      const msg = error.response?.data?.message || 'Could not add review. Already reviewed?';
      setReviewError(msg);
    } finally {
      setReviewSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex justify-center items-center">
        <Loader2 className="h-10 w-10 animate-spin text-pink-500" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold">Product Not Found</h2>
        <button
          onClick={() => router.push('/products')}
          className="px-6 py-2.5 bg-pink-600 text-white rounded-xl text-xs font-bold"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const renderPersonalizationOverlay = () => {
    // Find name or text field from customizationValues
    const nameField = customizationValues.find(v =>
      v.fieldName.toLowerCase().includes('name') ||
      v.fieldName.toLowerCase().includes('text') ||
      v.fieldName.toLowerCase().includes('person')
    );

    // Choose a default Indian name based on product categories/slugs if user hasn't typed anything yet
    let nameToDisplay = (nameField?.value || '').trim();
    const slug = product?.slug || '';

    if (!nameToDisplay) {
      if (slug.includes('bottle') || slug.includes('flask')) nameToDisplay = 'YOUR NAME';
      else if (slug.includes('wallet')) nameToDisplay = 'YOUR NAME';
      else if (slug.includes('tote-bag')) nameToDisplay = 'YOUR NAME';
      else if (slug.includes('mug')) nameToDisplay = 'YOUR NAME';
      else if (slug.includes('diary')) nameToDisplay = 'YOUR NAME';
      else if (slug.includes('passport')) nameToDisplay = 'YOUR NAME';
      else if (slug.includes('frame')) nameToDisplay = 'YOUR NAME';
      else if (slug.includes('name-plate')) nameToDisplay = 'YOUR NAME';
      else if (slug.includes('keychain')) nameToDisplay = 'YOUR NAME';
      else nameToDisplay = 'YOUR NAME'; // general fallback
    }

    // Positions and styles based on product type
    if (slug.includes('matte-black-water-bottle')) {
      return (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
          style={{ transform: 'translateY(8%)' }}
        >
          <span
            className="text-[12px] sm:text-[15px] font-black tracking-[0.25em] text-white/80 uppercase select-none font-sans"
            style={{
              writingMode: 'vertical-lr',
              textOrientation: 'mixed',
              textShadow: '1px 1px 2px rgba(0,0,0,0.6)',
            }}
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('tan-leather-mens-wallet')) {
      return (
        <div className="absolute bottom-[28%] right-[22%] pointer-events-none select-none">
          <span
            className="text-[9px] sm:text-[11px] font-extrabold text-amber-950/70 tracking-wider uppercase font-serif"
            style={{
              textShadow: '0.5px 0.5px 0px rgba(255,255,255,0.2), -0.5px -0.5px 0px rgba(0,0,0,0.5)',
            }}
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('canvas-tote-bag')) {
      return (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none" style={{ transform: 'translateY(12%)' }}>
          <span
            className="text-[16px] sm:text-[22px] font-black text-slate-800/80 tracking-wide select-none font-serif italic"
            style={{
              fontFamily: 'Georgia, serif',
            }}
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('ceramic-coffee-mugs') || slug.includes('photo-printed-ceramic-mug') || slug.includes('beer-mug')) {
      return (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
          style={{ transform: 'translate(-8%, 5%)' }}
        >
          <span
            className="text-[12px] sm:text-[16px] font-extrabold text-rose-600/70 tracking-widest uppercase select-none font-sans"
            style={{
              textShadow: '0.5px 0.5px 1px rgba(255,255,255,0.8)',
            }}
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('vegan-leather-diary')) {
      return (
        <div className="absolute bottom-[24%] right-[24%] pointer-events-none select-none">
          <span
            className="text-[11px] sm:text-[13px] font-extrabold text-amber-400/85 tracking-widest uppercase select-none"
            style={{
              fontFamily: 'Georgia, serif',
              textShadow: '0.5px 0.5px 1px rgba(0,0,0,0.5)',
            }}
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('passport-cover')) {
      return (
        <div className="absolute bottom-[24%] left-[50%] -translate-x-1/2 pointer-events-none select-none bg-amber-400/90 border border-amber-300 px-3 py-0.5 rounded shadow-sm text-center min-w-[70px]">
          <span
            className="text-[8px] sm:text-[10px] font-black text-amber-950/90 tracking-widest uppercase select-none font-sans"
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('beechwood-photo-frame') || slug.includes('led-backlit') || slug.includes('collage-plaque') || slug.includes('temple-frame')) {
      return (
        <div className="absolute bottom-[8%] left-[50%] -translate-x-1/2 pointer-events-none select-none w-full text-center">
          <span
            className="text-[10px] sm:text-[13px] font-extrabold text-amber-950/75 tracking-wider uppercase select-none font-serif"
            style={{
              textShadow: '0.5px 0.5px 0.5px rgba(255,255,255,0.3)',
            }}
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('name-plate') || slug.includes('baby-name-plate')) {
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none text-center px-6" style={{ transform: 'translateY(-2%)' }}>
          <span
            className="text-[16px] sm:text-[20px] font-extrabold text-amber-950/90 tracking-widest uppercase select-none font-serif"
            style={{
              textShadow: '1px 1px 2px rgba(0,0,0,0.5), -0.5px -0.5px 0px rgba(255,255,255,0.2)',
            }}
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('keychain')) {
      return (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none" style={{ transform: 'translate(-5%, -5%)' }}>
          <span
            className="text-[9px] sm:text-[11px] font-black text-slate-800/80 tracking-widest uppercase select-none font-sans"
            style={{
              textShadow: '0.5px 0.5px 1px rgba(255,255,255,0.7)',
            }}
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    if (slug.includes('pen')) {
      return (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none" style={{ transform: 'rotate(-5deg) translateY(-2px)' }}>
          <span
            className="text-[7px] sm:text-[9px] font-bold text-amber-300/90 tracking-wider select-none font-serif italic"
          >
            {nameToDisplay}
          </span>
        </div>
      );
    }

    // Default general overlay
    return (
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none select-none">
        <div className="bg-slate-900/80 backdrop-blur-xs px-3 py-1 rounded-full border border-white/10">
          <span className="text-[9px] sm:text-[10px] font-bold text-white tracking-wider uppercase select-none">
            {nameToDisplay}
          </span>
        </div>
      </div>
    );
  };

  const discount = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  return (
    <>
      <div className="max-w-6xl mx-auto px-0 sm:px-6 lg:px-8 py-6 space-y-6 pb-24 md:pb-8">

      {/* 1. Breadcrumbs (Meesho Style) */}
      <div className="text-[11px] sm:text-xs text-slate-400 font-bold flex items-center gap-1.5 pb-2 text-left px-4 sm:px-0">
        <Link href="/" className="hover:text-pink-500 transition-colors">Home</Link>
        <span>/</span>
        <Link href={`/products?category=${product.category?.slug}`} className="hover:text-pink-500 transition-colors capitalize">
          {product.category?.name?.toLowerCase()}
        </Link>
        <span>/</span>
        <span className="text-slate-650 truncate max-w-[200px] sm:max-w-xs">{product.name}</span>
      </div>

      {/* Dynamic Grid: Image vs Specifications vs Sticky Buy Card (Amazon/Meesho Style) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

        {/* Column 1: Image Gallery & Similar Products & Personalization (lg:col-span-6) */}
        <div className="lg:col-span-6 w-full max-w-md md:max-w-lg lg:max-w-none mx-auto space-y-4">
          <div className="flex flex-col gap-3">
            {/* Main Visual Display Card */}
            <div className="flex-1 w-full bg-white border-0 sm:border border-slate-100 rounded-none sm:rounded-md overflow-hidden aspect-square relative shadow-none sm:shadow-xs flex items-center justify-center">
              <img
                src={activeImage || '/images/products/corporate_gift_set.png'}
                alt={product.name}
                className="w-full h-full object-cover"
              />
              {discount > 0 && (
                <div className="absolute top-4 right-4 bg-[#f43397] text-white font-extrabold text-xs w-9 h-9 rounded-full flex items-center justify-center shadow-md animate-pulse z-10">
                  {discount}%
                </div>
              )}
              {renderPersonalizationOverlay()}
            </div>

            {/* Thumbnails Row (Horizontal under main photo) */}
            {product.images?.length > 1 && (
              <div className="flex gap-2 py-1.5 overflow-x-auto scrollbar-hide px-4 sm:px-0">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(img)}
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-md overflow-hidden border bg-white flex-shrink-0 transition-all ${
                      activeImage === img
                        ? 'border-[#f43397] ring-2 ring-pink-500/10'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Similar Products Section */}
          {relatedProducts.length > 0 && (
            <div className="border-t border-slate-100 mt-4 pt-4 w-full text-left px-4 sm:px-0">
              <h3 className="text-xs sm:text-sm font-bold text-slate-805 mb-2.5">
                {relatedProducts.length} Similar Product{relatedProducts.length > 1 ? 's' : ''}
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {/* Active Current Product Thumbnail */}
                <div className="w-14 h-18 rounded-md overflow-hidden border border-[#f43397] bg-white flex-shrink-0 cursor-default relative">
                  <img src={product.images?.[0]} alt="" className="w-full h-full object-cover" />
                </div>
                {/* Related Recommendations Thumbnails */}
                {relatedProducts.map((prod) => (
                  <Link
                    key={prod._id}
                    href={`/products/${prod.slug}`}
                    className="w-14 h-18 rounded-md overflow-hidden border border-slate-200 hover:border-[#f43397] bg-white flex-shrink-0 cursor-pointer block transition-colors"
                  >
                    <img src={prod.images?.[0]} alt={prod.name} className="w-full h-full object-cover" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Personalization Fields Form */}
          {product.customizationFields?.length > 0 && (
            <div className="border-t border-slate-100 mt-4 pt-4 text-left space-y-3 px-4 sm:px-0">
              <h3 className="text-xs sm:text-sm font-bold text-slate-850">
                Personalization Fields
              </h3>
              <CustomizationForm
                fields={product.customizationFields}
                onChange={setCustomizationValues}
                nameError={nameError}
                messageError={messageError}
              />
            </div>
          )}


        </div>

        {/* Column 2: Product Specifications, Customization & Actions (lg:col-span-6) */}
        <div className="lg:col-span-6 space-y-4 text-left font-sans">
          
          {/* Card 1: Product Header, Ratings & Actions Panel */}
          <div className="bg-transparent lg:bg-white border-0 lg:border border-slate-200 rounded-none lg:rounded-md px-4 py-4 lg:p-5 text-left space-y-4 shadow-none lg:shadow-xs border-b border-slate-100 pb-6 lg:border-b-0 lg:pb-0 animate-fade-in font-sans">
            <div>
              {/* Title */}
              <h1 className="text-slate-805 font-bold text-base sm:text-lg leading-snug">
                {product.name}
              </h1>
              {/* Sub-description directly under Title */}
              {product.description && (
                <p className="text-[11.5px] text-slate-450 mt-1 leading-relaxed font-semibold font-sans">
                  {product.description.length > 120 ? `${product.description.substring(0, 120)}...` : product.description}
                </p>
              )}
            </div>
            
            {/* Price Row */}
            <div className="flex items-baseline gap-2 pt-0.5 font-sans border-b border-slate-100 pb-2">
              <span className="text-xl sm:text-2xl font-extrabold text-[#f43397]">{formatPrice(product.price)}</span>
              {product.compareAtPrice > product.price && (
                <>
                  <span className="text-xs sm:text-sm text-slate-400 line-through font-semibold">{formatPrice(product.compareAtPrice)}</span>
                  <span className="text-xs text-emerald-650 font-extrabold">{discount}% off</span>
                </>
              )}
            </div>

            {/* Ratings stars & Select Quantity Row (Flex row, space-between) */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5 border-b border-slate-100 pb-3.5">
              {/* Left: Star Ratings & reviews count */}
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                <div className="flex gap-0.5 text-amber-500">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <Star
                      key={num}
                      className={`h-3.5 w-3.5 ${
                        num <= Math.round(averageRating) ? 'fill-amber-500 text-amber-500' : 'text-gray-250'
                      }`}
                    />
                  ))}
                </div>
                <span>({totalReviewsCount} Reviews)</span>
              </div>

              {/* Right: Quantity Selector */}
              {product.stock > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Qty:</span>
                  <div className="flex items-center border border-slate-200 rounded-md overflow-hidden h-7.5 bg-white shadow-xs w-24">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-2 hover:bg-gray-50 font-extrabold text-slate-450 text-sm cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-2 font-bold text-xs text-slate-805 select-none w-8 text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      className="px-2 hover:bg-gray-50 font-extrabold text-slate-455 text-sm cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Actions Add to Cart / Buy Now buttons inside Card 1 */}
            {product.stock > 0 ? (
              <div className="hidden md:flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={addingToCart}
                  style={{ backgroundColor: '#f43397' }}
                  className="flex-1 h-10.5 text-white rounded-md font-bold hover:opacity-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 text-xs shadow-xs uppercase tracking-widest"
                >
                  {addingToCart ? (
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                  ) : (
                    <ShoppingCart className="h-4 w-4 text-white" />
                  )}
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={addingToCart}
                  style={{ borderColor: '#f43397', color: '#f43397', borderWidth: '1.5px' }}
                  className="flex-1 h-10.5 bg-white rounded-md font-bold hover:bg-pink-50/5 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 text-xs uppercase tracking-widest"
                >
                  <ChevronsRight className="h-4 w-4" />
                  Buy Now
                </button>
              </div>
            ) : (
              <div className="py-2.5 w-full text-center border border-red-200 bg-red-50 text-red-700 text-xs font-bold rounded-md shadow-sm">
                Out of Stock
              </div>
            )}

            {/* Unified Ratings breakdown (Excellent/Very Good progress bars inside Card 1) */}
            {totalReviewsCount > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-3 font-sans">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  {/* Left score */}
                  <div className="text-center sm:border-r sm:border-slate-100 sm:pr-3">
                    <span className="text-3xl font-black text-slate-800 block">{averageRating}</span>
                    <div className="flex items-center justify-center gap-0.5 bg-[#008c45] text-white px-1.5 py-0.5 rounded-full text-[9px] font-black w-fit mx-auto mt-1">
                      <span>★</span>
                    </div>
                    <span className="text-[9px] text-slate-400 font-bold block mt-1 leading-tight">{totalReviewsCount} Ratings • Reviews</span>
                  </div>

                  {/* Right chart bars */}
                  <div className="sm:col-span-2 space-y-1 text-[10px] font-bold text-slate-550">
                    <div className="flex items-center gap-2">
                      <span className="w-14 text-right shrink-0 text-slate-455 font-semibold">Excellent</span>
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${getPercentage(5)}%` }} />
                      </div>
                      <span className="w-6 shrink-0 text-slate-400 text-left pl-1">{ratingCounts[5]}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-14 text-right shrink-0 text-slate-455 font-semibold">Very Good</span>
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#008c45] rounded-full" style={{ width: `${getPercentage(4)}%` }} />
                      </div>
                      <span className="w-6 shrink-0 text-slate-400 text-left pl-1">{ratingCounts[4]}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-14 text-right shrink-0 text-slate-455 font-semibold">Good</span>
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: `${getPercentage(3)}%` }} />
                      </div>
                      <span className="w-6 shrink-0 text-slate-400 text-left pl-1">{ratingCounts[3]}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-14 text-right shrink-0 text-slate-455 font-semibold">Average</span>
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-orange-400 rounded-full" style={{ width: `${getPercentage(2)}%` }} />
                      </div>
                      <span className="w-6 shrink-0 text-slate-400 text-left pl-1">{ratingCounts[2]}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-14 text-right shrink-0 text-slate-455 font-semibold">Poor</span>
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-red-500 rounded-full" style={{ width: `${getPercentage(1)}%` }} />
                      </div>
                      <span className="w-6 shrink-0 text-slate-400 text-left pl-1">{ratingCounts[1]}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Card 4: Product Details (Image 4 / Image 5 Accordion Style) */}
          <div className="bg-transparent lg:bg-white border-0 lg:border border-slate-200 rounded-none lg:rounded-md px-4 py-4 lg:p-5 text-left space-y-4 shadow-none lg:shadow-xs border-b border-slate-100 pb-6 lg:border-b-0 lg:pb-0 font-sans">
            <h3 className="text-sm sm:text-base font-bold text-slate-805 border-b border-slate-100 pb-2">Product details</h3>
            
            <div className="border-b border-slate-100 pb-2">
              {/* Top highlights Accordion */}
              <button
                type="button"
                onClick={() => setShowHighlights(!showHighlights)}
                className="w-full flex items-center justify-between py-1.5 text-xs sm:text-sm font-bold text-slate-800 cursor-pointer"
              >
                <span>Top highlights</span>
                <ChevronDown className={`h-4 w-4 text-slate-505 transition-transform ${showHighlights ? 'rotate-180' : ''}`} />
              </button>
              
              {showHighlights && (
                <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 pt-3 pb-2 text-xs">
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Type</p>
                    <p className="text-slate-700 mt-0.5 capitalize font-semibold">{product.category?.name || 'Custom Gifts'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Gifting Occasion</p>
                    <p className="text-slate-700 mt-0.5 font-semibold">Birthday, Anniversary, Festive</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Availability</p>
                    <p className={`mt-0.5 font-bold ${product.stock > 0 ? 'text-emerald-650' : 'text-red-500'}`}>
                      {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Customizable</p>
                    <p className="text-slate-700 mt-0.5 font-semibold">Yes, personalized text/photo</p>
                  </div>
                </div>
              )}
            </div>

            {/* About this item Bullet points */}
            <div className="space-y-2 text-xs border-b border-slate-100 pb-3">
              <h4 className="font-bold text-slate-808">About this item</h4>
              <ul className="list-disc pl-4 space-y-1.5 text-slate-600 leading-relaxed font-semibold">
                <li>Curated and custom-crafted by verified independent partners.</li>
                <li>Processed using premium high-resolution print techniques.</li>
                {(!product.description || product.description.length < 150 || showAllDescription) ? (
                  <>
                    <li>{product.description || 'Custom personalized memory gift.'}</li>
                    <li>Handmade craftsmanship using durable, non-toxic packaging.</li>
                    <li>Free customized card and personal note wrap option.</li>
                  </>
                ) : (
                  <li>{product.description?.substring(0, 140)}...</li>
                )}
              </ul>
              {product.description && product.description.length >= 150 && (
                <button
                  type="button"
                  onClick={() => setShowAllDescription(!showAllDescription)}
                  className="text-pink-600 hover:text-pink-700 text-xs font-bold flex items-center gap-0.5 mt-2 cursor-pointer"
                >
                  {showAllDescription ? (
                    <><span>See less</span><ChevronUp className="h-3 w-3" /></>
                  ) : (
                    <><span>See more</span><ChevronDown className="h-3 w-3" /></>
                  )}
                </button>
              )}
            </div>

            {/* Measurements Accordion */}
            <div className="border-b border-slate-100 pb-2">
              <button
                type="button"
                onClick={() => setShowMeasurements(!showMeasurements)}
                className="w-full flex items-center justify-between py-1.5 text-xs sm:text-sm font-bold text-slate-800 cursor-pointer"
              >
                <span>Measurements</span>
                <ChevronDown className={`h-4 w-4 text-slate-505 transition-transform ${showMeasurements ? 'rotate-180' : ''}`} />
              </button>
              
              {showMeasurements && (
                <div className="grid grid-cols-2 gap-y-3 gap-x-4 pt-3 pb-1 text-xs">
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Weight</p>
                    <p className="text-slate-700 mt-0.5 font-semibold">0.1 kg</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Dimensions</p>
                    <p className="text-slate-700 mt-0.5 font-semibold">Standard Size</p>
                  </div>
                </div>
              )}
            </div>

            {/* Style / Delivery Info Accordion */}
            <div className="pb-1">
              <button
                type="button"
                onClick={() => setShowAdditional(!showAdditional)}
                className="w-full flex items-center justify-between py-1.5 text-xs sm:text-sm font-bold text-slate-800 cursor-pointer"
              >
                <span>Additional Details & Platform Features</span>
                <ChevronDown className={`h-4 w-4 text-slate-550 transition-transform ${showAdditional ? 'rotate-180' : ''}`} />
              </button>
              
              {showAdditional && (
                <div className="grid grid-cols-2 gap-y-3 gap-x-4 pt-3 pb-1 text-xs">
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Dispatch Time</p>
                    <p className="text-slate-700 mt-0.5 font-semibold">Within 24-48 Hours</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Shipping</p>
                    <p className="text-emerald-650 mt-0.5 font-bold">Free above ₹500</p>
                  </div>
                  <div className="col-span-2 pt-1">
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Evrly Platform Trust</p>
                    <p className="text-slate-600 mt-1 font-semibold leading-relaxed">
                      Handcrafted with care by verified independent creators. Secure payments & anti-breakage wrapped.
                    </p>
                  </div>
                </div>
              )}
          </div>
        </div>
      </div>
    </div>



      {/* Customer Reviews Section */}
      <section className="border-t border-slate-150 pt-10 text-left w-full space-y-6 font-sans px-4 sm:px-0">
        <div className="border-b border-slate-100 pb-2 text-left">
          <h3 className="text-xl sm:text-2xl font-semibold text-slate-600 font-sans tracking-tight">Customer reviews</h3>
        </div>

        {reviews.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No reviews yet for this product. Be the first to share details!</p>
        ) : (
          <div className="space-y-6">
            {reviews.map((rev) => {
              const ratingStars = rev.rating || 5;
              const formattedDate = new Date(rev.createdAt || new Date()).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              });

              return (
                <div key={rev._id} className="space-y-2 border-b border-slate-100 pb-5 last:border-b-0">
                  {/* User profile row */}
                  <div className="flex items-center gap-2">
                    <div className="w-6.5 h-6.5 bg-slate-150 border border-slate-200 rounded-full flex items-center justify-center shrink-0">
                      <span className="text-[10px] text-slate-650 font-bold">
                        {(rev.user?.name || 'A')?.[0]?.toUpperCase()}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-700">
                      {rev.user?.name || 'Anonymous'}
                    </span>
                  </div>

                  {/* Stars & review title */}
                  <div className="flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <Star
                          key={num}
                          className={`h-3 w-3 ${num <= ratingStars ? 'fill-amber-500 text-amber-500' : 'text-gray-200'
                            }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-black text-slate-800">
                      {rev.rating >= 4 ? 'Expectation fulfilled in this scenario.' : 'Decent product details'}
                    </span>
                  </div>

                  {/* Location & date info */}
                  <p className="text-[10px] text-slate-450 font-medium">
                    Reviewed in India on {formattedDate}
                  </p>

                  {/* Verified Purchase Tag */}
                  <span className="inline-block text-[9.5px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">
                    Verified Purchase
                  </span>

                  {/* Comment text */}
                  <p className="text-xs text-slate-650 leading-relaxed pt-1">
                    {rev.comment}
                  </p>

                  {/* Helpful button row */}
                  <div className="flex items-center gap-4 pt-1 text-[10.5px]">
                    <button
                      type="button"
                      className="px-4 py-1 bg-white border border-slate-300 rounded-full hover:bg-slate-50 font-medium transition-colors cursor-pointer text-slate-750 shadow-xs"
                    >
                      Helpful
                    </button>
                    <span className="text-slate-400 font-medium">|</span>
                    <button
                      type="button"
                      className="text-slate-450 hover:underline font-medium"
                    >
                      Report
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

    </div>

    {/* Explore More Collections Grid with Pills Filters - Stretched to Full Platform Width */}
    {categoryProducts.length > 0 && (
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 py-10 border-t border-slate-200 mt-10">
        <section className="space-y-6 text-left w-full font-sans">
          <div className="flex items-center gap-2 pb-1">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-800 font-sans flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6 text-slate-800 shrink-0" />
              Explore More Gifts
            </h3>
          </div>

          {/* Interactive Category Filter Pills */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              type="button"
              onClick={() => setSelectedCategoryFilter('all')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedCategoryFilter === 'all'
                  ? 'bg-[#f43397] text-white shadow-sm'
                  : 'bg-slate-50 text-slate-655 hover:bg-slate-100 border border-slate-200/50'
              }`}
            >
              All Collections
            </button>
            {Array.from(new Set(categoryProducts.map(p => p.category?.slug))).filter(Boolean).map(catSlug => {
              const catName = categoryProducts.find(p => p.category?.slug === catSlug)?.category?.name || catSlug;
              return (
                <button
                  key={catSlug}
                  type="button"
                  onClick={() => setSelectedCategoryFilter(catSlug)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap capitalize cursor-pointer ${
                    selectedCategoryFilter === catSlug
                      ? 'bg-[#f43397] text-white shadow-sm'
                      : 'bg-slate-50 text-slate-655 hover:bg-slate-100 border border-slate-200/50'
                  }`}
                >
                  {catName.toLowerCase()}
                </button>
              );
            })}
          </div>

          {/* Dynamic Filtered Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 pt-1">
            {(selectedCategoryFilter === 'all'
              ? categoryProducts
              : categoryProducts.filter(p => p.category?.slug === selectedCategoryFilter)
            ).map((prod) => (
              <ProductCard key={prod._id} product={prod} variant="catalog" />
            ))}
          </div>
        </section>
      </div>
    )}

      {/* Sticky Mobile Buy Bar */}
      {product.stock > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 p-3 flex gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] md:hidden">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={addingToCart}
            style={{ backgroundColor: '#f43397' }}
            className="flex-1 h-11 text-white rounded-md font-bold hover:opacity-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 text-xs shadow-xs uppercase tracking-widest"
          >
            {addingToCart ? (
              <Loader2 className="h-4 w-4 animate-spin text-white" />
            ) : (
              <ShoppingCart className="h-4 w-4 text-white" />
            )}
            Add to Cart
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={addingToCart}
            style={{ borderColor: '#f43397', color: '#f43397', borderWidth: '1.5px' }}
            className="flex-1 h-11 bg-white rounded-md font-bold hover:bg-pink-50/5 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 text-xs uppercase tracking-widest"
          >
            <ChevronsRight className="h-4 w-4" />
            Buy Now
          </button>
        </div>
      )}

      {/* Success Modal Popup */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-pink-100/70 shadow-2xl text-center space-y-5 animate-scale-up">
            {/* Success Icon */}
            <div className="w-14 h-14 bg-pink-600 rounded-full flex items-center justify-center mx-auto shadow-xs">
              <Check className="h-7 w-7 text-white" />
            </div>

            {/* Content text */}
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-800">Added to Cart!</h3>
              <p className="text-[11px] text-slate-400 font-bold leading-relaxed px-2">
                You have successfully added <span className="text-pink-600">"{product.name}"</span> to your shopping cart.
              </p>
            </div>

            {/* Product Mini Preview Box */}
            <div className="flex items-center gap-3 p-3 bg-slate-50/70 rounded-2xl border border-pink-50 text-left">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-gray-100 flex-shrink-0">
                <img
                  src={product.images?.[0] || '/images/products/corporate_gift_set.png'}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-extrabold text-slate-800 truncate">{product.name}</p>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                  Qty: {quantity} • <span className="text-slate-700">{formatPrice(product.price * quantity)}</span>
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowSuccessModal(false)}
                className="w-full py-2.5 border border-gray-200 text-slate-500 hover:text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Continue Shop
              </button>
              <button
                type="button"
                onClick={() => router.push('/cart')}
                className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                View Cart
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
