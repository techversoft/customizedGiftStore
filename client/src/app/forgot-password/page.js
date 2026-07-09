'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, AlertCircle, CheckCircle, ArrowRight, Loader2, ArrowLeft } from 'lucide-react';
import api from '../../utils/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSuccessMsg(data.message || 'Verification link sent to your email.');
      setEmail('');
    } catch (err) {
      const msg = err.response?.data?.message || 'Password reset request failed. Please check SMTP app credentials.';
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
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-800">Trouble Logging In?</h2>
        <p className="text-xs text-slate-400 font-semibold">Enter your email and we'll send you a password reset link.</p>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-100 flex items-center gap-2">
          <CheckCircle className="h-4 w-4 flex-shrink-0 text-emerald-650" />
          <span>{successMsg}</span>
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
          
          {/* Email */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-slate-650 pl-0.5">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm focus:outline-none transition-all font-semibold"
                style={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary-system h-11 flex items-center justify-center gap-2 border-none outline-none cursor-pointer"
            style={{ border: 'none', outline: 'none' }}
          >
            {loading ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin text-white" />
                Sending Link...
              </>
            ) : (
              <>
                Send Reset Link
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
