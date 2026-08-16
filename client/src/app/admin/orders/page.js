'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice, formatDate } from '../../../utils/format';
import { 
  Package, 
  MapPin, 
  User, 
  ShieldCheck, 
  DollarSign, 
  Calendar, 
  ArrowLeft, 
  Loader2, 
  CreditCard,
  Percent,
  Search,
  ChevronRight,
  TrendingUp,
  Clock,
  Edit2
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function AdminOrdersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Core state
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  // Search & Filter controls
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Lazy loaded detail drawer state
  const [selectedDetailId, setSelectedDetailId] = useState(null);
  const [detailsOrder, setDetailsOrder] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Drawer status edit state
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [editPaymentStatus, setEditPaymentStatus] = useState('');
  const [editOrderStatus, setEditOrderStatus] = useState('');

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 450);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch paginated orders list
  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: debouncedSearch,
        paymentStatus: paymentStatusFilter,
        orderStatus: orderStatusFilter,
        sort
      };
      const { data } = await api.get('/admin/orders', { params });
      setOrders(data.orders || []);
      setTotalPages(data.pages || 1);
    } catch (error) {
      console.error('Error fetching admin orders:', error);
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
      fetchOrders();
    }
  }, [session, status, page, debouncedSearch, paymentStatusFilter, orderStatusFilter, sort]);

  // Lazy load order details
  useEffect(() => {
    if (!selectedDetailId) {
      setDetailsOrder(null);
      setIsEditingStatus(false);
      return;
    }
    const fetchOrderDetails = async () => {
      try {
        setDetailsLoading(true);
        const { data } = await api.get(`/admin/orders/${selectedDetailId}`);
        setDetailsOrder(data);
      } catch (err) {
        console.error('Error fetching order details:', err);
        alert('Failed to load order details.');
      } finally {
        setDetailsLoading(false);
      }
    };
    fetchOrderDetails();
  }, [selectedDetailId]);

  // Initialize edit inputs when detailsOrder loads
  useEffect(() => {
    if (detailsOrder) {
      setEditPaymentStatus(detailsOrder.paymentStatus);
      setEditOrderStatus(detailsOrder.items?.[0]?.orderStatus || 'pending');
    }
  }, [detailsOrder]);

  // Update order/fulfillment status
  const handleUpdateStatus = async (orderId, updates) => {
    try {
      setUpdatingOrderId(orderId);
      await api.put(`/admin/orders/${orderId}/status`, updates);
      fetchOrders();
      // Reload drawer details
      const { data } = await api.get(`/admin/orders/${orderId}`);
      setDetailsOrder(data);
      setIsEditingStatus(false);
      alert('Order status updated successfully.');
    } catch (error) {
      console.error('Error updating order status:', error);
      alert('Failed to update order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (status === 'loading') {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  return (
    <div className="w-full p-0 space-y-6 text-left font-sans">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
          Global Order Management Dashboard
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Perform server-side order searching, state tracking, and payment validation
        </p>
      </div>

      {/* Filter and search controls row (direct screen layout) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Search bar */}
        <div className="lg:col-span-2">
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Search Orders</label>
          <input
            type="text"
            placeholder="Search by Order ID, customer, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs font-medium border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500"
          />
        </div>

        {/* Payment Status Filter */}
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Payment Status</label>
          <select
            value={paymentStatusFilter}
            onChange={(e) => { setPaymentStatusFilter(e.target.value); setPage(1); }}
            className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
          >
            <option value="all">All Payments</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {/* Order Status Filter */}
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Fulfillment Status</label>
          <select
            value={orderStatusFilter}
            onChange={(e) => { setOrderStatusFilter(e.target.value); setPage(1); }}
            className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
          >
            <option value="all">All Fulfillments</option>
            <option value="pending_payment">Pending Payment</option>
            <option value="paid">Paid</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="packed">Packed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
            <option value="returned">Returned</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        {/* Sorting */}
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Sort order</label>
          <select
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
            className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="amountDesc">Total: High to Low</option>
            <option value="amountAsc">Total: Low to High</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center w-full space-y-3.5">
          <div className="w-16 h-16 bg-gray-50 text-slate-400 rounded-full flex items-center justify-center shadow-sm">
            <Package className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">No platform orders found</h3>
            <p className="text-xs text-slate-400">
              No matching orders in the platform order database query.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Orders tabular layout view */}
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/10 border-b border-gray-100 font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
                    <th className="p-4 pl-6">Preview</th>
                    <th className="p-4">Order ID &amp; Date</th>
                    <th className="p-4">Customer Info</th>
                    <th className="p-4">Total Amount</th>
                    <th className="p-4">Payment Status</th>
                    <th className="p-4">Fulfillment Status</th>
                    <th className="p-4 pr-6 text-center">Fulfill Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-slate-650 font-medium">
                  {orders.map((order) => {
                    const firstImage = order.items?.[0]?.images?.[0] || order.items?.[0]?.product?.images?.[0];
                    return (
                      <tr key={order._id} className="hover:bg-gray-50/20 transition-colors">
                        
                        {/* Preview Image */}
                        <td className="p-4 pl-6">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-50 border border-gray-100 flex-shrink-0">
                            {firstImage ? (
                              <img src={firstImage} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400">
                                <Package className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Order ID & Date */}
                        <td className="p-4 space-y-0.5">
                          <span className="font-bold text-slate-800 block text-[10px] uppercase font-mono">
                            {order._id.substring(12).toUpperCase()}
                          </span>
                          <span className="text-[9px] text-slate-400 block font-mono select-all" title={order._id}>
                            ({order._id})
                          </span>
                          <span className="text-[10px] text-slate-400 block font-semibold">
                            {formatDate(order.createdAt)}
                          </span>
                        </td>

                        {/* Customer Info */}
                        <td className="p-4 space-y-0.5">
                          <span className="text-slate-800 font-bold block">{order.shippingAddress?.name}</span>
                          <span className="text-[10px] text-slate-405 block font-mono select-all">{order.shippingAddress?.phone}</span>
                          <span className="text-[9px] text-slate-400 block font-mono select-all">{order.user?.email}</span>
                        </td>

                        {/* Total Price */}
                        <td className="p-4 font-extrabold text-pink-600">
                          {formatPrice(order.totalAmount)}
                        </td>

                        {/* Static Payment status badge */}
                        <td className="p-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase inline-block border ${
                            order.paymentStatus === 'paid'
                              ? 'bg-green-50 text-green-700 border-green-100'
                              : order.paymentStatus === 'failed'
                              ? 'bg-red-50 text-red-700 border-red-100'
                              : 'bg-amber-50 text-amber-700 border-amber-105'
                          }`}>
                            {order.paymentStatus}
                          </span>
                        </td>

                        {/* Static Fulfillment Status badge */}
                        <td className="p-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase inline-block border ${
                            order.items?.[0]?.orderStatus === 'delivered'
                              ? 'bg-green-50 text-green-700 border-green-100'
                              : order.items?.[0]?.orderStatus === 'cancelled'
                              ? 'bg-red-50 text-red-700 border-red-100'
                              : 'bg-indigo-50 text-indigo-705 border-indigo-100'
                          }`}>
                            {order.items?.[0]?.orderStatus || 'pending'}
                          </span>
                        </td>

                        {/* Action View details */}
                        <td className="p-4 pr-6 text-center">
                          <button
                            onClick={() => setSelectedDetailId(order._id)}
                            className="px-2.5 py-1.5 border border-pink-200 text-pink-650 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-pink-50 transition-colors"
                          >
                            View Details
                          </button>
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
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

      {/* Order Detail Drawer (Slide-in sheet from right to left) */}
      {selectedDetailId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div 
            onClick={() => setSelectedDetailId(null)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300"
          />

          {/* Drawer container */}
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-slide-in border-l border-gray-150 p-6 overflow-y-auto text-left">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-800">Order Detailed Audit</h3>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5">Global transaction audit overview</p>
              </div>
              <button 
                onClick={() => setSelectedDetailId(null)}
                className="text-gray-400 hover:text-gray-650 font-bold text-xl cursor-pointer p-1"
              >
                &times;
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex justify-center items-center py-20 flex-grow">
                <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
              </div>
            ) : detailsOrder ? (
              <div className="space-y-6 flex-grow pb-10 text-xs">
                {/* General Stats */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <TrendingUp className="h-4 w-4" />
                    Transaction Overview
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Order ID</span>
                      <strong className="text-slate-700 font-mono block select-all truncate text-[10px] font-medium mt-0.5" title={detailsOrder._id}>{detailsOrder._id}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Total Charges</span>
                      <strong className="text-pink-605 block font-bold text-sm mt-0.5">{formatPrice(detailsOrder.totalAmount)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Shipping Price</span>
                      <strong className="text-slate-800 block mt-0.5">{formatPrice(detailsOrder.shippingPrice)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Ordered Date</span>
                      <strong className="text-slate-800 block mt-0.5">{formatDate(detailsOrder.createdAt)}</strong>
                    </div>
                  </div>
                </div>

                {/* Status Section inside drawer */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                    <span className="flex items-center gap-2 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                      <CreditCard className="h-4 w-4" />
                      Status Configuration
                    </span>
                    {!isEditingStatus && (
                      <button
                        onClick={() => setIsEditingStatus(true)}
                        className="text-pink-650 hover:text-pink-850 font-extrabold flex items-center gap-1 cursor-pointer text-[10px]"
                      >
                        <Edit2 className="h-3 w-3" />
                        Edit Status
                      </button>
                    )}
                  </div>

                  {isEditingStatus ? (
                    <div className="p-4 bg-slate-50 border border-gray-200 rounded-xl space-y-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Payment Status</label>
                        <select
                          value={editPaymentStatus}
                          onChange={(e) => setEditPaymentStatus(e.target.value)}
                          className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-750 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="failed">Failed</option>
                        </select>
                      </div>

                      <div className="space-y-1 pt-1.5">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Fulfillment Status</label>
                        <select
                          value={editOrderStatus}
                          onChange={(e) => setEditOrderStatus(e.target.value)}
                          className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-750 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div className="flex gap-2 justify-end pt-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingStatus(false)}
                          className="px-3 py-1.5 border border-gray-300 rounded-lg font-bold text-slate-505 hover:bg-white text-[10px] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={updatingOrderId === detailsOrder._id}
                          onClick={() => handleUpdateStatus(detailsOrder._id, {
                            paymentStatus: editPaymentStatus,
                            orderStatus: editOrderStatus
                          })}
                          className="px-3.5 py-1.5 bg-pink-650 text-white rounded-lg font-bold text-[10px] hover:bg-pink-700 cursor-pointer flex items-center gap-1"
                        >
                          {updatingOrderId === detailsOrder._id ? (
                            <Loader2 className="h-3 w-3 animate-spin text-white" />
                          ) : (
                            'Save Changes'
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                      <div>
                        <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Payment Status</span>
                        <strong className={`block uppercase ${detailsOrder.paymentStatus === 'paid' ? 'text-green-600' : 'text-amber-500'} mt-0.5`}>
                          {detailsOrder.paymentStatus}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Fulfillment Status</span>
                        <strong className="text-indigo-650 block uppercase mt-0.5 font-bold">
                          {detailsOrder.items?.[0]?.orderStatus || 'pending'}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>

                {/* Customer Account Info */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <User className="h-4 w-4" />
                    Customer Information
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Customer Account</span>
                      <strong className="text-slate-800 block text-xs font-semibold mt-0.5">{detailsOrder.user?.name || 'Guest User'}</strong>
                      <span className="text-[9px] text-slate-400 block font-mono mt-0.5">{detailsOrder.user?.email}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Registered Phone</span>
                      <strong className="text-slate-800 block font-mono mt-0.5">{detailsOrder.user?.phoneNumber || 'Not Specified'}</strong>
                    </div>
                  </div>
                </div>

                {/* Shipping address info */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <MapPin className="h-4 w-4" />
                    Delivery Destination Address
                  </div>
                  <div className="bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 space-y-2 font-medium">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Recipient Name</span>
                      <strong className="text-slate-800 font-bold">{detailsOrder.shippingAddress?.name}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Phone Contact</span>
                      <strong className="text-slate-850 font-bold font-mono">{detailsOrder.shippingAddress?.phone}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Street &amp; Region</span>
                      <p className="text-slate-700 font-semibold mt-0.5">
                        {detailsOrder.shippingAddress?.street}, {detailsOrder.shippingAddress?.city}, {detailsOrder.shippingAddress?.state} - {detailsOrder.shippingAddress?.zipCode}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment Audit */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <CreditCard className="h-4 w-4" />
                    Payment Details &amp; Gateway Audit
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Payment Method</span>
                      <strong className="text-slate-800 uppercase block mt-0.5">{detailsOrder.paymentMethod}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Payment Status</span>
                      <strong className={`block uppercase ${detailsOrder.paymentStatus === 'paid' ? 'text-green-600' : 'text-amber-500'} mt-0.5`}>
                        {detailsOrder.paymentStatus}
                      </strong>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Razorpay Order ID</span>
                      <span className="text-slate-700 font-mono select-all truncate block mt-0.5">{detailsOrder.paymentDetails?.razorpayOrderId || 'N/A'}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Razorpay Payment ID</span>
                      <span className="text-slate-700 font-mono select-all truncate block mt-0.5">{detailsOrder.paymentDetails?.razorpayPaymentId || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Ordered Items details */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <Package className="h-4 w-4" />
                    Ordered Items List
                  </div>
                  <div className="space-y-3 font-medium">
                    {detailsOrder.items?.map((item, idx) => (
                      <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                        <div className="flex gap-3 items-center">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 border border-gray-155 flex-shrink-0">
                            <img src={item.images?.[0]} alt="" className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-grow min-w-0">
                            <h5 className="text-xs font-bold text-slate-800 truncate leading-snug">{item.name}</h5>
                            <span className="text-[10px] text-slate-450 block font-semibold mt-0.5">
                              Price: {formatPrice(item.price)} • Qty: {item.quantity} • Subtotal: {formatPrice(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>

                        {/* Status timeline details */}
                        <div className="flex justify-between items-center text-[10px] pt-1.5 border-t border-gray-100">
                          <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Fulfillment Status</span>
                          <span className="text-indigo-655 font-black uppercase text-[9px]">{item.orderStatus}</span>
                        </div>

                        {/* Seller profile info */}
                        <div className="text-[9px] text-slate-400 font-semibold flex justify-between items-center pt-0.5">
                          <span>Vendor: <strong className="text-slate-600">{item.seller?.name || 'Store'}</strong></span>
                          <span>{item.seller?.email}</span>
                        </div>

                        {/* Customizations values */}
                        {item.customizationValues?.length > 0 && (
                          <div className="p-2 bg-white rounded-lg border border-gray-100 text-[10px] text-slate-600 space-y-1">
                            <div className="font-bold text-[8px] text-pink-600 uppercase tracking-wider">Customizations</div>
                            {item.customizationValues.map((val, vidx) => (
                              <div key={vidx} className="flex justify-between font-semibold">
                                <span className="text-slate-400">{val.fieldName}</span>
                                <span className="text-slate-700">{val.value}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-slate-400 font-bold">Order detail query returned null.</div>
            )}

            {/* Footer action close */}
            <div className="border-t border-gray-100 pt-4">
              <button 
                onClick={() => setSelectedDetailId(null)}
                className="w-full py-2.5 border border-gray-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-gray-50 cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
