'use client';

import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, ChevronRight } from 'lucide-react';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState(null);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulate support ticket API submission
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    }, 1200);
  };

  const faqs = [
    {
      q: 'How long does it take to customize and dispatch an order?',
      a: 'Most of our customized items, such as name engraving mugs and shadow lamps, require 24-48 hours to craft. The seller will package and hand over the item to the courier within 3 days of order confirmation.'
    },
    {
      q: 'Can I request a refund if the custom engraving has an error?',
      a: 'Personalized items cannot be returned because they are tailor-made. However, if the product arrives damaged or the customization detail differs from what you typed, our Support Team will coordinate a quick replacement or refund!'
    },
    {
      q: 'How do I add customized photos or specific layout designs?',
      a: 'When viewing a custom product, you can enter text instructions in the provided form. For photo uploads or advanced design requests, the seller will contact you via WhatsApp/Email shortly after you place the order.'
    },
    {
      q: 'Is shipping free across India?',
      a: 'Yes, shipping is completely free for all orders above ₹500. For orders below ₹500, a flat nominal delivery fee of ₹50 is added at checkout.'
    },
    {
      q: 'Is checkout secure on Evrly - Your Customized GiftStore?',
      a: 'Yes! We use Razorpay to process payments. All transactions are fully encrypted, securing your UPI, cards, and netbanking credentials.'
    }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16 space-y-16 text-gray-700">
      
      {/* Page Header */}
      <div className="space-y-3 text-center">
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">Contact Customer Support</h1>
        <p className="text-sm text-slate-400 font-medium max-w-xl mx-auto">
          Have questions about order tracking, customization options, or payments? Drop us a line below or browse our FAQs.
        </p>
      </div>

      {/* Responsive Grid: 1 column on mobile/tablet, 2 columns on laptop/desktop (lg and above) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start pt-2">
        
        {/* Left Column: FAQ Accordion Section */}
        <div className="w-full space-y-6">
          <div className="space-y-1.5 text-left">
            <h2 className="text-xl sm:text-2xl font-black text-slate-800">Frequently Asked Questions</h2>
            <p className="text-xs text-slate-400 font-medium">Everything you need to know about customizing and ordering surprise gifts</p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div 
                key={idx} 
                className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-[0_2px_8px_rgba(0,0,0,0.01)] hover:shadow-xs transition-all duration-300"
              >
                <button
                  type="button"
                  onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between text-left font-black text-xs sm:text-[13px] text-slate-700 hover:text-pink-600 transition-colors px-5 py-4 cursor-pointer bg-white border-0 outline-none"
                >
                  <span>{faq.q}</span>
                  <ChevronRight
                    className={`h-4 w-4 text-slate-400 transform transition-transform duration-300 ${
                      expandedFaq === idx ? 'rotate-90 text-pink-600' : ''
                    }`}
                  />
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${
                    expandedFaq === idx ? 'max-h-40 border-t border-slate-100/50 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <p className="text-xs sm:text-[11.5px] text-slate-500 leading-relaxed font-semibold bg-slate-50/50 px-5 py-3.5">
                    {faq.a}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Redesigned Support Form */}
        <div className="w-full">
          <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
            <h3 className="text-sm font-black text-slate-800 border-b border-slate-100 pb-3">Send Support Request</h3>
            
            {submitted ? (
              <div className="p-6 bg-green-50 border border-green-100 rounded-2xl text-center space-y-3 animate-fade-in">
                <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-green-800">Message Submitted Successfully</h4>
                  <p className="text-xs text-green-600 font-medium">
                    We have created a support ticket. Our team will review details and reply to your email within 24 hours.
                  </p>
                </div>
                <button
                  onClick={() => setSubmitted(false)}
                  className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Your Name</label>
                    <input
                      type="text"
                      required
                      placeholder="John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-pink-500 focus:outline-none transition-colors font-semibold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Email Address</label>
                    <input
                      type="email"
                      required
                      placeholder="john@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-pink-500 focus:outline-none transition-colors font-semibold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Order cancellation help"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-pink-500 focus:outline-none transition-colors font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Message details</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Provide details about your query..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-pink-500 focus:outline-none transition-colors font-semibold resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Send className="h-4 w-4" />
                  {loading ? 'Sending Request...' : 'Send Message'}
                </button>

              </form>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
