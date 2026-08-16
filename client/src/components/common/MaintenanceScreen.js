'use client';

import React from 'react';
import { Settings, ShieldCheck } from 'lucide-react';

export default function MaintenanceScreen() {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-50/50 p-6 text-center font-sans text-xs">
      <div className="bg-white border border-gray-100 max-w-md w-full p-8 rounded-3xl shadow-xl space-y-6 flex flex-col items-center">
        {/* Animated Present/Gear wrapper */}
        <div className="w-16 h-16 bg-pink-50 text-pink-600 rounded-full flex items-center justify-center shadow-inner relative">
          <Settings className="h-8 w-8 animate-spin" style={{ animationDuration: '6s' }} />
          <ShieldCheck className="h-4 w-4 text-pink-600 absolute bottom-1.5 right-1.5 bg-white rounded-full border border-pink-100 p-0.5" />
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">System Under Maintenance</h2>
          <p className="text-slate-400 font-semibold text-[10px] uppercase tracking-widest">Evrly Surprises Upgrade</p>
        </div>

        <p className="text-slate-600 font-medium leading-relaxed max-w-xs">
          We are currently performing scheduled maintenance to upgrade our customized gift marketplace experience. We will be back online shortly!
        </p>

        <div className="border-t border-gray-100 pt-5 w-full flex justify-between items-center text-[10px] text-slate-400 font-semibold">
          <span>Support: help@evrly.com</span>
          <span>© 2026 Evrly Surprises</span>
        </div>
      </div>
    </div>
  );
}
