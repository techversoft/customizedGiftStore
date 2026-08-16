'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { 
  Check, 
  X, 
  Store, 
  ShieldCheck, 
  CreditCard, 
  MapPin,
  Loader2,
  Percent,
  AlertTriangle,
  UserCheck,
  UserX
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function AdminSellersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [selectedDetailsSeller, setSelectedDetailsSeller] = useState(null);
  
  // Tab control
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' or 'active'

  // Commission Rates inputs state: { [sellerId]: rate }
  const [commissions, setCommissions] = useState({});

  const fetchSellers = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/admin/sellers');
      setSellers(data || []);
      
      // Initialize commissions input states
      const commMap = {};
      data.forEach(s => {
        commMap[s._id] = s.commissionRate !== undefined ? s.commissionRate : 10;
      });
      setCommissions(commMap);
    } catch (error) {
      console.error('Error fetching sellers:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    if (session && session.user.role !== 'admin') {
      router.push('/');
      return;
    }

    if (status === 'authenticated') {
      fetchSellers();
    }
  }, [session, status]);

  const handleApprove = async (id, approve) => {
    try {
      setActionLoadingId(id);
      await api.put(`/admin/sellers/${id}/approve`, { approve });
      
      // Refresh list
      await fetchSellers();
      alert(approve ? 'Seller verified successfully!' : 'Seller application rejected.');
    } catch (error) {
      console.error('Error verifying seller:', error);
      alert('Action failed. Please try again.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleSuspend = async (id) => {
    try {
      setActionLoadingId(id);
      const { data } = await api.put(`/admin/sellers/${id}/suspend`);
      
      // Update local state
      setSellers(sellers.map(s => s._id === id ? { ...s, isSuspended: data.sellerProfile.isSuspended } : s));
      alert(data.message || 'Seller status updated.');
    } catch (error) {
      console.error('Error toggling seller suspension:', error);
      alert('Failed to update suspension status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleUpdateCommission = async (id) => {
    const rate = Number(commissions[id]);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      alert('Please enter a valid percentage between 0 and 100.');
      return;
    }

    try {
      setActionLoadingId(id);
      await api.put(`/admin/sellers/${id}/commission`, { commissionRate: rate });
      
      // Refresh list
      await fetchSellers();
      alert('Commission rate updated successfully.');
    } catch (error) {
      console.error('Error updating commission:', error);
      alert(error.response?.data?.message || 'Failed to update commission rate.');
    } finally {
      setActionLoadingId(null);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  // Filter sellers
  const pendingSellers = sellers.filter(s => !s.isApproved);
  const activeSellers = sellers.filter(s => s.isApproved);

  return (
    <div className="w-full p-0 space-y-8 text-left font-sans animate-fade-in">
      
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
          Vendor &amp; Partner Administration
        </h1>
        <p className="text-xs text-slate-405 mt-1">
          Review verification requests, moderate seller status, and adjust commission schedules
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-100 gap-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`pb-4 text-xs font-bold transition-all relative ${
            activeTab === 'pending' 
              ? 'text-pink-600 font-extrabold' 
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Verification Requests ({pendingSellers.length})
          {activeTab === 'pending' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500 rounded-full animate-fade-in" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('active')}
          className={`pb-4 text-xs font-bold transition-all relative ${
            activeTab === 'active' 
              ? 'text-pink-600 font-extrabold' 
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          All Registered Sellers ({activeSellers.length})
          {activeTab === 'active' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500 rounded-full animate-fade-in" />
          )}
        </button>
      </div>

      {activeTab === 'pending' && (
        pendingSellers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center w-full space-y-3.5">
            <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center shadow-sm">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-800">All caught up!</h3>
              <p className="text-xs text-slate-450">
                No pending seller validation requests.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/10 border-b border-gray-100 font-semibold text-slate-405 uppercase tracking-wider text-[10px]">
                    <th className="p-4 pl-6">Store Details</th>
                    <th className="p-4">Seller Info</th>
                    <th className="p-4">Store Name</th>
                    <th className="p-4">Address</th>
                    <th className="p-4 pr-6 text-center">Fulfill Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-slate-650 font-medium">
                  {pendingSellers.map((sel) => (
                    <tr key={sel._id} className="hover:bg-gray-50/30 transition-colors">
                      
                      {/* Shop Column */}
                      <td className="p-4 pl-6 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-pink-50 text-pink-500 border border-pink-100 flex items-center justify-center flex-shrink-0">
                          <Store className="h-5 w-5" />
                        </div>
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-400 block text-[9px] uppercase tracking-wider">GSTIN Number</span>
                          <span className="text-xs font-bold text-slate-700 block">{sel.gstin || 'NOT SPECIFIED'}</span>
                        </div>
                      </td>

                      {/* Owner Column */}
                      <td className="p-4">
                        <span className="text-slate-800 block font-bold">{sel.user?.name}</span>
                        <span className="text-[10px] text-slate-400 block font-mono">{sel.user?.email}</span>
                        <span className="text-[10px] text-pink-600 font-extrabold block mt-0.5">{sel.user?.phoneNumber || 'No phone'}</span>
                      </td>

                      {/* Store Name Column */}
                      <td className="p-4">
                        <span className="text-slate-805 font-bold block">{sel.shopName}</span>
                      </td>

                      {/* Address Column */}
                      <td className="p-4 max-w-[200px] truncate" title={`${sel.address?.street}, ${sel.address?.city}, ${sel.address?.state} - ${sel.address?.zipCode}`}>
                        <span className="text-slate-700 block font-semibold text-[11px] leading-snug">
                          {sel.address?.street || 'No street'}, {sel.address?.city || 'No city'}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-medium">
                          {sel.address?.state || 'No state'} - {sel.address?.zipCode || ''}
                        </span>
                      </td>

                      {/* Action Control */}
                      <td className="p-4 pr-6 text-center">
                        <div className="flex gap-2 justify-center items-center">
                          <button
                            onClick={() => setSelectedDetailsSeller(sel)}
                            className="px-2.5 py-1.5 border border-pink-200 hover:bg-pink-50 text-pink-650 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            View Details
                          </button>
                          <button
                            disabled={actionLoadingId === sel._id}
                            onClick={() => handleApprove(sel._id, false)}
                            className="px-2.5 py-1.5 border border-red-250 hover:bg-red-50 text-red-650 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            Deny
                          </button>
                          <button
                            disabled={actionLoadingId === sel._id}
                            onClick={() => handleApprove(sel._id, true)}
                            className="px-2.5 py-1.5 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-all flex items-center justify-center gap-1"
                          >
                            {actionLoadingId === sel._id ? (
                              <Loader2 className="h-3 w-3 animate-spin text-white" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )}
                            Verify
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {activeTab === 'active' && (
        activeSellers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center w-full space-y-3.5">
            <div className="w-16 h-16 bg-gray-50 text-slate-400 rounded-full flex items-center justify-center shadow-sm">
              <Store className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-800">No approved sellers</h3>
              <p className="text-xs text-slate-450">
                Verify and approve applications under the validation tab.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/10 border-b border-gray-100 font-semibold text-slate-405 uppercase tracking-wider text-[10px]">
                    <th className="p-4 pl-6">Seller Info</th>
                    <th className="p-4">Store Identity</th>
                    <th className="p-4">Commission (%)</th>
                    <th className="p-4">Suspension State</th>
                    <th className="p-4 pr-6 text-center">Fulfill Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-slate-650 font-medium">
                  {activeSellers.map((sel) => (
                    <tr key={sel._id} className="hover:bg-gray-50/30 transition-colors">
                      
                      {/* Name Card */}
                      <td className="p-4 pl-6">
                        <span className="text-slate-800 block font-bold">{sel.user?.name}</span>
                        <span className="text-[10px] text-slate-400 block font-mono select-all">{sel.user?.email}</span>
                      </td>

                      {/* Store */}
                      <td className="p-4">
                        <span className="text-slate-800 font-bold block">{sel.shopName}</span>
                        <span className="text-[9px] text-slate-400 block font-mono mt-0.5">GSTIN: {sel.gstin || 'None'}</span>
                      </td>

                      {/* Commission edit block */}
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 max-w-[120px]">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={commissions[sel._id] !== undefined ? commissions[sel._id] : ''}
                            onChange={(e) => setCommissions({ ...commissions, [sel._id]: e.target.value })}
                            className="w-12 px-1.5 py-1 text-center font-bold text-slate-700 bg-gray-50 border border-gray-200 rounded focus:bg-white focus:outline-none"
                          />
                          <button
                            disabled={actionLoadingId === sel._id}
                            onClick={() => handleUpdateCommission(sel._id)}
                            className="p-1.5 bg-gray-100 hover:bg-slate-200/60 rounded text-slate-600 cursor-pointer"
                            title="Save Commission"
                          >
                            <Percent className="h-3 w-3" />
                          </button>
                        </div>
                      </td>

                      {/* Suspended flag */}
                      <td className="p-4 font-bold">
                        {sel.isSuspended ? (
                          <span className="text-red-500 flex items-center gap-1">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Suspended
                          </span>
                        ) : (
                          <span className="text-green-600">Active</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-4 pr-6 text-center">
                        <div className="flex gap-2 justify-center items-center">
                          <button
                            onClick={() => setSelectedDetailsSeller(sel)}
                            className="px-2.5 py-1.5 border border-pink-200 hover:bg-pink-50 text-pink-650 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                          >
                            View Details
                          </button>

                          <button
                            disabled={actionLoadingId === sel._id}
                            onClick={() => handleToggleSuspend(sel._id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors flex items-center gap-1 ${
                              sel.isSuspended 
                                ? 'bg-green-50 text-green-700 hover:bg-green-100/50' 
                                : 'bg-red-55 text-red-650 hover:bg-red-100/50'
                            }`}
                          >
                            {sel.isSuspended ? (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                Unsuspend
                              </>
                            ) : (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                Suspend
                              </>
                            )}
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Drawer slide animations styles */}
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slide-in {
          animation: slideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* Drawer (Details View) */}
      {selectedDetailsSeller && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div 
            onClick={() => setSelectedDetailsSeller(null)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300"
          />

          {/* Drawer container */}
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-slide-in border-l border-gray-150 p-6 overflow-y-auto text-left">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-800">Seller Request Profile</h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Verification details &amp; banking credentials</p>
              </div>
              <button 
                onClick={() => setSelectedDetailsSeller(null)}
                className="text-gray-400 hover:text-gray-650 font-bold text-xl cursor-pointer p-1"
              >
                &times;
              </button>
            </div>

            {/* Profile details */}
            <div className="space-y-6 flex-grow pb-10 text-xs">
              
              {/* Basic store */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-bold text-pink-650 uppercase tracking-wider text-[10px]">
                  <Store className="h-4 w-4" />
                  Store Identity
                </div>
                <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Store name</span>
                    <strong className="text-slate-800 text-xs font-semibold mt-0.5">{selectedDetailsSeller.shopName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">GSTIN Number</span>
                    <strong className="text-slate-800 text-xs font-mono uppercase mt-0.5">{selectedDetailsSeller.gstin || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Owner name</span>
                    <strong className="text-slate-800 text-xs font-semibold mt-0.5">{selectedDetailsSeller.user?.name}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Mobile Number</span>
                    <strong className="text-pink-600 text-xs font-bold font-mono mt-0.5">{selectedDetailsSeller.user?.phoneNumber || 'N/A'}</strong>
                  </div>
                </div>
              </div>

              {/* Address details */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-bold text-pink-650 uppercase tracking-wider text-[10px]">
                  <MapPin className="h-4 w-4" />
                  Store address
                </div>
                <div className="bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 space-y-2 font-medium">
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Street details</span>
                    <p className="text-slate-700 font-semibold mt-0.5">{selectedDetailsSeller.address?.street}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">City</span>
                      <strong className="text-slate-750">{selectedDetailsSeller.address?.city}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">State</span>
                      <strong className="text-slate-750">{selectedDetailsSeller.address?.state}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Pincode</span>
                      <strong className="text-slate-750 font-mono">{selectedDetailsSeller.address?.zipCode}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bank details */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-bold text-pink-650 uppercase tracking-wider text-[10px]">
                  <CreditCard className="h-4 w-4" />
                  Bank Account Credential
                </div>
                <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Bank Name</span>
                    <strong className="text-slate-800 block mt-0.5">{selectedDetailsSeller.bankDetails?.bankName || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Beneficiary Name</span>
                    <strong className="text-slate-800 block mt-0.5">{selectedDetailsSeller.bankDetails?.holderName || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Account Number</span>
                    <strong className="text-slate-800 block font-mono mt-0.5">{selectedDetailsSeller.bankDetails?.accountNo || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">IFSC code</span>
                    <strong className="text-slate-800 block font-mono mt-0.5">{selectedDetailsSeller.bankDetails?.ifscCode || 'N/A'}</strong>
                  </div>
                </div>
              </div>

            </div>

            {/* Footer close */}
            <div className="border-t border-gray-100 pt-4">
              <button 
                onClick={() => setSelectedDetailsSeller(null)}
                className="w-full py-2.5 border border-gray-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-gray-50 cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
