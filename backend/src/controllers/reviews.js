// backend/src/controllers/reviews.js
const prisma = require('../client');

/**
 * Create a new review for an order
 * POST /api/reviews
 * Body: { orderId, rating, comment }
 * Auth: Customer only
 */
exports.createReview = async (req, res, next) => {
  try {
    const { orderId, rating, comment } = req.body;
    if (!orderId || typeof rating !== 'number' || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Invalid review data' });
    }
    const review = await prisma.review.create({
      data: {
        orderId,
        customerId: req.user.id,
        rating,
        comment,
      },
    });
    res.status(201).json({ data: review });
  } catch (error) {
    next(error);
  }
};

/**
 * Get reviews for an order
 * GET /api/reviews/order/:orderId
 */
exports.getReviewsForOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const reviews = await prisma.review.findMany({ where: { orderId } });
    res.json({ data: reviews });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all reviews for a customer
 * GET /api/reviews/customer/:customerId
 */
exports.getReviewsForCustomer = async (req, res, next) => {
  try {
    const { customerId } = req.params;
    const reviews = await prisma.review.findMany({ where: { customerId } });
    res.json({ data: reviews });
  } catch (error) {
    next(error);
  }
};
