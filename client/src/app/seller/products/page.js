'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice } from '../../../utils/format';
import { 
  PlusCircle, 
  Trash2, 
  Wand2, 
  Loader2,
  Edit,
  Search,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  ChevronDown,
  AlertTriangle,
  Plus
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function SellerProductsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isApproved, setIsApproved] = useState(true);
  const [loading, setLoading] = useState(true);
  
  // Toggle form
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Search, Filter & Sort States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('none');
  const [activeDropdownId, setActiveDropdownId] = useState(null);

  // Editing Product State
  const [editingProduct, setEditingProduct] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCompareAtPrice, setEditCompareAtPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editCustomizationFields, setEditCustomizationFields] = useState([]);
  const [editIsActive, setEditIsActive] = useState(true);
  const [editSubmitLoading, setEditSubmitLoading] = useState(false);

  // New Product Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState('');
  const [coverImage, setCoverImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  
  // Editing Product Images State
  const [editCoverImage, setEditCoverImage] = useState(null);
  const [editGalleryImages, setEditGalleryImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  
  // Customization builder state
  const [customizationFields, setCustomizationFields] = useState([]);

  const fetchSellerProducts = async () => {
    try {
      setLoading(true);
      
      // Fetch categories using client cache layer to bypass unapproved block and avoid redundant calls
      try {
        const catRes = await api.getCached('/categories');
        setCategories(catRes.data || []);
        if (catRes.data?.length > 0) {
          setCategory(catRes.data[0]._id); // Default select first category
        }
      } catch (catErr) {
        console.error('Error loading categories:', catErr);
      }

      // Fetch products (requires seller approval)
      try {
        const prodRes = await api.get('/seller/products');
        setProducts(prodRes.data.products || []);
        setIsApproved(prodRes.data.isApproved !== undefined ? prodRes.data.isApproved : true);
      } catch (prodErr) {
        console.error('Error loading seller products:', prodErr);
        if (prodErr.response?.status === 403) {
          setIsApproved(false);
          setProducts([]);
        }
      }

    } catch (error) {
      console.error('Error loading seller inventory data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/seller/login');
      return;
    }

    if (session && session.user.role !== 'seller') {
      router.push('/');
      return;
    }

    if (status === 'authenticated') {
      fetchSellerProducts();
    }
  }, [session, status]);

  // ── Client-side Filtering & Sorting Logic ──
  const filteredProducts = React.useMemo(() => {
    let result = [...products];

    // Search filter
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();
      result = result.filter(p => p.name?.toLowerCase().includes(q));
    }

    // Status filter
    if (statusFilter !== 'all') {
      if (statusFilter === 'published') {
        result = result.filter(p => p.isApproved === true);
      } else if (statusFilter === 'hidden') {
        result = result.filter(p => p.isApproved === false);
      }
    }

    // Sort order
    if (sortOrder === 'name-asc') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortOrder === 'name-desc') {
      result.sort((a, b) => b.name.localeCompare(a.name));
    }

    return result;
  }, [products, searchTerm, statusFilter, sortOrder]);

  const handleAddField = () => {
    setCustomizationFields([
      ...customizationFields,
      { fieldName: '', fieldType: 'text', isRequired: true },
    ]);
  };

  const handleRemoveField = (index) => {
    setCustomizationFields(customizationFields.filter((_, idx) => idx !== index));
  };

  const handleFieldChange = (index, property, value) => {
    const updated = [...customizationFields];
    updated[index][property] = value;
    setCustomizationFields(updated);
  };

  const handleAddEditField = () => {
    setEditCustomizationFields([
      ...editCustomizationFields,
      { fieldName: '', fieldType: 'text', isRequired: true },
    ]);
  };

  const handleRemoveEditField = (index) => {
    setEditCustomizationFields(editCustomizationFields.filter((_, idx) => idx !== index));
  };

  const handleEditFieldChange = (index, property, value) => {
    const updated = [...editCustomizationFields];
    updated[index][property] = value;
    setEditCustomizationFields(updated);
  };

  const handleEditClick = (product) => {
    setEditingProduct(product);
    setEditName(product.name || '');
    setEditDescription(product.description || '');
    setEditPrice(product.price || '');
    setEditCompareAtPrice(product.compareAtPrice || '');
    setEditStock(product.stock || '');
    setEditCategory(product.category?._id || product.category || '');
    setEditCustomizationFields(product.customizationFields || []);
    setEditIsActive(product.isActive !== undefined ? product.isActive : true);
    setExistingImages(product.images || []);
    setEditCoverImage(null);
    setEditGalleryImages([]);
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product listing? This action is permanent.')) {
      return;
    }

    try {
      await api.delete(`/seller/products/${productId}`);
      alert('Product deleted successfully.');
      fetchSellerProducts();
    } catch (error) {
      console.error('Failed to delete product listing:', error);
      alert(error.response?.data?.message || 'Error deleting product.');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    // ── Input Validations ──
    if (name.trim().length < 3) {
      alert('Product Name must be at least 3 characters long.');
      return;
    }
    if (name.trim().length > 80) {
      alert('Product Name cannot exceed 80 characters.');
      return;
    }
    if (description.trim().length < 10) {
      alert('Detailed Description must be at least 10 characters long.');
      return;
    }
    if (description.trim().length > 1000) {
      alert('Detailed Description cannot exceed 1000 characters.');
      return;
    }
    const parsedPrice = Number(price);
    if (isNaN(parsedPrice) || parsedPrice < 1 || parsedPrice > 100000) {
      alert('Price must be a valid number between ₹1 and ₹100,000.');
      return;
    }
    if (compareAtPrice) {
      const parsedCompare = Number(compareAtPrice);
      if (isNaN(parsedCompare) || parsedCompare < parsedPrice) {
        alert('Compare Price must be greater than or equal to the actual Price.');
        return;
      }
      if (parsedCompare > 100000) {
        alert('Compare Price cannot exceed ₹100,000.');
        return;
      }
    }
    const parsedStock = Number(stock);
    if (isNaN(parsedStock) || parsedStock < 0 || parsedStock > 10000) {
      alert('Stock Count must be a valid number between 0 and 10,000.');
      return;
    }
    if (!category) {
      alert('Please select a product category.');
      return;
    }
    if (!coverImage) {
      alert('Please upload a cover image.');
      return;
    }

    // Customization inputs validation
    for (let i = 0; i < customizationFields.length; i++) {
      const field = customizationFields[i];
      if (field.fieldName.trim().length < 1) {
        alert(`Question #${i + 1} name cannot be blank.`);
        return;
      }
      if (field.fieldName.trim().length > 50) {
        alert(`Question #${i + 1} name cannot exceed 50 characters.`);
        return;
      }
    }

    try {
      setSubmitLoading(true);

      const formData = new FormData();
      formData.append('name', name);
      formData.append('description', description);
      formData.append('price', price);
      if (compareAtPrice) formData.append('compareAtPrice', compareAtPrice);
      formData.append('stock', stock);
      formData.append('category', category);
      formData.append('coverImage', coverImage);
      
      galleryImages.forEach((img) => {
        formData.append('galleryImages', img);
      });

      formData.append('customizationFields', JSON.stringify(customizationFields));

      await api.post('/seller/products', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Clear states
      setName('');
      setDescription('');
      setPrice('');
      setCompareAtPrice('');
      setStock('');
      setCoverImage(null);
      setGalleryImages([]);
      setCustomizationFields([]);
      setShowAddForm(false);

      // Refresh list
      fetchSellerProducts();
      alert('Product created successfully! Pending admin approval.');
    } catch (error) {
      console.error('Failed to upload product:', error);
      alert(error.response?.data?.message || 'Error submitting product listing.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    // ── Input Validations ──
    if (editName.trim().length < 3) {
      alert('Product Name must be at least 3 characters long.');
      return;
    }
    if (editName.trim().length > 80) {
      alert('Product Name cannot exceed 80 characters.');
      return;
    }
    if (editDescription.trim().length < 10) {
      alert('Detailed Description must be at least 10 characters long.');
      return;
    }
    if (editDescription.trim().length > 1000) {
      alert('Detailed Description cannot exceed 1000 characters.');
      return;
    }
    const parsedPrice = Number(editPrice);
    if (isNaN(parsedPrice) || parsedPrice < 1 || parsedPrice > 100000) {
      alert('Price must be a valid number between ₹1 and ₹100,000.');
      return;
    }
    if (editCompareAtPrice) {
      const parsedCompare = Number(editCompareAtPrice);
      if (isNaN(parsedCompare) || parsedCompare < parsedPrice) {
        alert('Compare Price must be greater than or equal to the actual Price.');
        return;
      }
      if (parsedCompare > 100000) {
        alert('Compare Price cannot exceed ₹100,000.');
        return;
      }
    }
    const parsedStock = Number(editStock);
    if (isNaN(parsedStock) || parsedStock < 0 || parsedStock > 10000) {
      alert('Stock Count must be a valid number between 0 and 10,000.');
      return;
    }
    if (!editCategory) {
      alert('Please select a product category.');
      return;
    }

    // Customization inputs validation
    for (let i = 0; i < editCustomizationFields.length; i++) {
      const field = editCustomizationFields[i];
      if (field.fieldName.trim().length < 1) {
        alert(`Question #${i + 1} name cannot be blank.`);
        return;
      }
      if (field.fieldName.trim().length > 50) {
        alert(`Question #${i + 1} name cannot exceed 50 characters.`);
        return;
      }
    }

    try {
      setEditSubmitLoading(true);

      const formData = new FormData();
      formData.append('name', editName);
      formData.append('description', editDescription);
      formData.append('price', editPrice);
      formData.append('compareAtPrice', editCompareAtPrice);
      formData.append('stock', editStock);
      formData.append('category', editCategory);
      formData.append('isActive', editIsActive);
      formData.append('customizationFields', JSON.stringify(editCustomizationFields));
      
      if (editCoverImage) {
        formData.append('coverImage', editCoverImage);
      }
      editGalleryImages.forEach((img) => {
        formData.append('galleryImages', img);
      });

      // Keep existing images list
      formData.append('existingImages', JSON.stringify(existingImages));

      await api.put(`/seller/products/${editingProduct._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setEditingProduct(null);
      fetchSellerProducts();
      alert('Product updated successfully!');
    } catch (error) {
      console.error('Failed to update product listing:', error);
      alert(error.response?.data?.message || 'Error updating product.');
    } finally {
      setEditSubmitLoading(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  return (
    <div className="w-full p-8 space-y-6 text-left bg-white min-h-screen">
      
      {/* Verification Warning Alert if shop verification is pending */}
      {!isApproved && (
        <div className="p-4 bg-amber-50/60 border border-amber-100 text-amber-800 rounded-2xl flex gap-3 items-start shadow-xs">
          <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-amber-800 animate-pulse">Shop Verification Pending Approval</h4>
            <p className="text-[10px] text-amber-600 leading-normal font-semibold">
              Your vendor application is submitted and is being verified by Admin moderators. You can still pre-add gifts to your inventory, but they will not show up in the store catalog until approved.
            </p>
          </div>
        </div>
      )}

      {/* ── Title & Add Button Bar (Wix style / Pink Brand theme) ── */}
      <div className="flex justify-between items-center pb-2">
        <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Products</h1>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="h-9 px-4 bg-pink-600 hover:bg-pink-700 text-white rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Product
        </button>
      </div>

      {/* ── Add Product Form Overlay/Slide ── */}
      {showAddForm && (
        <form 
          onSubmit={handleFormSubmit}
          className="bg-white border border-gray-150 rounded-2xl p-6 shadow-sm space-y-6 animate-fade-in-down"
        >
          <h3 className="text-sm font-semibold text-gray-800 border-b border-gray-100 pb-3">New Custom Product Specification</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            
            {/* Left Block: Basic Details */}
            <div className="sm:col-span-2 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 flex justify-between">
                  <span>Product Name <span className="text-red-500">*</span></span>
                  <span className="text-[10px] font-semibold text-gray-400">{name.length}/80 characters</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="E.g., Customized Couples Coffee Mug"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 flex justify-between">
                  <span>Detailed Description <span className="text-red-500">*</span></span>
                  <span className="text-[10px] font-semibold text-gray-400">{description.length}/1000 characters</span>
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={1000}
                  placeholder="Add features, print specifications, washing guidelines..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">Price (INR) <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100000}
                    placeholder="299"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">Compare Price (Optional)</label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    placeholder="499"
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">Stock Count <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={10000}
                    placeholder="50"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Right Block: Image Upload selectors */}
            <div className="col-span-1 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Select Category <span className="text-red-500">*</span></label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-xs bg-white text-gray-700 focus:outline-none cursor-pointer"
                >
                  <option value="">-- Choose Category --</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Cover Image (Required) <span className="text-red-500">*</span></label>
                  <input
                    type="file"
                    accept="image/*"
                    required
                    onChange={(e) => setCoverImage(e.target.files[0])}
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-semibold file:bg-pink-50 file:text-pink-700 cursor-pointer"
                  />
                  {coverImage && (
                    <p className="text-[10px] text-emerald-600 font-bold">Selected Cover: {coverImage.name}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Gallery Images (Optional - Up to 4)</label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => setGalleryImages(Array.from(e.target.files).slice(0, 4))}
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-semibold file:bg-pink-50 file:text-pink-700 cursor-pointer"
                  />
                  {galleryImages.length > 0 && (
                    <p className="text-[10px] text-pink-600 font-bold">{galleryImages.length} additional image(s) selected</p>
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Bottom Block: Custom fields builder */}
          <div className="border-t border-gray-100 pt-4 space-y-4">
            <div className="flex justify-between items-center">
              <div className="space-y-0.5">
                <h4 className="text-xs font-extrabold text-gray-800">Add Personalization Inputs</h4>
                <p className="text-[10px] text-gray-400">Configure questions/files customers must provide during checkout</p>
              </div>
              <button
                type="button"
                onClick={handleAddField}
                className="px-3.5 py-1.5 border border-pink-200 hover:bg-pink-50 text-[10px] font-bold text-pink-600 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Add Question
              </button>
            </div>

            {customizationFields.length > 0 && (
              <div className="space-y-3.5">
                {customizationFields.map((field, idx) => (
                  <div key={idx} className="flex flex-wrap sm:flex-nowrap gap-3 items-center p-3 bg-gray-50 rounded-2xl border border-gray-100">
                    
                    <div className="flex-1 min-w-[150px] space-y-1">
                      <input
                        type="text"
                        required
                        maxLength={50}
                        placeholder="E.g., Name to engrave"
                        value={field.fieldName}
                        onChange={(e) => handleFieldChange(idx, 'fieldName', e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none"
                      />
                    </div>

                    <div className="w-36">
                      <select
                        value={field.fieldType}
                        onChange={(e) => handleFieldChange(idx, 'fieldType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs bg-white text-gray-700 focus:outline-none cursor-pointer"
                      >
                        <option value="text">Short Text Input</option>
                        <option value="textarea">Long message</option>
                        <option value="image">Image Upload</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        id={`req_${idx}`}
                        checked={field.isRequired}
                        onChange={(e) => handleFieldChange(idx, 'isRequired', e.target.checked)}
                        className="text-pink-500 focus:ring-pink-500 rounded cursor-pointer"
                      />
                      <label htmlFor={`req_${idx}`} className="text-gray-500 font-bold select-none cursor-pointer">
                        Required
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveField(idx)}
                      className="text-gray-400 hover:text-red-500 p-1 cursor-pointer"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>

                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Action */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-5 py-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitLoading}
              className="px-6 py-2.5 bg-gradient-to-r from-pink-500 to-indigo-600 hover:opacity-95 text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              {submitLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  Adding Listing...
                </>
              ) : (
                'Save and Publish'
              )}
            </button>
          </div>

        </form>
      )}

      {/* ── Search & Filters Row ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
        {/* Search input */}
        <div className="relative w-full sm:w-[240px]">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search products"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs focus:outline-none transition-all rounded-lg border border-gray-200 focus:border-neutral-500 text-gray-700 bg-white"
          />
        </div>

        {/* Toggles / Dropdowns (Pink Focus Ring removed using inline style reset) */}
        <div className="flex items-center gap-3 self-end sm:self-auto text-xs">
          {/* Status Filter */}
          <div className="relative flex items-center gap-1.5 border border-gray-200 rounded-lg px-2.5 py-1 bg-white text-gray-700 hover:bg-gray-50 cursor-pointer">
            <Filter className="h-3.5 w-3.5 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ outline: 'none', boxShadow: 'none', border: 'none' }}
              className="bg-transparent border-none outline-none focus:ring-0 focus:outline-none focus-visible:outline-none text-xs font-medium cursor-pointer pr-5 appearance-none py-1 focus:ring-offset-0"
            >
              <option value="all">Show All Products</option>
              <option value="published">Published</option>
              <option value="hidden">Hidden</option>
            </select>
            <ChevronDown className="absolute right-2 top-2.5 h-3 w-3 text-gray-400 pointer-events-none" />
          </div>

          {/* Sort Menu */}
          <div className="relative flex items-center gap-1.5 border border-gray-200 rounded-lg px-2.5 py-1 bg-white text-gray-700 hover:bg-gray-50 cursor-pointer">
            <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              style={{ outline: 'none', boxShadow: 'none', border: 'none' }}
              className="bg-transparent border-none outline-none focus:ring-0 focus:outline-none focus-visible:outline-none text-xs font-medium cursor-pointer pr-5 appearance-none py-1 focus:ring-offset-0"
            >
              <option value="none">Sort by name A-Z</option>
              <option value="name-asc">Alphabetical (A-Z)</option>
              <option value="name-desc">Reverse (Z-A)</option>
            </select>
            <ChevronDown className="absolute right-2 top-2.5 h-3 w-3 text-gray-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* ── Wix-style Products Data Table ── */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-xs">
        {filteredProducts.length === 0 ? (
          <div className="p-16 text-center text-xs text-gray-400 font-medium">
            No matching products listed. Use the button above to publish new inventory.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              
              {/* Table header */}
              <thead>
                <tr className="border-b border-gray-150 bg-slate-50/10 text-gray-500 font-semibold text-xs">
                  <th className="py-3.5 px-6 w-8 text-center">
                    <input type="checkbox" className="rounded border-gray-300 text-neutral-800 focus:ring-neutral-700 cursor-pointer w-4 h-4" />
                  </th>
                  <th className="py-3.5 px-4 font-semibold">Product</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold">Price</th>
                  <th className="py-3.5 px-4 font-semibold">Inventory</th>
                  <th className="py-3.5 px-4 w-12 text-center"></th>
                </tr>
              </thead>

              {/* Table Body */}
              <tbody className="divide-y divide-gray-100 text-gray-650 font-medium">
                {filteredProducts.map((prod) => (
                  <tr key={prod._id} className="hover:bg-gray-50/50 transition-colors">
                    
                    {/* Checkbox column */}
                    <td className="py-4 px-6 text-center">
                      <input type="checkbox" className="rounded border-gray-300 text-neutral-800 focus:ring-neutral-700 cursor-pointer w-4 h-4" />
                    </td>

                    {/* Product cell with image and name */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded overflow-hidden bg-gray-50 border border-gray-100 flex-shrink-0">
                          <img src={prod.images?.[0]} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="max-w-[240px] truncate">
                          <span className="font-semibold text-gray-900 text-xs block truncate">{prod.name}</span>
                          {prod.customizationFields?.length > 0 && (
                            <span className="flex items-center gap-0.5 text-[9px] text-pink-650 font-bold capitalize mt-0.5">
                              <Wand2 className="h-3 w-3" />
                              {prod.customizationFields.length} custom fields
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Status badge column */}
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        prod.isApproved 
                          ? 'bg-green-50 text-green-700' 
                          : 'bg-neutral-50 text-neutral-500'
                      }`}>
                        {prod.isApproved ? 'Published' : 'Hidden'}
                      </span>
                    </td>

                    {/* Price column */}
                    <td className="py-4 px-4 font-semibold text-gray-900">
                      {formatPrice(prod.price)}
                    </td>
                    
                    {/* Inventory/Stock column */}
                    <td className="py-4 px-4 text-gray-500 font-medium">
                      {prod.stock} stock for 1 variants
                    </td>

                    {/* Wix-style Actions absolute popup trigger */}
                    <td className="py-4 px-4 text-right relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveDropdownId(activeDropdownId === prod._id ? null : prod._id);
                        }}
                        className="p-1 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-900 transition-colors cursor-pointer"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>
                      
                      {activeDropdownId === prod._id && (
                        <>
                          <div 
                            className="fixed inset-0 z-10" 
                            onClick={() => setActiveDropdownId(null)}
                          />
                          <div className="absolute right-4 top-10 w-28 bg-white border border-gray-150 rounded-lg shadow-lg py-1 z-20 text-xs font-semibold text-gray-700 text-left">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveDropdownId(null);
                                handleEditClick(prod);
                              }}
                              className="w-full px-3 py-1.5 hover:bg-gray-50 flex items-center gap-1.5 cursor-pointer text-gray-800"
                            >
                              <Edit className="h-3.5 w-3.5 text-gray-400" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveDropdownId(null);
                                handleDeleteProduct(prod._id);
                              }}
                              className="w-full px-3 py-1.5 hover:bg-gray-50 text-red-600 flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-400" />
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

        {/* ── Table Footer Pagination ── */}
        {filteredProducts.length > 0 && (
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-gray-100 bg-white">
            <span className="text-xs font-semibold text-gray-500">
              Page 1 of 1
            </span>

            {/* Pagination buttons */}
            <div className="flex items-center gap-1 text-xs">
              <button className="p-1.5 rounded-lg border border-gray-200 text-gray-400 bg-white" title="Previous" disabled>
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button className="h-7 w-7 rounded-full bg-black font-bold text-white flex items-center justify-center">
                1
              </button>
              <button className="p-1.5 rounded-lg border border-gray-200 text-gray-400 bg-white" title="Next" disabled>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Rows per page dropdown */}
            <div className="relative flex items-center gap-1 text-xs font-semibold text-gray-500 cursor-pointer">
              <span>10 Data per row</span>
              <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
            </div>
          </div>
        )}

      </div>

      {/* ── Edit Product Modal ── */}
      {editingProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form 
            onSubmit={handleEditSubmit}
            className="bg-white rounded-3xl border border-gray-100 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6 animate-fade-in-down my-8 text-left"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="text-sm font-semibold text-gray-800">Edit Product: {editingProduct.name}</h3>
              <button 
                type="button"
                onClick={() => setEditingProduct(null)} 
                className="text-gray-400 hover:text-gray-600 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              
              {/* Left Block: Basic Details */}
              <div className="sm:col-span-2 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 flex justify-between">
                    <span>Product Name <span className="text-red-500">*</span></span>
                    <span className="text-[10px] font-semibold text-gray-400">{editName.length}/80 characters</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="E.g., Customized Couples Coffee Mug"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 flex justify-between">
                    <span>Detailed Description <span className="text-red-500">*</span></span>
                    <span className="text-[10px] font-semibold text-gray-400">{editDescription.length}/1000 characters</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    maxLength={1000}
                    placeholder="Add features, print specifications..."
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Price (INR) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100000}
                      placeholder="299"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Compare Price (Optional)</label>
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      placeholder="499"
                      value={editCompareAtPrice}
                      onChange={(e) => setEditCompareAtPrice(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Stock Count <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={10000}
                      placeholder="50"
                      value={editStock}
                      onChange={(e) => setEditStock(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Right Block: Image Upload selectors */}
              <div className="col-span-1 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700">Select Category <span className="text-red-500">*</span></label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-xs bg-white text-gray-700 focus:outline-none cursor-pointer"
                  >
                    <option value="">-- Choose Category --</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Update Cover Image (Optional)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setEditCoverImage(e.target.files[0])}
                      className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-[9px] file:font-semibold file:bg-pink-50 file:text-pink-700 cursor-pointer"
                    />
                    {editCoverImage && (
                      <p className="text-[10px] text-emerald-600 font-bold">Selected: {editCoverImage.name}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Add Gallery Images (Optional)</label>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => setEditGalleryImages(Array.from(e.target.files))}
                      className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-[9px] file:font-semibold file:bg-pink-50 file:text-pink-700 cursor-pointer"
                    />
                    {editGalleryImages.length > 0 && (
                      <p className="text-[10px] text-pink-600 font-bold">{editGalleryImages.length} file(s) selected</p>
                    )}
                  </div>
                </div>

              </div>

            </div>

            {/* Custom fields builder */}
            <div className="border-t border-gray-100 pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-extrabold text-gray-800">Edit Personalization Inputs</h4>
                  <p className="text-[10px] text-gray-400">Configure inputs customers must provide during checkout</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddEditField}
                  className="px-3.5 py-1.5 border border-pink-200 hover:bg-pink-50 text-[10px] font-bold text-pink-600 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Add Question
                </button>
              </div>

              {editCustomizationFields.length > 0 && (
                <div className="space-y-3.5">
                  {editCustomizationFields.map((field, idx) => (
                    <div key={idx} className="flex flex-wrap sm:flex-nowrap gap-3 items-center p-3 bg-gray-50 rounded-2xl border border-gray-100">
                      
                      <div className="flex-1 min-w-[150px] space-y-1">
                        <input
                          type="text"
                          required
                          maxLength={50}
                          placeholder="E.g., Name to engrave"
                          value={field.fieldName}
                          onChange={(e) => handleEditFieldChange(idx, 'fieldName', e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none"
                        />
                      </div>

                      <div className="w-36">
                        <select
                          value={field.fieldType}
                          onChange={(e) => handleEditFieldChange(idx, 'fieldType', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs bg-white text-gray-700 focus:outline-none cursor-pointer"
                        >
                          <option value="text">Short Text</option>
                          <option value="textarea">Long Text message</option>
                          <option value="image">Image Upload</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          id={`edit_req_${idx}`}
                          checked={field.isRequired}
                          onChange={(e) => handleEditFieldChange(idx, 'isRequired', e.target.checked)}
                          className="text-pink-500 focus:ring-pink-500 rounded cursor-pointer"
                        />
                        <label htmlFor={`edit_req_${idx}`} className="text-gray-500 font-bold select-none cursor-pointer">
                          Required
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveEditField(idx)}
                        className="text-gray-400 hover:text-red-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>

                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-5 py-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSubmitLoading}
                className="px-6 py-2.5 bg-gradient-to-r from-pink-500 to-indigo-600 hover:opacity-95 text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
              >
                {editSubmitLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    Saving Changes...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>

          </form>
        </div>
      )}

    </div>
  );
}
