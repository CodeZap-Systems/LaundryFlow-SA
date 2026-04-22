const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

class ReviewService {
  /**
   * Create an order rating/review
   */
  async createOrderReview(orderId, customerId, { rating, comment, wouldRecommend, driverId }) {
    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5');
    }

    // Check if order exists and belongs to customer
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (order.customerId !== customerId) {
      throw new Error('Not authorized to review this order');
    }

    // Check if review already exists
    const existingReview = await prisma.orderRating.findUnique({
      where: { orderId },
    });

    if (existingReview) {
      throw new Error('Review already exists for this order');
    }

    // Create review
    const review = await prisma.orderRating.create({
      data: {
        orderId,
        customerId,
        driverId: driverId || null,
        rating,
        comment: comment || null,
        wouldRecommend: wouldRecommend !== undefined ? wouldRecommend : true,
      },
      include: {
        order: true,
        customer: {
          select: { id: true, name: true, phone: true },
        },
      },
    });

    // Update driver's average rating if applicable
    if (driverId) {
      await this.updateDriverRating(driverId);
    }

    return review;
  }

  /**
   * Get a review
   */
  async getOrderReview(reviewId) {
    const review = await prisma.orderRating.findUnique({
      where: { id: reviewId },
      include: {
        order: true,
        customer: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { name: true } } } },
      },
    });

    return review;
  }

  /**
   * Get reviews for an order
   */
  async getOrderReviewByOrderId(orderId) {
    const review = await prisma.orderRating.findUnique({
      where: { orderId },
      include: {
        customer: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { name: true } } } },
      },
    });

    return review;
  }

  /**
   * Get driver's reviews
   */
  async getDriverReviews(driverId, limit = 10, skip = 0) {
    const reviews = await prisma.orderRating.findMany({
      where: { driverId },
      include: {
        customer: { select: { id: true, name: true } },
        order: { select: { id: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    });

    const total = await prisma.orderRating.count({
      where: { driverId },
    });

    return { reviews, total };
  }

  /**
   * Get customer's reviews
   */
  async getCustomerReviews(customerId, limit = 10, skip = 0) {
    const reviews = await prisma.orderRating.findMany({
      where: { customerId },
      include: {
        order: { select: { id: true, status: true } },
        driver: { select: { id: true, user: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    });

    const total = await prisma.orderRating.count({
      where: { customerId },
    });

    return { reviews, total };
  }

  /**
   * Update a review
   */
  async updateOrderReview(reviewId, customerId, { rating, comment, wouldRecommend }) {
    const existingReview = await prisma.orderRating.findUnique({
      where: { id: reviewId },
    });

    if (!existingReview) {
      throw new Error('Review not found');
    }

    if (existingReview.customerId !== customerId) {
      throw new Error('Not authorized to update this review');
    }

    // Validate rating if provided
    if (rating && (rating < 1 || rating > 5)) {
      throw new Error('Rating must be between 1 and 5');
    }

    const updatedReview = await prisma.orderRating.update({
      where: { id: reviewId },
      data: {
        rating: rating || undefined,
        comment: comment !== undefined ? comment : undefined,
        wouldRecommend: wouldRecommend !== undefined ? wouldRecommend : undefined,
      },
      include: {
        order: true,
        customer: { select: { id: true, name: true } },
      },
    });

    // Recalculate driver rating if it was changed
    if (existingReview.driverId) {
      await this.updateDriverRating(existingReview.driverId);
    }

    return updatedReview;
  }

  /**
   * Delete a review
   */
  async deleteOrderReview(reviewId, customerId) {
    const existingReview = await prisma.orderRating.findUnique({
      where: { id: reviewId },
    });

    if (!existingReview) {
      throw new Error('Review not found');
    }

    if (existingReview.customerId !== customerId) {
      throw new Error('Not authorized to delete this review');
    }

    const deletedReview = await prisma.orderRating.delete({
      where: { id: reviewId },
    });

    // Recalculate driver rating
    if (existingReview.driverId) {
      await this.updateDriverRating(existingReview.driverId);
    }

    return deletedReview;
  }

  /**
   * Get driver statistics
   */
  async getDriverStats(driverId) {
    const ratings = await prisma.orderRating.findMany({
      where: { driverId },
      select: { rating: true },
    });

    if (ratings.length === 0) {
      return {
        averageRating: 5.0,
        totalReviews: 0,
        ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      };
    }

    const sum = ratings.reduce((acc, r) => acc + r.rating, 0);
    const averageRating = sum / ratings.length;

    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    ratings.forEach((r) => {
      breakdown[r.rating]++;
    });

    return {
      averageRating: parseFloat(averageRating.toFixed(2)),
      totalReviews: ratings.length,
      ratingBreakdown: breakdown,
    };
  }

  /**
   * Update driver's average rating in cache
   */
  async updateDriverRating(driverId) {
    const stats = await this.getDriverStats(driverId);
    // Could update a cache or denormalized field here
    // For now, stats are calculated on-demand
    return stats;
  }
}

module.exports = new ReviewService();
