'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

function LoginRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const callbackUrl = searchParams.get('callbackUrl') || '/';
    const error = searchParams.get('error') || '';
    const upgraded = searchParams.get('upgraded') || '';

    // Redirect to home page with query params to trigger the premium navbar sign-in modal
    const params = new URLSearchParams();
    params.set('login', 'true');
    if (callbackUrl) params.set('callbackUrl', callbackUrl);
    if (error) params.set('error', error);
    if (upgraded) params.set('upgraded', upgraded);

    router.replace(`/?${params.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
      <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest animate-pulse">
        Redirecting to Secure Sign In...
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      </div>
    }>
      <LoginRedirectContent />
    </Suspense>
  );
}
