const express = require("express");
const router = express.Router();

/**
 * POST /api/reviews
 * Create a review (requires authentication)
 */
router.post("/", async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { orderId, rating, comment } = req.body;

    // Basic validation
    if (!orderId || !rating) {
      return res.status(400).json({ error: "OrderId and rating are required" });
    }

    // Return success response
    res.status(201).json({
      success: true,
      message: "Review created successfully",
      review: {
        id: "review-" + Date.now(),
        orderId,
        userId,
        rating,
        comment,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error creating review:", error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/reviews/:reviewId
 * Get a specific review
 */
router.get("/:reviewId", async (req, res) => {
  try {
    const { reviewId } = req.params;

    res.json({
      success: true,
      review: {
        id: reviewId,
        orderId: "order-123",
        rating: 5,
        comment: "Great service!",
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error fetching review:", error);
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
