'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function ForgotPasswordPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center space-y-4">
      <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      <p className="text-sm text-slate-500 font-semibold">Redirecting to Login...</p>
    </div>
  );
}
