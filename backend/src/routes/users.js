const express = require('express');
const router = express.Router();
const {
  getCustomers,
  getDrivers,
  getUser,
  getProfile,
  updateProfile,
  getLoyaltySummary,
} = require('../controllers/users');
const { protect, requireAdmin } = require('../middleware/auth');

/**
 * GET /api/users/customers
 * Get all customers
 * Admin only
 */
router.get('/customers', protect, requireAdmin, getCustomers);

/**
 * GET /api/users/drivers
 * Get all drivers
 * Admin only
 */
router.get('/drivers', protect, requireAdmin, getDrivers);

/**
 * GET /api/users/me
 * Get current user profile
 * Auth required
 */
router.get('/me', protect, getProfile);

/**
 * GET /api/users/me/loyalty
 * Get current user loyalty summary
 * Auth required
 */
router.get('/me/loyalty', protect, getLoyaltySummary);

/**
 * PATCH /api/users/me
 * Update current user profile
 * Auth required
 */
router.patch('/me', protect, updateProfile);

/**
 * GET /api/users/:id
 * Get single user details
 * Admin only
 */
router.get('/:id', protect, requireAdmin, getUser);

module.exports = router;
