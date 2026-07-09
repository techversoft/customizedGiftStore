'use client';

import React from 'react';
import { SessionProvider } from 'next-auth/react';
import { CartProvider } from '../../context/CartContext';
import { ToastProvider } from '../../context/ToastContext';
import { PwaProvider } from '../../context/PwaContext';

export default function Providers({ children }) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <ToastProvider>
        <CartProvider>
          <PwaProvider>
            {children}
          </PwaProvider>
        </CartProvider>
      </ToastProvider>
    </SessionProvider>
  );
}
