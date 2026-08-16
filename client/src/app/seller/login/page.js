'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signIn, useSession, signOut } from 'next-auth/react';
import { Store, AlertCircle, Loader2, ShieldCheck, Database, Key, Laptop } from 'lucide-react';
import Link from 'next/link';

export default function SellerLoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (status === 'authenticated' && session) {
      if (session.user.role === 'seller') {
        router.replace('/seller/dashboard');
      } else {
        setErrorMsg('Access Denied. This account is not registered as an Evrly Seller.');
        // Sign out non-seller users automatically to keep session clean
        signOut({ redirect: false });
        setLoading(false);
      }
    }
  }, [session, status, router]);

  const handleGoogleSignIn = () => {
    setErrorMsg('');
    setLoading(true);
    signIn('google', { callbackUrl: '/seller/login' });
  };

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 w-full h-full absolute inset-0">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest animate-pulse">Loading Portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-slate-50 flex flex-col justify-between">
      
      {/* ── Mobile & Tablet View Block (Screen < 1024px) ── */}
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

      {/* ── Desktop View (Screen >= 1024px) ── */}
      <div className="hidden lg:grid grid-cols-12 min-h-screen w-full relative overflow-hidden bg-slate-50">
        
        {/* Background soft glowing pink/indigo blur blobs */}
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-pink-100/50 rounded-full blur-[120px] opacity-40 pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[30%] w-[40vw] h-[40vw] bg-rose-50/50 rounded-full blur-[100px] opacity-30 pointer-events-none" />

        {/* Left Side: Brand and Value Propositions (7 columns - Edge to Edge padding) */}
        <div className="col-span-7 flex flex-col justify-center p-16 xl:p-24 space-y-8 relative z-10">
          
          {/* Logo block */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-100 flex items-center justify-center shadow-md">
              <img src="/logo.png" alt="Evrly Logo" className="w-8 h-8 object-contain" />
            </div>
            <span className="text-2xl font-black tracking-tight text-slate-800">
              Evrly <span className="text-pink-650 font-medium">Partner</span>
            </span>
          </div>

          {/* Heading Description */}
          <div className="space-y-4">
            <h1 className="text-5xl xl:text-6xl font-black tracking-tight leading-none text-slate-850">
              Evrly <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-600 to-rose-600">
                Seller Login
              </span>
            </h1>
            <p className="text-base xl:text-lg font-bold text-slate-500 max-w-xl leading-relaxed">
              Access your store. Manage your business. <br />
              <span className="text-pink-600 font-extrabold">Grow your success</span> with India's leading customized gifting network.
            </p>
          </div>

          {/* Three Proposition Badges in a Row */}
          <div className="grid grid-cols-3 gap-4 pt-4">
            
            {/* Secure Login */}
            <div className="bg-white/80 backdrop-blur-md border border-slate-100 rounded-3xl p-5 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-pink-50 flex items-center justify-center text-pink-600">
                <ShieldCheck className="w-5 h-5 text-pink-650" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">Secure Login</h4>
                <p className="text-[10px] text-slate-400 leading-normal font-semibold">
                  Your account is protected with multi-layer security protocols.
                </p>
              </div>
            </div>

            {/* Supplier Panel */}
            <div className="bg-white/80 backdrop-blur-md border border-slate-100 rounded-3xl p-5 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-pink-50 flex items-center justify-center text-pink-650">
                <Database className="w-5 h-5 text-pink-650" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">Partner Panel</h4>
                <p className="text-[10px] text-slate-400 leading-normal font-semibold">
                  Manage orders, inventory, catalog, & payments in one place.
                </p>
              </div>
            </div>

            {/* Reset Credentials */}
            <div className="bg-white/80 backdrop-blur-md border border-slate-100 rounded-3xl p-5 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-pink-50 flex items-center justify-center text-pink-650">
                <Key className="w-5 h-5 text-pink-650" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">Easy Access</h4>
                <p className="text-[10px] text-slate-400 leading-normal font-semibold">
                  Manage your business profile credentials seamlessly.
                </p>
              </div>
            </div>

          </div>

        </div>

        {/* Right Side: Login Card (5 columns - Centered Content with Pink/Slate background split) */}
        <div className="col-span-5 bg-gradient-to-br from-pink-50/30 to-slate-50 flex flex-col justify-center p-16 xl:p-24 relative z-10 border-l border-slate-100">
          
          <div className="w-full max-w-md bg-white border border-slate-100 p-8 rounded-3xl shadow-xl shadow-pink-100/10 space-y-6 relative overflow-hidden text-left mx-auto">
            {/* Top brand pink gradient accent ribbon */}
            <div className="h-1.5 w-full bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 absolute top-0 left-0" />

            {/* Header info */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xl font-black text-slate-800 tracking-tight">Login to your account</h3>
              <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                Enter your registered partner account details to access the workspace.
              </p>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3.5 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-2">
                <AlertCircle className="w-4.5 h-4.5 text-red-500 flex-shrink-0" />
                <span className="text-xs font-bold text-red-750">{errorMsg}</span>
              </div>
            )}

            {/* Actions Grid */}
            <div className="space-y-5">
              
              {/* Google OAuth Login Button */}
              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full h-12 flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-350 rounded-xl transition-all duration-200 cursor-pointer text-xs font-black uppercase tracking-wider shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="text-[10px] font-bold text-slate-500">Connecting to Google...</span>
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
                    Sign In with Google
                  </>
                )}
              </button>

              {/* Separator line */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-100" />
                <span className="text-[9px] font-black text-slate-350 uppercase tracking-widest">or</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>

              {/* Registration upgrade CTA */}
              <Link
                href="/seller/register"
                className="w-full h-12 flex items-center justify-center gap-2 bg-pink-50/50 hover:bg-pink-50 border border-pink-100 text-pink-650 rounded-xl transition-all duration-200 cursor-pointer text-xs font-black uppercase tracking-wider"
              >
                Create Seller Shop Profile
              </Link>

            </div>

            {/* Footer lock info */}
            <div className="pt-5 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-[9px] font-bold text-slate-400">
              <div className="space-y-0.5">
                <span className="inline-block text-slate-500 font-extrabold">🔒 Secure</span>
                <p className="text-[8px] text-slate-400/80 leading-normal font-semibold">256-bit encryption</p>
              </div>
              <div className="space-y-0.5">
                <span className="inline-block text-slate-500 font-extrabold">🤝 Reliable</span>
                <p className="text-[8px] text-slate-400/80 leading-normal font-semibold">Trusted Partner</p>
              </div>
              <div className="space-y-0.5">
                <span className="inline-block text-slate-500 font-extrabold">📞 Support</span>
                <p className="text-[8px] text-slate-400/80 leading-normal font-semibold">24/7 Helpline</p>
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
