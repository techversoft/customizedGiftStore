'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// /admin → redirect to /admin/login
export default function AdminIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin/login');
  }, []);
  return null;
}
