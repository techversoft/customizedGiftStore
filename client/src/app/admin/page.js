'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signIn, useSession, signOut } from 'next-auth/react';
import { Lock, Mail, AlertCircle, Loader2, ShieldAlert } from 'lucide-react';

export default function AdminLoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Automatically redirect if already logged in as admin
  useEffect(() => {
    if (status === 'authenticated' && session) {
      if (session.user.role === 'admin') {
        router.push('/admin/dashboard');
      } else {
        setErrorMsg('Access Denied. Active session is not an Administrator.');
      }
    }
  }, [session, status]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await signIn('credentials', {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        setErrorMsg('Invalid admin credentials.');
        setLoading(false);
      } else {
        // Trigger a hard reload or fetch session directly
        router.refresh();
      }
    } catch (err) {
      setErrorMsg('Login failed. Please try again.');
      setLoading(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      </div>
    );
  }

  // If logged in as customer, allow signing out to log in as admin
  const isWrongRole = session && session.user.role !== 'admin';

  return (
    <div className="min-h-[85vh] flex items-center justify-center bg-slate-950 px-4 py-12 relative overflow-hidden -mt-16">
      {/* Background radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.06),transparent_65%)]" />

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/20 items-center justify-center text-pink-500 mx-auto">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-black text-white tracking-tight">Admin Gatekeeper</h2>
          <p className="text-xs text-slate-400 font-medium">Authentication required to access management nodes</p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-950/50 text-red-400 text-xs font-bold rounded-xl border border-red-900/50 flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {isWrongRole ? (
          <div className="space-y-4 text-center">
            <p className="text-xs text-slate-450 font-semibold leading-relaxed">
              You are currently logged in as a <strong className="text-pink-400 uppercase">{session.user.role}</strong> ({session.user.email}). 
              You must sign out of your customer account to authenticate as Admin.
            </p>
            <button
              onClick={() => signOut({ callbackUrl: '/admin' })}
              className="w-full py-3 bg-red-650 hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all border-0 shadow-md font-semibold"
              style={{ border: 'none', outline: 'none' }}
            >
              Sign Out & Relog
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Email Field */}
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-bold text-slate-400 pl-0.5">Admin Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  placeholder="admin@evrly.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500/20 transition-all font-semibold"
                  style={{ border: '1px solid #1e293b', background: '#020617', color: 'white' }}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-bold text-slate-400 pl-0.5">Keyphrase Code</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500/20 transition-all font-semibold"
                  style={{ border: '1px solid #1e293b', background: '#020617', color: 'white' }}
                />
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-pink-500 hover:bg-pink-600 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-pink-500/10 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed border-0"
              style={{ border: 'none', outline: 'none' }}
            >
              {loading ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin text-white" />
              ) : (
                'Decrypt & Authorize'
              )}
            </button>

          </form>
        )}

      </div>
    </div>
  );
}
