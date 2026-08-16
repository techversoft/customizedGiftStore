import User from '../models/User.js';
import SellerProfile from '../models/SellerProfile.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import PayoutRequest from '../models/PayoutRequest.js';
import SellerBalance from '../models/SellerBalance.js';
import PayoutTransaction from '../models/PayoutTransaction.js';
import mongoose from 'mongoose';

// @desc    Get admin dashboard analytics and KPIs
// @route   GET /api/admin/dashboard
// @access  Private/Admin
export const getAdminDashboard = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({});
    const totalSellers = await SellerProfile.countDocuments({});
    const totalProducts = await Product.countDocuments({});
    
    // Earnings statistics
    const paidOrders = await Order.find({ paymentStatus: 'paid' });
    const totalSales = paidOrders.reduce((acc, order) => acc + order.totalAmount, 0);
    const totalOrdersCount = await Order.countDocuments({});

    // Calculate commission and payouts KPIs
    let totalItemSubtotals = 0;
    paidOrders.forEach(order => {
      order.items.forEach(item => {
        totalItemSubtotals += item.price * item.quantity;
      });
    });
    
    // We fetch each seller profile to apply custom commissions if we want to be exact,
    // or calculate based on the total items subtotal. Let's calculate dynamically:
    let commissionEarnings = 0;
    for (const order of paidOrders) {
      for (const item of order.items) {
        const sellerProfile = await SellerProfile.findOne({ user: item.seller });
        const rate = sellerProfile ? sellerProfile.commissionRate : 10;
        commissionEarnings += (item.price * item.quantity) * (rate / 100);
      }
    }

    const payoutRequests = await PayoutRequest.find({});
    const totalPayouts = payoutRequests
      .filter(r => r.status === 'approved')
      .reduce((acc, r) => acc + r.amount, 0);
    const pendingPayoutsCount = payoutRequests.filter(r => r.status === 'pending').length;
    const pendingPayoutsAmount = payoutRequests
      .filter(r => r.status === 'pending')
      .reduce((acc, r) => acc + r.amount, 0);

    // Monthly platform sales distribution (this year)
    const monthlySales = Array(12).fill(0);
    paidOrders.forEach((order) => {
      const orderDate = new Date(order.createdAt);
      const month = orderDate.getMonth();
      monthlySales[month] += order.totalAmount;
    });

    // Recent orders
    const recentOrders = await Order.find({})
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    // Recent registered sellers
    const pendingSellersCount = await SellerProfile.countDocuments({ isApproved: false });
    const pendingProductsCount = await Product.countDocuments({ isApproved: false });

    res.json({
      totalUsers,
      totalSellers,
      totalProducts,
      totalSales,
      totalOrdersCount,
      pendingSellersCount,
      pendingProductsCount,
      monthlySales,
      recentOrders,
      commissionEarnings,
      totalPayouts,
      pendingPayoutsCount,
      pendingPayoutsAmount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all users on the platform (Paginated & Filterable)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const { search, role, sort } = req.query;
    const query = {};

    // 1. Direct search by User ID or general search info
    if (search) {
      if (mongoose.Types.ObjectId.isValid(search)) {
        query._id = search;
      } else {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { phoneNumber: { $regex: search, $options: 'i' } }
        ];
      }
    }

    // 2. Filter by role
    if (role && role !== 'all') {
      query.role = role;
    }

    // 3. Sort
    let sortObj = { createdAt: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    else if (sort === 'nameAsc') sortObj = { name: 1 };
    else if (sort === 'nameDesc') sortObj = { name: -1 };

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-password')
      .sort(sortObj)
      .skip(skip)
      .limit(limit);

    res.json({
      users,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
export const updateUserRole = async (req, res) => {
  const { role } = req.body;

  if (!['customer', 'seller', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role specified' });
  }

  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.role = role;
    await user.save();

    res.json({ message: 'User role updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get pending seller applications
// @route   GET /api/admin/sellers/pending
// @access  Private/Admin
export const getPendingSellers = async (req, res) => {
  try {
    const pendingSellers = await SellerProfile.find({ isApproved: false }).populate('user', 'name email phoneNumber');
    res.json(pendingSellers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve/Reject seller profile
// @route   PUT /api/admin/sellers/:id/approve
// @access  Private/Admin
export const approveSeller = async (req, res) => {
  const { approve } = req.body; // boolean: true = approve, false = reject (delete profile/demote)

  try {
    const sellerProfile = await SellerProfile.findById(req.params.id);

    if (!sellerProfile) {
      return res.status(404).json({ message: 'Seller profile not found' });
    }

    if (approve) {
      sellerProfile.isApproved = true;
      await sellerProfile.save();
      
      // Update User verification status
      await User.findByIdAndUpdate(sellerProfile.user, { isVerified: true });

      res.json({ message: 'Seller approved successfully', sellerProfile });
    } else {
      // Revert user role back to customer if rejected
      await User.findByIdAndUpdate(sellerProfile.user, { role: 'customer' });
      await SellerProfile.findByIdAndDelete(req.params.id);
      
      res.json({ message: 'Seller application rejected and profile removed' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get pending products waiting for approval
// @route   GET /api/admin/products/pending
// @access  Private/Admin
export const getPendingProducts = async (req, res) => {
  try {
    const pendingProducts = await Product.find({ isApproved: false })
      .populate('seller', 'name')
      .populate('category', 'name');
    res.json(pendingProducts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve or reject a product listing
// @route   PUT /api/admin/products/:id/approve
// @access  Private/Admin
export const approveProduct = async (req, res) => {
  const { approve } = req.body; // boolean

  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (approve) {
      product.isApproved = true;
      product.status = product.stock > 0 ? 'Active' : 'Approved';
      await product.save();
      res.json({ message: 'Product approved successfully', product });
    } else {
      await Product.findByIdAndDelete(req.params.id);
      res.json({ message: 'Product submission rejected and deleted' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all orders on the platform (Paginated & Filterable)
// @route   GET /api/admin/orders
// @access  Private/Admin
export const getAdminOrders = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const { search, paymentStatus, orderStatus, sort } = req.query;
    const query = {};

    // 1. Direct search by Order ID or shipping/user details
    if (search) {
      if (mongoose.Types.ObjectId.isValid(search)) {
        query._id = search;
      } else {
        // Search matching user name/email first
        const matchingUsers = await User.find({
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } }
          ]
        }).select('_id');
        const userIds = matchingUsers.map(u => u._id);

        query.$or = [
          { 'shippingAddress.name': { $regex: search, $options: 'i' } },
          { 'shippingAddress.phone': { $regex: search, $options: 'i' } },
          { user: { $in: userIds } }
        ];
      }
    }

    // 2. Filter by statuses
    if (paymentStatus && paymentStatus !== 'all') {
      query.paymentStatus = paymentStatus;
    }
    if (orderStatus && orderStatus !== 'all') {
      query['items.orderStatus'] = orderStatus;
    }

    // 3. Sorting
    let sortObj = { createdAt: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    else if (sort === 'amountAsc') sortObj = { totalAmount: 1 };
    else if (sort === 'amountDesc') sortObj = { totalAmount: -1 };

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .select('user items shippingAddress paymentMethod paymentStatus totalAmount createdAt')
      .populate('user', 'name email')
      .sort(sortObj)
      .skip(skip)
      .limit(limit);

    res.json({
      orders,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update order status globally
// @route   PUT /api/admin/orders/:id/status
// @access  Private/Admin
export const updateAdminOrderStatus = async (req, res) => {
  const { paymentStatus, orderStatus } = req.body;

  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (paymentStatus) {
      order.paymentStatus = paymentStatus;
    }

    if (orderStatus) {
      for (const item of order.items) {
        const oldStatus = item.orderStatus;
        if (oldStatus === orderStatus) continue;

        item.orderStatus = orderStatus;
        if (!item.statusHistory) item.statusHistory = [];
        item.statusHistory.push({ status: orderStatus, timestamp: new Date() });

        // Shift or revert funds on delivery/cancellation/refund
        const sellerProfile = await SellerProfile.findOne({ user: item.seller });
        const commissionRate = sellerProfile ? sellerProfile.commissionRate : 10;
        const itemRevenue = item.price * item.quantity;
        const netRevenue = itemRevenue * (1 - commissionRate / 100);

        if (oldStatus !== 'delivered' && orderStatus === 'delivered') {
          // Shift from pending to available balance
          await SellerBalance.findOneAndUpdate(
            { seller: item.seller },
            { $inc: { pendingBalance: -netRevenue, availableBalance: netRevenue } },
            { upsert: true }
          );
        } else if (orderStatus === 'cancelled' || orderStatus === 'refunded') {
          // Revert funds
          if (oldStatus === 'delivered' || oldStatus === 'returned') {
            await SellerBalance.findOneAndUpdate(
              { seller: item.seller },
              { $inc: { availableBalance: -netRevenue } },
              { upsert: true }
            );
          } else {
            await SellerBalance.findOneAndUpdate(
              { seller: item.seller },
              { $inc: { pendingBalance: -netRevenue } },
              { upsert: true }
            );
          }

          if (sellerProfile) {
            sellerProfile.earnings = Math.max(0, sellerProfile.earnings - netRevenue);
            await sellerProfile.save();
          }
        }
      }
    }

    await order.save();
    res.json({ message: 'Order status updated successfully', order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all payout requests (Paginated & Filterable)
// @route   GET /api/admin/payouts
// @access  Private/Admin
export const getAllPayoutRequests = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const { search, status, sort } = req.query;
    const query = {};

    // 1. Search by Payout Request ID, or applicant details
    if (search) {
      if (mongoose.Types.ObjectId.isValid(search)) {
        query._id = search;
      } else {
        const matchingUsers = await User.find({
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } }
          ]
        }).select('_id');
        const userIds = matchingUsers.map(u => u._id);
        query.seller = { $in: userIds };
      }
    }

    // 2. Filter by status
    if (status && status !== 'all') {
      query.status = status;
    }

    // 3. Sorting
    let sortObj = { createdAt: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    else if (sort === 'amountAsc') sortObj = { amount: 1 };
    else if (sort === 'amountDesc') sortObj = { amount: -1 };

    const total = await PayoutRequest.countDocuments(query);
    
    // Retrieve requests
    const requests = await PayoutRequest.find(query)
      .populate('seller', 'name email')
      .sort(sortObj)
      .skip(skip)
      .limit(limit);

    // Retrieve UTR codes for approved payouts from transaction records
    const requestsWithUtr = await Promise.all(
      requests.map(async (req) => {
        let referenceId = '';
        if (req.status === 'approved') {
          const txn = await PayoutTransaction.findOne({ payoutRequest: req._id, status: 'success' });
          if (txn) referenceId = txn.referenceId;
        }
        return {
          ...req.toObject(),
          referenceId
        };
      })
    );

    res.json({
      requests: requestsWithUtr,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve seller payout withdrawal request
// @route   PUT /api/admin/payouts/:id/approve
// @access  Private/Admin
export const approvePayoutRequest = async (req, res) => {
  try {
    const { referenceId } = req.body;
    const request = await PayoutRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Payout request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: `Payout request already ${request.status}` });
    }

    // Set request status to approved
    request.status = 'approved';
    await request.save();

    // Increment withdrawnBalance in SellerBalance
    await SellerBalance.findOneAndUpdate(
      { seller: request.seller },
      { $inc: { withdrawnBalance: request.amount } },
      { upsert: true }
    );

    // Create success payout transaction
    await PayoutTransaction.create({
      seller: request.seller,
      payoutRequest: request._id,
      amount: request.amount,
      type: 'payout',
      status: 'success',
      referenceId: referenceId || 'TXN-' + Date.now(),
    });

    res.json({ message: 'Payout request approved successfully', request });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject seller payout withdrawal request
// @route   PUT /api/admin/payouts/:id/reject
// @access  Private/Admin
export const rejectPayoutRequest = async (req, res) => {
  try {
    const request = await PayoutRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Payout request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: `Payout request already ${request.status}` });
    }

    // Set request status to rejected
    request.status = 'rejected';
    await request.save();

    // Revert the amount back to availableBalance
    await SellerBalance.findOneAndUpdate(
      { seller: request.seller },
      { $inc: { availableBalance: request.amount } },
      { upsert: true }
    );

    // Create failed transaction log
    await PayoutTransaction.create({
      seller: request.seller,
      payoutRequest: request._id,
      amount: request.amount,
      type: 'payout',
      status: 'failed',
      referenceId: 'REJECTED-' + Date.now(),
    });

    res.json({ message: 'Payout request rejected successfully', request });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all sellers
// @route   GET /api/admin/sellers
// @access  Private/Admin
export const getSellers = async (req, res) => {
  try {
    const sellers = await SellerProfile.find({}).populate('user', 'name email phoneNumber').lean();
    
    // Calculate product counts for each seller
    const sellersWithProductCount = await Promise.all(
      sellers.map(async (seller) => {
        const userId = seller.user?._id || seller.user;
        const productCount = userId ? await Product.countDocuments({ seller: userId }) : 0;
        return {
          ...seller,
          productCount,
        };
      })
    );

    res.json(sellersWithProductCount);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Suspend or unsuspend a seller
// @route   PUT /api/admin/sellers/:id/suspend
// @access  Private/Admin
export const suspendSeller = async (req, res) => {
  try {
    const sellerProfile = await SellerProfile.findById(req.params.id);
    if (!sellerProfile) {
      return res.status(404).json({ message: 'Seller profile not found' });
    }

    sellerProfile.isSuspended = !sellerProfile.isSuspended;
    await sellerProfile.save();

    res.json({
      message: `Seller account ${sellerProfile.isSuspended ? 'suspended' : 'unsuspended'} successfully`,
      sellerProfile,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update custom commission rate for seller
// @route   PUT /api/admin/sellers/:id/commission
// @access  Private/Admin
export const updateSellerCommission = async (req, res) => {
  try {
    const { commissionRate } = req.body;
    const rate = Number(commissionRate);

    if (isNaN(rate) || rate < 0 || rate > 100) {
      return res.status(400).json({ message: 'Please specify a valid commission percentage between 0 and 100' });
    }

    const sellerProfile = await SellerProfile.findById(req.params.id);
    if (!sellerProfile) {
      return res.status(404).json({ message: 'Seller profile not found' });
    }

    sellerProfile.commissionRate = rate;
    await sellerProfile.save();

    res.json({ message: 'Commission rate updated successfully', sellerProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all products for catalog management (Paginated & Filterable)
// @route   GET /api/admin/products
// @access  Private/Admin
export const getAdminProducts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const { search, category, seller, status, stock, sort } = req.query;
    const query = {};

    // Search filter
    if (search) {
      if (mongoose.Types.ObjectId.isValid(search)) {
        query._id = search;
      } else {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ];
      }
    }

    // Filters
    if (category && category !== 'all') {
      query.category = category;
    }
    if (seller && seller !== 'all') {
      query.seller = seller;
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (stock === 'inStock') {
      query.stock = { $gt: 0 };
    } else if (stock === 'outOfStock') {
      query.stock = 0;
    }

    // Sorting
    let sortObj = { createdAt: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    else if (sort === 'priceAsc') sortObj = { price: 1 };
    else if (sort === 'priceDesc') sortObj = { price: -1 };
    else if (sort === 'stockAsc') sortObj = { stock: 1 };
    else if (sort === 'stockDesc') sortObj = { stock: -1 };

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .select('name price compareAtPrice stock images category seller status isApproved isActive createdAt')
      .populate('seller', 'name email')
      .populate('category', 'name')
      .sort(sortObj)
      .skip(skip)
      .limit(limit);

    res.json({
      products,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get complete product details
// @route   GET /api/admin/products/:id
// @access  Private/Admin
export const getAdminProductDetails = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('seller', 'name email')
      .populate('category', 'name');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle product active/inactive state
// @route   PUT /api/admin/products/:id/toggle
// @access  Private/Admin
export const toggleProductActive = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    product.isActive = !product.isActive;
    product.status = product.isActive ? (product.stock > 0 ? 'Active' : 'Approved') : 'Inactive';
    await product.save();
    res.json({ message: `Product listing ${product.isActive ? 'activated' : 'deactivated'} successfully`, product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete product from admin catalog
// @route   DELETE /api/admin/products/:id
// @access  Private/Admin
export const deleteProductAdmin = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get order details populated for admin view
// @route   GET /api/admin/orders/:id
// @access  Private/Admin
export const getAdminOrderDetails = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email phoneNumber')
      .populate('items.product')
      .populate('items.seller', 'name email');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user account details with order history stats
// @route   GET /api/admin/users/:id/details
// @access  Private/Admin
export const getAdminUserDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const totalOrders = await Order.countDocuments({ user: user._id });
    
    // Calculate user total spends
    const paidOrders = await Order.find({ user: user._id, paymentStatus: 'paid' });
    const totalSpend = paidOrders.reduce((sum, order) => sum + order.totalAmount, 0);

    const recentOrders = await Order.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      user,
      stats: {
        totalOrders,
        totalSpend,
        recentOrders
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
