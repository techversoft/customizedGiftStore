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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Title Header */}
      <div className="border-b border-slate-200 pb-4 text-left">
        <h1 className="text-lg sm:text-xl font-extrabold text-slate-800">
          My Gifting Orders
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          View shipment status, customize settings, and inspect your order receipt details
        </p>
      </div>

      <div className="space-y-6">
        {orders.map((order) => {
          return (
            <div 
              key={order._id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs transition-shadow hover:shadow-sm"
            >
              {/* Order Header Summary Strip (Amazon/Meesho Style) */}
              <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs font-bold text-slate-500 text-left">
                <div className="flex gap-6 flex-wrap">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide">Order Placed</p>
                    <p className="text-slate-700 mt-0.5 font-bold">{formatDate(order.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide">Total Amount</p>
                    <p className="text-slate-800 mt-0.5 font-extrabold">{formatPrice(order.totalAmount)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide">Ship To</p>
                    <p className="text-slate-700 mt-0.5 font-bold truncate max-w-[150px]" title={order.shippingAddress?.street}>
                      {order.shippingAddress?.name || 'Customer'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide">Payment Status</p>
                    <span className={`inline-block mt-0.5 px-2 py-0.5 text-[9.5px] font-extrabold rounded ${
                      order.paymentStatus === 'paid' 
                        ? 'bg-green-50 text-green-700 border border-green-100' 
                        : 'bg-amber-50 text-amber-700 border border-amber-100'
                    }`}>
                      {order.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                    </span>
                  </div>
                </div>
                
                <div className="text-left sm:text-right">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide">Receipt ID: {order._id.substring(12).toUpperCase()}</p>
                  <div className="mt-0.5 flex gap-2 justify-start sm:justify-end text-slate-400">
                    <Link href={`/orders/${order._id}`} className="text-pink-500 hover:text-pink-650 hover:underline">
                      Track Package
                    </Link>
                    <span>•</span>
                    <span className="capitalize">{order.paymentMethod}</span>
                  </div>
                </div>
              </div>

              {/* Order Items Body */}
              <div className="p-4 sm:p-5 space-y-5 text-left bg-white">
                {order.items.map((item, idx) => (
                  <div 
                    key={idx} 
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 last:border-b-0 pb-4 last:pb-0"
                  >
                    <div className="flex gap-4 items-start">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 flex-shrink-0">
                        <img 
                          src={item.images?.[0] || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800'} 
                          alt={item.name} 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                      
                      <div className="space-y-1">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 line-clamp-1 hover:text-pink-600 transition-colors">
                          <Link href={`/products/${item.slug || ''}`}>
                            {item.name}
                          </Link>
                        </h4>
                        <p className="text-[11px] text-slate-450 font-bold">
                          Quantity: {item.quantity} • Unit Price: {formatPrice(item.price)}
                        </p>
                        
                        {/* Personalization items inline */}
                        {item.customizationValues?.length > 0 && (
                          <div className="mt-1.5 text-[10px] bg-slate-50 border border-slate-200/80 p-2 rounded-lg inline-block">
                            <span className="font-extrabold text-indigo-600 uppercase tracking-wider text-[8.5px] block">
                              Personalization Inputs
                            </span>
                            {item.customizationValues.map((cv, cvIdx) => (
                              <div key={cvIdx} className="mt-0.5 text-slate-600 font-semibold">
                                <span className="text-slate-400">{cv.fieldName}:</span> {cv.value}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Action Panel */}
                    <div className="flex sm:flex-col gap-2 shrink-0 self-start sm:self-auto">
                      <Link
                        href={`/orders/${order._id}`}
                        className="flex-1 sm:flex-none px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-lg text-xs font-bold text-center transition-colors shadow-xs"
                      >
                        Track Package
                      </Link>
                      <Link
                        href={`/products/${item.slug || ''}`}
                        className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold text-center transition-colors"
                      >
                        Write Review
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
