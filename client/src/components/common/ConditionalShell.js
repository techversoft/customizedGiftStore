'use client';

import { usePathname } from 'next/navigation';
import { Suspense, useState, useEffect } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import PwaShellWrapper from './PwaShellWrapper';
import MaintenanceScreen from './MaintenanceScreen';
import api from '../../utils/api';
import EvrlyLoader from './EvrlyLoader';

/**
 * ConditionalShell
 * - On /admin/* routes: renders {children} directly (no Navbar / Footer, bypassed from maintenance).
 * - On all other routes: checks for maintenance mode. If maintenance is active, renders MaintenanceScreen.
 *   Otherwise wraps {children} in the full portal shell (Navbar → PwaShellWrapper → main → Footer).
 */
export default function ConditionalShell({ children }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Admin routes bypass maintenance mode check entirely
    if (isAdmin) {
      setLoading(false);
      return;
    }

    const checkMaintenance = async () => {
      try {
        const { data } = await api.get('/settings');
        setMaintenanceMode(!!data.maintenanceMode);
      } catch (error) {
        console.error('Failed to load settings in shell:', error);
      } finally {
        setLoading(false);
      }
    };

    checkMaintenance();
  }, [pathname, isAdmin]);

  if (loading) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  // Intercept all non-admin routes under maintenance mode
  if (maintenanceMode && !isAdmin) {
    return <MaintenanceScreen />;
  }

  const isExcluded = pathname?.startsWith('/admin') || pathname?.startsWith('/seller') || pathname === '/session-lock';

  if (isExcluded) {
    // Admin, Seller, and Session Lock routes — no portal Navbar/Footer.
    return <>{children}</>;
  }

  // Normal portal routes — full shell
  return (
    <>
      <Suspense fallback={<div className="h-20 bg-white border-b border-gray-100 shadow-sm" />}>
        <Navbar />
      </Suspense>
      <PwaShellWrapper>
        <main className="flex-grow w-full">
          {children}
        </main>
      </PwaShellWrapper>
      <Footer />
    </>
  );
}
