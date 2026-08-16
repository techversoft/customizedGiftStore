'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import api from '../../../utils/api';
import { Loader2, AlertCircle, Save, Key, Store, User, LogOut } from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function SellerSettingsPage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();

  // Loaders
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  // Messages
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/seller/login');
      return;
    }

    if (session && session.user.role !== 'seller') {
      router.push('/');
      return;
    }

    const fetchSellerData = async () => {
      try {
        setLoading(true);
        // Load shop name & description from dashboard details
        const dashboardRes = await api.get('/seller/dashboard');
        setShopName(dashboardRes.data.shopName || '');
        setShopDescription(dashboardRes.data.shopDescription || '');
        
        // Load user name and email from session
        setName(session?.user?.name || '');
        setEmail(session?.user?.email || '');
      } catch (err) {
        console.error('Error fetching seller details:', err);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated') {
      fetchSellerData();
    }
  }, [session, status]);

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
    if (shopName.trim().length < 3) {
      setMessage({ type: 'error', text: 'Shop Name must be at least 3 characters long.' });
      return;
    }
    if (shopName.trim().length > 50) {
      setMessage({ type: 'error', text: 'Shop Name cannot exceed 50 characters.' });
      return;
    }
    if (shopDescription.trim().length > 500) {
      setMessage({ type: 'error', text: 'Shop Description cannot exceed 500 characters.' });
      return;
    }
    try {
      setSubmitLoading(true);
      const updateData = {
        name,
        shopName,
        shopDescription
      };

      const { data } = await api.put('/seller/profile', updateData);
      
      // Update NextAuth Session details on client side
      await update({
        ...session,
        user: {
          ...session.user,
          name: data.user.name,
        }
      });

      setMessage({ type: 'success', text: 'Account settings updated successfully!' });
    } catch (err) {
      console.error('Error updating seller profile:', err);
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update seller settings.'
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
    <div className="w-full p-8 bg-white min-h-screen text-left space-y-6">
      
      <div>
        <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Account Settings</h1>
        <p className="text-xs text-gray-500 mt-1">
          Manage your personal details, shop profile, and account security
        </p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
          message.type === 'success' 
            ? 'bg-green-50 text-green-700 border border-green-100' 
            : 'bg-red-50 text-red-700 border border-red-100'
        }`}>
          <AlertCircle className="h-4.5 w-4.5" />
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-w-3xl space-y-8">
        
        {/* Section 1: Personal Info */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
            <User className="h-4.5 w-4.5 text-pink-600" />
            <h3 className="text-sm font-semibold text-gray-800">Personal Information</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-650 flex justify-between">
                <span>Full Name <span className="text-red-500">*</span></span>
                <span className="text-[10px] font-semibold text-gray-400">{name.length}/50</span>
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-650">Email Address (Read-only)</label>
              <input
                type="email"
                disabled
                value={email}
                className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-xs text-gray-400 cursor-not-allowed outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Shop Details */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
            <Store className="h-4.5 w-4.5 text-pink-600" />
            <h3 className="text-sm font-semibold text-gray-800">Shop Profile Details</h3>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-650 flex justify-between">
                <span>Shop Name <span className="text-red-500">*</span></span>
                <span className="text-[10px] font-semibold text-gray-400">{shopName.length}/50</span>
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-650 flex justify-between">
                <span>Shop Description</span>
                <span className="text-[10px] font-semibold text-gray-400">{shopDescription.length}/500</span>
              </label>
              <textarea
                rows={4}
                maxLength={500}
                value={shopDescription}
                onChange={(e) => setShopDescription(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                placeholder="Briefly describe what your shop sells..."
              />
            </div>
          </div>
        </div>



        {/* Submit & Sign Out Actions */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/seller/login' })}
            className="px-5 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <LogOut className="h-4 w-4 text-red-600" />
            Sign Out
          </button>

          <button
            type="submit"
            disabled={submitLoading}
            className="px-6 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
          >
            {submitLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-white" />
                Saving Profile...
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

    </div>
  );
}
