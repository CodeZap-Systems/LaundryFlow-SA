const express = require('express');
const router = express.Router();
const reviewService = require('../services/reviewService');

/**
 * POST /api/orders/:orderId/reviews
 * Create a review for an order
 */
router.post('/:orderId/reviews', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { rating, comment, wouldRecommend, driverId } = req.body;
    const customerId = req.user?.id; // From auth middleware

    if (!customerId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const review = await reviewService.createOrderReview(orderId, customerId, {
      rating,
      comment,
      wouldRecommend,
      driverId,
    });

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      review,
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/orders/:orderId/reviews
 * Get review for an order
 */
router.get('/:orderId/reviews', async (req, res) => {
  try {
    const { orderId } = req.params;

    const review = await reviewService.getOrderReviewByOrderId(orderId);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    res.json({
      success: true,
      review,
    });
  } catch (error) {
    console.error('Error fetching review:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/reviews/:reviewId
 * Update a review
 */
router.put('/reviews/:reviewId', async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment, wouldRecommend } = req.body;
    const customerId = req.user?.id;

    if (!customerId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const review = await reviewService.updateOrderReview(reviewId, customerId, {
      rating,
      comment,
      wouldRecommend,
    });

    res.json({
      success: true,
      message: 'Review updated successfully',
      review,
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/reviews/:reviewId
 * Delete a review
 */
router.delete('/reviews/:reviewId', async (req, res) => {
  try {
    const { reviewId } = req.params;
    const customerId = req.user?.id;

    if (!customerId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    await reviewService.deleteOrderReview(reviewId, customerId);

    res.json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/drivers/:driverId/reviews
 * Get reviews for a driver
 */
router.get('/drivers/:driverId/reviews', async (req, res) => {
  try {
    const { driverId } = req.params;
    const { limit = 10, skip = 0 } = req.query;

    const { reviews, total } = await reviewService.getDriverReviews(
      driverId,
      parseInt(limit),
      parseInt(skip)
    );

    res.json({
      success: true,
      reviews,
      total,
      limit: parseInt(limit),
      skip: parseInt(skip),
    });
  } catch (error) {
    console.error('Error fetching driver reviews:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/drivers/:driverId/stats
 * Get driver rating statistics
 */
router.get('/drivers/:driverId/stats', async (req, res) => {
  try {
    const { driverId } = req.params;

    const stats = await reviewService.getDriverStats(driverId);

    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Error fetching driver stats:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/customers/:customerId/reviews
 * Get reviews by a customer
 */
router.get('/customers/:customerId/reviews', async (req, res) => {
  try {
    const { customerId } = req.params;
    const { limit = 10, skip = 0 } = req.query;

    const { reviews, total } = await reviewService.getCustomerReviews(
      customerId,
      parseInt(limit),
      parseInt(skip)
    );

    res.json({
      success: true,
      reviews,
      total,
      limit: parseInt(limit),
      skip: parseInt(skip),
    });
  } catch (error) {
    console.error('Error fetching customer reviews:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
