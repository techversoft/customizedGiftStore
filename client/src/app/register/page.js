'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, signOut, useSession } from 'next-auth/react';
import api from '../../utils/api';
import { Gift, Lock, Mail, User, Store, AlertCircle, ArrowRight } from 'lucide-react';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const [role, setRole] = useState('customer'); // customer | seller
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Seller shop details
  const [shopName, setShopName] = useState('');
  const [shopDescription, setShopDescription] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const callbackUrl = searchParams.get('callbackUrl') || '/';
  const isCustomerLoggedIn = session && session.user?.role === 'customer';

  // Redirect or update role if logged in
  useEffect(() => {
    if (session) {
      if (session.user.role === 'seller') {
        router.push('/seller/dashboard');
      } else if (session.user.role === 'customer' && searchParams.get('role') === 'seller') {
        setRole('seller');
      } else {
        router.push(callbackUrl);
      }
    }
  }, [session, callbackUrl, searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Validations
    if (!isCustomerLoggedIn) {
      if (!name.trim()) {
        setErrorMsg('Full Name is required.');
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }

      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
    }

    if (role === 'seller') {
      if (!shopName.trim()) {
        setErrorMsg('Shop name is required for registration.');
        return;
      }
      if (shopName.trim().length < 3) {
        setErrorMsg('Shop name must be at least 3 characters long.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isCustomerLoggedIn) {
        // 1. Submit Become Seller upgrade request
        await api.post('/auth/become-seller', {
          shopName,
          shopDescription,
        });

        // 2. Log out the user so they can log back in with their new seller role
        await signOut({ callbackUrl: '/login?upgraded=true' });
      } else {
        // 1. Submit Registration API
        const registerPayload = {
          name,
          email,
          password,
          role,
          ...(role === 'seller' ? { shopName, shopDescription } : {}),
        };

        const { data } = await api.post('/auth/register', registerPayload);

        // 2. Automate nextauth credentials signin
        const signInRes = await signIn('credentials', {
          redirect: false,
          email,
          password,
          callbackUrl,
        });

        if (signInRes.error) {
          setErrorMsg(signInRes.error);
        } else {
          router.push(callbackUrl);
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Action failed. Please verify your inputs.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 card-custom-system space-y-6 text-left">
      
      {/* Brand Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex w-12 h-12 rounded-2xl overflow-hidden bg-white shadow-sm border border-slate-200 flex items-center justify-center mx-auto">
          <img src="/logo.png" alt="Evrly - Your Customized GiftStore Logo" className="w-full h-full object-cover" />
        </div>
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-800">
          Create Account
        </h2>
        <p className="text-xs text-slate-400">
          Join our customized gifting community
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 text-red-700 text-xs font-bold rounded-xl border border-red-100 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* Standard Signup Fields (Hidden if upgrading) */}
        {!isCustomerLoggedIn && (
          <>
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600">Full Name</label>
              <input
                type="text"
                required
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 text-sm focus:outline-none"
              />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm focus:outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm focus:outline-none"
                />
              </div>
            </div>
          </>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full btn-primary-system h-11"
        >
          {loading ? 'Creating Account...' : 'Create Account'}
          <ArrowRight className="h-4 w-4 text-white" />
        </button>

      </form>

      {/* Footer */}
      {!isCustomerLoggedIn && (
        <div className="text-center text-xs text-slate-500 font-semibold pt-1">
          Already have an account?{' '}
          <Link href="/login" className="text-pink-600 font-bold hover:underline">
            Log In here
          </Link>
        </div>
      )}

    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="max-w-md mx-auto my-12 text-center text-sm text-gray-400">
        Loading Signup Forms...
      </div>
    }>
      <RegisterContent />
    </Suspense>
  );
}
