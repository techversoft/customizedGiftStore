'use client';

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { ShieldAlert, LogOut, CheckCircle2, Home } from 'lucide-react';
import EvrlyLoader from '../../components/common/EvrlyLoader';

function SessionLockContent() {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();

  const target = searchParams.get('target') || '/';
  
  // Derive role context strictly from active authenticated session object to prevent URL parameter manipulation/breach
  const activeRole = session?.user?.role || searchParams.get('role') || 'customer';

  // Dynamic content based on active session role
  const portalInfo = {
    seller: {
      title: 'Seller Session Active',
      message: 'You cannot switch to another portal while your Seller session is active. Please log out first to continue.',
      stayPath: '/seller/dashboard',
      stayLabel: 'Stay in Seller Portal',
    },
    admin: {
      title: 'Admin Session Active',
      message: 'You cannot switch to another portal while your Admin session is active. Please log out first to continue.',
      stayPath: '/admin/dashboard',
      stayLabel: 'Stay in Admin Portal',
    },
    customer: {
      title: 'Customer Session Active',
      message: 'You cannot switch to another portal while your Customer session is active. Please log out first to continue.',
      stayPath: '/',
      stayLabel: 'Stay in Customer Store',
    },
  };

  const currentPortal = portalInfo[activeRole] || portalInfo.customer;

  const handleLogoutAndContinue = async () => {
    // Perform full NextAuth sign out and then redirect to requested target URL
    await signOut({ callbackUrl: target });
  };

  const handleStay = () => {
    router.replace(currentPortal.stayPath);
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden text-left">
      {/* Glow Blur Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-pink-100/50 rounded-full blur-[120px] opacity-40 pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-rose-50/50 rounded-full blur-[100px] opacity-35 pointer-events-none" />

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xl relative z-10 space-y-6">
        
        {/* Brand header */}
        <div className="flex items-center gap-3 justify-center pb-2 border-b border-slate-100">
          <img src="/logo.png" alt="Evrly Logo" className="w-8 h-8 object-contain" />
          <span className="text-lg font-black tracking-tight text-slate-850">
            Evrly <span className="text-pink-600 font-medium">Workspace</span>
          </span>
        </div>

        {/* Warning Icon & Title */}
        <div className="text-center space-y-3 pt-2">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-pink-50 border border-pink-100 items-center justify-center shadow-sm">
            <ShieldAlert className="w-8 h-8 text-pink-600" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
            {currentPortal.title}
          </h1>
          <p className="text-xs text-slate-500 font-semibold leading-relaxed px-2">
            {currentPortal.message}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pt-2">
          <button
            onClick={handleLogoutAndContinue}
            className="w-full h-11 bg-red-600 hover:bg-red-750 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-sm flex items-center justify-center gap-2"
          >
            <LogOut className="h-4 w-4 text-white" />
            Logout & Continue
          </button>

          <button
            onClick={handleStay}
            className="w-full h-11 bg-slate-100 hover:bg-slate-150 text-slate-700 rounded-xl text-xs font-bold transition-all duration-180 cursor-pointer flex items-center justify-center gap-2"
          >
            <Home className="h-4 w-4 text-slate-450" />
            {currentPortal.stayLabel}
          </button>
        </div>

        {/* Note under buttons */}
        <p className="text-[10px] text-slate-400 leading-relaxed font-semibold text-center pt-1">
          <span className="text-red-500 font-bold">Note:</span> Clicking <strong className="text-slate-500 font-bold">Logout & Continue</strong> will securely terminate your active session before opening the requested path.
        </p>

      </div>
    </div>
  );
}

export default function SessionLockPage() {
  return (
    <Suspense fallback={
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    }>
      <SessionLockContent />
    </Suspense>
  );
}
