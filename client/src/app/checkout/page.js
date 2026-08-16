'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCart } from '../../context/CartContext';
import api from '../../utils/api';
import { formatPrice } from '../../utils/format';
import { 
  CreditCard, 
  Truck, 
  ShieldCheck, 
  ShoppingBag, 
  Loader2, 
  CheckCircle2,
  ChevronLeft,
  X
} from 'lucide-react';

import { useToast } from '../../context/ToastContext';

export default function CheckoutPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { showToast } = useToast();

  const getEstimatedDeliveryDate = () => {
    const today = new Date();
    const deliveryDate = new Date(today);
    deliveryDate.setDate(today.getDate() + 4);
    
    const options = { weekday: 'long', day: 'numeric', month: 'short' };
    const formatted = deliveryDate.toLocaleDateString('en-US', options);
    
    const day = deliveryDate.getDate();
    let suffix = 'th';
    if (day === 1 || day === 21 || day === 31) suffix = 'st';
    else if (day === 2 || day === 22) suffix = 'nd';
    else if (day === 3 || day === 23) suffix = 'rd';
    
    return formatted.replace(day, `${day}${suffix}`);
  };
  
  const { 
    cartItems: globalCartItems, 
    cartSubtotal: globalCartSubtotal, 
    cartShipping: globalCartShipping, 
    cartTotal: globalCartTotal, 
    clearCart 
  } = useCart();

  const [directCheckoutItem, setDirectCheckoutItem] = useState(null);
  const [isDirectCheckout, setIsDirectCheckout] = useState(false);

  // Multi-step state: 2 = Address, 3 = Payment, 4 = Summary
  const [activeStep, setActiveStep] = useState(2);

  // Load direct checkout payload from sessionStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('directCheckout');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setDirectCheckoutItem(parsed);
          setIsDirectCheckout(true);
        } catch (e) {
          console.error('Error parsing direct checkout item:', e);
        }
      }
    }
  }, []);

  const checkoutItems = isDirectCheckout && directCheckoutItem ? [directCheckoutItem] : globalCartItems;

  const checkoutSubtotal = isDirectCheckout && directCheckoutItem
    ? directCheckoutItem.product.price * directCheckoutItem.quantity
    : globalCartSubtotal;

  const checkoutShipping = isDirectCheckout && directCheckoutItem
    ? (checkoutSubtotal > 500 ? 0 : 50)
    : globalCartShipping;

  const checkoutTotal = isDirectCheckout && directCheckoutItem
    ? checkoutSubtotal + checkoutShipping
    : globalCartTotal;

  // Address State
  const [address, setAddress] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
  });

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // Popup Modal states
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);

  // Modals & order details state
  const [showCodSuccessModal, setShowCodSuccessModal] = useState(false);
  const [createdOrderDetails, setCreatedOrderDetails] = useState(null);

  const handleOpenAddModal = () => {
    setEditingAddressId(null);
    setAddress({
      name: '',
      phone: '',
      street: '',
      city: '',
      state: '',
      zipCode: '',
    });
    setFieldErrors({});
    setErrorMessage('');
    setShowAddressModal(true);
  };

  const handleOpenEditModal = (addr) => {
    setEditingAddressId(addr._id);
    setAddress({
      name: addr.name || '',
      phone: addr.phone || '',
      street: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      zipCode: addr.zipCode || '',
    });
    setFieldErrors({});
    setErrorMessage('');
    setShowAddressModal(true);
  };

  const handleSaveModalAddress = async (e) => {
    e.preventDefault();
    if (!validateAddress()) return;

    setLoading(true);
    try {
      let updatedAddresses;
      if (editingAddressId) {
        // Edit existing
        const { data } = await api.put(`/auth/addresses/${editingAddressId}`, address);
        updatedAddresses = data;
        showToast('Address updated successfully.', 'success');
      } else {
        // Create new
        const hasDefault = savedAddresses.some((addr) => addr.isDefault);
        const { data } = await api.post('/auth/addresses', {
          ...address,
          isDefault: !hasDefault,
        });
        updatedAddresses = data;
        showToast('New address added successfully.', 'success');
      }
      setSavedAddresses(updatedAddresses);

      // Auto-select the newly added/saved address
      if (updatedAddresses.length > 0) {
        const lastAddr = updatedAddresses[updatedAddresses.length - 1];
        setSelectedAddressId(lastAddr._id);
        setAddress({
          name: lastAddr.name || '',
          phone: lastAddr.phone || '',
          street: lastAddr.street || '',
          city: lastAddr.city || '',
          state: lastAddr.state || '',
          zipCode: lastAddr.zipCode || '',
        });
      }

      setShowAddressModal(false);
    } catch (err) {
      console.error('Failed to save address:', err);
      setErrorMessage('Could not save address. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch saved addresses
  useEffect(() => {
    if (status === 'authenticated') {
      const fetchSavedAddresses = async () => {
        try {
          const { data } = await api.get('/auth/addresses');
          setSavedAddresses(data);
          // If there's a default address, select it and auto-fill the form
          const defaultAddr = data.find(addr => addr.isDefault);
          if (defaultAddr) {
            setSelectedAddressId(defaultAddr._id);
            setAddress({
              name: defaultAddr.name || '',
              phone: defaultAddr.phone || '',
              street: defaultAddr.street || '',
              city: defaultAddr.city || '',
              state: defaultAddr.state || '',
              zipCode: defaultAddr.zipCode || '',
            });
          } else if (data.length > 0) {
            // fallback to first address
            setSelectedAddressId(data[0]._id);
            setAddress({
              name: data[0].name || '',
              phone: data[0].phone || '',
              street: data[0].street || '',
              city: data[0].city || '',
              state: data[0].state || '',
              zipCode: data[0].zipCode || '',
            });
          }
        } catch (err) {
          console.error('Error fetching saved addresses:', err);
        }
      };
      fetchSavedAddresses();
    }
  }, [status]);

  const handleAddressSelect = (e) => {
    const val = e.target.value;
    setSelectedAddressId(val);
    if (val === 'custom') {
      setAddress({
        name: '',
        phone: '',
        street: '',
        city: '',
        state: '',
        zipCode: '',
      });
    } else {
      const found = savedAddresses.find(addr => addr._id === val);
      if (found) {
        setAddress({
          name: found.name || '',
          phone: found.phone || '',
          street: found.street || '',
          city: found.city || '',
          state: found.state || '',
          zipCode: found.zipCode || '',
        });
      }
    }
  };

  // Protect route
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login?callbackUrl=/checkout');
    }
  }, [status]);

  // Load Razorpay script dynamically
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleInputChange = (e) => {
    setAddress({ ...address, [e.target.name]: e.target.value });
    if (fieldErrors[e.target.name]) {
      setFieldErrors({ ...fieldErrors, [e.target.name]: null });
    }
  };

  // Address validation with focus/scroll helper and detailed field validations
  const validateAddress = () => {
    setErrorMessage('');
    const errors = {};

    if (!address.name.trim()) {
      errors.name = 'Full name is required.';
    }

    const phoneTrim = address.phone.trim();
    if (!phoneTrim) {
      errors.phone = 'Contact number is required.';
    } else if (!/^[6-9]\d{9}$/.test(phoneTrim)) {
      errors.phone = 'Please enter a valid 10-digit mobile number starting with 6-9.';
    }

    const zipTrim = address.zipCode.trim();
    if (!zipTrim) {
      errors.zipCode = 'Pincode is required.';
    } else if (!/^\d{6}$/.test(zipTrim)) {
      errors.zipCode = 'Please enter a valid 6-digit Pincode.';
    }

    if (!address.street.trim()) {
      errors.street = 'Street address is required.';
    }

    if (!address.city.trim()) {
      errors.city = 'City is required.';
    }

    if (!address.state.trim()) {
      errors.state = 'State is required.';
    }

    setFieldErrors(errors);

    const firstErrorKey = Object.keys(errors)[0];
    if (firstErrorKey) {
      setErrorMessage('Please fix the highlighted errors before proceeding.');
      const inputEl = document.getElementById(`address-${firstErrorKey}`);
      if (inputEl) {
        inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => {
          inputEl.focus({ preventScroll: true });
        }, 450);
      }
      return false;
    }
    return true;
  };

  // Step 2 Proceed to Payment handler
  const handleProceedToPayment = async (e) => {
    e.preventDefault();
    if (!validateAddress()) return;

    // Auto-save address to user's saved addresses if it is not already saved
    const isAlreadySaved = savedAddresses.some(
      (addr) =>
        addr.name?.toLowerCase() === address.name.trim().toLowerCase() &&
        addr.phone === address.phone.trim() &&
        addr.street?.toLowerCase() === address.street.trim().toLowerCase() &&
        addr.city?.toLowerCase() === address.city.trim().toLowerCase() &&
        addr.state?.toLowerCase() === address.state.trim().toLowerCase() &&
        addr.zipCode === address.zipCode.trim()
    );

    if (!isAlreadySaved) {
      try {
        const hasDefault = savedAddresses.some((addr) => addr.isDefault);
        const { data: updatedAddresses } = await api.post('/auth/addresses', {
          ...address,
          isDefault: !hasDefault,
        });
        setSavedAddresses(updatedAddresses);
      } catch (addrErr) {
        console.error('Failed to auto-save address:', addrErr);
      }
    }

    setActiveStep(3);
  };

  // Step 3 Checkout Order Submission handler
  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErrorMessage('');

    if (!validateAddress()) {
      setActiveStep(2);
      return;
    }

    try {
      setLoading(true);

      // 1. Call Backend to create Order
      const orderPayload = {
        shippingAddress: address,
        paymentMethod,
      };

      if (isDirectCheckout && directCheckoutItem) {
        orderPayload.items = [{
          product: directCheckoutItem.product._id,
          quantity: directCheckoutItem.quantity,
          customizationValues: directCheckoutItem.customizationValues,
        }];
      }

      const { data } = await api.post('/orders', orderPayload);

      const dbOrder = data.order;
      setCreatedOrderDetails(dbOrder);

      // 2. COD flow
      if (paymentMethod === 'cod') {
        if (isDirectCheckout) {
          sessionStorage.removeItem('directCheckout');
        } else {
          await clearCart();
        }
        // Open the COD success popup modal. Step 4 Summary rendering is handled in modal callback
        setShowCodSuccessModal(true);
        return;
      }

      // 3. Online Razorpay flow
      const razorOrder = data.razorpayOrder;

      if (!razorOrder) {
        const errorMsg = data.paymentInitiationError || 'Could not initialize Razorpay checkout session. Please verify your API credentials.';
        setErrorMessage(errorMsg);
        setLoading(false);
        return;
      }

      // Live Razorpay popup configuration (Always open Razorpay SDK popup)
      const options = {
        key: data.razorpayKey || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_5qg8zGfFq8mK6D', // Fallback to a valid alphanumeric dummy key pattern
        amount: razorOrder.amount,
        currency: razorOrder.currency,
        name: 'Evrly - Your Customized GiftStore',
        description: 'Personalized surprises payment checkout',
        handler: async function (response) {
          try {
            setLoading(true);
            const verifyPayload = {
              orderId: dbOrder._id,
              razorpayOrderId: response.razorpay_order_id || razorOrder.id,
              razorpayPaymentId: response.razorpay_payment_id || `mock_pay_${Math.random().toString(36).substring(2, 11)}`,
              razorpaySignature: response.razorpay_signature || 'mock_signature_approved',
            };

            const verifyRes = await api.post('/orders/verify', verifyPayload);
            if (verifyRes.status === 200) {
              if (isDirectCheckout) {
                sessionStorage.removeItem('directCheckout');
              } else {
                await clearCart();
              }
              try {
                const { data: freshOrder } = await api.get(`/orders/${dbOrder._id}`);
                setCreatedOrderDetails(freshOrder);
              } catch (err) {
                console.error(err);
              }
              setActiveStep(4);
            }
          } catch (err) {
            setErrorMessage('Razorpay payment capture failed. Please contact support.');
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: address.name || data.customer?.name || session?.user?.name || '',
          contact: address.phone || data.customer?.phoneNumber || session?.user?.phoneNumber || '',
          email: data.customer?.email || session?.user?.email || '',
        },
        theme: {
          color: '#EC4899', // Pink theme
        },
      };

      // Only attach order_id if it's a real order created via backend API credentials
      if (!razorOrder.isMock) {
        options.order_id = razorOrder.id;
      }

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (error) {
      console.error('Checkout error:', error);
      const msg = error.response?.data?.message || 'Checkout request failed. Please review values.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // COD Success Dialog OK callback
  const handleCodOk = async () => {
    setShowCodSuccessModal(false);
    if (createdOrderDetails) {
      try {
        const { data: freshOrder } = await api.get(`/orders/${createdOrderDetails._id}`);
        setCreatedOrderDetails(freshOrder);
      } catch (err) {
        console.error(err);
      }
    }
    setActiveStep(4); // Stay on checkout page and transition to Step 4 Summary!
  };

  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-32 flex flex-col justify-center items-center gap-3 text-sm font-bold text-gray-500 bg-[#f8f9fa] min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
        <span className="animate-pulse">Authenticating checkout session...</span>
      </div>
    );
  }

  if (checkoutItems.length === 0 && activeStep < 4 && !createdOrderDetails) {
    return (
      <div className="bg-[#f8f9fa] min-h-screen flex items-center justify-center py-20 px-4">
        <div className="max-w-md w-full text-center space-y-6 bg-white p-8 rounded-3xl border border-slate-200/60 shadow-sm">
          <div className="w-20 h-20 bg-pink-50 text-pink-500 rounded-full flex items-center justify-center mx-auto shadow-sm border border-pink-100/65">
            <ShoppingBag className="h-10 w-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-slate-800">No Items to Checkout</h2>
            <p className="text-xs text-slate-400 font-semibold max-w-sm mx-auto leading-relaxed">
              Your cart is empty. Please add items to your cart before proceeding to checkout!
            </p>
          </div>
          <div className="pt-2">
            <button 
              onClick={() => router.push('/products')}
              className="px-8 py-3 btn-primary-system"
            >
              View Gift Catalog
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50/50 min-h-screen pb-8 text-slate-800">
      
      {/* Premium Stepper Progress Bar */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-20 border-b border-slate-100 py-4 px-4 sm:px-6 shadow-sm">
        <div className="max-w-2xl mx-auto flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-400 select-none">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="w-6 h-6 rounded-full border border-pink-500 flex items-center justify-center font-bold text-pink-500 bg-pink-50/50">1</span>
            <span className="text-pink-500 font-extrabold">Cart</span>
          </div>
          <div className="flex-1 h-0.5 bg-pink-500 mx-2 sm:mx-4" />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-bold transition-all duration-300 ${
              activeStep >= 2
                ? 'border-pink-500 text-white bg-pink-500 shadow-sm shadow-pink-500/25'
                : 'border-slate-200 bg-white text-slate-400'
            }`}>2</span>
            <span className={`transition-all duration-300 font-extrabold ${activeStep >= 2 ? 'text-pink-600' : ''}`}>Address</span>
          </div>
          <div className={`flex-1 h-0.5 mx-2 sm:mx-4 transition-all duration-300 ${activeStep >= 3 ? 'bg-pink-500' : 'bg-slate-100'}`} />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-bold transition-all duration-300 ${
              activeStep >= 3
                ? 'border-pink-500 text-white bg-pink-500 shadow-sm shadow-pink-500/25'
                : 'border-slate-200 bg-white text-slate-400'
            }`}>3</span>
            <span className={`transition-all duration-300 font-extrabold ${activeStep >= 3 ? 'text-pink-600' : ''}`}>Payment</span>
          </div>
          <div className={`flex-1 h-0.5 mx-2 sm:mx-4 transition-all duration-300 ${activeStep >= 4 ? 'bg-pink-500' : 'bg-slate-100'}`} />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center font-bold transition-all duration-300 ${
              activeStep >= 4
                ? 'border-pink-500 text-white bg-pink-500 shadow-sm shadow-pink-500/25'
                : 'border-slate-200 bg-white text-slate-400'
            }`}>4</span>
            <span className={`transition-all duration-300 font-extrabold ${activeStep >= 4 ? 'text-pink-600' : ''}`}>Summary</span>
          </div>
        </div>
      </div>

      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center ${activeStep === 4 ? 'py-4' : 'py-6'}`}>
        {activeStep === 2 && (
          <div className="flex justify-between items-center border-b border-slate-200 pb-4">
            <h1 className="text-lg sm:text-xl font-bold text-slate-800 tracking-tight text-left">
              Select Delivery Address
            </h1>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="text-xs font-bold text-[#f43397] hover:text-[#d01c75] tracking-wider uppercase cursor-pointer"
            >
              + ADD NEW ADDRESS
            </button>
          </div>
        )}
        {activeStep === 3 && (
          <h1 className="text-lg sm:text-xl font-bold text-slate-800 tracking-tight border-b border-slate-200 pb-4 text-left animate-fade-in">
            💳 Select Payment Method
          </h1>
        )}

        {errorMessage && (
          <div className="mt-4 p-4 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-bold rounded-2xl text-left animate-pulse">
            {errorMessage}
          </div>
        )}

        {activeStep < 4 ? (
          <form 
            onSubmit={handleCheckoutSubmit}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-6 items-start"
          >
            
            {/* Left Column: Shipping Address Form (Step 2) OR Payment Section (Step 3) */}
            <div className="lg:col-span-2 space-y-6">
              
              {activeStep === 2 ? (
                <div className="space-y-4 text-left animate-fade-in">

                  {savedAddresses.length > 0 ? (
                    <div className="space-y-3.5">
                      {savedAddresses.map((addr) => (
                        <div 
                          key={addr._id}
                          onClick={() => {
                            setSelectedAddressId(addr._id);
                            setAddress({
                              name: addr.name || '',
                              phone: addr.phone || '',
                              street: addr.street || '',
                              city: addr.city || '',
                              state: addr.state || '',
                              zipCode: addr.zipCode || '',
                            });
                          }}
                          className={`p-4 border rounded-md cursor-pointer transition-all text-left relative ${
                            selectedAddressId === addr._id
                              ? 'border-pink-500 bg-pink-50/5'
                              : 'border-slate-200 bg-white hover:border-slate-350'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2.5">
                            <div className="flex gap-3">
                              {/* Custom Radio Button */}
                              <div className="pt-0.5 shrink-0">
                                <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center ${
                                  selectedAddressId === addr._id ? 'border-pink-500 bg-white' : 'border-slate-350 bg-white'
                                }`}>
                                  {selectedAddressId === addr._id && (
                                    <div className="w-2.5 h-2.5 rounded-full bg-pink-500" />
                                  )}
                                </div>
                              </div>

                              {/* Address Details */}
                              <div className="space-y-1.5 min-w-0">
                                <span className="text-sm font-bold text-slate-800 block">{addr.name}</span>
                                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                                  {addr.street}, {addr.city}, {addr.state} - {addr.zipCode}
                                </p>
                                <p className="text-xs text-slate-500 font-bold pt-0.5">{addr.phone}</p>
                              </div>
                            </div>

                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditModal(addr);
                              }}
                              className="text-xs font-bold text-pink-650 hover:text-pink-700 cursor-pointer"
                            >
                              EDIT
                            </button>
                          </div>

                          {/* Selected Address Proceed Button - Only visible on desktop, hidden on mobile since mobile has sticky bottomsheet */}
                          {selectedAddressId === addr._id && (
                            <div className="mt-4 pt-3 border-t border-slate-100/60 hidden lg:block">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleProceedToPayment(e);
                                }}
                                className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-md text-xs font-bold transition-colors shadow-xs cursor-pointer text-center"
                              >
                                Deliver to this Address
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 bg-slate-50/50 border border-dashed border-slate-200 rounded-lg p-5">
                      <p className="text-xs font-bold text-slate-500 mb-4">No saved addresses found. Please add a new address to continue.</p>
                      <button
                        type="button"
                        onClick={handleOpenAddModal}
                        className="px-6 py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-xs font-bold uppercase transition-all shadow-xs cursor-pointer"
                      >
                        + Add New Address
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  
                  {/* Shipping summary preview */}
                  <div className="bg-white border border-slate-150 rounded-lg p-4 sm:p-5 shadow-xs space-y-3.5 text-left">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                      <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                        <Truck className="h-4 w-4 text-pink-500" />
                        Shipping Address Details
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveStep(2)}
                        className="text-xs font-black text-pink-500 hover:text-pink-600 flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="h-3 w-3" /> Edit Address
                      </button>
                    </div>
                    <div className="text-xs text-gray-600 space-y-1.5 pl-1 font-semibold">
                      <p className="font-extrabold text-gray-800 text-sm">{address.name}</p>
                      <p className="text-gray-500">{address.phone}</p>
                      <p className="leading-relaxed text-gray-700 font-medium">
                        {address.street}, {address.city}, {address.state} - {address.zipCode}
                      </p>
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div className="bg-white border border-slate-150 rounded-lg p-4 sm:p-5 shadow-xs space-y-3.5 text-left">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                      <CreditCard className="h-4 w-4 text-pink-500" />
                      Select Payment Mode
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label 
                        className={`p-4 border rounded-md cursor-pointer flex flex-col justify-between h-24 transition-all relative ${
                          paymentMethod === 'razorpay'
                            ? 'border-pink-500 bg-pink-50/10 shadow-sm'
                            : 'border-gray-200 hover:bg-gray-55'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="razorpay"
                          checked={paymentMethod === 'razorpay'}
                          onChange={() => setPaymentMethod('razorpay')}
                          className="absolute right-4 top-4 text-pink-500 focus:ring-pink-500 focus:ring-0 cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-slate-800">⚡ Online Payment (UPI / Cards)</span>
                        <span className="text-[10px] text-gray-400 font-semibold leading-relaxed">
                          Pay via cards, UPI, wallets using Razorpay gateway.
                        </span>
                      </label>

                      <label 
                        className={`p-4 border rounded-md cursor-pointer flex flex-col justify-between h-24 transition-all relative ${
                          paymentMethod === 'cod'
                            ? 'border-pink-500 bg-pink-50/10 shadow-sm'
                            : 'border-gray-200 hover:bg-gray-55'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="cod"
                          checked={paymentMethod === 'cod'}
                          onChange={() => setPaymentMethod('cod')}
                          className="absolute right-4 top-4 text-pink-500 focus:ring-pink-500 focus:ring-0 cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-slate-800">💵 Cash on Delivery (COD)</span>
                        <span className="text-[10px] text-gray-400 font-semibold leading-relaxed">
                          Pay cash at your doorstep. Extra ₹50 shipping applies.
                        </span>
                      </label>
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* Right Column: Pricing & Submit */}
            <div className="col-span-1">
              <div className="bg-white border border-gray-100 rounded-lg p-5 space-y-6 shadow-sm sticky top-24">
                <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2.5 text-left">🧾 Price Details</h3>

                <div className="space-y-4">
                  {/* Mini Item List */}
                  <div className="max-h-48 overflow-y-auto space-y-3.5 pr-1 divide-y divide-gray-55">
                    {checkoutItems.map((item, idx) => (
                      <div key={item._id || item.product?._id} className={`flex justify-between items-center text-xs ${idx > 0 ? 'pt-3' : ''}`}>
                        <span className="text-gray-500 max-w-[150px] truncate font-semibold">
                          {item.product?.name} <strong className="text-gray-700">x{item.quantity}</strong>
                        </span>
                        <span className="font-bold text-gray-800">
                          {formatPrice((item.product?.price || 0) * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Price Details */}
                  <div className="space-y-3 pt-4 border-t border-gray-100 text-xs text-gray-600 text-left font-semibold">
                    <div className="flex justify-between">
                      <span className="font-semibold">📦 Items Subtotal</span>
                      <span className="font-bold text-gray-800">{formatPrice(checkoutSubtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold">🚚 Delivery Charges</span>
                      <span className="font-bold text-gray-800">
                        {checkoutShipping === 0 ? 'FREE' : formatPrice(checkoutShipping)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-50 pt-4 text-sm font-extrabold text-gray-800">
                      <span>💰 Grand Total</span>
                      <span className="text-pink-600">{formatPrice(checkoutTotal)}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons based on active step - Hidden on mobile */}
                <div className="hidden lg:block">
                  {activeStep === 2 ? (
                    <button
                      type="button"
                      onClick={handleProceedToPayment}
                      className="w-full btn-primary-system h-12"
                    >
                      Proceed to Payment
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full btn-primary-system h-12"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin text-white" />
                          Processing Order...
                        </>
                      ) : paymentMethod === 'razorpay' ? (
                        <>
                          <ShieldCheck className="h-5 w-5 text-white" />
                          Secure Online Pay
                        </>
                      ) : (
                        'Place Cash Order'
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

          </form>
        ) : (
          /* Step 4: Order Summary Screen */
          <div className="pt-2 w-full text-left space-y-6">
            {createdOrderDetails && (
              <div className="space-y-6">
                
                {/* Success Banner */}
                <div className="bg-emerald-50/30 border border-emerald-100 rounded-md p-5 text-center space-y-2.5 shadow-xs">
                  <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto border-2 border-emerald-100 shadow-xs animate-pulse">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-800">Order Placed Successfully!</h2>
                  <p className="text-xs text-slate-500 font-semibold max-w-xl mx-auto leading-relaxed">
                    Thank you for shopping with Evrly. Your customized order has been registered and is being processed by our specialized sellers.
                  </p>
                </div>

                {/* Grid Layout (Same as Step 2/3) */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                  
                  {/* Left Column: Purchased Items list styled exactly as Image 4 */}
                  <div className="lg:col-span-2 space-y-4">
                    <h3 className="text-sm font-bold text-slate-800 pb-1 text-left">Product Details</h3>
                    
                    <div className="space-y-4">
                      {createdOrderDetails.items?.map((item, idx) => (
                        <div key={item._id || idx} className="bg-white border border-slate-200 rounded-md overflow-hidden shadow-xs text-left animate-fade-in">
                          {/* Estimated Delivery Bar */}
                          <div className="bg-slate-50 px-3 py-2 border-b border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                            <Truck className="h-4 w-4 text-slate-550 shrink-0" />
                            <span>Estimated Delivery by {getEstimatedDeliveryDate()}</span>
                          </div>

                          {/* Item details */}
                          <div className="p-3 flex gap-3 items-start justify-between">
                            <div className="flex gap-3">
                              {item.images?.[0] && (
                                <div className="w-14 h-14 rounded-md overflow-hidden bg-slate-50 border border-slate-150 shrink-0">
                                  <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                                </div>
                              )}
                              <div className="space-y-1 min-w-0">
                                <span className="text-xs font-bold text-slate-800 block uppercase leading-snug line-clamp-1">
                                  {item.name}
                                </span>
                                <span className="text-xs font-extrabold text-slate-800 block">
                                  {formatPrice(item.price)}
                                </span>
                                <span className="text-[10px] text-slate-500 font-bold block pt-0.5">
                                  Size: Free Size • Qty: {item.quantity}
                                </span>
                              </div>
                            </div>

                            {/* Edit Link (takes back to Cart page) */}
                            <button
                              type="button"
                              onClick={() => {
                                showToast("Edits are disabled once the order is placed.", "info");
                                router.push('/cart');
                              }}
                              className="text-xs font-extrabold text-[#f43397] hover:text-[#d01c75] cursor-pointer shrink-0"
                            >
                              EDIT
                            </button>
                          </div>

                          {/* Sold by footer */}
                          <div className="bg-slate-50/50 px-3 py-1.5 border-t border-slate-100 text-[10px] text-slate-500 font-semibold">
                            Sold by: Evrly Partner
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Address and Payment Cards styled exactly as Image 4 */}
                  <div className="col-span-1 space-y-4">
                    
                    {/* Shipping Destination */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-800 text-left">📍 Delivery Address</h4>
                      <div className="bg-white border border-slate-200 rounded-md p-4 shadow-xs text-left relative">
                        <div className="flex justify-between items-start">
                          <div className="text-xs text-slate-600 space-y-1 font-semibold pr-10">
                            <p className="font-extrabold text-slate-800 text-sm">{createdOrderDetails.shippingAddress?.name}</p>
                            <p className="leading-relaxed text-slate-500 font-medium">
                              {createdOrderDetails.shippingAddress?.street}, {createdOrderDetails.shippingAddress?.city}, {createdOrderDetails.shippingAddress?.state} - {createdOrderDetails.shippingAddress?.zipCode}
                            </p>
                            <p className="text-slate-500 font-bold pt-0.5">{createdOrderDetails.shippingAddress?.phone}</p>
                          </div>
                          
                          {/* EDIT Button */}
                          <button
                            type="button"
                            onClick={() => {
                              showToast("Edits are disabled once the order is placed.", "info");
                            }}
                            className="text-xs font-extrabold text-[#f43397] hover:text-[#d01c75] cursor-pointer"
                          >
                            EDIT
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Payment Info */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-800 text-left">Payment Mode</h4>
                      <div className="bg-white border border-slate-200 rounded-md p-4 shadow-xs text-left flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-800 uppercase">
                          {createdOrderDetails.paymentMethod === 'razorpay' ? 'Online Payment (Razorpay)' : 'Cash on Delivery'}
                        </span>
                        
                        {/* EDIT Button */}
                        <button
                          type="button"
                          onClick={() => {
                            showToast("Edits are disabled once the order is placed.", "info");
                          }}
                          className="text-xs font-extrabold text-[#f43397] hover:text-[#d01c75] cursor-pointer"
                        >
                          EDIT
                        </button>
                      </div>
                    </div>

                    {/* Order Value Summary Box */}
                    <div className="bg-white border border-slate-200 rounded-md p-4 shadow-xs text-left space-y-2.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-500">
                        <span>Subtotal Amount:</span>
                        <span className="font-bold text-slate-800">{formatPrice(createdOrderDetails.totalAmount - createdOrderDetails.shippingPrice)}</span>
                      </div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500">
                        <span>Delivery Charges:</span>
                        <span className="font-bold text-slate-800">{createdOrderDetails.shippingPrice === 0 ? 'FREE' : formatPrice(createdOrderDetails.shippingPrice)}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-slate-800">
                        <span>Grand Total:</span>
                        <span className="text-[#f43397]">{formatPrice(createdOrderDetails.totalAmount)}</span>
                      </div>
                    </div>

                  </div>

                </div>

                {/* Bottom Action CTAs */}
                <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
                  <button
                    type="button"
                    onClick={() => router.push(`/orders/${createdOrderDetails._id}`)}
                    className="flex-1 py-3 bg-pink-500 hover:bg-pink-600 text-white text-xs font-black rounded-xl shadow-lg shadow-pink-500/10 transition-all text-center cursor-pointer border-none"
                    style={{ border: 'none', outline: 'none' }}
                  >
                    Track Order Status
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/products')}
                    className="py-3 px-6 border border-slate-200 hover:bg-slate-50 text-slate-650 text-xs font-bold rounded-xl transition-all text-center cursor-pointer bg-white"
                  >
                    Continue Shopping
                  </button>
                </div>

              </div>
            )}
          </div>
        )}
      </div>

      {/* COD SUCCESS CONFIRMATION DIALOG POPUP */}
      {showCodSuccessModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center space-y-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto border border-emerald-100 animate-bounce">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-gray-800">Order Confirmed!</h3>
              <p className="text-xs text-gray-400 font-semibold max-w-xs mx-auto leading-relaxed">
                Your Cash on Delivery order has been successfully placed. Our sellers will start custom printing your surprises immediately!
              </p>
            </div>

            <button
              type="button"
              onClick={handleCodOk}
              className="w-full py-3.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer font-black"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Fixed Sticky Mobile continuation footer for Checkout */}
      {activeStep < 4 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 px-4 py-3 flex items-center gap-4 lg:hidden text-left">
          <div className="shrink-0 flex flex-col justify-center">
            <span className="text-base font-extrabold text-slate-800">Total: {formatPrice(checkoutTotal)}</span>
          </div>
          {activeStep === 2 ? (
            <button
              type="button"
              onClick={handleProceedToPayment}
              disabled={!selectedAddressId}
              className="flex-1 py-3 btn-primary-system cursor-pointer disabled:opacity-50"
            >
              Proceed to Payment
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCheckoutSubmit}
              disabled={loading}
              className="flex-1 py-3 btn-primary-system flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin text-white" />
              ) : paymentMethod === 'razorpay' ? (
                'Secure Online Pay'
              ) : (
                'Place Cash Order'
              )}
            </button>
          )}
        </div>
      )}

      {/* Address Form Popup Modal (Add/Edit) */}
      {showAddressModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white border border-slate-150 rounded-lg w-full max-w-lg shadow-xl overflow-hidden animate-slide-up text-left">
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-sm font-extrabold text-slate-800">
                {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddressModal(false)}
                className="text-slate-400 hover:text-slate-600 font-extrabold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModalAddress} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
                <input
                  id="address-name"
                  type="text"
                  name="name"
                  placeholder="E.g., John Doe"
                  value={address.name}
                  onChange={handleInputChange}
                  className={`w-full px-3.5 py-2 border rounded-lg text-xs font-semibold focus:outline-none transition-all ${
                    fieldErrors.name
                      ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
                      : 'border-slate-200 focus:ring-1 focus:ring-pink-500'
                  }`}
                />
                {fieldErrors.name && (
                  <p className="text-[10px] font-bold text-rose-500 mt-0.5">{fieldErrors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Contact Number</label>
                  <input
                    id="address-phone"
                    type="tel"
                    name="phone"
                    placeholder="10-digit mobile number"
                    value={address.phone}
                    onChange={handleInputChange}
                    className={`w-full px-3.5 py-2 border rounded-lg text-xs font-semibold focus:outline-none transition-all ${
                      fieldErrors.phone
                        ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
                        : 'border-slate-200 focus:ring-1 focus:ring-pink-500'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p className="text-[10px] font-bold text-rose-500 mt-0.5">{fieldErrors.phone}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pincode / Zip Code</label>
                  <input
                    id="address-zipCode"
                    type="text"
                    name="zipCode"
                    placeholder="E.g., 133104"
                    value={address.zipCode}
                    onChange={handleInputChange}
                    className={`w-full px-3.5 py-2 border rounded-lg text-xs font-semibold focus:outline-none transition-all ${
                      fieldErrors.zipCode
                        ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
                        : 'border-slate-200 focus:ring-1 focus:ring-pink-500'
                    }`}
                  />
                  {fieldErrors.zipCode && (
                    <p className="text-[10px] font-bold text-rose-500 mt-0.5">{fieldErrors.zipCode}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Street Address & Landmark</label>
                <input
                  id="address-street"
                  type="text"
                  name="street"
                  placeholder="Flat no., Building name, Street address"
                  value={address.street}
                  onChange={handleInputChange}
                  className={`w-full px-3.5 py-2 border rounded-lg text-xs font-semibold focus:outline-none transition-all ${
                    fieldErrors.street
                      ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
                      : 'border-slate-200 focus:ring-1 focus:ring-pink-500'
                  }`}
                />
                {fieldErrors.street && (
                  <p className="text-[10px] font-bold text-rose-500 mt-0.5">{fieldErrors.street}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">City</label>
                  <input
                    id="address-city"
                    type="text"
                    name="city"
                    placeholder="E.g., Ambala"
                    value={address.city}
                    onChange={handleInputChange}
                    className={`w-full px-3.5 py-2 border rounded-lg text-xs font-semibold focus:outline-none transition-all ${
                      fieldErrors.city
                        ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
                        : 'border-slate-200 focus:ring-1 focus:ring-pink-500'
                    }`}
                  />
                  {fieldErrors.city && (
                    <p className="text-[10px] font-bold text-rose-500 mt-0.5">{fieldErrors.city}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">State</label>
                  <input
                    id="address-state"
                    type="text"
                    name="state"
                    placeholder="E.g., Haryana"
                    value={address.state}
                    onChange={handleInputChange}
                    className={`w-full px-3.5 py-2 border rounded-lg text-xs font-semibold focus:outline-none transition-all ${
                      fieldErrors.state
                        ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
                        : 'border-slate-200 focus:ring-1 focus:ring-pink-500'
                    }`}
                  />
                  {fieldErrors.state && (
                    <p className="text-[10px] font-bold text-rose-500 mt-0.5">{fieldErrors.state}</p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3.5">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-650 rounded-lg text-xs font-bold hover:bg-slate-55 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
