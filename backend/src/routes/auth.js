const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/auth');

/**
 * POST /api/auth/register
 * Register new user (customer, admin, or driver)
 * Body: { name, phone, password, role? }
 */
router.post('/register', register);

/**
 * POST /api/auth/login
 * Login and get JWT token
 * Body: { phone, password }
 */
router.post('/login', login);

module.exports = router;
