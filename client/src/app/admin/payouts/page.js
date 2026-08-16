'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice, formatDate } from '../../../utils/format';
import { 
  Building, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Search, 
  Copy,
  ExternalLink,
  Loader2,
  AlertCircle
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function AdminPayoutsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Core state
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Modal / Input State for approval
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [referenceId, setReferenceId] = useState('');
  
  // Search & Filter controls
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeTab, setActiveTab] = useState('pending'); // 'pending', 'approved', 'rejected'
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 450);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch paginated payouts list
  const fetchPayoutRequests = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 6,
        search: debouncedSearch,
        status: activeTab,
        sort
      };
      const { data } = await api.get('/admin/payouts', { params });
      setPayouts(data.requests || []);
      setTotalPages(data.pages || 1);
    } catch (error) {
      console.error('Error fetching admin payouts:', error);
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
      fetchPayoutRequests();
    }
  }, [session, status, page, debouncedSearch, activeTab, sort]);

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPayout) return;

    try {
      setActionLoadingId(selectedPayout._id);
      await api.put(`/admin/payouts/${selectedPayout._id}/approve`, {
        referenceId: referenceId.trim() || undefined
      });

      setSelectedPayout(null);
      setReferenceId('');
      fetchPayoutRequests();
      alert('Payout request approved and settled!');
    } catch (error) {
      console.error('Failed to approve payout request:', error);
      alert('Approval failed. Please check balance or try again.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (id) => {
    if (!confirm('Are you sure you want to REJECT this payout request? Funds will be returned to the seller\'s available balance.')) return;

    try {
      setActionLoadingId(id);
      await api.put(`/admin/payouts/${id}/reject`);
      fetchPayoutRequests();
      alert('Payout request rejected. Funds reverted.');
    } catch (error) {
      console.error('Failed to reject payout request:', error);
      alert('Rejection failed.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCopyText = (text, label) => {
    navigator.clipboard.writeText(text);
    alert(`${label} copied to clipboard!`);
  };

  if (status === 'loading') {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  return (
    <div className="w-full p-0 space-y-8 text-left font-sans">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
          Seller Settlement Payouts
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Approve manual bank transfer payouts and logs transfer references.
        </p>
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Search bar */}
        <div className="lg:col-span-2">
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Search Payouts</label>
          <input
            type="text"
            placeholder="Search by Payout ID, customer email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs font-medium border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-705 focus:outline-none focus:ring-1 focus:ring-pink-500"
          />
        </div>

        {/* Sorting */}
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Sort order</label>
          <select
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
            className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-705 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="amountDesc">Amount: High to Low</option>
            <option value="amountAsc">Amount: Low to High</option>
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-100 gap-6">
        <button
          onClick={() => { setActiveTab('pending'); setPage(1); }}
          className={`pb-4 text-xs font-bold transition-all relative ${
            activeTab === 'pending' 
              ? 'text-pink-600 font-extrabold' 
              : 'text-slate-405 hover:text-slate-600'
          }`}
        >
          Pending Review
          {activeTab === 'pending' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500 rounded-full animate-fade-in" />
          )}
        </button>
        <button
          onClick={() => { setActiveTab('approved'); setPage(1); }}
          className={`pb-4 text-xs font-bold transition-all relative ${
            activeTab === 'approved' 
              ? 'text-pink-600 font-extrabold' 
              : 'text-slate-405 hover:text-slate-600'
          }`}
        >
          Settled / Approved
          {activeTab === 'approved' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500 rounded-full animate-fade-in" />
          )}
        </button>
        <button
          onClick={() => { setActiveTab('rejected'); setPage(1); }}
          className={`pb-4 text-xs font-bold transition-all relative ${
            activeTab === 'rejected' 
              ? 'text-pink-600 font-extrabold' 
              : 'text-slate-405 hover:text-slate-600'
          }`}
        >
          Rejected / Cancelled
          {activeTab === 'rejected' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500 rounded-full animate-fade-in" />
          )}
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
        </div>
      ) : payouts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center w-full space-y-3.5">
          <div className="w-16 h-16 bg-gray-50 text-slate-400 rounded-full flex items-center justify-center shadow-sm">
            <Building className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">No payout records</h3>
            <p className="text-xs text-slate-450">
              No withdrawal requests matching status "{activeTab}" were found.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {payouts.map((po) => (
              <div 
                key={po._id}
                className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-5 flex flex-col justify-between hover:border-gray-200 transition-all text-left"
              >
                <div className="space-y-4">
                  
                  {/* Header: Amount & Date */}
                  <div className="flex justify-between items-start gap-2 border-b border-gray-50 pb-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">{formatPrice(po.amount)}</h3>
                      <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Requested: {formatDate(po.createdAt)}</p>
                    </div>
                    <span className={`px-2.5 py-1 text-[9px] font-extrabold rounded-full uppercase ${
                      po.status === 'approved'
                        ? 'bg-green-50 text-green-700'
                        : po.status === 'rejected'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {po.status}
                    </span>
                  </div>

                  {/* Request ID copy info */}
                  <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold font-mono bg-slate-50 px-3 py-1.5 rounded-xl border border-gray-100 font-medium">
                    <span>REQ ID: {po._id}</span>
                    <button 
                      onClick={() => handleCopyText(po._id, 'Payout ID')}
                      className="text-pink-650 hover:text-pink-850 cursor-pointer uppercase font-black"
                    >
                      Copy
                    </button>
                  </div>

                  {/* Seller info */}
                  <div className="space-y-1 text-xs text-slate-600 font-medium">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Beneficiary Vendor</span>
                    <p className="font-bold text-slate-850">{po.seller?.name || 'Seller User'}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">{po.seller?.email}</p>
                  </div>

                  {/* Bank Details copy paste helper */}
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-3 text-xs">
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      <Building className="h-3.5 w-3.5 text-slate-400" />
                      Bank Transfer Credentials
                    </div>

                    <div className="space-y-2 pl-1 font-medium">
                      <div className="flex justify-between items-center gap-2">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Bank Name</span>
                          <strong className="text-slate-700 font-semibold mt-0.5 block">{po.bankDetails?.bankName}</strong>
                        </div>
                        <button 
                          onClick={() => handleCopyText(po.bankDetails?.bankName, 'Bank Name')}
                          className="p-1 text-slate-400 hover:text-indigo-650 cursor-pointer"
                          title="Copy bank name"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Account Holder Name</span>
                          <strong className="text-slate-700 font-semibold mt-0.5 block">{po.bankDetails?.holderName}</strong>
                        </div>
                        <button 
                          onClick={() => handleCopyText(po.bankDetails?.holderName, 'Holder Name')}
                          className="p-1 text-slate-400 hover:text-indigo-650 cursor-pointer"
                          title="Copy holder name"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Account Number</span>
                          <strong className="text-slate-750 font-semibold mt-0.5 block font-mono">{po.bankDetails?.accountNo}</strong>
                        </div>
                        <button 
                          onClick={() => handleCopyText(po.bankDetails?.accountNo, 'Account Number')}
                          className="p-1 text-slate-400 hover:text-indigo-650 cursor-pointer"
                          title="Copy account no"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <div>
                          <span className="text-[10px] text-slate-400 block">IFSC Code</span>
                          <strong className="text-slate-750 font-semibold mt-0.5 block font-mono">{po.bankDetails?.ifscCode}</strong>
                        </div>
                        <button 
                          onClick={() => handleCopyText(po.bankDetails?.ifscCode, 'IFSC Code')}
                          className="p-1 text-slate-400 hover:text-indigo-650 cursor-pointer"
                          title="Copy IFSC code"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Display referenceId / UTR if settled */}
                  {po.status === 'approved' && po.referenceId && (
                    <div className="p-3 bg-green-50 border border-green-150 rounded-xl text-[11px] font-semibold text-green-700 flex justify-between items-center">
                      <span>UTR/Ref: <strong className="font-mono text-xs select-all text-green-800 font-semibold">{po.referenceId}</strong></span>
                      <button
                        onClick={() => handleCopyText(po.referenceId, 'UTR reference')}
                        className="text-[9px] uppercase font-extrabold text-green-900 border border-green-200 px-2 py-0.5 rounded bg-white cursor-pointer hover:bg-green-100/50"
                      >
                        Copy Reference
                      </button>
                    </div>
                  )}

                </div>

                {/* Moderate CTA */}
                {po.status === 'pending' && (
                  <div className="flex gap-3 pt-4 border-t border-gray-50 mt-4">
                    <button
                      disabled={actionLoadingId === po._id}
                      onClick={() => handleReject(po._id)}
                      className="flex-1 py-2 border border-red-200 hover:bg-red-50 text-red-650 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject Request
                    </button>
                    <button
                      disabled={actionLoadingId === po._id}
                      onClick={() => setSelectedPayout(po)}
                      className="flex-1 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-55"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Approve Settlement
                    </button>
                  </div>
                )}

              </div>
            ))}
          </div>

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center bg-white border border-gray-100 rounded-xl p-4 shadow-sm text-xs font-bold text-slate-500">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-40 cursor-pointer transition-colors"
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-40 cursor-pointer transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Approval dialog (collect referenceId) */}
      {selectedPayout && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form 
            onSubmit={handleApproveSubmit}
            className="bg-white rounded-3xl border border-pink-100 max-w-md w-full p-6 shadow-2xl space-y-5 animate-fade-in text-left text-xs font-medium"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="text-xs font-bold text-slate-800">Confirm Bank Transfer</h3>
              <button 
                type="button"
                onClick={() => { setSelectedPayout(null); setReferenceId(''); }} 
                className="text-gray-400 hover:text-gray-650 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="p-3.5 bg-yellow-50 text-yellow-800 rounded-xl flex gap-2.5 items-start text-xs border border-yellow-100 shadow-sm leading-relaxed">
              <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0" />
              <div>
                <strong className="font-bold">Manual Settlement Required!</strong>
                <p className="text-[10px] text-yellow-600 mt-0.5 font-medium">
                  Please execute a bank transfer of <strong className="text-yellow-800 font-bold">{formatPrice(selectedPayout.amount)}</strong> using the beneficiary details. Once sent, register the transaction reference/UTR code below.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600">Bank Reference / UTR Number</label>
              <input
                type="text"
                placeholder="E.g., UTR128793781298"
                required
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-pink-500"
              />
              <span className="text-[10px] text-slate-400 font-semibold leading-normal block">
                This transaction ID will be shared with the seller as proof of settlement.
              </span>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-gray-50">
              <button
                type="button"
                onClick={() => { setSelectedPayout(null); setReferenceId(''); }}
                className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoadingId === selectedPayout._id}
                className="px-5 py-2 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-xl shadow-md hover:opacity-95 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {actionLoadingId === selectedPayout._id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  'Mark as Settled'
                )}
              </button>
            </div>

          </form>
        </div>
      )}

    </div>
  );
}
