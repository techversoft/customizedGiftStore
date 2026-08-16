'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatDate, formatPrice } from '../../../utils/format';
import { 
  Users, 
  User, 
  Loader2, 
  ArrowLeft,
  Calendar,
  CreditCard,
  ShoppingBag,
  Clock,
  ChevronRight,
  Edit2
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function AdminUsersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Core state
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Search & Filter controls
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Lazy details drawer state
  const [selectedDetailId, setSelectedDetailId] = useState(null);
  const [detailsUser, setDetailsUser] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Drawer role edit state
  const [isEditingRole, setIsEditingRole] = useState(false);
  const [editRole, setEditRole] = useState('');

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 450);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch paginated users list
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: debouncedSearch,
        role: roleFilter,
        sort
      };
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.users || []);
      setTotalPages(data.pages || 1);
    } catch (error) {
      console.error('Error fetching users:', error);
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
      fetchUsers();
    }
  }, [session, status, page, debouncedSearch, roleFilter, sort]);

  // Lazy load user profile details
  useEffect(() => {
    if (!selectedDetailId) {
      setDetailsUser(null);
      setIsEditingRole(false);
      return;
    }
    const fetchUserDetails = async () => {
      try {
        setDetailsLoading(true);
        const { data } = await api.get(`/admin/users/${selectedDetailId}/details`);
        setDetailsUser(data);
      } catch (err) {
        console.error('Error fetching user details:', err);
        alert('Failed to load user details.');
      } finally {
        setDetailsLoading(false);
      }
    };
    fetchUserDetails();
  }, [selectedDetailId]);

  // Initialize edit inputs when detailsUser loads
  useEffect(() => {
    if (detailsUser) {
      setEditRole(detailsUser.user?.role || 'customer');
    }
  }, [detailsUser]);

  // Role modification handler
  const handleRoleChange = async (userId, newRole) => {
    try {
      setActionLoadingId(userId);
      await api.put(`/admin/users/${userId}/role`, { role: newRole });
      fetchUsers();
      // Reload drawer details
      const { data } = await api.get(`/admin/users/${userId}/details`);
      setDetailsUser(data);
      setIsEditingRole(false);
      alert('User role updated successfully.');
    } catch (error) {
      console.error('Error updating user role:', error);
      alert('Failed to update role. Please try again.');
    } finally {
      setActionLoadingId(null);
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
          Registered Users Management
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Perform server-side user lookup, privilege role configurations, and audit order histories
        </p>
      </div>

      {/* Filter and search controls panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Search bar */}
        <div className="lg:col-span-2">
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Search Users</label>
          <input
            type="text"
            placeholder="Search by ID, name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs font-medium border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500"
          />
        </div>

        {/* Role Filter */}
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Account Role</label>
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
          >
            <option value="all">All Roles</option>
            <option value="customer">Customer</option>
            <option value="seller">Seller</option>
            <option value="admin">Admin</option>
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
            <option value="newest">Newest Registered</option>
            <option value="oldest">Oldest Registered</option>
            <option value="nameAsc">Name: A to Z</option>
            <option value="nameDesc">Name: Z to A</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center w-full space-y-3.5">
          <div className="w-16 h-16 bg-gray-50 text-slate-400 rounded-full flex items-center justify-center shadow-sm">
            <Users className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">No platform accounts found</h3>
            <p className="text-xs text-slate-450">
              No matching profiles found in the user directory query.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Users Table */}
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/10 border-b border-gray-100 font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
                    <th className="p-4 pl-6">User Account</th>
                    <th className="p-4">Email ID</th>
                    <th className="p-4">Role Badge</th>
                    <th className="p-4">Registered Date</th>
                    <th className="p-4 pr-6 text-center">Fulfill Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-slate-650 font-medium">
                  {users.map((user) => {
                    const isCurrentUser = session?.user?.id === user._id;
                    const avatar = user.image || user.profilePicture;

                    return (
                      <tr key={user._id} className="hover:bg-gray-50/20 transition-colors">
                        
                        <td className="p-4 pl-6 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full border border-slate-100/50 bg-slate-50 text-slate-500 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {avatar ? (
                              <img src={avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <User className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <span className="font-bold text-slate-800 block">{user.name}</span>
                            {isCurrentUser && (
                              <span className="text-[9px] text-pink-600 font-extrabold">(You)</span>
                            )}
                          </div>
                        </td>

                        <td className="p-4 font-mono">{user.email}</td>

                        <td className="p-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                            user.role === 'admin'
                              ? 'bg-red-50 text-red-700'
                              : user.role === 'seller'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {user.role}
                          </span>
                        </td>

                        <td className="p-4">{formatDate(user.createdAt)}</td>

                        <td className="p-4 pr-6 text-center">
                          <button
                            onClick={() => setSelectedDetailId(user._id)}
                            className="px-2.5 py-1.5 border border-pink-200 hover:bg-pink-50 text-pink-650 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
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

      {/* User Detail Drawer (Slide-in sheet from right to left) */}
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
                <h3 className="text-base font-bold text-slate-800">User Audit Profile</h3>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5">Global account audit and order logs</p>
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
            ) : detailsUser ? (
              <div className="space-y-6 flex-grow pb-10 text-xs">
                {/* Account Details info */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                    <span className="flex items-center gap-2 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                      <User className="h-4 w-4" />
                      Account Identity
                    </span>
                    {!isEditingRole && (session?.user?.id !== detailsUser.user?._id) && (
                      <button
                        onClick={() => setIsEditingRole(true)}
                        className="text-pink-655 hover:text-pink-850 font-extrabold flex items-center gap-1 cursor-pointer text-[10px]"
                      >
                        <Edit2 className="h-3 w-3" />
                        Edit Role
                      </button>
                    )}
                  </div>

                  {isEditingRole ? (
                    <div className="p-4 bg-slate-50 border border-gray-200 rounded-xl space-y-3 font-medium">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Change Account Privilege</label>
                        <select
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-750 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
                        >
                          <option value="customer">Customer</option>
                          <option value="seller">Seller</option>
                          <option value="admin">Administrator</option>
                        </select>
                      </div>

                      <div className="flex gap-2 justify-end pt-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingRole(false)}
                          className="px-3 py-1.5 border border-gray-300 rounded-lg font-bold text-slate-505 hover:bg-white text-[10px] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={actionLoadingId === detailsUser.user?._id}
                          onClick={() => handleRoleChange(detailsUser.user?._id, editRole)}
                          className="px-3.5 py-1.5 bg-pink-650 text-white rounded-lg font-bold text-[10px] hover:bg-pink-700 cursor-pointer flex items-center gap-1"
                        >
                          {actionLoadingId === detailsUser.user?._id ? (
                            <Loader2 className="h-3 w-3 animate-spin text-white" />
                          ) : (
                            'Save Role'
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                      <div className="col-span-2">
                        <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">User ID</span>
                        <strong className="text-slate-700 font-mono block select-all truncate text-[10px] font-medium mt-0.5" title={detailsUser.user?._id}>{detailsUser.user?._id}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Account Name</span>
                        <strong className="text-slate-800 text-xs font-semibold mt-0.5">{detailsUser.user?.name}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Account Role</span>
                        <strong className="text-slate-800 text-xs font-semibold uppercase mt-0.5">{detailsUser.user?.role}</strong>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Email ID</span>
                        <strong className="text-slate-800 text-xs font-semibold font-mono mt-0.5">{detailsUser.user?.email}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Contact Phone</span>
                        <strong className="text-slate-805 text-xs font-semibold font-mono mt-0.5">{detailsUser.user?.phoneNumber || 'N/A'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Registered Date</span>
                        <strong className="text-slate-800 text-xs font-semibold block mt-0.5">{formatDate(detailsUser.user?.createdAt)}</strong>
                      </div>
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <ShoppingBag className="h-4 w-4" />
                    Purchase History Statistics
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Total Orders placed</span>
                      <strong className="text-slate-800 font-bold text-sm block mt-0.5">{detailsUser.stats?.totalOrders} orders</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Total money spent</span>
                      <strong className="text-emerald-600 font-extrabold text-sm block mt-0.5">{formatPrice(detailsUser.stats?.totalSpend)}</strong>
                    </div>
                  </div>
                </div>

                {/* Recent orders */}
                <div className="space-y-3 font-medium">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <Clock className="h-4 w-4" />
                    Recent Activity Logs (5 Orders)
                  </div>
                  {detailsUser.stats?.recentOrders?.length > 0 ? (
                    <div className="space-y-2">
                      {detailsUser.stats.recentOrders.map((ord, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-center hover:bg-slate-100/55 transition-colors">
                          <div className="space-y-1">
                            <span className="font-bold text-slate-850 block text-[10px] uppercase font-mono">ID: {ord._id.substring(12).toUpperCase()}</span>
                            <span className="text-[9px] text-slate-400 font-semibold block">{formatDate(ord.createdAt)}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-pink-600 font-extrabold block text-[10px]">{formatPrice(ord.totalAmount)}</span>
                            <span className="bg-white border border-gray-200 rounded px-1.5 py-0.5 capitalize text-[8px] font-bold text-slate-500 inline-block mt-0.5">
                              {ord.paymentStatus}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-405 pl-1">No orders found for this customer.</p>
                  )}
                </div>

              </div>
            ) : (
              <div className="text-center py-10 text-slate-400 font-bold">User details returned null.</div>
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
