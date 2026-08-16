'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice, formatDate } from '../../../utils/format';
import { 
  Home,
  Download,
  ChevronDown,
  ChevronRight,
  Calendar,
  CreditCard,
  MoreVertical,
  Loader2,
  AlertCircle,
  Plus,
  Wallet,
  ArrowUpRight
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function SellerPayoutsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [balance, setBalance] = useState({
    availableBalance: 0,
    pendingBalance: 0,
    withdrawnBalance: 0,
  });
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestLoading, setRequestLoading] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);

  // Form State
  const [amount, setAmount] = useState('');
  const [holderName, setHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  const fetchPaymentDetails = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/seller/payouts');
      setBalance(data.balance || { availableBalance: 0, pendingBalance: 0, withdrawnBalance: 0 });
      setPayouts(data.requests || []);
    } catch (error) {
      console.error('Error fetching payments details:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/seller/login');
      return;
    }

    if (session && session.user.role !== 'seller') {
      router.push('/');
      return;
    }

    if (status === 'authenticated') {
      fetchPaymentDetails();
    }
  }, [session, status]);

  const handleRequestPayout = async (e) => {
    e.preventDefault();
    const reqAmount = Number(amount);
    
    if (isNaN(reqAmount) || reqAmount <= 0) {
      alert('Please enter a valid amount.');
      return;
    }

    if (reqAmount > balance.availableBalance) {
      alert('Insufficient available balance to withdraw.');
      return;
    }

    try {
      setRequestLoading(true);
      await api.post('/seller/payouts/request', {
        amount: reqAmount,
        bankDetails: {
          holderName,
          bankName,
          accountNo,
          ifscCode,
        }
      });

      // Clear Form
      setAmount('');
      setHolderName('');
      setBankName('');
      setAccountNo('');
      setIfscCode('');
      setShowRequestModal(false);
      
      // Refresh Balance and Transactions
      await fetchPaymentDetails();
      alert('Payout request submitted successfully.');
    } catch (error) {
      console.error('Error requesting payout:', error);
      alert(error.response?.data?.message || 'Failed to submit payout request.');
    } finally {
      setRequestLoading(false);
    }
  };

  const handleExportPDF = () => {
    if (payouts.length === 0) {
      alert('No payout transactions available to export.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Evrly_Payouts_${today}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #1e293b; }
            h1 { font-size: 24px; font-weight: 800; color: #ec4899; margin-bottom: 5px; }
            p { font-size: 12px; color: #64748b; margin-top: 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 30px; font-size: 12px; }
            th { text-align: left; padding: 12px 10px; border-bottom: 2px solid #f1f5f9; color: #475569; font-weight: 700; text-transform: uppercase; }
            td { padding: 12px 10px; border-bottom: 1px solid #f1f5f9; }
            .approved { color: #16a34a; font-weight: 700; }
            .pending { color: #d97706; font-weight: 700; }
            .rejected { color: #dc2626; font-weight: 700; }
            .footer { margin-top: 50px; font-size: 10px; color: #94a3b8; text-align: center; }
          </style>
        </head>
        <body>
          <h1>Evrly Partner Payout Report</h1>
          <p>Generated on ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Transaction ID</th>
                <th>Amount</th>
                <th>Bank Details</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${payouts.map(po => `
                <tr>
                  <td>${new Date(po.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                  <td>PO-${po._id.substring(19).toUpperCase()}</td>
                  <td>₹${po.amount.toLocaleString('en-IN')}</td>
                  <td>${po.bankDetails?.bankName || ''} - •••• ${po.bankDetails?.accountNo?.slice(-4) || ''}</td>
                  <td><span class="${po.status}">${po.status === 'approved' ? 'Paid' : po.status === 'rejected' ? 'Failed' : 'Scheduled'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="footer">
            Evrly Customized GiftStore Partner Workspace · Confidential Document
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() { window.close(); };
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Calculate next payout date (next Friday)
  const nextFridayStr = React.useMemo(() => {
    const today = new Date();
    const resultDate = new Date(today);
    resultDate.setDate(today.getDate() + (7 + 5 - today.getDay()) % 7);
    if (today.getDay() === 5) {
      resultDate.setDate(today.getDate() + 7); // next Friday if today is Friday
    }
    return resultDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }, []);

  if (status === 'loading' || loading) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  return (
    <div className="w-full p-8 space-y-6 text-left bg-white min-h-screen">
      
      {/* ── Top Navigation / Breadcrumbs & Actions ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
          <Home className="h-3.5 w-3.5" />
          <span>Home</span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button 
            onClick={handleExportPDF}
            className="h-8 px-3.5 border border-gray-200 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-gray-400" />
            Export
          </button>
          
          <button 
            onClick={() => setShowRequestModal(true)}
            className="h-8 px-4 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Request Payout
          </button>

          <button 
            onClick={() => router.push('/seller/settings')}
            className="h-8 px-3.5 border border-gray-200 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-700 cursor-pointer"
          >
            Payout Settings
          </button>
        </div>
      </div>

      {/* ── Title block ── */}
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Payouts</h1>
          <p className="text-xs text-gray-500">
            Next payout in 3 days • Paid every Friday
          </p>
        </div>

        <div className="relative">
          <select className="h-8 pl-3 pr-8 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-xs font-semibold focus:outline-none cursor-pointer appearance-none">
            <option>Weekly</option>
          </select>
          <ChevronDown className="absolute right-2.5 top-2.5 h-3 w-3 text-white pointer-events-none" />
        </div>
      </div>

      {/* ── Payout Summary Cards (Row of 3, Stripe style) ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Next Payout Card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs flex flex-col justify-between h-[125px]">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5 text-gray-400">
              <Calendar className="h-4 w-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Next payout</span>
            </div>
            <span className="text-[9px] font-bold text-pink-600 bg-pink-50 px-2 py-0.5 rounded-full">{nextFridayStr}</span>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900">{formatPrice(balance.availableBalance)}</h3>
            <span className="text-[10px] text-gray-455 mt-1 block font-semibold">{payouts.length} transactions this week</span>
          </div>
        </div>

        {/* Available Balance Card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs flex flex-col justify-between h-[125px]">
          <div className="flex items-center gap-1.5 text-gray-400">
            <Wallet className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Available balance</span>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900">{formatPrice(balance.availableBalance)}</h3>
            <span className="text-[10px] text-gray-455 mt-1 block font-semibold">Updates daily • in your balance</span>
          </div>
        </div>

        {/* Paid Out Card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs flex flex-col justify-between h-[125px]">
          <div className="flex items-center gap-1.5 text-gray-400">
            <ArrowUpRight className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Paid out • Aug</span>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900">{formatPrice(balance.withdrawnBalance)}</h3>
            <span className="text-[10px] text-emerald-600 font-bold mt-1 inline-flex items-center gap-0.5">
              <span>↗</span> 12% vs July
            </span>
          </div>
        </div>

      </div>

      {/* ── Payout History & Payout Account Detail split ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-3">
        
        {/* Left Block: Payout History (col-span-8) */}
        <div className="lg:col-span-8 bg-white border border-gray-100 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex justify-between items-center pb-2">
            <span className="text-sm font-semibold text-gray-900">Payout history</span>
            <button className="text-xs font-semibold text-pink-650 hover:underline">View Statements</button>
          </div>

          {payouts.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-400 font-medium">
              No payout transactions recorded. Request a payout settlement to begin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-slate-50/10 text-gray-400 font-semibold text-[10px] tracking-wider uppercase">
                    <th className="py-3 px-4">DATE</th>
                    <th className="py-3 px-4">PAYOUT</th>
                    <th className="py-3 px-4">NET AMOUNT</th>
                    <th className="py-3 px-4">METHOD</th>
                    <th className="py-3 px-4">STATUS</th>
                    <th className="py-3 px-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-650 font-semibold">
                  {payouts.map((po) => (
                    <tr key={po._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 text-gray-900 font-bold">
                        {new Date(po.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="py-3.5 px-4 text-gray-400">
                        PO-{po._id.substring(19).toUpperCase()}
                      </td>
                      <td className="py-3.5 px-4 text-gray-900 font-bold">
                        {formatPrice(po.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-gray-455">
                        {po.bankDetails?.bankName || ''} - •••• {po.bankDetails?.accountNo?.slice(-4) || ''}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                          po.status === 'approved'
                            ? 'bg-green-50 text-green-700'
                            : po.status === 'rejected'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            po.status === 'approved' ? 'bg-green-500' : po.status === 'rejected' ? 'bg-red-500' : 'bg-amber-500'
                          }`} />
                          <span className="capitalize">{po.status === 'approved' ? 'Paid' : po.status === 'rejected' ? 'Failed' : 'Scheduled'}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-2 text-right">
                        <ChevronRight className="h-4 w-4 text-gray-300" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Block: Payout Details & Card capsule (col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Card 1: Next Payout Details summary */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-gray-800">Next payout</span>
              <MoreVertical className="h-4 w-4 text-gray-400 cursor-pointer" />
            </div>

            <div>
              <h3 className="text-2xl font-bold text-gray-900">{formatPrice(balance.availableBalance)}</h3>
              <p className="text-[10px] text-gray-400 font-semibold mt-1">Scheduled for Friday, {nextFridayStr}</p>
            </div>

            {/* Calculations lines */}
            <div className="space-y-2 pt-2 border-t border-gray-50 text-[10px] font-bold text-gray-550">
              <div className="flex justify-between">
                <span>Gross sales</span>
                <span className="text-gray-800">{formatPrice(balance.availableBalance * 1.025)}</span>
              </div>
              <div className="flex justify-between">
                <span>Platform fee (2.4%)</span>
                <span className="text-red-500">-{formatPrice(balance.availableBalance * 0.024)}</span>
              </div>
              <div className="flex justify-between">
                <span>Transaction fees</span>
                <span className="text-red-500">-$13.00</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-50 text-xs text-gray-900">
                <span>Net payout</span>
                <span className="font-extrabold">{formatPrice(balance.availableBalance)}</span>
              </div>
            </div>

            <button 
              onClick={() => setShowRequestModal(true)}
              className="w-full py-2 bg-pink-650 hover:bg-pink-700 text-white rounded-xl text-[10px] font-bold cursor-pointer transition-colors"
            >
              View schedule
            </button>
          </div>

          {/* Card 2: Payout account Card view */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-gray-800">Payout account</span>
              {payouts.length > 0 && (
                <button onClick={() => setShowRequestModal(true)} className="text-[10px] font-bold text-pink-650 hover:underline">Change</button>
              )}
            </div>

            {payouts.length > 0 ? (
              /* Bank Card Graphic */
              <div className="bg-gradient-to-r from-[#db2777] to-[#ec4899] rounded-xl p-4.5 text-white h-[105px] flex flex-col justify-between shadow-sm relative">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] font-bold tracking-wider">{payouts[0].bankDetails?.bankName}</span>
                  <span className="text-[7px] bg-white/20 px-1.5 py-0.5 rounded font-black uppercase">Default</span>
                </div>

                <div className="flex justify-between items-end">
                  {/* Chip graphic */}
                  <div className="w-6 h-5 bg-yellow-400/80 rounded opacity-90" />
                  <span className="text-[10px] tracking-widest font-bold">•••• {payouts[0].bankDetails?.accountNo?.slice(-4)}</span>
                </div>
              </div>
            ) : (
              /* No Bank Account Added State */
              <div className="border border-dashed border-slate-200 rounded-xl p-5 text-center space-y-3 bg-slate-50/50 flex flex-col items-center justify-center h-[105px]">
                <p className="text-[10px] text-gray-400 font-bold leading-none">No account added yet</p>
                <button
                  type="button"
                  onClick={() => setShowRequestModal(true)}
                  className="h-7 px-3 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1"
                >
                  <Plus className="h-3 w-3 text-white" />
                  Add Account
                </button>
              </div>
            )}

          </div>

        </div>

      </div>

      {/* ── Request Settlement Modal Form ── */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form 
            onSubmit={handleRequestPayout}
            className="bg-white rounded-2xl border border-gray-155 max-w-md w-full p-6 shadow-2xl space-y-5 text-left animate-fade-in-down"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="text-sm font-semibold text-gray-800">Request Bank Settlement</h3>
              <button 
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="text-gray-400 hover:text-gray-600 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-pink-50 border border-pink-100 text-pink-700 rounded-xl text-[10px] font-bold flex justify-between">
                <span>Available for transfer:</span>
                <span>{formatPrice(balance.availableBalance)}</span>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-600">Withdrawal Amount (INR)</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={balance.availableBalance}
                  placeholder="E.g., 5000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-600">Account Holder Name</label>
                <input
                  type="text"
                  required
                  placeholder="As per bank passbook"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-600">Bank Name</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., HDFC Bank"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-650">Bank Account Number</label>
                <input
                  type="password"
                  required
                  placeholder="Enter account number"
                  value={accountNo}
                  onChange={(e) => setAccountNo(e.target.value)}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-655">IFSC Code</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., HDFC0000123"
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value)}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-bold text-gray-550 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={requestLoading || balance.availableBalance <= 0}
                className="px-5 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                {requestLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                    Processing...
                  </>
                ) : (
                  'Request Settlement'
                )}
              </button>
            </div>

          </form>
        </div>
      )}

    </div>
  );
}
