'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Gift, Heart, ShieldCheck, Truck, Sparkles, Star, ArrowRight, Award, Compass, RefreshCw, PartyPopper, SlidersHorizontal, PenTool, Palette, PackageCheck } from 'lucide-react';
import api from '../utils/api';
import ProductCard from '../components/product/ProductCard';
import { ProductGridSkeleton } from '../components/common/Skeleton';

export default function Home() {
  const [categories, setCategories] = useState([
    { _id: '1', name: 'Birthday Gifts', slug: 'birthday-gifts', image: 'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&q=80&w=300' },
    { _id: '2', name: 'Anniversary Gifts', slug: 'anniversary-gifts', image: 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&q=80&w=300' },
    { _id: '3', name: 'Corporate Gifts', slug: 'corporate-gifts', image: 'https://images.unsplash.com/photo-1527018601619-a508a2be00cd?auto=format&fit=crop&q=80&w=300' },
    { _id: '4', name: 'Personalized Mugs', slug: 'personalized-mugs', image: 'https://images.unsplash.com/photo-1572195577046-2f25894c06fc?auto=format&fit=crop&q=80&w=300' },
    { _id: '5', name: 'Custom Frames', slug: 'custom-frames', image: 'https://images.unsplash.com/photo-1543157148-f68f2ead53be?auto=format&fit=crop&q=80&w=300' },
    { _id: '6', name: 'Surprise Boxes', slug: 'surprise-boxes', image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=300' },
    { _id: '7', name: 'Custom Keychains', slug: 'custom-keychains', image: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&q=80&w=300' },
    { _id: '8', name: 'Photo Cushions', slug: 'photo-cushions', image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&q=80&w=300' },
    { _id: '9', name: 'Wooden Plaques', slug: 'wooden-plaques', image: 'https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&q=80&w=300' },
    { _id: '10', name: 'Chocolate Hampers', slug: 'chocolate-hampers', image: 'https://images.unsplash.com/photo-1549007994-cb92ca817bc7?auto=format&fit=crop&q=80&w=300' },
    { _id: '11', name: 'Magic LED Lamps', slug: 'magic-led-lamps', image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&q=80&w=300' },
    { _id: '12', name: 'Handmade Cards', slug: 'handmade-cards', image: 'https://images.unsplash.com/photo-1516962215378-7fa2e137ae93?auto=format&fit=crop&q=80&w=300' }
  ]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeGridFilter, setActiveGridFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(12);
  const allGiftsRef = useRef(null);

  // Incremental scroll-based lazy rendering for homepage product list
  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 800
      ) {
        setVisibleCount((prev) => Math.min(prev + 12, products.length));
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [products]);

  const handleFilterClick = (filter) => {
    setActiveGridFilter(filter);
    setTimeout(() => {
      if (allGiftsRef.current) {
        allGiftsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const getFeaturedProducts = () => {
    const filtered = products.filter(p => p.rating >= 4);
    if (filtered.length >= 6) return filtered.slice(0, 6);
    const ids = new Set(filtered.map(p => p._id));
    const extra = products.filter(p => !ids.has(p._id));
    return [...filtered, ...extra].slice(0, 6);
  };

  const getTrendingProducts = () => {
    const filtered = products.filter(p => p.customizationFields && p.customizationFields.length > 0);
    if (filtered.length >= 6) return filtered.slice(0, 6);
    const ids = new Set(filtered.map(p => p._id));
    const extra = products.filter(p => !ids.has(p._id));
    return [...filtered, ...extra].slice(0, 6);
  };

  const getBestSellerProducts = () => {
    const filtered = products.filter(p => p.rating >= 4.5);
    if (filtered.length >= 6) return filtered.slice(0, 6);
    const ids = new Set(filtered.map(p => p._id));
    const extra = products.filter(p => !ids.has(p._id));
    return [...filtered, ...extra].slice(0, 6);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [catRes, prodRes] = await Promise.all([
          api.getCached('/categories'),
          api.getCached('/products?limit=40'),
        ]);

        setCategories(catRes.data || []);
        setProducts(prodRes.data.products || []);
      } catch (error) {
        console.error('Error fetching home page data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Evrly - Your Customized GiftStore',
    url: 'https://www.evrly.com',
    logo: 'https://www.evrly.com/logo.png',
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Evrly - Your Customized GiftStore',
    url: 'https://www.evrly.com',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://www.evrly.com/products?keyword={search_term_string}',
      'query-input': 'required name=search_term_string'
    }
  };

  return (
    <div className="pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />

      <section className="bg-white border-b border-gray-100 py-4 shadow-sm w-full relative z-10 select-none">
        <div className="w-full px-0">
          <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide py-1 w-full px-4 sm:px-6 lg:px-8">
            {categories && categories.length > 0 ? (
              categories.map((cat) => (
                <Link
                  key={cat._id || cat.slug}
                  href={`/products?category=${cat.slug}`}
                  className="flex flex-col items-center gap-2 flex-shrink-0 group text-center cursor-pointer min-w-[80px]"
                >
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-transparent group-hover:border-pink-500 group-hover:scale-105 transition-all duration-300 shadow-sm bg-gray-50">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-700 group-hover:text-pink-600 transition-colors leading-tight">
                    {cat.name}
                  </span>
                </Link>
              ))
            ) : (
              Array(6).fill(0).map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2 flex-shrink-0 animate-pulse">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gray-200 rounded-full" />
                  <div className="w-16 h-3 bg-gray-200 rounded" />
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 2. Premium Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white py-6 sm:py-8 lg:py-10 shadow-2xl border-b border-white/5 w-full">
        {/* Glow Spheres */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(236,72,153,0.15),transparent_45%)]" />
        <div className="absolute -bottom-24 -left-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/3 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl" />

        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            
            {/* Left Column: Text Content & Actions */}
            <div className="lg:col-span-7 space-y-3 text-left">
              <div className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-white/5 backdrop-blur-md rounded-full text-xs font-bold text-pink-400 border border-white/10 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-pink-400" />
                100% Personalization Available
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                Gift Memories With{' '}
                <span className="bg-gradient-to-r from-pink-500 via-pink-400 to-rose-300 bg-clip-text text-transparent">
                  Customized Details
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed font-medium">
                Create unforgettable surprises using name engravings, custom messages, and personal instructions. Every gift is crafted by verified local artisans and gifting experts — from personalized mugs &amp; photo frames to luxury surprise boxes &amp; wooden plaques. Fast, reliable delivery across India with 100% customization guaranteed.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/products"
                  className="px-6 py-3 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-xs font-bold text-white rounded-full hover:shadow-lg hover:shadow-pink-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                >
                  Browse Gifting Catalog
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Right Column: Premium Showcase Fanned Cards - Hidden when stacked in column on mobile/tablets */}
            <div className="hidden lg:flex lg:col-span-5 relative justify-center items-center lg:min-h-[280px]">
              <div className="relative w-full max-w-[160px] sm:max-w-[210px] h-[160px] sm:h-[220px]">
                
                {/* Card 1: Bottom/Left Card (Mug) */}
                <div className="absolute top-0 left-0 w-full h-full rounded-2xl bg-white/5 border border-white/10 p-2.5 shadow-xl backdrop-blur-sm transition-transform duration-500 ease-out origin-bottom hover:scale-[1.05] hover:z-30 hover:-translate-y-4 cursor-pointer rotate-[-12deg] -translate-x-6 sm:-translate-x-10 translate-y-4">
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent z-10 rounded-2xl" />
                  <div className="w-full h-full rounded-xl overflow-hidden bg-slate-800">
                    <img
                      src="/images/products/couple_ceramic_mugs.png"
                      alt="Custom Ceramic Mug"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 z-20 text-left">
                    <span className="inline-block px-2 py-0.5 bg-pink-500/80 backdrop-blur-xs rounded-full text-[8px] font-black tracking-wide uppercase text-white mb-1.5">
                      ♥ Custom Mug
                    </span>
                    <h3 className="text-xs font-black text-white leading-tight">Personalized Mug</h3>
                  </div>
                </div>

                {/* Card 2: Middle Card (Photo Art Frame) */}
                <div className="absolute top-0 left-0 w-full h-full rounded-2xl bg-white/5 border border-white/10 p-2.5 shadow-2xl backdrop-blur-sm transition-transform duration-500 ease-out origin-bottom hover:scale-[1.05] hover:z-30 hover:-translate-y-4 cursor-pointer rotate-[-3deg] z-10 scale-[1.02] -translate-y-1">
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent z-10 rounded-2xl" />
                  <div className="w-full h-full rounded-xl overflow-hidden bg-slate-800">
                    <img
                      src="/images/products/beechwood_photo_frame.png"
                      alt="Custom Photo Frame"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 z-20 text-left">
                    <span className="inline-block px-2 py-0.5 bg-amber-500/80 backdrop-blur-xs rounded-full text-[8px] font-black tracking-wide uppercase text-white mb-1.5">
                      ★ Handcrafted Art
                    </span>
                    <h3 className="text-xs font-black text-white leading-tight">Custom Photo Frames</h3>
                  </div>
                </div>

                {/* Card 3: Top/Right Card (Surprise Gift Box) */}
                <div className="absolute top-0 left-0 w-full h-full rounded-2xl bg-white/5 border border-white/10 p-2.5 shadow-2xl backdrop-blur-sm transition-transform duration-500 ease-out origin-bottom hover:scale-[1.05] hover:z-30 hover:-translate-y-4 cursor-pointer rotate-[8deg] translate-x-6 sm:translate-x-10 translate-y-3 z-20 scale-[1.04]">
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent z-10 rounded-2xl" />
                  <div className="w-full h-full rounded-xl overflow-hidden bg-slate-800">
                    <img
                      src="/images/products/corporate_gift_set.png"
                      alt="Custom Surprise Box"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 z-20 text-left">
                    <span className="inline-block px-2 py-0.5 bg-rose-500/80 backdrop-blur-xs rounded-full text-[8px] font-black tracking-wide uppercase text-white mb-1.5">
                      ✿ Surprise Box
                    </span>
                    <h3 className="text-xs font-black text-white leading-tight">Deluxe Gift Box</h3>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Spacing reduced from Hero to Trust Strip */}
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 mt-12 space-y-12 sm:space-y-16">

        {/* 3. Value Propositions Trust Strip - Redesigned to be highly detailed and informative */}
        <section className="hidden sm:grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: '100% Secure Checkout (Razorpay)',
              desc: 'Transact with complete peace of mind. We use industry-leading Razorpay infrastructure supporting 128-bit SSL encryption, major credit/debit cards, UPI (GPay, PhonePe), and net banking. Zero payment details are stored on our servers.'
            },
            {
              icon: Truck,
              title: 'Free & Express Shipping (Pan-India)',
              desc: 'Get free shipping on all orders above ₹500. We partner with top-tier national logistics (Delhivery, BlueDart) to deliver your personalized surprises safely. Enjoy real-time tracking from dispatch to delivery.'
            },
            {
              icon: RefreshCw,
              title: 'Quality Verification Guarantee',
              desc: 'We directly audit and verify our local sellers to enforce premium print resolution, precise laser engraving depth, and top-tier materials. If your gift doesn\'t match your design, we offer a hassle-free replacement.'
            },
          ].map((feat, index) => {
            const Icon = feat.icon;
            return (
              <div
                key={index}
                className="p-6 bg-white border border-slate-100 rounded-2xl space-y-4 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.02)] hover:shadow-[0_12px_30px_-5px_rgba(0,0,0,0.06)] hover:border-slate-200/80 transition-all duration-300 flex flex-col justify-between text-left"
              >
                <div className="space-y-3.5">
                  <div className="p-2.5 bg-pink-50/70 text-pink-600 rounded-xl flex-shrink-0 w-fit border border-pink-100/40">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5 text-left">
                    <h3 className="text-sm font-bold text-slate-800 tracking-tight leading-snug">{feat.title}</h3>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* 4. Explore Gifting Catalogs */}
        <section className="space-y-6">
          <div className="border-b border-gray-50 pb-3">
            <h2 className="text-xl sm:text-2xl font-black text-gray-800">Explore Gifting Catalogs</h2>
            <p className="text-xs text-gray-400">Pick from our specially curated surprise categories</p>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 sm:gap-4">
            {loading
              ? Array(6)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="animate-pulse bg-gray-200 aspect-[4/3] rounded-2xl" />
                ))
              : categories.map((cat) => (
                <Link
                  key={cat._id}
                  href={`/products?category=${cat.slug}`}
                  className="group relative overflow-hidden rounded-2xl bg-slate-900 aspect-square shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer"
                >
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:scale-105 group-hover:opacity-55 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex flex-col justify-end p-3">
                    <h3 className="text-xs font-black text-white leading-tight">
                      {cat.name}
                    </h3>
                  </div>
                </Link>
              ))}
          </div>
        </section>

        {/* 5. Featured Picks Showcase */}
        <section className="space-y-6">
          <div className="flex items-end justify-between border-b border-gray-50 pb-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-pink-600 font-bold text-xs uppercase tracking-wider">
                <Award className="h-4 w-4" />
                Featured Picks
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-800">Featured Gift Items</h2>
              <p className="text-xs text-gray-400">Exclusive customized combinations recommended for you</p>
            </div>
            <Link
              href="/products?rule=featured"
              className="text-xs font-bold text-pink-600 hover:text-pink-700 transition-colors flex items-center gap-1 cursor-pointer"
            >
              See All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : (
            <div className="flex overflow-x-auto gap-4 pb-4 pt-1 scrollbar-hide flex-nowrap snap-x snap-mandatory scroll-smooth w-full">
              {getFeaturedProducts().map((prod) => (
                <div key={prod._id} className="w-[170px] sm:w-[210px] md:w-[230px] lg:w-[250px] xl:w-[260px] shrink-0 snap-start">
                  <ProductCard product={prod} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 6. Trending Showcase */}
        <section className="space-y-6">
          <div className="flex items-end justify-between border-b border-gray-50 pb-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-indigo-600 font-bold text-xs uppercase tracking-wider">
                <Compass className="h-4 w-4" />
                Trending Now
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-800">Trending Customized Gifts</h2>
              <p className="text-xs text-gray-400">Handpicked popular items listed by top local sellers</p>
            </div>
            <Link
              href="/products?rule=trending"
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors flex items-center gap-1 cursor-pointer"
            >
              Explore Trends
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : (
            <div className="flex overflow-x-auto gap-4 pb-4 pt-1 scrollbar-hide flex-nowrap snap-x snap-mandatory scroll-smooth w-full">
              {getTrendingProducts().map((prod) => (
                <div key={prod._id} className="w-[170px] sm:w-[210px] md:w-[230px] lg:w-[250px] xl:w-[260px] shrink-0 snap-start">
                  <ProductCard product={prod} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 7. Best Sellers Showcase */}
        <section className="space-y-6">
          <div className="flex items-end justify-between border-b border-gray-50 pb-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-amber-600 font-bold text-xs uppercase tracking-wider">
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                Best Sellers
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-800">Best Sellers</h2>
              <p className="text-xs text-gray-400">Top rated laser engravings and surprise explosion cards</p>
            </div>
            <Link
              href="/products?rule=best-seller"
              className="text-xs font-bold text-amber-600 hover:text-amber-700 transition-colors flex items-center gap-1 cursor-pointer"
            >
              View Best Sellers
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : (
            <div className="flex overflow-x-auto gap-4 pb-4 pt-1 scrollbar-hide flex-nowrap snap-x snap-mandatory scroll-smooth w-full">
              {getBestSellerProducts().map((prod) => (
                <div key={prod._id} className="w-[170px] sm:w-[210px] md:w-[230px] lg:w-[250px] xl:w-[260px] shrink-0 snap-start">
                  <ProductCard product={prod} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 8. How Personalization Works Guide - Stretched Full Width & Dark-Themed Slate-900 Aesthetic */}
      <section className="hidden sm:block w-full bg-slate-900 py-16 text-white border-y border-slate-800 select-none">
        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-pink-600 rounded-full text-[10px] font-extrabold uppercase tracking-widest shadow-sm">
              Simple Workflow
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">How Personalization Works</h2>
            <p className="text-xs text-slate-300 font-semibold">Four quick steps to craft a beautiful custom surprise for your loved ones</p>
          </div>

          <div className="w-full max-w-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
            {[
              {
                step: '01',
                title: 'Select a Base Gift',
                desc: 'Browse our catalog and pick from laser-engraved mugs, keychains, shadow lamps, or explosion boxes.',
                icon: Gift,
                iconColor: 'text-pink-400 bg-pink-950/40 border border-pink-900/20'
              },
              {
                step: '02',
                title: 'Add Custom Text',
                desc: 'Enter custom name engravings, heart touching quotes, or upload personalized layout messages.',
                icon: Heart,
                iconColor: 'text-amber-400 bg-amber-950/40 border border-amber-900/20'
              },
              {
                step: '03',
                title: 'Handcrafted by Sellers',
                desc: 'Specialized local vendors craft and check your customization detail for premium print quality.',
                icon: RefreshCw,
                iconColor: 'text-emerald-400 bg-emerald-950/40 border border-emerald-900/20'
              },
              {
                step: '04',
                title: 'Premium Secure Delivery',
                desc: 'Enjoy safe bubblewrap packing and quick doorstep courier delivery across India with full tracking.',
                icon: Truck,
                iconColor: 'text-blue-400 bg-blue-950/40 border border-blue-900/20'
              }
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="p-6 bg-slate-800/40 border border-slate-700/30 rounded-3xl space-y-4 hover:border-slate-650/40 transition-all duration-300 relative text-left flex flex-col justify-between"
                >
                  <div className="flex justify-between items-center">
                    <div className={`p-2.5 rounded-xl flex items-center justify-center ${item.iconColor}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-2xl font-black text-slate-755">{item.step}</span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-[13px] font-black text-white">{item.title}</h4>
                    <p className="text-[11px] text-slate-300 font-semibold leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. All Custom Gifts Infinite Product Grid */}
      <div ref={allGiftsRef} className="w-full max-w-none px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16 scroll-mt-24">
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-50 pb-4 gap-4">
            <div className="space-y-1 text-left">
              <div className="flex items-center gap-1.5 text-pink-650 font-bold text-xs uppercase tracking-wider">
                <Gift className="h-4 w-4" />
                All Custom Gifts
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-800">All Custom Gifts</h2>
              <p className="text-xs text-gray-400 font-semibold">Browse our entire collection of unique customized items</p>
            </div>

            {/* Premium Direct Filter Page Navigation Button */}
            <Link
              href="/products"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#f43397] hover:bg-[#e02482] text-white rounded-xl text-xs font-bold transition-all shadow-md hover:shadow-lg hover:scale-[1.02] cursor-pointer w-full sm:w-auto"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Advanced Filters
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={12} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 pt-1">
              {products.slice(0, visibleCount).map((prod) => (
                <ProductCard key={prod._id} product={prod} />
              ))}
            </div>
          )}
        </section>
      </div>

    </div>
  );
}