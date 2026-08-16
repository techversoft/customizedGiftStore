'use client';

import React from 'react';
import Link from 'next/link';
import { Gift, Mail, Phone, MapPin, Heart } from 'lucide-react';
import { usePwa } from '../../context/PwaContext';

export default function Footer() {
  const { isPwa } = usePwa();
  if (isPwa) return null;
  return (
    <footer className="bg-[#232f3e] text-[#eaeded] mt-auto border-t border-[#313f50] shadow-[0_-4px_20px_rgba(0,0,0,0.1)]">
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">

        {/* Footer Top Grid */}
        <div className="flex flex-col md:flex-row justify-between gap-8 md:gap-12 lg:gap-16">

          {/* Column 1: Brand Info */}
          <div className="space-y-4 max-w-sm md:max-w-md flex-1">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg overflow-hidden bg-white flex items-center justify-center border border-slate-200/50 shadow-sm transition-transform hover:scale-105 duration-200">
                <img src="/logo.png" alt="Evrly - Your Customized GiftStore Logo" className="w-full h-full object-cover" />
              </div>
              <span className="text-base sm:text-lg font-bold tracking-tight text-white font-sans">
                Evrly - Your Customized GiftStore
              </span>
            </div>
            <p className="text-[13px] text-[#ccc] leading-relaxed font-medium tracking-wide font-sans">
              India's premium custom gifting marketplace. Helping you craft personalized surprises for birthdays, anniversaries, and milestones. We offer premium photo framing, custom coffee mugs, surprise gift boxes, and customized engravings designed to capture your special moments forever. Share love with handcrafted gifts built with attention to detail and delivered quickly across all locations in India.
            </p>
          </div>

          {/* Column 2: Categories */}
          <div className="min-w-[160px] md:mx-auto">
            <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider mb-4 font-sans relative after:content-[''] after:absolute after:bottom-[-6px] after:left-0 after:w-8 after:h-[2px] after:bg-[#f43397]">Shop Categories</h3>
            <ul className="space-y-2.5 text-[13px] font-sans pt-1">
              <li>
                <Link href="/products?category=birthday-gifts" className="text-[#ddd] hover:text-[#f43397] hover:underline transition-all duration-200 font-medium tracking-wide">
                  Birthday Gifts
                </Link>
              </li>
              <li>
                <Link href="/products?category=anniversary-gifts" className="text-[#ddd] hover:text-[#f43397] hover:underline transition-all duration-200 font-medium tracking-wide">
                  Anniversary Gifts
                </Link>
              </li>
              <li>
                <Link href="/products?category=corporate-gifts" className="text-[#ddd] hover:text-[#f43397] hover:underline transition-all duration-200 font-medium tracking-wide">
                  Corporate Gifts
                </Link>
              </li>
              <li>
                <Link href="/products?category=personalized-mugs" className="text-[#ddd] hover:text-[#f43397] hover:underline transition-all duration-200 font-medium tracking-wide">
                  Personalized Mugs
                </Link>
              </li>
              <li>
                <Link href="/products?category=custom-frames" className="text-[#ddd] hover:text-[#f43397] hover:underline transition-all duration-200 font-medium tracking-wide">
                  Custom Frames
                </Link>
              </li>
              <li>
                <Link href="/products?category=surprise-boxes" className="text-[#ddd] hover:text-[#f43397] hover:underline transition-all duration-200 font-medium tracking-wide">
                  Surprise Boxes
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Techversoft Corporate Details */}
          <div className="space-y-3 max-w-sm flex-1">
            <div className="w-full">
              <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider mb-4 font-sans relative after:content-[''] after:absolute after:bottom-[-6px] after:left-0 after:w-8 after:h-[2px] after:bg-[#f43397]">Corporate Office</h3>
              <div className="text-[13px] text-[#ccc] space-y-3 font-sans pt-1">
                <p className="leading-relaxed font-medium tracking-wide">
                  <strong className="text-white font-bold">Techversoft Innovations</strong>, near Govt School, Khuda Khurd, Ambala Cantt, Salarheri, Haryana 133104.
                </p>
                <p className="text-[11.5px] text-[#aaa] leading-relaxed font-medium">
                  IT and software company providing web, mobile, UI/UX and custom software solutions.
                </p>
              </div>

              <ul className="space-y-2 pt-3 text-[12.5px] text-[#ddd] font-sans">
                <li className="flex items-center gap-2 font-medium">
                  <Phone className="h-3.5 w-3.5 text-[#f43397] shrink-0" />
                  <span>+91 98765 43210</span>
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Mail className="h-3.5 w-3.5 text-[#f43397] shrink-0" />
                  <span>info@techversoft.com</span>
                </li>
              </ul>
            </div>
          </div>

        </div>

        {/* Footer Bottom Block */}
        <div className="mt-12 pt-8 border-t border-slate-700/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#aaa] font-sans font-medium">
          <p>© {new Date().getFullYear()} Evrly - Your Customized GiftStore. Developed by Techversoft Innovations. All rights reserved.</p>
          <p className="flex items-center gap-1 text-[#bbb]">
            Made with <Heart className="h-3 w-3 text-[#f43397] fill-[#f43397] animate-pulse" /> for customized memories
          </p>
        </div>

        {/* Legal and compliance policy routes links */}
        <div className="mt-6 pt-4 border-t border-slate-700/20 flex flex-wrap justify-center sm:justify-start gap-x-6 gap-y-2 text-[11.5px] text-[#ddd] font-bold font-sans">
          <Link href="/about" className="hover:text-[#f43397] hover:underline transition-all duration-200">About Us</Link>
          <Link href="/contact" className="hover:text-[#f43397] hover:underline transition-all duration-200">Contact Us</Link>
          <Link href="/privacy" className="hover:text-[#f43397] hover:underline transition-all duration-200">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-[#f43397] hover:underline transition-all duration-200">Terms & Conditions</Link>
          <Link href="/refund" className="hover:text-[#f43397] hover:underline transition-all duration-200">Refund Policy</Link>
          <Link href="/shipping" className="hover:text-[#f43397] hover:underline transition-all duration-200">Shipping Policy</Link>
        </div>

      </div>
    </footer>
  );
}
