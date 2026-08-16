'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, signOut, useSession } from 'next-auth/react';
import api from '../../utils/api';
import { Mail, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const [shopName, setShopName] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const callbackUrl = searchParams.get('callbackUrl') || '/';
  const isCustomerLoggedIn = session && session.user?.role === 'customer';

  // Redirect all requests to /seller portal
  useEffect(() => {
    router.replace('/seller');
  }, [router]);

  const handleGoogleSignIn = () => {
    setLoading(true);
    signIn('google', { callbackUrl: '/register?role=seller' });
  };

  const handleSubmitUpgrade = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!shopName.trim()) {
      setErrorMsg('Shop name is required for registration.');
      return;
    }
    if (shopName.trim().length < 3) {
      setErrorMsg('Shop name must be at least 3 characters long.');
      return;
    }

    setLoading(true);

    try {
      // Submit Become Seller upgrade request
      await api.post('/auth/become-seller', {
        shopName: shopName.trim(),
        shopDescription: shopDescription.trim(),
      });

      // Log out the user so they can log back in with their new seller role
      await signOut({ callbackUrl: '/login?upgraded=true' });
    } catch (err) {
      const msg = err.response?.data?.message || 'Upgrade to seller failed. Please check inputs.';
      setErrorMsg(msg);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white border border-slate-200 rounded-2xl shadow-sm text-left">
      {/* Brand Header */}
      <div className="text-center space-y-3 mb-6">
        <div className="inline-flex w-14 h-14 rounded-2xl overflow-hidden bg-white shadow-xs border border-slate-100 items-center justify-center mx-auto">
          <img src="/logo.png" alt="Evrly Logo" className="w-full h-full object-cover" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 tracking-tight font-sans">
          {isCustomerLoggedIn ? 'Apply as a Seller' : 'Become a Seller'}
        </h2>
        <p className="text-xs text-slate-500 font-semibold">
          {isCustomerLoggedIn 
            ? 'Enter your shop details to upgrade your account.' 
            : 'To start selling customized gifts, sign in with Google first.'}
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 bg-red-50 text-red-750 text-xs font-bold rounded-xl border border-red-100 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isCustomerLoggedIn ? (
        /* Upgrade Form for Logged-In Customers */
        <form onSubmit={handleSubmitUpgrade} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-650 pl-0.5">Shop Name</label>
            <input
              type="text"
              required
              placeholder="E.g., Crafty Creations"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full px-4 py-2.5 text-sm focus:outline-none transition-all font-semibold"
              style={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-650 pl-0.5">Shop Description</label>
            <textarea
              placeholder="Tell us about the customized gifts you create..."
              value={shopDescription}
              onChange={(e) => setShopDescription(e.target.value)}
              className="w-full px-4 py-2.5 text-sm focus:outline-none transition-all font-semibold min-h-[80px]"
              style={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary-system h-11 flex items-center justify-center gap-2 border-none outline-none cursor-pointer"
            style={{ border: 'none', outline: 'none' }}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-white" />
                Submitting Application...
              </>
            ) : (
              <>
                Submit Seller Application
                <ArrowRight className="h-4.5 w-4.5 text-white" />
              </>
            )}
          </button>
        </form>
      ) : (
        /* Google Registration Prompt for Guests */
        <div className="space-y-4">
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full h-11 flex items-center justify-center gap-3 bg-white text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer text-sm font-bold shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="text-xs font-semibold text-slate-500">Connecting to Google...</span>
            ) : (
              <>
                <svg className="h-5 w-5" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                  <g transform="matrix(1, 0, 0, 1, 0, 0)">
                    <path d="M21.35,11.1H12v2.7h5.38c-0.24,1.28 -0.96,2.37 -2.04,3.1v2.58h3.3c1.93,-1.78 3.04,-4.4 3.04,-7.4C21.68,11.83 21.57,11.43 21.35,11.1z" fill="#4285F4" />
                    <path d="M12,20.82c2.45,0 4.5,-0.8 6,-2.2l-3.3,-2.58c-0.9,0.6 -2.07,0.98 -3.3,0.98 -2.37,0 -4.38,-1.6 -5.1,-3.75H2.9v2.66C4.4,18.84 8.0,20.82 12,20.82z" fill="#34A853" />
                    <path d="M6.9,13.27C6.72,12.74 6.62,12.18 6.62,11.6c0,-0.58 0.1,-1.14 0.28,-1.67V7.27H2.9C2.28,8.57 1.94,10.04 1.94,11.6c0,1.56 0.34,3.03 0.96,4.33l4.0,-3.66Z" fill="#FBBC05" />
                    <path d="M12,5.58c1.33,0 2.53,0.46 3.47,1.36l2.6,-2.6C16.5,2.9 14.45,2.08 12,2.08c-4.0,0 -7.6,1.98 -9.1,4.9l4.0,3.66c0.72,-2.15 2.73,-3.75 5.1,-3.75z" fill="#EA4335" />
                  </g>
                </svg>
                Continue with Google
              </>
            )}
          </button>

          <div className="text-center text-xs text-slate-500 font-semibold pt-2 border-t border-slate-100">
            Already have an account?{' '}
            <Link href="/login" className="text-pink-650 font-bold hover:underline">
              Sign In here
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="max-w-md mx-auto my-12 text-center text-sm text-slate-500 font-semibold">
        Loading...
      </div>
    }>
      <RegisterContent />
    </Suspense>
  );
}
