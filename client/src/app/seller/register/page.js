'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, signOut, useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { Mail, AlertCircle, ArrowRight, Loader2, Store, CheckCircle2, Laptop } from 'lucide-react';

function SellerRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();

  // Step state: 'email', 'check_result'
  const [step, setStep] = useState('email'); 
  const [email, setEmail] = useState('');
  const [emailStatus, setEmailStatus] = useState(null); // 'new', 'customer', 'seller'
  const [shopName, setShopName] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const upgraded = searchParams.get('upgraded') === 'true';

  // Redirect if already logged in as seller/admin
  useEffect(() => {
    if (session && status === 'authenticated') {
      if (session.user.role === 'seller') {
        router.push('/seller/dashboard');
      } else if (session.user.role === 'admin') {
        router.push('/admin/dashboard');
      }
    }
  }, [session, status, router]);

  // Handle post-Google login seller registration/upgrade
  useEffect(() => {
    const handlePendingRegistration = async () => {
      if (session && session.user.role === 'customer' && searchParams.get('role') === 'seller') {
        setLoading(true);
        try {
          const pending = sessionStorage.getItem('pending_seller_registration');
          if (pending) {
            const { shopName, shopDescription, email: pendingEmail } = JSON.parse(pending);
            
            // Verify email matches Google session email
            if (pendingEmail.toLowerCase() === session.user.email.toLowerCase()) {
              await api.post('/auth/become-seller', {
                shopName,
                shopDescription,
              });
              sessionStorage.removeItem('pending_seller_registration');
              // Log out so they re-login with refreshed Seller token
              await signOut({ callbackUrl: '/seller/register?upgraded=true' });
              return;
            }
          }
        } catch (err) {
          console.error('Pending seller registration failed:', err);
          setErrorMsg(err.response?.data?.message || 'Failed to complete seller registration.');
        } finally {
          setLoading(false);
        }
      }
    };
    handlePendingRegistration();
  }, [session, searchParams]);

  // Step 1: Check Email
  const handleCheckEmail = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim()) return;

    setLoading(true);
    try {
      const { data } = await api.get(`/auth/check-seller-email?email=${encodeURIComponent(email.trim())}`);
      setEmailStatus(data.status);
      setStep('check_result');
      
      // Pre-fill email status
      if (data.status === 'seller') {
        setSuccessMsg('You are already registered as an Evrly Seller! Please continue to sign in.');
      } else if (data.status === 'customer') {
        setSuccessMsg('This email is registered as a Customer. Enter your shop details to upgrade to a Seller.');
      } else {
        setSuccessMsg('Email is available! Let\'s setup your Evrly Seller profile.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to verify email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Submit Registration / Trigger Google OAuth
  const handleSellerRegisterSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (emailStatus !== 'seller') {
      if (!shopName.trim()) {
        setErrorMsg('Shop Name is required to register.');
        return;
      }
      if (shopName.trim().length < 3) {
        setErrorMsg('Shop Name must be at least 3 characters long.');
        return;
      }

      // Store registration data in sessionStorage
      sessionStorage.setItem('pending_seller_registration', JSON.stringify({
        email: email.trim(),
        shopName: shopName.trim(),
        shopDescription: shopDescription.trim()
      }));
    }

    setLoading(true);
    // Trigger Google Sign in redirecting back to /seller/register with role=seller
    const callbackUrl = emailStatus === 'seller' ? '/seller/dashboard' : '/seller/register?role=seller';
    signIn('google', { callbackUrl });
  };

  if (upgraded) {
    return (
      <div className="w-full min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 bg-white border border-slate-200 rounded-3xl shadow-lg text-center space-y-6 relative overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 absolute top-0 left-0" />
          <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-inner">
            <CheckCircle2 className="h-8 w-8 text-emerald-500 animate-pulse" />
          </div>
          <div className="space-y-2">
            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              Success
            </span>
            <h2 className="text-xl font-black text-slate-800 tracking-tight pt-1">Seller Account Created!</h2>
            <p className="text-xs text-slate-400 font-semibold leading-relaxed max-w-xs mx-auto">
              Your application was processed successfully. Please click below to log in and access your Seller Dashboard.
            </p>
          </div>
          <button
            onClick={() => signIn('google', { callbackUrl: '/seller/dashboard' })}
            className="w-full py-3 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-800 text-white font-black text-xs tracking-wider uppercase rounded-full shadow-md shadow-pink-200/50 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2"
          >
            Login to Seller Dashboard
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-slate-50 flex flex-col justify-between">
      
      {/* Mobile/Tablet view block (visible on screens < 1024px) */}
      <div className="lg:hidden min-h-screen w-full bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center space-y-6">
        <div className="w-20 h-20 bg-slate-800 rounded-3xl flex items-center justify-center text-pink-500 shadow-lg border border-slate-700">
          <Laptop className="h-10 w-10 text-pink-500" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-2xl font-black tracking-tight">Desktop View Only</h2>
          <p className="text-sm text-slate-400 font-semibold leading-relaxed">
            The Evrly Seller Workspace is optimized for desktop and laptop screens only to manage inventory, catalog details, and payouts efficiently.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-full text-xs font-bold text-slate-300">
          💻 Please open this link on a computer or switch to Desktop view
        </div>
      </div>

      {/* Desktop View (visible on screens >= 1024px) */}
      <div className="hidden lg:flex min-h-screen w-full items-center justify-center py-12 px-8 sm:px-12 lg:px-16 relative overflow-hidden bg-slate-50">
        
        {/* Background soft glowing pink/rose blur blobs */}
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-pink-100/50 rounded-full blur-[120px] opacity-40 pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-rose-50/50 rounded-full blur-[120px] opacity-40 pointer-events-none" />

        {/* Card wrapper */}
        <div className="max-w-md w-full bg-white border border-slate-100 p-8 rounded-3xl shadow-xl shadow-pink-100/10 space-y-6 relative overflow-hidden z-10 text-left">
          {/* Top brand pink gradient accent ribbon */}
          <div className="h-1.5 w-full bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 absolute top-0 left-0" />

          {/* Brand Header */}
          <div className="text-center space-y-3 mb-6 mt-2">
            <div className="inline-flex w-16 h-16 rounded-full bg-pink-50 items-center justify-center mx-auto shadow-inner text-pink-650">
              <Store className="h-7 w-7 text-pink-600" />
            </div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              Evrly Seller Portal
            </h2>
            <p className="text-xs text-slate-400 font-semibold leading-normal">
              {step === 'email' 
                ? 'Enter your business email address to register or upgrade to a seller.'
                : 'Complete your profile details to register as a seller.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 bg-red-50 text-red-750 text-xs font-bold rounded-2xl border border-red-100 flex items-center gap-2">
              <AlertCircle className="h-4.5 w-4.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && step === 'check_result' && (
            <div className="mb-5 p-3.5 bg-pink-50 text-pink-850 text-xs font-semibold rounded-2xl border border-pink-100 flex items-center gap-2">
              <CheckCircle2 className="h-4.5 w-4.5 flex-shrink-0 text-pink-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {step === 'email' ? (
            /* Step 1 Form: Email check */
            <form onSubmit={handleCheckEmail} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 pl-0.5">Business Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-2.5 text-sm focus:outline-none transition-all font-semibold rounded-2xl border border-slate-200 focus:border-pink-500 focus:ring-1 focus:ring-pink-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-800 text-white font-black text-xs tracking-wider uppercase rounded-full shadow-md shadow-pink-200/50 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    Checking Email...
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* Step 2 Form: Registration / Login details */
            <form onSubmit={handleSellerRegisterSubmit} className="space-y-4">
              <div className="space-y-1.5 opacity-75">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 pl-0.5">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={email}
                  className="w-full px-4 py-2.5 text-sm bg-slate-50 rounded-2xl border border-slate-200 font-semibold"
                />
              </div>

              {emailStatus !== 'seller' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 pl-0.5">Shop Name</label>
                    <input
                      type="text"
                      required
                      placeholder="E.g., Crafty Surprises Store"
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm focus:outline-none transition-all font-semibold rounded-2xl border border-slate-200 focus:border-pink-550 focus:ring-1 focus:ring-pink-550"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 pl-0.5">Shop Description</label>
                    <textarea
                      placeholder="Describe the personalized products you sell..."
                      value={shopDescription}
                      onChange={(e) => setShopDescription(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm focus:outline-none transition-all font-semibold rounded-2xl border border-slate-200 focus:border-pink-550 focus:ring-1 focus:ring-pink-550 min-h-[90px]"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('email')}
                  className="flex-1 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 text-xs font-black tracking-wider uppercase rounded-full transition-all duration-200 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-800 text-white text-xs font-black tracking-wider uppercase rounded-full shadow-md shadow-pink-200/50 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                  ) : emailStatus === 'seller' ? (
                    'Sign In'
                  ) : (
                    'Register'
                  )}
                </button>
              </div>
            </form>
          )}

          <div className="text-center mt-6 pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[10px] text-slate-400 font-semibold">Already have an Evrly Seller Account?</p>
            <Link href="/seller/login" className="inline-block text-xs font-black text-pink-650 hover:underline tracking-wide uppercase">
              Seller Login
            </Link>
          </div>

        </div>

      </div>

    </div>
  );
}

export default function SellerRegisterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      </div>
    }>
      <SellerRegisterContent />
    </Suspense>
  );
}
