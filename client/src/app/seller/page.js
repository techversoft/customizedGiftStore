'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Loader2 } from 'lucide-react';

export default function SellerPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return;

    if (status === 'unauthenticated') {
      router.replace('/seller/login');
    } else if (status === 'authenticated' && session) {
      if (session.user.role === 'seller') {
        router.replace('/seller/dashboard');
      } else if (session.user.role === 'customer') {
        router.replace('/seller/register');
      } else if (session.user.role === 'admin') {
        router.replace('/admin/dashboard');
      }
    }
  }, [session, status, router]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
      <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest animate-pulse">
        Entering Seller Workspace...
      </p>
    </div>
  );
}
