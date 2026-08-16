'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../../utils/api';
import { formatPrice, formatDate } from '../../../../utils/format';
import { 
  ChevronLeft, 
  Truck, 
  PackageCheck,
  Loader2
} from 'lucide-react';

export default function TrackOrderPage({ params: paramsPromise }) {
  const params = use(paramsPromise);
  const { id } = params;
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const itemId = searchParams.get('itemId');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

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
        <h2 className="text-xl font-bold">Order Not Found</h2>
        <button 
          onClick={() => router.push('/orders')}
          className="px-6 py-2 bg-pink-600 text-white rounded-xl text-xs font-bold"
        >
          Back to My Orders
        </button>
      </div>
    );
  }

  // Find targeted item
  const item = order.items.find(i => (i.product?._id || i.product) === itemId) || order.items[0];

  if (!item) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold">Item Not Found in Order</h2>
        <button 
          onClick={() => router.push(`/orders/${id}`)}
          className="px-6 py-2 bg-pink-600 text-white rounded-xl text-xs font-bold"
        >
          Back to Order Details
        </button>
      </div>
    );
  }

  const steps = [
    { label: 'Payment Processed', desc: 'Transaction completed successfully' },
    { label: 'Paid Successful', desc: 'Order confirmed and fund locked' },
    { label: 'Confirmed by Seller', desc: 'Seller accepted and confirmed print slot' },
    { label: 'Customizing Gifts', desc: 'Custom print text/artwork in progress' },
    { label: 'Packed & Ready', desc: 'Item wrapped and box sealed' },
    { label: 'In Transit', desc: 'Shipped via courier partner' },
    { label: 'Delivered', desc: 'Delivered at destination address' },
  ];

  const getStatusStep = (orderStatus) => {
    switch (orderStatus) {
      case 'pending_payment': return 1;
      case 'paid': return 2;
      case 'confirmed': return 3;
      case 'processing': return 4;
      case 'packed': return 5;
      case 'shipped': return 6;
      case 'delivered': return 7;
      default: return 4; // default processing
    }
  };

  const getStepDate = (stepIndex) => {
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

  const currentStep = getStatusStep(item.orderStatus);
  const estDelivery = new Date(new Date(order.createdAt).getTime() + 5 * 24 * 60 * 60 * 1000);
  const isDelivered = item.orderStatus === 'delivered';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Back Button */}
      <div className="flex flex-col text-left space-y-1 sm:px-0 pt-2 pb-4">
        <Link 
          href={`/orders/${id}`} 
          className="flex items-center gap-1 text-[17px] font-extrabold text-slate-800 hover:text-pink-600 transition-colors w-fit"
        >
          <ChevronLeft className="h-5 w-5 -ml-1 text-slate-700" /> Track Shipment
        </Link>
        <p className="text-xs text-slate-500 pl-4.5 font-semibold">
          Receipt ID: <strong className="text-slate-700 font-bold">{order._id.toUpperCase()}</strong>
        </p>
      </div>

      {/* Target Item Brief details */}
      <div className="flex gap-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl items-center text-left">
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-white flex-shrink-0 border border-slate-200 p-1">
          <img src={item.images?.[0]} alt={item.name} className="w-full h-full object-cover rounded-lg" />
        </div>
        <div className="space-y-0.5">
          <h4 className="text-sm font-bold text-slate-800 line-clamp-1">{item.name}</h4>
          <p className="text-xs text-slate-500 font-semibold">
            Qty: {item.quantity} • Total Amount: {formatPrice(item.price * item.quantity)}
          </p>
          <p className="text-xs text-pink-600 font-bold">
            {isDelivered 
              ? `Delivered on ${formatDate(order.updatedAt)}` 
              : `Arriving by ${formatDate(estDelivery)}`
            }
          </p>
        </div>
      </div>

      {/* Vertical Connection Stepper */}
      <div className="max-w-xl mx-auto py-4">
        <div className="flex flex-col space-y-8 pl-2 text-left">
          {steps.map((st, sIdx) => {
            const stepNum = sIdx + 1;
            const isCompleted = stepNum < currentStep;
            const isActive = stepNum === currentStep;
            const stepDate = getStepDate(stepNum);

            return (
              <div key={sIdx} className="flex gap-4 items-start relative">
                {/* Connecting Line */}
                {sIdx < steps.length - 1 && (
                  <div className={`absolute left-[15px] top-8 w-0.5 h-16 -ml-px ${
                    isCompleted ? 'bg-pink-500' : 'bg-slate-200'
                  }`} />
                )}
                
                {/* Step Circle Pin */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 border z-10 ${
                  isCompleted
                    ? 'bg-pink-500 text-white border-transparent shadow-xs'
                    : isActive
                    ? 'bg-white border-pink-500 text-pink-600 font-extrabold ring-4 ring-pink-50'
                    : 'bg-white border-slate-200 text-slate-400'
                }`}>
                  {isCompleted ? (
                    <PackageCheck className="h-4.5 w-4.5" />
                  ) : (
                    stepNum
                  )}
                </div>

                {/* Step Label details */}
                <div className="pt-0.5 space-y-0.5">
                  <p className={`text-sm font-bold ${isActive ? 'text-pink-600 font-extrabold' : 'text-slate-800'}`}>
                    {st.label}
                  </p>
                  <p className="text-xs text-slate-500 font-medium">
                    {st.desc}
                  </p>
                  {stepDate && (
                    <p className="text-xs text-slate-400 font-bold pt-0.5">
                      {stepDate}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
