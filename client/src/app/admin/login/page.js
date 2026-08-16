'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signIn, useSession, signOut } from 'next-auth/react';
import { AlertCircle, Eye, EyeOff, ShieldAlert } from 'lucide-react';

export default function AdminLoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Handle redirect upon successful authentication & session check
  useEffect(() => {
    if (status === 'authenticated' && session) {
      if (session.user.role === 'admin') {
        router.replace('/admin/dashboard');
      } else {
        setErrorMsg('Access Denied. This account is not an Administrator.');
        signOut({ redirect: false });
        setLoading(false);
      }
    }
  }, [session, status, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(false);

    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setLoading(true);

    try {
      const res = await signIn('credentials', {
        redirect: false,
        email,
        password,
        callbackUrl: '/admin/dashboard',
      });

      if (res?.error) {
        setErrorMsg(res.error || 'Authentication failed. Please check credentials.');
        setLoading(false);
      }
    } catch (err) {
      setErrorMsg('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 flex flex-col relative overflow-hidden font-sans text-left pb-16">
      
      {/* ════════════════════════════════════
          TOP GRADIENT HERO BANNER (Evrly Theme)
      ════════════════════════════════════ */}
      <div className="w-full h-[42vh] bg-gradient-to-r from-pink-650 to-rose-500 flex flex-col items-center justify-center text-center text-white pb-16 relative overflow-hidden rounded-b-[40px] md:rounded-b-[80px]">
        {/* Glow Blur Blobs */}
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-white/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[35vw] h-[35vw] bg-white/10 rounded-full blur-[90px] pointer-events-none" />
        
        {/* Logo / Header */}
        <div className="flex items-center gap-2 mb-4 relative z-10">
          <img src="/logo.png" alt="Evrly Logo" className="w-9 h-9 object-contain brightness-0 invert" />
          <span className="text-lg font-black tracking-tight uppercase">
            Evrly <span className="font-light">Admin</span>
          </span>
        </div>

        {/* Welcome Title */}
        <h2 className="text-2xl md:text-3xl font-black tracking-wide mb-1 relative z-10">
          Hello 👋 Welcome!
        </h2>
      </div>

      {/* ════════════════════════════════════
          LOGIN CARD CONTENT WRAPPER
      ════════════════════════════════════ */}
      <div className="flex justify-center -mt-20 px-4 relative z-10">
        <div className="relative w-full max-w-[440px]">
          
          {/* Main login card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-10 shadow-[0_15px_30px_-5px_rgba(0,0,0,0.06)] relative z-10 space-y-6">
            
            {/* Header info */}
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                LogIn
              </h1>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                Please login to admin dashboard
              </p>
            </div>

            {/* Error messaging */}
            {errorMsg && (
              <div className="p-3.5 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span className="text-xs font-semibold text-red-700 leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {/* Submission form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Email / Username field */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Email/Username*
                </label>
                <input
                  type="email"
                  name="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gmail.com"
                  required
                  className="w-full h-11 px-4 border border-slate-250 rounded-xl text-xs font-semibold placeholder:text-slate-355 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-all duration-150 text-slate-800"
                />
              </div>

              {/* Password field */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Password*
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full h-11 pl-4 pr-11 border border-slate-250 rounded-xl text-xs font-semibold placeholder:text-slate-355 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition-all duration-150 text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Login submit trigger */}
              <div className="pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </div>

            </form>

          </div>

          {/* ════════════════════════════════════
              3D MASCOT VECTOR GRAPHIC (Right side)
          ════════════════════════════════════ */}
          <div className="hidden lg:block absolute left-[103%] bottom-[-24px] pointer-events-none select-none">
            <svg className="w-[180px] h-[340px]" viewBox="0 0 180 340" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Hair */}
              <path d="M75 35 C70 30, 85 20, 100 22 C112 24, 118 35, 118 45 C118 55, 110 58, 100 58 C90 58, 80 50, 75 35 Z" fill="#2E2E3A" />
              {/* Face/Skin */}
              <rect x="82" y="42" width="28" height="28" rx="14" fill="#FFDBB5" />
              {/* Neck */}
              <rect x="91" y="66" width="10" height="12" fill="#E8B991" />
              {/* Eyes */}
              <circle cx="90" cy="52" r="2" fill="#2E2E3A" />
              <circle cx="102" cy="52" r="2" fill="#2E2E3A" />
              {/* Smile */}
              <path d="M92 60 Q96 64 100 60" stroke="#2E2E3A" strokeWidth="2" strokeLinecap="round" fill="none" />
              {/* Ears */}
              <circle cx="80" cy="54" r="4" fill="#FFDBB5" />
              <circle cx="112" cy="54" r="4" fill="#FFDBB5" />
              
              {/* Torso (Pink Evrly Shirt) */}
              <path d="M68 78 H124 C129 78, 132 82, 130 87 L120 170 H72 L62 87 C60 82, 63 78, 68 78 Z" fill="#db2777" />
              
              {/* Right Arm (Thumbs up gesture) */}
              <path d="M124 82 L145 105 C148 108, 148 114, 144 118 L138 124" stroke="#db2777" strokeWidth="14" strokeLinecap="round" fill="none" />
              <circle cx="145" cy="115" r="10" fill="#FFDBB5" />
              <path d="M142 108 Q140 98 146 98 C150 98, 150 106, 145 108" stroke="#FFDBB5" strokeWidth="6" strokeLinecap="round" fill="none" />
              
              {/* Left Arm (Resting) */}
              <path d="M68 82 L50 120 C48 125, 52 130, 58 130 H64" stroke="#db2777" strokeWidth="12" strokeLinecap="round" fill="none" />
              <circle cx="68" cy="130" r="8" fill="#FFDBB5" />
              
              {/* Pants (Dark Slate) */}
              <path d="M72 170 H120 V250 C120 255, 115 260, 110 260 H102 V310 H90 V260 H82 H74 C69 260, 64 255, 64 250 V170 Z" fill="#334155" />
              
              {/* Shoes */}
              <rect x="62" y="308" width="22" height="12" rx="6" fill="#1E293B" />
              <rect x="98" y="308" width="22" height="12" rx="6" fill="#1E293B" />
            </svg>
          </div>

        </div>
      </div>

    </div>
  );
}
