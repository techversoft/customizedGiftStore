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
import { Star, ShoppingBag, ShoppingCart, ChevronsRight, Truck, RotateCcw, AlertTriangle, Check, Loader2, Award, ArrowRight, ShieldCheck, Heart } from 'lucide-react';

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
      if (inWishlist) {
        await api.delete(`/auth/wishlist/${product._id}`);
        setInWishlist(false);
        showToast('Removed from wishlist', 'info');
      } else {
        await api.post('/auth/wishlist', { productId: product._id });
        setInWishlist(true);
        showToast('Added to wishlist', 'success');
      }
    } catch (err) {
      console.error('Error toggling wishlist:', err);
      showToast('Failed to update wishlist status.', 'error');
    }
  };

  const fetchProductDetails = async () => {
    try {
      if (!initialProduct) setLoading(true);
      const { data } = await api.get(`/products/${slug}`);
      setProduct(data.product);
      setReviews(data.reviews || []);
      setShopName(data.shopName || 'Gifts Seller');
      if (data.product && data.product.images?.length > 0) {
        setActiveImage(data.product.images[0]);
      }

      // Fetch related products
      if (data.product && data.product.category?.slug) {
        const { data: catData } = await api.get(`/products?category=${data.product.category.slug}&limit=5`);
        const filtered = (catData.products || []).filter(p => p._id !== data.product._id).slice(0, 4);
        setRelatedProducts(filtered);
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

  const discount = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pb-24 md:pb-8">
      
      {/* 1. Breadcrumbs (Meesho Style) */}
      <div className="text-[11px] sm:text-xs text-slate-400 font-bold flex items-center gap-1.5 pb-2 text-left">
        <Link href="/" className="hover:text-pink-500 transition-colors">Home</Link>
        <span>/</span>
        <Link href={`/products?category=${product.category?.slug}`} className="hover:text-pink-500 transition-colors capitalize">
          {product.category?.name?.toLowerCase()}
        </Link>
        <span>/</span>
        <span className="text-slate-650 truncate max-w-[200px] sm:max-w-xs">{product.name}</span>
      </div>

      {/* Dynamic Grid: Image list vs Details */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
        
        {/* Left Side: Image Gallery & Buy CTAs */}
        <div className="md:col-span-6 space-y-4">
          <div className="flex flex-col-reverse lg:flex-row gap-3">
            {/* Thumbnails Sidebar */}
            {product.images?.length > 1 && (
              <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible py-1 lg:w-20 w-full flex-shrink-0 scrollbar-hide">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(img)}
                    className={`w-14 h-14 lg:w-20 lg:h-20 rounded-lg overflow-hidden border bg-white flex-shrink-0 transition-all ${
                      activeImage === img 
                        ? 'border-pink-500 ring-2 ring-pink-500/10' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Main Visual Display Card */}
            <div className="flex-1 w-full bg-white border border-slate-200 rounded-xl overflow-hidden aspect-square relative shadow-xs">
              <img
                src={activeImage || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800'}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Left Side Buttons (Add to Cart / Buy Now) */}
          {product.stock > 0 ? (
            <div className="flex gap-3 w-full pt-1.5">
              <button
                onClick={handleAddToCart}
                disabled={addingToCart}
                style={{ borderColor: '#f43397', color: '#f43397', borderWidth: '1.5px' }}
                className="flex-1 h-12 bg-white rounded-lg font-bold hover:bg-pink-50/10 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed text-xs sm:text-sm"
              >
                {addingToCart ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin text-pink-500" />
                ) : (
                  <ShoppingCart className="h-4.5 w-4.5" />
                )}
                Add to Cart
              </button>
              <button
                onClick={handleAddToCart}
                disabled={addingToCart}
                style={{ backgroundColor: '#f43397' }}
                className="flex-1 h-12 text-white rounded-lg font-bold hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed text-xs sm:text-sm shadow-sm"
              >
                <ChevronsRight className="h-4.5 w-4.5 text-white" />
                Buy Now
              </button>
            </div>
          ) : (
            <div className="py-3.5 mt-2 w-full text-center border border-red-200 bg-red-50 text-red-700 text-xs font-bold rounded-lg shadow-sm">
              Out of Stock
            </div>
          )}

          {/* Similar Products Section */}
          {relatedProducts.length > 0 && (
            <div className="border-t border-slate-200 mt-6 pt-4 w-full text-left">
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                {relatedProducts.length} Similar Product{relatedProducts.length > 1 ? 's' : ''}
              </h3>
              <div className="flex flex-wrap gap-3">
                {/* Active Current Product Thumbnail */}
                <div className="w-16 h-20 rounded-lg overflow-hidden border-2 border-[#f43397] bg-white flex-shrink-0 cursor-default relative">
                  <img src={product.images?.[0]} alt="" className="w-full h-full object-cover" />
                </div>
                {/* Related Recommendations Thumbnails */}
                {relatedProducts.map((prod) => (
                  <Link
                    key={prod._id}
                    href={`/products/${prod.slug}`}
                    className="w-16 h-20 rounded-lg overflow-hidden border border-slate-200 hover:border-[#9f206c] bg-white flex-shrink-0 cursor-pointer block transition-colors"
                  >
                    <img src={prod.images?.[0]} alt={prod.name} className="w-full h-full object-cover" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Specifications Stacks (Meesho Style) */}
        <div className="md:col-span-6 space-y-4">
          
          {/* Card 1: Product Header */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 text-left space-y-3 shadow-xs">
            <h1 className="text-base sm:text-lg font-bold text-slate-705 leading-snug">
              {product.name}
            </h1>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900">{formatPrice(product.price)}</span>
              {product.compareAtPrice > product.price && (
                <>
                  <span className="text-xs sm:text-sm text-slate-400 line-through font-semibold">{formatPrice(product.compareAtPrice)}</span>
                  <span className="text-[13px] text-emerald-655 font-extrabold">{discount}% off</span>
                </>
              )}
            </div>
            
            <div className="flex items-center gap-2 pt-0.5">
              <div className="flex items-center gap-0.5 bg-emerald-600 text-white px-2 py-0.5 rounded-full text-[11px] font-extrabold shadow-sm">
                <span>{product.rating ? product.rating.toFixed(1) : '4.5'}</span>
                <Star className="h-2.5 w-2.5 fill-white stroke-none" />
              </div>
              <span className="text-xs text-slate-400 font-bold">{reviews.length} Ratings, {reviews.length} Reviews</span>
            </div>
          </div>

          {/* Card 2: Sizing, Customization Details & Quantity */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 text-left space-y-4 shadow-xs">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800">Select Size</h3>
              <div className="mt-2 flex gap-2">
                <span className="inline-block px-4 py-1.5 border-2 border-pink-500 bg-pink-50 text-pink-655 text-xs font-extrabold rounded-full">
                  Free Size
                </span>
              </div>
            </div>

            {/* Customization details form */}
            {product.customizationFields?.length > 0 && (
              <div className="border-t border-slate-100 pt-3.5 space-y-3">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800">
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

            {/* Quantity Selector inside Card */}
            {product.stock > 0 && (
              <div className="border-t border-slate-100 pt-3.5 flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold text-slate-800">Quantity</span>
                <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden h-9 bg-white shadow-xs">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 hover:bg-gray-50 font-extrabold text-slate-400 text-base cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-3 font-bold text-xs text-slate-850 select-none w-9 text-center">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    className="px-3 hover:bg-gray-50 font-extrabold text-slate-400 text-base cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Card 3: Product Highlights */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 text-left space-y-3.5 shadow-xs">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800">Product Highlights</h3>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs font-semibold text-left">
              <div>
                <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Type</p>
                <p className="text-slate-700 mt-0.5 capitalize">{product.category?.name || 'Custom Gifts'}</p>
              </div>
              <div>
                <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Dispatch Time</p>
                <p className="text-slate-700 mt-0.5">Within 24-48 Hours</p>
              </div>
              <div>
                <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Gifting Occasion</p>
                <p className="text-slate-700 mt-0.5">Birthday, Anniversary, Festive</p>
              </div>
              <div>
                <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Shipping Charges</p>
                <p className="text-slate-700 mt-0.5 font-bold text-emerald-600">Free Shipping above ₹500</p>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3 text-xs leading-relaxed font-semibold">
              <h4 className="font-bold text-slate-800">Description:</h4>
              <p className="mt-1 text-slate-505 font-semibold leading-relaxed">{product.description}</p>
            </div>
          </div>


      </div>
    </div>


      {/* Related recommendations */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-gray-100 pt-10 space-y-6">
          <div className="border-b border-gray-50 pb-3 flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-pink-600 font-bold text-xs uppercase tracking-wider">
                <Award className="h-4 w-4" />
                Recommendation
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-800">You May Also Like</h3>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {relatedProducts.map((prod) => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed recommendations */}
      {recentlyViewedProducts.length > 0 && (
        <section className="border-t border-gray-100 pt-10 space-y-6">
          <div className="border-b border-gray-50 pb-3 flex items-center justify-between">
            <div className="space-y-1 text-left">
              <div className="flex items-center gap-1 text-indigo-600 font-bold text-xs uppercase tracking-wider">
                <RotateCcw className="h-4 w-4 shrink-0" />
                Personalized History
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-800">Recently Viewed Gifts</h3>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {recentlyViewedProducts.map((prod) => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* Review block splits */}
      <section className="border-t border-gray-100 pt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Write Review */}
        <div className="col-span-1 space-y-6">
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wide">Write a Review</h3>
            <p className="text-xs text-slate-400">Share your purchasing and customized experience</p>
          </div>

          {session ? (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              {reviewError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-700 text-xs rounded-xl font-bold">
                  {reviewError}
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Rating Stars</label>
                <div className="flex gap-1 text-gray-200">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      type="button"
                      key={num}
                      onClick={() => setNewRating(num)}
                      className="cursor-pointer transition-colors p-0.5"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          num <= newRating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Comment Details</label>
                <textarea
                  placeholder="Describe customization alignment, print details, etc..."
                  value={newComment}
                  required
                  rows={4}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-pink-500/10 focus:border-pink-500 focus:outline-none transition-all font-medium text-slate-800"
                />
              </div>

              <button
                type="submit"
                disabled={reviewSubmitLoading}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center disabled:opacity-55 disabled:cursor-not-allowed"
              >
                {reviewSubmitLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  'Submit Review'
                )}
              </button>
            </form>
          ) : (
            <div className="p-5 border border-indigo-50 bg-indigo-50/20 text-center rounded-2xl space-y-3">
              <p className="text-xs text-slate-400 font-semibold">Please sign in to write product reviews.</p>
              <button
                onClick={() => router.push('/login')}
                className="px-4 py-2 bg-gradient-to-r from-pink-500 to-indigo-600 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Log In
              </button>
            </div>
          )}
        </div>

        {/* Right Col: Verified Comments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wide">Customer Feedback ({reviews.length})</h3>
            <p className="text-xs text-slate-400">Verified buyers rating and experience comments</p>
          </div>

          {reviews.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No reviews yet for this product. Be the first to share details!</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="p-4 bg-white border border-gray-200/60 rounded-2xl space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{rev.user?.name || 'Anonymous'}</h4>
                      <p className="text-[10px] text-slate-400 font-medium">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex text-amber-400">
                      {Array(5)
                        .fill(0)
                        .map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
                            }`}
                          />
                        ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Sticky Mobile Buy Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 p-3 flex items-center justify-between shadow-[0_-4px_12px_rgba(0,0,0,0.05)] md:hidden">
        <div className="flex flex-col">
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">Special Price</span>
          <span className="text-sm font-extrabold text-slate-800">{formatPrice(product.price)}</span>
        </div>
        <button
          onClick={handleAddToCart}
          disabled={addingToCart || product.stock <= 0}
          className="px-5 py-2.5 bg-gradient-to-r from-pink-500 to-indigo-600 text-white rounded-xl text-xs font-bold hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
        >
          {addingToCart ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ShoppingBag className="h-3.5 w-3.5" />
          )}
          Buy Now
        </button>
      </div>

      {/* Success Modal Popup */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-pink-100/70 shadow-2xl text-center space-y-5 animate-scale-up">
            {/* Success Icon */}
            <div className="w-14 h-14 bg-gradient-to-r from-pink-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-pink-500/20">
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
                  src={product.images?.[0] || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800'}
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
                className="w-full py-2.5 bg-gradient-to-r from-pink-500 to-indigo-600 text-white rounded-xl text-xs font-bold hover:opacity-95 shadow-md shadow-pink-500/10 transition-opacity cursor-pointer flex items-center justify-center gap-1"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                View Cart
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
