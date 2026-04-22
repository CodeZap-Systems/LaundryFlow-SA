// backend/src/routes/driverLocation.js
const express = require('express');
const router = express.Router();
const { updateLocation, getLocation } = require('../controllers/driverLocation');
const { protect } = require('../middleware/auth');
const { customerRateLimiter } = require('../middleware/rateLimit');

// PATCH /api/drivers/:id/location - update driver location (driver only)
router.patch('/:id/location', customerRateLimiter, protect, updateLocation);

// GET /api/drivers/:id/location - get driver location
router.get('/:id/location', customerRateLimiter, protect, getLocation);

module.exports = router;
