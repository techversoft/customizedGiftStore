'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice } from '../../../utils/format';
import { 
  ShieldAlert, 
  Users, 
  Store, 
  ShoppingBag, 
  IndianRupee, 
  PackageOpen, 
  ChevronRight,
  Loader2 
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function AdminDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    if (session && session.user.role !== 'admin') {
      router.push('/');
      return;
    }

    const fetchAdminStats = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/admin/dashboard');
        setStats(data);
      } catch (error) {
        console.error('Error fetching admin statistics:', error);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated') {
      fetchAdminStats();
    }
  }, [session, status]);

  if (status === 'loading' || loading) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <ShieldAlert className="h-10 w-10 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold">Failed to load Admin Panel</h2>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      
      {/* Welcome banner — aligned with Seller welcome style */}
      <div className="space-y-1 pt-1">
        <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
          Welcome back, {session?.user?.name ? session.user.name.split(' ')[0] : 'Admin'}!
        </h1>
        <p className="text-xs text-gray-400">
          Control Dashboard — Moderate products, verify vendors &amp; manage orders
        </p>
      </div>

      {/* KPI stats blocks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            label: 'Total Platform Sales',
            value: formatPrice(stats.totalSales),
            icon: IndianRupee,
            isSolid: true,
          },
          {
            label: 'Total Users Registered',
            value: stats.totalUsers,
            icon: Users,
          },
          {
            label: 'Active Vendor Shops',
            value: stats.totalSellers,
            icon: Store,
          },
          {
            label: 'Platform Products',
            value: stats.totalProducts,
            icon: ShoppingBag,
          },
        ].map((card, idx) => {
          const Icon = card.icon;
          if (card.isSolid) {
            return (
              <div key={idx} style={{
                background: 'linear-gradient(135deg, #ec4899, #db2777)',
                borderRadius: 12,
                padding: '20px',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                height: 120,
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{card.label}</span>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,255,255,0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', flexShrink: 0, marginLeft: 8,
                  }}>
                    <Icon style={{ width: 16, height: 16 }} />
                  </div>
                </div>
                <p style={{ fontSize: 24, fontWeight: 900, color: '#ffffff', letterSpacing: '-0.03em', lineHeight: 1, margin: 0 }}>{card.value}</p>
              </div>
            );
          }
          return (
            <div key={idx} style={{
              background: '#fff',
              borderRadius: 12,
              padding: '20px',
              border: '1px solid #f1f5f9',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: 120,
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{card.label}</span>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', border: '1px solid #e2e8f0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#94a3b8', flexShrink: 0, marginLeft: 8,
                }}>
                  <Icon style={{ width: 16, height: 16 }} />
                </div>
              </div>
              <p style={{ fontSize: 24, fontWeight: 900, color: '#1e293b', letterSpacing: '-0.03em', lineHeight: 1, margin: 0 }}>{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Payouts & Financials KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            label: 'Commission Earnings',
            value: formatPrice(stats.commissionEarnings),
            icon: IndianRupee,
            isSolid: true,
          },
          {
            label: 'Total Settled Payouts',
            value: formatPrice(stats.totalPayouts),
            icon: IndianRupee,
          },
          {
            label: 'Pending Payout Requests',
            value: `${stats.pendingPayoutsCount} requests`,
            icon: PackageOpen,
          },
          {
            label: 'Pending Payout Amount',
            value: formatPrice(stats.pendingPayoutsAmount),
            icon: IndianRupee,
          },
        ].map((card, idx) => {
          const Icon = card.icon;
          if (card.isSolid) {
            return (
              <div key={idx} style={{
                background: 'linear-gradient(135deg, #ec4899, #db2777)',
                borderRadius: 12,
                padding: '20px',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                height: 120,
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{card.label}</span>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,255,255,0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', flexShrink: 0, marginLeft: 8,
                  }}>
                    <Icon style={{ width: 16, height: 16 }} />
                  </div>
                </div>
                <p style={{ fontSize: 24, fontWeight: 900, color: '#ffffff', letterSpacing: '-0.03em', lineHeight: 1, margin: 0 }}>{card.value}</p>
              </div>
            );
          }
          return (
            <div key={idx} style={{
              background: '#fff',
              borderRadius: 12,
              padding: '20px',
              border: '1px solid #f1f5f9',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: 120,
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{card.label}</span>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', border: '1px solid #e2e8f0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#94a3b8', flexShrink: 0, marginLeft: 8,
                }}>
                  <Icon style={{ width: 16, height: 16 }} />
                </div>
              </div>
              <p style={{ fontSize: 24, fontWeight: 900, color: '#1e293b', letterSpacing: '-0.03em', lineHeight: 1, margin: 0 }}>{card.value}</p>
            </div>
          );
        })}
      </div>


      {/* Admin Quick Moderation Hub link lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Moderation links */}
        <div className="card-custom-system space-y-4">
          <h3 className="text-sm font-bold text-gray-800 border-b border-gray-50 pb-3">Moderation Pipelines</h3>
          
          <div className="space-y-3">
            <Link 
              href="/admin/sellers"
              className="flex justify-between items-center p-4 bg-gray-50/50 hover:bg-pink-50/20 border border-gray-100 hover:border-pink-200/50 rounded-2xl transition-all cursor-pointer group"
            >
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-gray-700">Pending Seller Registrations</h4>
                <p className="text-[10px] text-gray-400">Applications waiting for GSTIN/Bank validation</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-pink-600">
                {stats.pendingSellersCount} applications
                <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link 
              href="/admin/payouts"
              className="flex justify-between items-center p-4 bg-gray-50/50 hover:bg-pink-50/20 border border-gray-100 hover:border-pink-200/50 rounded-2xl transition-all cursor-pointer group"
            >
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-gray-700">Seller Settlement Payouts</h4>
                <p className="text-[10px] text-gray-400">Review pending withdrawal requests and log transfers</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-pink-600">
                {stats.pendingPayoutsCount} pending
                <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link 
              href="/admin/products"
              className="flex justify-between items-center p-4 bg-gray-50/50 hover:bg-indigo-50/20 border border-gray-100 hover:border-indigo-200/50 rounded-2xl transition-all cursor-pointer group"
            >
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-gray-700">Pending Product Submissions</h4>
                <p className="text-[10px] text-gray-400">New customizable gifts requiring image audit</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-600">
                {stats.pendingProductsCount} items
                <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link 
              href="/admin/users"
              className="flex justify-between items-center p-4 bg-gray-50/50 hover:bg-emerald-50/20 border border-gray-100 hover:border-emerald-200/50 rounded-2xl transition-all cursor-pointer group"
            >
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-gray-700">Manage Users & Roles</h4>
                <p className="text-[10px] text-gray-400">View registered users and change system roles</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-600">
                Manage Users
                <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link 
              href="/admin/orders"
              className="flex justify-between items-center p-4 bg-gray-50/50 hover:bg-amber-50/20 border border-gray-100 hover:border-amber-200/50 rounded-2xl transition-all cursor-pointer group"
            >
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-gray-700">Global Orders Management</h4>
                <p className="text-[10px] text-gray-400">View and update statuses for all platform orders</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-600">
                Manage Orders
                <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </div>
        </div>

        {/* Recent Order activities logs */}
        <div className="card-custom-system space-y-4">
          <h3 className="text-sm font-bold text-gray-800 border-b border-gray-50 pb-3">Recent Sales</h3>
          
          {stats.recentOrders?.length === 0 ? (
            <p className="text-xs text-gray-400 italic py-4 pl-2">No orders placed on the platform yet.</p>
          ) : (
            <div className="divide-y divide-gray-50 text-xs">
              {stats.recentOrders?.map((ord) => (
                <div key={ord._id} className="py-2.5 flex justify-between items-center">
                  <div className="space-y-0.5">
                    <span className="font-bold text-gray-700">ID: {ord._id.substring(12).toUpperCase()}</span>
                    <span className="text-[10px] text-gray-400 block font-semibold">User: {ord.user?.name}</span>
                  </div>
                  <div className="text-right space-y-0.5">
                    <span className="font-bold text-gray-800">{formatPrice(ord.totalAmount)}</span>
                    <span className={`px-1.5 py-0.5 text-[8px] font-bold rounded block ${
                      ord.paymentStatus === 'paid' ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {ord.paymentStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
