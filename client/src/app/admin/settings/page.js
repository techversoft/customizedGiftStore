'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { Loader2, AlertCircle, Save, Store, User, Settings, CheckCircle } from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function AdminSettingsPage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();

  // Loaders
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [commissionRate, setCommissionRate] = useState(10);
  const [maxCheckoutLimit, setMaxCheckoutLimit] = useState(50000);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Custom warning dialog state
  const [showWarningModal, setShowWarningModal] = useState(false);

  // Messages
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
      return;
    }

    if (session && session.user.role !== 'admin') {
      router.push('/');
      return;
    }

    const fetchAdminData = async () => {
      try {
        setLoading(true);
        // Load persistent settings from database API
        const { data } = await api.get('/settings');
        setCommissionRate(data.commissionRate ?? 10);
        setMaxCheckoutLimit(data.maxCheckoutLimit ?? 50000);
        setMaintenanceMode(data.maintenanceMode ?? false);

        // Load admin profile details
        setName(session?.user?.name || '');
        setEmail(session?.user?.email || '');
      } catch (err) {
        console.error('Error fetching admin settings:', err);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated') {
      fetchAdminData();
    }
  }, [session, status]);

  const handleMaintenanceToggle = () => {
    if (!maintenanceMode) {
      // Turning ON: prompt with warning modal
      setShowWarningModal(true);
    } else {
      // Turning OFF: directly set to false
      setMaintenanceMode(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    // Validations
    if (name.trim().length < 3) {
      setMessage({ type: 'error', text: 'Full Name must be at least 3 characters long.' });
      return;
    }
    if (name.trim().length > 50) {
      setMessage({ type: 'error', text: 'Full Name cannot exceed 50 characters.' });
      return;
    }
    const cRate = Number(commissionRate);
    if (isNaN(cRate) || cRate < 0 || cRate > 100) {
      setMessage({ type: 'error', text: 'Default Commission Rate must be between 0% and 100%.' });
      return;
    }
    const mLimit = Number(maxCheckoutLimit);
    if (isNaN(mLimit) || mLimit < 1) {
      setMessage({ type: 'error', text: 'Maximum Checkout Limit must be at least ₹1.' });
      return;
    }

    try {
      setSubmitLoading(true);

      // Save admin profile name and Settings config concurrently
      const profilePromise = api.put('/auth/profile', { name });
      const settingsPromise = api.put('/settings', {
        commissionRate: cRate,
        maxCheckoutLimit: mLimit,
        maintenanceMode
      });

      const [profileRes] = await Promise.all([profilePromise, settingsPromise]);

      // Update NextAuth session details locally
      await update({
        ...session,
        user: {
          ...session.user,
          name: profileRes.data.user.name,
        }
      });

      setMessage({ type: 'success', text: 'Platform settings and administrator configuration updated successfully!' });
    } catch (err) {
      console.error('Error updating platform settings:', err);
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update admin settings.'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  return (
    <div className="w-full p-0 text-left space-y-6 font-sans">
      
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Platform Settings</h1>
        <p className="text-xs text-slate-400 mt-1">
          Manage system configurations, transaction parameters, and administrative details
        </p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
          message.type === 'success' 
            ? 'bg-green-50 text-green-700 border border-green-100' 
            : 'bg-red-50 text-red-700 border border-red-100'
        }`}>
          {message.type === 'success' ? <CheckCircle className="h-4.5 w-4.5" /> : <AlertCircle className="h-4.5 w-4.5" />}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-w-3xl space-y-8">
        
        {/* Section 1: Global Platform Configs */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
            <Settings className="h-4.5 w-4.5 text-pink-600" />
            <h3 className="text-sm font-semibold text-slate-800">System Configuration</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Default Commission Rate (%)</label>
              <input
                type="number"
                required
                min={0}
                max={100}
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-250 rounded-xl text-xs focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Maximum Checkout Limit (INR)</label>
              <input
                type="number"
                required
                min={1}
                value={maxCheckoutLimit}
                onChange={(e) => setMaxCheckoutLimit(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-250 rounded-xl text-xs focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Switch Maintenance mode */}
          <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl">
            <div className="space-y-0.5 text-left">
              <span className="text-xs font-bold text-slate-800">Platform Maintenance Mode</span>
              <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">Temporarily disable customer checkouts and seller registrations for system updates</p>
            </div>
            <button
              type="button"
              onClick={handleMaintenanceToggle}
              className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none ${
                maintenanceMode ? 'bg-red-500' : 'bg-slate-300'
              }`}
            >
              <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${
                maintenanceMode ? 'left-6' : 'left-1'
              }`} />
            </button>
          </div>
        </div>

        {/* Section 2: Personal Profile */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
            <User className="h-4.5 w-4.5 text-pink-600" />
            <h3 className="text-sm font-semibold text-slate-800">Administrator Information</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-250 rounded-xl text-xs focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Email Address (Read-only)</label>
              <input
                type="email"
                disabled
                value={email}
                className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-xs text-slate-400 cursor-not-allowed outline-none"
              />
            </div>
          </div>
        </div>

        {/* Submit Actions Only */}
        <div className="flex justify-end pt-4 border-t border-gray-100">
          <button
            type="submit"
            disabled={submitLoading}
            className="px-6 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
          >
            {submitLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-white" />
                Saving Settings...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 text-white" />
                Save Settings
              </>
            )}
          </button>
        </div>

      </form>

      {/* Evrly Custom Maintenance Mode Activation Warning Dialog */}
      {showWarningModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-red-100 max-w-sm w-full p-6 shadow-2xl space-y-5 animate-fade-in text-left text-xs font-medium">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="text-xs font-semibold text-red-600 uppercase tracking-wider">Confirm Maintenance Mode</h3>
              <button 
                type="button"
                onClick={() => { setShowWarningModal(false); setMaintenanceMode(false); }} 
                className="text-slate-400 hover:text-slate-650 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-slate-600 font-semibold leading-relaxed">
                Are you sure you want to activate <strong className="text-slate-800 font-bold">Platform Maintenance Mode</strong>?
              </p>
              <p className="text-[10px] text-red-500 font-bold leading-normal">
                This will immediately disable public checkouts, restrict the customer and seller panels, and show a maintenance page to all users. Administrators will still have access to the control panel.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => { setShowWarningModal(false); setMaintenanceMode(false); }}
                className="px-4 py-2 border border-gray-250 rounded-xl text-xs font-bold text-slate-500 cursor-pointer hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setMaintenanceMode(true);
                  setShowWarningModal(false);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer flex items-center justify-center"
              >
                Yes, Activate
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
