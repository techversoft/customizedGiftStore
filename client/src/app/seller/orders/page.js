'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice, formatDate } from '../../../utils/format';
import { 
  Package, 
  Wand2, 
  Loader2,
  ChevronDown,
  ChevronUp,
  Search,
  Download,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Info,
  ArrowUpDown,
  Plus,
  Sliders,
  MoreVertical,
  AlertCircle
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function SellerOrdersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingItemId, setUpdatingItemId] = useState(null);
  
  // Search, Filter & Expandable UI States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [isApproved, setIsApproved] = useState(true);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/seller/orders');
      setOrders(data || []);
      setIsApproved(true);
    } catch (error) {
      console.error('Error fetching seller orders:', error);
      if (error.response?.status === 403) {
        setIsApproved(false);
        setOrders([]);
      }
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
      fetchOrders();
    }
  }, [session, status]);

  const handleStatusChange = async (orderId, productId, newStatus) => {
    try {
      setUpdatingItemId(`${orderId}_${productId}`);
      
      // Update item status in the backend
      await api.put(`/seller/orders/${orderId}/item/${productId}`, {
        status: newStatus,
      });

      // Refresh orders list
      const { data } = await api.get('/seller/orders');
      setOrders(data || []);
    } catch (error) {
      console.error('Error changing order item status:', error);
      alert('Could not update status. Please try again.');
    } finally {
      setUpdatingItemId(null);
    }
  };

  const toggleRow = (orderId) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
    } else {
      setExpandedOrderId(orderId);
    }
  };

  // ── Calculated Date Range (Jan 10, 2025 - Jan 16, 2025 style) ──
  const dateRangeStr = React.useMemo(() => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - 6);
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} - ${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }, []);

  // ── Client-side Filtering Logic ──
  const filteredOrders = React.useMemo(() => {
    return orders.filter(order => {
      // Status match
      let statusMatch = true;
      if (statusFilter !== 'all') {
        statusMatch = order.items.some(item => item.orderStatus === statusFilter);
      }

      // Search match (Order ID, Customer Name, or Product Name)
      let searchMatch = true;
      if (searchTerm.trim() !== '') {
        const term = searchTerm.toLowerCase();
        const shortOrderId = order._id.substring(18).toLowerCase();
        const customerName = order.user?.name?.toLowerCase() || '';
        const hasProductName = order.items.some(item => item.name?.toLowerCase().includes(term));
        searchMatch = shortOrderId.includes(term) || customerName.includes(term) || hasProductName;
      }

      return statusMatch && searchMatch;
    });
  }, [orders, searchTerm, statusFilter]);

  // ── Calculated KPI Stats (Image 2 Style - Dynamic based on filteredOrders) ──
  const statsCalc = React.useMemo(() => {
    const totalSales = filteredOrders.reduce((sum, order) => {
      const orderTotal = order.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
      return sum + orderTotal;
    }, 0);

    const totalOrders = filteredOrders.length;

    const uniqueCustomers = new Set(filteredOrders.map(o => o.user?.email).filter(Boolean)).size;

    const pendingOrdersCount = filteredOrders.filter(order => 
      order.items.some(item => ['pending', 'processing', 'packed', 'shipped'].includes(item.orderStatus))
    ).length;

    const avgOrderValue = totalOrders > 0 ? (totalSales / totalOrders) : 0;

    return {
      totalSales,
      totalOrders,
      uniqueCustomers,
      pendingOrdersCount,
      avgOrderValue
    };
  }, [filteredOrders]);

  if (status === 'loading' || loading) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  return (
    <div className="w-full p-8 space-y-6 text-left bg-white min-h-screen">
      
      {/* Header Title block */}
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Orders</h1>
        <p className="text-xs text-gray-500">
          Manage and track all customer orders here.
        </p>
      </div>

      {/* Moderation approval alert if not verified */}
      {!isApproved && (
        <div className="p-4 bg-amber-50/60 border border-amber-100 text-amber-800 rounded-2xl flex gap-3 items-start shadow-xs">
          <AlertCircle className="h-4.5 w-4.5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5 text-xs">
            <h4 className="font-bold text-amber-850">Shop Verification Pending Approval</h4>
            <p className="text-[10px] text-amber-600 leading-normal font-semibold">
              Your vendor application is submitted and is being verified by Admin moderators. You cannot manage customer orders until your shop and products are approved.
            </p>
          </div>
        </div>
      )}

      {/* KPI Stats cards (Row of 5, Image 2 style) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        
        {/* Total Sales */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-xs flex flex-col justify-between h-[110px]">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-[11px] font-medium text-gray-550 uppercase tracking-wider">Total Sales</span>
            <Info className="h-3.5 w-3.5 text-gray-300" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mt-1">{formatPrice(statsCalc.totalSales)}</h3>
          <span className="text-[11px] font-medium flex items-center gap-1 mt-2">
            <span className="text-green-600 flex items-center gap-0.5 font-semibold">
              <span>↗</span> 2.4%
            </span>
            <span className="text-gray-450 font-normal">vs last month</span>
          </span>
        </div>

        {/* New Orders */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-xs flex flex-col justify-between h-[110px]">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-[11px] font-medium text-gray-550 uppercase tracking-wider">New Orders</span>
            <Info className="h-3.5 w-3.5 text-gray-300" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mt-1">{statsCalc.totalOrders}</h3>
          <span className="text-[11px] font-medium flex items-center gap-1 mt-2">
            <span className="text-green-600 flex items-center gap-0.5 font-semibold">
              <span>↗</span> 2.4%
            </span>
            <span className="text-gray-450 font-normal">vs last month</span>
          </span>
        </div>

        {/* New Customers */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-xs flex flex-col justify-between h-[110px]">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-[11px] font-medium text-gray-550 uppercase tracking-wider">New Customers</span>
            <Info className="h-3.5 w-3.5 text-gray-300" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mt-1">{statsCalc.uniqueCustomers}</h3>
          <span className="text-[11px] font-medium flex items-center gap-1 mt-2">
            <span className="text-green-600 flex items-center gap-0.5 font-semibold">
              <span>↗</span> 2.4%
            </span>
            <span className="text-gray-450 font-normal">vs last month</span>
          </span>
        </div>

        {/* Pending Orders */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-xs flex flex-col justify-between h-[110px]">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-[11px] font-medium text-gray-550 uppercase tracking-wider">Pending Orders</span>
            <Info className="h-3.5 w-3.5 text-gray-300" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mt-1">{statsCalc.pendingOrdersCount}</h3>
          <span className="text-[11px] font-medium flex items-center gap-1 mt-2">
            <span className="text-green-600 flex items-center gap-0.5 font-semibold">
              <span>↗</span> 4.2%
            </span>
            <span className="text-gray-450 font-normal">vs last month</span>
          </span>
        </div>

        {/* Avg. Order Value */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-xs flex flex-col justify-between h-[110px]">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-[11px] font-medium text-gray-555 uppercase tracking-wider">Avg. Order Value</span>
            <Info className="h-3.5 w-3.5 text-gray-300" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mt-1">{formatPrice(statsCalc.avgOrderValue)}</h3>
          <span className="text-[11px] font-medium flex items-center gap-1 mt-2">
            <span className="text-red-500 flex items-center gap-0.5 font-semibold">
              <span>↘</span> 2.4%
            </span>
            <span className="text-gray-455 font-normal">vs last month</span>
          </span>
        </div>

      </div>

      {/* Main Order List Table container */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-xs overflow-hidden">
        
        {/* Table Filters Bar (Image 2 style) */}
        <div className="p-5 space-y-4 border-b border-gray-100">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-sm font-semibold text-gray-900">Order List</span>
            
            {/* Action button controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button className="h-8 px-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 flex items-center gap-1.5 cursor-pointer">
                <Download className="h-3.5 w-3.5 text-gray-400" />
                Export CSV
              </button>
              <button className="h-8 px-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 flex items-center gap-1.5 cursor-pointer">
                <Plus className="h-3.5 w-3.5 text-gray-400" />
                Saved Views
              </button>

              {/* Date display container */}
              <button className="h-8 px-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 flex items-center gap-1.5 cursor-pointer">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                <span>{dateRangeStr}</span>
              </button>

              {/* Status Selector dropdown */}
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 pl-3 pr-8 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none cursor-pointer appearance-none min-w-[125px]"
                >
                  <option value="all">Order Status</option>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="packed">Packed</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-2.5 h-3 w-3 text-gray-400 pointer-events-none" />
              </div>

              <button className="h-8 px-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 flex items-center gap-1.5 cursor-pointer">
                <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />
                Sorting
              </button>
              
              <button className="h-8 px-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 flex items-center gap-1.5 cursor-pointer">
                <Sliders className="h-3.5 w-3.5 text-gray-400" />
                Filters
              </button>
            </div>
          </div>

          {/* Search Field (Full Width below header line) */}
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search Orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs focus:outline-none transition-all font-semibold rounded-lg border border-gray-200 focus:border-pink-500 focus:ring-1 focus:ring-pink-500"
            />
          </div>

        </div>

        {/* Data Table */}
        {filteredOrders.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Package className="h-10 w-10 text-gray-300 mx-auto" />
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">No matching customer orders</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/20 text-gray-500 font-semibold text-[11px]">
                  <th className="py-3 px-6 w-8 text-center">
                    <input type="checkbox" className="rounded border-gray-300 text-pink-650 focus:ring-pink-500 cursor-pointer w-4 h-4" />
                  </th>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Order Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const mainItem = order.items[0];
                  const totalItemsQty = order.items.reduce((acc, item) => acc + item.quantity, 0);
                  const orderTotalPrice = order.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
                  const isExpanded = expandedOrderId === order._id;

                  return (
                    <React.Fragment key={order._id}>
                      {/* Main Row */}
                      <tr className={`border-b border-gray-100 hover:bg-gray-50/50 transition-colors font-medium text-gray-600 ${isExpanded ? 'bg-gray-50/30' : ''}`}>
                        <td className="py-3.5 px-6 text-center">
                          <input type="checkbox" className="rounded border-gray-300 text-pink-650 focus:ring-pink-500 cursor-pointer w-4 h-4" />
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-gray-900">
                          #{order._id.substring(18).toUpperCase()}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            {mainItem?.images?.[0] && (
                              <div className="w-7 h-7 rounded bg-gray-50 border border-gray-100 flex-shrink-0 overflow-hidden">
                                <img src={mainItem.images[0]} alt="" className="w-full h-full object-cover" />
                              </div>
                            )}
                            <div className="max-w-[180px]">
                              <p className="font-semibold text-gray-900 truncate text-[11px]" title={mainItem?.name}>
                                {mainItem?.name || 'Gifting Product'}
                              </p>
                              {order.items.length > 1 && (
                                <p className="text-[9px] text-pink-650 font-bold">+{order.items.length - 1} other products</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-100 overflow-hidden flex-shrink-0">
                              <img 
                                src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(order.user?.name || 'Customer')}`} 
                                alt="" 
                                className="w-full h-full object-cover" 
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 text-xs leading-none">{order.user?.name || 'Customer'}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">
                                {order.shippingAddress?.city || 'New York'}, {order.shippingAddress?.country || 'USA'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-gray-500">
                          {totalItemsQty} pcs
                        </td>
                        <td className="py-3.5 px-4 font-bold text-gray-900">
                          {formatPrice(orderTotalPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-gray-500">
                          {formatDate(order.createdAt)}
                        </td>
                        
                        {/* Custom status pill badge containing circular status indicator dot */}
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            mainItem?.orderStatus === 'delivered'
                              ? 'bg-green-50 text-green-700'
                              : mainItem?.orderStatus === 'shipped'
                              ? 'bg-blue-50 text-blue-705'
                              : ['processing', 'confirmed'].includes(mainItem?.orderStatus)
                              ? 'bg-pink-50/80 text-pink-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              mainItem?.orderStatus === 'delivered'
                                ? 'bg-green-500'
                                : mainItem?.orderStatus === 'shipped'
                                ? 'bg-blue-550'
                                : ['processing', 'confirmed'].includes(mainItem?.orderStatus)
                                ? 'bg-pink-500'
                                : 'bg-amber-500'
                            }`} />
                            <span className="capitalize">{mainItem?.orderStatus || 'Pending'}</span>
                          </span>
                        </td>
                        
                        {/* Custom payment pill badge containing indicator dot */}
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            order.paymentStatus === 'paid'
                              ? 'bg-green-50 text-green-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              order.paymentStatus === 'paid'
                                ? 'bg-green-500'
                                : 'bg-amber-500'
                            }`} />
                            <span className="capitalize">{order.paymentStatus || 'Paid'}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => toggleRow(order._id)}
                            className="p-1 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-900 transition-colors cursor-pointer"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Details Row */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={10} className="px-8 py-5 bg-slate-50/50 border-b border-gray-100 text-left">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                              
                              {/* Left Side: Order items list & status selectors */}
                              <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                  <Wand2 className="h-4 w-4 text-pink-650" />
                                  <h4 className="text-xs font-black text-pink-655 uppercase tracking-widest">Personalization Parameters</h4>
                                </div>
                                
                                {order.items.map((item, idx) => (
                                  <div key={idx} className="bg-white border border-gray-100 rounded-2xl p-4.5 space-y-3.5 shadow-xs">
                                    <div className="flex justify-between items-start gap-4">
                                      <div className="flex gap-3">
                                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-gray-100 flex-shrink-0 bg-gray-50">
                                          <img src={item.images?.[0]} className="w-full h-full object-cover" />
                                        </div>
                                        <div>
                                          <p className="font-bold text-gray-800 text-xs leading-snug">{item.name}</p>
                                          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Price: {formatPrice(item.price)} • Qty: {item.quantity}</p>
                                        </div>
                                      </div>

                                      {/* Status update controller */}
                                      <div className="flex items-center gap-1.5">
                                        {updatingItemId === `${order._id}_${item.product}` && (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin text-pink-500" />
                                        )}
                                        <select
                                          disabled={updatingItemId === `${order._id}_${item.product}`}
                                          value={item.orderStatus}
                                          onChange={(e) => handleStatusChange(order._id, item.product, e.target.value)}
                                          className="text-[10px] font-black border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-750 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
                                        >
                                          <option value="pending">Pending</option>
                                          <option value="processing">Processing (Customizing)</option>
                                          <option value="packed">Packed</option>
                                          <option value="shipped">Shipped</option>
                                          <option value="delivered">Delivered</option>
                                          <option value="cancelled">Cancelled</option>
                                        </select>
                                      </div>
                                    </div>

                                    {/* Personalization Inputs */}
                                    {item.customizationValues?.length > 0 ? (
                                      <div className="space-y-2 pt-3 border-t border-gray-50 text-[11px]">
                                        {item.customizationValues.map((cv, cvIdx) => (
                                          <div key={cvIdx} className="flex gap-1.5 flex-wrap items-start">
                                            <span className="font-bold text-gray-400">{cv.fieldName}:</span>
                                            {cv.value?.startsWith('http') ? (
                                              <a 
                                                href={cv.value} 
                                                target="_blank" 
                                                rel="noreferrer" 
                                                className="text-pink-650 font-black hover:underline inline-flex items-center gap-1"
                                              >
                                                <Download className="h-3 w-3" />
                                                Download Uploaded File
                                              </a>
                                            ) : (
                                              <span className="font-bold text-gray-700 bg-gray-50 px-2 py-0.5 rounded">{cv.value}</span>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-[10px] text-gray-400 font-semibold pt-2 border-t border-gray-50">
                                        No personalization instructions required for this item.
                                      </p>
                                    )}

                                  </div>
                                ))}

                              </div>

                              {/* Right Side: Shipping destination details */}
                              <div className="space-y-4">
                                <h4 className="text-xs font-black text-pink-655 uppercase tracking-widest">Shipping Destination</h4>
                                <div className="bg-white border border-gray-100 rounded-3xl p-5 space-y-3 shadow-xs text-xs font-semibold text-slate-600">
                                  <p><strong className="text-gray-800">Receiver Name:</strong> {order.shippingAddress?.fullName || 'Customer'}</p>
                                  <p><strong className="text-gray-800">Phone Contact:</strong> {order.shippingAddress?.phone}</p>
                                  <p><strong className="text-gray-800">Address Line 1:</strong> {order.shippingAddress?.addressLine1}</p>
                                  {order.shippingAddress?.addressLine2 && (
                                    <p><strong className="text-gray-800">Address Line 2:</strong> {order.shippingAddress?.addressLine2}</p>
                                  )}
                                  <p><strong className="text-gray-800">Location:</strong> {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.postalCode}</p>
                                  <p><strong className="text-gray-800">Country:</strong> {order.shippingAddress?.country || 'India'}</p>
                                </div>
                              </div>

                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer / Pagination (Image 2 style) */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-gray-100 bg-white">
          <span className="text-xs font-semibold text-gray-550">
            Showing 1-{filteredOrders.length} of {orders.length}
          </span>

          {/* Pagination buttons */}
          <div className="flex items-center gap-1 text-xs">
            <button className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-gray-700 bg-white transition-colors cursor-pointer" title="Previous">
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button className="h-7 w-7 rounded-lg border border-gray-200 bg-white font-bold text-gray-900 flex items-center justify-center">
              1
            </button>
            <button className="h-7 w-7 rounded-lg border border-transparent hover:border-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer">
              2
            </button>
            <button className="h-7 w-7 rounded-lg border border-transparent hover:border-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer">
              3
            </button>
            <span className="px-1 text-gray-400">...</span>
            <button className="h-7 w-7 rounded-lg border border-transparent hover:border-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer">
              8
            </button>
            <button className="h-7 w-7 rounded-lg border border-transparent hover:border-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer">
              9
            </button>
            <button className="h-7 w-7 rounded-lg border border-transparent hover:border-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer">
              10
            </button>
            <button className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-gray-700 bg-white transition-colors cursor-pointer" title="Next">
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
