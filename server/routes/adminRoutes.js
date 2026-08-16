import express from 'express';
import {
  getAdminDashboard,
  getUsers,
  updateUserRole,
  getPendingSellers,
  approveSeller,
  getPendingProducts,
  approveProduct,
  getAdminOrders,
  updateAdminOrderStatus,
  getAllPayoutRequests,
  approvePayoutRequest,
  rejectPayoutRequest,
  getSellers,
  suspendSeller,
  updateSellerCommission,
  getAdminProducts,
  getAdminProductDetails,
  toggleProductActive,
  deleteProductAdmin,
  getAdminOrderDetails,
  getAdminUserDetails,
} from '../controllers/adminController.js';
import { protect, admin } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(admin); // Restrict to admin only

router.get('/dashboard', getAdminDashboard);
router.get('/users', getUsers);
router.get('/users/:id/details', getAdminUserDetails);
router.put('/users/:id/role', updateUserRole);

router.get('/sellers', getSellers);
router.get('/sellers/pending', getPendingSellers);
router.put('/sellers/:id/approve', approveSeller);
router.put('/sellers/:id/suspend', suspendSeller);
router.put('/sellers/:id/commission', updateSellerCommission);

router.get('/products', getAdminProducts);
router.get('/products/pending', getPendingProducts);
router.get('/products/:id', getAdminProductDetails);
router.put('/products/:id/approve', approveProduct);
router.put('/products/:id/toggle', toggleProductActive);
router.delete('/products/:id', deleteProductAdmin);

router.get('/orders', getAdminOrders);
router.get('/orders/:id', getAdminOrderDetails);
router.put('/orders/:id/status', updateAdminOrderStatus);

router.get('/payouts', getAllPayoutRequests);
router.put('/payouts/:id/approve', approvePayoutRequest);
router.put('/payouts/:id/reject', rejectPayoutRequest);

export default router;
