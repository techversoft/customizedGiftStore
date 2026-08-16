'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice } from '../../../utils/format';
import { 
  Check, 
  X, 
  ShoppingBag, 
  ShieldCheck, 
  Wand2, 
  DollarSign, 
  Loader2,
  Trash2,
  Eye,
  EyeOff,
  ChevronRight,
  Store,
  Layers,
  AlertCircle
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function AdminProductsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Core state
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Search & Filter controls
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Data maps
  const [categories, setCategories] = useState([]);

  // Detail drawer state
  const [selectedDetailId, setSelectedDetailId] = useState(null);
  const [detailsProduct, setDetailsProduct] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Custom Confirmation state
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Load filter dimensions (categories)
  useEffect(() => {
    const loadDimensions = async () => {
      try {
        const { data } = await api.get('/categories');
        setCategories(data || []);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    };
    if (status === 'authenticated') {
      loadDimensions();
    }
  }, [status]);

  // Fetch paginated products list
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: debouncedSearch,
        status: statusFilter,
        stock: stockFilter,
        sort
      };
      if (categoryFilter !== 'all') {
        params.category = categoryFilter;
      }
      const { data } = await api.get('/admin/products', { params });
      setProducts(data.products || []);
      setTotalPages(data.pages || 1);
    } catch (error) {
      console.error('Error fetching admin products:', error);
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
      fetchProducts();
    }
  }, [session, status, page, debouncedSearch, statusFilter, stockFilter, categoryFilter, sort]);

  // Lazy load product detail profile
  useEffect(() => {
    if (!selectedDetailId) {
      setDetailsProduct(null);
      return;
    }
    const fetchProductDetails = async () => {
      try {
        setDetailsLoading(true);
        const { data } = await api.get(`/admin/products/${selectedDetailId}`);
        setDetailsProduct(data);
      } catch (err) {
        console.error('Error fetching product details:', err);
        alert('Failed to load product details.');
      } finally {
        setDetailsLoading(false);
      }
    };
    fetchProductDetails();
  }, [selectedDetailId]);

  // Admin approves or rejects pending listing
  const handleApprove = async (id, approve) => {
    try {
      setActionLoadingId(id);
      await api.put(`/admin/products/${id}/approve`, { approve });
      alert(approve ? 'Product catalog approved!' : 'Product submission rejected.');
      fetchProducts();
    } catch (error) {
      console.error('Error verifying product:', error);
      alert('Action failed. Please try again.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Admin toggles active status
  const handleToggleActive = async (id) => {
    try {
      setActionLoadingId(id);
      await api.put(`/admin/products/${id}/toggle`);
      fetchProducts();
    } catch (error) {
      console.error('Error toggling product status:', error);
      alert('Failed to update product state.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Admin deletes catalog listing
  const handleDeleteProduct = async (id) => {
    try {
      setActionLoadingId(id);
      await api.delete(`/admin/products/${id}`);
      fetchProducts();
      alert('Product deleted successfully.');
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product.');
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
    <div className="w-full p-0 space-y-6 text-left">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
          Global Product Catalog Control
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Perform administrative verification, stock level inspection, and catalog visibility configuration
        </p>
      </div>

      {/* Filter and search controls row (direct screen layout) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Search bar */}
        <div className="lg:col-span-2">
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Search Products</label>
          <input
            type="text"
            placeholder="Search by ID, name, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs font-medium border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500"
          />
        </div>

        {/* Status filter */}
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Approved">Approved</option>
            <option value="Draft">Draft</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Categories Filter */}
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            className="w-full text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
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
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priceDesc">Price: High to Low</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="stockDesc">Stock: High to Low</option>
            <option value="stockAsc">Stock: Low to High</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-pink-500" />
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center w-full space-y-3.5">
          <div className="w-16 h-16 bg-gray-50 text-slate-400 rounded-full flex items-center justify-center shadow-sm">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">No products found</h3>
            <p className="text-xs text-slate-450">
              No matching listings in the product database query.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Products Table list format */}
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/10 border-b border-gray-100 font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
                    <th className="p-4 pl-6">Product Details</th>
                    <th className="p-4">Seller Info</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 pr-6 text-center">Fulfill Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-slate-650 font-medium">
                  {products.map((prod) => (
                    <tr key={prod._id} className="hover:bg-gray-50/20 transition-colors">
                      
                      {/* Product Details */}
                      <td className="p-4 pl-6 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-50 border border-gray-100 flex-shrink-0">
                          <img src={prod.images?.[0]} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-bold text-slate-800 block truncate max-w-[200px]" title={prod.name}>
                            {prod.name}
                          </span>
                          <span className="text-[10px] text-slate-400 capitalize block">
                            {prod.category?.name || 'Uncategorized'}
                          </span>
                        </div>
                      </td>

                      {/* Seller Info */}
                      <td className="p-4">
                        <span className="text-slate-800 block font-bold">{prod.seller?.name || 'Unknown'}</span>
                        <span className="text-[10px] text-slate-400 block font-mono select-all">{prod.seller?.email}</span>
                      </td>

                      {/* Price */}
                      <td className="p-4 font-extrabold text-pink-600">
                        {formatPrice(prod.price)}
                      </td>

                      {/* Stock */}
                      <td className="p-4 font-bold">
                        <span className={prod.stock > 0 ? 'text-slate-700' : 'text-red-500'}>
                          {prod.stock} items
                        </span>
                      </td>

                      {/* Status */}
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase inline-block ${
                          prod.status === 'Active'
                            ? 'bg-green-50 text-green-600 border border-green-105'
                            : prod.status === 'Pending Approval'
                            ? 'bg-amber-50 text-amber-600 border border-amber-105'
                            : 'bg-gray-100 text-gray-500'
                        }`}>
                          {prod.status}
                        </span>
                      </td>

                      {/* Actions Control */}
                      <td className="p-4 pr-6 text-center">
                        <div className="flex gap-2 justify-center items-center">
                          <button
                            onClick={() => setSelectedDetailId(prod._id)}
                            className="px-2.5 py-1.5 border border-pink-200 text-pink-650 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-pink-50 transition-colors"
                          >
                            View Details
                          </button>

                          <button
                            disabled={actionLoadingId === prod._id}
                            onClick={() => handleToggleActive(prod._id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors flex items-center gap-1 ${
                              prod.isActive
                                ? 'bg-amber-50 text-amber-600 border border-amber-100 hover:bg-amber-100/50'
                                : 'bg-green-50 text-green-600 border border-green-100 hover:bg-green-100/50'
                            }`}
                          >
                            {prod.isActive ? 'Deactivate' : 'Activate'}
                          </button>

                          {/* Moderate approval triggers if pending */}
                          {prod.status === 'Pending Approval' && (
                            <>
                              <button
                                disabled={actionLoadingId === prod._id}
                                onClick={() => handleApprove(prod._id, false)}
                                className="px-2 py-1.5 border border-red-200 text-red-650 rounded-lg text-[10px] font-bold hover:bg-red-50 cursor-pointer"
                              >
                                Reject
                              </button>
                              <button
                                disabled={actionLoadingId === prod._id}
                                onClick={() => handleApprove(prod._id, true)}
                                className="px-2.5 py-1.5 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                            </>
                          )}

                          <button
                            disabled={actionLoadingId === prod._id}
                            onClick={() => setDeleteConfirmProduct(prod)}
                            className="p-1.5 border border-red-200 hover:bg-red-50 text-red-600 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                            title="Delete product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}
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

      {/* Detail Drawer (Slide-in sheet from right to left) */}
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
                <h3 className="text-base font-bold text-slate-800">Product Details</h3>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5">Catalog parameters and customization configuration</p>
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
            ) : detailsProduct ? (
              <div className="space-y-6 flex-grow pb-10 text-xs">
                
                {/* Images gallery */}
                <div className="space-y-2">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Product Images</span>
                  <div className="flex gap-2 overflow-x-auto pb-1.5">
                    {detailsProduct.images?.map((img, idx) => (
                      <div key={idx} className="w-24 h-24 rounded-xl overflow-hidden border border-gray-100 flex-shrink-0 bg-gray-50">
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Identity info */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <Store className="h-4 w-4" />
                    Identity &amp; Metadata
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Product ID</span>
                      <strong className="text-slate-700 font-mono block select-all truncate text-[10px] font-medium mt-0.5" title={detailsProduct._id}>{detailsProduct._id}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Price Matrix</span>
                      <strong className="text-pink-600 block font-semibold mt-0.5">{formatPrice(detailsProduct.price)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Listing Status</span>
                      <strong className="text-slate-800 font-semibold block mt-0.5">{detailsProduct.status}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Stock Count</span>
                      <strong className="text-slate-805 font-semibold block mt-0.5">{detailsProduct.stock} items</strong>
                    </div>
                  </div>
                </div>

                {/* Seller & Category info */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <Layers className="h-4 w-4" />
                    Vendor &amp; Taxonomy
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-3.5 rounded-xl border border-gray-100/50 font-medium">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Associated Seller</span>
                      <strong className="text-slate-800 font-semibold block mt-0.5 text-xs">{detailsProduct.seller?.name || 'Unknown'}</strong>
                      <span className="text-[9px] text-slate-400 block font-mono mt-0.5">{detailsProduct.seller?.email}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-semibold uppercase tracking-wider">Category Tag</span>
                      <strong className="text-slate-800 font-semibold block mt-0.5 text-xs">{detailsProduct.category?.name || 'Uncategorized'}</strong>
                    </div>
                  </div>
                </div>

                {/* Description details */}
                <div className="space-y-2">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Description details</span>
                  <div className="p-3 bg-slate-50/50 border border-slate-100 rounded-2xl text-slate-600 font-medium leading-relaxed max-h-[140px] overflow-y-auto">
                    {detailsProduct.description}
                  </div>
                </div>

                {/* Customization field parameters schema */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 font-semibold text-pink-650 uppercase tracking-wider text-[10px]">
                    <Wand2 className="h-4 w-4" />
                    Customer Customization Fields
                  </div>
                  {detailsProduct.customizationFields?.length > 0 ? (
                    <div className="p-3 bg-slate-50/50 rounded-2xl border border-gray-100/50 divide-y divide-gray-100/70">
                      {detailsProduct.customizationFields.map((field, idx) => (
                        <div key={idx} className="py-2 flex justify-between items-center font-semibold text-slate-500">
                          <span>{field.fieldName}</span>
                          <div className="flex gap-1.5">
                            <span className="bg-white border border-gray-200 rounded px-1.5 capitalize text-[8px] font-bold">
                              {field.fieldType}
                            </span>
                            {field.isRequired && (
                              <span className="text-red-500 font-bold text-[8px]">
                                [Required]
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-405 font-medium pl-1">No customizations required for this product.</p>
                  )}
                </div>

              </div>
            ) : (
              <div className="text-center py-10 text-slate-400 font-bold">Product detail query returned null.</div>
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

      {/* Evrly Custom Deletion Confirmation Dialog */}
      {deleteConfirmProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-red-100 max-w-sm w-full p-6 shadow-2xl space-y-5 animate-fade-in text-left text-xs font-medium">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="text-xs font-semibold text-red-600 uppercase tracking-wider">Confirm Permanent Deletion</h3>
              <button 
                type="button"
                onClick={() => setDeleteConfirmProduct(null)} 
                className="text-gray-400 hover:text-gray-650 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-slate-600 font-semibold leading-relaxed">
                Are you sure you want to permanently delete <strong className="text-slate-800 font-bold">"{deleteConfirmProduct.name}"</strong>?
              </p>
              <p className="text-[10px] text-red-500 font-bold">
                This action cannot be undone and will remove the listing from all customer catalogs.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmProduct(null)}
                className="px-4 py-2 border border-gray-250 rounded-xl text-xs font-bold text-slate-505 cursor-pointer hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoadingId === deleteConfirmProduct._id}
                onClick={async () => {
                  const targetId = deleteConfirmProduct._id;
                  setDeleteConfirmProduct(null);
                  await handleDeleteProduct(targetId);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {actionLoadingId === deleteConfirmProduct._id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  'Delete Product'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
