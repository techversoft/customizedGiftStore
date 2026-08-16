'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice, formatDate } from '../../../utils/format';
import { 
  CheckCircle2, 
  MapPin, 
  CreditCard, 
  ChevronLeft, 
  Truck, 
  Wand2, 
  Loader2,
  PackageCheck,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export default function OrderDetailPage({ params: paramsPromise }) {
  const params = use(paramsPromise);
  const { id } = params;
  const { data: session, status } = useSession();
  const router = useRouter();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [successBanner, setSuccessBanner] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState('');
  const [showTracking, setShowTracking] = useState(false);

  const handleCancelItem = async (productId) => {
    if (!confirm('Are you sure you want to cancel this item?')) return;
    try {
      setActionLoadingId(productId);
      const { data } = await api.post(`/orders/${id}/cancel/${productId}`);
      setOrder(data);
      alert('Item cancelled successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel item.');
    } finally {
      setActionLoadingId('');
    }
  };

  const handleReturnItem = async (productId) => {
    const reason = prompt('Please enter the reason for your return:');
    if (reason === null) return;
    if (!reason.trim()) {
      alert('Return reason is required.');
      return;
    }
    try {
      setActionLoadingId(productId);
      const { data } = await api.post(`/orders/${id}/return/${productId}`, { reason });
      setOrder(data);
      alert('Return request submitted successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to request return.');
    } finally {
      setActionLoadingId('');
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    const fetchOrderDetails = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/orders/${id}`);
        setOrder(data);
      } catch (error) {
        console.error('Error fetching order details:', error);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated') {
      fetchOrderDetails();
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('success') === 'true') {
        setSuccessBanner(true);
      }
    }
  }, [id, session, status]);

  if (status === 'loading' || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex justify-center items-center">
        <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold">Order Details Not Found</h2>
        <button 
          onClick={() => router.push('/orders')}
          className="px-6 py-2 bg-pink-600 text-white rounded-xl text-xs font-bold"
        >
          Back to My Orders
        </button>
      </div>
    );
  }

  const getStatusStep = (status) => {
    switch (status) {
      case 'pending_payment': return 1;
      case 'paid': return 2;
      case 'confirmed': return 3;
      case 'processing': return 4;
      case 'packed': return 5;
      case 'shipped': return 6;
      case 'delivered': return 7;
      default: return 1;
    }
  };

  const steps = [
    { label: 'Payment', desc: 'Payment Processed' },
    { label: 'Paid', desc: 'Paid Successful' },
    { label: 'Confirmed', desc: 'Confirmed by Seller' },
    { label: 'Customizing', desc: 'Customizing Gifts' },
    { label: 'Packed', desc: 'Packed & Ready' },
    { label: 'Shipped', desc: 'In Transit' },
    { label: 'Delivered', desc: 'Delivered' },
  ];

  const getStepDate = (stepIndex, item) => {
    const statusNames = [
      'pending_payment',
      'paid',
      'confirmed',
      'processing',
      'packed',
      'shipped',
      'delivered'
    ];
    const targetStatus = statusNames[stepIndex - 1];
    
    if (item.statusHistory && item.statusHistory.length > 0) {
      const historyEntry = item.statusHistory.find(h => h.status === targetStatus);
      if (historyEntry) {
        return formatDate(historyEntry.timestamp);
      }
    }
    
    const orderCreatedAt = new Date(order.createdAt).getTime();
    const orderUpdatedAt = new Date(order.updatedAt).getTime();
    const currentStep = getStatusStep(item.orderStatus);
    
    if (stepIndex > currentStep) {
      return '';
    }
    
    let stepTime = orderCreatedAt;
    if (stepIndex === 1) {
      stepTime = orderCreatedAt;
    } else if (stepIndex === 2) {
      stepTime = orderCreatedAt + 12 * 60 * 1000;
    } else if (stepIndex === 3) {
      stepTime = orderCreatedAt + 3 * 60 * 60 * 1000;
    } else if (stepIndex === 4) {
      stepTime = orderCreatedAt + 10 * 60 * 60 * 1000;
    } else if (stepIndex === 5) {
      stepTime = orderCreatedAt + 28 * 60 * 60 * 1000;
    } else if (stepIndex === 6) {
      stepTime = orderCreatedAt + 48 * 60 * 60 * 1000;
    } else if (stepIndex === 7) {
      if (item.orderStatus === 'delivered') {
        stepTime = orderUpdatedAt;
      } else {
        stepTime = orderCreatedAt + 72 * 60 * 60 * 1000;
      }
    }
    
    const now = Date.now();
    if (stepTime > now) {
      stepTime = now - (7 - stepIndex) * 5 * 60 * 1000;
    }
    
    return formatDate(new Date(stepTime));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col text-left space-y-1 sm:px-0 pt-2 pb-4">
        <Link 
          href="/orders" 
          className="flex items-center gap-1 text-[17px] font-extrabold text-slate-800 hover:text-pink-600 transition-colors w-fit"
        >
          <ChevronLeft className="h-5 w-5 -ml-1 text-slate-700" /> Order Details
        </Link>
        <p className="text-xs text-slate-500 pl-4.5 font-semibold">
          Receipt ID: <strong className="text-slate-700 font-bold">{order._id.toUpperCase()}</strong>
        </p>
      </div>

      {successBanner && (
        <div className="mx-4 sm:mx-0 p-4 bg-green-50 border border-green-100 text-green-800 rounded-2xl flex gap-3 items-start animate-bounce-short shadow-sm">
          <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h4 className="text-xs font-bold">Payment Verified Successfully!</h4>
            <p className="text-[10px] text-green-600 leading-normal mt-0.5">
              Your transaction was processed. Our sellers have begun custom printing your gifts!
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider sm:px-0">Gift Items</h3>
          
          {order.items.map((item, idx) => {
            const currentStep = getStatusStep(item.orderStatus);
            
            return (
              <div 
                key={item._id || idx} 
                className="bg-transparent border-b border-slate-200 lg:bg-white lg:border lg:border-slate-200 lg:rounded-xl p-0 pb-8 lg:p-6 lg:shadow-xs space-y-6 hover:border-gray-250 transition-all text-left"
              >
                <div className="flex gap-4">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-50 flex-shrink-0 border border-gray-100">
                    <img src={item.images?.[0]} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-gray-800 line-clamp-1">{item.name}</h4>
                    <p className="text-xs text-gray-500 font-bold">
                      Qty: {item.quantity} • Total: {formatPrice(item.price * item.quantity)}
                    </p>
                    <p className="text-xs text-emerald-600 font-bold pt-0.5">
                      Estimated Arrival: {formatDate(new Date(new Date(order.createdAt).getTime() + 5 * 24 * 60 * 60 * 1000))}
                    </p>
                  </div>
                </div>

                {/* Personalization Details */}
                <div className="space-y-2 text-xs text-slate-700 pt-4 border-t border-slate-200">
                  <span className="font-bold text-slate-800 text-[12px] uppercase tracking-tight">
                    Personalization Details
                  </span>
                  <div className="space-y-1.5 pl-0.5 mt-1 text-slate-650 font-semibold">
                    {item.customizationValues && item.customizationValues.length > 0 ? (
                      item.customizationValues.map((cv, cIdx) => (
                        <p key={cIdx} className="text-left">
                          <span className="text-slate-500 mr-2">{cv.fieldName}:</span>
                          {cv.value ? (
                            cv.value.startsWith('http') ? (
                              <a 
                                href={cv.value} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="text-pink-500 font-bold hover:underline"
                              >
                                Inspect Artwork
                              </a>
                            ) : (
                              <span className="text-slate-800 font-bold">{cv.value}</span>
                            )
                          ) : (
                            <span className="text-slate-400 font-semibold">N/A</span>
                          )}
                        </p>
                      ))
                    ) : (
                      <p className="text-left">
                        <span className="text-slate-500 mr-2">Custom details:</span>
                        <span className="text-slate-400 font-semibold">N/A</span>
                      </p>
                    )}
                  </div>
                </div>

                {['cancelled', 'returned', 'refunded'].includes(item.orderStatus) ? (
                  <div className={`py-2.5 px-4 text-xs font-bold rounded-lg border text-center capitalize mt-4 ${
                    item.orderStatus === 'cancelled'
                      ? 'bg-red-50 text-red-700 border-red-100'
                      : item.orderStatus === 'returned'
                      ? 'bg-orange-50 text-orange-700 border-orange-100'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-100'
                  }`}>
                    This item has been {item.orderStatus}.
                  </div>
                ) : (
                  <>
                    {/* Mobile Only: Link to separate Tracking Page */}
                    <div className="w-full lg:hidden block mt-3">
                      <Link
                        href={`/orders/${order._id}/track?itemId=${item.product?._id || item.product}`}
                        className="w-full py-3 px-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center justify-between transition-colors select-none cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Truck className="h-4.5 w-4.5 text-pink-500" />
                          Track Order Status
                        </span>
                        <ChevronDown className="h-4 w-4 text-slate-400 -rotate-90" />
                      </Link>
                    </div>

                    {/* Action buttons (Cancel / Return) - aligned bottom-right with spacing minimized */}
                    {((['pending_payment', 'paid', 'confirmed'].includes(item.orderStatus)) || item.orderStatus === 'delivered') && (
                      <div className="flex w-full justify-end mt-4">
                        {['pending_payment', 'paid', 'confirmed'].includes(item.orderStatus) && (
                          <button
                            type="button"
                            onClick={() => handleCancelItem(item.product?._id || item.product)}
                            disabled={actionLoadingId === (item.product?._id || item.product)}
                            className="py-2 px-5 bg-white hover:bg-rose-50 text-rose-600 rounded-lg text-xs font-bold border border-rose-600 transition-all cursor-pointer disabled:opacity-50 text-center w-36"
                          >
                            {actionLoadingId === (item.product?._id || item.product) ? 'Cancelling...' : 'Cancel Item'}
                          </button>
                        )}
                        {item.orderStatus === 'delivered' && (
                          <button
                            type="button"
                            onClick={() => handleReturnItem(item.product?._id || item.product)}
                            disabled={actionLoadingId === (item.product?._id || item.product)}
                            className="py-2 px-5 bg-white hover:bg-amber-50 text-amber-600 rounded-lg text-xs font-bold border border-amber-500 transition-all cursor-pointer disabled:opacity-50 text-center w-36"
                          >
                            {actionLoadingId === (item.product?._id || item.product) ? 'Processing...' : 'Request Return'}
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}

        {/* Destination Details Block (moved to main column below items list) */}
        <div className="bg-transparent border-0 lg:bg-white lg:border lg:border-slate-200 lg:rounded-xl p-0 lg:p-6 lg:shadow-xs space-y-6 lg:space-y-8 mt-6">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-2.5">
            Destination Details
          </h3>
          
          <div className="space-y-6 lg:space-y-8">
            {/* Shipping Info Block */}
            <div className="space-y-3 pb-6 border-b border-slate-200 text-left">
              <h4 className="text-[13px] font-bold text-slate-850 uppercase tracking-tight">
                Shipping Address
              </h4>
              <div className="space-y-1.5 text-xs text-slate-600 font-semibold pl-0.5">
                <p className="font-bold text-slate-800">{order.shippingAddress?.name}</p>
                <p className="text-slate-700 font-bold">{order.shippingAddress?.phone}</p>
                <p className="leading-relaxed text-slate-650">
                  {order.shippingAddress?.street}, {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.zipCode}
                </p>
              </div>
            </div>

            {/* Billing Breakdown Block */}
            <div className="space-y-3 pb-6 border-b border-slate-200 text-left">
              <h4 className="text-[13px] font-bold text-slate-850 uppercase tracking-tight">
                Billing Details
              </h4>
              <div className="space-y-1.5 text-xs text-slate-650 font-semibold pl-0.5">
                <p className="text-left">
                  <span className="text-slate-500 mr-2">Subtotal:</span>
                  <span className="font-bold text-slate-700">{formatPrice(order.totalAmount - order.shippingPrice)}</span>
                </p>
                <p className="text-left">
                  <span className="text-slate-500 mr-2">Shipping:</span>
                  <span className="font-bold text-slate-700">{order.shippingPrice === 0 ? 'FREE' : formatPrice(order.shippingPrice)}</span>
                </p>
                <p className="text-xs pt-1.5 border-t border-slate-200 font-bold text-slate-800 text-left">
                  <span className="text-slate-500 mr-2">Grand Total:</span>
                  <span className="text-pink-600 font-extrabold">{formatPrice(order.totalAmount)}</span>
                </p>
              </div>
            </div>

            {/* Method / Status Block */}
            <div className="space-y-3 text-xs text-left">
              <h4 className="text-[13px] font-bold text-slate-850 uppercase tracking-tight">
                Payment Info
              </h4>
              <div className="space-y-1.5 text-xs text-slate-650 font-semibold pl-0.5">
                <p className="text-left">
                  <span className="text-slate-500 mr-2">Method:</span>
                  <span className="font-bold text-slate-700 uppercase">{order.paymentMethod}</span>
                </p>
                <p className="flex items-center gap-1.5 text-left">
                  <span className="text-slate-500 mr-2">Status:</span>
                  <span className={`px-2 py-0.5 text-[9.5px] font-bold rounded capitalize border ${
                    order.paymentStatus === 'paid'
                      ? 'bg-green-50 text-green-700 border-green-100'
                      : 'bg-amber-50 text-amber-700 border-amber-100'
                  }`}>
                    {order.paymentStatus}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar Column (Shipment Tracking vertical stepper - visible only on >= 1050px screens) */}
      <div className="col-span-1 space-y-6 hidden lg:block">
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider sm:px-0">
          Shipment Tracking
        </h3>
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-8">
          {order.items.map((item, idx) => {
            const currentStep = getStatusStep(item.orderStatus);
            return (
              <div key={item._id || idx} className="space-y-4 pb-6 last:pb-0 last:border-b-0 border-b border-slate-200">
                {order.items.length > 1 && (
                  <h4 className="text-xs font-extrabold text-slate-800 line-clamp-1 border-b border-slate-100 pb-1.5">
                    {item.name}
                  </h4>
                )}
                <div className="flex flex-col space-y-7 pl-1 text-left">
                  {steps.map((st, sIdx) => {
                    const stepNum = sIdx + 1;
                    const isCompleted = stepNum < currentStep;
                    const isActive = stepNum === currentStep;
                    const stepDate = getStepDate(stepNum, item);

                    return (
                      <div key={sIdx} className="flex gap-3 items-start relative">
                        {/* Connecting Line */}
                        {sIdx < steps.length - 1 && (
                          <div className={`absolute left-[13px] top-7.5 w-0.5 h-13 -ml-px ${
                            isCompleted ? 'bg-pink-500' : 'bg-slate-200'
                          }`} />
                        )}
                        
                        {/* Step circle */}
                        <div className={`w-7.5 h-7.5 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 border z-10 ${
                          isCompleted
                            ? 'bg-pink-500 text-white border-transparent shadow-xs'
                            : isActive
                            ? 'bg-white border-pink-500 text-pink-600 font-extrabold ring-4 ring-pink-50'
                            : 'bg-white border-slate-200 text-slate-400'
                        }`}>
                          {isCompleted ? (
                            <PackageCheck className="h-3.5 w-3.5" />
                          ) : (
                            stepNum
                          )}
                        </div>
                        <div className="pt-0.5 space-y-0.5">
                          <p className={`text-xs font-bold ${isActive ? 'text-pink-600 font-extrabold' : 'text-slate-800'}`}>
                            {st.label}
                          </p>
                          <p className="text-[10px] text-slate-500 font-semibold leading-none">
                            {st.desc}
                          </p>
                          {stepDate && (
                            <p className="text-[9.5px] text-slate-400 font-bold pt-0.5">
                              {stepDate}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </div>
  );
}
