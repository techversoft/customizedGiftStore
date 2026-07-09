'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, AlertCircle, CheckCircle, ArrowRight, Loader2, ArrowLeft } from 'lucide-react';
import api from '../../utils/api';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (!token) {
      setErrorMsg('Password reset token is missing from the URL.');
      return;
    }

    setLoading(true);

    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      setSuccessMsg(data.message || 'Password reset successfully.');
      setPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        router.push('/login');
      }, 3000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to reset password. The link may have expired.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 card-custom-system space-y-6 text-left">
      
      {/* Header Brand */}
      <div className="text-center space-y-2">
        <div className="inline-flex w-12 h-12 rounded-2xl overflow-hidden bg-white shadow-sm border border-slate-200 flex items-center justify-center mx-auto">
          <img src="/logo.png" alt="Evrly Logo" className="w-full h-full object-cover" />
        </div>
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-800">Set New Password</h2>
        <p className="text-xs text-slate-400 font-semibold">Please choose a secure password for your account.</p>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-100 flex items-center gap-2">
          <CheckCircle className="h-4 w-4 flex-shrink-0 text-emerald-600" />
          <div className="space-y-1">
            <p>{successMsg}</p>
            <p className="text-[10px] text-emerald-650 font-semibold">Redirecting to login screen...</p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-50 text-red-750 text-xs font-bold rounded-xl border border-red-100 flex items-center gap-2 font-semibold">
          <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!successMsg && (
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* New Password */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-slate-655 pl-0.5">New Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm focus:outline-none transition-all font-semibold"
                style={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}
              />
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-slate-655 pl-0.5">Confirm Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                placeholder="Re-type new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm focus:outline-none transition-all font-semibold"
                style={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full btn-primary-system h-11 flex items-center justify-center gap-2 border-none outline-none cursor-pointer"
            style={{ border: 'none', outline: 'none' }}
          >
            {loading ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin text-white" />
                Resetting Password...
              </>
            ) : (
              <>
                Confirm New Password
                <ArrowRight className="h-4.5 w-4.5 text-white" />
              </>
            )}
          </button>

        </form>
      )}

      {/* Back to Login link */}
      <div className="text-center pt-2">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-500 hover:text-pink-600 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </Link>
      </div>

    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="max-w-md mx-auto my-12 text-center p-8 text-slate-400 font-bold animate-pulse text-xs">
        Loading reset token payload...
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
