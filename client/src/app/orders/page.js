'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../utils/api';
import { formatPrice, formatDate } from '../../utils/format';
import { Package, ChevronRight, ShoppingBag, Eye, Calendar, DollarSign, Loader2 } from 'lucide-react';

export default function MyOrdersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    const fetchOrders = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/orders/my-orders');
        setOrders(data || []);
      } catch (error) {
        console.error('Error fetching user orders:', error);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated') {
      fetchOrders();
    }
  }, [session, status]);

  if (status === 'loading' || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex justify-center items-center">
        <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 bg-gray-100 text-gray-500 rounded-full flex items-center justify-center mx-auto shadow-sm">
          <Package className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold">No Orders Placed Yet</h2>
          <p className="text-xs text-gray-400">
            You haven\'t ordered any personalized gifts yet. Start customizing!
          </p>
        </div>
        <Link
          href="/products"
          className="inline-block px-6 py-2.5 bg-pink-600 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer hover:opacity-95"
        >
          View Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Title Header */}
      <div className="border-b border-slate-200 pb-4 text-left px-4 sm:px-0">
        <h1 className="text-lg sm:text-xl font-extrabold text-slate-800">
          My Gifting Orders
        </h1>
        <p className="hidden sm:block text-xs text-slate-500 mt-0.5">
          View shipment status, customize settings, and inspect your order receipt details
        </p>
      </div>

      <div className="space-y-4 sm:space-y-6">
        {orders.map((order) => {
          const estDelivery = new Date(new Date(order.createdAt).getTime() + 5 * 24 * 60 * 60 * 1000);
          const isDelivered = order.status === 'delivered';
          const hasMultipleItems = order.items.length > 1;

          return (
            <Link
              href={`/orders/${order._id}`}
              key={order._id}
              className="group bg-white border-y border-x-0 sm:border border-slate-200 sm:rounded-xl overflow-hidden hover:shadow-md transition-all flex flex-row items-center relative text-left select-none cursor-pointer w-full p-3 sm:p-5 gap-3 sm:gap-5"
            >
              {/* Left Image: Inset with slight padding */}
              <div className="shrink-0 bg-white">
                <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 relative shrink-0">
                  <img 
                    src={order.items[0]?.images?.[0] || '/images/products/corporate_gift_set.png'} 
                    alt={order.items[0]?.name}
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500" 
                  />
                </div>
              </div>

              {/* Card Details Column */}
              <div className="flex flex-col justify-between flex-1 gap-1 min-w-0">
                <div className="space-y-1.5 text-left">
                  {/* Delivery Estimate Status */}
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-extrabold">
                    <span className={`w-1.5 h-1.5 rounded-full ${isDelivered ? 'bg-emerald-500' : 'bg-pink-500 animate-pulse'}`} />
                    <span className={isDelivered ? 'text-emerald-600' : 'text-pink-600'}>
                      {isDelivered ? 'Delivered' : 'Arriving'}
                    </span>
                  </div>

                  {/* Delivery Estimate Date */}
                  <p className="text-slate-500 font-bold text-[10.5px] leading-none">
                    {new Date(isDelivered ? order.updatedAt : estDelivery).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' })}
                  </p>

                  {/* Title / Name */}
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 truncate pr-4 leading-snug pt-0.5">
                    {order.items[0]?.name}
                    {hasMultipleItems && (
                      <span className="text-[10px] sm:text-xs text-slate-500 font-semibold ml-1.5">
                        + {order.items.length - 1} more item{order.items.length > 2 ? 's' : ''}
                      </span>
                    )}
                  </h4>

                  {/* Date - For Mobile: Shows inline under title, For Desktop: Handled in metadata row */}
                  <p className="text-[10.5px] text-slate-500 font-semibold sm:hidden">
                    Ordered: {formatDate(order.createdAt)}
                  </p>

                  {/* Desktop Only: Qty & Price info */}
                  <div className="hidden sm:flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[10.5px]">
                    <div className="flex items-center gap-1.5">
                      <span className="uppercase text-[9px] text-slate-500 font-extrabold tracking-wider leading-none">Quantity:</span>
                      <span className="font-bold text-slate-700 leading-none">{order.items[0]?.quantity}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="uppercase text-[9px] text-slate-500 font-extrabold tracking-wider leading-none">Unit Price:</span>
                      <span className="font-bold text-slate-700 leading-none">{formatPrice(order.items[0]?.price)}</span>
                    </div>
                  </div>
                </div>

                {/* Desktop Only: Footer Metadata row */}
                <div className="hidden sm:flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] border-t border-slate-200 pt-3 mt-2">
                  <div className="flex gap-1.5 items-center">
                    <span className="uppercase text-[9px] text-slate-500 font-extrabold tracking-wider leading-none">Ordered on:</span>
                    <span className="font-bold text-slate-700 leading-none">{formatDate(order.createdAt)}</span>
                  </div>
                  <div className="flex gap-1.5 items-center">
                    <span className="uppercase text-[9px] text-slate-500 font-extrabold tracking-wider leading-none">Total Amount:</span>
                    <span className="font-bold text-slate-800 leading-none">{formatPrice(order.totalAmount)}</span>
                  </div>
                  <div className="flex gap-1.5 items-center">
                    <span className="uppercase text-[9px] text-slate-500 font-extrabold tracking-wider leading-none">Payment:</span>
                    <span className="uppercase text-[9.5px] font-bold text-slate-600 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded leading-none flex items-center justify-center">{order.paymentMethod}</span>
                  </div>
                </div>
              </div>

              {/* Right Arrow */}
              <div className="flex items-center justify-center text-slate-400 group-hover:text-pink-600 group-hover:translate-x-1 transition-all shrink-0 ml-auto pl-1">
                <ChevronRight className="h-5 w-5" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
