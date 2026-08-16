'use client';

import React from 'react';
import { Store } from 'lucide-react';

export default function EvrlyLoader() {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 18,
      minHeight: '240px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Branded Evrly Logo Symbol */}
        <div style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          background: 'linear-gradient(135deg, #ec4899, #db2777)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(236,72,153,0.25)',
          animation: 'logo-pulse 2s infinite ease-in-out'
        }}>
          <Store style={{ width: 22, height: 22, color: '#fff' }} />
        </div>

        {/* Brand Text */}
        <span style={{
          fontSize: 32,
          fontWeight: 900,
          color: '#1e293b',
          letterSpacing: '-0.04em',
          fontFamily: 'Inter, system-ui, sans-serif'
        }}>
          Evrly<span style={{ color: '#ec4899' }}>.</span>
        </span>
      </div>

      {/* Sleek branded loading bar */}
      <div style={{
        width: 140,
        height: 3.5,
        background: '#f1f5f9',
        borderRadius: 8,
        overflow: 'hidden',
        position: 'relative'
      }}>
        <div style={{
          position: 'absolute',
          height: '100%',
          width: '60%',
          background: 'linear-gradient(90deg, #ec4899, #db2777)',
          borderRadius: 8,
          animation: 'evrly-progress 1.6s infinite ease-in-out'
        }} />
      </div>



      <style>{`
        @keyframes evrly-progress {
          0% { left: -60%; }
          50% { left: 100%; }
          100% { left: 100%; }
        }
        @keyframes logo-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.05); opacity: 0.95; }
        }
        @keyframes text-fade {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
